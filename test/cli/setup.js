// Run with node test/cli/setup.js on POSIX with modern Node without native dependencies.
if (process.platform === "win32") process.exit(0); // Uses a shell fixture for npm.
var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var spawnSync = require('child_process').spawnSync;
var root = fs.mkdtempSync(path.join(os.tmpdir(), 'bitcoinjs setup '));
var cli = path.join(root, 'bin/bitcoinjs');

function write(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents, { mode: 0o755 });
}

function run(args) {
  var result = spawnSync(process.execPath, [cli, 'setup'].concat(args || []), {
    cwd: root, env: { PATH: root }, encoding: 'utf8', timeout: 5000
  });
  assert.ifError(result.error);
  return result;
}

try {
  write(cli, fs.readFileSync(path.resolve(__dirname, '../../bin/bitcoinjs')));
  write(path.join(root, 'lib/logger.js'), 'exports.error = console.error;');
  write(path.join(root, 'node_modules/step/index.js'), 'module.exports = {};');
  write(path.join(root, 'mods/example/package.json'), '{}');
  var npm = path.join(root, 'npm');
  var modulePath = path.join(root, 'node_modules/npm/index.js');
  write(modulePath, 'module.exports = {};');
  write(npm, '#!/bin/sh\necho "install failed" >&2\nexit 7\n');
  var failure = run(['example']);
  assert.strictEqual(failure.status, 7);
  assert.ok(failure.stderr.includes('install failed'));

  write(modulePath, 'throw new Error("npm API unavailable");');
  write(npm, '#!/bin/sh\ntest "$#" = 1 && test "$1" = install && test -f package.json && echo installed\n');
  var success = run(['example']);
  assert.strictEqual(success.status, 0);
  assert.strictEqual(success.stdout.trim(), 'installed');

  write(npm, '#!/bin/sh\necho unexpected\n');
  write(path.join(root, 'package.json'), '{}');
  [[], ['missing'], ['..'], ['example', 'extra']].forEach(function (args) {
    var result = run(args);
    assert.strictEqual(result.status, 1);
    assert.strictEqual(result.stdout, '');
  });
  fs.unlinkSync(npm);
  assert.strictEqual(run(['example']).status, 1);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
