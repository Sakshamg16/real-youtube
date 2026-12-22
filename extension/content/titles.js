const Titles = (() => {
  // Narrow scope avoids rewriting video descriptions, comments or search fields.
  const selector = [
    'a#video-title[href*="/watch?"]',
    'h3 a[href*="/watch?"]',
    'ytd-watch-metadata #title h1',
    'ytd-watch-flexy h1.title',
  ].join(", ");
  const originals = new WeakMap();
  const emoji = /[\p{Extended_Pictographic}\p{Emoji_Presentation}\u20e3]/u;
  let segments;

  function clean(text, settings) {
    let result = text;
    if (settings.removeEmoji && emoji.test(text)) {
      // Work on whole graphemes so family emoji, flags and skin tones don't
      // leave invisible joiners behind. Preserve plain digits and punctuation.
      segments ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
      const parts = [];
      for (const { segment } of segments.segment(text)) {
        parts.push(emoji.test(segment) ? " " : segment);
      }
      result = parts.join("").replace(/ +/g, " ").trim();
      if (!result) return text; // An emoji-only link still needs a visible title.
      // A link can split a title across text nodes, for example around bold
      // search terms. Preserve the spaces that separate those fragments.
      result = text.match(/^\s*/)[0] + result + text.match(/\s*$/)[0];
    }
    // Leave mixed-case titles and short acronyms alone.
    if (settings.normalizeCaps && !/\p{Ll}/u.test(result) &&
        (result.match(/\p{Lu}/gu)?.length ?? 0) >= 5) {
      result = result.toLowerCase().replace(/\p{Ll}/u, c => c.toUpperCase());
    }
    return result;
  }

  function update(element, settings) {
    // The selector is a fast first pass. A URL containing "/watch?" can
    // still point away from YouTube or be part of an unrelated query string.
    if (element instanceof HTMLAnchorElement &&
        (element.origin !== location.origin || element.pathname !== "/watch")) return;
    // Only edit text nodes. Never parse title text as markup or remove the
    // nested formatting, event listeners and links owned by YouTube.
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.data.trim()) continue;
      if (node.parentElement.isContentEditable ||
          node.parentElement.closest("script, style, noscript, textarea")) continue;
      const previous = originals.get(node);
      const original = previous?.output === node.data ? previous.original : node.data;
      const output = settings.enabled ? clean(original, settings) : original;
      if (output !== original) originals.set(node, { original, output });
      else originals.delete(node);
      if (node.data !== output) node.data = output;
    }
  }

  return { selector, clean, update };
})();
