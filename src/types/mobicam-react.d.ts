import * as React from 'react';
import type {
  ParsedQrUrl,
  ParsedScanResult,
  QrInvalidEvent,
  QrScanEvent,
  QrScannerErrorEvent,
} from './mobicam-core';

export type {
  ParsedQrUrl,
  ParsedScanResult,
  QrInvalidEvent,
  QrScanEvent,
  QrScannerErrorEvent,
};

export declare function parseQrUrl(rawText: string): ParsedQrUrl | null;
export declare function isHttpUrl(rawText: string): boolean;
export declare function parseScanResult(rawText: string): ParsedScanResult;

export interface QrScannerProps {
  autoStart?: boolean;
  urlOnly?: boolean;
  soundOnScan?: boolean;
  vibrateOnScan?: boolean;
  lang?: 'el' | 'en';
  cooldownMs?: number;
  stopOnScan?: boolean;
  pauseOnScan?: boolean;
  wasmPath?: string;
  preventConsecutive?: boolean;
  showLaser?: boolean;
  showActionBar?: boolean;
  fillContainer?: boolean;
  className?: string;
  onScan?: (event: QrScanEvent) => void;
  onInvalidQr?: (event: QrInvalidEvent) => void;
  onError?: (event: QrScannerErrorEvent) => void;
  onStatusChange?: (isScanning: boolean) => void;
  onPausedChange?: (isPaused: boolean) => void;
}

export interface QrScannerHandle {
  startScanning: () => Promise<void> | void;
  stopScanning: () => Promise<void> | void;
  pauseScanning: () => void;
  resumeScanning: (opts?: { keepDedupe?: boolean }) => void;
  resetDedupe: () => void;
  toggleTorch: () => Promise<void> | void;
  cycleCamera: () => Promise<void> | void;
  triggerFileUpload: () => void;
}

export declare const QrScanner: React.ForwardRefExoticComponent<
  QrScannerProps & React.RefAttributes<QrScannerHandle>
>;

export default QrScanner;
