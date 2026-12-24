// Run with node test/cli/daemon.js on modern Node without native dependencies.
var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var spawnSync = require('child_process').spawnSync;
var root = fs.mkdtempSync(path.join(os.tmpdir(), 'bitcoinjs daemon '));
var cli = path.join(root, 'bin/bitcoinjs');
var daemon = path.join(root, 'daemon/start.js');
var local = path.join(root, 'node_modules/forever/bin/forever');

function write(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents, { mode: 0o755 });
}

function run(args) {
  var result = spawnSync(process.execPath, [cli].concat(args || []), {
    cwd: root, env: { PATH: process.env.PATH }, encoding: 'utf8', timeout: 5000
  });
  assert.ifError(result.error);
  return result;
}

try {
  write(cli, fs.readFileSync(path.resolve(__dirname, '../../bin/bitcoinjs')));
  write(path.join(root, 'lib/logger.js'), 'exports.error = console.error;');
  write(path.join(root, 'node_modules/step/index.js'), 'module.exports = {};');
  var header = '#!/usr/bin/env node\n';
  write(local, header + 'console.error("manager failed"); process.exit(9);');
  var result = run(['stop']);
  assert.strictEqual(result.status, 9);
  assert.ok(result.stderr.includes('manager failed'));

  write(local, header + 'console.log(JSON.stringify(process.argv.slice(2)));');
  function check(args, expected) {
    var result = run(args);
    assert.strictEqual(result.status, 0);
    assert.deepStrictEqual(JSON.parse(result.stdout), expected);
  }
  check(['start', '--silent', '--', '--testnet'], ['start', '--silent', daemon, '--testnet']);
  check(['start'], ['start', daemon]);
  check(['restart'], ['restart', daemon]);
  check(['stop'], ['stop', daemon]);
  check(['status'], ['list']);
  check(['list'], ['list']);

  fs.unlinkSync(local);
  result = run(['start']);
  assert.strictEqual(result.status, 1);
  assert.ok(result.stderr.includes('forever'));
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
