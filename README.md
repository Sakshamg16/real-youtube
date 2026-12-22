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

## Update the extension

1. Get the latest files from [this repository](https://github.com/Sakshamg16/real-youtube) using the same method you used to install Real YouTube.
   - **ZIP download** — Extract the new ZIP. Copy the contents of the folder containing `manifest.json` into the folder you loaded into Chrome, replacing the old files.
   - **Git clone** — Run `git pull` in your local repository.
2. Open `chrome://extensions` and click **Reload** on the Real YouTube card.
3. Refresh your open YouTube tabs.

## Make YouTube yours

Click the Real YouTube icon to open the settings. Changes apply to open tabs and stay on this device.

### Video cards

| Setting | What you can change |
| --- | --- |
| **Thumbnails** | Pick **Early**, **Middle** (default) or **Late** for every supported video. Choose Early if you’d rather avoid spoilers. |
| **Titles** | Soften all-caps titles, remove emoji or do both. |
| **Hide counts** | Hide views, likes or subscriber counts individually. The Like button still works. Upload dates stay visible on supported layouts. |

### Distractions

Each switch works independently.

| Switch | What changes |
| --- | --- |
| **Hide home feed** | Clear the homepage while keeping search and subscriptions available. |
| **Hide Shorts** | Hide Shorts shelves and shortcuts. Direct links to Shorts still open. |
| **Hide sidebar recommendations** | Hide suggested videos beside the player. |
| **Hide end screen videos** | Hide video suggestions that appear as playback ends. |
| **Hide comments** | Hide the discussion below the video. |
| **Turn off autoplay** | Turn off YouTube’s own autoplay switch on supported watch pages. |

> YouTube can remember your autoplay choice. **To turn autoplay back on**, disable **Turn off autoplay** in Real YouTube, then use the player’s switch.

### Pause or reset

- **Main switch** — Restore the original page while keeping your choices.
- **Reset** — Restore the default settings.
- **Undo reset** — Bring back your previous settings before closing the popup.

## Privacy and permissions

Real YouTube runs on desktop YouTube and uses Chrome’s `storage` permission to remember preferences locally. Your browser requests stills directly from YouTube’s image host. There’s no Real YouTube server, analytics or account. Read the [privacy statement](PRIVACY.md) for details.

[Report a bug](https://github.com/Sakshamg16/real-youtube/issues) · [Contributing](CONTRIBUTING.md) · [Report a security concern](SECURITY.md) · [MIT license](LICENSE)

Real YouTube is an independent project. It has no affiliation with YouTube or Google.
