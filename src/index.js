import BarcodeScanner from './components/BarcodeScanner.vue';
import { parseQrUrl, isHttpUrl, parseScanResult } from './utils/parser.js';

const QrScanner = BarcodeScanner;

function install(Vue) {
  Vue.component('QrScanner', QrScanner);
  Vue.component('BarcodeScanner', BarcodeScanner);
}

export {
  QrScanner,
  BarcodeScanner,
  parseQrUrl,
  isHttpUrl,
  parseScanResult,
  install
};

export default QrScanner;
