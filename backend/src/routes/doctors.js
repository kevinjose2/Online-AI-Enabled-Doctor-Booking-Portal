import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { freeTimes } from '../free-times.js';
import { recommendTimes } from '../recommendations.js';
import { clinicNow } from '../slots.js';
import { HttpError, SPECIALTIES, parse, parseId, schemas } from '../validation.js';

const publicDoctor = ({ _id, name, specialty, bio }) => ({ id: _id, name, specialty, bio });

export function doctorRoutes(ctx) {
  const router = Router();
  const doctors = ctx.db.collection('doctors');

  router.get('/', async (req, res) => {
    const filter = SPECIALTIES.includes(req.query.specialty)
      ? { specialty: req.query.specialty }
      : {};
    const list = await doctors.find(filter).sort({ name: 1 }).toArray();
    res.json(list.map(publicDoctor));
  });

  // "/me" must come before "/:id", otherwise Express would read "me" as an id.
  router.get('/me/availability', requireAuth(ctx, 'doctor'), async (req, res) => {
    const doctor = await doctors.findOne({ userId: req.user._id });
    if (!doctor) throw new HttpError(404, 'Doctor not found');
    res.json({ availability: doctor.availability });
  });

  router.put('/me/availability', requireAuth(ctx, 'doctor'), async (req, res) => {
    const { availability } = parse(schemas.availability, req.body);
    await doctors.updateOne({ userId: req.user._id }, { $set: { availability } });
    res.json({ availability });
  });

  router.get('/:id', async (req, res) => {
    const doctor = await doctors.findOne({ _id: parseId(req.params.id) });
    if (!doctor) throw new HttpError(404, 'Doctor not found');
    res.json(publicDoctor(doctor));
  });

  router.get('/:id/slots', async (req, res) => {
    const { from, days } = parse(schemas.slotQuery, req.query);
    const doctor = await doctors.findOne({ _id: parseId(req.params.id) });
    if (!doctor) throw new HttpError(404, 'Doctor not found');

    res.json(await freeTimes(ctx.db, doctor, from, days));
  });

  // Up to three free times that fit the patient's earlier bookings.
  router.get('/:id/recommended-times', requireAuth(ctx, 'patient'), async (req, res) => {
    const doctor = await doctors.findOne({ _id: parseId(req.params.id) });
    if (!doctor) throw new HttpError(404, 'Doctor not found');
    const days = await freeTimes(ctx.db, doctor, clinicNow().date, 14);
    const slots = days.flatMap(({ date, times }) => times.map((time) => ({ date, time })));
    res.json(await recommendTimes(ctx.db, req.user._id, doctor._id, slots));
  });

  return router;
}
