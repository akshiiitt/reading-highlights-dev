// Popup logic for Quick Highlights

function slugify(str, maxLen = 80) {
  const s = (str || '')
    .toLowerCase()
    .replace(/https?:\/\/|www\./g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '-')
    .replace(/-+/g, '-');
  return s.slice(0, maxLen).replace(/-+$/g, '');
}

function computeFilePath(urlStr, title, rootFolder) {
  try {
    const url = new URL(urlStr);
    const host = slugify(url.hostname, 120);
    const base = title ? slugify(title) : slugify(url.pathname.replace(/^\/+|\/+$/g, '')) || 'page';
    return `${(rootFolder || 'notes').replace(/\/+$/,'')}/${host}/${base}.md`;
  } catch {
    return `${(rootFolder || 'notes')}/page.md`;
  }
}

async function getSettings() {
  const keys = ['token','owner','repo','branch','rootFolder'];
  const cfg = await chrome.storage.sync.get(keys);
  if (!cfg.branch) cfg.branch = 'main';
  if (!cfg.rootFolder) cfg.rootFolder = 'notes';
  return cfg;
}

async function init() {
  const saveBtn = document.getElementById('saveBtn');
  const openLink = document.getElementById('openLink');
  const status = document.getElementById('status');
  const optionsLink = document.getElementById('optionsLink');

  optionsLink.addEventListener('click', () => chrome.runtime.openOptionsPage());

  const cfg = await getSettings();
  const missing = ['token','owner','repo'].filter(k => !cfg[k]);
  if (missing.length) {
    status.textContent = `Missing settings: ${missing.join(', ')} (open Options)`;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.url) {
    const path = computeFilePath(tab.url, tab.title, cfg.rootFolder);
    const link = `https://github.com/${cfg.owner || '__'}/${cfg.repo || '__'}/blob/${encodeURIComponent(cfg.branch)}/${path.split('/').map(encodeURIComponent).join('/')}`;
    openLink.href = link;
  } else {
    openLink.removeAttribute('href');
  }

  saveBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id) {
      chrome.tabs.sendMessage(tab.id, { type: 'TRIGGER_SAVE' });
      window.close();
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
