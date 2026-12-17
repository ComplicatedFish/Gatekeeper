const DEFAULTS = {
  provider: 'gemini',
  apiKey: '',
  baseUrl: '',
  model: 'gemini-3.5-flash-lite',
  dailyLimitMin: 30,
  unlockMin: 20,
  fallbackWaitSec: 90,
  fallbackUnlockMin: 5,
  sites: {},
  vigilant: false, // vigilant-only
};

const PROVIDER_META = {
  gemini: {
    model: 'gemini-3.5-flash-lite',
    keyPlaceholder: 'AIza...',
    keyHint: 'Stored only in this browser (not synced). Get one at aistudio.google.com.',
    basePlaceholder: 'https://generativelanguage.googleapis.com/v1beta',
    modelHint: 'e.g. gemini-3.5-flash-lite, gemini-3.1-flash-lite',
  },
  anthropic: {
    model: 'claude-haiku-4-5',
    keyPlaceholder: 'sk-ant-...',
    keyHint: 'Stored only in this browser (not synced). Get one at console.anthropic.com.',
    basePlaceholder: 'https://api.anthropic.com/v1',
    modelHint: 'e.g. claude-haiku-4-5, claude-sonnet-4-5',
  },
  openai: {
    model: 'gpt-4o-mini',
    keyPlaceholder: 'sk-...',
    keyHint: 'Stored only in this browser (not synced). Optional for local servers like Ollama.',
    basePlaceholder: 'https://api.openai.com/v1 (or OpenRouter / Groq / Ollama URL)',
    modelHint: 'e.g. gpt-4o-mini, or any provider/local model name',
  },
};

const TEXT_FIELDS = ['provider', 'apiKey', 'baseUrl', 'model'];
const NUM_FIELDS = { dailyLimitMin: 1, unlockMin: 1, fallbackWaitSec: 10, fallbackUnlockMin: 1 };
const SITE_LABELS = { reddit: 'Reddit', youtube: 'YouTube', x: 'X', instagram: 'Instagram' };
const NO_APPEAL_SITES = new Set(['instagram']); // no appeals, so no unlock length
const SITE_FIELDS = ['dailyLimitMin', 'unlockMin'];

const $ = (id) => document.getElementById(id);

// Must match CONSENT_VERSION in background.js.
const CONSENT_VERSION = 1;

let saved = DEFAULTS; // last settings read from storage

function flash(text, ok = true) {
  const el = $('status');
  el.textContent = text;
  el.style.color = ok ? 'var(--ok)' : 'var(--bad)';
}

function updateProviderHints(swapModelIfDefault = false) {
  const p = $('provider').value || 'gemini';
  const meta = PROVIDER_META[p] || PROVIDER_META.gemini;
  $('apiKey').placeholder = meta.keyPlaceholder;
  $('keyHint').textContent = meta.keyHint;
  $('baseUrl').placeholder = meta.basePlaceholder;
  $('modelHint').textContent = meta.modelHint;

  if (swapModelIfDefault) {
    const cur = $('model').value.trim();
    const isAnyDefault = Object.values(PROVIDER_META).some((m) => m.model === cur);
    if (!cur || isAnyDefault) $('model').value = meta.model;
  }
}

// One row per site. A blank timer means "use the global setting", shown as the placeholder.
function buildSiteRows() {
  for (const [id, label] of Object.entries(SITE_LABELS)) {
    const tr = document.createElement('tr');
    const cell = (child) => {
      const td = document.createElement('td');
      td.append(child);
      tr.append(td);
    };
    const input = (type, field) => {
      const el = document.createElement('input');
      el.type = type;
      el.id = `${id}-${field}`;
      el.setAttribute('aria-label', `${label} ${field}`);
      if (type === 'number') el.min = NUM_FIELDS[field];
      return el;
    };
    cell(label);
    cell(input('checkbox', 'enabled'));
    cell(input('number', 'dailyLimitMin'));
    cell(NO_APPEAL_SITES.has(id) ? 'No appeals' : input('number', 'unlockMin'));
    $('sites').append(tr);
  }
}

function updateSitePlaceholders() {
  for (const id of Object.keys(SITE_LABELS)) {
    for (const field of SITE_FIELDS) {
      const el = $(`${id}-${field}`);
      if (el) el.placeholder = `Default (${$(field).value || DEFAULTS[field]})`;
    }
  }
}

