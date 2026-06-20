const path = require('path');

function resolveSafePath(base, target) {
  if (!target || typeof target !== 'string') {
    throw new Error('Invalid path provided.');
  }

  const normalized = path.resolve(base, target);
  if (!normalized.startsWith(path.resolve(base))) {
    throw new Error('Attempted path traversal detected. Use a safe relative path.');
  }

  return normalized;
}

module.exports = { resolveSafePath };
