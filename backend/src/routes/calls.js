import { Router } from 'express';
import {
  listCalls,
  getCallById,
  getCallBySid,
  createCall,
  updateCallById,
  createTask,
  getAllSettings,
  findContactByPhone,
} from '../database/db.js';
import { telephonyAdapter } from '../services/telephonyAdapter.js';
import {
  generateCallTurn,
  processAudioTurnWithGemini,
  analyzeAndSummarizeCall,
} from '../services/aiCallEngine.js';
import { sendNotification } from '../services/notificationService.js';

const router = Router();

function getBaseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.get('host');
  return `${proto}://${host}`;
}

async function finalizeAndSummarizeCall(callRecord) {
  const transcript = Array.isArray(callRecord.transcript) ? callRecord.transcript : [];
  await telephonyAdapter.terminateCall(callRecord.call_sid);

  const analysis = await analyzeAndSummarizeCall(callRecord, transcript);

  await updateCallById(callRecord.id, {
    status: 'completed',
    caller_name: analysis.caller_name || callRecord.caller_name,
    purpose: analysis.purpose,
    urgency: analysis.urgency,
    summary: analysis.summary,
    action_requested: analysis.action_requested,
    callback_requested: Boolean(analysis.callback_requested),
    key_points: analysis.key_points,
    ended_at: new Date().toISOString(),
  });

  await sendNotification({
    callId: callRecord.id,
    type: 'call_summary',
    title: `Call Summary: ${analysis.caller_name} (${analysis.urgency})`,
    message: `${analysis.summary}\nAction: ${analysis.action_requested}`,
    urgency: analysis.urgency === 'Urgent' ? 'urgent' : 'normal',
  });

  if (analysis.action_requested && !analysis.action_requested.toLowerCase().includes('none')) {
    await createTask({
      call_id: callRecord.id,
      title: `Follow up with ${analysis.caller_name}`,
      description: analysis.action_requested,
      priority: analysis.urgency === 'Urgent' ? 'High' : 'Medium',
    });
  }

  return analysis;
}

async function appendTurnAndNotify(callRecord, callerText, replyText) {
  const transcript = Array.isArray(callRecord.transcript) ? [...callRecord.transcript] : [];

  transcript.push({
    role: 'user',
    text: callerText,
    timestamp: new Date().toISOString(),
  });

  transcript.push({
    role: 'assistant',
    text: replyText,
    timestamp: new Date().toISOString(),
  });

  const lower = callerText.toLowerCase();
  const isUrgent = lower.includes('urgent') || lower.includes('emergency') || lower.includes('zaroori');

  await updateCallById(callRecord.id, {
    transcript,
    ...(isUrgent ? { urgency: 'Urgent' } : {}),
  });

  const session = telephonyAdapter.activeCalls.get(callRecord.call_sid);
  if (session) {
    session.dialogue = transcript;
  }

  if (isUrgent && !callRecord.notification_sent) {
    await sendNotification({
      callId: callRecord.id,
      type: 'urgent_call',
      title: `🚨 Urgent Call from ${callRecord.caller_name || callRecord.from_number}`,
      message: `Caller stated: "${callerText}"`,
      urgency: 'urgent',
    });
  }

  return { transcript, isUrgent };
}

// ── GET /api/calls (Call History) ──────────────────────────────────────────
router.get('/', async (req, res) => {
  const { urgency, status, search, limit = 50 } = req.query;
  const rows = await listCalls({ urgency, status, search, limit });
  res.json(rows);
});

// ── GET /api/calls/live (Active in-progress calls) ──────────────────────────
router.get('/live', async (_req, res) => {
  const live = await telephonyAdapter.getLiveCalls();
  res.json(live);
});

// ── GET /api/calls/:id ─────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  const row = await getCallById(req.params.id);
  if (!row) return res.status(404).json({ error: 'Call record not found' });
  res.json(row);
});

// ── POST /api/calls/simulate-incoming (Web / Test Incoming Call) ───────────
router.post('/simulate-incoming', async (req, res) => {
  const { fromNumber = '+91 9876543211' } = req.body || {};
  const settings = await getAllSettings();
  const callSid = `SIM_${Date.now()}`;

  const result = await telephonyAdapter.processIncomingCall({
    callSid,
    fromNumber,
    toNumber: settings.owner_phone_number || '+91 9876543210',
    provider: 'simulator',
  });

  res.json({
    ...result,
    message: 'Call session initialized with Google Gemini AI.',
  });
});

// ── POST /api/calls/:id/turn (Live text/speech-recognition turn) ───────────
router.post('/:id/turn', async (req, res) => {
  const { text } = req.body || {};
  if (!text) return res.status(400).json({ error: 'text is required' });

  const callRecord = await getCallById(req.params.id);
  if (!callRecord) return res.status(404).json({ error: 'Call record not found' });

  const history = Array.isArray(callRecord.transcript) ? callRecord.transcript : [];
  const replyText = await generateCallTurn(
    { callerPhone: callRecord.from_number, callerName: callRecord.caller_name },
    [...history, { role: 'user', text, timestamp: new Date().toISOString() }]
  );

  const { transcript, isUrgent } = await appendTurnAndNotify(callRecord, text, replyText);
  res.json({ reply: replyText, transcript, isUrgent });
});

