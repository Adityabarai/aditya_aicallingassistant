import { Router } from 'express';
import {
  listCalls,
  getCallById,
  getCallBySid,
  createCall,
  updateCallById,
  deleteCallById,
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
import { sanitizeString, verifyWebhookSignature } from '../middleware/security.js';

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

// ── GET /api/calls/provider/status ─────────────────────────────────────────
router.get('/provider/status', async (_req, res) => {
  const status = await telephonyAdapter.getProviderStatus();
  res.json(status);
});

// ── GET /api/calls/:id ─────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  const row = await getCallById(req.params.id);
  if (!row) return res.status(404).json({ error: 'Call record not found' });
  res.json(row);
});

// ── DELETE /api/calls/:id ──────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  const row = await getCallById(req.params.id);
  if (!row) return res.status(404).json({ error: 'Call record not found' });
  await telephonyAdapter.terminateCall(row.call_sid);
  await deleteCallById(req.params.id);
  res.json({ success: true });
});

// ── POST /api/calls/simulate-incoming (Web / Test Incoming Call) ───────────
router.post('/simulate-incoming', async (req, res) => {
  const fromNumber = sanitizeString(req.body?.fromNumber || '+91 9000000000', 30);
  const callerName = sanitizeString(req.body?.callerName || 'Test Caller', 80);
  const settings = await getAllSettings();
  const callSid = `SIM_${Date.now()}`;

  const result = await telephonyAdapter.processIncomingCall({
    callSid,
    fromNumber,
    toNumber: settings.owner_phone_number || '+91 9696747984',
    callerName,
    provider: 'simulator',
  });

  res.json({
    ...result,
    message: 'Simulated call session initialized with Google Gemini AI.',
  });
});

// ── POST /api/calls/:id/turn (Live text/speech-recognition turn) ───────────
router.post('/:id/turn', async (req, res) => {
  const text = sanitizeString(req.body?.text, 2000);
  if (!text) return res.status(400).json({ error: 'text is required' });

  const callRecord = await getCallById(req.params.id);
  if (!callRecord) return res.status(404).json({ error: 'Call record not found' });

  const contact = await findContactByPhone(callRecord.from_number);
  const history = Array.isArray(callRecord.transcript) ? callRecord.transcript : [];
  const replyText = await generateCallTurn(
    {
      callerPhone: callRecord.from_number,
      callerName: callRecord.caller_name,
      callerRelationship: contact?.relationship || 'Unknown',
      callerNotes: contact?.notes || '',
    },
    [...history, { role: 'user', text, timestamp: new Date().toISOString() }]
  );

  const { transcript, isUrgent } = await appendTurnAndNotify(callRecord, text, replyText);
  res.json({ reply: replyText, transcript, isUrgent });
});

// ── POST /api/calls/:id/audio-turn (Direct Audio via Google Gemini) ────────
router.post('/:id/audio-turn', async (req, res) => {
  const { audioBase64, mimeType = 'audio/webm' } = req.body || {};
  if (!audioBase64 || typeof audioBase64 !== 'string') {
    return res.status(400).json({ error: 'audioBase64 is required' });
  }

  const callRecord = await getCallById(req.params.id);
  if (!callRecord) return res.status(404).json({ error: 'Call record not found' });

  const contact = await findContactByPhone(callRecord.from_number);
  const history = Array.isArray(callRecord.transcript) ? callRecord.transcript : [];
  const { transcriptText, replyText } = await processAudioTurnWithGemini(
    {
      callerPhone: callRecord.from_number,
      callerName: callRecord.caller_name,
      callerRelationship: contact?.relationship || 'Unknown',
      callerNotes: contact?.notes || '',
    },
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
  const forwarding = settings.forwarding_number || settings.owner_phone_number || '+91 9696747984';
  const result = await telephonyAdapter.transferCall(callRecord.call_sid, forwarding);
  if (result.success) {
    await updateCallById(callRecord.id, { status: 'forwarded' });
  }
  res.json(result);
});

// ── PROVIDER-INDEPENDENT & ANDROID WEBHOOKS ────────────────────────────────
async function handleIncomingWebhook(req, res) {
  const payload = { ...(req.query || {}), ...(req.body || {}) };
  const fromNumber = sanitizeString(payload.From || payload.CallFrom || payload.fromNumber || '', 30);
  if (!fromNumber) {
    return res.status(400).json({ error: 'Caller phone number (From / fromNumber) is required' });
  }

  const result = await telephonyAdapter.processIncomingCall({
    callSid: sanitizeString(payload.CallSid || payload.callSid || '', 80) || undefined,
    fromNumber,
    toNumber: sanitizeString(payload.To || payload.CallTo || payload.toNumber || '', 30) || undefined,
    callerName: sanitizeString(payload.callerName || '', 80) || undefined,
    provider: sanitizeString(payload.provider || 'webhook', 30),
  });

  if (req.query.format === 'xml' || (req.headers.accept && req.headers.accept.includes('application/xml'))) {
    res.type('application/xml');
    if (result.action === 'reject') return res.send('<Response><Hangup/></Response>');
    if (result.action === 'forward') return res.send(`<Response><Dial>${result.forwardTo}</Dial></Response>`);
    return res.send(`<Response><Say>${result.greeting}</Say></Response>`);
  }

  res.json(result);
}

router.get('/webhook/incoming', verifyWebhookSignature, handleIncomingWebhook);
router.post('/webhook/incoming', verifyWebhookSignature, handleIncomingWebhook);

// ── EXOTEL GREETING APPLET (HEAD + GET returning text/plain) ───────────────
async function handleExotelGreeting(req, res) {
  const payload = { ...(req.query || {}), ...(req.body || {}) };
  const fromNumber = sanitizeString(payload.From || payload.CallFrom || 'Unknown', 30);
  const toNumber = sanitizeString(payload.To || payload.CallTo || '', 30);
  const callSid = sanitizeString(payload.CallSid || `EXO_${Date.now()}`, 80);

  const availability = await telephonyAdapter.getAvailabilityStatus();

  if (req.method === 'HEAD') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).end();
  }

  const result = await telephonyAdapter.processIncomingCall({
    callSid,
    fromNumber,
    toNumber,
    provider: 'exotel',
  });

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  if (result.action === 'reject') {
    return res.send('Sorry, this number is blocked.');
  }
  return res.send(result.greeting || availability.greeting);
}

