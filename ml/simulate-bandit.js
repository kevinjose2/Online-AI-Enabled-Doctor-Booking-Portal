// Tests the bandit with simulated patients, because the demo has no real bookings to learn from.
// Run: node ml/simulate-bandit.js
import { SIZE, describe, emptyState, feedback, recommend } from '../backend/src/ml/preferences.js';

const PATIENTS = 500;
const VISITS = 10;
const TODAY = '2027-03-01'; // a Monday

let seed = 42;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
const gumbel = () => -Math.log(-Math.log(1 - random() || 1e-12));

function freeSlots() {
  const slots = [];
  for (let day = 0; day < 14; day++) {
    const date = new Date(Date.parse(TODAY) + day * 86_400_000).toISOString().slice(0, 10);
    if (day % 7 > 4) continue;
    for (let hour = 8; hour < 17; hour++) if (random() < 0.3) slots.push({ date, time: `${String(hour).padStart(2, '0')}:00` });
  }
  return slots;
}
const add = (state, change) => {
  state.n += change.n;
  change.a.forEach((v, i) => (state.a[i] += v));
  change.b.forEach((v, i) => (state.b[i] += v));
};

// Hidden taste = a little shared by everyone + a lot that is personal.
const shared = Array.from({ length: SIZE }, normal);
const strategies = ['earliest', 'random', 'bandit'];
const hits = Object.fromEntries(strategies.map((s) => [s, new Array(VISITS).fill(0)]));
const everyone = emptyState();
const patients = Array.from({ length: PATIENTS }, () => ({
  taste: shared.map((s) => s + 1.5 * normal()),
  state: emptyState(),
}));

for (let visit = 0; visit < VISITS; visit++) {
  for (const patient of patients) {
    const slots = freeSlots();
    const value = (s) => describe(s, TODAY).reduce((sum, x, i) => sum + x * patient.taste[i], 0) + gumbel();
    // The patient picks from all free times, so recommendations cannot influence the result.
    const chosen = slots.map((s) => [value(s), s]).sort((p, q) => q[0] - p[0])[0][1];
    const shown = {
      earliest: slots.slice(0, 3),
      random: slots.map((s) => [random(), s]).sort((p, q) => p[0] - q[0]).slice(0, 3).map(([, s]) => s),
      bandit: recommend(slots, patient.state, everyone, { today: TODAY, random }),
    };
    for (const s of strategies) if (shown[s].includes(chosen)) hits[s][visit] += 1;
    const change = feedback(chosen, shown.bandit, TODAY);
    add(patient.state, change);
    add(everyone, change);
  }
}

console.log(`Chosen time was among the 3 recommended (${PATIENTS} simulated patients)`);
console.log(['visit', ...strategies].map((s) => s.padStart(9)).join(''));
for (let v = 0; v < VISITS; v++) {
  console.log([v + 1, ...strategies.map((s) => `${Math.round((100 * hits[s][v]) / PATIENTS)}%`)].map((s) => String(s).padStart(9)).join(''));
}
