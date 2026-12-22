const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const preferences = document.querySelector("#preferences");
const statusText = document.querySelector("#status");
const inputs = document.querySelectorAll("input");
const reset = document.querySelector("#reset");

function selectTab(active) {
  for (const tab of tabs) {
    const selected = tab === active;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
  }
}

for (const tab of tabs) {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[1] :
      tabs.find(other => other !== tab);
    selectTab(next);
    next.focus();
  });
}

function render(settings) {
  for (const input of inputs) {
    input.checked = input.name === "frame" ? input.value === settings.frame : settings[input.name];
  }
  document.querySelector("#power").textContent = settings.enabled ? "On" : "Off";
  preferences.disabled = !settings.enabled;
  statusText.classList.remove("error");
  statusText.textContent = settings.enabled ? "Saved on this device" : "Off · preferences kept";
}

function showError() {
  statusText.classList.add("error");
  statusText.textContent = "Storage unavailable. Reopen to retry.";
}

document.addEventListener("change", event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !Object.hasOwn(Settings.defaults, input.name)) return;
  const value = input.name === "frame" ? input.value : input.checked;
  chrome.storage.local.set({ [input.name]: value }).catch(showError);
});

// Reset is reversible until the popup closes. A second click restores the
// snapshot without a modal or a permanent copy of the previous settings.
let beforeReset;
reset.addEventListener("click", async () => {
  try {
    if (beforeReset) {
      await chrome.storage.local.set(beforeReset);
      beforeReset = null;
    } else {
      beforeReset = Settings.parse(await chrome.storage.local.get(Settings.defaults));
      await chrome.storage.local.set(Settings.defaults);
    }
    reset.querySelector("span").textContent = beforeReset ? "Undo reset" : "Reset";
    reset.setAttribute("aria-label", beforeReset ? "Undo reset" : "Reset all preferences");
  } catch {
    showError();
  }
});

Settings.watch(render).catch(showError);
