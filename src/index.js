import BarcodeScanner from './components/BarcodeScanner.vue';
import { parseScanResult, parseAadeDeliveryUrl } from './utils/parser.js';
import { exportToCSV, exportToJSON, exportToTXT } from './utils/export.js';

function install(Vue) {
  Vue.component('BarcodeScanner', BarcodeScanner);
}

export {
  BarcodeScanner,
  parseScanResult,
  parseAadeDeliveryUrl,
  exportToCSV,
  exportToJSON,
  exportToTXT,
  install
};

export default BarcodeScanner;
