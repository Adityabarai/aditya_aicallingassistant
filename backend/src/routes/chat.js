// Chat routes (Gemini AI)
import { Router } from 'express';
import { generateReply } from '../services/geminiService.js';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages array is required' });
    }
    const reply = await generateReply(messages);
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

