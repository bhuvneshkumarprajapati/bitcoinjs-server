// Run with node test/cli/ports.js without loading native Bitcoin dependencies.
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

function Settings() {
  this.network = { port: 8333 };
  this.jsonrpc = { port: 8432 };
}

var options, errors;
var config = path.resolve(__dirname, 'fixture.js');
var modules = {
  path: path,
  util: require('util'),
  yanop: { simple: function () { return options; } },
  '../lib/bitcoin': { Settings: Settings },
  '../lib/settings': { Settings: Settings },
  '../lib/logger': {
    info: function () {},
    error: function (msg) { errors.push(msg); }
  }
};
modules[config] = {};
function dependency(name) {
  assert.ok(Object.prototype.hasOwnProperty.call(modules, name), name);
  return modules[name];
}
dependency.resolve = function (name) { return name; };

var init = {};
var file = path.join(__dirname, '../../daemon/init.js');
vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
  exports: init, global: {}, require: dependency
}, file);

function check(port, rpcport, expectedPort, expectedRpc, errorCount) {
  options = { config: config, addnode: [], forcenode: [],
              port: port, rpcport: rpcport };
  errors = [];
  var cfg = init.getConfig();
  assert.strictEqual(cfg.network.port, expectedPort);
  assert.strictEqual(cfg.jsonrpc.port, expectedRpc);
  assert.strictEqual(errors.length, errorCount);
}

check(undefined, '65536', 8333, 8432, 1);
check('65536', '65535', 8333, 65535, 1);
check('1234', 'invalid', 1234, 8432, 1);
check('1.5', '-1', 8333, 8432, 2);
check('0', '65535', 0, 65535, 0);
check('65535', '0', 65535, 0, 0);
check(undefined, undefined, 8333, 8432, 0);
