const http = require('http');
const fs = require('fs').promises;
const path = require('path');
const systemCommand = require('./commands/system');
const envCommand = require('./commands/env');
const crudCommand = require('./commands/crud');
const scanCommand = require('./commands/scan');
const hashCommand = require('./commands/hash');
const exportCommand = require('./commands/export');
const scoreCommand = require('./commands/score');
const validator = require('./utils/validator');
const logger = require('./utils/logger');

const PUBLIC_DIR = path.join(__dirname, 'public');
const workspaceRoot = process.cwd();
const PORT = process.env.PORT || 4100;

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
};

function respond(res, status, payload, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type });
  if (typeof payload === 'object') {
    return res.end(JSON.stringify(payload));
  }
  return res.end(payload);
}

function respondError(res, message, status = 400) {
  logger.error(`API error: ${message}`);
  return respond(res, status, { success: false, error: message });
}

async function serveStatic(filePath, res) {
  try {
    const content = await fs.readFile(filePath);
    const extension = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[extension] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch (error) {
    respondError(res, 'File not found', 404);
  }
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      if (!body) {
        return resolve({});
      }
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

async function handleApi(req, res, url) {
  const pathname = url.pathname;
  const query = Object.fromEntries(url.searchParams.entries());

  try {
    if (pathname === '/api/system' && req.method === 'GET') {
      return respondAndBroadcast(res, 200, { success: true, data: systemCommand.collect().json }, 'application/json; charset=utf-8', 'system');
    }

    if (pathname === '/api/env' && req.method === 'GET') {
      return respondAndBroadcast(res, 200, { success: true, data: envCommand.collect().json }, 'application/json; charset=utf-8', 'env');
    }

    if (pathname === '/api/scan' && req.method === 'GET') {
      const target = query.dir ? validator.resolveSafePath(workspaceRoot, query.dir) : workspaceRoot;
      const result = await scanCommand.scan(target);
      return respondAndBroadcast(res, 200, { success: true, data: result.stats }, 'application/json; charset=utf-8', 'scan');
    }

    if (pathname === '/api/deps' && req.method === 'GET') {
      const result = await exportCommand.analyzeDependencies();
      return respondAndBroadcast(res, 200, { success: true, data: result }, 'application/json; charset=utf-8', 'deps');
    }

    if (pathname === '/api/score' && req.method === 'GET') {
      const result = await scoreCommand.calculate(workspaceRoot);
      return respondAndBroadcast(res, 200, { success: true, data: result }, 'application/json; charset=utf-8', 'score');
    }

    if (pathname === '/api/hash' && req.method === 'GET') {
      const filepath = query.file;
      if (!filepath) {
        return respondError(res, 'Query parameter `file` is required');
      }
      const result = await hashCommand.compute(filepath);
      return respondAndBroadcast(res, 200, { success: true, data: result }, 'application/json; charset=utf-8', 'hash');
    }

    if (pathname === '/api/report' && req.method === 'GET') {
      const filepath = query.path || 'src/reports/system-report.json';
      const outputPath = validator.resolveSafePath(workspaceRoot, filepath);
      const reportPath = await exportCommand.generate(outputPath, workspaceRoot);
      return respondAndBroadcast(res, 200, { success: true, data: { path: reportPath } }, 'application/json; charset=utf-8', 'report');
    }

    if (pathname === '/api/crud' && req.method === 'POST') {
      const payload = await parseJsonBody(req);
      const { action, filepath, content } = payload;
      if (!action || !filepath) {
        return respondError(res, 'Missing action or filepath in request body');
      }
      let data;
      switch (action) {
        case 'create':
          data = await crudCommand.create(filepath, content || '');
          break;
        case 'read':
          data = await crudCommand.read(filepath);
          break;
        case 'update':
          data = await crudCommand.update(filepath, content || '');
          break;
        case 'delete':
          data = await crudCommand.remove(filepath);
          break;
        default:
          return respondError(res, `Unsupported action: ${action}`);
      }
      return respondAndBroadcast(res, 200, { success: true, data }, 'application/json; charset=utf-8', `crud:${action}`);
    }

    return respondError(res, 'Unknown API endpoint', 404);
  } catch (error) {
    return respondError(res, error.message || 'Server error', 500);
  }
}

async function requestHandler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (pathname === '/' || pathname === '/index.html') {
    return serveStatic(path.join(PUBLIC_DIR, 'index.html'), res);
  }

  if (pathname.startsWith('/assets/')) {
    const assetPath = path.join(PUBLIC_DIR, pathname.replace('/assets/', ''));
    return serveStatic(assetPath, res);
  }

  if (pathname.startsWith('/api/')) {
    return handleApi(req, res, url);
  }

  respondError(res, 'Not found', 404);
}

const server = http.createServer(requestHandler);

// --- WebSocket realtime support ---
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');

const wss = new WebSocket.Server({ noServer: true });
const clients = new Map(); // id -> { ws, info }

function broadcast(message) {
  const raw = JSON.stringify(message);
  for (const [, client] of clients) {
    try { client.ws.send(raw); } catch (e) { /* ignore */ }
  }
}

server.on('upgrade', (request, socket, head) => {
  // accept all upgrades to WebSocket
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request);
  });
});

wss.on('connection', (ws) => {
  const id = uuidv4();
  clients.set(id, { ws, info: { id, label: 'Unknown' } });

  // send initial clients list
  const list = Array.from(clients.values()).map((c) => c.info);
  ws.send(JSON.stringify({ type: 'clients', clients: list }));

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg && msg.type === 'hello') {
        const entry = clients.get(id);
        if (entry) {
          entry.info = { id, ...(msg.info || {}) };
        }
        // broadcast updated list
        broadcast({ type: 'clients', clients: Array.from(clients.values()).map((c) => c.info) });
      }
    } catch (e) {
      // ignore malformed
    }
  });

  ws.on('close', () => {
    clients.delete(id);
    broadcast({ type: 'clients', clients: Array.from(clients.values()).map((c) => c.info) });
  });
});

server.listen(PORT, () => {
  logger.success(`ThunderJS Inspector frontend listening on http://localhost:${PORT}`);
});

// Helper: when API sends data, broadcast to websocket clients
const originalRespond = respond;
function respondAndBroadcast(res, status, payload, type = 'application/json; charset=utf-8', actionName) {
  originalRespond(res, status, payload, type);
  try {
    if (payload && payload.success) {
      broadcast({ type: 'update', action: actionName || 'api', data: payload.data });
    }
  } catch (e) {
    // ignore
  }
}

// monkey-patch respond usage in this file by replacing references
// update: replace handleApi calls to use respondAndBroadcast where appropriate

module.exports = server;
