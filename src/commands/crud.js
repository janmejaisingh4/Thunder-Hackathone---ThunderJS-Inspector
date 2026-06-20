const fs = require('fs').promises;
const path = require('path');
const validator = require('../utils/validator');

const allowedExtensions = new Set(['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.cpp']);

function getResolvedPath(filepath) {
  const root = process.cwd();
  return validator.resolveSafePath(root, filepath);
}

function ensureSupported(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (!allowedExtensions.has(ext)) {
    throw new Error(`Unsupported file extension '${ext}'. Allowed extensions: ${[...allowedExtensions].join(', ')}`);
  }
}

async function create(filepath, content = '') {
  const filePath = getResolvedPath(filepath);
  ensureSupported(filePath);

  try {
    const exists = await fs.stat(filePath).then(() => true).catch(() => false);
    if (exists) {
      throw new Error(`File already exists at ${filepath}. Use update to modify it.`);
    }

    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, content, 'utf8');
    return `Created file ${filepath}`;
  } catch (error) {
    throw new Error(`Create failed: ${error.message}`);
  }
}

async function read(filepath) {
  const filePath = getResolvedPath(filepath);
  ensureSupported(filePath);

  try {
    const content = await fs.readFile(filePath, 'utf8');
    return content;
  } catch (error) {
    throw new Error(`Read failed: ${error.message}`);
  }
}

async function update(filepath, content) {
  const filePath = getResolvedPath(filepath);
  ensureSupported(filePath);

  try {
    const exists = await fs.stat(filePath).then(() => true).catch(() => false);
    if (!exists) {
      throw new Error(`File not found at ${filepath}. Use create to add a new file.`);
    }
    await fs.writeFile(filePath, content, 'utf8');
    return `Updated file ${filepath}`;
  } catch (error) {
    throw new Error(`Update failed: ${error.message}`);
  }
}

async function remove(filepath) {
  const filePath = getResolvedPath(filepath);
  ensureSupported(filePath);

  try {
    const exists = await fs.stat(filePath).then(() => true).catch(() => false);
    if (!exists) {
      throw new Error(`File not found at ${filepath}. Nothing to delete.`);
    }
    await fs.unlink(filePath);
    return `Deleted file ${filepath}`;
  } catch (error) {
    throw new Error(`Delete failed: ${error.message}`);
  }
}

module.exports = {
  create,
  read,
  update,
  remove,
};
