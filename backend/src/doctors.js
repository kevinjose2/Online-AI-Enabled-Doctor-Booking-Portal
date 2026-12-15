import { HttpError } from './validation.js';

/** Creates the login and the public profile of a doctor. Used by the admin API and the seed script. */
export async function createDoctor(db, { name, email, passwordHash, specialty, bio, availability = [] }) {
  const user = { name, email, passwordHash, role: 'doctor', createdAt: new Date() };
  try {
    await db.collection('users').insertOne(user);
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'This e-mail is already registered');
    throw error;
  }
  const doctor = { userId: user._id, name, specialty, bio, availability };
  await db.collection('doctors').insertOne(doctor);
  return doctor;
}
