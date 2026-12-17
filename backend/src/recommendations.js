// Saves what the bandit in ml/preferences.js learns. A patient's data is deleted with the account.
import { emptyState, feedback, recommend } from './ml/preferences.js';

const EVERYONE = 'everyone';

export async function recommendTimes(db, patientId, doctorId, slots) {
  if (!slots.length) return [];
  const saved = await db.collection('preferences').find({ _id: { $in: [EVERYONE, patientId] } }).toArray();
  const state = (id) => saved.find((s) => String(s._id) === String(id)) ?? emptyState();
  const picked = recommend(slots, state(patientId), state(EVERYONE));
  await db
    .collection('recommendations')
    .updateOne({ _id: patientId }, { $set: { doctorId, slots: picked } }, { upsert: true });
  return picked;
}

/** Called after a booking. $inc keeps simultaneous updates correct. */
export async function learnFromBooking(db, { patientId, doctorId, date, time }) {
  const last = await db.collection('recommendations').findOneAndDelete({ _id: patientId, doctorId });
  const { n, a, b } = feedback({ date, time }, last?.slots ?? []);
  const $inc = { n };
  // MongoDB cannot create arrays with $inc, so new states start with zeros first.
  a.forEach((v, i) => v && ($inc[`a.${i}`] = v));
  b.forEach((v, i) => v && ($inc[`b.${i}`] = v));
  for (const _id of [EVERYONE, patientId]) {
    await db.collection('preferences').updateOne({ _id }, { $setOnInsert: emptyState() }, { upsert: true });
    await db.collection('preferences').updateOne({ _id }, { $inc });
  }
}

export async function forgetPatient(db, patientId) {
  await db.collection('preferences').deleteOne({ _id: patientId });
  await db.collection('recommendations').deleteOne({ _id: patientId });
}
