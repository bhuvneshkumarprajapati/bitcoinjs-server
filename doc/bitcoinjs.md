bitcoinjs(1) -- BitcoinJS commandline utility
=============================================

## SYNOPSIS

    bitcoinjs <command> [args]

## DESCRIPTION

Use `bitcoinjs` to run and manage the BitcoinJS daemon. Run `bitcoinjs --help`
for a command summary or `bitcoinjs help <command>` for a bundled manual.
If `man` is unavailable, the CLI prints the Markdown source.

## USAGE

* run:
  Run the BitcoinJS daemon in the foreground. See `bitcoinjs help
  run`.
* start:
  Start BitcoinJS as a daemon in the background.
* stop:
  Stop the BitcoinJS daemon.
* restart:
  Restart BitcoinJS daemon.
* list:
  List currently running instances of BitcoinJS.
* db-reset
  Removes all tables from the database. See `bitcoinjs help db-reset`.
* db-drop
  Drops the database. This function is slightly slower than db-reset,
  because the allocated hard drive space is being freed up. See
  `bitcoinjs help db-drop`.
* bch-import
  Import the block chain from data files.
* bch-export
  Export the block chain data from the database into a series of dump
  files.
* test:
  Runs the Vows suite with the supplied options. See `bitcoinjs help test`.
* setup:
  Installs the dependencies for a mod. See the mods/ folder in your
  bitcoinjs installation for information on what mods are available.

## BUGS

Report bugs or request features here:

* web:
  <https://github.com/bhuvneshkumarprajapati/bitcoinjs-server/issues>
