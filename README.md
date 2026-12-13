# Gatekeeper

Used a time-limiting app before, but had to disable it when you needed a legitimate resource after hitting the daily limit? Gatekeeper enforces a daily time limit on distracting websites, and when time runs out, you are able to justify your reason to an LLM judge (Gemini, ChatGPT, Claude, or a local model) to unlock a temporary 20-minute pass. No more excuses for doomscrolling or procrastination!

## Setup (Load Unpacked in Chrome)

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `extension/` folder.
4. Click the Gatekeeper extension icon (or open its **Extension options**) to:
   - Choose your AI provider (**Google Gemini**, **Anthropic Claude**, or **OpenAI / OpenAI-compatible** with optional custom Base URL for OpenRouter, Groq, Ollama, etc.).
   - Enter your API key, adjust your daily limit (default: 30 min), unlock length (default: 20 min), or model.
   - Click **Test API key** to verify connectivity.

## Supported Sites

* **Reddit** (`reddit.com`) — daily limit + Gemini judge appeals
* **YouTube** (`youtube.com`) — daily limit + Gemini judge appeals
* **X** (`x.com`, `twitter.com`) — daily limit + Gemini judge appeals
* **Instagram** (`instagram.com`) — strict daily limit only (appeals disabled)

## Project Structure

```text
extension/
├── manifest.json       # Manifest V3 config and site match rules
├── background.js       # Service worker: per-site timers, unlock state, Gemini API calls
├── content.js          # Site-agnostic timer badge, lock overlay, and multi-tab sync
├── icons/              # Extension icons (16, 48, 128 px)
├── sites/
│   ├── reddit.js       # Reddit page extractor & site metadata
│   ├── youtube.js      # YouTube page extractor & site metadata
│   ├── x.js            # X / Twitter page extractor & site metadata
│   └── instagram.js    # Instagram adapter (appeals disabled)
├── options.html        # Settings & unlock request audit log UI
└── options.js          # Settings persistence & status/log rendering
```

## Extending to Other Sites

1. Add a site adapter in `extension/sites/<site>.js` that sets `window.__gatekeeperSite = { id, label, allowAppeal, placeholder, extractPage }`.
2. Add its URL match pattern and script pair (`["sites/<site>.js", "content.js"]`) to `content_scripts` in `extension/manifest.json`.
3. Optionally add site-specific judge guidance in `SITE_HINTS` (or disable appeals via `NO_APPEAL_SITES`) inside `extension/background.js`.
