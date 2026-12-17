import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAuth } from './auth.js';
import { triage } from './ml/triage.js';
import { adminRoutes } from './routes/admin.js';
import { appointmentRoutes } from './routes/appointments.js';
import { authRoutes } from './routes/auth.js';
import { doctorRoutes } from './routes/doctors.js';
import { HttpError, SPECIALTIES, parse, schemas } from './validation.js';

const frontendDir = fileURLToPath(new URL('../../frontend/dist/frontend/browser', import.meta.url));

const limit = (minutes, max) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again later.' },
  });

/** ctx = { db, jwtSecret, frontendOrigin, suggest, assist, authLimit } */
export function createApp(ctx) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: ctx.frontendOrigin }));
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/config', (_req, res) =>
    res.json({ specialties: SPECIALTIES, aiEnabled: Boolean(ctx.suggest) }),
  );
  app.use('/api/auth', limit(15, ctx.authLimit ?? 50), authRoutes(ctx));
  app.use('/api/doctors', doctorRoutes(ctx));
  app.use('/api/appointments', appointmentRoutes(ctx));
  app.use('/api/admin', adminRoutes(ctx));

  // First the own network in ml/triage.js, which runs on this server. The text is only sent to
  // Claude when the network is unsure and the patient has agreed.
  app.post('/api/suggest-specialty', limit(60, 60), requireAuth(ctx, 'patient'), async (req, res) => {
    const { text, allowAi } = parse(schemas.suggestion, req.body);
    const own = triage(text);
    if (own.confident) {
      const { specialty, urgent, because } = own;
      return res.json({ specialty, urgent, because, source: 'local' });
    }
    if (ctx.suggest && allowAi) {
      try {
        const answer = await ctx.suggest(text);
        const urgent = answer.urgent || own.urgent;
        return res.json({ specialty: answer.specialty, urgent, because: [], source: 'claude' });
      } catch (error) {
        // Log only the error type: the text may contain health information.
        console.error('AI suggestion failed:', error.name);
      }
    }
    res.json({ specialty: null, urgent: own.urgent, because: [], source: 'unsure' });
  });

  app.post('/api/assistant', limit(60, 30), requireAuth(ctx, 'patient'), async (req, res) => {
    if (!ctx.assist) throw new HttpError(503, 'The assistant is switched off');
    const { messages } = parse(schemas.chat, req.body);
    try {
      const { reply, proposal } = await ctx.assist(ctx.db, messages);
      res.json({ reply, proposal, urgent: triage(messages.at(-1).text).urgent });
    } catch (error) {
      console.error('Assistant failed:', error.name);
      throw new HttpError(502, 'The assistant is not available. Please use the doctor list.');
    }
  });

  app.use('/api', () => {
    throw new HttpError(404, 'Not found');
  });

  // After "npm run build" in /frontend, the backend also serves the website.
  if (existsSync(frontendDir)) {
    app.use(express.static(frontendDir));
    app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: frontendDir }));
  }

  // Express needs all four parameters to recognise this as the error handler.
  app.use((error, _req, res, _next) => {
    const status = error.status ?? 500;
    if (status >= 500 && !(error instanceof HttpError)) console.error(error);
    const known = error instanceof HttpError;
    res.status(status).json({
      error: known ? error.message : status < 500 ? 'Invalid request' : 'Something went wrong',
    });
  });

  return app;
}
