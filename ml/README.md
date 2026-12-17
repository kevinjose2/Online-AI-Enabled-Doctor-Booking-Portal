# Machine learning in this project

## 1. Specialty model

Suggests one of ten medical specialties for a short English text and warns if it could be an emergency.

```
text ─┬─ words ──────── pretrained vectors (64 numbers each) ── attention (4 heads) ─┐
      └─ word parts ─── hashed, learned embeddings ──────────── average ─────────────┴─ hidden layer ── 10 specialties + urgency
```

- **Transfer learning:** A first version without pretrained word vectors reached only 41% on phrases it had not seen, because it could not connect new words with known ones. The vectors come from spaCy (CC0), reduced from 300 to 64 dimensions with principal component analysis.
- **8-bit weights:** The trained network has 79,435 parameters. With 8-bit weights it takes about 110 KB, plus 2.1 MB for the word list and vectors.
- **No Python in production:** `backend/src/ml/triage.js` runs the network in plain JavaScript. A test checks that it gives the same numbers as PyTorch.
- **Knows when it is unsure:** Confidence is calibrated with temperature scaling. Below 70% the app gives no answer.
- **Explains itself:** Each word is removed once. The words whose removal lowers the confidence most are shown to the patient.
- **Emergencies:** The network's urgency score is combined with fixed rules for clear wording.

### Results

`node ml/evaluate.js` on 125 test sentences that were not used for training or for choosing settings:

| | Keyword list | Own network |
|---|---|---|
| Correct specialty (100 sentences) | 46% | 61% |
| Answers because it is confident | – | 37% |
| Correct when confident | – | 89% (33 of 37) |
| Off-topic text left unanswered | – | 10 of 10 |
| Emergencies found | 0 of 15 | 13 of 15 |
| False emergency warnings | 0% | 18% |
| Time per text | < 0.1 ms | 1–2 ms |

With `ANTHROPIC_API_KEY` set, the script also tests Claude. That comparison has not been run yet.

### Limits

- All training and test texts are synthetic and were written by the same AI assistant (Claude). Real patients will write differently, so real results are probably worse.
- The test set is small: one sentence is one percentage point.
- It misses emergencies. The app must never be used to decide whether someone needs urgent help.
- English only.

## 2. Suggested times: a contextual bandit

Each booking teaches the app which times a patient likes. `backend/src/ml/preferences.js` uses linear Thompson sampling, a simple form of reinforcement learning:

- **Context:** time of day, weekday and waiting time of each free slot
- **Action:** which three slots to suggest
- **Reward:** 1 for the time the patient books, 0 for suggestions that were ignored
- **Exploration:** it draws one plausible set of preferences instead of always using the average
- **New patients:** they start with what was learned from everyone, limited to the weight of ten observations

`node ml/simulate-bandit.js` tests it with 500 simulated patients. The table shows how often the patient's preferred time was among the three suggestions:

| Visit | Earliest three times | Three random times | Bandit |
|---|---|---|---|
| 1 | 14% | 13% | 15% |
| 5 | 11% | 9% | 35% |
| 10 | 8% | 13% | 39% |

The simulated patients choose with the same slot features that the bandit uses, which makes the task easier than in real life.

## Files

| File | Purpose |
|---|---|
| `data.py`, `lexicon.py` | Synthetic training texts |
| `testset.py`, `testset.json` | Test sentences |
| `features.py` | Word parts and hashing, the same as in `triage.js` |
| `vectors.py` | Shrinks the pretrained word vectors (run once) |
| `train.py` | Trains, calibrates, compresses and exports the network |
| `evaluate.js` | Benchmark |
| `simulate-bandit.js` | Simulation for the suggested times |

Train again: `pip install -r ml/requirements.txt`, then `python ml/train.py` (under a minute on a CPU).
