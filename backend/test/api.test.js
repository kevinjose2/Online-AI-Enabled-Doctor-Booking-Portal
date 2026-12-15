// Needs a running MongoDB. Uses its own temporary database and deletes it afterwards.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { hashPassword } from '../src/auth.js';
import { createApp } from '../src/app.js';
import { connectDb } from '../src/db.js';
import { addDays, clinicNow, weekdayOf } from '../src/slots.js';

let client, db, server, base, admin, doctorId;
const password = 'correct-horse-1';
const tomorrow = addDays(clinicNow().date, 1);
const availability = [{ weekday: weekdayOf(tomorrow), start: '09:00', end: '11:00' }];

async function api(method, path, { token, body } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}
const login = async (email) => (await api('POST', '/auth/login', { body: { email, password } })).data.token;
const newPatient = async (name) =>
  (await api('POST', '/auth/register', { body: { name, email: `${name}@example.com`, password } })).data.token;
const book = (token, time, extra) =>
  api('POST', '/appointments', { token, body: { doctorId, date: tomorrow, time, ...extra } });

before(async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
  ({ client, db } = await connectDb(uri, `doctor_booking_test_${process.pid}`));
  const suggest = async (text) => {
    if (text.includes('fail')) throw new Error('model error');
    return { specialty: 'Dermatology', urgent: false };
  };
  const app = createApp({ db, jwtSecret: 'x'.repeat(40), suggest, authLimit: 1000 });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;

  await db.collection('users').insertOne({
    name: 'Admin', email: 'admin@example.com', role: 'admin', passwordHash: await hashPassword(password),
  });
  admin = await login('admin@example.com');
  const created = await api('POST', '/admin/doctors', {
    token: admin,
    body: { name: 'Dr. Test', email: 'doc@example.com', password, specialty: 'Cardiology' },
  });
  doctorId = created.data.id;
  await api('PUT', '/doctors/me/availability', { token: await login('doc@example.com'), body: { availability } });
});

after(async () => {
  server.close();
  await db.dropDatabase();
  await client.close();
});

test('passwords are stored as hashes and never returned', async () => {
  const body = { name: 'Hash Test', email: 'Hash@Example.com', password };
  const { data } = await api('POST', '/auth/register', { body });
  assert.equal(JSON.stringify(data).includes(password), false);
  assert.equal('passwordHash' in data.user, false);
  const stored = await db.collection('users').findOne({ email: 'hash@example.com' });
  assert.match(stored.passwordHash, /^\$2/);
  assert.equal((await api('POST', '/auth/register', { body })).status, 409);
});

test('nobody can register as admin', async () => {
  const { data } = await api('POST', '/auth/register', {
    body: { name: 'Sneaky', email: 'sneaky@example.com', password, role: 'admin' },
  });
  assert.equal(data.user.role, 'patient');
});

test('wrong passwords and database operators are refused at login', async () => {
  const wrong = await api('POST', '/auth/login', { body: { email: 'admin@example.com', password: 'wrong' } });
  assert.equal(wrong.status, 401);
  const injection = await api('POST', '/auth/login', {
    body: { email: { $ne: null }, password: { $ne: null } },
  });
  assert.equal(injection.status, 400);
});

test('roles are checked on the server', async () => {
  const patient = await newPatient('roles');
  assert.equal((await api('GET', '/admin/patients')).status, 401);
  assert.equal((await api('GET', '/admin/patients', { token: 'fake' })).status, 401);
  assert.equal((await api('GET', '/admin/patients', { token: patient })).status, 403);
  assert.equal((await api('GET', '/admin/patients', { token: admin })).status, 200);
});

test('a booked slot disappears and can be used again after cancelling', async () => {
  const patient = await newPatient('slots');
  const free = async () =>
    (await api('GET', `/doctors/${doctorId}/slots?from=${tomorrow}&days=1`)).data[0].times;
  assert.deepEqual(await free(), ['09:00', '09:30', '10:00', '10:30']);
  const booked = await book(patient, '09:00');
  assert.equal(booked.status, 201);
  assert.equal((await free()).includes('09:00'), false);
  const path = `/appointments/${booked.data.id}/cancel`;
  assert.equal((await api('POST', path, { token: patient })).status, 200);
  assert.equal((await free()).includes('09:00'), true);
});

test('only one of ten simultaneous bookings for the same slot succeeds', async () => {
  const patients = await Promise.all(Array.from({ length: 10 }, (_, i) => newPatient(`race${i}`)));
  const results = await Promise.all(patients.map((token) => book(token, '09:30')));
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  assert.equal(results.filter((r) => r.status === 409).length, 9);
});

test('times outside the opening hours and in the past are refused', async () => {
  const patient = await newPatient('times');
  assert.equal((await book(patient, '08:00')).status, 400);
  assert.equal((await book(patient, '09:10')).status, 400);
  assert.equal((await book(patient, '09:00', { date: addDays(tomorrow, -7) })).status, 400);
});

test('patients cannot see or cancel appointments of other patients', async () => {
  const [one, two] = [await newPatient('owner'), await newPatient('other')];
  const { data } = await book(one, '10:00', { reason: 'private' });
  assert.equal((await api('POST', `/appointments/${data.id}/cancel`, { token: two })).status, 404);
  assert.deepEqual((await api('GET', '/appointments', { token: two })).data, []);
});

test('AI suggestion works for patients and fails politely', async () => {
  const token = await newPatient('ai');
  const ask = (text) => api('POST', '/suggest-specialty', { token, body: { text } });
  assert.equal((await ask('itchy skin')).data.specialty, 'Dermatology');
  assert.equal((await ask('please fail')).status, 502);
  assert.equal((await api('POST', '/suggest-specialty', { body: { text: 'itchy skin' } })).status, 401);
});

test('removing a doctor ends their access and cancels open appointments', async () => {
  const patient = await newPatient('leaver');
  const doctor = await login('doc@example.com');
  await book(patient, '10:30');
  assert.equal((await api('DELETE', `/admin/doctors/${doctorId}`, { token: admin })).status, 204);
  assert.equal((await api('GET', '/appointments', { token: doctor })).status, 401);
  assert.equal((await api('GET', '/appointments', { token: patient })).data[0].status, 'cancelled');
});
