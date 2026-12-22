# Contributing to Real YouTube

A useful change makes YouTube easier to watch on your own terms. If a feature would add a permission, contact another server or change a YouTube account setting, open an issue first so we can talk through the trade-offs.

## Run a local copy

1. Clone the repository and create a branch for your change.
2. Follow [the installation instructions](README.md#add-it-to-chrome) and select the `extension/` folder from your clone.
3. Edit the files directly. After changes to the manifest or content scripts, reload the extension in `chrome://extensions` and refresh YouTube. For popup changes, close and reopen the popup.

Keep the runtime dependency-free and use the smallest site and API permissions that will work.

## Run the tests

Use Node.js 22 or newer with `zip` and `unzip` available for the packaging tests. From the repository root, run

```sh
npm test
npm ci --ignore-scripts
npx playwright-core install chromium
npm run test:browser
```

The unit tests use Node’s built-in test runner. Playwright is only a development dependency. The browser tests load the real extension in a temporary Chromium profile and intercept web requests to provide simulated pages and image responses. They don’t use your own Chrome profile or require a YouTube account.

For a layout change, add a minimal example to [the browser fixtures](tests/browser.mjs). Check a real search page and watch page too. Try scrolling, navigating without reloading, switching frame positions and turning the extension off. Verify that dates, playback controls and unrelated links still work.

## Send a pull request

Explain what changed, how you tested it and any remaining limitations. Include screenshots for visual changes. Use sample video IDs in fixtures. Never include personal recommendations, private links, cookies, access tokens or unredacted network logs.

## Package a release

Run `npm run package`. [The packaging script](scripts/package.mjs) writes a checked ZIP to `dist/` using the version from the manifest. It includes the MIT notice and the approved runtime files, with the manifest at the ZIP root. When adding a runtime file, add its path to the script’s `runtime` list. Use regular files because the build rejects symlinks.

Before submitting, update the version, test the extracted folder, review the packaged files and update the store screenshots and privacy disclosures. Publish [the privacy statement](PRIVACY.md) at a publicly accessible URL. Store submission is separate from a Git push.
