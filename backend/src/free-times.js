import { addDays, slotsForDay } from './slots.js';

/** Free times of one doctor per day: opening hours minus booked appointments. */
export async function freeTimes(db, doctor, from, days) {
  const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
  const booked = await db
    .collection('appointments')
    .find({ doctorId: doctor._id, status: 'booked', date: { $in: dates } })
    .project({ date: 1, time: 1 })
    .toArray();
  const taken = new Set(booked.map((a) => `${a.date} ${a.time}`));
  return dates.map((date) => ({
    date,
    times: slotsForDay(doctor.availability, date).filter((t) => !taken.has(`${date} ${t}`)),
  }));
}
