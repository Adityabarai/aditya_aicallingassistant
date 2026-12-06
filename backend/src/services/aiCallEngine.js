// AI Call Engine for Aditya AI Call Assistant
// 100% Free Google Gemini API (Text + Native Audio Understanding)
import { getAllSettings, listMemories } from '../database/db.js';

function getGeminiUrl() {
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

function getApiKey() {
  return process.env.GEMINI_API_KEY || '';
}

function isValidGeminiKey(apiKey) {
  return Boolean(apiKey && apiKey !== 'YOUR_GEMINI_API_KEY_HERE');
}

/**
 * Fetch current system configuration & approved memories to build prompt context
 */
async function getSystemContext(callerPhone, callerName) {
  const [settings, memories] = await Promise.all([getAllSettings(), listMemories()]);
  const memoryContext = memories
    .map((m) => `[${m.category}] ${m.key}: ${m.value}`)
    .join('\n');

  return {
    ownerName: settings.owner_name || 'Aditya',
    ownerPhone: settings.owner_phone_number || '+91 9876543210',
    ownerProfession: settings.owner_profession || 'Software Engineer',
    currentMode: settings.current_mode || 'Meeting Mode',
    preferredLanguage: settings.preferred_language || 'Hinglish',
    introduction:
      settings.introduction_greeting ||
      'Namaste! Aapne Aditya ko call kiya hai. Aditya abhi available nahi hain, main unka AI Calling Assistant bol raha hoon. Batayiye, main aapka kya message Aditya tak pahuncha doon?',
    callerPhone: callerPhone || 'Unknown',
    callerName: callerName || 'Unknown Caller',
    memoryContext,
  };
}

function buildSystemPrompt(ctx) {
  return `You are ${ctx.ownerName}'s Personal AI Calling Assistant.
You are handling a LIVE incoming telephone call received on ${ctx.ownerName}'s phone number (${ctx.ownerPhone}).
${ctx.ownerName} is currently unavailable (${ctx.currentMode}).

OWNER PROFILE:
- Name: ${ctx.ownerName}
- Phone: ${ctx.ownerPhone}
- Role: ${ctx.ownerProfession}
- Current Status: ${ctx.currentMode}
- Preferred Default Language: ${ctx.preferredLanguage}
- Incoming Caller Phone: ${ctx.callerPhone}
- Known Caller Identity: ${ctx.callerName}

APPROVED MEMORY & CONTEXT:
${ctx.memoryContext}

CRITICAL RULES:
1. IDENTITY & CALL CONTEXT:
   - The caller has dialed ${ctx.ownerName}'s number (${ctx.ownerPhone}).
   - ${ctx.ownerName} is unavailable right now. You are speaking on his behalf as his AI Calling Assistant.
   - NEVER pretend to be ${ctx.ownerName}. If caller asks "Kya main ${ctx.ownerName} se baat kar raha hoon?", clarify warmly: "Nahi, main ${ctx.ownerName} ka AI assistant baat kar raha hoon. Wo abhi available nahi hain. Aap mujhe bata sakte hain, main unhe convey kar doonga."
2. NATURAL HUMAN-LIKE SPEECH: Be polite, warm, concise, and professional. Avoid robotic IVR phrasing.
3. LANGUAGE DIVERSITY: Default to ${ctx.preferredLanguage}, and adapt smoothly to English, Hindi, or Hinglish based on how the caller speaks.
4. INFORMATION GATHERING:
   - Identify who is calling (caller's name).
   - Inquire the purpose/topic of the call.
   - Ask if a callback is required or if there is urgency/deadline.
5. PRIVACY & SAFETY:
   - NEVER disclose passwords, OTPs, financial details, bank accounts, or confidential personal information.
6. CONCISENESS FOR VOICE:
   - Keep each spoken response short (1 to 2 sentences maximum) so it is fast to synthesize over a call.`;
}

function deterministicFallback(ctx, dialogueHistory) {
  const lastUserTurn = dialogueHistory[dialogueHistory.length - 1]?.text?.toLowerCase() || '';
  if (lastUserTurn.includes('urgent') || lastUserTurn.includes('emergency') || lastUserTurn.includes('zaroori')) {
    return `I understand this is urgent. I am flagging this as high priority for ${ctx.ownerName} right away. May I know your name and callback number?`;
  }
  if (lastUserTurn.includes('naam') || lastUserTurn.includes('my name is') || lastUserTurn.includes('i am')) {
    return `Got it, thank you. Could you briefly share what message you'd like me to pass to ${ctx.ownerName}?`;
  }
  return `Hello! ${ctx.ownerName} is currently in ${ctx.currentMode} and unable to take your call. May I know your name and how I can help?`;
}

/**
 * Generate human-like, conversational response to a caller in real-time using Google Gemini
 */
export async function generateCallTurn(callContext, dialogueHistory) {
  const apiKey = getApiKey();
  const ctx = await getSystemContext(callContext.callerPhone, callContext.callerName);

  if (!isValidGeminiKey(apiKey)) {
    return deterministicFallback(ctx, dialogueHistory);
  }

  const contents = dialogueHistory.map((turn) => ({
    role: turn.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: turn.text }],
  }));

  try {
    const response = await fetch(`${getGeminiUrl()}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(ctx) }] },
        contents,
        generationConfig: {
          temperature: 0.65,
          topK: 40,
          topP: 0.9,
          maxOutputTokens: 140,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Google Gemini API error:', errText);
      return deterministicFallback(ctx, dialogueHistory);
    }

    const data = await response.json();
    const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return replyText || deterministicFallback(ctx, dialogueHistory);
  } catch (err) {
    console.error('Call Turn Gemini error:', err.message);
    return deterministicFallback(ctx, dialogueHistory);
  }
}

/**
 * Process raw caller audio directly with Google Gemini multimodal API (no third-party STT needed)
 */
export async function processAudioTurnWithGemini(callContext, dialogueHistory, audioBase64, mimeType = 'audio/webm') {
  const apiKey = getApiKey();
  const ctx = await getSystemContext(callContext.callerPhone, callContext.callerName);

  if (!isValidGeminiKey(apiKey)) {
    return {
      transcriptText: '[Audio message received - configure Google AI Studio GEMINI_API_KEY]',
      replyText: deterministicFallback(ctx, dialogueHistory),
    };
  }

  const historySummary = dialogueHistory
    .map((t) => `${t.role === 'assistant' ? 'Assistant' : 'Caller'}: ${t.text}`)
    .join('\n');

  const prompt = `Listen to the caller's audio message.
1. Transcribe accurately what the caller said in the same language/script they spoke (English, Hindi, or Hinglish).
2. Generate the Assistant's next spoken reply following the system instructions.

Previous conversation:
${historySummary || '(Start of call)'}

Respond with VALID JSON ONLY:
{
  "caller_transcript": "exact words spoken by caller",
  "assistant_reply": "short 1-2 sentence spoken response"
}`;

  try {
    const response = await fetch(`${getGeminiUrl()}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(ctx) }] },
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inlineData: { mimeType, data: audioBase64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 300,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(raw);

    return {
      transcriptText: parsed.caller_transcript || '[Caller spoke]',
      replyText: parsed.assistant_reply || deterministicFallback(ctx, dialogueHistory),
    };
  } catch (err) {
    console.error('Gemini Audio Turn error:', err.message);
    return {
      transcriptText: '[Audio received]',
      replyText: 'Sorry, I could not hear that clearly. Could you please repeat your message for Aditya?',
    };
  }
}

