const fs = require('fs').promises;
const path = require('path');
const systemCommand = require('./system');
const envCommand = require('./env');
const scanCommand = require('./scan');
const formatter = require('../utils/formatter');

async function calculate(workspaceRoot) {
  const system = systemCommand.collect().json;
  const environment = envCommand.collect().json;
  const scanResult = await scanCommand.scan(workspaceRoot);
  const packagePath = path.resolve(workspaceRoot, 'package.json');

  let dependencies = {};
  try {
    const raw = await fs.readFile(packagePath, 'utf8');
    dependencies = JSON.parse(raw);
  } catch (error) {
    dependencies = null;
  }

  const systemScore = 30;
  const envScore = 20;
  const projectScore = 30;
  const dependencyScore = 20;

  const systemStatus = system['OS Release'] !== 'Not Found' && system['Hostname'] !== 'Not Found' ? systemScore : 10;
  const envStatus = Object.values(environment).every((value) => value !== 'Not Found') ? envScore : Math.max(5, envScore - 5);
  const projectStatus = scanResult.stats.totalFiles > 0 ? projectScore : 10;
  const dependencyStatus = dependencies ? dependencyScore : 5;

  const score = Math.min(100, systemStatus + envStatus + projectStatus + dependencyStatus);
  const status = formatter.getHealthStatus(score);

  return {
    score,
    status,
    table: {
      Item: 'Workspace Health',
      Value: `${score}/100`,
      Status: status,
      'Project Files': scanResult.stats.totalFiles,
      Dependencies: dependencies ? Object.keys(dependencies.dependencies || {}).length : 0,
      DevDependencies: dependencies ? Object.keys(dependencies.devDependencies || {}).length : 0,
    },
  };
}

module.exports = { calculate };
