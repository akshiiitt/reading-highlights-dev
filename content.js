// Quick Highlights - Content Script
// Captures selection and communicates with background to save highlights.

(function() {
  function getCanonicalUrl() {
    const link = document.querySelector('link[rel="canonical"]');
    if (link && link.href) return link.href;
    return location.href;
  }

  function getSelectionText() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return '';
    const text = sel.toString();
    return text ? text.trim() : '';
  }

  function createToastRoot() {
    let root = document.getElementById('qh-toast-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'qh-toast-root';
      document.documentElement.appendChild(root);
    }
    return root;
  }

  function showToast(message, type = 'info', link) {
    // type: 'success' | 'error' | 'info'
    const root = createToastRoot();
    const toast = document.createElement('div');
    toast.className = `qh-toast qh-${type}`;
    toast.textContent = message;
    if (link) {
      const a = document.createElement('a');
      a.href = link;
      a.target = '_blank';
      a.rel = 'noreferrer noopener';
      a.textContent = ' Open file';
      a.className = 'qh-link';
      toast.appendChild(a);
    }
    root.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  async function handleTriggerSave() {
    const text = getSelectionText();
    if (!text) {
      showToast('No text selected', 'error');
      return;
    }
    // Keep very long selections reasonable
    const trimmed = text.length > 5000 ? text.slice(0, 5000) + '…' : text;
    const payload = {
      text: trimmed,
      url: getCanonicalUrl(),
      pageTitle: document.title || 'Untitled',
    };

    chrome.runtime.sendMessage({ type: 'SAVE_HIGHLIGHT', payload }, (resp) => {
      if (chrome.runtime.lastError) {
        showToast('Could not contact extension', 'error');
        return;
      }
      if (!resp) return;
      if (resp.ok) {
        showToast('Saved to GitHub', 'success', resp.fileUrl);
      } else {
        showToast(resp.message || 'Save failed', 'error');
      }
    });
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'TRIGGER_SAVE') {
      handleTriggerSave();
    } else if (msg && msg.type === 'SAVE_RESULT') {
      const { ok, message, fileUrl } = msg.payload || {};
      if (ok) showToast(message || 'Saved', 'success', fileUrl);
      else showToast(message || 'Save failed', 'error');
    }
  });
})();
