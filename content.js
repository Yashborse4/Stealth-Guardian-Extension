(() => {
    'use strict';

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

    const sendEvent = (type, data = {}) => {
        try {
            chrome.runtime.sendMessage({
                type: 'event',
                payload: {
                    type,
                    data,
                    url: location.href,
                    ts: Date.now()
                }
            });
        } catch {}
    };

    const getHost = () => {
        try {
            return location.hostname || '';
        } catch {
            return '';
        }
    };

    const getSettings = async () => {
        const host = getHost();
        const key = `site:${host}`;

        const stored = await chrome.storage.local.get([key, 'site:__default']);
        const site = stored[key] || {};
        const fallback = stored['site:__default'] || {};

        return {
            ...DEFAULT_SITE_SETTINGS,
            ...fallback,
            ...site,
            detect: {
                ...DEFAULT_SITE_SETTINGS.detect,
                ...(fallback.detect || {}),
                ...(site.detect || {})
            },
            block: {
                ...DEFAULT_SITE_SETTINGS.block,
                ...(fallback.block || {}),
                ...(site.block || {})
            }
        };
    };

    const shouldRun = (settings) => Boolean(settings?.enabled);

    const installVisibilityHooks = (settings) => {
        if (!settings.detect.visibility) return;
        document.addEventListener('visibilitychange', () => {
            sendEvent('visibilitychange', { hidden: document.hidden, visibilityState: document.visibilityState });
        }, true);
        sendEvent('visibility:init', { hidden: document.hidden, visibilityState: document.visibilityState });
    };

    const installFocusHooks = (settings) => {
        if (!settings.detect.focus) return;
        window.addEventListener('blur', () => sendEvent('blur'), true);
        window.addEventListener('focus', () => sendEvent('focus'), true);
    };

    const installClipboardHooks = (settings) => {
        if (!settings.detect.clipboard && !settings.block.paste && !settings.block.copy && !settings.block.cut) return;

        document.addEventListener('copy', (e) => {
            if (settings.detect.clipboard) sendEvent('copy');
            if (settings.block.copy) e.preventDefault();
        }, true);

        document.addEventListener('cut', (e) => {
            if (settings.detect.clipboard) sendEvent('cut');
            if (settings.block.cut) e.preventDefault();
        }, true);

        document.addEventListener('paste', (e) => {
            if (settings.detect.clipboard) sendEvent('paste');
            if (settings.block.paste) e.preventDefault();
        }, true);
    };

    const isDevtoolsShortcut = (e) => {
        if (e.key === 'F12') return true;
        const key = String(e.key || '').toLowerCase();
        const isCmdOrCtrl = e.ctrlKey || e.metaKey;
        if (!isCmdOrCtrl) return false;
        if (key === 'u' || key === 's') return true;
        if (key === 'i' && e.shiftKey) return true;
        if (key === 'j' && e.shiftKey) return true;
        return false;
    };

    const installKeyboardHooks = (settings) => {
        if (!settings.detect.keyboard && !settings.block.devtoolsShortcuts) return;

        document.addEventListener('keydown', (e) => {
            if (settings.detect.keyboard) {
                const key = String(e.key || '');
                const combo = {
                    key,
                    code: e.code,
                    ctrlKey: Boolean(e.ctrlKey),
                    metaKey: Boolean(e.metaKey),
                    altKey: Boolean(e.altKey),
                    shiftKey: Boolean(e.shiftKey)
                };
                if (e.ctrlKey || e.metaKey || e.key === 'F12') sendEvent('keydown', combo);
            }

            if (settings.block.devtoolsShortcuts && isDevtoolsShortcut(e)) {
                e.preventDefault();
                e.stopImmediatePropagation();
            }
        }, true);
    };

    const installContextMenuHooks = (settings) => {
        if (!settings.detect.contextMenu && !settings.block.contextMenu) return;
        document.addEventListener('contextmenu', (e) => {
            if (settings.detect.contextMenu) sendEvent('contextmenu');
            if (settings.block.contextMenu) {
                e.preventDefault();
                e.stopImmediatePropagation();
            }
        }, true);
    };

    const installBeforeUnloadHooks = (settings) => {
        if (!settings.detect.beforeUnload) return;
        window.addEventListener('beforeunload', () => sendEvent('beforeunload'), true);
        window.addEventListener('pagehide', (e) => sendEvent('pagehide', { persisted: Boolean(e.persisted) }), true);
    };

    const init = async () => {
        const settings = await getSettings();
        if (!shouldRun(settings)) return;

        installVisibilityHooks(settings);
        installFocusHooks(settings);
        installClipboardHooks(settings);
        installKeyboardHooks(settings);
        installContextMenuHooks(settings);
        installBeforeUnloadHooks(settings);
    };

    init();

})();
