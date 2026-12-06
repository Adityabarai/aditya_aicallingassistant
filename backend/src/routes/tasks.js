// Tasks routes
import { Router } from 'express';
import { listTasks, createTask, updateTask, deleteTask } from '../database/db.js';

const router = Router();

router.get('/', async (_req, res) => {
  const rows = await listTasks();
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { title, description = '', priority = 'Medium' } = req.body || {};
  if (!title) return res.status(400).json({ error: 'title is required' });
  const created = await createTask({ title, description, priority });
  res.json(created);
});

router.put('/:id', async (req, res) => {
  const { title, description, completed, priority } = req.body || {};
  await updateTask(req.params.id, { title, description, completed, priority });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  await deleteTask(req.params.id);
  res.json({ success: true });
});

export default router;
