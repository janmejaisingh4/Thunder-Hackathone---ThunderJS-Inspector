const chalk = require('chalk');

function header(text) {
  console.log(chalk.bold.blue(`\n=== ${text} ===\n`));
}

function info(message) {
  console.log(chalk.cyan('ℹ️  ' + message));
}

function success(message) {
  console.log(chalk.green('✔️  ' + message));
}

function warn(message) {
  console.log(chalk.yellow('⚠️  ' + message));
}

function error(message) {
  console.error(chalk.red('✖️  ' + message));
}

function printTable(data) {
  if (!data) {
    warn('No data available to display in table.');
    return;
  }
  try {
    console.table(data);
  } catch (ignored) {
    console.log(JSON.stringify(data, null, 2));
  }
}

function printJson(payload) {
  console.log(chalk.gray(JSON.stringify(payload, null, 2)));
}

function printContent(content) {
  console.log(chalk.white(`\n${content}\n`));
}

module.exports = {
  header,
  info,
  success,
  warn,
  error,
  printTable,
  printJson,
  printContent,
};
