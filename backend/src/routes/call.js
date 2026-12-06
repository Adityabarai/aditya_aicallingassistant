// Call routes
import { Router } from 'express';
import { generateCallScript, initiateCall } from '../services/callingService.js';
import db from '../database/db.js';

const router = Router();

// Preview call script (no real call placed)
router.post('/preview', async (req, res) => {
  const { phone, purpose, contactId } = req.body;
  if (!phone || !purpose) return res.status(400).json({ error: 'phone and purpose are required' });

  const script = await generateCallScript(phone, purpose);

  // Log the preview
  db.prepare('INSERT INTO call_logs (phone, purpose, status) VALUES (?, ?, ?)').run(phone, purpose, 'previewed');

  res.json({ script, status: 'previewed', message: 'Preview only — no real call has been placed.' });
});

// Initiate call (requires telephony provider)
router.post('/initiate', async (req, res) => {
  const { phone, purpose, script } = req.body;
  if (!phone || !purpose) return res.status(400).json({ error: 'phone and purpose are required' });

  const result = await initiateCall(phone, purpose, script);
  const status = result.success ? 'initiated' : 'failed';
  db.prepare('INSERT INTO call_logs (phone, purpose, status) VALUES (?, ?, ?)').run(phone, purpose, status);

  res.json(result);
});

// Call logs
router.get('/logs', (_req, res) => {
  const rows = db.prepare('SELECT * FROM call_logs ORDER BY created_at DESC').all();
  res.json(rows);
});

export default router;

