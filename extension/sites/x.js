// X (Twitter) site adapter for Gatekeeper.
// Registers window.__gatekeeperSite so content.js stays site-agnostic.

(() => {
  const clip = (t, n) => (t || '').replace(/\s+\n/g, '\n').trim().slice(0, n);

  function extractPage() {
    const parts = [];
    const path = location.pathname;
    let pageType = 'feed/other';
    if (/\/status\/\d+/.test(path)) pageType = 'post/thread';
    else if (path.startsWith('/search')) pageType = 'search results';
    parts.push(`PAGE_TYPE: ${pageType}`);
    parts.push(`HEADING: ${clip(document.title, 300)}`);

    const tweets = [...document.querySelectorAll('article[data-testid="tweet"]')]
      .slice(0, 10)
      .map((el) => {
        const user = el.querySelector('[data-testid="User-Name"]');
        const body = el.querySelector('[data-testid="tweetText"]');
        const who = user ? clip(user.innerText.replace(/\n+/g, ' '), 80) : '';
        const text = body ? clip(body.innerText, 500) : '';
        return text ? (who ? `${who}: ${text}` : text) : '';
      })
      .filter(Boolean);

    if (tweets.length) {
      parts.push('POSTS:\n- ' + tweets.join('\n- '));
    } else {
      const main = document.querySelector('main') || document.body;
      parts.push(`PAGE_TEXT: ${clip(main.innerText, 2500)}`);
    }
    return parts.join('\n').slice(0, 6500);
  }

  window.__gatekeeperSite = {
    id: 'x',
    label: 'X',
    allowAppeal: true,
    placeholder:
      'e.g. Checking an official library release thread or service outage status update.',
    extractPage,
    // vigilant:start
    // Never spot-check private pages.
    isPrivate: () => /^\/(messages|i\/chat|settings)\b/.test(location.pathname),
    // vigilant:end
  };
})();
