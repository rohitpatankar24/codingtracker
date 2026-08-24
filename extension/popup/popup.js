const els = {
  setupView: document.getElementById('setup-view'),
  mainView: document.getElementById('main-view'),
  loadingView: document.getElementById('loading-view'),
  apiBaseInput: document.getElementById('api-base'),
  tokenInput: document.getElementById('token-input'),
  setupError: document.getElementById('setup-error'),
  saveSetup: document.getElementById('save-setup'),

  modePinTab: document.getElementById('mode-pin-tab'),
  modeChallengeTab: document.getElementById('mode-challenge-tab'),
  challengeFields: document.getElementById('challenge-fields'),
  challengeGfgHint: document.getElementById('challenge-gfg-hint'),
  challengeNameInput: document.getElementById('challenge-name'),
  challengeDurationSelect: document.getElementById('challenge-duration'),

  detectedLabel: document.getElementById('detected-label'),
  titleInput: document.getElementById('problem-title'),
  platformInput: document.getElementById('problem-platform'),
  difficultyInput: document.getElementById('problem-difficulty'),
  urlInput: document.getElementById('problem-url'),
  groupSelect: document.getElementById('group-select'),
  mainError: document.getElementById('main-error'),
  mainSuccess: document.getElementById('main-success'),
  actionButton: document.getElementById('action-button'),
  resetLink: document.getElementById('reset-link'),
};

// 'pin' | 'challenge' — which action the shared problem fields + group
// picker currently feed into. Kept as simple module state since the popup
// only ever has one of these open at a time.
let mode = 'pin';

function showView(name) {
  els.setupView.classList.toggle('hidden', name !== 'setup');
  els.mainView.classList.toggle('hidden', name !== 'main');
  els.loadingView.classList.toggle('hidden', name !== 'loading');
}

function storageGet(keys) { return new Promise((resolve) => chrome.storage.local.get(keys, resolve)); }
function storageSet(items) { return new Promise((resolve) => chrome.storage.local.set(items, resolve)); }
function storageRemove(keys) { return new Promise((resolve) => chrome.storage.local.remove(keys, resolve)); }

async function apiFetch(apiBase, token, path, options = {}) {
  const res = await fetch(`${apiBase}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function getActiveTabProblem() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) return resolve(null);
      chrome.tabs.sendMessage(tab.id, { type: 'SQUAD_GET_PROBLEM' }, (response) => {
        if (chrome.runtime.lastError) { resolve(null); return; }
        resolve(response || null);
      });
    });
  });
}

function updateChallengeGfgHint() {
  const isGfg = els.platformInput.value === 'gfg';
  els.challengeGfgHint.classList.toggle('hidden', !(mode === 'challenge' && isGfg));
}

function setMode(newMode) {
  mode = newMode;
  els.modePinTab.classList.toggle('active', mode === 'pin');
  els.modeChallengeTab.classList.toggle('active', mode === 'challenge');
  els.challengeFields.classList.toggle('hidden', mode !== 'challenge');
  els.actionButton.textContent = mode === 'pin' ? 'Pin to chat' : 'Start challenge';
  els.mainError.classList.add('hidden');
  els.mainSuccess.classList.add('hidden');
  updateChallengeGfgHint();
}

async function loadMainView(apiBase, token) {
  showView('loading');
  const [problem, groupsData] = await Promise.all([
    getActiveTabProblem(),
    apiFetch(apiBase, token, '/api/groups').catch((err) => {
      els.mainError.textContent = err.message;
      els.mainError.classList.remove('hidden');
      return { groups: [] };
    }),
  ]);

  if (problem) {
    els.detectedLabel.textContent = 'Detected problem — double-check before pinning';
    els.titleInput.value = problem.title || '';
    els.platformInput.value = problem.platform || 'other';
    els.difficultyInput.value = problem.difficulty || '';
    els.urlInput.value = problem.url || '';
  } else {
    els.detectedLabel.textContent = "No problem detected — open a problem page, or fill this in manually";
    els.titleInput.value = '';
    els.platformInput.value = 'other';
    els.difficultyInput.value = '';
    els.urlInput.value = '';
  }
  els.challengeNameInput.value = '';

  const groups = groupsData.groups || [];
  els.groupSelect.innerHTML = '';
  if (groups.length === 0) {
    const opt = document.createElement('option');
    opt.textContent = 'No groups yet — create one on the site';
    opt.value = '';
    els.groupSelect.appendChild(opt);
    els.actionButton.disabled = true;
  } else {
    groups.forEach((g) => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = g.name;
      els.groupSelect.appendChild(opt);
    });
    els.actionButton.disabled = false;
  }

  setMode('pin');
  showView('main');
}

function readProblemFields() {
  return {
    platform: els.platformInput.value,
    title: els.titleInput.value.trim(),
    url: els.urlInput.value.trim(),
    difficulty: els.difficultyInput.value.trim() || null,
  };
}

async function handlePin() {
  const { apiBase, token } = await storageGet(['apiBase', 'token']);
  const problem = readProblemFields();
  const groupId = els.groupSelect.value;

  if (!problem.title || !problem.url) {
    els.mainError.textContent = 'Title and link are both required';
    els.mainError.classList.remove('hidden');
    return;
  }
  if (!groupId) {
    els.mainError.textContent = 'Pick a group to pin to';
    els.mainError.classList.remove('hidden');
    return;
  }

  await apiFetch(apiBase, token, `/api/groups/${groupId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ type: 'problem', problem }),
  });
  els.mainSuccess.textContent = 'Pinned! Check the group chat.';
  els.mainSuccess.classList.remove('hidden');
}

