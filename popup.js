const DEFAULT_SITE_SETTINGS = {
  enabled: true,
  detect: {
    visibility: true,
    focus: true,
    clipboard: true,
    keyboard: true,
    contextMenu: true,
    beforeUnload: true
  },
  block: {
    paste: false,
    copy: false,
    cut: false,
    contextMenu: false,
    devtoolsShortcuts: false
  }
};

const DEFAULT_REPORT_SETTINGS = {
  enabled: false,
  url: ""
};

const el = (id) => document.getElementById(id);

const setStatus = (text) => {
  el("status").textContent = text;
};

const getActiveTab = async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
};

const getHostFromUrl = (url) => {
  try {
    return new URL(url).hostname || "";
  } catch {
    return "";
  }
};

const getSiteKey = (host) => `site:${host || "__default"}`;

const deepMerge = (base, extra) => {
  const out = { ...base, ...(extra || {}) };
  out.detect = { ...base.detect, ...((extra && extra.detect) || {}) };
  out.block = { ...base.block, ...((extra && extra.block) || {}) };
  return out;
};

const readSettings = async (host) => {
  const key = getSiteKey(host);
  const stored = await chrome.storage.local.get([key, getSiteKey("__default"), "reporting"]);
  const site = stored[key] || {};
  const fallback = stored[getSiteKey("__default")] || {};
  const reporting = deepMerge(DEFAULT_REPORT_SETTINGS, stored.reporting || {});
  const settings = deepMerge(deepMerge(DEFAULT_SITE_SETTINGS, fallback), site);
  return { key, settings, reporting };
};

const writeSettings = async (key, settings, reporting) => {
  await chrome.storage.local.set({
    [key]: settings,
    reporting
  });
};

const bindStateToUI = (settings, reporting, host) => {
  el("site").textContent = host ? host : "All sites";
  el("enabled").checked = Boolean(settings.enabled);

  el("detect_visibility").checked = Boolean(settings.detect.visibility);
  el("detect_focus").checked = Boolean(settings.detect.focus);
  el("detect_clipboard").checked = Boolean(settings.detect.clipboard);
  el("detect_keyboard").checked = Boolean(settings.detect.keyboard);
  el("detect_contextMenu").checked = Boolean(settings.detect.contextMenu);
  el("detect_beforeUnload").checked = Boolean(settings.detect.beforeUnload);

  el("block_paste").checked = Boolean(settings.block.paste);
  el("block_copy").checked = Boolean(settings.block.copy);
  el("block_cut").checked = Boolean(settings.block.cut);
  el("block_contextMenu").checked = Boolean(settings.block.contextMenu);
  el("block_devtoolsShortcuts").checked = Boolean(settings.block.devtoolsShortcuts);

  el("report_enabled").checked = Boolean(reporting.enabled);
  el("report_url").value = reporting.url || "";
};

const readUIToState = () => {
  return {
    enabled: Boolean(el("enabled").checked),
    detect: {
      visibility: Boolean(el("detect_visibility").checked),
      focus: Boolean(el("detect_focus").checked),
      clipboard: Boolean(el("detect_clipboard").checked),
      keyboard: Boolean(el("detect_keyboard").checked),
      contextMenu: Boolean(el("detect_contextMenu").checked),
      beforeUnload: Boolean(el("detect_beforeUnload").checked)
    },
    block: {
      paste: Boolean(el("block_paste").checked),
      copy: Boolean(el("block_copy").checked),
      cut: Boolean(el("block_cut").checked),
      contextMenu: Boolean(el("block_contextMenu").checked),
      devtoolsShortcuts: Boolean(el("block_devtoolsShortcuts").checked)
    }
  };
};

const readUIToReporting = () => {
  return {
    enabled: Boolean(el("report_enabled").checked),
    url: String(el("report_url").value || "").trim()
  };
};

const reloadTab = async (tabId) => {
  if (!tabId) return;
  try {
    await chrome.tabs.reload(tabId);
  } catch {}
};

const main = async () => {
  const tab = await getActiveTab();
  const host = tab ? getHostFromUrl(tab.url || "") : "";
  const { key, settings, reporting } = await readSettings(host);

  bindStateToUI(settings, reporting, host);
  setStatus("");

  el("save").addEventListener("click", async () => {
    const next = readUIToState();
    const nextReporting = readUIToReporting();

    if (nextReporting.enabled && !nextReporting.url) {
      setStatus("Set a server URL or disable reporting.");
      return;
    }

    await writeSettings(key, next, nextReporting);
    setStatus("Saved. Reloading tab…");
    await reloadTab(tab && tab.id);
    setTimeout(() => setStatus("Saved."), 400);
  });

  el("clear").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "clearLog" });
    setStatus("Local log cleared.");
  });
};

document.addEventListener("DOMContentLoaded", () => {
  main().catch(() => {
    setStatus("Failed to load settings.");
  });
});

