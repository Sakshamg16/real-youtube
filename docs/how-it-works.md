# How Real YouTube works

The easiest way to follow the code is to open a YouTube search and pick **Late** in the popup. Two things happen. Chrome saves the choice, then each open YouTube tab decides which images to update.

## 1. Chrome loads the extension

[manifest.json](../extension/manifest.json) tells Chrome to load a stylesheet and four JavaScript files on desktop YouTube. It also names the popup and the [icons](../extension/icons/) Chrome shows. The scripts run in order in Chrome’s isolated environment. They share the page’s HTML with YouTube but keep their own JavaScript variables.

There is no server or background worker. The popup exists only while it’s open. The content scripts stay with the YouTube document.

## 2. The popup saves your choice

[popup.html](../extension/popup/popup.html) defines the tabs, switches and three radio buttons. [popup.css](../extension/popup/popup.css) provides the dark theme and keyboard focus indicators. [landscape.svg](../extension/popup/landscape.svg) is the little sunrise-to-sunset illustration. It never loads a preview from your feed.

[popup.js](../extension/popup/popup.js) saves the changed key to `chrome.storage.local`. Choosing Late writes `{ frame: "late" }`. Reset keeps a temporary copy for Undo while the popup is open.

[settings.js](../extension/settings.js) defines defaults, checks saved values and listens for changes. Both the popup and the content scripts use it, so they agree on what a setting means. Only the selected frame and switches are stored.

## 3. Each tab applies the settings

[page.js](../extension/content/page.js) coordinates the work. For a CSS switch, it sets an attribute on the root HTML element. For example, turning on **Hide comments** adds `data-ry-comments`. [page.css](../extension/content/page.css) then hides matching comment sections automatically, even if YouTube adds them later.

When autoplay suppression is on, the script checks for YouTube’s specific enabled autoplay control on a watch page. It uses that control to turn autoplay off. It never tries to turn autoplay on.

## 4. Follow a single image

[thumbnails.js](../extension/content/thumbnails.js) takes a few precautions before it changes an image.

1. It validates the video ID in the image URL and checks it against a YouTube watch link. An image next to a link is supported in recognized cards where the links agree. If the evidence conflicts, it skips the image.
2. An `IntersectionObserver` waits until the thumbnail reaches the viewport. A queue allows up to six simultaneous replacement decodes. Scrolling past an image while it’s still queued removes it from the queue.
3. For Late, it builds `https://i.ytimg.com/vi/VIDEO_ID/hq3.jpg`. Early and Middle use `hq1.jpg` and `hq2.jpg`. These are YouTube-generated alternatives. There’s no video processing or API key.
4. The script decodes the still directly on the page’s image. A failed decode or a width below 480 pixels triggers a fallback. A small image can be YouTube’s placeholder. The width test is a heuristic.
5. A `WeakMap` associates the original source and referrer policy with each changed image. If YouTube reuses the element or you change settings during the download, the older result cannot overwrite a newer choice.

**Try it in DevTools.** Open the Network panel, filter by `hq3.jpg`, choose Late and scroll. Inspect the `src` of a changed thumbnail in Elements. Turn off the extension with the main switch to see the original return.

## 5. Follow a title

[titles.js](../extension/content/titles.js) changes individual text nodes and remembers the originals. It preserves the link and nested formatting. It groups emoji into visible characters so a family emoji can be removed as one unit. It only changes capitalization for all-caps text with at least five uppercase letters. It can still get names or long acronyms wrong.

## 6. When the page changes

YouTube can change screens without loading a new document. A `MutationObserver` in [page.js](../extension/content/page.js) groups changes to the same card and checks affected elements on the next animation frame. The extension doesn’t poll the entire page on a timer.

This handles rearranged cards, late links and dynamic scrolling. A redesign that replaces all recognizable signals still needs a code update. The rules ship inside the extension. No remote instructions are downloaded.