router.head('/webhook/exotel-greeting', verifyWebhookSignature, handleExotelGreeting);
router.get('/webhook/exotel-greeting', verifyWebhookSignature, handleExotelGreeting);

// ── EXOTEL PASSTHRU APPLET (Captures RecordingUrl -> Gemini Transcription) ─
async function handleExotelPassthru(req, res) {
  const payload = { ...(req.query || {}), ...(req.body || {}) };
  const callSid = sanitizeString(payload.CallSid || `EXO_${Date.now()}`, 80);
  const fromNumber = sanitizeString(payload.From || payload.CallFrom || 'Unknown', 30);
  const toNumber = sanitizeString(payload.To || payload.CallTo || '', 30);
  const recordingUrl = sanitizeString(payload.RecordingUrl || '', 500);
  const digits = sanitizeString(payload.digits || payload.Digits || '', 20).replace(/"/g, '');

  let callRecord = await getCallBySid(callSid);
  if (!callRecord) {
    const initRes = await telephonyAdapter.processIncomingCall({
      callSid,
      fromNumber,
      toNumber,
      provider: 'exotel',
    });
    if (initRes.callId) {
      callRecord = await getCallById(initRes.callId);
    }
  }

  if (callRecord && recordingUrl) {
    try {
      const headers = {};
      const exoKey = process.env.EXOTEL_API_KEY;
      const exoToken = process.env.EXOTEL_API_TOKEN;
      if (exoKey && exoToken) {
        headers.Authorization = `Basic ${Buffer.from(`${exoKey}:${exoToken}`).toString('base64')}`;
      }
      const audioRes = await fetch(recordingUrl, { headers });
      if (audioRes.ok) {
        const buf = Buffer.from(await audioRes.arrayBuffer());
        const base64 = buf.toString('base64');
        const mimeType = recordingUrl.toLowerCase().endsWith('.wav') ? 'audio/wav' : 'audio/mp3';
        const history = Array.isArray(callRecord.transcript) ? callRecord.transcript : [];
        const { transcriptText, replyText } = await processAudioTurnWithGemini(
          { callerPhone: callRecord.from_number, callerName: callRecord.caller_name },
          history,
          base64,
          mimeType
        );
        await appendTurnAndNotify(callRecord, transcriptText, replyText);
        callRecord = await getCallById(callRecord.id);
      }
    } catch (err) {
      console.error('Exotel recording fetch/transcribe failed:', err.message);
    }
  } else if (callRecord && digits) {
    await appendTurnAndNotify(callRecord, `Pressed keypad digits: ${digits}`, 'Noted.');
    callRecord = await getCallById(callRecord.id);
  }

  if (callRecord) {
    await finalizeAndSummarizeCall(callRecord);
  }

  // Empty 200 OK instructs Exotel Sync Passthru to proceed to next applet
  return res.status(200).send('');
}

router.get('/webhook/exotel-passthru', verifyWebhookSignature, handleExotelPassthru);
router.post('/webhook/exotel-passthru', verifyWebhookSignature, handleExotelPassthru);

router.post('/webhook/status', verifyWebhookSignature, async (req, res) => {
  const { CallSid, Status, CallStatus, CallDuration } = { ...(req.query || {}), ...(req.body || {}) };
  const effectiveStatus = sanitizeString(CallStatus || Status || 'completed', 30);
  const duration = parseInt(CallDuration || '0', 10) || 0;

  if (!CallSid) return res.status(400).json({ error: 'CallSid is required' });

  await telephonyAdapter.updateCallStatus(CallSid, effectiveStatus, duration);
  if (['completed', 'busy', 'no-answer', 'failed'].includes(effectiveStatus)) {
    const existing = await getCallBySid(CallSid);
    if (existing && !existing.summary) {
      await finalizeAndSummarizeCall(existing);
    }
  }

  res.json({ received: true });
});

router.post('/webhook/missed', verifyWebhookSignature, async (req, res) => {
  const fromNumber = sanitizeString(req.body?.fromNumber || 'Unknown', 30);
  const callerName = sanitizeString(req.body?.callerName || '', 80);
  const reason = sanitizeString(req.body?.reason || 'Unanswered / Busy on Android', 200);
  const settings = await getAllSettings();
  const contact = await findContactByPhone(fromNumber);
  const resolvedName = callerName || contact?.name || 'Unknown Caller';

  const callRecord = await createCall({
    call_sid: `MISSED_${Date.now()}`,
    direction: 'incoming',
    from_number: fromNumber,
    to_number: settings.owner_phone_number || '+91 9696747984',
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
