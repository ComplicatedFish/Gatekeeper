---
title: Gatekeeper privacy policy
---

# Gatekeeper privacy policy

Last updated: December 17, 2026

Gatekeeper is a Chrome extension that puts a daily time limit on distracting websites. When the limit runs out, you can explain why you need the site, and an AI model that you choose decides whether to unlock it for a while.

Gatekeeper has no server of its own. The developer does not collect, receive, store, sell or share any of your data. This policy explains what the extension keeps in your browser and what it sends to the AI provider you pick.

## What is sent, and to whom

Gatekeeper sends data only to the AI provider you choose in its settings, and only after you agree to the data notice in the settings page. The provider is one of:

- Google Gemini (`generativelanguage.googleapis.com`)
- Anthropic (`api.anthropic.com`)
- OpenAI (`api.openai.com`)
- an OpenAI-compatible server at a base URL you enter yourself, such as OpenRouter, Groq, or a model running on your own computer with Ollama

Data is sent directly from your browser to that provider over HTTPS (or to `localhost` for a local model). It is sent at these times:

- **When you ask for an unlock** on a locked site: the reason you type, the address and title of the page you are on, and the visible text of that page (about 6,500 characters at most, such as a post, its comments, or a video's description).
- **If you turn on vigilant enforcement** (off by default, and only in the version you load yourself from GitHub; the Chrome Web Store version doesn't have it): the address, title and visible text of the page you are on, together with the reason you gave, at random times during an unlock, without you pressing anything. Private pages such as messages and account settings are never checked.
- **When you press Test API key**: a short test message.
- **With every request**: your API key, which the provider needs to accept the request.

Your provider handles this data under its own terms and privacy policy. Please read them before you choose one.

Gatekeeper does not send anything about sites it does not limit, and it does not send your browsing history.

## What stays in your browser

These are kept in Chrome's local extension storage on your computer. They are not synced to your Google account and are never sent to the developer:

- your settings, including your API key
- how many minutes you have used on each limited site today, and any active unlocks
- a list of your last 50 unlock requests, with their reason, page address and verdict, shown in the settings page
- your agreement to the data notice, and when you gave it

The settings page also remembers your light or dark theme choice.

## How the data is used

Data is used only to decide whether to unlock a site, which is the extension's single purpose. It is not used for advertising, analytics, credit decisions or any other purpose, and it is not sold or transferred to anyone other than the AI provider you choose.

The use of information received by Gatekeeper adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements.

## Your choices

- Nothing is sent until you agree to the data notice in Gatekeeper's settings.
- You can withdraw your agreement at any time with the Withdraw button in settings. Gatekeeper then sends nothing until you agree again.
- You can turn off limiting for any site, and, in the GitHub version, turn off vigilant enforcement.
- Removing the extension from Chrome deletes everything it stored.

## Changes to this policy

If what Gatekeeper sends changes, this page will be updated and the extension will ask for your agreement again before sending anything under the new terms.

## Contact

Questions about this policy can be raised as an issue at [github.com/ComplicatedFish/Gatekeeper](https://github.com/ComplicatedFish/Gatekeeper/issues).
