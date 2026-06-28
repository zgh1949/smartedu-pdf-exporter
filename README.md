# SmartEdu PDF Exporter

Chrome MV3 extension for `basic.smartedu.cn` PDF.js preview pages.

## Usage

1. Open `chrome://extensions/`.
2. Enable Developer mode.
3. Click Load unpacked and select this folder.
4. Open a SmartEdu PDF preview page.
5. The extension auto-exports once per PDF URL in the current browser session, and the popup can export manually.

The extension does not store or hard-code tokens from HAR files. It exports the PDF data already loaded by the page's PDF.js viewer.
