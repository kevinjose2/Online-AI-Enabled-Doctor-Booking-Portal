import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { learnFromBooking } from '../recommendations.js';
import { clinicNow, slotsForDay } from '../slots.js';
import { HttpError, parse, parseId, schemas } from '../validation.js';

export function appointmentRoutes(ctx) {
  const router = Router();
  const doctors = ctx.db.collection('doctors');
  const appointments = ctx.db.collection('appointments');

  router.post('/', requireAuth(ctx, 'patient'), async (req, res) => {
    const { doctorId, date, time, reason } = parse(schemas.booking, req.body);
    const doctor = await doctors.findOne({ _id: parseId(doctorId) });
    if (!doctor) throw new HttpError(404, 'Doctor not found');
    if (!slotsForDay(doctor.availability, date).includes(time)) {
      throw new HttpError(400, 'This time is not available');
    }

    // Names are copied, so the list stays readable without extra lookups.
    const appointment = {
      doctorId: doctor._id,
      doctorName: doctor.name,
      specialty: doctor.specialty,
      patientId: req.user._id,
      patientName: req.user.name,
      date,
      time,
      reason,
      status: 'booked',
      createdAt: new Date(),
    };
    try {
      await appointments.insertOne(appointment);
    } catch (error) {
      // 11000 = a unique index in db.js refused the booking.
      if (error.code !== 11000) throw error;
      const ownClash = Boolean(error.keyPattern?.patientId);
      throw new HttpError(
        409,
        ownClash
          ? 'You already have an appointment at this time'
          : 'Someone has just booked this time. Please choose another one.',
      );
    }
    try {
      await learnFromBooking(ctx.db, appointment);
    } catch (error) {
      // The appointment is already booked. Learning is only an extra.
      console.error('Learning from a booking failed:', error.name);
    }
    res.status(201).json(view(appointment));
  });

  router.get('/', requireAuth(ctx, 'patient', 'doctor'), async (req, res) => {
    const list = await appointments
      .find(await ownFilter(req.user))
      .sort({ date: 1, time: 1 })
      .toArray();
    res.json(list.map(view));
  });

  router.post('/:id/cancel', requireAuth(ctx, 'patient', 'doctor'), async (req, res) => {
    const filter = { _id: parseId(req.params.id), ...(await ownFilter(req.user)) };
    const appointment = await appointments.findOne(filter);
    if (!appointment) throw new HttpError(404, 'Appointment not found');
    if (appointment.status !== 'booked' || isPast(appointment)) {
      throw new HttpError(400, 'This appointment can no longer be cancelled');
    }
    await appointments.updateOne(filter, {
      $set: { status: 'cancelled', cancelledBy: req.user.role },
    });
    res.json(view({ ...appointment, status: 'cancelled' }));
  });

  /** Patients see only their own appointments, doctors only those booked with them. */
  async function ownFilter(user) {
    if (user.role === 'patient') return { patientId: user._id };
    const doctor = await doctors.findOne({ userId: user._id });
    if (!doctor) throw new HttpError(404, 'Doctor not found');
    return { doctorId: doctor._id };
  }

  return router;
}

function isPast({ date, time }) {
  const now = clinicNow();
  return `${date} ${time}` <= `${now.date} ${now.time}`;
}

const view = (a) => ({
  id: a._id,
  doctorId: a.doctorId,
  doctorName: a.doctorName,
  specialty: a.specialty,
  patientName: a.patientName,
  date: a.date,
  time: a.time,
  reason: a.reason,
  status: a.status,
  past: isPast(a),
});
