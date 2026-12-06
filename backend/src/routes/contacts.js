import { Router } from 'express';
import { listContacts, createContact, updateContact, deleteContact } from '../database/db.js';
import { isValidPhone, sanitizeString } from '../middleware/security.js';

const router = Router();

// GET /api/contacts
router.get('/', async (_req, res) => {
  const rows = await listContacts();
  res.json(rows);
});

// POST /api/contacts
router.post('/', async (req, res) => {
  const name = sanitizeString(req.body?.name, 100);
  const phone = sanitizeString(req.body?.phone, 30);
  const email = sanitizeString(req.body?.email || '', 120);
  const relationship = sanitizeString(req.body?.relationship || 'General', 40);
  const notes = sanitizeString(req.body?.notes || '', 500);
  const is_blocked = Boolean(req.body?.is_blocked);

  if (!name || !phone) return res.status(400).json({ error: 'name and phone are required' });
  if (!isValidPhone(phone)) return res.status(400).json({ error: 'Invalid phone number format' });

  const created = await createContact({ name, phone, email, relationship, notes, is_blocked });
  res.json(created);
});

// PUT /api/contacts/:id
router.put('/:id', async (req, res) => {
  const { name, phone, email, relationship, notes, is_blocked } = req.body || {};
  if (phone !== undefined && !isValidPhone(phone)) {
    return res.status(400).json({ error: 'Invalid phone number format' });
  }
  await updateContact(req.params.id, {
    ...(name !== undefined ? { name: sanitizeString(name, 100) } : {}),
    ...(phone !== undefined ? { phone: sanitizeString(phone, 30) } : {}),
    ...(email !== undefined ? { email: sanitizeString(email, 120) } : {}),
    ...(relationship !== undefined ? { relationship: sanitizeString(relationship, 40) } : {}),
    ...(notes !== undefined ? { notes: sanitizeString(notes, 500) } : {}),
    is_blocked,
  });
  res.json({ success: true });
});

// DELETE /api/contacts/:id
router.delete('/:id', async (req, res) => {
  await deleteContact(req.params.id);
  res.json({ success: true });
});

export default router;
