# Real YouTube

**See a frame from the video before you click.**

I got tired of clickbait thumbnails. Half the time, the one thing I wanted to know was what the video actually looked like.

Then there’s everything else YouTube does to grab your attention. You open a tutorial and there’s a row of Shorts, a wall of recommendations and another video ready to start the second yours ends.

I built Real YouTube so I could turn those things off one at a time. If all you want is a better idea of what you’re about to watch, just install it. That’s the default.

<p>
  <img src="docs/video-cards.png" width="340" alt="Real YouTube popup with Middle selected and optional title and count settings">
  <img src="docs/distractions.png" width="340" alt="Distractions tab showing the optional home feed, Shorts, sidebar, end screen, comments and autoplay switches">
</p>

## Add it to Chrome

You can try it straight from the source. No build or developer account needed.

1. On [the repository page](https://github.com/Sakshamg16/real-youtube), click **Code → Download ZIP** and extract it somewhere you’ll keep it. If you already cloned the repository, use your local copy.
2. Go to `chrome://extensions` in desktop Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the **[`extension`](extension/)** folder inside the repository. It’s the folder containing `manifest.json`.
4. Refresh any open YouTube tabs. Try a [YouTube search](https://www.youtube.com/results?search_query=how+to+make+coffee) and scroll.
5. Open Chrome’s puzzle-piece menu and pin **Real YouTube**. Click the icon to change settings.

If you have the smaller `real-youtube-1.0.0.zip` package, extract it and select the folder containing `manifest.json` directly. Keep that folder in place. Unpacked extensions run from disk.

## Make YouTube yours

**Video cards.** Pick **Early**, **Middle** or **Late**. The extension tries that still on every supported video, so you don’t have to decide which thumbnails count as clickbait. Choose Early if you’d rather avoid spoilers.

You can also soften all-caps titles, remove emoji and hide view, like or subscriber counts. The Like button still works. Upload dates stay visible on supported layouts.

**Distractions.** Hide the home feed, Shorts shelves and shortcuts, suggested videos beside the player, end screen videos or comments. Each switch works independently. Hiding the home feed leaves search and subscriptions available. Direct links to Shorts still open.

**Autoplay.** This option turns off YouTube’s own autoplay switch on supported watch pages. YouTube can remember that choice. To turn autoplay back on, disable this option and use the player’s switch.

Changes apply to open tabs and stay on this device. The main switch restores the original page while keeping your choices. **Reset** restores defaults. **Undo reset** works until you close the popup.

## A few things worth knowing

- YouTube picks the three stills. They aren’t exact timestamps. Some videos have no usable alternative, so you’ll see the original thumbnail. On slow connections, the original may appear briefly.
- This targets desktop `www.youtube.com`. Live streams, Shorts, some responsive images and experimental layouts can look different. The extension doesn’t download videos, rewrite your recommendations or stop YouTube from recording activity.
- To update an unpacked copy, replace its files or run `git pull`, click **Reload** on the extension card in `chrome://extensions`, then refresh YouTube. To uninstall, click **Remove** and refresh YouTube.

## Privacy and permissions

Real YouTube runs on desktop YouTube and uses Chrome’s `storage` permission to remember preferences locally. Your browser requests stills directly from YouTube’s image host. There’s no Real YouTube server, analytics or account. Read the [privacy statement](PRIVACY.md) for details.

## Curious how it works?

Start with the [walkthrough of the files](docs/how-it-works.md). The extension is plain JavaScript, CSS and HTML. You can read the exact files Chrome runs. For testing, packaging and pull requests, see [Contributing](CONTRIBUTING.md).

[Report a bug](https://github.com/Sakshamg16/real-youtube/issues) · [Report a security concern](SECURITY.md) · [MIT license](LICENSE)
