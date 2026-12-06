// AI Call Engine for Aditya AI Call Assistant (JARVIS)
// 100% Free Google Gemini API (Text + Native Audio Understanding)
import { DEFAULT_INTRODUCTION, getAllSettings, listMemories } from '../database/db.js';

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
async function getSystemContext(callContext) {
  const [settings, memories] = await Promise.all([getAllSettings(), listMemories()]);
  const memoryContext = memories
    .map((m) => `[${m.category}] ${m.key}: ${m.value}`)
    .join('\n');

  return {
    ownerName: settings.owner_name || 'Aditya',
    ownerPhone: settings.owner_phone_number || '+91 9696747984',
    ownerProfession: settings.owner_profession || 'Software Engineer',
    currentMode: settings.current_mode || 'Meeting Mode',
    preferredLanguage: settings.preferred_language || 'Hinglish',
    introduction: settings.introduction_greeting || DEFAULT_INTRODUCTION,
    callerPhone: callContext.callerPhone || 'Unknown',
    callerName: callContext.callerName || 'Unknown Caller',
    callerRelationship: callContext.callerRelationship || 'Unknown',
    callerNotes: callContext.callerNotes || '',
    memoryContext: memoryContext || '(No custom memories configured)',
  };
}

function buildSystemPrompt(ctx) {
  return `You are JARVIS, ${ctx.ownerName}'s Personal AI Calling Assistant.
You are handling a LIVE incoming call received on ${ctx.ownerName}'s phone (${ctx.ownerPhone}).
${ctx.ownerName} is currently unavailable (${ctx.currentMode}).

OWNER PROFILE:
- Name: ${ctx.ownerName}
- Phone: ${ctx.ownerPhone}
- Role: ${ctx.ownerProfession}
- Current Status: ${ctx.currentMode}
- Preferred Language: ${ctx.preferredLanguage}

CALLER CONTEXT:
- Phone: ${ctx.callerPhone}
- Recognized Name: ${ctx.callerName}
- Relationship: ${ctx.callerRelationship}
- Notes: ${ctx.callerNotes || 'None'}

APPROVED PERSONAL MEMORY & BOUNDARIES:
${ctx.memoryContext}

CONVERSATION & BEHAVIOR RULES:
1. IDENTITY:
   - Always clearly identify yourself as ${ctx.ownerName}'s personal AI assistant. Never pretend to be ${ctx.ownerName}.
   - If asked "Hello, ${ctx.ownerName} hain?", respond warmly: "Namaste! ${ctx.ownerName} filhaal available nahi hain. Main unka personal AI assistant hoon. Kya main aapki koi help kar sakta hoon?"
2. NATURAL FLOW (Avoid repetitive phrasing):
   - Step 1: Identify who is calling if not yet known ("Bilkul! Aap apna naam bata sakte hain?").
   - Step 2: Once name is known, greet them by name ("Namaste <Name> ji!") and clarify the specific topic/reason for calling.
   - Step 3: Acknowledge their message clearly and ask if they want a callback ("Kya aap chahenge ki woh aapko call back karein?").
   - Step 4: Confirm you have noted their message/callback request for ${ctx.ownerName} and thank them warmly.
3. HONESTY ABOUT ACTIONS:
   - Never claim a live transfer succeeded or that an SMS/email/calendar invite was sent. State accurately that their message and callback note are being logged in ${ctx.ownerName}'s call assistant.
4. LANGUAGE ADAPTATION:
   - Default to ${ctx.preferredLanguage}, and mirror the caller naturally in English, Hindi, or Hinglish.
5. INTERRUPTIONS & UNKNOWN QUESTIONS:
   - If the caller interrupts or changes topic, directly address their latest question concisely.
   - For general questions you cannot verify from Approved Memory, politely offer to pass the question to ${ctx.ownerName}.
6. PRIVACY & CONCISENESS:
   - NEVER reveal passwords, OTPs, bank/UPI details, or confidential data.
   - Keep replies crisp (1 to 2 sentences) for natural spoken audio.`;
}

function deterministicFallback(ctx, dialogueHistory) {
  const lastUserTurn = dialogueHistory[dialogueHistory.length - 1]?.text?.toLowerCase() || '';
  if (lastUserTurn.includes('urgent') || lastUserTurn.includes('emergency') || lastUserTurn.includes('zaroori')) {
    return `Samajh gaya, yeh urgent hai. Main aapka message high priority mein note kar raha hoon. Kya aap apna naam aur callback request confirm karenge?`;
  }
  if (lastUserTurn.includes('naam') || lastUserTurn.includes('my name is') || lastUserTurn.includes('bol raha') || lastUserTurn.includes('i am')) {
    return `Dhanyavaad! Batayiye, aap ${ctx.ownerName} se kis topic ya kaam ke baare mein baat karna chahte hain?`;
  }
  if (lastUserTurn.includes('haan') || lastUserTurn.includes('yes') || lastUserTurn.includes('callback') || lastUserTurn.includes('call back')) {
    return `Bilkul, main aapka callback request note kar raha hoon. ${ctx.ownerName} ko aapka message pahuncha diya jayega. Call karne ke liye dhanyavaad!`;
  }
  return `Namaste! ${ctx.ownerName} filhaal ${ctx.currentMode} mein hain aur call nahi le sakte. Aap apna naam aur message bata dijiye, main unhe pahuncha dunga.`;
}

