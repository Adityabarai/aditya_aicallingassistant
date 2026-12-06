import { Router } from 'express';
import { getAllSettings, upsertSettings } from '../database/db.js';
import { sendNotification } from '../services/notificationService.js';

const router = Router();

// GET /api/settings
router.get('/', async (_req, res) => {
  const settings = await getAllSettings();
  res.json(settings);
});

// PUT /api/settings
router.put('/', async (req, res) => {
  const updates = req.body || {};
  await upsertSettings(updates);
  res.json({ success: true, updated: Object.keys(updates).length });
});

// POST /api/settings/test-telegram
router.post('/test-telegram', async (_req, res) => {
  const result = await sendNotification({
    type: 'system',
    title: 'Aditya AI Call Assistant - Test Alert',
    message: 'System test message: Telegram webhook connection is functioning properly.',
    urgency: 'normal',
  });
  res.json(result);
});

export default router;
