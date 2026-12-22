var vows = require('vows'),
    assert = require('assert');

var Binary = require('../lib/binary');
var bignum = require('bignum');

var Util = require('../lib/util');
var logger = require('../lib/logger');

logger.disable();

vows.describe('Bitcoin Utils').addBatch({
  'CompactSize integer boundaries': {
    'use the shortest encoding and report its exact size': function () {
      [
        [0, '00'],
        [252, 'fc'],
        [253, 'fdfd00'],
        [65535, 'fdffff'],
        [65536, 'fe00000100'],
        [65537, 'fe01000100'],
        [4294967295, 'feffffffff'],
        [4294967296, 'ff0000000001000000']
      ].forEach(function (example) {
        var put = Binary.put();
        put.varint(example[0]);
        var bytes = put.buffer();
        assert.equal(bytes.toString('hex'), example[1]);
        assert.equal(Util.getVarIntSize(example[0]), bytes.length);
      });
    }
  },

  'Keyed callback queues': {
    'accept keys inherited from Object.prototype': function () {
      var seen = [];
      var enqueue = Util.createSynchrotron(function (next, name) {
        seen.push(name);
        next();
      });
      ['constructor', 'toString', '__proto__'].forEach(function (key) {
        enqueue(key, key);
      });
      assert.deepEqual(seen, ['constructor', 'toString', '__proto__']);
    },
    'advance each key once per job while other keys run independently': function () {
      var seen = [], callbacks = {};
      var enqueue = Util.createSynchrotron(function (next, name) {
        seen.push(name);
        callbacks[name] = next;
      });
      enqueue('a', 'first');
      enqueue('a', 'second');
      enqueue('a', 'third');
      enqueue('b', 'other');
      assert.deepEqual(seen, ['first', 'other']);
      callbacks.first();
      callbacks.first();
      assert.deepEqual(seen, ['first', 'other', 'second']);
      callbacks.second();
      callbacks.third();
      callbacks.other();
      enqueue('a', 'last');
      callbacks.second();
      enqueue('a', 'waiting');
      assert.deepEqual(seen, ['first', 'other', 'second', 'third', 'last']);
      callbacks.last();
      assert.equal(seen[5], 'waiting');
      callbacks.waiting();
    }
  },

  'A Bitcoin address': {
    topic: "12c6DSiU4Rq3P4ZxziKxzrL5LmMBrzjrJX",
    'is decoded correctly': function (topic) {
      var addrHash = Util.addressToPubKeyHash(topic);

      var expected = Util.decodeHex('119b098e2e980a229e139a9ed01a469e518e6f26');
      assert.equal(expected.compare(addrHash), 0);
    },
    'is re-encoded correctly': function (topic) {
      var addrHash = Util.addressToPubKeyHash(topic);
      assert.equal(Util.pubKeyHashToAddress(addrHash), topic);
    }
  },

  'Buffer formatting': {
    topic: "010203040506070809101112",
    'defaults to ten bytes when the limit is omitted': function (topic) {
      var buffer = Util.decodeHex(topic);
      assert.equal(Util.formatBuffer(buffer), '01020304050607080910...');
      assert.equal(buffer.toHex(), topic);
    },
    'uses the same limit for null': function (topic) {
      assert.equal(Util.formatBuffer(Util.decodeHex(topic), null),
                   '01020304050607080910...');
    },
    'does not truncate when the buffer is shorter than the default': function () {
      assert.equal(Util.formatBuffer(Util.decodeHex('010203')), '010203');
    },
    'retains explicit limits and zero for the full buffer': function (topic) {
      var buffer = Util.decodeHex(topic);
      assert.equal(Util.formatBuffer(buffer, 2), '0102...');
      assert.equal(Util.formatBuffer(buffer, 0), topic);
      assert.equal(Util.formatBuffer(buffer, 20), topic);
    }
  },

  'Difficulty bits': {
    topic: 0x1b0404cb,
    'can be converted to a target': function (topic) {
      var target = Util.decodeDiffBits(topic);
      assert.equal(target.toHex(),
                   "00000000000404cb0000000000000000" +
                   "00000000000000000000000000000000");
    },
    'are correctly represented in a buffer': function (topic) {
      var decoded = Util.decodeDiffBits(topic);
      var decodedInt = Util.decodeDiffBits(topic, true);
      assert.equal(bignum.fromBuffer(decoded).toString(16),
                   decodedInt.toString(16));
    },
    'can be re-encoded': function (topic) {
      var decoded = Util.decodeDiffBits(topic);
      var reencoded = Util.encodeDiffBits(decoded);
      assert.equal(reencoded,
                   topic);
    }
  },

  'A block header': {
    topic: Util.decodeHex(
        '0100000057cb9e9826b22b9cfa59d374d8cd9acd4759d6cd326583b412080000'
      + '00000000f526d72b6a7c531db19642091b27eb964d8a238da753e0a0ef167ce5'
      + 'e8467383c0b7104e122a0c1a0000000080000000000000000000000000000000'
      + '0000000000000000000000000000000000000000000000000000000000000280'),
    'hashes to the correct midstate': function (topic) {
      var midstate = Util.sha256midstate(topic);
      assert.equal(midstate.toHex(),
                   "2a7ce7ed41c789515649417421a5f260" +
                   "576461a477d440cda7355ddbab651f8c");
    }
  }
}).export(module);
