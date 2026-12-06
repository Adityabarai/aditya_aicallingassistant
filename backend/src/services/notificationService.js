// Notification service for Aditya AI Call Assistant
import { createNotification, getAllSettings, updateCallById } from '../database/db.js';

export async function sendNotification({ callId, type, title, message, urgency = 'normal' }) {
  // 1. Always record in dashboard notifications table
  const created = await createNotification({
    call_id: callId || null,
    type,
    title,
    message,
    urgency,
  });

  // 2. Fetch external notification settings (Telegram)
  const settings = await getAllSettings();
  const botToken = settings.telegram_bot_token || process.env.TELEGRAM_BOT_TOKEN;
  const chatId = settings.telegram_chat_id || process.env.TELEGRAM_CHAT_ID;

  const externalDelivery = { telegram: false, email: false };

  // 3. Attempt Telegram delivery if configured (100% Free)
  if (botToken && chatId) {
    try {
      const tgText = `🔔 *Aditya AI Call Assistant Alert*\n\n*${title}*\n${message}\n\nUrgency: ${urgency.toUpperCase()}`;
      const tgUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
      const res = await fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: tgText,
          parse_mode: 'Markdown',
        }),
      });
      externalDelivery.telegram = res.ok;
    } catch (err) {
      console.warn('Telegram notification delivery failed:', err.message);
    }
  }

  // Update call record to indicate notification was sent
  if (callId) {
    await updateCallById(callId, { notification_sent: 1 });
  }

  return {
    notificationId: created.id,
    deliveredToDashboard: true,
    externalDelivery,
  };
}
