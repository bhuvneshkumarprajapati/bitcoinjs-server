// Run with node test/cli/help.js from a clean checkout (no npm install).
var assert = require('assert');
var execFile = require('child_process').execFile;
var cli = require('path').resolve(__dirname, '../../bin/bitcoinjs');

execFile(process.execPath, [cli, 'help'], function (err, usage, stderr) {
  assert.ifError(err);
  assert.strictEqual(stderr, '');
  assert.ok(/^usage: bitcoinjs /.test(usage));
  [[], ['-h'], ['--help']].forEach(function (args) {
    execFile(process.execPath, [cli].concat(args), function (err, out, stderr) {
      assert.ifError(err);
      assert.strictEqual(stderr, '');
      assert.strictEqual(out, usage);
    });
  });
});

execFile(process.execPath, [cli, 'help', 'missing'], function (err, out, stderr) {
  assert.ok(err);
  assert.strictEqual(err.code, 1);
  assert.strictEqual(out, '');
  assert.ok(/No help section found for 'missing'/.test(stderr));
});

var fs = require('fs');
var path = require('path');
['bitcoinjs', 'help', 'run', 'db-reset', 'db-drop', 'test'].forEach(function (topic) {
  var name = topic === 'help' ? 'bitcoinjs' : topic;
  var source = path.resolve(__dirname, '../../doc/' + name + '.md');
  // Use a nonexistent search directory to simulate a machine without man.
  var options = { env: { PATH: path.join(__dirname, 'no-viewer') } };
  execFile(process.execPath, [cli, 'help', topic], options, function (err, out, stderr) {
    assert.ifError(err);
    assert.strictEqual(stderr, '');
    assert.strictEqual(out, fs.readFileSync(source, 'utf8'));
  });
});
