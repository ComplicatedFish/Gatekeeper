# Gatekeeper

Used a time-limiting app before, but had to disable it when you needed a legitimate resource after hitting the daily limit? Gatekeeper enforces a daily time limit on distracting websites, and when time runs out, you are able to justify your reason to an LLM judge (Gemini, ChatGPT, Claude, or a local model) to unlock a temporary pass (20 minutes by default). No more excuses for doomscrolling or procrastination!

## Setup (Load Unpacked in Chrome)

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `extension/` folder.
4. Click the Gatekeeper extension icon (or open its **Extension options**) to:
   - Choose your AI provider (**Google Gemini**, **Anthropic Claude**, or **OpenAI / OpenAI-compatible** with optional custom Base URL for OpenRouter, Groq, Ollama, etc.).
   - Enter your API key, adjust your daily limit (default: 30 min), unlock length (default: 20 min), or model.
   - Click **Test API key** to verify connectivity.

## Supported Sites

* **Reddit** (`reddit.com`) — daily limit + AI judge appeals
* **YouTube** (`youtube.com`) — daily limit + AI judge appeals
* **X** (`x.com`, `twitter.com`) — daily limit + AI judge appeals
* **Instagram** (`instagram.com`) — strict daily limit only (appeals disabled)

## How It Works

* The daily limit and unlock length apply to every supported site. In settings you can give a site its own values, or turn limiting off for it.
* On YouTube, an approved appeal on a video unlocks for the video's length plus 5 minutes, up to 50 minutes. Other YouTube pages, live streams and videos of unknown length use the unlock length.
* **Vigilant enforcement** (optional, off by default) spot-checks the page you're on at random times during an unlock. If it's clearly unrelated to your reason, the site locks, appeals pause for 5 minutes, and later unlocks of that site that day are 5 minutes shorter. Private pages such as messages and settings are never checked.
* Time counts only while a tracked tab is visible and focused, and resets each day.
* When you appeal, your reason, the page URL and title, and visible page text are sent to your chosen AI provider. Your API key is stored only in this browser.
* If the judge can't be reached (network failure, timeout, rate limit or server error), an emergency override unlocks a short pass after a wait, up to 2 times a day per site.
* The settings page follows your browser's light or dark preference, or you can pick one with the **Theme** menu.

Gatekeeper is a tool for your own accountability, not a lock: you can always change its settings or disable the extension.

## Project Structure

```text
extension/
├── manifest.json       # Manifest V3 config and site match rules
├── background.js       # Service worker: per-site timers, unlock state, AI provider calls
├── content.js          # Site-agnostic timer badge, lock overlay, and multi-tab sync
├── icons/              # Extension icons (16, 48, 128 px)
├── sites/
│   ├── reddit.js       # Reddit page extractor & site metadata
│   ├── youtube.js      # YouTube page extractor & site metadata
│   ├── x.js            # X / Twitter page extractor & site metadata
│   └── instagram.js    # Instagram adapter (appeals disabled)
├── options.html        # Settings & unlock request audit log UI
├── options.js          # Settings persistence & status/log rendering
└── theme.js            # Light/dark theme for the settings page
```

## Extending to Other Sites

1. Add a site adapter in `extension/sites/<site>.js` that sets `window.__gatekeeperSite = { id, label, allowAppeal, placeholder, extractPage }`.
2. Add its URL match pattern and script pair (`["sites/<site>.js", "content.js"]`) to `content_scripts` in `extension/manifest.json`.
3. Optionally add site-specific judge guidance in `SITE_HINTS` (or disable appeals via `NO_APPEAL_SITES`) inside `extension/background.js`.
