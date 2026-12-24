// Run with node test/cli/peers.js. No sockets or native dependencies required.
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

function load(file, modules) {
  var target = {};
  function dependency(name) {
    assert.ok(Object.prototype.hasOwnProperty.call(modules, name), name);
    return modules[name];
  }
  dependency.resolve = function (name) { return name; };
  var source = fs.readFileSync(path.join(__dirname, '../..', file), 'utf8');
  vm.runInNewContext(source, { exports: target, global: {}, require: dependency }, file);
  return target;
}

function Settings() {
  this.network = { initialPeers: ['seed'], forcePeers: ['fixed'],
                   noListen: true, bootstrap: [], connect: 'p2p' };
}
var config = path.resolve(__dirname, 'fixture.js');
var modules = {
  path: path, util: require('util'),
  yanop: { simple: function () {
    return { config: config, addnode: ['extra'], forcenode: ['persistent'] };
  } },
  '../lib/bitcoin': { Settings: Settings },
  '../lib/settings': { Settings: Settings },
  '../lib/logger': { info: function () {} }
};
modules[config] = {};
var cfg = load('daemon/init.js', modules).getConfig();
assert.deepEqual(cfg.network.initialPeers, ['seed', 'extra']);
assert.deepEqual(cfg.network.forcePeers, ['fixed', 'persistent']);

function Peer(host) { this.host = host; }
Peer.prototype.toString = function () { return this.host; };
var PeerManager = load('lib/peermanager.js', {
  events: require('events'), util: require('util'), net: {},
  './logger': {}, './peer': { Peer: Peer }, './connection': {}
}).PeerManager;

function check(mode, expectedPeers, expectedAttempts) {
  cfg.network.connect = mode;
  var manager = new PeerManager({ cfg: cfg });
  var attempts = [];
  manager.pingStatus = function () {};
  manager.connectTo = function (peer) { attempts.push(peer.host); };
  manager.minConnections = 0; // Only forced connections should be attempted.
  manager.enable();
  assert.strictEqual(manager.peers.map(String).join(','), expectedPeers);
  manager.checkStatus();
  assert.deepEqual(attempts.sort(), expectedAttempts);
}

check('p2p', 'seed,extra', ['fixed', 'persistent']);
check('single', 'single', ['fixed', 'persistent']);
check('none', '', []);
