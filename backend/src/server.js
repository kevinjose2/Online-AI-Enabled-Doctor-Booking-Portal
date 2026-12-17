import { createSuggester } from './ai.js';
import { createAssistant } from './assistant.js';
import { createApp } from './app.js';
import { connectDb } from './db.js';

const { MONGODB_URI, JWT_SECRET } = process.env;
if (!MONGODB_URI) throw new Error('MONGODB_URI is missing. See .env.example');
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET is missing or shorter than 32 characters. See .env.example');
}

const { db } = await connectDb(MONGODB_URI, process.env.DB_NAME || 'doctor_booking');
const ai = {
  apiKey: process.env.ANTHROPIC_API_KEY,
  model: process.env.AI_MODEL || 'claude-haiku-5-5',
};
const app = createApp({
  db,
  jwtSecret: JWT_SECRET,
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:4200',
  suggest: createSuggester(ai),
  assist: createAssistant(ai),
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
