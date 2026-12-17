"""Trains the specialty model, compresses it to 8 bits and exports it for Node.js.

Run: python ml/train.py   (needs: pip install torch numpy)
"""
import base64
import json
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

from data import SYMPTOMS, build
from features import BUCKETS, features, words

ROOT = Path(__file__).parent
LABELS = list(SYMPTOMS)
DIM, VEC, HEADS, HIDDEN, EPOCHS = 16, 64, 4, 48, 8
URGENT_THRESHOLD = 0.3
OUT = ROOT.parent / "backend/src/ml"

# Row 0 is a zero vector for words that are not in the list.
VOCAB = {w: i + 1 for i, w in enumerate((OUT / "words.txt").read_text().split("\n"))}
VECTORS = np.fromfile(OUT / "vectors.bin", np.int8).reshape(-1, VEC).astype(np.float32) / 127
VECTORS = torch.tensor(np.vstack([np.zeros((1, VEC), np.float32), VECTORS]))


class Net(nn.Module):
    """Two views of a text go into one hidden layer:
    - pretrained word vectors, combined by attention (what the words mean)
    - learned embeddings of word parts (helps with typos and unknown words)
    Output: 10 specialties + 1 urgency score.
    """

    def __init__(self):
        super().__init__()
        self.attention = nn.Linear(VEC, HEADS, bias=False)
        self.emb = nn.EmbeddingBag(BUCKETS, DIM, mode="mean")
        self.hidden = nn.Linear(VEC * HEADS + DIM, HIDDEN)
        self.out = nn.Linear(HIDDEN, len(LABELS) + 1)
        self.drop = nn.Dropout(0.4)

    def forward(self, ids, flat, offsets):
        vectors = VECTORS[ids]
        scores = self.attention(vectors).masked_fill((ids == 0).unsqueeze(2), -1e4)
        meaning = (scores.softmax(1).transpose(1, 2) @ vectors).flatten(1)
        x = torch.cat([meaning, self.emb(flat, offsets)], 1)
        out = self.out(self.drop(F.relu(self.hidden(self.drop(x)))))
        return out[:, :-1], out[:, -1]


def batch(texts):
    ids = [[VOCAB.get(w, 0) for w in words(t)] or [0] for t in texts]
    longest = max(map(len, ids))
    bags = [features(t) for t in texts]
    offsets = np.cumsum([0] + [len(b) for b in bags[:-1]])
    return (torch.tensor([i + [0] * (longest - len(i)) for i in ids]),
            torch.tensor([i for b in bags for i in b]), torch.tensor(offsets))


def targets(rows):
    """One-hot for a specialty, equal shares for off-topic text."""
    soft = torch.full((len(rows), len(LABELS)), 1 / len(LABELS))
    for i, (_, label, _) in enumerate(rows):
        if label:
            soft[i] = F.one_hot(torch.tensor(LABELS.index(label)), len(LABELS)).float()
    return soft, torch.tensor([float(u) for _, _, u in rows])


def quantise(weight):
    scale = float(weight.abs().max()) / 127
    return (weight / scale).round().clamp(-127, 127).to(torch.int8), scale


def choose_threshold(conf, correct, target=0.9):
    """Lowest confidence at which answers on the dev set are right at least `target` of the time."""
    for t in np.arange(0.3, 0.96, 0.05):
        keep = conf >= t
        if keep.any() and correct[keep].float().mean() >= target:
            return round(float(t), 2)
    return 0.95


def fit(rows):
    torch.manual_seed(0)
    net = Net()
    opt = torch.optim.AdamW(net.parameters(), lr=3e-3, weight_decay=1e-2)
    soft, urgent = targets(rows)
    for _ in range(EPOCHS):
        for idx in torch.randperm(len(rows)).split(64):
            logits, urg = net(*batch([rows[i][0] for i in idx]))
            loss = F.cross_entropy(logits, soft[idx], label_smoothing=0.05)
            loss = loss + F.binary_cross_entropy_with_logits(urg, urgent[idx], pos_weight=torch.tensor(3.0))
            opt.zero_grad()
            loss.backward()
            opt.step()
    return net.eval()


def calibrate(net, dev):
    """Chooses temperature and confidence threshold on the dev set, never on the test set."""
    soft, urgent = targets(dev)
    with torch.no_grad():
        logits, urg = net(*batch([t for t, _, _ in dev]))
    temperature = float(min(np.arange(0.5, 4, 0.05), key=lambda t: F.cross_entropy(logits / t, soft).item()))
    conf, pred = (logits / temperature).softmax(1).max(1)
    truth = torch.tensor([LABELS.index(label) if label else -1 for _, label, _ in dev])
    threshold = choose_threshold(conf, pred == truth)
    alarm = urg.sigmoid() >= URGENT_THRESHOLD
    print(f"dev: accuracy {(pred == truth)[truth >= 0].float().mean():.2f} on unseen phrases, "
          f"urgent found {alarm[urgent == 1].float().mean():.2f}, false alarms {alarm[urgent == 0].float().mean():.2f}, "
          f"temperature {temperature:.2f}, threshold {threshold}")
    return temperature, threshold


def main():
    train, dev = build()
    temperature, threshold = calibrate(fit(train), dev)
    net = fit(train + dev)  # final model: same settings, all phrases
    print(f"parameters: {sum(p.numel() for p in net.parameters()):,}")

    # 8-bit weights. Biases stay as floats because they are tiny.
    packed, scales = [], {}
    for name in ("attention", "emb", "hidden", "out"):
        q, scales[name] = quantise(getattr(net, name).weight.data)
        getattr(net, name).weight.data = q.float() * scales[name]
        packed.append(q.numpy().tobytes())

    model = {
        "labels": LABELS, "buckets": BUCKETS, "dim": DIM, "vec": VEC, "heads": HEADS, "hidden": HIDDEN, "scales": scales,
        "temperature": round(temperature, 2), "threshold": threshold, "urgentThreshold": URGENT_THRESHOLD,
        "hiddenBias": net.hidden.bias.tolist(), "outBias": net.out.bias.tolist(),
        "weights": base64.b64encode(b"".join(packed)).decode(),
    }
    (OUT / "triage-model.json").write_text(json.dumps(model) + "\n")

    # Python's own answers, so that a Node test can prove both versions agree.
    tests = [r["text"] for r in json.loads((ROOT / "testset.json").read_text())]
    with torch.no_grad():
        logits, urg = net(*batch(tests))
    probs = (logits / model["temperature"]).softmax(1)
    parity = [{"text": t, "probs": [round(x, 5) for x in p.tolist()], "urgent": round(u.item(), 5)}
              for t, p, u in zip(tests, probs, urg.sigmoid())]
    (ROOT.parent / "backend/test/triage-parity.json").write_text(json.dumps(parity) + "\n")


if __name__ == "__main__":
    main()
