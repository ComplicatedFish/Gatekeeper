// Reddit site adapter for Gatekeeper.
// Registers window.__gatekeeperSite so content.js stays site-agnostic.

(() => {
  const clip = (t, n) => (t || '').replace(/\s+\n/g, '\n').trim().slice(0, n);

  function extractPage() {
    const parts = [];
    const sub = location.pathname.match(/\/r\/([^/]+)/);
    if (sub) parts.push(`SUBREDDIT: r/${sub[1]}`);
    parts.push(
      `PAGE_TYPE: ${/\/comments\//.test(location.pathname) ? 'thread' : 'not a thread (feed/other)'}`,
    );

    const h1 = document.querySelector('h1');
    parts.push(`HEADING: ${clip(h1 ? h1.innerText : document.title, 300)}`);

    const body = document.querySelector(
      'shreddit-post [slot="text-body"], .expando .usertext-body, [data-post-click-location="text-body"]',
    );
    if (body) parts.push(`POST_BODY: ${clip(body.innerText, 2500)}`);

    const comments = [
      ...document.querySelectorAll(
        'shreddit-comment [slot="comment"], .commentarea .comment .usertext-body',
      ),
    ]
      .slice(0, 12)
      .map((c) => clip(c.innerText, 500))
      .filter(Boolean);
    if (comments.length) parts.push('TOP_COMMENTS:\n- ' + comments.join('\n- '));

    if (!body && !comments.length) {
      const main = document.querySelector('main') || document.body;
      parts.push(`PAGE_TEXT: ${clip(main.innerText, 3000)}`);
    }
    return parts.join('\n').slice(0, 6500);
  }

  window.__gatekeeperSite = {
    id: 'reddit',
    label: 'Reddit',
    placeholder:
      "e.g. Fixing a Docker build error. This thread describes the same error I'm getting.",
    extractPage,
    // vigilant:start
    // Never spot-check private pages.
    isPrivate: () =>
      location.hostname === 'chat.reddit.com' || /^\/(message|chat|settings)\b/.test(location.pathname),
    // vigilant:end
  };
})();
