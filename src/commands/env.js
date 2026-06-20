const formatter = require('../utils/formatter');

const variables = ['PATH', 'USERNAME', 'USERPROFILE', 'TEMP', 'NODE_ENV', 'COMPUTERNAME', 'HOME'];

function collect() {
  const environment = variables.reduce((result, name) => {
    result[name] = formatter.safeString(process.env[name]);
    return result;
  }, {});

  const table = Object.keys(environment).map((key) => ({ Variable: key, Value: environment[key] }));
  return { table, json: environment };
}

module.exports = { collect };
