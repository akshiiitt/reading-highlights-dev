async function loadSettings() {
  const keys = ['token','owner','repo','branch','rootFolder','commitName','commitEmail','commitMessagePrefix'];
  const cfg = await chrome.storage.sync.get(keys);
  return cfg;
}

async function saveSettings(cfg) {
  await chrome.storage.sync.set(cfg);
}

function getEl(id) { return document.getElementById(id); }

async function init() {
  const els = {
    token: getEl('token'),
    owner: getEl('owner'),
    repo: getEl('repo'),
    branch: getEl('branch'),
    rootFolder: getEl('rootFolder'),
    commitName: getEl('commitName'),
    commitEmail: getEl('commitEmail'),
    commitMessagePrefix: getEl('commitMessagePrefix'),
    saveBtn: getEl('saveBtn'),
    testBtn: getEl('testBtn'),
    status: getEl('status'),
  };

  const cfg = await loadSettings();
  for (const k of Object.keys(els)) {
    if (cfg[k] && els[k] && els[k].tagName === 'INPUT') {
      els[k].value = cfg[k];
    }
  }

  els.saveBtn.addEventListener('click', async () => {
    const newCfg = {
      token: els.token.value.trim(),
      owner: els.owner.value.trim(),
      repo: els.repo.value.trim(),
      branch: els.branch.value.trim() || 'main',
      rootFolder: els.rootFolder.value.trim() || 'notes',
      commitName: els.commitName.value.trim(),
      commitEmail: els.commitEmail.value.trim(),
      commitMessagePrefix: els.commitMessagePrefix.value.trim() || 'chore(highlight):',
    };
    await saveSettings(newCfg);
    els.status.textContent = 'Saved';
    els.status.className = 'success';
    setTimeout(() => { els.status.textContent=''; els.status.className='muted'; }, 1500);
  });

  els.testBtn.addEventListener('click', async () => {
    els.status.textContent = 'Testing…';
    els.status.className = 'muted';
    const token = els.token.value.trim();
    const owner = els.owner.value.trim();
    const repo = els.repo.value.trim();
    if (!token || !owner || !repo) {
      els.status.textContent = 'Missing token/owner/repo';
      els.status.className = 'error';
      return;
    }
    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
      });
      if (res.ok) {
        els.status.textContent = 'Connection OK';
        els.status.className = 'success';
      } else {
        const t = await res.text();
        els.status.textContent = `Failed: ${res.status} ${t}`;
        els.status.className = 'error';
      }
    } catch (e) {
      els.status.textContent = `Error: ${e.message}`;
      els.status.className = 'error';
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
