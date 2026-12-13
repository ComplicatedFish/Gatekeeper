const DEFAULTS = {
  provider: 'gemini',
  apiKey: '',
  baseUrl: '',
  model: 'gemini-3.5-flash-lite',
  dailyLimitMin: 30,
  unlockMin: 20,
  fallbackWaitSec: 90,
  fallbackUnlockMin: 5,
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

const $ = (id) => document.getElementById(id);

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
  saved = s;
  [...TEXT_FIELDS, ...Object.keys(NUM_FIELDS)].forEach((k) => ($(k).value = s[k]));
  updateProviderHints(false);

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
$('test').addEventListener('click', async () => {
  await save();
  flash('Testing...');
  const r = await chrome.runtime.sendMessage({ type: 'test-key' });
  if (r && r.ok) flash('API key works');
  else flash((r && r.error) || 'Test failed', false);
});

load();
