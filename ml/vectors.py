"""Shrinks pretrained English word vectors to a small file that fits in the repository.

Source: "Explosion Vectors" (CC0) from spaCy's en_core_web_md package.
20,000 x 300 floats become about 30,000 words x 64 dimensions in 8 bits.
Run once: python ml/vectors.py   (needs: pip install spacy wordfreq and the en_core_web_md package)
"""
from pathlib import Path

import numpy as np
import spacy
from wordfreq import top_n_list

from data import SYMPTOMS, URGENT, split
from features import words
from lexicon import MORE_URGENT, extra

DIM, TOP = 64, 30_000


def main():
    nlp = spacy.load("en_core_web_md")
    table, rows = nlp.vocab.vectors.data, nlp.vocab.vectors.key2row
    used = {w for group in (SYMPTOMS, URGENT, MORE_URGENT) for text in group.values() for p in split(text) for w in words(p)}
    used |= {w for terms, pairs in extra().values() for p in terms + pairs for w in words(p)}
    vocab = []
    for w in dict.fromkeys(top_n_list("en", TOP) + sorted(used)):
        key = nlp.vocab.strings[w]
        if words(w) == [w] and key in rows:
            vocab.append((w, rows[key]))
    matrix = np.stack([table[r] for _, r in vocab])
    matrix /= np.linalg.norm(matrix, axis=1, keepdims=True) + 1e-9
    centred = matrix - matrix.mean(0)
    _, _, axes = np.linalg.svd(centred, full_matrices=False)  # principal component analysis
    small = centred @ axes[:DIM].T
    small /= np.linalg.norm(small, axis=1, keepdims=True) + 1e-9
    out = Path(__file__).parent.parent / "backend/src/ml"
    (out / "words.txt").write_text("\n".join(w for w, _ in vocab))
    (out / "vectors.bin").write_bytes((small * 127).round().astype(np.int8).tobytes())
    print(len(vocab), "words")


if __name__ == "__main__":
    main()
