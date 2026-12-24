// Run with node test/cli/rpc.js on modern Node. No live RPC server needed.
var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var spawnSync = require('child_process').spawnSync;
var root = fs.mkdtempSync(path.join(os.tmpdir(), 'bitcoinjs rpc '));

function write(name, content) {
  var file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function run(args) {
  var result = spawnSync(process.execPath, ['bin/bitcoinjs', 'rpc'].concat(args), {
    cwd: root, encoding: 'utf8', timeout: 5000
  });
  assert.ifError(result.error);
  return result;
}

try {
  ['bin/bitcoinjs', 'daemon/rpccli.js'].forEach(function (name) {
    write(name, fs.readFileSync(path.resolve(__dirname, '../..', name)));
  });
  write('node_modules/step/index.js', 'module.exports = {};');
  write('lib/logger.js', 'exports.error = console.error;');
  write('daemon/init.js', 'exports.getConfig = () => ({jsonrpc:{password:"fixture"}});');
  write('node_modules/jsonrpc2/index.js', [
    'exports.Client = function () {};',
    'exports.Client.prototype.call = function (method, params, callback) {',
    '  if (method === "fail") return callback(new Error("fixture failure"));',
    '  callback(null, params);',
    '};'
  ].join('\n'));

  var success = run(['echo', '42', 'false', 'two words']);
  assert.strictEqual(success.status, 0, success.stderr);
  assert.strictEqual(success.stdout, "[ 42, false, 'two words' ]\n");

  var failure = run(['fail']);
  assert.strictEqual(failure.status, 1);
  assert.ok(failure.stderr.includes('fixture failure'));

  write('daemon/init.js', 'throw new Error("configuration loaded too early");');
  var missing = run([]);
  assert.strictEqual(missing.status, 1);
  assert.ok(missing.stderr.includes('Usage: bitcoinjs rpc'));
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
