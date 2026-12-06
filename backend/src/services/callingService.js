// Call script helper (Google-only mode, no third-party telephony)
export async function generateCallScript(phone, purpose) {
  return `JARVIS CALL SCRIPT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
To: ${phone}
Purpose: ${purpose}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Hello, I am calling on behalf of Aditya.

${purpose}

Please let me know how you can help with this request.
Thank you for your time.`;
}

export async function initiateCall() {
  return {
    success: false,
    message: 'Outbound PSTN calling is disabled in free Google-only mode.',
  };
}
