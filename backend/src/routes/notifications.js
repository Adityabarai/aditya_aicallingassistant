import { Router } from 'express';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from '../database/db.js';

const router = Router();

// GET /api/notifications
router.get('/', async (_req, res) => {
  const rows = await listNotifications();
  res.json(rows);
});

// PUT /api/notifications/read-all
router.put('/read-all', async (_req, res) => {
  await markAllNotificationsRead();
  res.json({ success: true });
});

// PUT /api/notifications/:id/read
router.put('/:id/read', async (req, res) => {
  await markNotificationRead(req.params.id);
  res.json({ success: true });
});

// DELETE /api/notifications/:id
router.delete('/:id', async (req, res) => {
  await deleteNotification(req.params.id);
  res.json({ success: true });
});

export default router;
