// API Service for Aditya AI Call Assistant
import type { CallRecord, Contact, AppNotification, MemoryItem, TaskItem, ReminderItem, SystemSettings } from '../types';

const BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:4000/api');

// Health Check
export async function checkHealth() {
  const res = await fetch(`${BASE_URL}/health`);
  return res.json();
}

// ── Settings ───────────────────────────────────────────────────────────────
export async function getSettings(): Promise<SystemSettings> {
  const res = await fetch(`${BASE_URL}/settings`);
  return res.json();
}

export async function updateSettings(settings: Partial<SystemSettings>) {
  const res = await fetch(`${BASE_URL}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  return res.json();
}

export async function testTelegram() {
  const res = await fetch(`${BASE_URL}/settings/test-telegram`, { method: 'POST' });
  return res.json();
}

// ── Calls ──────────────────────────────────────────────────────────────────
export async function getCalls(filters?: { urgency?: string; status?: string; search?: string }): Promise<CallRecord[]> {
  const params = new URLSearchParams();
  if (filters?.urgency) params.append('urgency', filters.urgency);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.search) params.append('search', filters.search);

  const res = await fetch(`${BASE_URL}/calls?${params.toString()}`);
  return res.json();
}

export async function getLiveCalls() {
  const res = await fetch(`${BASE_URL}/calls/live`);
  return res.json();
}

export async function getCallById(id: number): Promise<CallRecord> {
  const res = await fetch(`${BASE_URL}/calls/${id}`);
  return res.json();
}

export async function simulateIncomingCall(data?: { fromNumber?: string; callerName?: string }) {
  const res = await fetch(`${BASE_URL}/calls/simulate-incoming`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {}),
  });
  return res.json();
}

export async function sendCallTurn(callId: number, text: string) {
  const res = await fetch(`${BASE_URL}/calls/${callId}/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return res.json();
}

export async function endCall(callId: number) {
  const res = await fetch(`${BASE_URL}/calls/${callId}/end`, {
    method: 'POST',
  });
  return res.json();
}

export async function transferCall(callId: number) {
  const res = await fetch(`${BASE_URL}/calls/${callId}/transfer`, {
    method: 'POST',
  });
  return res.json();
}

// ── Contacts ───────────────────────────────────────────────────────────────
export async function getContacts(): Promise<Contact[]> {
  const res = await fetch(`${BASE_URL}/contacts`);
  return res.json();
}

export async function createContact(data: Partial<Contact>) {
  const res = await fetch(`${BASE_URL}/contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function updateContact(id: number, data: Partial<Contact>) {
  const res = await fetch(`${BASE_URL}/contacts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteContact(id: number) {
  const res = await fetch(`${BASE_URL}/contacts/${id}`, { method: 'DELETE' });
  return res.json();
}

// ── Notifications ──────────────────────────────────────────────────────────
export async function getNotifications(): Promise<AppNotification[]> {
  const res = await fetch(`${BASE_URL}/notifications`);
  return res.json();
}

export async function markNotificationRead(id: number) {
  const res = await fetch(`${BASE_URL}/notifications/${id}/read`, { method: 'PUT' });
  return res.json();
}

export async function markAllNotificationsRead() {
  const res = await fetch(`${BASE_URL}/notifications/read-all`, { method: 'PUT' });
  return res.json();
}

export async function deleteNotification(id: number) {
  const res = await fetch(`${BASE_URL}/notifications/${id}`, { method: 'DELETE' });
  return res.json();
}

// ── Memory ─────────────────────────────────────────────────────────────────
export async function getMemories(): Promise<MemoryItem[]> {
  const res = await fetch(`${BASE_URL}/memory`);
  return res.json();
}

export async function createMemory(data: Partial<MemoryItem>) {
  const res = await fetch(`${BASE_URL}/memory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteMemory(id: number) {
  const res = await fetch(`${BASE_URL}/memory/${id}`, { method: 'DELETE' });
  return res.json();
}

// ── Tasks & Reminders ──────────────────────────────────────────────────────
export async function getTasks(): Promise<TaskItem[]> {
  const res = await fetch(`${BASE_URL}/tasks`);
  return res.json();
}

export async function createTask(data: Partial<TaskItem>) {
  const res = await fetch(`${BASE_URL}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function updateTask(id: number, data: Partial<TaskItem>) {
  const res = await fetch(`${BASE_URL}/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteTask(id: number) {
  const res = await fetch(`${BASE_URL}/tasks/${id}`, { method: 'DELETE' });
  return res.json();
}

export async function getReminders(): Promise<ReminderItem[]> {
  const res = await fetch(`${BASE_URL}/reminders`);
  return res.json();
}

export async function createReminder(data: Partial<ReminderItem>) {
  const res = await fetch(`${BASE_URL}/reminders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteReminder(id: number) {
  const res = await fetch(`${BASE_URL}/reminders/${id}`, { method: 'DELETE' });
  return res.json();
}
