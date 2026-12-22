// All matching and selection happens in the content script's isolated world.
// Only the validated video ID ever goes into a replacement request.
const Thumbnails = (() => {
  const cards = "yt-lockup-view-model, ytd-video-renderer, ytd-compact-video-renderer";
  const images = 'img[src*="ytimg.com/vi"]';
  const frames = { early: 1, middle: 2, late: 3 };
  let mode = null;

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
    const number = frames[mode];
    return `https://i.ytimg.com/vi/${id}/hq${number}.jpg`;
  }

  const states = new WeakMap();
  const waiting = new Set();
  let loading = 0;

  // Stop tracking cards as soon as they're gone. Restore only attributes we
  // still own, since YouTube may have already supplied a different thumbnail.
  function release(image) {
    visible.unobserve(image);
    waiting.delete(image);
    const state = states.get(image);
    states.delete(image);
    if (state?.applied) restore(image, state);
  }

  function restore(image, state) {
    state.applied = false;
    if (image.getAttribute("referrerpolicy") === "no-referrer") {
      if (state.policy === null) image.removeAttribute("referrerpolicy");
      else image.setAttribute("referrerpolicy", state.policy);
    }
    if (image.getAttribute("src") === state.url) image.setAttribute("src", state.original);
  }

  function consider(image) {
    const id = mode && image.isConnected && videoId(image);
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

  // Bound simultaneous image work during fast scrolling. A queued card that
  // leaves the viewport gets removed from the queue by the observer above.
  function drain() {
    for (const image of waiting) {
      if (loading >= 6) break;
      waiting.delete(image);
      visible.unobserve(image);
      const state = states.get(image);
      if (!state || state.applied || !image.isConnected) continue;
      if (videoId(image) !== state.id || image.getAttribute("src") !== state.original) {
        consider(image);
        continue;
      }
      loading++;
      replace(image, state).finally(() => {
        loading--;
        drain();
      });
    }
  }

  async function replace(image, state) {
    // Decode on the real element. A separate preloader can cause Chrome to
    // request each still twice across the page and content script contexts.
    state.applied = true;
    state.policy = image.getAttribute("referrerpolicy");
    image.referrerPolicy = "no-referrer";
    image.src = state.url;
    let valid;
    try {
      await image.decode();
      valid = image.naturalWidth >= 480; // Reject tiny placeholder images.
    } catch {
      valid = false;
    }
    // Leave the state in the WeakMap on failure to avoid retrying forever.
    // A late completion must never overwrite a recycled card or a new choice.
    if (states.get(image) === state && (!valid || videoId(image) !== state.id)) {
      restore(image, state);
    }
  }

  function setMode(next) {
    if (next === mode) return;
    mode = next;
    for (const image of document.images) consider(image);
  }

  return { cards, images, consider, release, setMode };
})();
