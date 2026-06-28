const statusEl = document.getElementById('status');
const exportButton = document.getElementById('export');

function setStatus(message) {
  statusEl.textContent = message;
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function sendToActiveTab(message) {
  const tab = await getActiveTab();
  if (!tab?.id || !tab.url?.startsWith('https://basic.smartedu.cn/')) {
    throw new Error('请先打开 basic.smartedu.cn 的 PDF 预览页。');
  }
  return chrome.tabs.sendMessage(tab.id, message);
}

async function refreshStatus() {
  try {
    const response = await sendToActiveTab({ type: 'CHECK_PDF' });
    if (response?.ready) {
      setStatus(`已检测到 PDF：${response.filename}`);
      exportButton.disabled = false;
      return;
    }
    setStatus(response?.message || '未检测到可导出的 PDF。');
    exportButton.disabled = true;
  } catch (error) {
    setStatus(error.message);
    exportButton.disabled = true;
  }
}

exportButton.addEventListener('click', async () => {
  exportButton.disabled = true;
  setStatus('正在导出...');
  try {
    const response = await sendToActiveTab({ type: 'EXPORT_PDF' });
    if (!response?.ok) {
      throw new Error(response?.message || '导出失败。');
    }
    setStatus(`已开始下载：${response.filename}`);
  } catch (error) {
    setStatus(error.message);
  } finally {
    exportButton.disabled = false;
  }
});

refreshStatus();
