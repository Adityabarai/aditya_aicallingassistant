// TypeScript models for Aditya AI Call Assistant

export type Page =
  | 'dashboard'
  | 'live-calls'
  | 'history'
  | 'contacts'
  | 'memory'
  | 'tasks-reminders'
  | 'notifications'
  | 'availability'
  | 'personality'
  | 'telephony';

export type AvailabilityMode =
  | 'Personal Mode'
  | 'Busy Mode'
  | 'Meeting Mode'
  | 'Driving Mode'
  | 'Do Not Disturb Mode'
  | 'Manual Mode';

export type CallUrgency =
  | 'Urgent'
  | 'Work-related'
  | 'Personal'
  | 'General'
  | 'Sales'
  | 'Suspicious';

export type ContactRelationship =
  | 'VIP'
  | 'Family'
  | 'Work'
  | 'Client'
  | 'Spam'
  | 'General';

export interface DialogueTurn {
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
}

export interface CallRecord {
  id: number;
  call_sid: string;
  direction: 'incoming' | 'outgoing';
  from_number: string;
  to_number?: string;
  contact_id?: number;
  caller_name: string;
  status: 'ringing' | 'in-progress' | 'completed' | 'missed' | 'forwarded' | 'rejected';
  mode_at_time: string;
  duration_seconds: number;
  urgency: CallUrgency;
  purpose?: string;
  summary?: string;
  action_requested?: string;
  callback_requested: boolean;
  key_points: string[];
  transcript: DialogueTurn[];
  notification_sent: number;
  created_at: string;
  ended_at?: string;
}

export interface Contact {
  id: number;
  name: string;
  phone: string;
  email?: string;
  relationship: ContactRelationship;
  notes?: string;
  is_blocked: boolean;
  created_at: string;
}

export interface AppNotification {
  id: number;
  call_id?: number;
  type: 'urgent_call' | 'call_summary' | 'missed_call' | 'system';
  title: string;
  message: string;
  urgency: 'urgent' | 'important' | 'normal';
  is_read: boolean;
  created_at: string;
}

export interface MemoryItem {
  id: number;
  category: 'Work' | 'Personal' | 'Boundary' | 'Schedule' | 'Preference';
  key: string;
  value: string;
  created_at: string;
}

export interface TaskItem {
  id: number;
  call_id?: number;
  title: string;
  description?: string;
  completed: boolean;
  priority: 'High' | 'Medium' | 'Low';
  created_at: string;
}

export interface ReminderItem {
  id: number;
  call_id?: number;
  title: string;
  description?: string;
  remind_at: string;
  completed: boolean;
  created_at: string;
}

export interface SystemSettings {
  owner_name: string;
  owner_profession: string;
  current_mode: AvailabilityMode;
  auto_answer_enabled: string;
  auto_answer_delay_seconds: string;
  forwarding_number: string;
  preferred_language: 'English' | 'Hindi' | 'Hinglish';
  introduction_greeting: string;
  working_hours_start: string;
  working_hours_end: string;
  urgency_transfer_enabled: string;
  exotel_api_key?: string;
  exotel_api_token?: string;
  exotel_subdomain?: string;
  exotel_caller_id?: string;
  sip_server?: string;
  sip_username?: string;
  sip_password?: string;
  telegram_bot_token?: string;
  telegram_chat_id?: string;
  notification_email?: string;
  [key: string]: string | undefined;
}
