import { Router } from 'express';
import { listMemories, createMemory, deleteMemory } from '../database/db.js';

const router = Router();

// GET /api/memory
router.get('/', async (_req, res) => {
  const rows = await listMemories();
  res.json(rows);
});

// POST /api/memory
router.post('/', async (req, res) => {
  const { category = 'Work', key, value } = req.body || {};
  if (!key || !value) return res.status(400).json({ error: 'key and value are required' });

  const created = await createMemory({ category, key, value });
  res.json(created);
});

// DELETE /api/memory/:id
router.delete('/:id', async (req, res) => {
  await deleteMemory(req.params.id);
  res.json({ success: true });
});

export default router;
