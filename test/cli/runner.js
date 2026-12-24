// Run with node test/cli/runner.js on modern Node without native dependencies.
var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var spawnSync = require('child_process').spawnSync;
var root = fs.mkdtempSync(path.join(os.tmpdir(), 'bitcoinjs test '));
var cli = path.join(root, 'bin/bitcoinjs');
var dir = path.join(root, 'test');
var local = path.join(root, 'node_modules/vows/bin/vows');

function write(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents, { mode: 0o755 });
}

function run(args) {
  var result = spawnSync(process.execPath, [cli, 'test'].concat(args || []), {
    cwd: root, env: { PATH: root }, encoding: 'utf8', timeout: 5000
  });
  assert.ifError(result.error);
  return result;
}

try {
  write(cli, fs.readFileSync(path.resolve(__dirname, '../../bin/bitcoinjs')));
  write(path.join(root, 'lib/logger.js'), 'exports.error = console.error;');
  write(path.join(root, 'node_modules/step/index.js'),
        'module.exports = function (first, next) { first.call(next); };');
  write(path.join(dir, 'b.js'), '');
  write(path.join(dir, 'a.js'), '');
  write(path.join(dir, 'notes.txt'), '');
  fs.mkdirSync(path.join(dir, 'ignored.js'));

  write(local, '#!' + process.execPath + '\nprocess.exit(7);');
  assert.strictEqual(run().status, 7);

  write(local, 'console.log(JSON.stringify(process.argv.slice(2)));');
  var result = run(['--json', '-m', 'two words']);
  assert.strictEqual(result.status, 0);
  var files = [path.join(dir, 'a.js'), path.join(dir, 'b.js')];
  assert.deepStrictEqual(JSON.parse(result.stdout), ['--json', '-m', 'two words'].concat(files));
  assert.deepStrictEqual(JSON.parse(run().stdout), ['--spec'].concat(files));

  if (process.platform !== "win32") {
    write(local, "process.kill(process.pid, 'SIGTERM');");
    assert.strictEqual(run().status, 1);
  }
  fs.unlinkSync(local);
  assert.strictEqual(run().status, 1);
  if (process.platform !== 'win32') {
    write(path.join(root, 'vows'), '#!/bin/sh\nexit 9\n');
    assert.strictEqual(run().status, 9);
  }

  files.forEach(function (file) { fs.unlinkSync(file); });
  assert.strictEqual(run().status, 1);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
