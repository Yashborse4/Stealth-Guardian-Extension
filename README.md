# Stealth Guardian Extension

Monitors page events with user‑controlled settings and a modern popup UI. Supports consent‑based detection (visibility, focus, clipboard, keyboard, right‑click, page leave) and optional local blocking switches. Can optionally send events to your server.

## Features
- Detects `visibilitychange`, `focus`/`blur`, `copy`/`cut`/`paste`, keyboard shortcuts, `contextmenu`, `beforeunload`/`pagehide`
- Optional blocking: paste, copy, cut, right‑click, common devtools shortcuts
- Per‑site or global settings stored in `chrome.storage`
- Popup UI to toggle detection and blocking; enter reporting endpoint
- Background worker keeps a rolling local event log and posts to server when enabled
- Manifest V3, runs at `document_start`

## Install (Chrome)
- Open `chrome://extensions`
- Toggle `Developer mode` on
- Click `Load unpacked`
- Select the folder `d:\Extension` (or your project directory)
- Click the extension icon to open the popup and configure

## Usage
- In the popup:
  - Use the main switch to enable/disable monitoring for the current site
  - Use “Detect” toggles to log events
  - Use “Block” toggles to prevent actions (optional)
  - Enable reporting and set your server URL to receive JSON events
  - Click “Save” (the active tab reloads)
  - “Clear local log” removes stored events from `chrome.storage.local`

## Reporting Format
Events posted to your endpoint are simple JSON:
```json
{
  "type": "copy",
  "data": {},
  "url": "https://example.com/page",
  "ts": 1734650000000,
  "tabId": 123
}
```

## Files
- `manifest.json`: MV3 manifest with `action` popup and `background` service worker
- `content.js`: Installs detection/blocking hooks based on saved settings
- `background.js`: Stores a rolling log (`eventLog`) and optionally posts to server
- `popup.html` / `popup.css` / `popup.js`: Modern UI to manage settings and reporting

## Permissions
- `storage`: Save per‑site/global settings and local event log
- `tabs`: Identify the active tab for UI and event attribution

## Notes
- This extension is designed for compliant, consent‑based monitoring you control.
- It does not attempt to bypass proctoring or disable site protections.

