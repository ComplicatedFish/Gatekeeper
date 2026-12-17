// Gatekeeper - site-agnostic content script.
// Reads site metadata & page extractor from window.__gatekeeperSite (set by sites/*.js).

(() => {
  if (window.__gatekeeperActive) return;
  window.__gatekeeperActive = true;

  const site = window.__gatekeeperSite || {
    id: location.hostname.replace(/^www\./, ''),
    label: location.hostname.replace(/^www\./, ''),
    allowAppeal: true,
    placeholder: 'e.g. Looking up documentation or troubleshooting a specific issue.',
    extractPage: () => ((document.body && document.body.innerText) || '').trim().slice(0, 6500),
  };
  const allowAppeal = site.allowAppeal !== false;

  let st = { enabled: true, limitSec: 1800, usedSec: 0, unlockUntil: 0, fallbackWaitSec: 90, consented: true };
  let pending = 0; // seconds counted locally but not yet sent to the background
  let tickCount = 0;
  let alive = true;
  let ui = null;
  let locked = false;
  let prevOverflow = null;
  // vigilant:start
  let checking = false; // a vigilant check is in flight
  let penalized = false;
  let pageUrl = location.href;
  let pageSince = Date.now();
  const SETTLE_MS = 20000; // don't judge a page the user has only just landed on
  // vigilant:end

  const unlocked = () => st.unlockUntil > Date.now();
  const isBlocked = () => st.enabled && !unlocked() && st.usedSec >= st.limitSec;
  const mmss = (s) => {
    s = Math.max(0, Math.floor(s));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  async function send(msg) {
    try {
      return await chrome.runtime.sendMessage({ site: site.id, ...msg });
    } catch (e) {
      if (/context invalidated/i.test(String(e))) stop(); // extension was reloaded
      return null;
    }
  }

  function applyStatus(s) {
    if (!s || s.limitSec === undefined) return;
    st = {
      enabled: s.enabled !== false,
      limitSec: s.limitSec,
      usedSec: s.usedSec,
      unlockUntil: s.unlockUntil || 0,
      fallbackWaitSec: s.fallbackWaitSec || 90,
      penaltyUntil: s.penaltyUntil || 0, // vigilant-only
      penaltyMsg: s.penaltyMsg || '', // vigilant-only
      consented: s.consented !== false,
    };
  }

  async function flush() {
    const seconds = pending;
    pending = 0;
    const s = await send({ type: 'tick', seconds });
    applyStatus(s);
    if (s && s.checkDue) vigilCheck(); // vigilant-only
  }

  // vigilant:start
  function trackPage() {
    if (location.href === pageUrl) return;
    pageUrl = location.href;
    pageSince = Date.now();
  }

  // Vigilant enforcement: the background says when a check is due; only the tab in use answers.
  async function vigilCheck() {
    trackPage();
    if (checking || document.hidden || !document.hasFocus()) return;
    if (Date.now() - pageSince < SETTLE_MS || site.isPrivate?.()) return;
    checking = true;
    const res = await send({
      type: 'vigil-check',
      url: location.href,
      title: document.title,
      content: site.extractPage(),
    });
    checking = false;
    if (alive && res && res.status) {
      applyStatus(res.status);
      render();
    }
  }
  // vigilant:end

  // ---------- UI (shadow DOM so site CSS can't touch it)

  function ensureUi() {
    if (ui) return ui;
    const host = document.createElement('div');
    host.id = 'gatekeeper-host';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { all: initial; }
        * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
        [hidden] { display: none !important; }
        .badge { position: fixed; right: 12px; bottom: 12px; z-index: 2147483646; pointer-events: none;
          background: rgba(20,22,30,.78); color: #dfe3ee; font-size: 12px; padding: 5px 10px;
          border-radius: 999px; border: 1px solid rgba(255,255,255,.12); }
        .badge.warn { background: rgba(120,70,0,.85); color: #ffe7b8; }
        .badge.open { background: rgba(10,80,50,.85); color: #c9ffe4; }
        .wall { position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center;
          justify-content: center; padding: 24px; background: rgba(10,12,18,.93);
          backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
        .card { width: min(520px, 100%); background: #171a23; color: #e8eaf0; border: 1px solid #2b3040;
          border-radius: 16px; padding: 28px; box-shadow: 0 20px 60px rgba(0,0,0,.5); }
        h1 { margin: 0 0 6px; font-size: 22px; font-weight: 650; }
        .sub { margin: 0 0 20px; color: #9aa3b8; font-size: 14px; }
        label { display: block; font-size: 13px; color: #b9c0d4; margin-bottom: 6px; }
        textarea { width: 100%; resize: vertical; min-height: 84px; background: #0f1118; color: #e8eaf0;
          border: 1px solid #343a4d; border-radius: 10px; padding: 10px 12px; font-size: 14px; outline: none; }
        textarea:focus { border-color: #6b8cff; }
        .row { display: flex; gap: 10px; margin-top: 12px; }
        button { cursor: pointer; border: 0; border-radius: 10px; padding: 10px 16px; font-size: 14px;
          font-weight: 600; background: #5b7cff; color: white; }
        button:disabled { opacity: .5; cursor: default; }
        button.ghost { background: #262b3b; color: #cdd3e6; }
        .msg { min-height: 20px; margin: 14px 0 0; font-size: 13px; color: #9aa3b8; line-height: 1.4; }
        .msg.bad { color: #ff9b9b; }
        #fb { margin-top: 12px; }
      </style>
      <div class="badge" hidden></div>
      <div class="wall" hidden>
        <div class="card">
          <h1 id="title"></h1>
          <p class="sub"></p>
          <div id="appealBox">
            <label for="why">Need it for something specific? Tell the judge why.</label>
            <textarea id="why"></textarea>
          </div>
          <p id="noAppealNote" class="sub" hidden>Appeals are disabled for this site. Come back tomorrow.</p>
          <div id="consentNote" hidden>
            <p class="sub">To judge your reason, Gatekeeper sends it to your AI provider along with this page's
              address, title and visible text. It needs your OK first, in settings.</p>
            <button id="openSettings">Review in settings</button>
          </div>
          <div class="row">
            <button id="ask">Ask the judge</button>
            <button id="leave" class="ghost">Never mind</button>
          </div>
          <p class="msg" id="msg"></p>
          <div id="fb" hidden><button id="fbBtn" class="ghost">Judge unreachable: emergency override</button></div>
        </div>
      </div>`;
    document.documentElement.appendChild(host);

    // keep site keyboard shortcuts from firing while typing
    ['keydown', 'keyup', 'keypress'].forEach((t) => host.addEventListener(t, (e) => e.stopPropagation()));

    const q = (s) => root.querySelector(s);
    ui = {
      host,
      badge: q('.badge'),
      wall: q('.wall'),
      title: q('#title'),
      sub: q('.sub'),
      appealBox: q('#appealBox'),
      noAppealNote: q('#noAppealNote'),
      why: q('#why'),
      ask: q('#ask'),
      leave: q('#leave'),
      msg: q('#msg'),
      fb: q('#fb'),
      fbBtn: q('#fbBtn'),
      consentNote: q('#consentNote'),
      openSettings: q('#openSettings'),
    };
    ui.title.textContent = `${site.label} is closed for today`;
    ui.why.placeholder = site.placeholder || '';
    if (!allowAppeal) {
      ui.noAppealNote.hidden = false;
    }

    const setMsg = (t, bad) => {
      ui.msg.textContent = t || '';
      ui.msg.className = 'msg' + (bad ? ' bad' : '');
    };

    ui.openSettings.addEventListener('click', () => send({ type: 'open-options' }));

    ui.leave.addEventListener('click', () => {
      location.href = 'about:blank';
    });

    async function submitRequest() {
      if (ui.ask.disabled) return;
      const reason = ui.why.value.trim();
      if (reason.length < 10) return setMsg('Say a bit more: what exactly are you trying to do?', true);
      ui.ask.disabled = true;
      setMsg(`The judge is reading the ${site.label} page...`);
      const res = await send({
        type: 'unlock-request',
        siteLabel: site.label,
        reason,
        url: location.href,
        title: document.title,
        content: site.extractPage(),
        videoSec: site.videoSeconds?.(),
      });
      if (!alive) return; // stop() removed the UI
      ui.ask.disabled = false;
      if (!res) return setMsg('Could not reach the extension. Reload the page.', true);
      if (res.status) applyStatus(res.status);
      if (res.ok === false) {
        setMsg(res.error || 'Something went wrong.', true);
        ui.fb.hidden = !res.canFallback;
      } else if (res.approved) {
        setMsg('');
        ui.why.value = '';
        ui.fb.hidden = true;
      } else {
        setMsg(res.message || 'Denied.', true);
        ui.fb.hidden = true;
      }
      render();
    }

    ui.ask.addEventListener('click', submitRequest);
    ui.why.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        submitRequest();
      }
    });

    ui.fbBtn.addEventListener('click', async () => {
      ui.fbBtn.disabled = true;
      const r = await send({ type: 'fallback-start' });
      if (!alive) return;
      if (!r || !r.ok) {
        setMsg((r && r.error) || 'Override not available.', true);
        ui.fbBtn.disabled = false;
        return;
      }
      let left = r.waitSec;
      ui.fbBtn.textContent = `Override unlocks in ${left}s...`;
      const iv = setInterval(async () => {
        left--;
        if (left > 0) {
          ui.fbBtn.textContent = `Override unlocks in ${left}s...`;
          return;
        }
        clearInterval(iv);
        const u = await send({ type: 'fallback-unlock' });
        if (!alive) return;
        if (u && u.ok) {
          applyStatus(u.status);
          ui.fb.hidden = true;
          setMsg('');
        } else {
          setMsg((u && u.error) || 'Override failed.', true);
        }
        ui.fbBtn.disabled = false;
        ui.fbBtn.textContent = 'Judge unreachable: emergency override';
        render();
      }, 1000);
    });

    return ui;
  }

  function lockPage() {
    if (!locked) {
      locked = true;
      prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.setProperty('overflow', 'hidden', 'important');
    }
    // A fullscreen element is drawn above everything, including the wall.
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    document.querySelectorAll('video, audio').forEach((m) => {
      try { m.pause(); } catch {}
    });
  }

  function unlockPage() {
    if (!locked) return;
    locked = false;
    document.documentElement.style.overflow = prevOverflow || '';
  }

  function render() {
    if (!alive) return;
    const u = ensureUi();
    const blocked = isBlocked();
    const wasHidden = u.wall.hidden;
    u.wall.hidden = !blocked;

    // Until the user agrees to the data notice, there is nothing to appeal with.
    const needsConsent = allowAppeal && !st.consented;
    u.consentNote.hidden = !needsConsent;
    u.appealBox.hidden = !allowAppeal || needsConsent;
    u.ask.hidden = !allowAppeal || needsConsent;

    if (blocked) {
      u.sub.textContent = `You've used ${Math.round(st.usedSec / 60)} of ${Math.round(st.limitSec / 60)} minutes today.`;
      lockPage();
      if (wasHidden && allowAppeal && st.consented) u.why.focus();
    } else {
      unlockPage();
    }

    // vigilant:start
    const wait = (st.penaltyUntil || 0) - Date.now();
    if (wait > 0) {
      penalized = true;
      u.ask.disabled = true;
      u.fb.hidden = true;
      u.msg.textContent = `Caught off task. ${st.penaltyMsg} You can appeal again in ${mmss(wait / 1000)}.`;
      u.msg.className = 'msg bad';
    } else if (penalized) {
      penalized = false;
      u.ask.disabled = false;
      u.msg.textContent = '';
    }
    // vigilant:end

    u.badge.hidden = blocked || !st.enabled;
    if (!blocked) {
      if (unlocked()) {
        u.badge.textContent = `Unlocked · ${mmss((st.unlockUntil - Date.now()) / 1000)} left`;
        u.badge.className = 'badge open';
      } else {
        const left = st.limitSec - st.usedSec;
        u.badge.textContent = `${site.label} · ${mmss(left)} left today`;
        u.badge.className = 'badge' + (left < 300 ? ' warn' : '');
      }
    }
  }

  function stop() {
    alive = false;
    clearInterval(timer);
    chrome.storage?.onChanged.removeListener(onStorageChange); // gone once the context is invalidated
    unlockPage();
    if (ui) ui.host.remove();
    ui = null;
  }

  // ---------- multi-tab & settings sync

  async function onStorageChange(changes, area) {
    if (area !== 'local' || !alive) return;
    if (changes.state || changes.settings || changes.consent) {
      const s = await send({ type: 'status' });
      applyStatus(s);
      render();
    }
  }
  chrome.storage.onChanged.addListener(onStorageChange);

  // ---------- main loop: 1s UI tick, sync with background every 5s

  const timer = setInterval(() => {
    if (!alive) return;
    const active = !document.hidden && document.hasFocus();
    if (active && st.enabled && !unlocked() && st.usedSec < st.limitSec) {
      st.usedSec++;
      pending++;
    }
    tickCount++;
    trackPage(); // vigilant-only
    if (pending >= 5 || tickCount % 5 === 0) flush();
    render();
  }, 1000);

  const resync = async () => {
    if (!alive) return;
    await flush();
    render();
  };
  document.addEventListener('visibilitychange', resync);
  window.addEventListener('focus', resync);

  resync();
})();
