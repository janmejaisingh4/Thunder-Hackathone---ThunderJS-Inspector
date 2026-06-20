const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const validator = require('../utils/validator');

const allowedExtensions = new Set(['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.cpp']);

function getResolvedPath(filepath) {
  const root = process.cwd();
  return validator.resolveSafePath(root, filepath);
}

async function compute(filepath) {
  const filePath = getResolvedPath(filepath);
  const extension = path.extname(filePath).toLowerCase();
  if (!allowedExtensions.has(extension)) {
    throw new Error(`Unsupported file extension '${extension}'. Supported extensions: ${[...allowedExtensions].join(', ')}`);
  }

  try {
    const buffer = await fs.readFile(filePath);
    const hash = crypto.createHash('sha256').update(buffer).digest('hex');
    return { 'File Name': path.basename(filePath), 'SHA256 Hash': hash };
  } catch (error) {
    throw new Error(`Hash computation failed: ${error.message}`);
  }
}

module.exports = { compute };
