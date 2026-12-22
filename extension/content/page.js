(() => {
  let settings;
  const roots = new Set();
  let scheduled = false;

  // One pass per animation frame over changed subtrees. A YouTube navigation
  // often reuses the document, so DOMContentLoaded alone isn't sufficient.
  function flush() {
    scheduled = false;
    for (const root of roots) {
      if (!root.isConnected) continue;
      if (root instanceof HTMLImageElement) Thumbnails.consider(root);
      else root.querySelectorAll(Thumbnails.images).forEach(Thumbnails.consider);
    }
    roots.clear();
  }

  function enqueue(node) {
    if (!(node instanceof HTMLElement)) return;
    roots.add(node.closest(Thumbnails.cards) ?? node);
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(flush);
    }
  }

  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "attributes") {
        enqueue(record.target);
        continue;
      }
      for (const node of record.removedNodes) {
        if (!(node instanceof HTMLElement) || node.isConnected) continue;
        if (node instanceof HTMLImageElement) Thumbnails.release(node);
        else node.querySelectorAll("img").forEach(Thumbnails.release);
      }
      for (const node of record.addedNodes) enqueue(node);
    }
  });

  Settings.watch(next => {
    const first = !settings;
    settings = next;
    observer.disconnect();
    roots.clear();
    Thumbnails.setMode(next.enabled ? next.frame : "original");
    if (next.enabled && next.frame !== "original") {
      observer.observe(document, {
        childList: true, subtree: true, attributeFilter: ["src", "srcset", "href"],
      });
    }
    if (!first && document.documentElement) enqueue(document.documentElement);
  });
})();
