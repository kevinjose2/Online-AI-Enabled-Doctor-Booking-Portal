import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { HttpError } from './validation.js';

export const hashPassword = (password) => bcrypt.hash(password, 12);
export const checkPassword = (password, hash) => bcrypt.compare(password, hash);

export const createToken = (user, secret) =>
  jwt.sign({}, secret, { subject: user._id.toString(), expiresIn: '2h', algorithm: 'HS256' });

/**
 * Middleware that requires a valid login and, optionally, one of the given roles.
 * The user is loaded on every request, so a deleted account loses access at once.
 */
export const requireAuth =
  ({ db, jwtSecret }, ...roles) =>
  async (req, _res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    let payload;
    try {
      if (scheme !== 'Bearer') throw new Error('No token');
      payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw new HttpError(401, 'Please log in');
    }
    const user = await db
      .collection('users')
      .findOne({ _id: new ObjectId(payload.sub) }, { projection: { passwordHash: 0 } });
    if (!user) throw new HttpError(401, 'Please log in');
    if (roles.length && !roles.includes(user.role)) {
      throw new HttpError(403, 'You do not have access to this');
    }
    req.user = user;
    next();
  };
