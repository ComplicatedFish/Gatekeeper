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

## Two versions

* **Full version** (`extension/`): everything, including vigilant enforcement. Load it unpacked as above.
* **Chrome Web Store version**: the same extension without vigilant enforcement, since sending page content at random times is unlikely to pass store review. Build it with `node scripts/build-store.mjs` (Node 18 or newer, no dependencies), which writes it to `dist/store/`.

Vigilant code in `extension/` is marked so the build can remove it: lines between `// vigilant:start` and `// vigilant:end` (or `<!-- vigilant:start -->` and `<!-- vigilant:end -->` in HTML) are dropped, and so is any single line ending in `// vigilant-only`. The build stops with an error if any mention of vigilant mode is left, or if a file is no longer valid JavaScript. When you change vigilant code, keep it inside the markers.

## Supported Sites

* **Reddit** (`reddit.com`) — daily limit + AI judge appeals
* **YouTube** (`youtube.com`) — daily limit + AI judge appeals
* **X** (`x.com`, `twitter.com`) — daily limit + AI judge appeals
* **Instagram** (`instagram.com`) — strict daily limit only (appeals disabled)

## How It Works

* The daily limit and unlock length apply to every supported site. In settings you can give a site its own values, or turn limiting off for it.
* On YouTube, an approved appeal on a video unlocks for the video's length plus 5 minutes, up to 50 minutes. Other YouTube pages, live streams and videos of unknown length use the unlock length.
* **Vigilant enforcement** (optional, off by default, not in the Chrome Web Store version) spot-checks the page you're on at random times during an unlock. If it's clearly unrelated to your reason, the site locks, appeals pause for 5 minutes, and later unlocks of that site that day are 5 minutes shorter. Private pages such as messages and settings are never checked.
* Time counts only while a tracked tab is visible and focused, and resets each day.
* Nothing is sent to an AI provider until you agree to the data notice in settings (see [Privacy](#privacy)).
* If the judge can't be reached (network failure, timeout, rate limit or server error), an emergency override unlocks a short pass after a wait, up to 2 times a day per site.
* The settings page follows your browser's light or dark preference, or you can pick one with the **Theme** menu.

Gatekeeper is a tool for your own accountability, not a lock: you can always change its settings or disable the extension.

## Privacy

Gatekeeper has no server of its own, and the developer never receives your data. When you ask for an unlock, your reason and the current page's URL, title and visible text are sent straight from your browser to the AI provider you choose, with your API key. Vigilant enforcement, if you turn it on in the version loaded from GitHub, sends the same page details at random times during an unlock. The extension asks for your agreement in its settings before sending anything, and you can withdraw it there at any time. Your API key, settings and unlock history stay in this browser's local storage.

The use of information received by Gatekeeper adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements. Full details are in the [privacy policy](https://complicatedfish.github.io/Gatekeeper/privacy.html) ([source](docs/privacy.md)).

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
scripts/
└── build-store.mjs     # Builds the Chrome Web Store version into dist/store/
docs/                   # GitHub Pages site: privacy policy
STORE_LISTING.md        # Draft answers for the Chrome Web Store privacy tab
```

## Extending to Other Sites

1. Add a site adapter in `extension/sites/<site>.js` that sets `window.__gatekeeperSite = { id, label, allowAppeal, placeholder, extractPage }`.
2. Add its URL match pattern and script pair (`["sites/<site>.js", "content.js"]`) to `content_scripts` in `extension/manifest.json`.
3. Optionally add site-specific judge guidance in `SITE_HINTS` (or disable appeals via `NO_APPEAL_SITES`) inside `extension/background.js`.
