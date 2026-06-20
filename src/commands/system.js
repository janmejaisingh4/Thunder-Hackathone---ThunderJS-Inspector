const os = require('os');
const formatter = require('../utils/formatter');

function collect() {
  const system = {
    Hostname: formatter.safeString(os.hostname()),
    Platform: formatter.safeString(os.platform()),
    Architecture: formatter.safeString(os.arch()),
    'OS Release': formatter.safeString(os.release()),
    'CPU Model': formatter.safeString(os.cpus()[0]?.model),
    'CPU Count': os.cpus().length,
    'Total RAM': formatter.formatBytes(os.totalmem()),
    'Free RAM': formatter.formatBytes(os.freemem()),
    Uptime: `${Math.floor(os.uptime() / 60)} minutes`,
    'Home Directory': formatter.safeString(os.homedir()),
    'Node Version': formatter.safeString(process.version),
  };

  const table = Object.keys(system).map((key) => ({ Property: key, Value: system[key] }));
  return { table, json: system };
}

module.exports = { collect };
