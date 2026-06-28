(() => {
  const REQUEST_EVENT = 'smartedu-pdf-exporter-request';
  const RESPONSE_EVENT = 'smartedu-pdf-exporter-response';

  function respond(id, payload) {
    window.dispatchEvent(new CustomEvent(RESPONSE_EVENT, { detail: { id, ...payload } }));
  }

  function getPdfDocument() {
    return window.PDFViewerApplication?.pdfDocument || null;
  }

  async function handleCheck(id) {
    const pdfDocument = getPdfDocument();
    if (!pdfDocument) {
      respond(id, { ok: false, message: 'PDF 仍在加载中，请稍后重试。' });
      return;
    }
    respond(id, { ok: true, pages: pdfDocument.numPages || 0 });
  }

  function downloadPdf(data, filename) {
    const blob = new Blob([data], { type: 'application/pdf' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename || 'smartedu.pdf';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
  }

  async function handleExport(id, filename) {
    const pdfDocument = getPdfDocument();
    if (!pdfDocument?.getData) {
      respond(id, { ok: false, message: 'PDF 仍在加载中，请稍后重试。' });
      return;
    }

    try {
      const data = await pdfDocument.getData();
      downloadPdf(data, filename);
      respond(id, { ok: true });
    } catch (error) {
      respond(id, { ok: false, message: error?.message || '读取 PDF 数据失败。' });
    }
  }

  window.addEventListener(REQUEST_EVENT, event => {
    const { id, action, filename } = event.detail || {};
    if (!id) {
      return;
    }

    if (action === 'check') {
      handleCheck(id);
      return;
    }

    if (action === 'export') {
      handleExport(id, filename);
      return;
    }

    respond(id, { ok: false, message: '未知操作。' });
  });
})();
