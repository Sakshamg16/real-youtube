import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

function checkout(t) {
  const dir = mkdtempSync(join(tmpdir(), "real-youtube-package-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "scripts"));
  for (const file of ["scripts/package.mjs", "extension", "LICENSE"]) {
    cpSync(new URL("../" + file, import.meta.url), join(dir, file), { recursive: true });
  }
  return dir;
}

test("release rejects symlinks even when the filename is expected", t => {
  const cwd = checkout(t);
  const file = join(cwd, "extension/settings.js");
  rmSync(file);
  symlinkSync("../LICENSE", file);
  const build = spawnSync(process.execPath, ["scripts/package.mjs"], { cwd, encoding: "utf8" });
  assert.notEqual(build.status, 0);
  assert.match(build.stderr, /no symlinks: extension\/settings\.js/);
});

test("manifest changes cannot add unreviewed files to the ZIP", t => {
  const cwd = checkout(t);
  const path = join(cwd, "extension/manifest.json");
  const manifest = JSON.parse(readFileSync(path));
  manifest.content_scripts[0].js.push("extra.js");
  writeFileSync(path, JSON.stringify(manifest));
  writeFileSync(join(cwd, "extension/extra.js"), "// not part of the release");
  const build = spawnSync(process.execPath, ["scripts/package.mjs"], { cwd, encoding: "utf8" });
  assert.notEqual(build.status, 0);
  assert.match(build.stderr, /Unapproved release file: extra.js/);
});

test("release includes the MIT notice and omits unrelated local files", t => {
  const cwd = checkout(t);
  const manifest = JSON.parse(readFileSync(join(cwd, "extension/manifest.json")));
  writeFileSync(join(cwd, "extension/.env"), "sample");
  execFileSync(process.execPath, ["scripts/package.mjs"], { cwd });
  const archive = join(cwd, "dist", "real-youtube-" + manifest.version + ".zip");
  const entries = execFileSync("unzip", ["-Z1", archive], { encoding: "utf8" }).trim().split("\n");
  assert(entries.includes("manifest.json"));
  assert(entries.includes("LICENSE"));
  assert(!entries.includes(".env"));
  for (const entry of entries) {
    const original = join(cwd, entry === "LICENSE" ? "" : "extension", entry);
    assert.deepEqual(execFileSync("unzip", ["-p", archive, entry]), readFileSync(original));
  }
});
