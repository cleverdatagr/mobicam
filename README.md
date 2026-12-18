# MobiCam (`v4.0.0`)

Zero-business-logic **Vue 2** QR-code URL camera scanner component optimized for reading dense QR codes on printed documents (A4, thermal labels, waybills).

## Features

- **QR-Only Dual-Resolution Pipeline:** Combines native GPU `BarcodeDetector` (Google ML Kit on Android) with `zxing-wasm` (C++ WebAssembly on iOS/desktop), alternating full-frame and 1:1 native-sensor center crops so tiny document QRs decode without downscaling blur while adjacent 1D barcodes are ignored.
- **Document Hardware Controls:** Camera 0 main-sensor auto-selection, active autofocus sweeps, tap-to-focus, `-1.0 EV` anti-glare torch compensation on white/glossy paper, pinch-to-zoom, and image-file upload fallback.
- **Domain-Agnostic Contract:** Inspects generic `http`/`https` URL structure only and emits clean Vue events for the host application to handle.

## Installation (Vue 2 / Laravel Mix)

```bash
npm install github:cleverdatagr/mobicam#v4.0.0
```

In `webpack.mix.js` (optional self-hosted WASM binary so no external CDN is required):

```js
mix.copy('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm', 'public/js/wasm');
```

## Usage

```vue
<template>
  <QrScanner
    ref="scanner"
    :auto-start="true"
    :url-only="true"
    :stop-on-scan="true"
    wasm-path="/js/wasm"
    lang="el"
    @scan="onQrScanned"
    @invalid-qr="onInvalidQr"
    @error="onScannerError"
  />
</template>

<script>
import { QrScanner } from 'mobicam';
import 'mobicam/style.css';

export default {
  components: { QrScanner },
  methods: {
    onQrScanned(event) {
      // event: { url, text, isUrl, parsedUrl: { protocol, origin, hostname, pathname, query, hash }, format: 'QR_CODE', source: 'camera' | 'file', timestamp }
      console.log('Scanned QR URL:', event.url, event.parsedUrl);
    },
    onInvalidQr(event) {
      console.warn('Non-URL QR ignored:', event.text);
    },
    onScannerError(err) {
      console.error('Scanner error:', err.message);
    }
  }
};
</script>
```
