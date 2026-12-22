// Run with node test/cli/runner.js on modern Node.js. No npm install needed.
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var os = require('os');
var spawnSync = require('child_process').spawnSync;
var root = fs.mkdtempSync(path.join(os.tmpdir(), 'bitcoinjs cli '));
var cli = path.join(root, 'bin', 'bitcoinjs');
var dir = path.join(root, 'test');
var local = path.join(root, 'node_modules', 'vows', 'bin', 'vows');

function run(args) {
  var result = spawnSync(process.execPath, [cli].concat(args), {
    cwd: root, env: { PATH: root }, encoding: 'utf8', timeout: 5000
  });
  assert.ifError(result.error);
  return result;
}

try {
  fs.mkdirSync(path.dirname(cli));
  fs.copyFileSync(path.resolve(__dirname, '../../bin/bitcoinjs'), cli);
  fs.mkdirSync(dir);
  var result = run(['unknown']);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /Unknown command: 'unknown'/);
  assert.match(result.stderr, /usage: bitcoinjs/);

  result = run(['test']);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /No JavaScript tests/);

  fs.mkdirSync(path.join(dir, 'ignored.js'));
  ['b.js', 'a.js', 'notes.txt'].forEach(function (name) {
    fs.writeFileSync(path.join(dir, name), '');
  });
  result = run(['test']);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /Cannot start Vows/);

  if (process.platform !== 'win32') {
    fs.writeFileSync(path.join(root, 'vows'), '#!/bin/sh\nexit 7\n', { mode: 493 });
    assert.strictEqual(run(['test']).status, 7);
  }

  fs.mkdirSync(path.dirname(local), { recursive: true });
  fs.writeFileSync(local, 'console.log(JSON.stringify(process.argv.slice(2)));');
  result = run(['test', '--spec', '-m', 'two words']);
  assert.strictEqual(result.status, 0);
  assert.deepStrictEqual(JSON.parse(result.stdout), [
    '--spec', '-m', 'two words', path.join(dir, 'a.js'), path.join(dir, 'b.js')
  ]);
  fs.writeFileSync(local, 'process.exit(3);');
  assert.strictEqual(run(['test']).status, 3);

  result = run(['status']);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /Cannot find forever/);

  var manager = path.join(root, 'node_modules', 'forever', 'bin', 'forever');
  var daemon = path.join(root, 'daemon', 'start.js');
  fs.mkdirSync(path.dirname(manager), { recursive: true });
  fs.writeFileSync(manager, 'console.log(JSON.stringify(process.argv.slice(2)));');
  result = run(['start', '--silent', '--', '--testnet']);
  assert.strictEqual(result.status, 0);
  assert.deepStrictEqual(JSON.parse(result.stdout),
                         ['start', '--silent', daemon, '--testnet']);
  assert.deepStrictEqual(JSON.parse(run(['status']).stdout), ['list']);
  ['stop', 'restart', 'list'].forEach(function (action) {
    assert.deepStrictEqual(JSON.parse(run([action]).stdout), [action, daemon]);
  });
  fs.writeFileSync(manager, 'console.error("failure"); process.exit(9);');
  result = run(['stop']);
  assert.strictEqual(result.status, 9);
  assert.match(result.stderr, /failure/);

  result = run(['setup']);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /Usage: bitcoinjs setup/);
  assert.strictEqual(run(['setup', 'missing']).status, 1);
  if (process.platform !== 'win32') {
    var mod = path.join(root, 'mods', 'example');
    fs.mkdirSync(mod, { recursive: true });
    fs.writeFileSync(path.join(mod, 'package.json'), '{}');
    var npmStub = path.join(root, 'npm');
    fs.writeFileSync(npmStub, '#!/bin/sh\ntest "$1" = install && test -f package.json\n',
                     { mode: 493 });
    assert.strictEqual(run(['setup', 'example']).status, 0);
    fs.writeFileSync(npmStub, '#!/bin/sh\nexit 2\n');
    assert.strictEqual(run(['setup', 'example']).status, 1);
  }

  var docs = path.join(root, 'doc');
  fs.mkdirSync(docs);
  fs.writeFileSync(path.join(docs, 'example.md'), 'example');
  fs.writeFileSync(path.join(docs, 'ignore.txt'), 'ignore');
  fs.mkdirSync(path.join(docs, 'directory.md'));
  fs.writeFileSync(path.join(root, 'node_modules', 'ronn.js'),
    'exports.Ronn = function (input) { this.roff = function () { return input; }; };');
  assert.strictEqual(run(['make-man']).status, 0);
  assert.strictEqual(run(['make-man']).status, 0);
  assert.deepStrictEqual(fs.readdirSync(path.join(root, 'man')), ['example.1']);
  assert.strictEqual(fs.readFileSync(path.join(root, 'man', 'example.1'), 'utf8'), 'example');

  // Stub RPC dependencies so these tests never contact a server.
  fs.mkdirSync(path.join(root, 'daemon'));
  fs.copyFileSync(path.resolve(__dirname, '../../daemon/rpccli.js'),
                  path.join(root, 'daemon', 'rpccli.js'));
  result = run(['rpc']);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /Usage: bitcoinjs rpc/);

  fs.mkdirSync(path.join(root, 'lib'));
  fs.writeFileSync(path.join(root, 'lib', 'logger.js'), 'exports.error = console.error;');
  fs.writeFileSync(path.join(root, 'daemon', 'init.js'),
    'exports.getConfig = function () { return { jsonrpc: { password: "fixture" } }; };');
  fs.writeFileSync(path.join(root, 'node_modules', 'jsonrpc2.js'),
    'exports.Client = function () {}; ' +
    'exports.Client.prototype.call = function (method, params, done) {' +
    '  if (method === "fail") return done(new Error("fixture failure"));' +
    '  done(null, params);' +
    '};');
  result = run(['rpc', 'echo', '42', 'true', 'hello']);
  assert.strictEqual(result.status, 0);
  assert.strictEqual(result.stdout, require('util').inspect([42, true, 'hello']) + '\n');
  result = run(['rpc', 'fail']);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /fixture failure/);
  if (process.platform !== 'win32') {
    // Limit PATH to the temporary directory. Never invoke real database tools.
    var dump = path.join(root, 'dump');
    fs.mkdirSync(dump);
    fs.writeFileSync(path.join(dump, 'existing'), 'keep');
    assert.strictEqual(run(['bch-export']).status, 1);
    assert.strictEqual(fs.readFileSync(path.join(dump, 'existing'), 'utf8'), 'keep');
    fs.unlinkSync(path.join(dump, 'existing'));
    fs.rmdirSync(dump);

    var dumpTool = path.join(root, 'mongodump');
    fs.writeFileSync(dumpTool, '#!/bin/sh\nexit 2\n', { mode: 493 });
    assert.strictEqual(run(['bch-export']).status, 1);
    fs.rmdirSync(dump);
    fs.writeFileSync(dumpTool, '#!/bin/sh\n/bin/mkdir -p "$6/bitcoin" && echo "$4" > "$6/bitcoin/$4.bson"\n');
    fs.writeFileSync(path.join(root, 'bzip2'), '#!/bin/sh\n/bin/mv "$1" "$1.bz2"\n', { mode: 493 });
    assert.strictEqual(run(['bch-export']).status, 0);
    assert.ok(!fs.existsSync(dump));
    assert.strictEqual(run(['bch-export']).status, 1);
    ['blocks', 'transactions'].forEach(function (name) {
      var backup = path.join(root, name + '.bson.bz2');
      assert.strictEqual(fs.readFileSync(backup, 'utf8').trim(), name);
      fs.unlinkSync(backup);
    });

    var database = path.join(root, 'blocks.bson');
    var archive = database + '.bz2';
    var unrelated = path.join(root, 'accounts.bson');
    var skipped = path.join(root, 'transactions.bson');
    var restored = path.join(root, 'restore.log');
    fs.writeFileSync(unrelated, 'accounts');
    fs.writeFileSync(skipped, 'transactions');
    fs.writeFileSync(archive, 'compressed');
    fs.writeFileSync(database, 'original');
    assert.strictEqual(run(['bch-import']).status, 1);
    assert.strictEqual(fs.readFileSync(database, 'utf8'), 'original');
    fs.unlinkSync(database);
    assert.strictEqual(run(['bch-import']).status, 1);
    fs.writeFileSync(path.join(root, 'bunzip2'),
      '#!/bin/sh\ntest "$1" = --keep && test "$2" = blocks.bson.bz2 || exit 2\necho extracted > blocks.bson\n',
      { mode: 493 });
    var restore = path.join(root, 'mongorestore');
    fs.writeFileSync(restore, '#!/bin/sh\nexit 4\n', { mode: 493 });
    assert.strictEqual(run(['bch-import']).status, 1);
    assert.ok(fs.existsSync(database));
    fs.unlinkSync(database);
    fs.writeFileSync(restore, '#!/bin/sh\necho "$@" > restore.log\n');
    assert.strictEqual(run(['bch-import']).status, 0);
    assert.strictEqual(fs.readFileSync(restored, 'utf8').trim(),
      '--db bitcoin --collection blocks --drop --indexesLast blocks.bson');
    assert.ok(!fs.existsSync(database));
    assert.strictEqual(fs.readFileSync(archive, 'utf8'), 'compressed');
    assert.strictEqual(fs.readFileSync(skipped, 'utf8'), 'transactions');
    assert.strictEqual(fs.readFileSync(unrelated, 'utf8'), 'accounts');
  }
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
