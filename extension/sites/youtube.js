// YouTube site adapter for Gatekeeper.
// Registers window.__gatekeeperSite so content.js stays site-agnostic.

(() => {
  const clip = (t, n) => (t || '').replace(/\s+\n/g, '\n').trim().slice(0, n);

  function extractPage() {
    const parts = [];
    const path = location.pathname;
    let pageType = 'feed/home/other';
    if (path === '/watch') pageType = 'video';
    else if (path.startsWith('/shorts/')) pageType = 'shorts';
    else if (path === '/results') pageType = 'search results';
    parts.push(`PAGE_TYPE: ${pageType}`);

    const titleEl = document.querySelector(
      'h1.ytd-watch-metadata yt-formatted-string, #title h1, h1',
    );
    parts.push(`HEADING: ${clip(titleEl ? titleEl.innerText : document.title, 300)}`);

    const channelEl = document.querySelector(
      '#owner #channel-name a, ytd-watch-metadata ytd-channel-name a',
    );
    if (channelEl) parts.push(`CHANNEL: ${clip(channelEl.innerText, 120)}`);

    const descEl = document.querySelector('#description-inner, #snippet-text');
    if (descEl) parts.push(`DESCRIPTION: ${clip(descEl.innerText, 1500)}`);

    const comments = [...document.querySelectorAll('ytd-comment-thread-renderer #content-text')]
      .slice(0, 8)
      .map((c) => clip(c.innerText, 400))
      .filter(Boolean);
    if (comments.length) parts.push('TOP_COMMENTS:\n- ' + comments.join('\n- '));

    if (!descEl && !comments.length) {
      const main = document.querySelector('#contents, ytd-browse, main') || document.body;
      parts.push(`PAGE_TEXT: ${clip(main.innerText, 2500)}`);
    }
    return parts.join('\n').slice(0, 6500);
  }

  window.__gatekeeperSite = {
    id: 'youtube',
    label: 'YouTube',
    allowAppeal: true,
    placeholder:
      'e.g. Watching a Docker networking tutorial or troubleshooting an audio driver issue.',
    extractPage,
  };
})();
