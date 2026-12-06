// Reminders routes
import { Router } from 'express';
import { listReminders, createReminder, updateReminder, deleteReminder } from '../database/db.js';

const router = Router();

router.get('/', async (_req, res) => {
  const rows = await listReminders();
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { title, description = '', remind_at } = req.body || {};
  if (!title || !remind_at) return res.status(400).json({ error: 'title and remind_at are required' });
  const created = await createReminder({ title, description, remind_at });
  res.json(created);
});

router.put('/:id', async (req, res) => {
  const { completed, title, description, remind_at } = req.body || {};
  await updateReminder(req.params.id, { completed, title, description, remind_at });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  await deleteReminder(req.params.id);
  res.json({ success: true });
});

export default router;
