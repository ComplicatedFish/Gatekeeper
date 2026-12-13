# Gatekeeper

Used a time-limiting app before, but had to disable it when you needed a legitimate resource after hitting the daily limit? Gatekeeper enforces a daily time limit on distracting websites, and when time runs out, you are able to justify your reason to an LLM judge (Gemini) to unlock a temporary 20-minute pass. No more excuses for doomscrolling or procrastination!

## Setup (Load Unpacked in Chrome)

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `extension/` folder.
4. Click the Gatekeeper extension icon (or open its **Extension options**) to:
   - Enter your Gemini API key from [Google AI Studio](https://aistudio.google.com/).
   - Adjust your daily limit (default: 30 min), unlock length (default: 20 min), or model (default: `gemini-3.5-flash-lite`).
   - Click **Test API key** to verify connectivity.

## Project Structure

```text
extension/
├── manifest.json       # Manifest V3 config and site match rules
├── background.js       # Service worker: per-site timers, unlock state, Gemini API calls
├── content.js          # Site-agnostic timer badge, lock overlay, and multi-tab sync
├── sites/
│   └── reddit.js       # Reddit page extractor & site metadata
├── options.html        # Settings & unlock request audit log UI
└── options.js          # Settings persistence & status/log rendering
```

## Extending to Other Sites (e.g. YouTube, X)

WIP

<!-- 1. Add a site adapter in `extension/sites/<site>.js` that sets `window.__gatekeeperSite = { id, label, placeholder, extractPage }`.
2. Add its URL match pattern and script pair (`["sites/<site>.js", "content.js"]`) to `content_scripts` in `extension/manifest.json`.
3. Optionally add site-specific judge guidance in `SITE_HINTS` inside `extension/background.js`. -->