/**
 * Analyze complete call transcript and generate structured summary & urgency classification
 */
export async function analyzeAndSummarizeCall(callRecord, transcriptTurns) {
  const apiKey = getApiKey();

  const conversationText = transcriptTurns
    .map((t) => `${t.role.toUpperCase()}: ${t.text}`)
    .join('\n');

  const fallbackSummary = {
    caller_name: callRecord.caller_name || 'Caller',
    purpose: 'General inquiry / Discussion with Aditya',
    urgency: callRecord.urgency || 'General',
    action_requested: 'Review call transcript and follow up if necessary',
    callback_requested: 1,
    summary:
      transcriptTurns.length > 0
        ? `Caller spoke with Aditya's assistant across ${transcriptTurns.length} conversational turns.`
        : 'Call ended with no spoken dialogue.',
    key_points: ['Incoming call recorded', 'Message captured in transcript'],
  };

  if (!isValidGeminiKey(apiKey) || transcriptTurns.length === 0) {
    return fallbackSummary;
  }

  const prompt = `Analyze this phone call transcript handled by Aditya's AI Assistant.
Extract structured metadata in strict JSON format.

TRANSCRIPT:
${conversationText}

OUTPUT FORMAT (Respond with VALID JSON ONLY):
{
  "caller_name": "Full name or Identified Title if known, else 'Unknown'",
  "purpose": "Brief 1-line statement of why they called",
  "urgency": "One of: Urgent, Work-related, Personal, General, Sales, Suspicious",
  "action_requested": "What Aditya needs to do, e.g. 'Call back by 4 PM' or 'Review project documents'",
  "callback_requested": true or false,
  "summary": "2-3 sentence executive summary of the conversation",
  "key_points": ["point 1", "point 2"]
}`;

  try {
    const response = await fetch(`${getGeminiUrl()}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 500,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const data = await response.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(rawJson);

    return {
      caller_name: parsed.caller_name || callRecord.caller_name || 'Unknown',
      purpose: parsed.purpose || 'Inquiry for Aditya',
      urgency: ['Urgent', 'Work-related', 'Personal', 'General', 'Sales', 'Suspicious'].includes(parsed.urgency)
        ? parsed.urgency
        : 'General',
      action_requested: parsed.action_requested || 'Review call details',
      callback_requested: parsed.callback_requested ? 1 : 0,
      summary: parsed.summary || 'Call completed successfully.',
      key_points: Array.isArray(parsed.key_points) ? parsed.key_points : [],
    };
  } catch (err) {
    console.error('Error analyzing call transcript with Gemini:', err.message);
    return fallbackSummary;
  }
}
