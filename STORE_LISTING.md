# Chrome Web Store dashboard: draft text

Draft answers for the **Privacy practices** tab of the Chrome Web Store developer dashboard. They describe the store build made by `node scripts/build-store.mjs`, which leaves out vigilant enforcement (see the README). If the code changes what it sends, update this file, the privacy policy (`docs/privacy.md`) and the in-extension notice together, and bump `CONSENT_VERSION` in `extension/background.js` and `extension/options.js`.

## Single purpose

> Gatekeeper limits how long you spend each day on distracting websites (Reddit, YouTube, X and Instagram). When a site's daily limit runs out, you can explain why you need it, and an AI model you choose decides whether to unlock it for a short time.

## Permission justifications

**storage**

> Saves the user's settings (including their API key), today's minutes used per site, active unlocks and a list of the last 50 unlock requests, all in local storage on the user's computer. Nothing is synced.

**Host permission: https://generativelanguage.googleapis.com/\***

> Sends the user's unlock request (their reason, and the current page's address, title and visible text) to Google Gemini when the user picks Gemini as their AI judge. The request uses the user's own API key.

**Host permission: https://api.anthropic.com/\***

> Same as above, for users who pick Anthropic Claude as their AI judge.

**Host permission: https://api.openai.com/\***

> Same as above, for users who pick OpenAI as their AI judge.

**Optional host permissions: https://\*/\*, http://localhost/\*, http://127.0.0.1/\***

> Not granted at install. Requested only when the user enters a custom base URL for an OpenAI-compatible AI service (for example OpenRouter, Groq, or a model running locally with Ollama), and then only for that one address's origin. Chrome shows its own permission prompt for that origin. The extension never requests access to all sites.

**Content scripts on reddit.com, youtube.com, x.com, twitter.com and instagram.com** (if the form asks about host access through content scripts)

> Counts time spent on these sites, shows the remaining time, locks the page when the daily limit runs out, and reads the visible page text only when the user asks for an unlock.

**Remote code**

> No, I am not using remote code. All JavaScript is packaged with the extension.

## Data usage

Tick these categories:

- **Website content**: the visible text, title and address of the page the user is on, sent to the user's chosen AI provider only when they ask for an unlock.
- **Web browsing activity**: the address of that page, and the minutes used per limited site (kept locally only).
- **Authentication information**: the user's own API key for their AI provider, stored locally and sent only to that provider with each request.

Leave the other categories unticked (personally identifiable information, health, financial and payment, personal communications, location, user activity). The reason the user types is free text sent with the request; it is covered by website content and is used only for the judgement.

Tick all three certifications:

- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL**

> https://complicatedfish.github.io/Gatekeeper/privacy.html

This works once GitHub Pages is turned on for the repository: Settings > Pages > Build and deployment > Deploy from a branch > `main` / `/docs`.

## Store listing description (suggested addition)

Add a short paragraph like this to the end of the listing description, so reviewers see the data flow up front:

> Gatekeeper has no server of its own. When you ask for an unlock, it sends your reason and the current page's address, title and text to the AI provider you choose, using your own API key. It asks for your agreement in its settings before sending anything. Privacy policy: https://complicatedfish.github.io/Gatekeeper/privacy.html

## Before you submit

- Run `node scripts/build-store.mjs`, then zip the contents of `dist/store/` so `manifest.json` is at the top level. Don't upload the `extension/` folder itself: it has vigilant enforcement in it.
- Screenshots: the settings page with the data notice, and a locked page with the appeal box.
- Reviewers can test the appeal flow only with an API key. If you don't want to give them one, mention in the reviewer notes that they can use their own Gemini key from aistudio.google.com, or that a local Ollama server works with no key.
