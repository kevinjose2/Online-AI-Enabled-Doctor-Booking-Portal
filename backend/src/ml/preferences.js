// Learns which appointment times a patient likes: a contextual bandit (reinforcement learning)
// with linear Thompson sampling. Each booking is feedback: the chosen time gets reward 1,
// recommended times that were ignored get reward 0.
import { clinicNow, weekdayOf } from '../slots.js';

export const SIZE = 14;
const RIDGE = 1; // strength of the starting assumption "no preference"
const NOISE = 0.3; // how much the bandit explores
const GLOBAL_WEIGHT = 10; // all patients together count as at most this many observations

/** Describes a slot: time of day (4), weekday (7) and waiting time (3). */
export function describe({ date, time }, today = clinicNow().date) {
  const x = new Array(SIZE).fill(0);
  const hour = Number(time.slice(0, 2));
  x[hour < 10 ? 0 : hour < 12 ? 1 : hour < 15 ? 2 : 3] = 1;
  x[3 + weekdayOf(date)] = 1;
  const wait = (Date.parse(date) - Date.parse(today)) / 86_400_000;
  x[wait <= 2 ? 11 : wait <= 7 ? 12 : 13] = 1;
  return x;
}

export const emptyState = () => ({ n: 0, a: new Array(SIZE * SIZE).fill(0), b: new Array(SIZE).fill(0) });

/** What to add to a saved state after the patient has chosen one of the times. */
export function feedback(chosen, recommended, today) {
  const change = emptyState();
  const learn = (slot, reward) => {
    const x = describe(slot, today);
    change.n += 1;
    x.forEach((xi, i) => {
      change.b[i] += reward * xi;
      x.forEach((xj, j) => (change.a[i * SIZE + j] += xi * xj));
    });
  };
  learn(chosen, 1);
  for (const slot of recommended) {
    if (slot.date !== chosen.date || slot.time !== chosen.time) learn(slot, 0);
  }
  return change;
}

/** Cholesky factor L of a symmetric positive definite matrix A = L * Lᵀ. */
function cholesky(a) {
  const l = new Array(SIZE * SIZE).fill(0);
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = a[i * SIZE + j];
      for (let k = 0; k < j; k++) sum -= l[i * SIZE + k] * l[j * SIZE + k];
      l[i * SIZE + j] = i === j ? Math.sqrt(sum) : sum / l[j * SIZE + j];
    }
  }
  return l;
}
function solveLower(l, b) {
  const x = [];
  for (let i = 0; i < SIZE; i++) {
    let sum = b[i];
    for (let k = 0; k < i; k++) sum -= l[i * SIZE + k] * x[k];
    x[i] = sum / l[i * SIZE + i];
  }
  return x;
}
function solveUpper(l, b) {
  const x = new Array(SIZE).fill(0);
  for (let i = SIZE - 1; i >= 0; i--) {
    let sum = b[i];
    for (let k = i + 1; k < SIZE; k++) sum -= l[k * SIZE + i] * x[k];
    x[i] = sum / l[i * SIZE + i];
  }
  return x;
}

function gaussian(random) {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

/** Picks `count` slots. Draws one plausible set of preferences and ranks all slots with it. */
export function recommend(slots, patient, everyone, { count = 3, today, random = Math.random } = {}) {
  const share = everyone.n ? Math.min(1, GLOBAL_WEIGHT / everyone.n) : 0;
  const a = patient.a.map((v, i) => v + share * everyone.a[i] + (i % (SIZE + 1) === 0 ? RIDGE : 0));
  const b = patient.b.map((v, i) => v + share * everyone.b[i]);
  const l = cholesky(a);
  const mean = solveUpper(l, solveLower(l, b));
  const spread = solveUpper(l, b.map(() => gaussian(random)));
  const taste = mean.map((m, i) => m + NOISE * spread[i]);
  return slots
    .map((slot) => ({ slot, score: describe(slot, today).reduce((sum, x, i) => sum + x * taste[i], 0) }))
    .sort((p, q) => q.score - p.score)
    .slice(0, count)
    .map(({ slot }) => slot);
}
