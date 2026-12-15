// Creates the admin account and six fictional doctors. Safe to run more than once.
import { hashPassword } from './auth.js';
import { connectDb } from './db.js';
import { createDoctor } from './doctors.js';
import { parse, schemas } from './validation.js';

const { MONGODB_URI, DB_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_DOCTOR_PASSWORD } = process.env;
if (!MONGODB_URI) throw new Error('MONGODB_URI is missing. See .env.example');

const admin = parse(schemas.register, {
  name: 'Administrator',
  email: ADMIN_EMAIL,
  password: ADMIN_PASSWORD,
});
const { password: doctorPassword } = parse(schemas.register.pick({ password: true }), {
  password: DEMO_DOCTOR_PASSWORD,
});

const week = (start, end, ...weekdays) => weekdays.map((weekday) => ({ weekday, start, end }));
const doctors = [
  ['Dr. Lena Hartwig', 'General Practice', 'Check-ups, vaccinations and everyday health questions.', week('08:00', '12:00', 1, 2, 3, 4, 5)],
  ['Dr. Amir Sahin', 'Cardiology', 'Heart check-ups and blood pressure management.', week('09:00', '13:00', 1, 3, 5)],
  ['Dr. Julia Brenner', 'Dermatology', 'Skin checks, allergies and acne treatment.', week('13:00', '17:00', 1, 2, 4)],
  ['Dr. Tobias Kern', 'Orthopaedics', 'Back, joint and sports injuries.', week('10:00', '15:00', 2, 4, 5)],
  ['Dr. Mei Lindqvist', 'Paediatrics', 'Care for babies, children and teenagers.', week('08:30', '12:30', 1, 2, 4, 5)],
  ['Dr. Paul Okafor', 'Neurology', 'Headaches, migraine and sleep problems.', week('11:00', '16:00', 1, 3, 4)],
];

const { client, db } = await connectDb(MONGODB_URI, DB_NAME || 'doctor_booking');
const exists = (email) => db.collection('users').findOne({ email });

if (!(await exists(admin.email))) {
  await db.collection('users').insertOne({
    name: admin.name,
    email: admin.email,
    role: 'admin',
    passwordHash: await hashPassword(admin.password),
    createdAt: new Date(),
  });
}
const passwordHash = await hashPassword(doctorPassword);
for (const [name, specialty, bio, availability] of doctors) {
  const email = `${name.split(' ').at(-1).toLowerCase()}@example.com`;
  if (!(await exists(email))) {
    await createDoctor(db, { name, email, passwordHash, specialty, bio, availability });
  }
}
console.log('Admin and demo doctors are ready.');
await client.close();