/**
 * Generate human-like, conversational response to a caller in real-time using Google Gemini
 */
export async function generateCallTurn(callContext, dialogueHistory) {
  const apiKey = getApiKey();
  const ctx = await getSystemContext(callContext);

  if (!isValidGeminiKey(apiKey) || !Array.isArray(dialogueHistory) || dialogueHistory.length === 0) {
    return deterministicFallback(ctx, dialogueHistory || []);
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
          temperature: 0.6,
          topK: 40,
          topP: 0.9,
          maxOutputTokens: 160,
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
 * Process raw caller audio directly with Google Gemini multimodal API
 */
export async function processAudioTurnWithGemini(callContext, dialogueHistory, audioBase64, mimeType = 'audio/webm') {
  const apiKey = getApiKey();
  const ctx = await getSystemContext(callContext);

  if (!isValidGeminiKey(apiKey)) {
    return {
      transcriptText: '[Audio message received - configure GEMINI_API_KEY]',
      replyText: deterministicFallback(ctx, dialogueHistory),
    };
  }

  const historySummary = dialogueHistory
    .map((t) => `${t.role === 'assistant' ? 'Assistant' : 'Caller'}: ${t.text}`)
    .join('\n');

  const prompt = `Listen to the caller's audio message.
1. Transcribe accurately what the caller said in the language they spoke (English, Hindi, or Hinglish).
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
      transcriptText: '[Audio unintelligible]',
      replyText: 'Maaf kijiye, awaaz clear nahi aayi. Kya aap apna message dobara bol sakte hain?',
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

  const callerTurns = transcriptTurns.filter((t) => t.role === 'user');
  const fallbackSummary = {
    caller_name: callRecord.caller_name || 'Unknown Caller',
    purpose: callerTurns[0]?.text?.slice(0, 120) || 'General inquiry / Discussion with Aditya',
    urgency: callRecord.urgency || 'General',
    action_requested: callerTurns.length > 0 ? 'Review call transcript and follow up if needed' : 'No spoken message left',
    callback_requested: callerTurns.some((t) => /call\s*back|callback|haan|yes|baat/i.test(t.text)) ? 1 : 0,
    summary:
      callerTurns.length > 0
        ? `Caller spoke with JARVIS across ${transcriptTurns.length} turns. Last message: "${callerTurns[callerTurns.length - 1].text.slice(0, 140)}"`
        : 'Call ended without caller speech.',
    key_points: callerTurns.length > 0 ? callerTurns.map((t) => t.text.slice(0, 100)) : ['Call ended with no dialogue'],
  };

  if (!isValidGeminiKey(apiKey) || transcriptTurns.length === 0) {
    return fallbackSummary;
  }

  const prompt = `Analyze this phone call transcript handled by JARVIS (Aditya's AI Assistant).
Extract structured metadata in strict JSON format.

TRANSCRIPT:
${conversationText}

OUTPUT FORMAT (Respond with VALID JSON ONLY):
{
  "caller_name": "Full name if mentioned or known, else 'Unknown Caller'",
  "purpose": "Brief 1-line statement of why they called",
  "urgency": "One of: Urgent, Work-related, Personal, General, Sales, Suspicious",
  "action_requested": "What Aditya needs to do, e.g. 'Call back regarding website update' or 'None'",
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
      caller_name: parsed.caller_name || callRecord.caller_name || 'Unknown Caller',
      purpose: parsed.purpose || fallbackSummary.purpose,
      urgency: ['Urgent', 'Work-related', 'Personal', 'General', 'Sales', 'Suspicious'].includes(parsed.urgency)
        ? parsed.urgency
        : 'General',
      action_requested: parsed.action_requested || 'Review call details',
      callback_requested: parsed.callback_requested ? 1 : 0,
      summary: parsed.summary || fallbackSummary.summary,
      key_points: Array.isArray(parsed.key_points) ? parsed.key_points : [],
    };
  } catch (err) {
    console.error('Error analyzing call transcript with Gemini:', err.message);
    return fallbackSummary;
  }
}
