#!/usr/bin/env node
const path = require('path');
const { Command } = require('commander');
const ora = require('ora');
const logger = require('./utils/logger');
const systemCommand = require('./commands/system');
const envCommand = require('./commands/env');
const crudCommand = require('./commands/crud');
const scanCommand = require('./commands/scan');
const hashCommand = require('./commands/hash');
const scoreCommand = require('./commands/score');
const exportCommand = require('./commands/export');
const pkg = require('../package.json');

const program = new Command();
const workspaceRoot = process.cwd();

function handleAsync(fn) {
  return async (...args) => {
    try {
      await fn(...args);
    } catch (error) {
      logger.error(error.message || 'Unexpected error');
    }
  };
}

program
  .name('thunder-inspector')
  .description('ThunderJS Inspector — cross-platform Node.js workspace intelligence CLI')
  .version(pkg.version);

program
  .command('system')
  .description('Collect system information and display a table and JSON object')
  .action(handleAsync(async () => {
    const result = systemCommand.collect();
    logger.header('System Information');
    logger.printTable(result.table);
    logger.printJson(result.json);
  }));

program
  .command('env')
  .description('Inspect selected environment variables')
  .action(handleAsync(async () => {
    const result = envCommand.collect();
    logger.header('Environment Variables');
    logger.printTable(result.table);
  }));

program
  .command('create <filepath>')
  .description('Create a new source file with optional default content')
  .option('-c, --content <text>', 'Initial file content')
  .action(handleAsync(async (filepath, options) => {
    const result = await crudCommand.create(filepath, options.content || '');
    logger.success(result);
  }));

program
  .command('read <filepath>')
  .description('Read and display a source file')
  .action(handleAsync(async (filepath) => {
    const content = await crudCommand.read(filepath);
    logger.header(`File content: ${filepath}`);
    logger.printContent(content);
  }));

program
  .command('update <filepath> <content>')
  .description('Update a code file with new content')
  .action(handleAsync(async (filepath, content) => {
    const result = await crudCommand.update(filepath, content);
    logger.success(result);
  }));

program
  .command('delete <filepath>')
  .description('Delete a code file safely')
  .action(handleAsync(async (filepath) => {
    const result = await crudCommand.remove(filepath);
    logger.success(result);
  }));

program
  .command('scan [directory]')
  .description('Scan the project directory for source file statistics')
  .action(handleAsync(async (directory = '.') => {
    const target = path.resolve(workspaceRoot, directory);
    const result = await scanCommand.scan(target);
    logger.header('Workspace Scan');
    logger.printTable(result.table);
  }));

program
  .command('hash <filepath>')
  .description('Calculate SHA256 hash for a source file')
  .action(handleAsync(async (filepath) => {
    const result = await hashCommand.compute(filepath);
    logger.header('File Integrity');
    logger.printTable([result]);
  }));

program
  .command('deps')
  .description('Analyze dependencies from package.json')
  .action(handleAsync(async () => {
    const result = await exportCommand.analyzeDependencies();
    logger.header('Dependency Analyzer');
    logger.printTable(result.table);
  }));

program
  .command('score')
  .description('Calculate workspace health score')
  .action(handleAsync(async () => {
    const result = await scoreCommand.calculate(workspaceRoot);
    logger.header('Workspace Health Score');
    logger.printTable([result.table]);
    logger.success(`Health Score: ${result.score}/100 — ${result.status}`);
  }));

program
  .command('report [filepath]')
  .description('Generate a JSON workspace report')
  .action(handleAsync(async (filepath = 'src/reports/system-report.json') => {
    const outputPath = path.resolve(workspaceRoot, filepath);
    const reportPath = await exportCommand.generate(outputPath, workspaceRoot);
    logger.success(`Report saved to ${reportPath}`);
  }));

program
  .on('command:*', () => {
    logger.error('Invalid command. Run `thunder-inspector --help` for usage information.');
    process.exitCode = 1;
  });

if (!process.argv.slice(2).length) {
  program.outputHelp();
}

program.parse(process.argv);
