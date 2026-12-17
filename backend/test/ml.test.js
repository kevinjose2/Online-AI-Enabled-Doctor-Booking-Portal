import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { describe, emptyState, feedback, recommend } from '../src/ml/preferences.js';
import { predict, triage, wordsOf } from '../src/ml/triage.js';

const parity = JSON.parse(readFileSync(new URL('./triage-parity.json', import.meta.url)));
const testset = JSON.parse(readFileSync(new URL('../../ml/testset.json', import.meta.url)));

test('Node.js and PyTorch calculate the same result', () => {
  for (const { text, probs, urgent } of parity) {
    const result = predict(wordsOf(text));
    result.probs.forEach((p, i) => assert.ok(Math.abs(p - probs[i]) < 1e-3, text));
    assert.ok(Math.abs(result.urgent - urgent) < 1e-3, text);
  }
});

test('the model does not get worse unnoticed', () => {
  const normal = testset.filter((r) => r.specialty && !r.urgent).map((r) => ({ ...r, got: triage(r.text) }));
  const share = (list, check) => list.filter(check).length / list.length;
  const correct = (r) => r.got.specialty === r.specialty;
  assert.ok(share(normal, correct) >= 0.55);
  assert.ok(share(normal.filter((r) => r.got.confident), correct) >= 0.8);
  assert.ok(share(testset.filter((r) => r.urgent), (r) => triage(r.text).urgent) >= 0.8);
});

test('clear emergency wording is always reported', () => {
  for (const text of ["I can't breathe", 'I want to kill myself', 'he is unconscious', 'severe chest pain']) {
    assert.equal(triage(text).urgent, true, text);
  }
});

test('strange input does not crash the model', () => {
  for (const text of ['', '?!?', '你好', '🙂🙂', 'a'.repeat(500)]) assert.equal(typeof triage(text).confidence, 'number');
});

test('the bandit learns that a patient prefers afternoons', () => {
  const today = '2027-03-01';
  const slots = ['08:00', '10:00', '13:00', '16:00'].map((time) => ({ date: '2027-03-04', time }));
  const state = emptyState();
  for (let i = 0; i < 15; i++) {
    const change = feedback(slots[3], slots.slice(0, 3), today);
    state.n += change.n;
    change.a.forEach((v, k) => (state.a[k] += v));
    change.b.forEach((v, k) => (state.b[k] += v));
  }
  const first = Array.from({ length: 100 }, () => recommend(slots, state, emptyState(), { today })[0].time);
  assert.ok(first.filter((t) => t === '16:00').length > 80);
  assert.equal(describe(slots[0], today).reduce((a, b) => a + b), 3);
});
