// API Service for Aditya AI Call Assistant
import type { CallRecord, Contact, AppNotification, MemoryItem, TaskItem, ReminderItem, SystemSettings } from '../types';

const BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:4000/api');

async function requestJson<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, init);
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status}) for ${path}`);
  }
  return data as T;
}

// Health Check
export function checkHealth() {
  return requestJson('/health');
}

// ── Settings ───────────────────────────────────────────────────────────────
export function getSettings(): Promise<SystemSettings> {
  return requestJson<SystemSettings>('/settings');
}

export function updateSettings(settings: Partial<SystemSettings>) {
  return requestJson('/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
}

export function testTelegram() {
  return requestJson('/settings/test-telegram', { method: 'POST' });
}

// ── Calls ──────────────────────────────────────────────────────────────────
export function getCalls(filters?: { urgency?: string; status?: string; search?: string }): Promise<CallRecord[]> {
  const params = new URLSearchParams();
  if (filters?.urgency) params.append('urgency', filters.urgency);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.search) params.append('search', filters.search);
  return requestJson<CallRecord[]>(`/calls?${params.toString()}`);
}

export function getLiveCalls() {
  return requestJson('/calls/live');
}

export function getProviderStatus() {
  return requestJson('/calls/provider/status');
}

export function getCallById(id: number): Promise<CallRecord> {
  return requestJson<CallRecord>(`/calls/${id}`);
}

export function deleteCall(id: number) {
  return requestJson(`/calls/${id}`, { method: 'DELETE' });
}

export function simulateIncomingCall(data?: { fromNumber?: string; callerName?: string }) {
  return requestJson('/calls/simulate-incoming', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {}),
  });
}

export function sendCallTurn(callId: number, text: string) {
  return requestJson(`/calls/${callId}/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
}

export function sendAudioCallTurn(callId: number, audioBase64: string, mimeType = 'audio/webm') {
  return requestJson(`/calls/${callId}/audio-turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType }),
  });
}

export function endCall(callId: number) {
  return requestJson(`/calls/${callId}/end`, { method: 'POST' });
}

export function transferCall(callId: number) {
  return requestJson(`/calls/${callId}/transfer`, { method: 'POST' });
}

// ── Contacts ───────────────────────────────────────────────────────────────
export function getContacts(): Promise<Contact[]> {
  return requestJson<Contact[]>('/contacts');
}

export function createContact(data: Partial<Contact>) {
  return requestJson('/contacts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function updateContact(id: number, data: Partial<Contact>) {
  return requestJson(`/contacts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function deleteContact(id: number) {
  return requestJson(`/contacts/${id}`, { method: 'DELETE' });
}

// ── Notifications ──────────────────────────────────────────────────────────
export function getNotifications(): Promise<AppNotification[]> {
  return requestJson<AppNotification[]>('/notifications');
}

export function markNotificationRead(id: number) {
  return requestJson(`/notifications/${id}/read`, { method: 'PUT' });
}

export function markAllNotificationsRead() {
  return requestJson('/notifications/read-all', { method: 'PUT' });
}

export function deleteNotification(id: number) {
  return requestJson(`/notifications/${id}`, { method: 'DELETE' });
}

// ── Memory ─────────────────────────────────────────────────────────────────
export function getMemories(): Promise<MemoryItem[]> {
  return requestJson<MemoryItem[]>('/memory');
}

export function createMemory(data: Partial<MemoryItem>) {
  return requestJson('/memory', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function deleteMemory(id: number) {
  return requestJson(`/memory/${id}`, { method: 'DELETE' });
}

// ── Tasks & Reminders ──────────────────────────────────────────────────────
export function getTasks(): Promise<TaskItem[]> {
  return requestJson<TaskItem[]>('/tasks');
}

export function createTask(data: Partial<TaskItem>) {
  return requestJson('/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function updateTask(id: number, data: Partial<TaskItem>) {
  return requestJson(`/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function deleteTask(id: number) {
  return requestJson(`/tasks/${id}`, { method: 'DELETE' });
}

export function getReminders(): Promise<ReminderItem[]> {
  return requestJson<ReminderItem[]>('/reminders');
}

export function createReminder(data: Partial<ReminderItem>) {
  return requestJson('/reminders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function updateReminder(id: number, data: Partial<ReminderItem>) {
  return requestJson(`/reminders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function deleteReminder(id: number) {
  return requestJson(`/reminders/${id}`, { method: 'DELETE' });
}
