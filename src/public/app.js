const output = document.getElementById('output');
const resultTitle = document.getElementById('result-title');
const statusPill = document.getElementById('status-pill');
const buttons = document.querySelectorAll('[data-action]');
const pathInput = document.getElementById('crud-path');
const contentInput = document.getElementById('crud-content');
const crudForm = document.getElementById('crud-form');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = themeToggle?.querySelector('.theme-icon');
const themeLabel = themeToggle?.querySelector('.theme-label');
const devicesListEl = document.getElementById('devices-list');

const clientId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `client_${Math.random().toString(36).slice(2,9)}`;
let ws;

function connectRealtime() {
  try {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${protocol}://${location.host}`);

    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ type: 'hello', info: { id: clientId, label: `${navigator.platform} — ${navigator.vendor || ''}`.trim() } }));
    });

    ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'clients' && Array.isArray(msg.clients)) {
          renderDevices(msg.clients);
        }
        if (msg.type === 'update') {
          // show incoming update from other clients
          const title = `Realtime: ${msg.action}`;
          renderResult(title, { data: msg.data });
        }
      } catch (e) { /* ignore */ }
    });

    ws.addEventListener('close', () => { setTimeout(connectRealtime, 1500); });
    ws.addEventListener('error', () => ws.close());
  } catch (e) { /* ignore */ }
}

function renderDevices(list) {
  if (!devicesListEl) return;
  devicesListEl.innerHTML = '';
  if (!list.length) {
    devicesListEl.innerHTML = '<li class="muted">No devices connected</li>';
    return;
  }
  for (const d of list) {
    const li = document.createElement('li');
    li.className = d.id === clientId ? 'online' : 'online';
    li.innerHTML = `<div class="label">${(d.label || d.id)}</div><div class="meta">${d.id === clientId ? 'This device' : 'Remote'}</div>`;
    devicesListEl.appendChild(li);
  }
}

connectRealtime();

function applyTheme(theme) {
  if (!themeToggle) return;
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    themeToggle.classList.add('active');
    if (themeIcon) themeIcon.textContent = '☀️';
    if (themeLabel) themeLabel.textContent = 'Light';
    themeToggle.setAttribute('aria-pressed', 'true');
  } else {
    document.documentElement.removeAttribute('data-theme');
    themeToggle.classList.remove('active');
    if (themeIcon) themeIcon.textContent = '🌙';
    if (themeLabel) themeLabel.textContent = 'Dark';
    themeToggle.setAttribute('aria-pressed', 'false');
  }
}

(function initTheme() {
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') applyTheme('dark');
    else if (saved === 'light') applyTheme('light');
    else {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyTheme(prefersDark ? 'dark' : 'light');
    }
  } catch (e) {
    /* ignore */
  }
})();

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
  });
}

// Initialize button label if present
if (themeToggle && !themeLabel && themeIcon) {
  themeIcon.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? '☀️' : '🌙';
}

function setStatus(text, tone = 'neutral') {
  resultTitle.textContent = text;
  statusPill.textContent = tone === 'error' ? 'Error' : tone === 'success' ? 'Ready' : 'Active';
  statusPill.style.background = tone === 'error' ? 'rgba(248, 113, 113, 0.16)' : tone === 'success' ? 'rgba(34, 197, 94, 0.16)' : 'rgba(99, 102, 241, 0.16)';
  statusPill.style.color = tone === 'error' ? '#f8fafc' : tone === 'success' ? '#ecfccb' : '#eef2ff';
}

function buildTable(data) {
  if (!Array.isArray(data)) {
    return `<pre class="result-block">${JSON.stringify(data, null, 2)}</pre>`;
  }

  if (!data.length) {
    return '<p class="result-block">No rows returned.</p>';
  }

  const keys = Object.keys(data[0]);
  const header = keys.map((key) => `<th>${key}</th>`).join('');
  const rows = data.map((row) => `<tr>${keys.map((key) => `<td>${row[key] ?? ''}</td>`).join('')}</tr>`).join('');

  return `<table><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table>`;
}

function renderResult(title, payload) {
  setStatus(title, 'success');
  if (!payload) {
    output.innerHTML = '<p class="result-block">No response returned.</p>';
    return;
  }

  if (payload.error) {
    output.innerHTML = `<pre class="result-block">${payload.error}</pre>`;
    setStatus('Request failed', 'error');
    return;
  }

  const data = payload.data || payload;
  if (typeof data === 'string') {
    output.innerHTML = `<pre class="result-block">${data}</pre>`;
    return;
  }

  if (Array.isArray(data) || typeof data === 'object') {
    if (Array.isArray(data)) {
      output.innerHTML = buildTable(data);
      return;
    }
    if (Object.keys(data).some((key) => typeof data[key] !== 'object')) {
      output.innerHTML = buildTable(Object.entries(data).map(([key, value]) => ({ Property: key, Value: JSON.stringify(value) })));
      return;
    }
    output.innerHTML = `<pre class="result-block">${JSON.stringify(data, null, 2)}</pre>`;
    return;
  }

  output.innerHTML = `<pre class="result-block">${String(data)}</pre>`;
}

async function request(url, config = {}) {
  try {
    config.headers = Object.assign({ 'X-Client-Id': clientId }, config.headers || {});
    const response = await fetch(url, config);
    const payload = await response.json();
    if (!payload.success) {
      renderResult('Server returned an error', payload);
      return null;
    }
    return payload;
  } catch (error) {
    renderResult('Network failure', { error: error.message });
    return null;
  }
}

buttons.forEach((button) => {
  button.addEventListener('click', async () => {
    const action = button.dataset.action;
    setStatus('Loading...', 'neutral');

    if (action === 'system' || action === 'env' || action === 'scan' || action === 'deps' || action === 'score' || action === 'report') {
      const response = await request(`/api/${action}`);
      if (!response) return;
      renderResult(`Loaded ${action}`, response);
      return;
    }

    if (['create', 'read', 'update', 'delete'].includes(action)) {
      const filepath = pathInput.value.trim();
      if (!filepath) {
        renderResult('Path is required', { error: 'Please enter a filepath to continue.' });
        return;
      }
      const body = { action, filepath, content: contentInput.value };
      const response = await request('/api/crud', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!response) return;
      renderResult(`File ${action}`, response);
      return;
    }
  });
});

crudForm.addEventListener('submit', (event) => {
  event.preventDefault();
});

renderResult('Ready to inspect your workspace', { data: { hint: 'Use the buttons above to load project information or manage files.' } });
