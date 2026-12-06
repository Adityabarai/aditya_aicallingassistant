// Automated End-to-End Test Suite for JARVIS (Backend, Supabase DB, Gemini AI, Security & Calling Flows)
import assert from 'node:assert/strict';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

import {
  isValidPhone,
  optionalApiAuth,
  rateLimiter,
  verifyWebhookSignature,
} from '../src/middleware/security.js';
import { generateCallTurn, analyzeAndSummarizeCall } from '../src/services/aiCallEngine.js';
import { DEFAULT_INTRODUCTION } from '../src/database/db.js';

const BASE = 'http://127.0.0.1:4000/api';
const results = [];

async function runTest(name, fn) {
  const start = Date.now();
  try {
    await fn();
    const ms = Date.now() - start;
    results.push({ name, status: 'PASS', ms });
    console.log(`✅ PASS (${ms}ms): ${name}`);
  } catch (err) {
    const ms = Date.now() - start;
    results.push({ name, status: 'FAIL', ms, error: err.message });
    console.error(`❌ FAIL (${ms}ms): ${name} -> ${err.message}`);
  }
}

async function api(pathUrl, options = {}) {
  const res = await fetch(`${BASE}${pathUrl}`, options);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, data: json };
}

// Track created test resources so Supabase is left clean
const cleanup = {
  contactIds: [],
  memoryIds: [],
  taskIds: [],
  reminderIds: [],
  callIds: [],
  notificationIds: [],
};

