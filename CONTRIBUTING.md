# Contributing to BitcoinJS Server

Thank you for helping maintain this historical Bitcoin node implementation.

## Getting started

- Search [existing issues](https://github.com/bhuvneshkumarprajapati/bitcoinjs-server/issues) before opening a new one.
- Read the [source setup instructions](README.md#working-from-source) and the [troubleshooting guide](README.md#troubleshooting).
- The project uses legacy Node.js and native dependencies. Use an isolated development environment and disposable test data. Compatibility with supported modern Node.js versions has not been established. Do not use this checkout to secure real funds.

## Making a change

1. Fork the repository and create a branch from `master`.
2. Make a focused change. Follow the style of the surrounding code and avoid unrelated edits.
3. For bug fixes, add a regression test that demonstrates the original failure.
4. Run `npm test` (the Vows suite) from the repository root when the development environment is available.
5. Open a pull request explaining the problem, the change, and how it was verified. Include the Node.js version and any tests that could not be run.

Useful starting points include documentation corrections, reproducible legacy build instructions, and additional tests. Discuss major dependency or protocol changes before undertaking them.

## Reporting problems

Provide minimal reproduction steps, expected and actual behavior, and relevant environment details. Remove credentials, private keys, and other sensitive data from all reports and logs. For a suspected security vulnerability, seek a private reporting channel with the repository maintainer before publishing details.

## License

The project is distributed under its existing [MIT license](LICENSE.txt). Preserve existing copyright and license notices.
