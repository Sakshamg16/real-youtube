// Only these reviewed paths belong in a release. A new manifest entry must
// never silently add a local config file or another dependency to the ZIP.
import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const runtime = new Set([
  "manifest.json", "settings.js",
  "content/page.js", "content/page.css", "content/thumbnails.js", "content/titles.js",
  "popup/popup.html", "popup/popup.js", "popup/popup.css", "popup/landscape.svg",
  "icons/mark.svg", "icons/16.png", "icons/32.png", "icons/48.png", "icons/128.png",
]);

function readSource(name) {
  const path = join(root, name);
  // realpath also catches links in parent directories.
  if (!lstatSync(path).isFile() || realpathSync(path) !== path) {
    throw new Error("Expected a regular file with no symlinks: " + name);
  }
  return readFileSync(path);
}

const files = new Map([["LICENSE", readSource("LICENSE")]]);
for (const name of runtime) files.set(name, readSource("extension/" + name));
const manifest = JSON.parse(files.get("manifest.json"));
if (!/^\d+(\.\d+){0,3}$/.test(manifest.version)) throw new Error("Invalid version");
for (const name of [
  ...Object.values(manifest.icons), ...Object.values(manifest.action.default_icon),
  ...manifest.content_scripts.flatMap(script => [...script.js, ...script.css]),
  manifest.action.default_popup,
]) {
  if (!runtime.has(name)) throw new Error("Unapproved release file: " + name);
}

const dist = join(root, "dist");
mkdirSync(dist, { recursive: true });
if (!lstatSync(dist).isDirectory()) throw new Error("Expected a directory at dist");
const temp = mkdtempSync(join(dist, "build-"));
try {
  // Zip the exact bytes we checked, even if the working tree changes mid-build.
  for (const [name, content] of files) {
    const file = join(temp, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  const archive = "real-youtube-" + manifest.version + ".zip";
  const path = join(temp, archive);
  execFileSync("zip", ["-Xq", path, ...files.keys()], { cwd: temp });
  execFileSync("unzip", ["-tq", path]);
  renameSync(path, join(dist, archive));
  console.log("Verified dist/" + archive + " with " + files.size + " files");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
