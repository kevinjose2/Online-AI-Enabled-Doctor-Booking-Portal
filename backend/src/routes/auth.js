import { Router } from 'express';
import { checkPassword, createToken, hashPassword, requireAuth } from '../auth.js';
import { HttpError, parse, schemas } from '../validation.js';

const publicUser = ({ _id, name, email, role }) => ({ id: _id, name, email, role });

export function authRoutes(ctx) {
  const router = Router();
  const users = ctx.db.collection('users');

  router.post('/register', async (req, res) => {
    const { name, email, password } = parse(schemas.register, req.body);
    // The role is fixed here, so nobody can register as a doctor or admin.
    const user = { name, email, role: 'patient', createdAt: new Date() };
    user.passwordHash = await hashPassword(password);
    try {
      await users.insertOne(user);
    } catch (error) {
      if (error.code === 11000) throw new HttpError(409, 'This e-mail is already registered');
      throw error;
    }
    res.status(201).json({ token: createToken(user, ctx.jwtSecret), user: publicUser(user) });
  });

  router.post('/login', async (req, res) => {
    const { email, password } = parse(schemas.login, req.body);
    const user = await users.findOne({ email });
    if (!user || !(await checkPassword(password, user.passwordHash))) {
      throw new HttpError(401, 'E-mail or password is wrong');
    }
    res.json({ token: createToken(user, ctx.jwtSecret), user: publicUser(user) });
  });

  router.get('/me', requireAuth(ctx), (req, res) => res.json(publicUser(req.user)));

  return router;
}
