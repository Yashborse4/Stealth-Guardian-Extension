const MAX_LOG_ITEMS = 200;

const getReporting = async () => {
  const stored = await chrome.storage.local.get(["reporting"]);
  const reporting = stored.reporting || { enabled: false, url: "" };
  return {
    enabled: Boolean(reporting.enabled),
    url: String(reporting.url || "").trim()
  };
};

const appendLog = async (item) => {
  const stored = await chrome.storage.local.get(["eventLog"]);
  const eventLog = Array.isArray(stored.eventLog) ? stored.eventLog : [];
  eventLog.push(item);
  const trimmed = eventLog.length > MAX_LOG_ITEMS ? eventLog.slice(eventLog.length - MAX_LOG_ITEMS) : eventLog;
  await chrome.storage.local.set({ eventLog: trimmed });
};

const postEvent = async (reporting, item) => {
  if (!reporting.enabled || !reporting.url) return;
  try {
    await fetch(reporting.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(item),
      keepalive: true
    });
  } catch {}
};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const type = message && message.type;

  if (type === "event") {
    const payload = message.payload || {};
    const item = {
      ...payload,
      tabId: sender && sender.tab ? sender.tab.id : undefined
    };

    (async () => {
      await appendLog(item);
      const reporting = await getReporting();
      await postEvent(reporting, item);
    })();

    sendResponse({ ok: true });
    return true;
  }

  if (type === "clearLog") {
    (async () => {
      await chrome.storage.local.set({ eventLog: [] });
    })();
    sendResponse({ ok: true });
    return true;
  }

  sendResponse({ ok: false });
  return false;
});