function fillSiteRows(sites) {
  for (const id of Object.keys(SITE_LABELS)) {
    const own = sites[id] || {};
    $(`${id}-enabled`).checked = own.enabled !== false;
    for (const field of SITE_FIELDS) {
      const el = $(`${id}-${field}`);
      if (el) el.value = own[field] ?? '';
    }
  }
  updateSitePlaceholders();
}

// Keep only what differs from the defaults.
function readSiteRows() {
  const sites = {};
  for (const id of Object.keys(SITE_LABELS)) {
    const own = {};
    if (!$(`${id}-enabled`).checked) own.enabled = false;
    for (const field of SITE_FIELDS) {
      const raw = $(`${id}-${field}`)?.value;
      if (raw && Number(raw) >= NUM_FIELDS[field]) own[field] = Number(raw);
    }
    if (Object.keys(own).length) sites[id] = own;
  }
  return sites;
}

function formatSiteLine(siteId, st) {
  const name = SITE_LABELS[siteId] || siteId.charAt(0).toUpperCase() + siteId.slice(1);
  const used = Math.round(st.usedSec / 60);
  const lim = Math.round(st.limitSec / 60);
  if (st.enabled === false) return `${name}: not limited (turned off).`;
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
  saved = s;
  [...TEXT_FIELDS, ...Object.keys(NUM_FIELDS)].forEach((k) => ($(k).value = s[k]));
  updateProviderHints(false);
  fillSiteRows(s.sites);
  $('vigilant').checked = s.vigilant; // vigilant-only

  const { consent } = await chrome.storage.local.get('consent');
  const agreed = consent?.version === CONSENT_VERSION;
  $('consentBox').classList.toggle('agreed', agreed);
  $('consentAsk').hidden = agreed;
  $('consentDone').hidden = !agreed;
  $('consentWhen').textContent = agreed ? `You agreed on ${new Date(consent.at).toLocaleDateString()}.` : '';
  $('vigilant').disabled = !agreed; // vigilant-only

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
    tag.textContent = e.approve ? 'Approved' : e.kind === 'check' ? 'Penalized' : 'Denied';
    verdict.append(tag, document.createElement('br'), document.createTextNode(e.message || ''));
    tr.append(when, siteCell, why, verdict);
    tbody.append(tr);
  });
}

async function ensureCustomOriginPermission(baseUrl) {
  if (!baseUrl) return;
  try {
    const origin = new URL(baseUrl).origin + '/*';
    const has = await chrome.permissions.contains({ origins: [origin] });
    if (!has) await chrome.permissions.request({ origins: [origin] });
  } catch {
    // Ignore malformed URLs here; the API call will report a clear error if tested.
  }
}

async function save() {
  const s = {};
  TEXT_FIELDS.forEach((k) => (s[k] = $(k).value.trim()));
  if (!PROVIDER_META[s.provider]) s.provider = DEFAULTS.provider;
  if (!s.model) s.model = PROVIDER_META[s.provider].model;
  for (const [k, min] of Object.entries(NUM_FIELDS)) {
    const v = Number($(k).value);
    s[k] = Number.isFinite(v) && v >= min ? v : DEFAULTS[k];
  }
  s.sites = readSiteRows();
  s.vigilant = $('vigilant').checked; // vigilant-only
  await ensureCustomOriginPermission(s.baseUrl);
  await chrome.storage.local.set({ settings: s });
  flash('Saved');
  load();
}

$('provider').addEventListener('change', () => {
  // A key and base URL belong to one provider: never carry them over to another.
  const same = $('provider').value === saved.provider;
  $('apiKey').value = same ? saved.apiKey : '';
  $('baseUrl').value = same ? saved.baseUrl : '';
  updateProviderHints(true);
});
$('save').addEventListener('click', save);
$('agree').addEventListener('click', async () => {
  await chrome.storage.local.set({ consent: { version: CONSENT_VERSION, at: Date.now() } });
  load();
});
$('withdraw').addEventListener('click', async () => {
  // Withdrawing stops all requests to the provider.
  await chrome.storage.local.remove('consent');
  load();
});
SITE_FIELDS.forEach((f) => $(f).addEventListener('input', updateSitePlaceholders));
$('test').addEventListener('click', async () => {
  await save();
  flash('Testing...');
  const r = await chrome.runtime.sendMessage({ type: 'test-key' });
  if (r && r.ok) flash('API key works');
  else flash((r && r.error) || 'Test failed', false);
});

buildSiteRows();
load();
