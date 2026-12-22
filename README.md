# BitcoinJS Server

This is an implementation of a Bitcoin node in Node.js. It is intended
as a powerful alternative to the standard bitcoind that ships with the
original client.

# Differences to original client

The original client contains the node, wallet, GUI and miner. This
library contains a highly optimized version of the node, i.e. the P2P
part of Bitcoin. Its main intended use is as a server component to
give lighter clients access to the data in the block chain (in
real-time.)

But it can also be used for writing other software that
requires real-time data from the block chain or wants to run queries
against it.


# Documentation

See the [command reference](man/bitcoinjs.1) and [run options](man/run.1).
After installation, use `bitcoinjs help` to list available commands.


# Installation

## Prerequisites

* [OpenSSL](http://www.openssl.org/) (lib and headers)
* [pkg-config](http://www.freedesktop.org/wiki/Software/pkg-config)
* [Node.js](https://github.com/joyent/node) 0.8.2+

The [build script](package.json) uses the legacy `node-waf` tool.
The version listed above is the historical minimum. Compatibility with
current Node.js releases has not been verified.

### LevelDB

LevelDB is the default database back end in BitcoinJS 0.2+. It is
bundled with the `node-leveldb` NPM module and is therefore installed
automatically. No manual steps should be necessary.

### MongoDB (deprecated)

If you wish to use a MongoDB database, you need to setup a MongoDB
server. This can be done using any method.

Note that we don't recommend using MongoDB. We see BitcoinJS as a
special purpose database server, so having a general purpose database
server behind introduces tremendous overhead.


## Working from source

To work on this repository, clone it and install the dependencies in a
legacy development environment with `node-waf` available.

```sh
git clone https://github.com/bhuvneshkumarprajapati/bitcoinjs-server.git
cd bitcoinjs-server
npm install
```

If the native build fails, see [Troubleshooting](#troubleshooting).
Use `node ./bin/bitcoinjs` in place of `bitcoinjs` in the examples below
when running from the checkout.

# Usage

For your first experience with the BitcoinJS daemon, try running it
right from the terminal.

``` sh
bitcoinjs run --testnet --bchdbg
```

You can find out more about the various functions of the command line
utility via the help feature:

``` sh
bitcoinjs help
```


## Uninstalling a global installation

If you previously installed `bitcoinjs` globally with npm, remove it with
`npm uninstall -g bitcoinjs`. The source checkout does not require a
global installation. The `bitcoinjs db-drop` command deletes the database
and is not required to uninstall the package.

## Logging

BitcoinJS logs using the winston library. Currently, it
defaults to logging anything on the `debug` log level and higher. Here
are the available log levels:

- `netdbg` - Networking events (sending/receiving messages)
- `bchdbg` - Block chain events (adding blocks)
- `rpcdbg` - JSON-RPC API events (requests/responses)
- `scrdbg` - Script interpreter events (custom scripts, errors)
- `debug` - Other verbose logging
- `info` - General information and status messages
- `warn` - Something rare happened (e.g. strange pubKeyScript)
- `error` - Something bad happened

The XXXdbg levels can be enabled individually by editing
lib/logger.js or via the command line, e.g. `bitcoinjs run --bchdbg`.


## Advanced usage

BitcoinJS is not only a daemon, but also a Node.js
module/library. In most cases it's best to use the daemon via RPC. But
sometimes you need the extra control that comes with directly linking
to the code.

The library entry point is [lib/bitcoin.js](lib/bitcoin.js).


# Upgrading

Database formats may differ between versions. Stop the daemon and back up
your data before upgrading. Test the new version on a disposable copy.
The `bitcoinjs db-drop` command deletes the database. Only use it if you
intend to discard that data and have verified the target database.

# Contributing

Read the [contribution guide](CONTRIBUTING.md) and create a branch for your change. For a bug fix, include a regression test
and describe how to reproduce the problem in your pull request.

## Tests

Run the standalone CLI checks from a clean checkout with modern Node.js
(tested with Node.js 24). No dependency installation is needed.

```sh
npm run test:cli
```

These checks cover help output and test runner behavior using temporary
fixtures. They do not start the daemon or access a Bitcoin database.

For the full legacy suite, install the development dependencies in the
[legacy build environment](#working-from-source) and run

```sh
npm test
```

This runs the Vows suite defined in [package.json](package.json).
Include the Node.js version and test results in your pull request.

# Status

The library is currently alpha quality. Here are some things it
currently lacks:

- Respond to getblocks requests
- Manage knowledge about other peers
- DoS protections from Bitcoin 0.4+

On top of that, it could use a lot more documentation, test
cases and general bug fixing across the board.

# Troubleshooting

## Native module missing

If you see this error:

    Error: Cannot find module '../build-cc/default/native'

This happens when the native components of BitcoinJS are not compiled
yet.

Go to the repository root and run:

``` sh
node-waf configure build
```

# License

This product is free and open-source software released under the [MIT license](LICENSE.txt).

# Credits

BitcoinJS Server - Node.js Bitcoin client<br>
Copyright (c) 2011-2012 Stefan Thomas <justmoon@members.fsf.org>.

Some native extensions are<br>
Copyright (c) 2011-2012 Andrew Schaaf <andrew@andrewschaaf.com>

Parts of this software are based on [BitcoinJ](http://code.google.com/p/bitcoinj/)<br>
Copyright (c) 2011-2012 Google Inc.
