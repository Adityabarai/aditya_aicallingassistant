import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase, getDatabaseMode } from './database/db.js';
import callsRouter from './routes/calls.js';
import contactsRouter from './routes/contacts.js';
import settingsRouter from './routes/settings.js';
import notificationsRouter from './routes/notifications.js';
import memoryRouter from './routes/memory.js';
import tasksRouter from './routes/tasks.js';
import remindersRouter from './routes/reminders.js';
import { errorHandler } from './middleware/errorHandler.js';
import { optionalApiAuth, rateLimiter } from './middleware/security.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIST = path.join(__dirname, '../../frontend/dist');
const INDEX_HTML = path.join(FRONTEND_DIST, 'index.html');

let initPromise = null;
export async function ensureDatabaseReady() {
  if (!initPromise) {
    initPromise = initDatabase().catch((err) => {
      initPromise = null;
      console.error('Database init warning:', err.message);
    });
  }
  return initPromise;
}

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────
app.set('trust proxy', 1);
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/api', rateLimiter({ windowMs: 60_000, max: 180 }));
app.use('/api', optionalApiAuth);

// Ensure Supabase settings are initialized on first serverless or server request
app.use('/api', async (_req, _res, next) => {
  await ensureDatabaseReady();
  next();
});

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Aditya AI Call Assistant Backend',
    timestamp: new Date().toISOString(),
    version: '1.2.0',
    database: getDatabaseMode(),
    aiProvider: 'Google Gemini (Free Tier)',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    authEnabled: Boolean(process.env.JARVIS_API_SECRET),
    webhookSignatureEnabled: Boolean(process.env.WEBHOOK_SECRET),
    mode: 'Automatic Call Management',
  });
});

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/calls', callsRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/memory', memoryRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/reminders', remindersRouter);

// ── Serve Built React Frontend in Production (Render Single-Service) ──────────
if (fs.existsSync(INDEX_HTML)) {
  app.use(express.static(FRONTEND_DIST));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(INDEX_HTML);
    }
    return next();
  });
}

// ── Error Handler & 404 ───────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Endpoint not found' }));
app.use(errorHandler);

export default app;
