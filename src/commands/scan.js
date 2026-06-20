const fs = require('fs').promises;
const path = require('path');
const validator = require('../utils/validator');

const categories = {
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.py': 'python',
  '.java': 'java',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.cxx': 'cpp',
};

async function scan(directory) {
  const root = validator.resolveSafePath(process.cwd(), directory);
  const counts = { javascript: 0, typescript: 0, python: 0, java: 0, cpp: 0, totalFiles: 0 };

  async function traverse(currentPath) {
    let entries;
    try {
      entries = await fs.readdir(currentPath, { withFileTypes: true });
    } catch (error) {
      return;
    }

    await Promise.all(entries.map(async (entry) => {
      const entryPath = path.join(currentPath, entry.name);
      if (entry.name === 'node_modules' || entry.name === '.git') {
        return;
      }
      if (entry.isDirectory()) {
        await traverse(entryPath);
        return;
      }
      const extension = path.extname(entry.name).toLowerCase();
      const category = categories[extension];
      if (category) {
        counts[category] += 1;
      }
      counts.totalFiles += 1;
    }));
  }

  await traverse(root);
  const table = Object.keys(counts).filter((key) => key !== 'totalFiles').map((key) => ({ Language: key, Files: counts[key] }));
  table.push({ Language: 'totalFiles', Files: counts.totalFiles });

  return { stats: counts, table };
}

module.exports = { scan };
