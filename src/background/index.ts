import { StorageHelper } from '../shared/storage';
import type { MessageType, BackgroundResponse, DomainConfig } from '../types';

// Handle messages from popup
chrome.runtime.onMessage.addListener(
  (message: MessageType, _sender, sendResponse: (r: BackgroundResponse) => void) => {
    handleMessage(message).then(sendResponse).catch((err) => {
      sendResponse({ success: false, error: String(err) });
    });
    return true; // keep channel open for async response
  }
);

async function handleMessage(message: MessageType): Promise<BackgroundResponse> {
  switch (message.type) {
    case 'SAVE_CONFIG': {
      await StorageHelper.saveConfig(message.payload);
      return { success: true };
    }
    case 'DELETE_CONFIG': {
      await StorageHelper.deleteConfig(message.domain);
      return { success: true };
    }
    case 'GET_ALL_CONFIGS': {
      const data = await StorageHelper.getAllConfigs();
      return { success: true, data };
    }
    case 'UPDATE_MISSING_KEYS': {
      await StorageHelper.updateMissingKeys(message.domain, message.keys);
      return { success: true };
    }
    default:
      return { success: false, error: 'Unknown message type' };
  }
}

// When a tab finishes loading, push config to content script
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab.url) return;

  let hostname: string;
  try {
    hostname = new URL(tab.url).hostname;
  } catch {
    return;
  }

  const config = await StorageHelper.getConfig(hostname);
  console.log('[Translate BG] Tab updated:', hostname, '→ config found:', !!config);
  if (!config || !config.enabled) return;

  try {
    console.log('[Translate BG] Sending config to tab:', tabId);
    await chrome.tabs.sendMessage(tabId, { type: 'INJECT_CONFIG', config });
  } catch {
    // Tab may not have content script (e.g. chrome:// pages)
  }
});

// Also push config when content script first connects (page reload race condition)
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'content-ready') return;

  port.onMessage.addListener(async (msg: { hostname: string }) => {
    const config = await StorageHelper.getConfig(msg.hostname);
    if (config && config.enabled) {
      port.postMessage({ type: 'INJECT_CONFIG', config });
    }
  });
});

// Listen for missing keys reported from injected script via content script
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'REPORT_MISSING_KEYS') {
    StorageHelper.updateMissingKeys(message.domain, message.keys)
      .then(() => sendResponse({ success: true }))
      .catch(() => sendResponse({ success: false }));
    return true;
  }
});
