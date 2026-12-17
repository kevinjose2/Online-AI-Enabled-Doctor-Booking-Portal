"""Turns text into hashed features. backend/src/ml/triage.js must do exactly the same."""
import re

BUCKETS = 4096


def fnv1a(text):
    h = 0x811C9DC5
    for byte in text.encode():
        h = ((h ^ byte) * 0x01000193) & 0xFFFFFFFF
    return h


def words(text):
    return re.findall(r"[a-z0-9]+", text.lower().replace("'", "").replace("\u2019", ""))


def features(text):
    ws = words(text)
    grams = [f"w:{w}" for w in ws] + [f"b:{a}_{b}" for a, b in zip(ws, ws[1:])]
    for w in ws:
        padded = f"<{w}>"
        grams += [f"c:{padded[i:i + n]}" for n in (3, 4) for i in range(len(padded) - n + 1)]
    return [fnv1a(g) % BUCKETS for g in grams] or [0]
