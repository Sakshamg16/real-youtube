// All matching and selection happens in the content script's isolated world.
// Only the validated video ID ever goes into a replacement request.
const Thumbnails = (() => {
  const cards = "yt-lockup-view-model, ytd-video-renderer, ytd-compact-video-renderer";
  const images = 'img[src*="ytimg.com/vi"]';
  const frames = { early: 1, middle: 2, late: 3 };
  const seed = Math.floor(Math.random() * 0x100000000);
  let mode = "original";

  function matches(link, id) {
    if (link.origin !== "https://www.youtube.com" || link.pathname !== "/watch") return false;
    const ids = new URLSearchParams(link.search).getAll("v");
    return ids.length === 1 && ids[0] === id;
  }

  function videoId(image) {
    if (image.srcset || image.closest("picture")) return;
    const match = /^https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/([\w-]{11})\//.exec(image.src);
    if (!match) return;
    const id = match[1];
    const link = image.closest("a");
    if (link) return matches(link, id) ? id : undefined;

    // Some layouts put the watch link beside the thumbnail. Never guess when
    // neighboring links disagree or we can't identify the card boundary.
    const card = image.closest("yt-thumbnail-view-model, ytd-thumbnail")?.closest(cards);
    const links = card?.querySelectorAll('a[href*="/watch?"]');
    if (links?.length && Array.from(links).every(a => matches(a, id))) return id;
  }

  function stillURL(id) {
    let number = frames[mode];
    if (mode === "random") {
      // Same choice for repeated cards within this page, without storing IDs.
      let value = seed;
      for (const char of id) value = (Math.imul(value, 31) + char.charCodeAt(0)) >>> 0;
      number = 1 + value % 3;
    }
    return `https://i.ytimg.com/vi/${id}/hq${number}.jpg`;
  }

  const states = new WeakMap();
  const waiting = new Set();
  const loading = new Map();

  // Stop tracking cards as soon as they're gone. Restore only attributes we
  // still own, since YouTube may have already supplied a different thumbnail.
  function release(image) {
    visible.unobserve(image);
    waiting.delete(image);
    const state = states.get(image);
    states.delete(image);
    if (!state?.applied) return;
    if (image.getAttribute("referrerpolicy") === "no-referrer") {
      if (state.policy === null) image.removeAttribute("referrerpolicy");
      else image.setAttribute("referrerpolicy", state.policy);
    }
    if (image.getAttribute("src") === state.url) image.setAttribute("src", state.original);
  }

  function consider(image) {
    const id = mode !== "original" && image.isConnected && videoId(image);
    const state = states.get(image);
    if (state && id === state.id && state.url === stillURL(id) &&
        image.getAttribute("src") === (state.applied ? state.url : state.original)) return;
    if (state) release(image);
    if (!id || image.src === stillURL(id)) return;
    states.set(image, { id, url: stillURL(id), original: image.getAttribute("src") });
    visible.observe(image);
  }

  const visible = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting && states.has(target)) waiting.add(target);
      else waiting.delete(target);
    }
    drain();
  });

  // Bound parallel decodes during fast scrolling. Duplicate cards share one
  // pending decode. Failures leave the original in place without a retry loop.
  function drain() {
    for (const image of waiting) {
      if (loading.size >= 6) break;
      waiting.delete(image);
      visible.unobserve(image);
      const state = states.get(image);
      if (!state || !image.isConnected || videoId(image) !== state.id) continue;
      if (!loading.has(state.url)) {
        const still = new Image();
        still.referrerPolicy = "no-referrer";
        still.src = state.url;
        loading.set(state.url, still.decode()
          .then(() => still.naturalWidth >= 480, () => false)
          .finally(() => {
            loading.delete(state.url);
            drain();
          }));
      }
      loading.get(state.url).then(ready => {
        // Slow response after a switch, navigation or card reuse? Discard it.
        if (!ready || !image.isConnected || states.get(image) !== state ||
            image.getAttribute("src") !== state.original || videoId(image) !== state.id) return;
        state.applied = true;
        state.policy = image.getAttribute("referrerpolicy");
        image.referrerPolicy = "no-referrer";
        image.src = state.url;
      });
    }
  }

  function setMode(next) {
    if (next === mode) return;
    mode = next;
    for (const image of document.images) consider(image);
  }

  return { cards, images, consider, release, setMode };
})();
