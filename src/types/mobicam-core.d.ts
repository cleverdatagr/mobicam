export interface ParsedQrUrl {
  isUrl: true;
  type: 'url';
  url: string;
  raw: string;
  protocol: string;
  origin: string;
  hostname: string;
  port: string;
  pathname: string;
  search: string;
  query: Record<string, string>;
  hash: string;
}

export interface ParsedTextResult {
  isUrl: false;
  type: 'text';
  url: null;
  text: string;
  raw: string;
}

export type ParsedScanResult = ParsedQrUrl | ParsedTextResult;

export interface QrScanEvent {
  url: string | null;
  text: string;
  isUrl: boolean;
  parsedUrl: ParsedQrUrl | null;
  parsed: ParsedScanResult;
  format: 'QR_CODE';
  source: 'camera' | 'file';
  timestamp: string;
  result?: unknown;
}

export interface QrInvalidEvent {
  text: string;
  source: 'camera' | 'file';
  timestamp: string;
}

export interface QrScannerErrorEvent {
  name: string;
  message: string;
  raw: unknown;
}

export declare function parseQrUrl(rawText: string): ParsedQrUrl | null;
export declare function isHttpUrl(rawText: string): boolean;
export declare function parseScanResult(rawText: string): ParsedScanResult;
export declare function configureZXingWasmPath(basePath: string): void;
export declare function createQrScannerEngine(config?: Record<string, unknown>): {
  getState: () => Record<string, unknown>;
  attachVideo: (el: HTMLVideoElement | null) => void;
  updateConfig: (next: Record<string, unknown>) => void;
  startScanning: () => Promise<void>;
  stopScanning: () => Promise<void>;
  pauseScanning: () => void;
  resumeScanning: (opts?: { keepDedupe?: boolean }) => void;
  resetDedupe: () => void;
  toggleTorch: () => Promise<void>;
  cycleCamera: () => Promise<void>;
  applyZoom: (val: number) => Promise<void>;
  triggerActiveRefocus: () => Promise<void>;
  decodeImageFile: (file: File) => Promise<boolean>;
  clearError: () => void;
  destroy: () => Promise<void>;
};
