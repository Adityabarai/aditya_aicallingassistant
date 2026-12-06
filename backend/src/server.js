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

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIST = path.join(__dirname, '../../frontend/dist');
const INDEX_HTML = path.join(FRONTEND_DIST, 'index.html');

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────
app.set('trust proxy', 1);
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Aditya AI Call Assistant Backend',
    timestamp: new Date().toISOString(),
    version: '1.1.0',
    database: getDatabaseMode(),
    aiProvider: 'Google Gemini (Free Tier)',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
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

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;

initDatabase()
  .catch((err) => {
    console.error('Database init warning:', err.message);
  })
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Aditya AI Call Assistant Server running on port ${PORT}`);
      console.log(`   Database Mode: ${getDatabaseMode()}`);
      console.log(`   AI Provider: Google Gemini (${process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'})`);
      console.log(`   Android / Missed-Call Webhook: /api/calls/webhook/missed`);
    });
  });
