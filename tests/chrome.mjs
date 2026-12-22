import { chromium } from "playwright-core";
import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const folder = realpathSync(fileURLToPath(new URL("../extension", import.meta.url)));
// Chrome derives an unpacked extension's ID from the canonical folder path.
// This lets us open the actual popup without adding a test-only background worker.
const id = createHash("sha256").update(folder).digest("hex").slice(0, 32)
  .replace(/./g, c => "abcdefghijklmnop"[parseInt(c, 16)]);
export const popupURL = `chrome-extension://${id}/popup/popup.html`;

export function launch() {
  return chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    chromiumSandbox: true,
    args: ["--disable-extensions-except=" + folder, "--load-extension=" + folder],
  });
}
