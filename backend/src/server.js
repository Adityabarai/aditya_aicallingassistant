import dotenv from 'dotenv';
import app, { ensureDatabaseReady } from './app.js';
import { getDatabaseMode } from './database/db.js';

dotenv.config();

const PORT = process.env.PORT || 4000;

ensureDatabaseReady().finally(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Aditya AI Call Assistant Server running on port ${PORT}`);
    console.log(`   Database Mode: ${getDatabaseMode()}`);
    console.log(`   AI Provider: Google Gemini (${process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'})`);
    console.log(`   Android / Missed-Call Webhook: /api/calls/webhook/missed`);
  });
});
