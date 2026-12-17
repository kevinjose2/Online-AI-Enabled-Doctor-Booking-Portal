import { ObjectId } from 'mongodb';
import { z } from 'zod';

export const SPECIALTIES = [
  'General Practice',
  'Cardiology',
  'Dermatology',
  'Neurology',
  'Orthopaedics',
  'Paediatrics',
  'Gynaecology',
  'ENT',
  'Ophthalmology',
  'Psychiatry',
];

const name = z.string().trim().min(2).max(80);
const email = z.string().trim().toLowerCase().pipe(z.email().max(200));
// bcrypt only uses the first 72 bytes of a password.
const password = z
  .string()
  .min(10, 'Password must have at least 10 characters')
  .refine((p) => Buffer.byteLength(p) <= 72, 'Password is too long');
const date = z.iso.date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must look like 09:30');
const id = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');

export const schemas = {
  register: z.object({ name, email, password }),
  login: z.object({ email, password: z.string().min(1).max(200) }),
  booking: z.object({ doctorId: id, date, time, reason: z.string().trim().max(300).default('') }),
  doctor: z.object({
    name,
    email,
    password,
    specialty: z.enum(SPECIALTIES),
    bio: z.string().trim().max(500).default(''),
  }),
  availability: z.object({
    availability: z
      .array(
        z
          .object({ weekday: z.number().int().min(1).max(7), start: time, end: time })
          .refine((b) => b.start < b.end, 'End time must be after start time'),
      )
      .max(21),
  }),
  suggestion: z.object({ text: z.string().trim().min(5).max(500), allowAi: z.boolean().default(false) }),
  // The chat is sent with every request, because the server does not store it.
  chat: z.object({
    messages: z
      .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().trim().min(1).max(1000) }))
      .min(1)
      .max(20)
      .refine((m) => m.every((x, i) => x.role === (i % 2 ? 'assistant' : 'user')), 'Invalid order')
      .refine((m) => m.length % 2 === 1, 'The last message must be from the user'),
  }),
  slotQuery: z.object({ from: date, days: z.coerce.number().int().min(1).max(31).default(7) }),
};

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function parse(schema, value) {
  const result = schema.safeParse(value ?? {});
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new HttpError(400, [issue.path.join('.'), issue.message].filter(Boolean).join(': '));
  }
  return result.data;
}

export function parseId(value) {
  return new ObjectId(parse(id, value));
}
