import { Router } from 'express';
import { listContacts, createContact, updateContact, deleteContact } from '../database/db.js';

const router = Router();

// GET /api/contacts
router.get('/', async (_req, res) => {
  const rows = await listContacts();
  res.json(rows);
});

// POST /api/contacts
router.post('/', async (req, res) => {
  const { name, phone, email = '', relationship = 'General', notes = '', is_blocked = false } = req.body || {};
  if (!name || !phone) return res.status(400).json({ error: 'name and phone are required' });

  const created = await createContact({ name, phone, email, relationship, notes, is_blocked });
  res.json(created);
});

// PUT /api/contacts/:id
router.put('/:id', async (req, res) => {
  const { name, phone, email, relationship, notes, is_blocked } = req.body || {};
  await updateContact(req.params.id, { name, phone, email, relationship, notes, is_blocked });
  res.json({ success: true });
});

// DELETE /api/contacts/:id
router.delete('/:id', async (req, res) => {
  await deleteContact(req.params.id);
  res.json({ success: true });
});

export default router;
