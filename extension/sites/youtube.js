// YouTube site adapter for Gatekeeper.
// Registers window.__gatekeeperSite so content.js stays site-agnostic.

(() => {
  const clip = (t, n) => (t || '').replace(/\s+\n/g, '\n').trim().slice(0, n);

  // YouTube keeps earlier pages in the DOM, hidden. Only read what is actually rendered.
  const visible = (selector) =>
    [...document.querySelectorAll(selector)].filter((el) => el.getClientRects().length);

  function extractPage() {
    const parts = [];
    const path = location.pathname;
    let pageType = 'feed/home/other';
    if (path === '/watch') pageType = 'video';
    else if (path.startsWith('/shorts/')) pageType = 'shorts';
    else if (path === '/results') pageType = 'search results';
    parts.push(`PAGE_TYPE: ${pageType}`);

    const [titleEl] = visible('h1.ytd-watch-metadata yt-formatted-string, #title h1, h1');
    parts.push(`HEADING: ${clip(titleEl ? titleEl.innerText : document.title, 300)}`);

    const [channelEl] = visible('#owner #channel-name a, ytd-watch-metadata ytd-channel-name a');
    if (channelEl) parts.push(`CHANNEL: ${clip(channelEl.innerText, 120)}`);

    const [descEl] = visible('#description-inner, #snippet-text');
    if (descEl) parts.push(`DESCRIPTION: ${clip(descEl.innerText, 1500)}`);

    const comments = visible('ytd-comment-thread-renderer #content-text')
      .slice(0, 8)
      .map((c) => clip(c.innerText, 400))
      .filter(Boolean);
    if (comments.length) parts.push('TOP_COMMENTS:\n- ' + comments.join('\n- '));

    if (!descEl && !comments.length) {
      const main = visible('#contents, ytd-browse, main')[0] || document.body;
      parts.push(`PAGE_TEXT: ${clip(main.innerText, 2500)}`);
    }
    return parts.join('\n').slice(0, 6500);
  }

  // Length of the video on a watch page, in seconds, or null if unknown.
  // YouTube's structured data is checked first: during an ad, the player reports the ad's length.
  function videoSeconds() {
    const id = location.pathname === '/watch' && new URLSearchParams(location.search).get('v');
    if (!id) return null;

    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      let data;
      try {
        data = JSON.parse(script.textContent);
      } catch {
        continue;
      }
      if (data?.['@type'] !== 'VideoObject' || !String(data.embedUrl).endsWith(`/${id}`)) continue;
      // A stream that is still live has no final length.
      if ([].concat(data.publication || []).some((p) => p.isLiveBroadcast && !p.endDate)) return null;
      const t = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(data.duration || '');
      if (t) return (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0);
    }

    const player = document.querySelector('#movie_player');
    if (!player || player.classList.contains('ad-showing') || player.querySelector('.ytp-live')) return null;
    const duration = player.querySelector('video')?.duration;
    return Number.isFinite(duration) ? Math.round(duration) : null;
  }

  window.__gatekeeperSite = {
    id: 'youtube',
    label: 'YouTube',
    allowAppeal: true,
    placeholder:
      'e.g. Watching a Docker networking tutorial or troubleshooting an audio driver issue.',
    extractPage,
    videoSeconds,
    // vigilant:start
    // Never spot-check private pages.
    isPrivate: () => /^\/account\b/.test(location.pathname),
    // vigilant:end
  };
})();
