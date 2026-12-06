// Gemini AI service (Free Google Gemini API)
function getGeminiUrl() {
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

export async function generateReply(messages) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
    return 'JARVIS AI is offline. Please set GEMINI_API_KEY in backend/.env to enable AI responses.';
  }

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const systemInstruction = {
    parts: [{
      text: `You are JARVIS, a highly intelligent and sophisticated personal AI assistant.
You speak in a professional yet friendly tone. You are helpful, concise, and accurate.
You can help with tasks, reminders, contacts, calls, and general questions.
If asked to perform actions (create task, set reminder, etc.), explain that the user 
should use the respective page in the JARVIS interface.`
    }]
  };

  try {
    const response = await fetch(`${getGeminiUrl()}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction,
        contents,
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        },
      }),
    });

    if (response.status === 429) {
      return 'I am receiving too many requests right now. Please try again in a moment.';
    }
    if (!response.ok) {
      const err = await response.text();
      console.error('Gemini API error:', err);
      return 'I encountered an error communicating with my AI brain. Please check the Google AI Studio API key.';
    }

    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || 'I could not generate a response.';
  } catch (err) {
    console.error('Gemini fetch error:', err);
    return 'Network error while reaching Google Gemini service.';
  }
}