// ── POST /api/calls/:id/audio-turn (Direct Audio via Google Gemini) ────────
router.post('/:id/audio-turn', async (req, res) => {
  const { audioBase64, mimeType = 'audio/webm' } = req.body || {};
  if (!audioBase64) return res.status(400).json({ error: 'audioBase64 is required' });

  const callRecord = await getCallById(req.params.id);
  if (!callRecord) return res.status(404).json({ error: 'Call record not found' });

  const history = Array.isArray(callRecord.transcript) ? callRecord.transcript : [];
  const { transcriptText, replyText } = await processAudioTurnWithGemini(
    { callerPhone: callRecord.from_number, callerName: callRecord.caller_name },
    history,
    audioBase64,
    mimeType
  );

  const { transcript, isUrgent } = await appendTurnAndNotify(callRecord, transcriptText, replyText);
  res.json({ callerText: transcriptText, reply: replyText, transcript, isUrgent });
});

// ── POST /api/calls/:id/end (Complete call and summarize) ───────────────────
router.post('/:id/end', async (req, res) => {
  const callRecord = await getCallById(req.params.id);
  if (!callRecord) return res.status(404).json({ error: 'Call record not found' });

  const analysis = await finalizeAndSummarizeCall(callRecord);
  res.json({ success: true, analysis });
});

// ── POST /api/calls/:id/transfer ───────────────────────────────────────────
router.post('/:id/transfer', async (req, res) => {
  const callRecord = await getCallById(req.params.id);
  if (!callRecord) return res.status(404).json({ error: 'Call record not found' });

  const settings = await getAllSettings();
  const forwarding = settings.forwarding_number || settings.owner_phone_number || '+91 9876543210';
  const result = await telephonyAdapter.transferCall(callRecord.call_sid, forwarding);
  res.json(result);
});

// ── GENERIC & FREE ANDROID WEBHOOKS ────────────────────────────────────────
router.post('/webhook/incoming', async (req, res) => {
  const payload = { ...(req.query || {}), ...(req.body || {}) };
  const result = await telephonyAdapter.processIncomingCall({
    callSid: payload.CallSid || payload.callSid,
    fromNumber: payload.From || payload.fromNumber || 'Unknown',
    toNumber: payload.To || payload.toNumber,
    provider: 'android',
  });
  res.json(result);
});

router.post('/webhook/status', async (req, res) => {
  const { CallSid, Status, CallStatus, CallDuration } = { ...(req.query || {}), ...(req.body || {}) };
  const effectiveStatus = CallStatus || Status || 'completed';
  const duration = parseInt(CallDuration || '0', 10);

  if (CallSid) {
    await telephonyAdapter.updateCallStatus(CallSid, effectiveStatus, duration);
    if (['completed', 'busy', 'no-answer', 'failed'].includes(effectiveStatus)) {
      const existing = await getCallBySid(CallSid);
      if (existing && !existing.summary) {
        await finalizeAndSummarizeCall(existing);
      }
    }
  }

  res.json({ received: true });
});

router.post('/webhook/missed', async (req, res) => {
  const { fromNumber = 'Unknown', callerName, reason = 'Unanswered / Busy on Android' } = req.body || {};
  const settings = await getAllSettings();
  const contact = await findContactByPhone(fromNumber);
  const resolvedName = callerName || contact?.name || 'Unknown Caller';

  const callRecord = await createCall({
    call_sid: `MISSED_${Date.now()}`,
    direction: 'incoming',
    from_number: fromNumber,
    to_number: settings.owner_phone_number || '+91 9876543210',
    contact_id: contact?.id || null,
    caller_name: resolvedName,
    status: 'missed',
    mode_at_time: settings.current_mode || 'Busy Mode',
    urgency: contact?.relationship === 'VIP' ? 'Urgent' : 'General',
    purpose: reason,
    summary: `Missed call from ${resolvedName} (${fromNumber}) while Aditya was in ${settings.current_mode || 'Busy Mode'}.`,
    action_requested: 'Call back or message caller when free',
    callback_requested: true,
  });

  await sendNotification({
    callId: callRecord.id,
    type: 'missed_call',
    title: `📵 Missed Call: ${resolvedName}`,
    message: `Number: ${fromNumber}\nMode: ${settings.current_mode || 'Busy Mode'}\nReason: ${reason}`,
    urgency: contact?.relationship === 'VIP' ? 'urgent' : 'important',
  });

  const baseUrl = getBaseUrl(req);
  const autoSmsReply = `Namaste! Main ${settings.owner_name || 'Aditya'} ka AI Assistant hoon. Wo abhi ${settings.current_mode || 'Busy Mode'} me hain. Aap apna message yahan leave kar sakte hain: ${baseUrl}`;

  res.json({
    success: true,
    callId: callRecord.id,
    autoSmsReply,
  });
});

export default router;
