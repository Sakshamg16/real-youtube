// Shared by the popup and content script. Keep every setting as its own key so
// that changing one switch never overwrites a change from another window.
const Settings = (() => {
  const defaults = Object.freeze({
    enabled: true,
    frame: "middle",
    normalizeCaps: false,
    removeEmoji: false,
    hideViews: false,
    hideLikes: false,
    hideSubscribers: false,
    hideHome: false,
    hideRelated: false,
    hideEndCards: false,
    hideShorts: false,
    hideComments: false,
    disableAutoplay: false,
  });

  function parse(raw) {
    const result = { ...defaults };
    for (const key of Object.keys(defaults)) {
      if (key === "frame") {
        if (["original", "early", "middle", "late", "random"].includes(raw.frame)) {
          result.frame = raw.frame;
        }
      } else if (typeof raw[key] === "boolean") {
        result[key] = raw[key];
      }
    }
    return result;
  }

  // Listen before the read so a switch flipped during startup isn't missed.
  async function watch(render) {
    let current;
    const pending = {};
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      const patch = {};
      for (const [key, change] of Object.entries(changes)) {
        if (Object.hasOwn(defaults, key)) patch[key] = change.newValue;
      }
      if (!current) return Object.assign(pending, patch);
      current = parse({ ...current, ...patch });
      render(current);
    });
    const saved = await chrome.storage.local.get(defaults);
    current = parse({ ...saved, ...pending });
    render(current);
  }

  return { defaults, parse, watch };
})();
