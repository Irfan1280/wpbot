// gemini.js
// Wraps the Google Gemini API and turns our stored memory format
// into the "contents" format Gemini expects.

const { GoogleGenerativeAI } = require('@google/generative-ai');

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('[gemini] GEMINI_API_KEY is not set in environment variables.');
}

const genAI = new GoogleGenerativeAI(apiKey);

const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

const SYSTEM_PROMPT =
  process.env.BOT_PERSONA ||
  'You are a helpful, friendly WhatsApp auto-reply assistant. Keep replies concise and natural, like a real chat message. Reply in the same language/style the user writes in (Roman Urdu, Urdu, English, etc).';

const model = genAI.getGenerativeModel({
  model: MODEL_NAME,
  systemInstruction: SYSTEM_PROMPT,
});

/**
 * history: array of { role: 'user'|'model', text: string }  (oldest first)
 * userMessage: the new incoming message text
 * returns: string reply
 */
async function generateReply(history, userMessage) {
  const contents = history.map((h) => ({
    role: h.role,
    parts: [{ text: h.text }],
  }));

  contents.push({ role: 'user', parts: [{ text: userMessage }] });

  try {
    const result = await model.generateContent({ contents });
    const text = result.response.text();
    return text && text.trim().length > 0
      ? text.trim()
      : "Sorry, mujhe is waqt reply generate karne mein masla ho raha hai.";
  } catch (err) {
    console.error('[gemini] generateContent error:', err.message);
    return 'Abhi thora issue aa raha hai Gemini API ke saath, thori dair baad try karein.';
  }
}

module.exports = { generateReply };
