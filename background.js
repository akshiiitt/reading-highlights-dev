// Quick Highlights - Background Service Worker (MV3)
// Handles context menu, keyboard command, and saving highlights to GitHub

const CTX_MENU_ID = 'qh_save_selection';

chrome.runtime.onInstalled.addListener(() => {
  try {
    chrome.contextMenus.create({
      id: CTX_MENU_ID,
      title: 'Save highlight to GitHub',
      contexts: ['selection'],
    });
  } catch (e) {
    // ignore if exists
  }
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === CTX_MENU_ID && tab && tab.id) {
    triggerSaveInTab(tab.id);
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'save-selection') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id) triggerSaveInTab(tab.id);
  }
});

function triggerSaveInTab(tabId) {
  chrome.tabs.sendMessage(tabId, { type: 'TRIGGER_SAVE' }).catch(() => {
    // Content script may not be injected for some special pages.
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'SAVE_HIGHLIGHT') {
    (async () => {
      const tabId = sender?.tab?.id;
      const result = await saveToGitHub(message.payload).catch((e) => ({ ok: false, message: e.message }));
      if (tabId) {
        chrome.tabs.sendMessage(tabId, { type: 'SAVE_RESULT', payload: result }).catch(() => {});
      }
      sendResponse(result);
    })();
    return true; // async
  }
});

async function getSettings() {
  const keys = ['token', 'owner', 'repo', 'branch', 'rootFolder', 'commitName', 'commitEmail', 'commitMessagePrefix'];
  const cfg = await chrome.storage.sync.get(keys);
  if (!cfg.branch) cfg.branch = 'main';
  if (!cfg.rootFolder) cfg.rootFolder = 'notes';
  if (!cfg.commitMessagePrefix) cfg.commitMessagePrefix = 'chore(highlight):';
  return cfg;
}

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
  const url = new URL(urlStr);
  const host = slugify(url.hostname, 120);
  const base = title ? slugify(title) : slugify(url.pathname.replace(/\/+/, '/')) || 'page';
  const path = `${(rootFolder || 'notes').replace(/\/+$/,'')}/${host}/${base}.md`;
  return path;
}

function formatLocalTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function buildNewEntry(text) {
  const clean = text.trim().replace(/\s+/g, ' ');
  return `- [${formatLocalTimestamp()}] "${clean}"`;
}

function ensureHeader(existing, title, url) {
  if (!existing || existing.trim() === '') {
    return `# ${title || 'Untitled'}\nSource: ${url}\n\n`;
  }
  return existing;
}

// Encode each path segment for GitHub API (do not encode slashes)
function encodeApiPath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

// Base64 helpers with UTF-8 support
function base64EncodeUtf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64DecodeUtf8(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function githubGetContent({ token, owner, repo, path, branch }) {
  const apiPath = encodeApiPath(path);
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${apiPath}?ref=${encodeURIComponent(branch)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (res.status === 404) return { exists: false };
  if (!res.ok) throw new Error(`GitHub GET failed: ${res.status}`);
  const data = await res.json();
  const content = base64DecodeUtf8((data.content || '').replace(/\n/g, ''));
  return { exists: true, sha: data.sha, content };
}

async function githubPutContent({ token, owner, repo, path, branch, message, content, sha, commitName, commitEmail }) {
  const body = {
    message,
    content: base64EncodeUtf8(content),
    branch,
  };
  if (sha) body.sha = sha;
  if (commitName || commitEmail) {
    body.committer = {
      name: commitName || 'Quick Highlights',
      email: commitEmail || 'noreply@example.com',
    };
  }
  const apiPath = encodeApiPath(path);
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${apiPath}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub PUT failed: ${res.status} ${text}`);
  }
  return res.json();
}

async function saveToGitHub({ text, url, pageTitle }) {
  // Validate settings
  const cfg = await getSettings();
  const missing = ['token', 'owner', 'repo'].filter((k) => !cfg[k]);
  if (missing.length) {
    return { ok: false, message: `Missing settings: ${missing.join(', ')}. Open extension Options.` };
  }

  const path = computeFilePath(url, pageTitle, cfg.rootFolder);
  const newEntry = buildNewEntry(text);

  // Fetch existing content
  let existing = { exists: false, content: '', sha: undefined };
  try {
    existing = await githubGetContent({ token: cfg.token, owner: cfg.owner, repo: cfg.repo, path, branch: cfg.branch });
  } catch (e) {
    // Treat errors other than 404 as fatal
    if (!/GET failed/.test(e.message)) throw e;
  }

  let content = ensureHeader(existing.content || '', pageTitle, url);
  // Deduplicate: if the same line already exists, skip
  if (!content.includes(newEntry)) {
    if (!content.endsWith('\n')) content += '\n';
    content += newEntry + '\n';
  }

  const commitMsg = `${cfg.commitMessagePrefix} ${pageTitle || 'note'} (${new URL(url).hostname})`;
  await githubPutContent({
    token: cfg.token,
    owner: cfg.owner,
    repo: cfg.repo,
    path,
    branch: cfg.branch,
    message: commitMsg,
    content,
    sha: existing.sha,
    commitName: cfg.commitName,
    commitEmail: cfg.commitEmail,
  });

  const fileUrl = `https://github.com/${cfg.owner}/${cfg.repo}/blob/${encodeURIComponent(cfg.branch)}/${path.split('/').map(encodeURIComponent).join('/')}`;
  return { ok: true, message: 'Saved to GitHub', fileUrl };
}
