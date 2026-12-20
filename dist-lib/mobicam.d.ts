import type { ParsedQrUrl, ParsedScanResult } from './mobicam-core';

export declare const QrScanner: any;
export declare const BarcodeScanner: any;
export declare function parseQrUrl(rawText: string): ParsedQrUrl | null;
export declare function isHttpUrl(rawText: string): boolean;
export declare function parseScanResult(rawText: string): ParsedScanResult;
export declare function install(Vue: any): void;
export default QrScanner;
