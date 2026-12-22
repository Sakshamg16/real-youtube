# Real YouTube privacy statement

This statement covers version 1.0.0 of the desktop Chrome extension.

## What the extension sees

Chrome lets Real YouTube read and change pages on `https://www.youtube.com/*`. This includes signed-in pages. The extension examines page elements such as watch links, thumbnail addresses, video titles and the player’s autoplay control to provide the features you enable. It makes changes in your browser. Like other changes to the page, the results can be observed by YouTube.

## What stays on your device

Chrome’s local extension storage holds the on/off switches and the selected frame position. Real YouTube doesn’t save a viewing history, build a profile or sync settings to other devices. It keeps temporary information about the elements it changes in memory so it can restore them.

Use **Reset** in the popup to return to the defaults. Removing the extension clears its local preferences. Chrome may cache images under its normal browsing rules.

## Network requests

To display a still, the browser requests an image from `https://i.ytimg.com`, YouTube’s image host. The URL includes the video ID and selected still number. YouTube receives normal network information such as your IP address. The extension sets a no-referrer policy on replacement images. It doesn’t send page contents or preferences to the developer. There is no developer-operated backend, tracking service or analytics SDK.

Hiding an element doesn’t necessarily stop YouTube from loading it. If you enable the autoplay option, the extension operates YouTube’s own player control. YouTube may save that choice independently. Your interactions with YouTube are covered by [Google’s privacy policy](https://policies.google.com/privacy).

## Use and contact

Real YouTube uses the data it accesses solely to provide its user-facing features. It does not sell data, use it for advertising or transfer it to data brokers. Its use of information received from Google APIs adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements.

For privacy questions, contact the maintainer through [the project](https://github.com/Sakshamg16/real-youtube). Please leave personal information out of public issues. For sensitive reports, follow [the security policy](SECURITY.md).
