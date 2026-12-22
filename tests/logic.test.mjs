import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// The production files are ordinary content scripts. Exercise their pure
// functions in a fresh context without publishing test hooks to YouTube.
function load(file, symbol) {
  const script = readFileSync(new URL("../extension/" + file, import.meta.url), "utf8");
  return runInNewContext(script + "\n" + symbol, {});
}
const { parse, defaults } = load("settings.js", "Settings");
const { clean } = load("content/titles.js", "Titles");

test("invalid options cannot change the frame URL or add settings", () => {
  const values = parse({ frame: "../", hideHome: "true", hideViews: true, unknown: true });
  assert.equal(values.frame, "middle");
  assert.equal(values.hideHome, false);
  assert.equal(values.hideViews, true);
  assert.equal(Object.hasOwn(values, "unknown"), false);
  assert.equal(parse({ frame: "original" }).frame, "middle");
  assert.equal(parse({ frame: "random" }).frame, "middle");
});

test("only thumbnail replacement is on by default", () => {
  assert.equal(defaults.enabled, true);
  for (const [key, value] of Object.entries(defaults)) {
    if (key !== "frame" && key !== "enabled") assert.equal(value, false);
  }
});

test("cleaning leaves ordinary titles, short acronyms and plain numbers alone", () => {
  const settings = { normalizeCaps: true, removeEmoji: true };
  for (const title of ["NASA", "How to use CSS", "第3章", "1. A #2 example", "🔥🔥"]) {
    assert.equal(clean(title, settings), title);
  }
  assert.equal(clean("🚀 FIRST LOOK AT THIS! 🇮🇳", settings), "First look at this!");
  assert.equal(clean("A👨‍👩‍👦‍👦B ✌🏿 1️⃣", settings), "A B");
  assert.equal(clean(" with spaces ", settings), " with spaces ");
  assert.equal(clean(" 🚀 with emoji ", settings), " with emoji ");
  assert.equal(clean("HELLO WORLD", { removeEmoji: true }), "HELLO WORLD");
  assert.equal(clean("🔥 SUPER FAST", { normalizeCaps: true }), "🔥 Super fast");
});

test("the release stays scoped to YouTube and local preferences", () => {
  const manifest = JSON.parse(readFileSync(new URL("../extension/manifest.json", import.meta.url)));
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.deepEqual(manifest.content_scripts.flatMap(s => s.matches), ["https://www.youtube.com/*"]);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.background, undefined);
  assert.equal(manifest.web_accessible_resources, undefined);
  assert.equal(manifest.externally_connectable, undefined);
  assert.equal(manifest.optional_host_permissions, undefined);
  assert.equal(manifest.optional_permissions, undefined);
  assert.ok(manifest.content_scripts.every(s => !s.all_frames && (!s.world || s.world === "ISOLATED")));
});

test("the popup can only load its packaged code and assets", () => {
  const manifest = JSON.parse(readFileSync(new URL("../extension/manifest.json", import.meta.url)));
  const rules = manifest.content_security_policy.extension_pages.split(/;\s*/);
  assert.deepEqual(rules.sort(), [
    "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self'",
    "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
  ].sort());
});
