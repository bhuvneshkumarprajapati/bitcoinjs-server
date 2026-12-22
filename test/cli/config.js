// Exercise configuration with no daemon, file writes or installed dependencies.
var assert = require('assert');
var path = require('path');
var fs = require('fs');
var vm = require('vm');

function load(file, modules, env) {
  var target = {};
  function dependency(name) {
    if (name === 'path' || name === 'util') return require(name);
    assert.ok(Object.prototype.hasOwnProperty.call(modules, name), name);
    return modules[name];
  }
  dependency.resolve = function (name) { return name; };
  var global = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../..', file), 'utf8'), {
    global: global, exports: target, require: dependency, process: { env: env }
  }, { filename: file });
  return target;
}

var env = { USERPROFILE: '/profile' };
var settings = load('lib/settings.js', {
  './bootstrap/irc.js': {}, './bootstrap/dns.js': {}, './util': {},
  binary: {}, './checkpoints': {}, os: { homedir: function () { return '/os'; } }
}, env);
assert.strictEqual(settings.Settings.getDefaultHome(), path.join('/profile', '.bitcoinjs'));
env.HOME = '/home';
assert.strictEqual(settings.Settings.getDefaultHome(), path.join('/home', '.bitcoinjs'));
delete env.HOME;
delete env.USERPROFILE;
assert.strictEqual(settings.Settings.getDefaultHome(), path.join('/os', '.bitcoinjs'));

function Settings() {
  this.homedir = 'default-home';
  this.network = { port: 8333, initialPeers: ['seed'], forcePeers: ['fixed'] };
  this.jsonrpc = { port: 8432 };
}

var options;
var errors = [];
var modules = {
  yanop: { simple: function () { return options; } },
  fs: {}, colors: {}, mkdirp: {},
  '../lib/bitcoin': { Settings: Settings },
  '../lib/settings': { Settings: Settings },
  '../lib/logger': { info: function () {}, error: function (msg) { errors.push(msg); } }
};
var config = path.resolve('fixture.js');
modules[config] = {};
var init = load('daemon/init.js', modules, {});
function read(port, rpcport) {
  options = { config: config, addnode: [], forcenode: [], port: port, rpcport: rpcport };
  errors.length = 0;
  return init.getConfig();
}

assert.strictEqual(read().homedir, 'default-home');
assert.strictEqual(read(65536, 65535).jsonrpc.port, 65535);
assert.strictEqual(read(1234, 65536).network.port, 1234);
['invalid', -1, 65536, 1.5].forEach(function (port) {
  var cfg = read(port, port);
  assert.strictEqual(cfg.network.port, 8333);
  assert.strictEqual(cfg.jsonrpc.port, 8432);
  assert.strictEqual(errors.length, 2);
});
assert.strictEqual(read(1234, 65536).jsonrpc.port, 8432);

options = { config: config, addnode: ['extra'], forcenode: ['persist'] };
var network = init.getConfig().network;
assert.deepStrictEqual(network.initialPeers, ['seed', 'extra']);
assert.deepStrictEqual(network.forcePeers, ['fixed', 'persist']);

function Peer(host) { this.host = host; }
var PeerManager = load('lib/peermanager.js', {
  events: require('events'), net: {}, './logger': {},
  './peer': { Peer: Peer }, './connection': {}
}, {}).PeerManager;

function enabledPeers(connect) {
  network.connect = connect;
  network.noListen = true;
  network.bootstrap = [];
  var manager = new PeerManager({ cfg: { network: network } });
  manager.pingStatus = function () {};
  manager.enable();
  return manager;
}
function hosts(peers) {
  return Array.from(peers, function (peer) { return peer.host; });
}
var manager = enabledPeers('p2p');
assert.deepStrictEqual(hosts(manager.peers), ['seed', 'extra']);
assert.deepStrictEqual(hosts(manager.forcePeers), ['fixed', 'persist']);
var offline = enabledPeers('none');
assert.strictEqual(offline.peers.length, 0);
assert.strictEqual(offline.forcePeers.length, 0);
