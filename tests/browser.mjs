// Run the actual unpacked extension in a disposable Chrome profile. All HTTP
// requests are intercepted, so no account, real feed or YouTube connection is used.
import assert from "node:assert/strict";
import { launch, popupURL } from "./chrome.mjs";

const context = await launch();
context.setDefaultTimeout(5000);
const errors = [];
context.on("weberror", error => errors.push(error.error().message));
const requests = [];
const original = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const still = (id, n = 2) => `https://i.ytimg.com/vi/${id}/hq${n}.jpg`;
const img = id => `<img id="${id}" src="${original(id)}">`;
const card = (id, href = "/watch?v=" + id) => `<a href="${href}"><div>${img(id)}</div></a>`;
const svg = width => ({
  contentType: "image/svg+xml",
  body: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="360"/>`,
});
const mock = `<!doctype html><meta charset="utf-8"><style>
  img{width:28px;height:25px} div, h3, h1 {display:inline-block;margin:0}
  ytd-watch-next-secondary-results-renderer, ytd-browse {display:block}
</style>
<ytd-video-renderer>
  ${card("thumbnail01")}
  <h3><a id="video-title" href="/watch?v=thumbnail01"><span>🔥 EXAMPLE TITLE</span></a></h3>
</ytd-video-renderer>
<h3><a id="offsite" href="https://example.org/watch?v=thumbnail01">EXTERNAL TITLE</a></h3>
<h3 contenteditable="true"><a id="draft" href="/watch?v=thumbnail01">EDITABLE TEXT</a></h3>
${card("absolutel02","https://www.youtube.com/watch?list=x&v=absolutel02")}
${card("invalid.id3")}
${card("mismatch004", "/watch?v=thumbnail01")}
${card("outsidel005","https://example.org/watch?v=outsidel005")}
${card("multiple006","/watch?v=multiple006&v=thumbnail01")}
${card("missing0007")}${card("tinyimg0008")}${card("recycled009")}
<yt-lockup-view-model><yt-thumbnail-view-model>${img("siblings010")}</yt-thumbnail-view-model>
  <h3 id="late-link"></h3>
</yt-lockup-view-model>
<yt-lockup-view-model><yt-thumbnail-view-model>${img("conflict011")}</yt-thumbnail-view-model>
  <a href="/watch?v=conflict011">A</a><a href="/watch?v=thumbnail01">B</a>
</yt-lockup-view-model>
<ytd-watch-flexy>
  <div id="related"><ytd-watch-next-secondary-results-renderer>Suggestions</ytd-watch-next-secondary-results-renderer>
    <span id="chat">Chat</span></div>
  <ytd-comments id="comments">Comments</ytd-comments>
  <div id="movie_player">
    <div class="ytp-chrome-controls">
      <button class="ytp-autonav-toggle"><div class="ytp-autonav-toggle-button" aria-checked="true">Autoplay</div></button>
    </div>
    <div class="ytp-ce-element">End card</div><button id="play">Play</button>
  </div>
</ytd-watch-flexy>
<ytd-watch-info-text><div id="view-count">123 views</div><span id="date">Yesterday</span></ytd-watch-info-text>
<yt-lockup-view-model>
  <div class="ytContentMetadataViewModelMetadataRow">Author</div>
  <div class="ytContentMetadataViewModelMetadataRow">
    <span id="view-icon" class="ytContentMetadataViewModelLeadingIcon">▶</span><span id="card-views">12k</span>
    <span class="ytContentMetadataViewModelDelimiter">·</span><span id="age">5 days ago</span>
  </div>
</yt-lockup-view-model>
<like-button-view-model><button id="like">Like <span class="ytSpecButtonShapeNextButtonTextContent">42</span></button></like-button-view-model>
<span id="owner-sub-count">10 subscribers</span>
<ytd-browse page-subtype="home">
  <ytd-rich-item-renderer><yt-lockup-view-model><yt-content-metadata-view-model>
    <div class="ytContentMetadataViewModelMetadataRow">
      <span><a href="/@example">Channel</a></span><span role="img" aria-label="Verified">✓</span>
      <span class="ytContentMetadataViewModelDelimiter">·</span>
      <span class="ytContentMetadataViewModelLeadingIcon">▶</span>
      <span aria-label="3.3 million views">3.3m</span>
      <span class="ytContentMetadataViewModelDelimiter">·</span><span>19 hr ago</span>
    </div>
  </yt-content-metadata-view-model></yt-lockup-view-model></ytd-rich-item-renderer>
</ytd-browse><ytd-browse page-subtype="subscriptions">Subscriptions</ytd-browse>
<ytd-reel-shelf-renderer>Shorts</ytd-reel-shelf-renderer>
<div style="display:block;margin-top:2400px">${card("offscreen12")}</div>`;

const slow = Promise.withResolvers();
try {
  await context.route(/^https?:/, async route => {
    const req = route.request();
    if (req.resourceType() === "document") return route.fulfill({ contentType: "text/html", body: mock });
    const url = req.url();
    if (!url.startsWith("https://i.ytimg.com/vi/")) return route.abort();
    if (/\/hq[123]\.jpg$/.test(url)) {
      requests.push({ url, referer: req.headers().referer });
      if (url === still("missing0007")) return route.abort();
      if (url === still("tinyimg0008")) return route.fulfill(svg(120));
      if (url === still("recycled009")) {
        await slow.promise;
      }
    }
    return route.fulfill(svg(480));
  });

  const page = context.pages()[0];
  const popup = await context.newPage();
  await popup.goto(popupURL);
  const control = name => popup.locator(`input[name="${name}"]`);
  const frame = value => popup.locator(`input[value="${value}"]`).check();
  const hasSrc = (id, url) => page.locator(`#${id}[src="${url}"]`).waitFor({ state: "attached" });
  const isHidden = selector => page.locator(selector).waitFor({ state: "hidden" });
  const isVisible = selector => page.locator(selector).waitFor({ state: "visible" });
  await popup.locator("#preferences:enabled").waitFor();
  assert((await popup.locator("body").boundingBox()).height <= 600);
  assert(await popup.locator("header img").evaluate(icon => icon.complete && icon.naturalWidth > 0));
  const started = page.waitForRequest(still("recycled009"));
  await page.goto("https://www.youtube.com/watch?v=thumbnail01", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    const toggle = document.querySelector(".ytp-autonav-toggle");
    toggle.onclick = () => toggle.firstElementChild.setAttribute("aria-checked", "false");
  });
  await hasSrc("thumbnail01", still("thumbnail01"));
  await hasSrc("absolutel02", still("absolutel02"));
  await started;
  await page.evaluate(() => {
    const link = document.createElement("a");
    link.href = "/watch?v=siblings010";
    link.textContent = "Late link";
    document.querySelector("#late-link").append(link);
    const recycled = document.getElementById("recycled009");
    recycled.closest("a").href = "/watch?v=replaced009";
    recycled.src = "https://i.ytimg.com/vi/replaced009/hqdefault.jpg";
  });
  await hasSrc("siblings010", still("siblings010"));
  await hasSrc("recycled009", still("replaced009"));
  slow.resolve();
  await page.waitForTimeout(150);
  await hasSrc("recycled009", still("replaced009"));
  const attempted = requests.map(r => r.url);
  assert.equal(attempted.length, new Set(attempted).size, "Avoid duplicate still downloads");
  assert.deepEqual(new Set(attempted), new Set([
    "thumbnail01", "absolutel02", "missing0007", "tinyimg0008", "recycled009", "siblings010", "replaced009",
  ].map(id => still(id))));
  for (const id of ["missing0007", "tinyimg0008", "conflict011", "offscreen12"]) await hasSrc(id, original(id));
  assert(requests.every(r => !r.referer));
  // Re-evaluate the same image when a stale neighboring link disappears.
  await page.locator("#conflict011").evaluate(image => {
    image.closest("yt-lockup-view-model").querySelector("a:last-child").remove();
  });
  await hasSrc("conflict011", still("conflict011"));
  console.log("✓ Lazy loading, untrusted links, dynamic layout, placeholders and stale requests");

  await frame("late");
  await hasSrc("thumbnail01", still("thumbnail01", 3));
  await frame("early");
  await hasSrc("thumbnail01", still("thumbnail01", 1));
  assert.equal(await control("frame").count(), 3);
  await control("enabled").uncheck();
  await hasSrc("thumbnail01", original("thumbnail01"));
  assert.equal(await page.locator("#thumbnail01").getAttribute("referrerpolicy"), null);
  await control("enabled").check();
  await frame("middle");
  await page.locator("#offscreen12").scrollIntoViewIfNeeded();
  await hasSrc("offscreen12", still("offscreen12"));
  await page.evaluate(() => window.scrollTo(0, 0));
  await control("normalizeCaps").check();
  await control("removeEmoji").check();
  await page.getByText("Example title", { exact: true }).waitFor();
  assert.equal(await page.locator("#offsite").textContent(), "EXTERNAL TITLE");
  assert.equal(await page.locator("#draft").textContent(), "EDITABLE TEXT");
  await page.locator("#video-title span").evaluate(el => el.firstChild.data = "NEW TITLE 🚀");
  await page.getByText("New title", { exact: true }).waitFor();
  console.log("✓ Frame changes, scrolling, instant title cleanup and recycled text");

  // Test Home before hideHome can mask a broken view-count rule.
  const homeRow = page.locator('[page-subtype="home"] .ytContentMetadataViewModelMetadataRow');
  const originalRow = await homeRow.innerText();
  assert.match(originalRow, /3\.3m/);
  await control("hideViews").check();
  await page.locator("html[data-ry-views]").waitFor();
  assert.equal((await homeRow.innerText()).replace(/\s+/g, ""), "Channel✓·19hrago");
  // New cards added while scrolling can omit both the play icon and badge.
  await homeRow.evaluate(row => {
    const card = row.closest("ytd-rich-item-renderer");
    const copy = card.cloneNode(true);
    const next = copy.querySelector(".ytContentMetadataViewModelMetadataRow");
    next.querySelector('[role="img"]').remove();
    next.querySelector(".ytContentMetadataViewModelLeadingIcon").remove();
    next.className = "yt-content-metadata-view-model__metadata-row";
    for (const separator of next.querySelectorAll(".ytContentMetadataViewModelDelimiter")) {
      separator.className = "yt-content-metadata-view-model__delimiter";
    }
    card.after(copy);
  });
  const newRow = page.locator('[page-subtype="home"] .yt-content-metadata-view-model__metadata-row');
  assert.equal((await newRow.innerText()).replace(/\s+/g, ""), "Channel·19hrago");
  await control("hideViews").uncheck();
  await page.locator("html[data-ry-views]").waitFor({ state: "detached" });
  assert.equal(await homeRow.innerText(), originalRow);
  assert.match(await newRow.innerText(), /3\.3m/);
  console.log("✓ Home hides only the view count, play icon and extra separator");

  for (const key of ["hideViews", "hideLikes", "hideSubscribers"]) await control(key).check();
  await popup.locator("#videos").focus();
  await popup.keyboard.press("ArrowRight");
  await popup.locator("#focus-settings").waitFor();
  for (const key of ["hideHome", "hideRelated", "hideShorts", "hideEndCards", "hideComments"]) {
    await control(key).check();
  }
  const hidden = ["#view-count", "#card-views", "#view-icon", "#owner-sub-count", "#like span", "ytd-reel-shelf-renderer", "#comments",
    ".ytp-ce-element", "ytd-watch-next-secondary-results-renderer", '[page-subtype="home"]'];
  for (const selector of hidden) await isHidden(selector);
  for (const selector of ["#chat", "#play", "#date", "#age", "#like", '[page-subtype="subscriptions"]']) {
    await isVisible(selector);
  }
  // The opt-in click must be confined to a single recognizable player control.
  const toggle = page.locator(".ytp-autonav-toggle").first();
  await toggle.evaluate(button => button.after(button.cloneNode(true)));
  await control("disableAutoplay").check();
  await control("hideComments").uncheck();
  await isVisible("#comments"); // The earlier autoplay setting has reached the tab.
  assert.equal(await page.locator('.ytp-autonav-toggle-button[aria-checked="true"]').count(), 2);
  await toggle.evaluate(button => {
    const form = document.createElement("form");
    form.id = "unrelated";
    form.onsubmit = event => event.preventDefault();
    button.setAttribute("form", form.id);
    button.after(form);
    button.parentElement.lastElementChild.remove();
  });
  await control("hideComments").check();
  await isHidden("#comments");
  assert.equal(await toggle.locator("div").getAttribute("aria-checked"), "true");
  await toggle.evaluate(button => {
    button.removeAttribute("form");
    document.dispatchEvent(new Event("yt-navigate-finish"));
  });
  await page.locator('.ytp-autonav-toggle-button[aria-checked="false"]').waitFor();
  await page.locator("#related").evaluate(el => el.id = "related-v2");
  await isHidden("ytd-watch-next-secondary-results-renderer");
  await popup.reload();
  await popup.locator("#preferences:enabled").waitFor();
  assert(await control("hideRelated").isChecked());
  await control("enabled").uncheck();
  await page.getByText("NEW TITLE 🚀", { exact: true }).waitFor();
  await hasSrc("thumbnail01", original("thumbnail01"));
  for (const selector of hidden) await isVisible(selector);
  assert(await control("hideViews").isDisabled());
  await control("enabled").check();
  await isHidden("#comments");
  await popup.locator("#reset").click();
  await isVisible("#comments");
  await popup.getByText("Undo reset").click();
  await isHidden("#comments");
  console.log("✓ All switches, keyboard tabs, autoplay, persistence, restoration and reset undo");

  const other = await context.newPage();
  await other.goto("https://example.org/");
  assert(await other.locator("#comments").isVisible());
  assert.equal(await other.locator("#thumbnail01").getAttribute("src"), original("thumbnail01"));
  assert.deepEqual(errors, []);
  console.log("✓ Other sites left alone");
} finally {
  slow.resolve();
  await context.close();
}
