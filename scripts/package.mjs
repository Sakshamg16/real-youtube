// Package only runtime files. Keep tests, screenshots, credentials and the
// development dependency outside the store upload, even in a dirty checkout.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, mkdtempSync, rmdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const extension = fileURLToPath(new URL("../extension/", import.meta.url));
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const manifest = JSON.parse(readFileSync(join(extension, "manifest.json")));
if (!/^\d+(\.\d+){0,3}$/.test(manifest.version)) throw new Error("Invalid version");
const files = new Set([
  "manifest.json", ...Object.values(manifest.icons),
  ...manifest.content_scripts.flatMap(script => [...script.js, ...script.css]),
  manifest.action.default_popup, "popup/popup.js", "popup/popup.css",
  "popup/landscape.svg", "icons/mark.svg",
]);
for (const file of files) {
  if (!/^[a-zA-Z0-9/._-]+$/.test(file) || /(^[/-]|\.\.)/.test(file)) throw new Error(file);
  readFileSync(join(extension, file));
}

mkdirSync(dist, { recursive: true });
const temp = mkdtempSync(join(dist, "build-"));
const archive = "real-youtube-" + manifest.version + ".zip";
const path = join(temp, archive);
execFileSync("zip", ["-Xq", path, ...files], { cwd: extension });
execFileSync("unzip", ["-tq", path]);
renameSync(path, join(dist, archive));
rmdirSync(temp);
console.log("Verified dist/" + archive + " with " + files.size + " files");
