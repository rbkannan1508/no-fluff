# No-Fluff Recipe Filter

Chrome extension that strips recipe-blog fluff and shows ingredients and steps. Uses a local Node backend for OpenAI extraction, with client-side validation, URL caching, and a 15-extraction usage limit.

## Local development

### Backend

```bash
cd server
cp .env.example .env
# Edit .env and set OPENAI_API_KEY=
npm install
npm run dev
```

Server runs at `http://localhost:3000`.

### Extension

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select this repo root (`no-fluff/`)
4. Open a recipe page → click the extension → **Extract Recipe**

Reload the extension after code changes.

## Project layout

```
no-fluff/
  manifest.json    # Extension manifest (MV3)
  popup.html/js    # Extension UI
  validators.js    # Recipe + English checks (shared with server)
  storage.js         # URL cache + API usage limit (chrome.storage.local)
  server/            # Express API proxy for OpenAI
```

## Secrets

Never commit `.env` or API keys. They are listed in `.gitignore`.
