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
    const spinner = ora('Inspecting system').start();
    const result = systemCommand.collect();
    spinner.succeed('System inspection complete');
    logger.header('System Information');
    logger.printTable(result.table);
    logger.printJson(result.json);
  }));

program
  .command('env')
  .description('Inspect selected environment variables')
  .action(handleAsync(async () => {
    const spinner = ora('Inspecting environment variables').start();
    const result = envCommand.collect();
    spinner.succeed('Environment inspection complete');
    logger.header('Environment Variables');
    logger.printTable(result.table);
  }));

program
  .command('create <filepath>')
  .description('Create a new source file with optional default content')
  .option('-c, --content <text>', 'Initial file content')
  .action(handleAsync(async (filepath, options) => {
    const spinner = ora(`Creating ${filepath}`).start();
    const result = await crudCommand.create(filepath, options.content || '');
    spinner.succeed(result);
  }));

program
  .command('read <filepath>')
  .description('Read and display a source file')
  .action(handleAsync(async (filepath) => {
    const spinner = ora(`Reading ${filepath}`).start();
    const content = await crudCommand.read(filepath);
    spinner.succeed(`File loaded: ${filepath}`);
    logger.printContent(content);
  }));

program
  .command('update <filepath> <content>')
  .description('Update a code file with new content')
  .action(handleAsync(async (filepath, content) => {
    const spinner = ora(`Updating ${filepath}`).start();
    const result = await crudCommand.update(filepath, content);
    spinner.succeed(result);
  }));

program
  .command('delete <filepath>')
  .description('Delete a code file safely')
  .action(handleAsync(async (filepath) => {
    const spinner = ora(`Deleting ${filepath}`).start();
    const result = await crudCommand.remove(filepath);
    spinner.succeed(result);
  }));

program
  .command('scan [directory]')
  .description('Scan the project directory for source file statistics')
  .action(handleAsync(async (directory = '.') => {
    const target = path.resolve(workspaceRoot, directory);
    const spinner = ora(`Scanning ${directory}`).start();
    const result = await scanCommand.scan(target);
    spinner.succeed('Project scan complete');
    logger.header('Workspace Scan');
    logger.printTable(result.table);
  }));

program
  .command('hash <filepath>')
  .description('Calculate SHA256 hash for a source file')
  .action(handleAsync(async (filepath) => {
    const spinner = ora(`Hashing ${filepath}`).start();
    const result = await hashCommand.compute(filepath);
    spinner.succeed('File hash generated');
    logger.header('File Integrity');
    logger.printTable([result]);
  }));

program
  .command('deps')
  .description('Analyze dependencies from package.json')
  .action(handleAsync(async () => {
    const spinner = ora('Reading package.json').start();
    const result = await require('./commands/export').analyzeDependencies();
    spinner.succeed('Dependency analysis complete');
    logger.header('Dependency Analyzer');
    logger.printTable(result.table);
  }));

program
  .command('score')
  .description('Calculate workspace health score')
  .action(handleAsync(async () => {
    const spinner = ora('Calculating workspace health score').start();
    const result = await scoreCommand.calculate(workspaceRoot);
    spinner.succeed('Health score calculated');
    logger.header('Workspace Health Score');
    logger.printTable([result.table]);
    logger.success(`Health Score: ${result.score}/100 — ${result.status}`);
  }));

program
  .command('report [filepath]')
  .description('Generate a JSON workspace report')
  .action(handleAsync(async (filepath = 'src/reports/system-report.json') => {
    const outputPath = path.resolve(workspaceRoot, filepath);
    const spinner = ora('Generating JSON report').start();
    const reportPath = await exportCommand.generate(outputPath, workspaceRoot);
    spinner.succeed('Report generated successfully');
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
