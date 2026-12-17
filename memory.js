// memory.js
// Simple per-chat conversation memory, persisted to a JSON file on disk.
// Each chat (identified by WhatsApp JID) keeps a rolling window of the
// last N messages (user + bot) so Gemini can reply with context.

const fs = require('fs');
const path = require('path');

// Can be overridden with the DATA_DIR env var (e.g. DATA_DIR=/app/persist/data)
// so it can live on the same Railway volume as the WhatsApp auth session.
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const MEMORY_FILE = path.join(DATA_DIR, 'memory.json');

// How many messages (combined user+bot) to keep per chat, and for how long.
const MAX_MESSAGES_PER_CHAT = parseInt(process.env.MAX_MESSAGES_PER_CHAT || '20', 10);
const MAX_CHAT_AGE_DAYS = parseInt(process.env.MAX_CHAT_AGE_DAYS || '30', 10);

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadAll() {
  ensureDataDir();
  if (!fs.existsSync(MEMORY_FILE)) {
    return {};
  }
  try {
    const raw = fs.readFileSync(MEMORY_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('[memory] Failed to read memory file, starting fresh:', err.message);
    return {};
  }
}

function saveAll(store) {
  ensureDataDir();
  fs.writeFileSync(MEMORY_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

let store = loadAll();

function pruneOldChats() {
  const cutoff = Date.now() - MAX_CHAT_AGE_DAYS * 24 * 60 * 60 * 1000;
  let changed = false;
  for (const jid of Object.keys(store)) {
    if ((store[jid].updatedAt || 0) < cutoff) {
      delete store[jid];
      changed = true;
    }
  }
  if (changed) saveAll(store);
}

/**
 * Get the conversation history for a chat as an array of
 * { role: 'user' | 'model', text: string }
 */
function getHistory(jid) {
  const chat = store[jid];
  return chat ? chat.messages : [];
}

/**
 * Append a user message + the bot's reply to a chat's history,
 * trim to the max window, and persist to disk.
 */
function appendTurn(jid, userText, botText) {
  if (!store[jid]) {
    store[jid] = { messages: [], updatedAt: Date.now() };
  }
  store[jid].messages.push({ role: 'user', text: userText });
  store[jid].messages.push({ role: 'model', text: botText });

  // Keep only the last MAX_MESSAGES_PER_CHAT entries
  if (store[jid].messages.length > MAX_MESSAGES_PER_CHAT) {
    store[jid].messages = store[jid].messages.slice(-MAX_MESSAGES_PER_CHAT);
  }
  store[jid].updatedAt = Date.now();
  saveAll(store);
}

/** Clear memory for one chat (useful for a "/reset" command). */
function clearHistory(jid) {
  delete store[jid];
  saveAll(store);
}

module.exports = {
  getHistory,
  appendTurn,
  clearHistory,
  pruneOldChats,
};
