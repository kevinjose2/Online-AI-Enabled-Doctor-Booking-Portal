// Dates are "YYYY-MM-DD" and times are "HH:MM", always in clinic local time.
const TIME_ZONE = 'Europe/Berlin';
export const SLOT_MINUTES = 30;
export const MAX_DAYS_AHEAD = 30;

/** Current clinic time, e.g. { date: "2026-12-15", time: "10:24" } */
export function clinicNow(now = new Date()) {
  const [date, time] = new Intl.DateTimeFormat('sv-SE', {
    timeZone: TIME_ZONE,
    dateStyle: 'short',
    timeStyle: 'short',
  })
    .format(now)
    .split(' ');
  return { date, time };
}

export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 1 = Monday ... 7 = Sunday */
export function weekdayOf(date) {
  return new Date(`${date}T00:00:00Z`).getUTCDay() || 7;
}

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const toTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** All bookable start times for one day, before removing booked ones. */
export function slotsForDay(availability, date, now = clinicNow()) {
  if (date < now.date || date > addDays(now.date, MAX_DAYS_AHEAD)) return [];
  const times = new Set();
  for (const block of availability.filter((b) => b.weekday === weekdayOf(date))) {
    const end = toMinutes(block.end);
    for (let t = toMinutes(block.start); t + SLOT_MINUTES <= end; t += SLOT_MINUTES) {
      times.add(toTime(t));
    }
  }
  return [...times].sort().filter((time) => date > now.date || time > now.time);
}
