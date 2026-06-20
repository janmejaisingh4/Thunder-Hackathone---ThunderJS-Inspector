const fs = require('fs').promises;
const path = require('path');
const systemCommand = require('./system');
const envCommand = require('./env');
const scanCommand = require('./scan');
const scoreCommand = require('./score');
const formatter = require('../utils/formatter');

async function analyzeDependencies() {
  const packagePath = path.resolve(process.cwd(), 'package.json');
  let dependencies = {};
  let devDependencies = {};

  try {
    const raw = await fs.readFile(packagePath, 'utf8');
    const parsed = JSON.parse(raw);
    dependencies = parsed.dependencies || {};
    devDependencies = parsed.devDependencies || {};
  } catch (error) {
    if (error.code === 'ENOENT') {
      return {
        table: [
          { Category: 'Dependencies', Count: 0 },
          { Category: 'DevDependencies', Count: 0 },
          { Category: 'Package.json', Count: 0 },
        ],
      };
    }
    throw new Error(`Dependency analysis failed: ${error.message}`);
  }

  const table = [
    { Category: 'Dependencies', Count: Object.keys(dependencies).length },
    { Category: 'DevDependencies', Count: Object.keys(devDependencies).length },
    { Category: 'Package.json', Count: 1 },
  ];

  return { table, dependencies, devDependencies };
}

async function generate(reportPath, workspaceRoot) {
  const reportDirectory = path.dirname(reportPath);
  await fs.mkdir(reportDirectory, { recursive: true });

  const system = systemCommand.collect().json;
  const environment = envCommand.collect().json;
  const scan = await scanCommand.scan(workspaceRoot);
  const score = await scoreCommand.calculate(workspaceRoot);
  const dependencies = await analyzeDependencies();

  const report = {
    timestamp: new Date().toISOString(),
    system,
    environment,
    workspace: scan.stats,
    dependencies: {
      count: dependencies.table.find((row) => row.Category === 'Dependencies')?.Count || 0,
      devCount: dependencies.table.find((row) => row.Category === 'DevDependencies')?.Count || 0,
    },
    healthScore: {
      score: score.score,
      status: score.status,
    },
  };

  await fs.writeFile(reportPath, JSON.stringify(report, null, 2), 'utf8');
  return reportPath;
}

module.exports = { analyzeDependencies, generate };
