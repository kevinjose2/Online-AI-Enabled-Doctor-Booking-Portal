import { Router } from 'express';
import { hashPassword, requireAuth } from '../auth.js';
import { createDoctor } from '../doctors.js';
import { forgetPatient } from '../recommendations.js';
import { HttpError, parse, parseId, schemas } from '../validation.js';

export function adminRoutes(ctx) {
  const router = Router();
  const { db } = ctx;
  router.use(requireAuth(ctx, 'admin'));

  router.post('/doctors', async (req, res) => {
    const { password, ...data } = parse(schemas.doctor, req.body);
    const doctor = await createDoctor(db, { ...data, passwordHash: await hashPassword(password) });
    res.status(201).json({ id: doctor._id, name: doctor.name, specialty: doctor.specialty });
  });

  router.delete('/doctors/:id', async (req, res) => {
    const doctor = await db.collection('doctors').findOne({ _id: parseId(req.params.id) });
    if (!doctor) throw new HttpError(404, 'Doctor not found');
    // Remove the doctor first, so no new booking can start, then cancel open ones.
    await db.collection('doctors').deleteOne({ _id: doctor._id });
    await db.collection('users').deleteOne({ _id: doctor.userId });
    await db
      .collection('appointments')
      .updateMany(
        { doctorId: doctor._id, status: 'booked' },
        { $set: { status: 'cancelled', cancelledBy: 'admin' } },
      );
    res.status(204).end();
  });

  router.get('/patients', async (_req, res) => {
    const patients = await db
      .collection('users')
      .find({ role: 'patient' })
      .project({ name: 1, email: 1 })
      .sort({ name: 1 })
      .toArray();
    res.json(patients.map(({ _id, name, email }) => ({ id: _id, name, email })));
  });

  router.delete('/patients/:id', async (req, res) => {
    const _id = parseId(req.params.id);
    const { deletedCount } = await db.collection('users').deleteOne({ _id, role: 'patient' });
    if (!deletedCount) throw new HttpError(404, 'Patient not found');
    await db.collection('appointments').deleteMany({ patientId: _id });
    await forgetPatient(db, _id);
    res.status(204).end();
  });

  return router;
}
