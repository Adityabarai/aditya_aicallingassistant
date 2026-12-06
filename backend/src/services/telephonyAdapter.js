// Telephony & Call Session Manager for Aditya AI Call Assistant
// Provider-free architecture: works with Google Web Speech, Gemini Audio, & Android Webhooks
import {
  findContactByPhone,
  getAllSettings,
  createCall,
  listCalls,
  updateCallById,
  updateCallBySid,
} from '../database/db.js';

export class TelephonyAdapter {
  constructor() {
    this.activeCalls = new Map();
  }

  async lookupContact(phone) {
    return findContactByPhone(phone);
  }

  async getAvailabilityStatus() {
    const map = await getAllSettings();
    return {
      mode: map.current_mode || 'Meeting Mode',
      autoAnswer: map.auto_answer_enabled === 'true',
      delaySeconds: parseInt(map.auto_answer_delay_seconds || '5', 10),
      ownerName: map.owner_name || 'Aditya',
      ownerPhone: map.owner_phone_number || '+91 9876543210',
      forwardingNumber: map.forwarding_number || map.owner_phone_number || '+91 9876543210',
      workingHoursStart: map.working_hours_start || '09:30',
      workingHoursEnd: map.working_hours_end || '19:00',
      greeting:
        map.introduction_greeting ||
        'Namaste! Aapne Aditya ko call kiya hai. Aditya abhi available nahi hain, main unka AI Calling Assistant baat kar raha hoon. Batayiye, main aapka kya message Aditya tak pahuncha doon?',
    };
  }

  async processIncomingCall({ callSid, fromNumber, toNumber, provider = 'web' }) {
    const contact = await this.lookupContact(fromNumber);
    const availability = await this.getAvailabilityStatus();

    if (contact && contact.is_blocked) {
      return {
        action: 'reject',
        reason: 'Number is in blocked registry',
      };
    }

    if (provider !== 'simulator' && (!availability.autoAnswer || availability.mode === 'Manual Mode')) {
      return {
        action: 'forward',
        forwardTo: availability.forwardingNumber,
        reason: availability.mode === 'Manual Mode' ? 'Manual Mode active' : 'Auto-answer disabled',
      };
    }

    const callerName = contact ? contact.name : 'Unknown Caller';
    const effectiveSid = callSid || `CALL_${Date.now()}`;
    const initialDialogue = [
      {
        role: 'assistant',
        text: availability.greeting,
        timestamp: new Date().toISOString(),
      },
    ];

    const created = await createCall({
      call_sid: effectiveSid,
      direction: 'incoming',
      from_number: fromNumber || 'Unknown',
      to_number: toNumber || availability.ownerPhone,
      contact_id: contact ? contact.id : null,
      caller_name: callerName,
      status: 'in-progress',
      mode_at_time: availability.mode,
      urgency: contact?.relationship === 'VIP' ? 'Urgent' : 'General',
      transcript: initialDialogue,
    });

    const activeSession = {
      callId: created.id,
      callSid: effectiveSid,
      fromNumber: fromNumber || 'Unknown',
      toNumber: toNumber || availability.ownerPhone,
      callerName,
      contact,
      startTime: Date.now(),
      status: 'in-progress',
      mode: availability.mode,
      dialogue: initialDialogue,
    };

    this.activeCalls.set(effectiveSid, activeSession);

    return {
      action: 'answer',
      callId: created.id,
      callSid: effectiveSid,
      greeting: availability.greeting,
      mode: availability.mode,
      autoAnswerDelay: availability.delaySeconds,
    };
  }

  async updateCallStatus(callSid, status, duration = 0) {
    const session = this.activeCalls.get(callSid);
    if (session) {
      session.status = status;
      if (duration > 0) session.duration = duration;
      if (['completed', 'busy', 'failed', 'no-answer', 'canceled'].includes(status)) {
        this.activeCalls.delete(callSid);
      }
    }

    await updateCallBySid(callSid, {
      status,
      ...(duration > 0 ? { duration_seconds: duration } : {}),
    });
  }

  async transferCall(_callSid, targetNumber) {
    return {
      success: false,
      message: `Live PSTN carrier transfer is disabled in free Google-only mode. Please call ${targetNumber} back directly from your phone.`,
    };
  }

  async terminateCall(callSid) {
    const session = this.activeCalls.get(callSid);
    if (session) {
      session.status = 'completed';
      session.endedAt = Date.now();
      const duration = Math.round((session.endedAt - session.startTime) / 1000);
      await updateCallById(session.callId, {
        status: 'completed',
        duration_seconds: duration,
        ended_at: new Date().toISOString(),
      });
      this.activeCalls.delete(callSid);
      return { success: true, duration };
    }
    return { success: false, message: 'Call session not found' };
  }

  async getLiveCalls() {
    if (this.activeCalls.size > 0) {
      return Array.from(this.activeCalls.values());
    }
    const rows = await listCalls({ status: 'in-progress', limit: 10 });
    return (rows || []).map((c) => ({
      callId: c.id,
      callSid: c.call_sid,
      fromNumber: c.from_number,
      toNumber: c.to_number,
      callerName: c.caller_name || 'Unknown Caller',
      status: c.status,
      mode: c.mode_at_time,
      dialogue: c.transcript || [],
    }));
  }
}

export const telephonyAdapter = new TelephonyAdapter();