async function handleChallenge() {
  const { apiBase, token } = await storageGet(['apiBase', 'token']);
  const problem = readProblemFields();
  const groupId = els.groupSelect.value;
  const title = els.challengeNameInput.value.trim() || problem.title;
  const durationRaw = els.challengeDurationSelect.value;

  if (!problem.title || !problem.url) {
    els.mainError.textContent = 'Problem title and link are both required';
    els.mainError.classList.remove('hidden');
    return;
  }
  if (!groupId) {
    els.mainError.textContent = 'Pick a group to post the challenge to';
    els.mainError.classList.remove('hidden');
    return;
  }

  await apiFetch(apiBase, token, `/api/groups/${groupId}/challenges`, {
    method: 'POST',
    body: JSON.stringify({
      title,
      problem,
      durationMinutes: durationRaw === '' ? null : Number(durationRaw),
    }),
  });
  els.mainSuccess.textContent = 'Challenge posted! Check the group chat.';
  els.mainSuccess.classList.remove('hidden');
}

async function handleAction() {
  els.mainError.classList.add('hidden');
  els.mainSuccess.classList.add('hidden');

  els.actionButton.disabled = true;
  const originalLabel = els.actionButton.textContent;
  els.actionButton.textContent = mode === 'pin' ? 'Pinning…' : 'Posting…';

  try {
    if (mode === 'pin') {
      await handlePin();
    } else {
      await handleChallenge();
    }
  } catch (err) {
    els.mainError.textContent = err.message;
    els.mainError.classList.remove('hidden');
  } finally {
    els.actionButton.disabled = false;
    els.actionButton.textContent = originalLabel;
  }
}

async function handleSaveSetup() {
  const apiBase = els.apiBaseInput.value.trim().replace(/\/$/, '');
  const token = els.tokenInput.value.trim();
  els.setupError.classList.add('hidden');

  if (!apiBase || !token) { els.setupError.textContent = 'Both fields are required'; els.setupError.classList.remove('hidden'); return; }

  els.saveSetup.disabled = true;
  els.saveSetup.textContent = 'Connecting…';

  try {
    await apiFetch(apiBase, token, '/api/auth/me');
    await storageSet({ apiBase, token });
    await loadMainView(apiBase, token);
  } catch (err) {
    els.setupError.textContent = `Could not connect: ${err.message}`;
    els.setupError.classList.remove('hidden');
  } finally {
    els.saveSetup.disabled = false;
    els.saveSetup.textContent = 'Connect';
  }
}

async function handleReset() {
  await storageRemove(['apiBase', 'token']);
  els.apiBaseInput.value = '';
  els.tokenInput.value = '';
  showView('setup');
}

async function init() {
  showView('loading');
  const { apiBase, token } = await storageGet(['apiBase', 'token']);

  if (apiBase && token) {
    try {
      await loadMainView(apiBase, token);
      return;
    } catch (err) {
      // fall through to setup
    }
  }

  els.apiBaseInput.value = apiBase || 'http://localhost:5000';
  showView('setup');
}

els.saveSetup.addEventListener('click', handleSaveSetup);
els.actionButton.addEventListener('click', handleAction);
els.resetLink.addEventListener('click', handleReset);
els.modePinTab.addEventListener('click', () => setMode('pin'));
els.modeChallengeTab.addEventListener('click', () => setMode('challenge'));
els.platformInput.addEventListener('change', updateChallengeGfgHint);

init();
