// Pure Supabase Database Layer (No static SQLite or local JSON fallback)
import dotenv from 'dotenv';

dotenv.config();

export const DEFAULT_INTRODUCTION =
  'Hello! Namaste! Aapne Aditya ko call kiya hai. Aditya filhaal available nahi hain, lekin main unka personal AI Calling Assistant hoon.\n\nBatayiye, aap kaun bol rahe hain aur kis silsile mein call kiya hai? Main aapka message Aditya tak pahuncha dunga. Dhanyavaad!';

const INITIAL_SETTINGS = {
  owner_name: 'Aditya',
  owner_phone_number: '+91 9696747984',
  owner_profession: 'Software Engineer & Tech Entrepreneur',
  current_mode: 'Meeting Mode',
  auto_answer_enabled: 'true',
  auto_answer_delay_seconds: '5',
  forwarding_number: '+91 9696747984',
  preferred_language: 'Hinglish',
  introduction_greeting: DEFAULT_INTRODUCTION,
  working_hours_start: '09:30',
  working_hours_end: '19:00',
  urgency_transfer_enabled: 'true',
  notification_email: '',
  emergency_notify_sms: 'false',
};

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SECRET_KEY in environment variables.');
  }
  return { url, key };
}

function buildSupabaseHeaders(key, extra = {}) {
  const headers = {
    apikey: key,
    'Content-Type': 'application/json',
    ...extra,
  };
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function supabaseRequest(pathWithQuery, { method = 'GET', body, headers = {} } = {}) {
  const { url, key } = getSupabaseConfig();
  const res = await fetch(`${url}/rest/v1/${pathWithQuery}`, {
    method,
    headers: buildSupabaseHeaders(key, headers),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const errMsg = typeof data === 'object' && data?.message ? data.message : text || `HTTP ${res.status}`;
    const err = new Error(`Supabase REST error (${res.status}): ${errMsg}`);
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }

  return data;
}

function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function normalizeCall(row) {
  if (!row) return null;
  return {
    ...row,
    key_points: parseJsonArray(row.key_points),
    transcript: parseJsonArray(row.transcript),
    callback_requested: Boolean(row.callback_requested),
  };
}

// ── Initialization ───────────────────────────────────────────────────────────
export async function initDatabase() {
  getSupabaseConfig();
  const existingSettings = await supabaseRequest('settings?select=key');
  const existingKeys = new Set((existingSettings || []).map((s) => s.key));
  const missingSettings = Object.entries(INITIAL_SETTINGS)
    .filter(([k]) => !existingKeys.has(k))
    .map(([key, value]) => ({ key, value }));

  if (missingSettings.length > 0) {
    await supabaseRequest('settings', {
      method: 'POST',
      body: missingSettings,
      headers: { Prefer: 'resolution=ignore-duplicates' },
    });
  }

  return { mode: 'supabase' };
}

export function getDatabaseMode() {
  return 'supabase';
}

// ── Settings ─────────────────────────────────────────────────────────────────
export async function getAllSettings() {
  const rows = await supabaseRequest('settings?select=key,value');
  const map = { ...INITIAL_SETTINGS };
  for (const r of rows || []) map[r.key] = r.value;
  return map;
}

export async function upsertSettings(updates) {
  const payload = Object.entries(updates).map(([key, value]) => ({
    key,
    value: value === undefined || value === null ? '' : String(value),
  }));
  await supabaseRequest('settings?on_conflict=key', {
    method: 'POST',
    body: payload,
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
  });
}

// ── Contacts ─────────────────────────────────────────────────────────────────
export async function listContacts() {
  const rows = await supabaseRequest('contacts?select=*&order=name.asc');
  return (rows || []).map((r) => ({ ...r, is_blocked: Boolean(r.is_blocked) }));
}

export async function findContactByPhone(phone) {
  if (!phone) return null;
  const clean = phone.replace(/[^0-9+]/g, '');
  const tail = clean.slice(-10);
  const contacts = await listContacts();
  return (
    contacts.find((c) => {
      const cClean = (c.phone || '').replace(/[^0-9+]/g, '');
      return cClean === clean || (tail.length >= 6 && cClean.endsWith(tail));
    }) || null
  );
}

export async function createContact({ name, phone, email = '', relationship = 'General', notes = '', is_blocked = false }) {
  const rows = await supabaseRequest('contacts', {
    method: 'POST',
    body: { name, phone, email, relationship, notes, is_blocked: Boolean(is_blocked) },
    headers: { Prefer: 'return=representation' },
  });
  return { ...rows[0], is_blocked: Boolean(rows[0].is_blocked) };
}

export async function updateContact(id, fields) {
  const cleanFields = Object.fromEntries(
    Object.entries(fields).filter(([, v]) => v !== undefined)
  );
  if (cleanFields.is_blocked !== undefined) cleanFields.is_blocked = Boolean(cleanFields.is_blocked);

  await supabaseRequest(`contacts?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: cleanFields,
    headers: { Prefer: 'return=minimal' },
  });
}

export async function deleteContact(id) {
  await supabaseRequest(`contacts?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ── Calls ────────────────────────────────────────────────────────────────────
export async function listCalls({ urgency, status, search, limit = 50 } = {}) {
  const params = new URLSearchParams();
  params.set('select', '*');
  params.set('order', 'created_at.desc');
  params.set('limit', String(parseInt(limit, 10) || 50));
  if (urgency && urgency !== 'all') params.set('urgency', `eq.${urgency}`);
  if (status && status !== 'all') params.set('status', `eq.${status}`);
  if (search) {
    const s = search.replace(/[,()]/g, '');
    params.set('or', `(caller_name.ilike.*${s}*,from_number.ilike.*${s}*,summary.ilike.*${s}*)`);
  }
  const rows = await supabaseRequest(`calls?${params.toString()}`);
  return (rows || []).map(normalizeCall);
}

export async function getCallById(id) {
  const rows = await supabaseRequest(`calls?id=eq.${encodeURIComponent(id)}&limit=1`);
  return normalizeCall(rows?.[0]);
}

export async function getCallBySid(callSid) {
  const rows = await supabaseRequest(`calls?call_sid=eq.${encodeURIComponent(callSid)}&limit=1`);
  return normalizeCall(rows?.[0]);
}

export async function createCall(payload) {
  const rowData = {
    call_sid: payload.call_sid,
    direction: payload.direction || 'incoming',
    from_number: payload.from_number,
    to_number: payload.to_number || null,
    contact_id: payload.contact_id || null,
    caller_name: payload.caller_name || 'Unknown Caller',
    status: payload.status || 'ringing',
    mode_at_time: payload.mode_at_time || 'Meeting Mode',
    duration_seconds: payload.duration_seconds || 0,
    urgency: payload.urgency || 'General',
    purpose: payload.purpose || null,
    summary: payload.summary || null,
    action_requested: payload.action_requested || null,
    callback_requested: Boolean(payload.callback_requested),
    key_points: payload.key_points || [],
    transcript: payload.transcript || [],
    notification_sent: payload.notification_sent || 0,
  };

  const rows = await supabaseRequest('calls?on_conflict=call_sid', {
    method: 'POST',
    body: rowData,
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
  });
  return normalizeCall(rows?.[0]);
}

export async function updateCallById(id, fields) {
  const cleanFields = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
  await supabaseRequest(`calls?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: cleanFields,
    headers: { Prefer: 'return=minimal' },
  });
}

export async function updateCallBySid(callSid, fields) {
  const cleanFields = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
  await supabaseRequest(`calls?call_sid=eq.${encodeURIComponent(callSid)}`, {
    method: 'PATCH',
    body: cleanFields,
    headers: { Prefer: 'return=minimal' },
  });
}

export async function deleteCallById(id) {
  await supabaseRequest(`calls?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ── Notifications ────────────────────────────────────────────────────────────
export async function listNotifications() {
  const rows = await supabaseRequest('notifications?select=*&order=created_at.desc&limit=50');
  return (rows || []).map((r) => ({ ...r, is_read: Boolean(r.is_read) }));
}

export async function createNotification({ call_id = null, type, title, message, urgency = 'normal' }) {
  const rows = await supabaseRequest('notifications', {
    method: 'POST',
    body: { call_id, type, title, message, urgency, is_read: false },
    headers: { Prefer: 'return=representation' },
  });
  return { ...rows[0], is_read: Boolean(rows[0].is_read) };
}

export async function markNotificationRead(id) {
  await supabaseRequest(`notifications?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { is_read: true },
    headers: { Prefer: 'return=minimal' },
  });
}

export async function markAllNotificationsRead() {
  await supabaseRequest('notifications?is_read=eq.false', {
    method: 'PATCH',
    body: { is_read: true },
    headers: { Prefer: 'return=minimal' },
  });
}

export async function deleteNotification(id) {
  await supabaseRequest(`notifications?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ── Memories ─────────────────────────────────────────────────────────────────
export async function listMemories() {
  return (await supabaseRequest('memories?select=*&order=created_at.desc')) || [];
}

export async function createMemory({ category = 'Work', key, value }) {
  const rows = await supabaseRequest('memories', {
    method: 'POST',
    body: { category, key, value },
    headers: { Prefer: 'return=representation' },
  });
  return rows[0];
}

export async function deleteMemory(id) {
  await supabaseRequest(`memories?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ── Tasks ────────────────────────────────────────────────────────────────────
export async function listTasks() {
  const rows = await supabaseRequest('tasks?select=*&order=created_at.desc');
  return (rows || []).map((r) => ({ ...r, completed: Boolean(r.completed) }));
}

export async function createTask({ call_id = null, title, description = '', priority = 'Medium' }) {
  const rows = await supabaseRequest('tasks', {
    method: 'POST',
    body: { call_id, title, description, priority, completed: false },
    headers: { Prefer: 'return=representation' },
  });
  return { ...rows[0], completed: Boolean(rows[0].completed) };
}

export async function updateTask(id, fields) {
  const cleanFields = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
  if (cleanFields.completed !== undefined) cleanFields.completed = Boolean(cleanFields.completed);

  await supabaseRequest(`tasks?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: cleanFields,
    headers: { Prefer: 'return=minimal' },
  });
}

export async function deleteTask(id) {
  await supabaseRequest(`tasks?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ── Reminders ────────────────────────────────────────────────────────────────
export async function listReminders() {
  const rows = await supabaseRequest('reminders?select=*&order=remind_at.asc');
  return (rows || []).map((r) => ({ ...r, completed: Boolean(r.completed) }));
}

export async function createReminder({ call_id = null, title, description = '', remind_at }) {
  const rows = await supabaseRequest('reminders', {
    method: 'POST',
    body: { call_id, title, description, remind_at, completed: false },
    headers: { Prefer: 'return=representation' },
  });
  return { ...rows[0], completed: Boolean(rows[0].completed) };
}

export async function updateReminder(id, fields) {
  const cleanFields = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
  if (cleanFields.completed !== undefined) cleanFields.completed = Boolean(cleanFields.completed);

  await supabaseRequest(`reminders?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: cleanFields,
    headers: { Prefer: 'return=minimal' },
  });
}

export async function deleteReminder(id) {
  await supabaseRequest(`reminders?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}
