import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, clinicNow, slotsForDay, weekdayOf } from '../src/slots.js';

const monday = [{ weekday: 1, start: '09:00', end: '10:45' }];

test('creates 30-minute slots that fit completely', () => {
  const now = { date: '2026-12-15', time: '10:00' };
  assert.deepEqual(slotsForDay(monday, '2026-12-21', now), ['09:00', '09:30', '10:00']);
  assert.deepEqual(slotsForDay(monday, '2026-12-22', now), []);
});

test('hides times that have already passed today', () => {
  assert.deepEqual(slotsForDay(monday, '2026-12-21', { date: '2026-12-21', time: '09:30' }), ['10:00']);
});

test('uses clinic time in winter and summer', () => {
  assert.deepEqual(clinicNow(new Date('2026-12-15T23:30:00Z')), { date: '2026-12-16', time: '00:30' });
  assert.deepEqual(clinicNow(new Date('2026-07-01T10:00:00Z')), { date: '2026-07-01', time: '12:00' });
});

test('handles month ends and Sundays', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(weekdayOf('2026-12-20'), 7);
});
