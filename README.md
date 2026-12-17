# WhatsApp Gemini Auto-Reply Bot

Connects to WhatsApp as a **linked device** (same as WhatsApp Web — no official
Business API needed) using [Baileys](https://github.com/WhiskeySockets/Baileys),
and replies to messages using **Google Gemini**. It remembers the last several
messages of each chat so replies stay in context.

> ⚠️ This uses an **unofficial** WhatsApp connection method. It generally works
> fine for personal / low-volume use, but it goes against WhatsApp's Terms of
> Service, so there is a small risk of the number getting flagged or banned.
> Consider using a secondary number, not your main one.

## 1. Run locally first (recommended)

```bash
npm install
cp .env.example .env
# edit .env and paste your GEMINI_API_KEY
npm start
```

A QR code will print in the terminal. On your phone:
**WhatsApp → Settings → Linked Devices → Link a Device**, then scan it.

Once connected, send any message to that WhatsApp number from another phone —
the bot should reply. Send `/reset` to clear a chat's memory.

## 2. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: WhatsApp Gemini bot"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

`node_modules`, `.env`, `auth_session/` and `data/` are already in `.gitignore`
— never commit your `.env` or your `auth_session` folder (it contains your
WhatsApp session keys).

## 3. Deploy on Railway

1. On [railway.app](https://railway.app), create a **New Project → Deploy from
   GitHub repo**, and pick this repo.
2. Railway auto-detects Node.js and runs `npm install` + `npm start`.
3. Go to the service's **Variables** tab and add:
   - `GEMINI_API_KEY` = your key from https://aistudio.google.com/app/apikey
   - (optional) `GEMINI_MODEL`, `BOT_PERSONA`, `REPLY_IN_GROUPS`,
     `ALLOWED_NUMBERS`, `MAX_MESSAGES_PER_CHAT`, `MAX_CHAT_AGE_DAYS`
4. **Important — persistent storage:** Railway's filesystem resets on every
   redeploy/restart. Without a volume, you'll lose the WhatsApp session (and
   have to rescan the QR code) and the chat memory every time the service
   restarts. To fix this:
   - Open the service → **Settings → Volumes → New Volume**.
   - Mount path: `/app/auth_session` (add a second volume, or a shared parent
     folder, for `/app/data` too — or simplest: set `AUTH_DIR` env var and
     mount one volume at `/app/persist`, then set `AUTH_DIR=/app/persist/auth_session`
     and point memory.js's `DATA_DIR` similarly if you want everything in one
     volume).
5. Deploy. Open the **Deployments → View Logs** tab — the QR code will print
   there in ASCII. Scan it quickly (QR codes expire after ~20-60 seconds); if
   it expires, the logs will show a new one after reconnecting, or just
   restart the deployment to get a fresh one.
6. Once you see `[whatsapp] Connected successfully.` in the logs, the bot is
   live. It keeps running as a background worker — no public URL is needed
   for this to work (if Railway asks, you can deploy it as a "Worker" service
   with no exposed port).

## Notes

- Only replies to direct 1:1 chats by default. Set `REPLY_IN_GROUPS=true` to
  also reply in groups.
- Use `ALLOWED_NUMBERS` to restrict the bot to specific people while testing.
- Memory is stored per-chat in `data/memory.json`, capped at the last
  `MAX_MESSAGES_PER_CHAT` messages, and auto-expires after `MAX_CHAT_AGE_DAYS`
  days of inactivity.
- If you ever get logged out (`[whatsapp] Logged out.` in logs), delete the
  `auth_session` folder (or the Railway volume contents) and restart to
  re-link with a fresh QR code.
