const DEFAULTS = {
  apiKey: '',
  model: 'gemini-3.5-flash-lite',
  dailyLimitMin: 30,
  unlockMin: 20,
  fallbackWaitSec: 90,
  fallbackUnlockMin: 5,
};
const TEXT_FIELDS = ['apiKey', 'model'];
const NUM_FIELDS = { dailyLimitMin: 1, unlockMin: 1, fallbackWaitSec: 10, fallbackUnlockMin: 1 };

const $ = (id) => document.getElementById(id);

function flash(text, ok = true) {
  const el = $('status');
  el.textContent = text;
  el.style.color = ok ? '#0a7d4a' : '#b3261e';
}

const SITE_LABELS = { reddit: 'Reddit', youtube: 'YouTube', x: 'X', instagram: 'Instagram' };

function formatSiteLine(siteId, st) {
  const name = SITE_LABELS[siteId] || siteId.charAt(0).toUpperCase() + siteId.slice(1);
  const used = Math.round(st.usedSec / 60);
  const lim = Math.round(st.limitSec / 60);
  let line = `${name}: ${used} of ${lim} min used today.`;
  if (st.unlocked) {
    line += ` Unlocked for another ${Math.ceil((st.unlockUntil - Date.now()) / 60000)} min.`;
  } else if (st.blocked) {
    line += siteId === 'instagram' ? ' Locked for today (appeals disabled).' : ' Currently locked.';
  }
  return line;
}

async function load() {
  const { settings } = await chrome.storage.local.get('settings');
  const s = { ...DEFAULTS, ...(settings || {}) };
  [...TEXT_FIELDS, ...Object.keys(NUM_FIELDS)].forEach((k) => ($(k).value = s[k]));

  const st = await chrome.runtime.sendMessage({ type: 'status' });
  const usageEl = $('usage');
  usageEl.textContent = '';
  if (st && st.sites) {
    const entries = Object.entries(st.sites);
    entries.forEach(([id, siteStatus], i) => {
      if (i > 0) usageEl.appendChild(document.createElement('br'));
      usageEl.appendChild(document.createTextNode(formatSiteLine(id, siteStatus)));
    });
  } else if (st) {
    usageEl.textContent = formatSiteLine(st.site || 'reddit', st);
  }

  const { log } = await chrome.storage.local.get('log');
  const tbody = $('log');
  tbody.textContent = '';
  (log || []).forEach((e) => {
    const tr = document.createElement('tr');
    const when = document.createElement('td');
    when.textContent = new Date(e.t).toLocaleString();
    const siteCell = document.createElement('td');
    siteCell.textContent = e.site || 'reddit';
    const why = document.createElement('td');
    why.textContent = e.reason;
    const verdict = document.createElement('td');
    const tag = document.createElement('span');
    tag.className = e.approve ? 'yes' : 'no';
    tag.textContent = e.approve ? 'Approved' : 'Denied';
    verdict.append(tag, document.createElement('br'), document.createTextNode(e.message || ''));
    tr.append(when, siteCell, why, verdict);
    tbody.append(tr);
  });
}

async function save() {
  const s = {};
  TEXT_FIELDS.forEach((k) => (s[k] = $(k).value.trim()));
  if (!s.model) s.model = DEFAULTS.model;
  for (const [k, min] of Object.entries(NUM_FIELDS)) {
    const v = Number($(k).value);
    s[k] = Number.isFinite(v) && v >= min ? v : DEFAULTS[k];
  }
  await chrome.storage.local.set({ settings: s });
  flash('Saved');
  load();
}

$('save').addEventListener('click', save);
$('test').addEventListener('click', async () => {
  await save();
  flash('Testing...');
  const r = await chrome.runtime.sendMessage({ type: 'test-key' });
  if (r && r.ok) flash('API key works');
  else flash((r && r.error) || 'Test failed', false);
});

load();
