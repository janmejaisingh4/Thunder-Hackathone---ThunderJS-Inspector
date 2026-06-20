const path = require('path');

function safeString(value) {
  if (value === undefined || value === null || value === '') {
    return 'Not Found';
  }
  return String(value);
}

function formatBytes(bytes) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let index = 0;
  let count = Number(bytes) || 0;
  while (count >= 1024 && index < units.length - 1) {
    count /= 1024;
    index += 1;
  }
  return `${count.toFixed(2)} ${units[index]}`;
}

function normalizePath(input) {
  if (!input) {
    return '';
  }
  return path.normalize(input);
}

function getHealthStatus(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Average';
  return 'Needs Improvement';
}

function combinePath(root, target) {
  if (!target) return root;
  return path.resolve(root, target);
}

module.exports = {
  safeString,
  formatBytes,
  normalizePath,
  getHealthStatus,
  combinePath,
};
