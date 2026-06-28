const BRIDGE_ID = 'smartedu-pdf-exporter-bridge';
const RESPONSE_EVENT = 'smartedu-pdf-exporter-response';
const REQUEST_EVENT = 'smartedu-pdf-exporter-request';
const AUTO_EXPORT_KEY_PREFIX = 'smartedu-auto-exported:';

function injectBridge() {
  if (document.getElementById(BRIDGE_ID)) {
    return;
  }

  const script = document.createElement('script');
  script.id = BRIDGE_ID;
  script.src = chrome.runtime.getURL('page-bridge.js');
  script.onload = () => script.remove();
  (document.documentElement || document.head).appendChild(script);
}

function getPdfUrl(pageUrl = location.href) {
  try {
    const parsed = new URL(pageUrl);
    const file = parsed.searchParams.get('file');
    return file || (parsed.pathname.toLowerCase().endsWith('.pdf') ? parsed.href : '');
  } catch {
    return '';
  }
}

function getFilenameFromUrl(url) {
  try {
    const pdfUrl = getPdfUrl(url) || url;
    const pathname = new URL(pdfUrl).pathname;
    const name = decodeURIComponent(pathname.split('/').filter(Boolean).pop() || 'smartedu.pdf');
    return name.toLowerCase().endsWith('.pdf') ? name : `${name}.pdf`;
  } catch {
    return 'smartedu.pdf';
  }
}

function isViewerPage() {
  return location.href.includes('/pdfjs/') && Boolean(getPdfUrl());
}

function requestPagePdf(action, payload = {}) {
  injectBridge();

  return new Promise(resolve => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const timeout = setTimeout(() => {
      window.removeEventListener(RESPONSE_EVENT, onResponse);
      resolve({ ok: false, message: '页面未返回 PDF 数据。' });
    }, 30000);

    function onResponse(event) {
      if (event.detail?.id !== id) {
        return;
      }
      clearTimeout(timeout);
      window.removeEventListener(RESPONSE_EVENT, onResponse);
      resolve(event.detail);
    }

    window.addEventListener(RESPONSE_EVENT, onResponse);
    window.dispatchEvent(new CustomEvent(REQUEST_EVENT, { detail: { id, action, ...payload } }));
  });
}

async function checkPdf() {
  const filename = getFilenameFromUrl(location.href);
  if (!isViewerPage()) {
    return { ready: false, message: '当前页面不是 PDF.js 预览页。' };
  }

  const response = await requestPagePdf('check');
  if (response?.ok) {
    return { ready: true, filename, pages: response.pages || 0 };
  }
  return { ready: false, message: response?.message || 'PDF 仍在加载中。' };
}

async function exportPdf() {
  const filename = getFilenameFromUrl(location.href);
  const response = await requestPagePdf('export', { filename });
  if (!response?.ok) {
    return { ok: false, message: response?.message || '未获取到 PDF 数据。' };
  }

  return { ok: true, filename };
}

async function autoExportOnce() {
  if (!isViewerPage()) {
    return;
  }

  const pdfUrl = getPdfUrl();
  const storageKey = `${AUTO_EXPORT_KEY_PREFIX}${pdfUrl}`;
  const stored = await chrome.storage.session.get(storageKey);
  if (stored[storageKey]) {
    return;
  }

  for (let attempt = 0; attempt < 60; attempt += 1) {
    const status = await checkPdf();
    if (status.ready) {
      await chrome.storage.session.set({ [storageKey]: true });
      const exported = await exportPdf();
      await chrome.runtime.sendMessage({ type: exported.ok ? 'AUTO_EXPORT_DONE' : 'AUTO_EXPORT_FAILED' });
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  await chrome.runtime.sendMessage({ type: 'AUTO_EXPORT_FAILED' });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'CHECK_PDF') {
    checkPdf().then(sendResponse);
    return true;
  }

  if (message?.type === 'EXPORT_PDF') {
    exportPdf().then(sendResponse);
    return true;
  }

  return false;
});

injectBridge();
autoExportOnce();