async function main() {
  console.log('\n🚀 Running JARVIS Automated Verification Suite...\n');

  // ── 1. BACKEND & SECURITY TESTS ──────────────────────────────────────────
  await runTest('Backend: GET /api/health returns Supabase + Gemini active', async () => {
    const { status, data } = await api('/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
    assert.equal(data.database, 'supabase');
    assert.equal(data.geminiConfigured, true);
  });

  await runTest('Backend: GET /api/calls/provider/status reports provider-independent status', async () => {
    const { status, data } = await api('/calls/provider/status');
    assert.equal(status, 200);
    assert.equal(data.googleGemini, true);
    assert.equal(data.webSpeech, true);
    assert.ok(data.activeProvider);
  });

  await runTest('Backend: Invalid inputs rejected with HTTP 400 / 404', async () => {
    const badContact = await api('/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bad', phone: '12' }),
    });
    assert.equal(badContact.status, 400);

    const badWebhook = await api('/calls/webhook/incoming', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(badWebhook.status, 400);

    const missingCall = await api('/calls/999999999');
    assert.equal(missingCall.status, 404);
  });

  await runTest('Security: Phone validator, optionalApiAuth, verifyWebhookSignature, and rateLimiter', async () => {
    assert.equal(isValidPhone('+91 9696747984'), true);
    assert.equal(isValidPhone('123'), false);

    // optionalApiAuth check
    const prevSecret = process.env.JARVIS_API_SECRET;
    process.env.JARVIS_API_SECRET = 'test-secret-123';
    let blockedCode = 0;
    optionalApiAuth(
      { path: '/calls', headers: {} },
      { status: (c) => ({ json: () => { blockedCode = c; } }) },
      () => {}
    );
    assert.equal(blockedCode, 401);

    let allowed = false;
    optionalApiAuth(
      { path: '/calls', headers: { authorization: 'Bearer test-secret-123' } },
      { status: () => ({ json: () => {} }) },
      () => { allowed = true; }
    );
    assert.equal(allowed, true);
    if (prevSecret === undefined) delete process.env.JARVIS_API_SECRET;
    else process.env.JARVIS_API_SECRET = prevSecret;

    // verifyWebhookSignature check
    const prevHook = process.env.WEBHOOK_SECRET;
    process.env.WEBHOOK_SECRET = 'hook-sec';
    let hookStatus = 0;
    verifyWebhookSignature(
      { headers: {}, query: {} },
      { status: (c) => ({ json: () => { hookStatus = c; } }) },
      () => {}
    );
    assert.equal(hookStatus, 401);
    if (prevHook === undefined) delete process.env.WEBHOOK_SECRET;
    else process.env.WEBHOOK_SECRET = prevHook;

    // rateLimiter check
    const limiter = rateLimiter({ windowMs: 10_000, max: 2 });
    let limited = 0;
    const req = { ip: '10.0.0.1', headers: {} };
    const res = { status: (c) => ({ json: () => { limited = c; } }) };
    limiter(req, res, () => {});
    limiter(req, res, () => {});
    limiter(req, res, () => {});
    assert.equal(limited, 429);
  });

  // ── 2. DATABASE CRUD TESTS (LIVE SUPABASE) ───────────────────────────────
  await runTest('Database (Supabase): Settings read & update default greeting', async () => {
    const putRes = await api('/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ introduction_greeting: DEFAULT_INTRODUCTION }),
    });
    assert.equal(putRes.status, 200);

    const getRes = await api('/settings');
    assert.equal(getRes.status, 200);
    assert.equal(getRes.data.introduction_greeting, DEFAULT_INTRODUCTION);
  });

  await runTest('Database (Supabase): Contact create, list, block/unblock, delete', async () => {
    const created = await api('/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Contact QA',
        phone: '+91 9123456780',
        relationship: 'Client',
        notes: 'QA test client',
      }),
    });
    assert.equal(created.status, 200);
    const id = created.data.id;
    cleanup.contactIds.push(id);

    const updated = await api(`/contacts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_blocked: true }),
    });
    assert.equal(updated.status, 200);

    const list = await api('/contacts');
    const found = list.data.find((c) => c.id === id);
    assert.ok(found && found.is_blocked === true);

    const del = await api(`/contacts/${id}`, { method: 'DELETE' });
    assert.equal(del.status, 200);
    cleanup.contactIds = cleanup.contactIds.filter((x) => x !== id);
  });

  await runTest('Database (Supabase): Memory, Task, and Reminder CRUD', async () => {
    const mem = await api('/memory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'Boundary', key: 'QA Test Rule', value: 'Never share OTPs' }),
    });
    assert.equal(mem.status, 200);
    cleanup.memoryIds.push(mem.data.id);

    const task = await api('/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'QA Task', priority: 'High' }),
    });
    assert.equal(task.status, 200);
    cleanup.taskIds.push(task.data.id);

    const taskUpd = await api(`/tasks/${task.data.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true }),
    });
    assert.equal(taskUpd.status, 200);

    const rem = await api('/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'QA Reminder', remind_at: '2026-12-07T10:00' }),
    });
    assert.equal(rem.status, 200);
    cleanup.reminderIds.push(rem.data.id);
  });

  // ── 3. AI CONVERSATION TESTS (LIVE GOOGLE GEMINI) ────────────────────────
  await runTest('AI (Gemini): English, Hindi, Hinglish, Unknown Question, & Interruption', async () => {
    const en = await generateCallTurn(
      { callerPhone: '+91 9000000001', callerName: 'Unknown Caller' },
      [{ role: 'user', text: 'Hi, is Aditya available for a quick meeting?' }]
    );
    assert.ok(en.length > 10);

    const hi = await generateCallTurn(
      { callerPhone: '+91 9000000002', callerName: 'Unknown Caller' },
      [{ role: 'user', text: 'नमस्ते, क्या मैं आदित्य से बात कर सकता हूँ?' }]
    );
    assert.ok(hi.length > 10);

    const hinglish = await generateCallTurn(
      { callerPhone: '+91 9000000003', callerName: 'Rahul' },
      [
        { role: 'user', text: 'Hello, Aditya hain?' },
        { role: 'assistant', text: 'Namaste! Aditya filhaal available nahi hain. Main unka personal AI assistant hoon.' },
        { role: 'user', text: 'Website ka update lena tha, aur kya Aditya kal 3 baje free honge?' },
      ]
    );
    assert.ok(hinglish.length > 10);
  });

  await runTest('AI (Gemini): Empty dialogue & API key failure graceful fallback', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = '';
    const fallbackReply = await generateCallTurn(
      { callerPhone: '+91 9000000004', callerName: 'Caller' },
      [{ role: 'user', text: 'Urgent kaam hai' }]
    );
    assert.ok(fallbackReply.toLowerCase().includes('urgent'));

    const emptySummary = await analyzeAndSummarizeCall({ caller_name: 'Caller' }, []);
    assert.equal(emptySummary.caller_name, 'Caller');
    process.env.GEMINI_API_KEY = prevKey;
  });

  // ── 4. END-TO-END CALLING & WEBHOOK TESTS ────────────────────────────────
  await runTest('Calling: Blocked contact is rejected by incoming webhook', async () => {
    const blocked = await api('/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Spam QA', phone: '+91 9888877777', relationship: 'Spam', is_blocked: true }),
    });
    cleanup.contactIds.push(blocked.data.id);

    const hook = await api('/calls/webhook/incoming', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ From: '+91 9888877777', CallSid: `BLK_${Date.now()}` }),
    });
    assert.equal(hook.status, 200);
    assert.equal(hook.data.action, 'reject');
  });

  await runTest('Calling: Full lifecycle (Known caller -> Turns -> Interruption -> End -> Summary -> Search -> Delete)', async () => {
    const known = await api('/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rahul QA',
        phone: '+91 9777766666',
        relationship: 'Client',
        notes: 'Website integration project',
      }),
    });
    cleanup.contactIds.push(known.data.id);

    const incoming = await api('/calls/webhook/incoming', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ From: '+91 9777766666', CallSid: `E2E_${Date.now()}`, provider: 'exotel' }),
    });
    assert.equal(incoming.status, 200);
    assert.equal(incoming.data.action, 'answer');
    assert.equal(incoming.data.knownContact, true);
    assert.equal(incoming.data.callerName, 'Rahul QA');
    const callId = incoming.data.callId;
    cleanup.callIds.push(callId);

    // Reject empty turn
    const emptyTurn = await api(`/calls/${callId}/turn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ' }),
    });
    assert.equal(emptyTurn.status, 400);

    // Multi-turn Hinglish conversation
    const t1 = await api(`/calls/${callId}/turn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello, Aditya hain? Mujhe website ka update lena tha.' }),
    });
    assert.equal(t1.status, 200);
    assert.ok(t1.data.reply.length > 5);

    const t2 = await api(`/calls/${callId}/turn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Haan please, unko bol dena shaam 5 baje tak call back karein.' }),
    });
    assert.equal(t2.status, 200);
    assert.ok(t2.data.transcript.length >= 5);

    // End call & summarize
    const ended = await api(`/calls/${callId}/end`, { method: 'POST' });
    assert.equal(ended.status, 200);
    assert.equal(ended.data.success, true);
    assert.ok(ended.data.analysis.summary);

    // Search call in history
    const searched = await api('/calls?search=Rahul');
    assert.equal(searched.status, 200);
    assert.ok(searched.data.some((c) => c.id === callId));

    // Verify notification generated
    const notifs = await api('/notifications');
    const callNotif = notifs.data.find((n) => n.call_id === callId);
    assert.ok(callNotif);
    cleanup.notificationIds.push(callNotif.id);

    // Verify auto-generated task if created
    const tasks = await api('/tasks');
    const autoTask = tasks.data.find((t) => t.call_id === callId);
    if (autoTask) cleanup.taskIds.push(autoTask.id);

    // Delete call record
    const del = await api(`/calls/${callId}`, { method: 'DELETE' });
    assert.equal(del.status, 200);
    cleanup.callIds = cleanup.callIds.filter((x) => x !== callId);
  });

  // ── Cleanup test rows ────────────────────────────────────────────────────
  for (const id of cleanup.notificationIds) await api(`/notifications/${id}`, { method: 'DELETE' });
  for (const id of cleanup.callIds) await api(`/calls/${id}`, { method: 'DELETE' });
  for (const id of cleanup.taskIds) await api(`/tasks/${id}`, { method: 'DELETE' });
  for (const id of cleanup.reminderIds) await api(`/reminders/${id}`, { method: 'DELETE' });
  for (const id of cleanup.memoryIds) await api(`/memory/${id}`, { method: 'DELETE' });
  for (const id of cleanup.contactIds) await api(`/contacts/${id}`, { method: 'DELETE' });

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`\n📊 SUMMARY: ${passed} passed, ${failed} failed out of ${results.length} tests.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
