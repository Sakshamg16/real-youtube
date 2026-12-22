(() => {
  const flags = {
    hideHome: "home",
    hideRelated: "related",
    hideEndCards: "end-cards",
    hideShorts: "shorts",
    hideComments: "comments",
    hideViews: "views",
    hideLikes: "likes",
    hideSubscribers: "subscribers",
  };
  let settings;
  let frames = false;
  let titles = false;
  let autoplay = false;
  let lastSwitch;
  const roots = new Set();
  let scheduled = false;

  // YouTube's own switch can persist across visits. Only turn it off when
  // explicitly requested. Never turn autoplay on or click an ambiguous button.
  const toggleSelector = "#movie_player .ytp-chrome-controls button.ytp-autonav-toggle .ytp-autonav-toggle-button";
  function stopAutoplay() {
    if (!autoplay || location.pathname !== "/watch") return;
    // During navigation YouTube can leave the previous player in the DOM.
    // Do nothing if there's more than one candidate or the button owns a form.
    const toggles = document.querySelectorAll(toggleSelector);
    if (toggles.length !== 1) return;
    const toggle = toggles[0];
    if (toggle === lastSwitch || toggle.getAttribute("aria-checked") !== "true") return;
    const button = toggle.closest("button");
    if (button.form || button.disabled || button.closest('[inert], [hidden], [aria-disabled="true"]') ||
        !button.checkVisibility({ visibilityProperty: true })) return;
    lastSwitch = toggle;
    button.click();
  }

  function scan(root) {
    if (!root.isConnected) return;
    if (frames) {
      if (root instanceof HTMLImageElement) Thumbnails.consider(root);
      else root.querySelectorAll(Thumbnails.images).forEach(Thumbnails.consider);
    }
    if (titles) {
      const title = root.closest(Titles.selector);
      if (title) Titles.update(title, settings);
      else root.querySelectorAll(Titles.selector).forEach(el => Titles.update(el, settings));
    }
  }

  // Group many changes to one card into a single scan. YouTube often swaps
  // entire views without loading a fresh document.
  function flush() {
    scheduled = false;
    for (const root of roots) scan(root);
    roots.clear();
    stopAutoplay();
  }

  function enqueue(node) {
    if (!(node instanceof HTMLElement)) return;
    if (frames || titles) roots.add(node.closest(Thumbnails.cards) ?? node);
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(flush);
    }
  }

  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "attributes") {
        if (record.attributeName === "aria-checked") {
          if (record.target === lastSwitch && record.target.getAttribute("aria-checked") !== "true") {
            lastSwitch = undefined;
          }
          if (record.target.matches(toggleSelector)) stopAutoplay();
        } else {
          enqueue(record.target);
        }
        continue;
      }
      if (frames) {
        for (const node of record.removedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          // Removing one sibling link can resolve (or create) an ambiguous
          // card, even when the thumbnail itself hasn't changed.
          if (node.matches("a") || node.querySelector("a")) {
            enqueue(record.target.closest?.(Thumbnails.cards));
          }
          if (node.isConnected) continue;
          if (node instanceof HTMLImageElement) Thumbnails.release(node);
          else node.querySelectorAll("img").forEach(Thumbnails.release);
        }
      }
      if (titles) {
        const parent = record.type === "characterData" ? record.target.parentElement : record.target;
        if (parent?.closest?.(Titles.selector)) enqueue(parent);
      }
      for (const node of record.addedNodes) enqueue(node);
    }
  });

  function apply(next) {
    const previous = settings;
    settings = next;
    const html = document.documentElement;
    for (const [key, attr] of Object.entries(flags)) {
      html.toggleAttribute("data-ry-" + attr, next.enabled && next[key]);
    }

    // A CSS-only switch needs no full-page rescan. Rebind the observer only
    // when the set of script-driven features changes.
    const nextFrames = next.enabled;
    const nextTitles = next.enabled && (next.normalizeCaps || next.removeEmoji);
    const nextAutoplay = next.enabled && next.disableAutoplay;
    const rebind = frames !== nextFrames || titles !== nextTitles || autoplay !== nextAutoplay;
    // Updating observe() in place preserves pending records. Disconnect only
    // on master-off, when the whole page is about to be restored.
    if (!next.enabled) observer.disconnect();
    frames = nextFrames;
    titles = nextTitles;
    autoplay = nextAutoplay;
    if (!autoplay) lastSwitch = undefined;
    Thumbnails.setMode(frames ? next.frame : null);
    if ((titles || (previous?.enabled && (previous.normalizeCaps || previous.removeEmoji))) &&
        ["enabled", "normalizeCaps", "removeEmoji"].some(key => previous?.[key] !== next[key])) {
      document.querySelectorAll(Titles.selector).forEach(el => Titles.update(el, settings));
    }
    if (rebind && (frames || titles || autoplay)) {
      const attributeFilter = ["href"];
      if (frames) attributeFilter.push("src", "srcset");
      if (autoplay) attributeFilter.push("aria-checked");
      observer.observe(document, {
        childList: true, subtree: true, characterData: titles, attributeFilter,
      });
    }
    stopAutoplay();
  }

  document.addEventListener("yt-navigate-finish", stopAutoplay);
  Settings.watch(next => {
    if (document.documentElement) apply(next);
    else document.addEventListener("DOMContentLoaded", () => apply(next), { once: true });
  });
})();
