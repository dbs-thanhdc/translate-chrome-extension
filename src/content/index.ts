import type { DomainConfig, InjectConfig } from '../types';

const hostname = location.hostname;
console.log('[Translate] Content script loaded on:', hostname);

const port = chrome.runtime.connect({ name: 'content-ready' });
port.postMessage({ hostname });
port.onMessage.addListener((msg: { type: string; config: DomainConfig }) => {
  if (msg.type === 'INJECT_CONFIG') {
    injectViFont();
    injectScript(msg.config);
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'INJECT_CONFIG') {
    injectViFont();
    injectScript(message.config as DomainConfig);
  }
});

let injected = false;

// Inject Google Fonts hỗ trợ tiếng Việt vào <head>
function injectViFont(): void {
  if (document.getElementById('__translate_vi_font__')) return;

  // Preconnect để tăng tốc load
  const preconnect1 = document.createElement('link');
  preconnect1.rel = 'preconnect';
  preconnect1.href = 'https://fonts.googleapis.com';

  const preconnect2 = document.createElement('link');
  preconnect2.rel = 'preconnect';
  preconnect2.href = 'https://fonts.gstatic.com';
  preconnect2.crossOrigin = 'anonymous';

  // Font: Be Vietnam Pro — thiết kế đặc biệt cho tiếng Việt, hỗ trợ đầy đủ dấu
  const fontLink = document.createElement('link');
  fontLink.id = '__translate_vi_font__';
  fontLink.rel = 'stylesheet';
  fontLink.href =
    'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500;600;700&display=swap';

  // Override font toàn trang bằng CSS injection
  const style = document.createElement('style');
  style.id = '__translate_vi_style__';
  style.textContent = `
    /* i18n Translate Extension — Vietnamese font override */
    *:not(i):not(.icon):not([class*="icon"]):not([class*="fa"]):not([class*="material"]) {
      font-family: 'Be Vietnam Pro', sans-serif !important;
    }
  `;

  const head = document.head || document.documentElement;
  head.appendChild(preconnect1);
  head.appendChild(preconnect2);
  head.appendChild(fontLink);
  head.appendChild(style);
}

function injectScript(config: DomainConfig): void {
  if (injected) return;
  injected = true;

  console.log('[Translate] Injecting script for config:', config.domain);

  const injectConfig: InjectConfig = {
    domain: config.domain,
    jpUrl: config.jpUrl,
    viData: config.viData,
  };

  // Inject script qua src (không bị CSP chặn)
  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('injected.js');

  // Sau khi script load xong, gửi config qua CustomEvent
  script.onload = () => {
    console.log('[Translate] injected.js loaded, dispatching config...');
    document.dispatchEvent(
      new CustomEvent('__translate_init__', {
        detail: injectConfig,
      })
    );
    script.remove();
  };

  document.documentElement.appendChild(script);
}

// Relay missing keys từ injected script lên background
window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  if (event.data?.type !== '__TRANSLATE_MISSING_KEYS__') return;

  chrome.runtime.sendMessage({
    type: 'REPORT_MISSING_KEYS',
    domain: hostname,
    keys: event.data.keys,
  });
});