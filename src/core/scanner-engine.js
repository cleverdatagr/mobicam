import { readBarcodesFromImageData, setZXingModuleOverrides } from 'zxing-wasm/reader';
import { parseQrUrl, parseScanResult } from '../utils/parser.js';

export const ZXING_QR_OPTIONS = {
  formats: ['QRCode'],
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  tryDownscale: true,
  maxNumberOfSymbols: 1,
};

export function configureZXingWasmPath(basePath) {
  if (!basePath) return;
  const normalized = basePath.endsWith('/') ? basePath : `${basePath}/`;
  setZXingModuleOverrides({
    locateFile: (fileName) => `${normalized}${fileName}`,
  });
}

export function findCameraZero(cameras) {
  if (!cameras || cameras.length === 0) return null;

  const cam0 = cameras.find((c) => {
    const l = (c.label || '').toLowerCase();
    if (l.includes('0.5') || l.includes('0.6') || l.includes('front') || l.includes('selfie')) return false;
    return (
      l.includes('camera2 0') ||
      l.includes('camera 0') ||
      l.includes('cam 0') ||
      l.includes('rear 0') ||
      l.includes('back 0') ||
      l.includes('facing back 0') ||
      l.includes('id 0') ||
      /\b0\b/.test(l)
    );
  });
  if (cam0) return cam0;

  const mainCam = cameras.find((c) => {
    const l = (c.label || '').toLowerCase();
    if (
      l.includes('ultra') ||
      l.includes('0.5') ||
      l.includes('0.6') ||
      l.includes('tele') ||
      l.includes('depth') ||
      l.includes('macro') ||
      l.includes('front')
    ) {
      return false;
    }
    return l.includes('main') || l.includes('primary') || l.includes('wide') || l.includes('back') || l.includes('rear');
  });
  return mainCam || cameras[0];
}

export async function createNativeQrDetector() {
  if (typeof window === 'undefined' || !('BarcodeDetector' in window)) {
    return null;
  }
  try {
    const supported = await window.BarcodeDetector.getSupportedFormats();
    if (Array.isArray(supported) && supported.includes('qr_code')) {
      return new window.BarcodeDetector({ formats: ['qr_code'] });
    }
    return null;
  } catch (_) {
    try {
      return new window.BarcodeDetector({ formats: ['qr_code'] });
    } catch (__) {
      return null;
    }
  }
}

/**
 * Framework-agnostic QR URL camera scanner engine.
 * Zero business logic — handles camera stream, anti-glare torch, zoom, autofocus,
 * dual-pass 20fps BarcodeDetector + ZXing-C++ WASM decoding, and image file decoding.
 */
export function createQrScannerEngine(initialConfig = {}) {
  const cfg = {
    urlOnly: true,
    soundOnScan: true,
    vibrateOnScan: true,
    lang: 'el',
    cooldownMs: 2000,
    stopOnScan: false,
    pauseOnScan: false,
    wasmPath: '',
    preventConsecutive: true,
    onStateChange: null,
    onScan: null,
    onInvalidQr: null,
    onError: null,
    onStatusChange: null,
    onPausedChange: null,
    ...initialConfig,
  };

  if (cfg.wasmPath) {
    configureZXingWasmPath(cfg.wasmPath);
  }

  let videoEl = null;
  let mediaStream = null;
  let nativeDetector = null;
  let scanInterval = null;
  let startTimer = null;
  let refocusTimers = [];
  let flashTimer = null;
  let boxTimer = null;
  let toastTimer = null;
  let audioCtx = null;
  let cropCanvas = null;
  let cropCtx = null;
  let isDetecting = false;
  let frameTick = 0;
  let wasmTick = 0;
  let healthTick = 0;
  let pausedStuckCount = 0;
  let frozenTimeCount = 0;
  let lastHealthVideoTime = -1;
  let wakeTimer = null;
  let suspendedByVisibility = false;
  let suspendedWhilePaused = false;
  let activeTrackCleanup = null;
  let lastConfirmedText = '';
  let lastDuplicateToastAt = 0;
  let lastInvalidToastAt = 0;
  let recentScans = {};
  let destroyed = false;

  const state = {
    isScanning: false,
    isInitializing: false,
    isScanPaused: false,
    isTorchOn: false,
    hasTorch: false,
    cameras: [],
    selectedCameraId: null,
    normalCameraId: null,
    macroCameraId: null,
    hasMacroCamera: false,
    isMacroMode: false,
    currentZoom: 1,
    minZoom: 1,
    maxZoom: 1,
    digitalZoomFallback: 1,
    videoResolution: '',
    isNativeDetectorAvailable: false,
    scanFlashActive: false,
    detectedBox: null,
    toast: null,
    errorMessage: '',
  };

  function notify() {
    if (!destroyed && typeof cfg.onStateChange === 'function') {
      cfg.onStateChange({ ...state });
    }
  }

  function showToast(message, type = 'info', duration = 2200) {
    state.toast = { message, type };
    notify();
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      state.toast = null;
      notify();
    }, duration);
  }

  function formatError(err) {
    if (typeof err === 'string') return err;
    if (!err) return cfg.lang === 'el' ? 'Αποτυχία εκκίνησης κάμερας.' : 'Failed to start camera.';
    if (err.name === 'NotAllowedError' || (err.message && err.message.includes('Permission'))) {
      return cfg.lang === 'el'
        ? 'Η πρόσβαση στην κάμερα απορρίφθηκε. Επιτρέψτε την κάμερα στις ρυθμίσεις του browser.'
        : 'Camera permission denied. Please allow camera access in browser settings.';
    }
    if (err.name === 'NotFoundError') {
      return cfg.lang === 'el' ? 'Δεν βρέθηκε κάμερα στη συσκευή.' : 'No camera found on this device.';
    }
    if (err.name === 'NotReadableError') {
      return cfg.lang === 'el' ? 'Η κάμερα χρησιμοποιείται ήδη από άλλη εφαρμογή.' : 'Camera is already in use by another app.';
    }
    return err.message || 'Failed to start camera.';
  }

  function emitError(err, customMsg) {
    const message = customMsg || formatError(err);
    state.errorMessage = message;
    notify();
    if (typeof cfg.onError === 'function') {
      cfg.onError({ name: (err && err.name) || 'ScannerError', message, raw: err || null });
    }
  }

  function clearError() {
    state.errorMessage = '';
    notify();
  }

  function clearTimers() {
    if (startTimer) { clearTimeout(startTimer); startTimer = null; }
    if (wakeTimer) { clearTimeout(wakeTimer); wakeTimer = null; }
    if (refocusTimers.length > 0) { refocusTimers.forEach((t) => clearTimeout(t)); refocusTimers = []; }
    if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
    if (boxTimer) { clearTimeout(boxTimer); boxTimer = null; }
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  }

  function resetDedupe() {
    lastConfirmedText = '';
    lastDuplicateToastAt = 0;
    lastInvalidToastAt = 0;
    recentScans = {};
  }

  function getActiveTrack() {
    const stream = mediaStream || (videoEl && videoEl.srcObject);
    return stream && stream.getVideoTracks ? stream.getVideoTracks()[0] || null : null;
  }

  function isStreamHealthy() {
    const track = getActiveTrack();
    if (!mediaStream || mediaStream.active === false) return false;
    if (!track || track.readyState === 'ended' || track.enabled === false) return false;
    return true;
  }

  function detachTrackListeners() {
    if (activeTrackCleanup) {
      try { activeTrackCleanup(); } catch (_) {}
      activeTrackCleanup = null;
    }
  }

  function scheduleWakeRestart(restorePaused = false) {
    if (destroyed) return;
    if (wakeTimer) clearTimeout(wakeTimer);
    // Give mobile OS camera HAL ~240ms to release FaceID / lock-screen camera hardware
    wakeTimer = setTimeout(async () => {
      wakeTimer = null;
      if (destroyed) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (state.isScanning && isStreamHealthy()) return;

      const ok = await startScanning({ silentOnFail: true, retryOnBusy: true });
      if (ok && restorePaused) {
        pauseScanning();
      }
    }, 240);
  }

  async function handleUnexpectedStreamDeath() {
    if (destroyed) return;
    const wasPaused = state.isScanPaused;
    const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
    if (isHidden) {
      suspendedByVisibility = true;
      suspendedWhilePaused = wasPaused;
      await stopScanning({ internalSuspend: true });
      return;
    }
    await stopScanning({ internalSuspend: true });
    scheduleWakeRestart(wasPaused);
  }

  async function enumerateRearCameras() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      return false;
    }
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const videos = all
        .filter((d) => d.kind === 'videoinput')
        .map((d) => ({ id: d.deviceId, label: d.label || '' }));
      if (videos.length === 0 || videos.every((d) => !d.label)) {
        return false;
      }
      const rear = videos.filter((d) => {
        const l = d.label.toLowerCase();
        const explicitRear = l.includes('facing back') || l.includes('rear');
        const isFront =
          !explicitRear &&
          (l.includes('front') ||
            l.includes('user') ||
            l.includes('selfie') ||
            l.includes('μπροστά') ||
            l.includes('face') ||
            l.includes('camera2 1') ||
            l.includes('forward'));
        return !isFront;
      });
      state.cameras = rear.length > 0 ? rear : videos;
      const cam0 = findCameraZero(state.cameras);
      state.normalCameraId = cam0 ? cam0.id : state.cameras[0].id;
      const macro = state.cameras.find((c) => /\bmacro\b|\bclose\b/i.test(c.label || ''));
      state.macroCameraId = macro ? macro.id : null;
      state.hasMacroCamera = Boolean(macro);
      if (!state.selectedCameraId || !state.cameras.some((c) => c.id === state.selectedCameraId)) {
        state.selectedCameraId = state.normalCameraId;
      }
      state.isMacroMode = Boolean(state.macroCameraId && state.selectedCameraId === state.macroCameraId);
      notify();
      return true;
    } catch (_) {
      return false;
    }
  }

  function buildConstraints(deviceId = null) {
    const video = {
      width: { ideal: 1920, max: 3840 },
      height: { ideal: 1080, max: 2160 },
    };
    if (deviceId) {
      video.deviceId = { exact: deviceId };
    } else {
      video.facingMode = { ideal: 'environment' };
    }
    return { video, audio: false };
  }

  async function syncTrackConstraints(extra = {}) {
    const track = getActiveTrack();
    if (!track) return false;
    const caps = (track.getCapabilities && track.getCapabilities()) || {};
    const adv = {
      torch: Boolean(state.isTorchOn),
      focusMode: 'continuous',
      exposureMode: 'continuous',
      whiteBalanceMode: 'continuous',
    };
    if (caps.zoom && state.currentZoom !== 1) {
      const minZ = caps.zoom.min || 1;
      const maxZ = caps.zoom.max || 1;
      adv.zoom = Math.max(minZ, Math.min(state.currentZoom, maxZ));
    }
    if (caps.exposureCompensation) {
      if (state.isTorchOn) {
        const minEV = caps.exposureCompensation.min !== undefined ? caps.exposureCompensation.min : -2;
        adv.exposureCompensation = Math.max(minEV, -1.0);
      } else {
        adv.exposureCompensation = 0;
      }
    }
    Object.assign(adv, extra);
    try {
      await track.applyConstraints({ advanced: [adv] });
      return true;
    } catch (_) {}
    try {
      await track.applyConstraints({ advanced: [{ torch: Boolean(state.isTorchOn) }] });
      return true;
    } catch (_) {}
    return false;
  }

  async function triggerActiveRefocus() {
    const track = getActiveTrack();
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ focusMode: 'single-shot' }] });
    } catch (_) {}
    const t = setTimeout(() => {
      if (state.isScanning) syncTrackConstraints();
    }, 150);
    refocusTimers.push(t);
  }

  function checkHardwareCapabilities() {
    try {
      const track = getActiveTrack();
      const caps = (track && track.getCapabilities ? track.getCapabilities() : null) || {};
      state.hasTorch = caps.torch !== undefined ? Boolean(caps.torch) : false;
      if (caps.zoom) {
        state.minZoom = caps.zoom.min || 1;
        state.maxZoom = Math.min(caps.zoom.max || 1, 5);
        state.currentZoom = 1 >= state.minZoom && 1 <= state.maxZoom ? 1 : state.minZoom;
      }
    } catch (_) {
      state.hasTorch = false;
      state.maxZoom = 1;
    }
    notify();
  }

  function playSuccessBeep() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(950, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
    } catch (_) {}
  }

  function handleScanSuccess(decodedText, rawMeta = null, { source = 'camera', bypassCooldown = false } = {}) {
    if (!decodedText || typeof decodedText !== 'string') return false;
    const trimmed = decodedText.trim();
    if (!trimmed) return false;
    if (!bypassCooldown && state.isScanPaused) return false;

    const now = Date.now();
    const parsedUrl = parseQrUrl(trimmed);

    if (cfg.urlOnly && !parsedUrl) {
      if (typeof cfg.onInvalidQr === 'function') {
        cfg.onInvalidQr({ text: trimmed, source, timestamp: new Date().toISOString() });
      }
      if (source === 'file') {
        emitError(
          null,
          cfg.lang === 'el'
            ? 'Ο κωδικός QR στην εικόνα δεν περιέχει έγκυρο σύνδεσμο (http/https URL).'
            : 'The QR code in this image does not contain a valid http/https URL.'
        );
      } else if (now - lastInvalidToastAt > 2500) {
        lastInvalidToastAt = now;
        showToast(
          cfg.lang === 'el' ? '⚠️ Το QR δεν είναι σύνδεσμος URL' : '⚠️ QR code is not a valid URL',
          'warning',
          1800
        );
      }
      return false;
    }

    if (!bypassCooldown && cfg.preventConsecutive && lastConfirmedText === trimmed) {
      if (now - lastDuplicateToastAt > 2500) {
        lastDuplicateToastAt = now;
        showToast(
          cfg.lang === 'el' ? '✓ Ήδη σαρώθηκε (σαρώστε επόμενο QR)' : '✓ Already scanned (scan next QR)',
          'info',
          1500
        );
      }
      return false;
    }

    if (!bypassCooldown && cfg.cooldownMs > 0) {
      Object.keys(recentScans).forEach((k) => {
        if (now - recentScans[k] >= cfg.cooldownMs) delete recentScans[k];
      });
      if (recentScans[trimmed] && now - recentScans[trimmed] < cfg.cooldownMs) {
        recentScans[trimmed] = now;
        return false;
      }
      recentScans[trimmed] = now;
    }

    lastConfirmedText = trimmed;
    state.scanFlashActive = true;
    notify();
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      state.scanFlashActive = false;
      notify();
    }, 250);

    if (cfg.soundOnScan) playSuccessBeep();
    if (cfg.vibrateOnScan && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(80); } catch (_) {}
    }

    const parsed = parsedUrl || parseScanResult(trimmed);
    const payload = {
      url: parsedUrl ? parsedUrl.url : null,
      text: trimmed,
      isUrl: Boolean(parsedUrl),
      parsedUrl: parsedUrl || null,
      parsed,
      format: 'QR_CODE',
      source,
      timestamp: new Date().toISOString(),
      result: rawMeta,
    };

    if (typeof cfg.onScan === 'function') {
      cfg.onScan(payload);
    }

    if (cfg.stopOnScan && state.isScanning) {
      stopScanning();
    } else if (cfg.pauseOnScan && state.isScanning) {
      pauseScanning();
    }

    return true;
  }

  function startQrLoop() {
    if (!state.isScanning) return;
    if (scanInterval) clearInterval(scanInterval);
    healthTick = 0;
    pausedStuckCount = 0;
    frozenTimeCount = 0;
    lastHealthVideoTime = -1;

    scanInterval = setInterval(async () => {
      if (!state.isScanning || destroyed) return;

      // 1-second hardware stream & video liveness watchdog (catches silent OS screen-lock kills/freezes)
      if (++healthTick % 20 === 0) {
        if (!isStreamHealthy()) {
          handleUnexpectedStreamDeath();
          return;
        }
        if (videoEl && !state.isScanPaused) {
          if (videoEl.paused || videoEl.ended) {
            pausedStuckCount++;
            videoEl.play().catch(() => {});
            if (pausedStuckCount >= 2) {
              handleUnexpectedStreamDeath();
              return;
            }
          } else {
            pausedStuckCount = 0;
            const ct = typeof videoEl.currentTime === 'number' ? videoEl.currentTime : -1;
            if (ct > 0 && lastHealthVideoTime > 0 && ct === lastHealthVideoTime) {
              frozenTimeCount++;
              if (frozenTimeCount >= 3) {
                handleUnexpectedStreamDeath();
                return;
              }
            } else {
              frozenTimeCount = 0;
            }
            lastHealthVideoTime = ct;
          }
        }
      }

      if (state.isScanPaused || isDetecting || !videoEl || videoEl.readyState < 2) return;
      isDetecting = true;
      try {
        const vw = videoEl.videoWidth;
        const vh = videoEl.videoHeight;
        if (!vw || !vh || vw < 50 || vh < 50) return;

        if (!state.videoResolution) {
          state.videoResolution = `${vw}x${vh}`;
          notify();
        }

        let detectedCode = null;
        let cropX = 0;
        let cropY = 0;
        let frameScale = 1;

        // Compute exact on-screen visible sensor region under CSS `object-fit: cover` (+ digital zoom)
        // so off-screen pixels clipped outside `.mobicam-viewport` are NEVER scanned.
        const viewportEl =
          (videoEl.closest && videoEl.closest('.mobicam-viewport, .viewport-box')) ||
          videoEl.parentElement ||
          videoEl;
        const boxRect = viewportEl.getBoundingClientRect();
        const boxW = boxRect.width > 20 ? boxRect.width : 0;
        const boxH = boxRect.height > 20 ? boxRect.height : 0;
        const digitalZoom = Math.max(1, state.digitalZoomFallback || 1);

        let visW;
        let visH;
        let effectiveScale;
        if (boxW > 0 && boxH > 0) {
          const baseCoverScale = Math.max(boxW / vw, boxH / vh);
          effectiveScale = baseCoverScale * digitalZoom;
          visW = Math.min(vw, Math.round(boxW / effectiveScale));
          visH = Math.min(vh, Math.round(boxH / effectiveScale));
        } else {
          const minSide = Math.round(Math.min(vw, vh) / digitalZoom);
          visW = minSide;
          visH = minSide;
          effectiveScale = 1;
        }
        const visX = Math.max(0, Math.floor((vw - visW) / 2));
        const visY = Math.max(0, Math.floor((vh - visH) / 2));

        // 3% inner bezel guard so QRs touching/outside the viewport border cannot trigger
        const insetX = Math.floor(visW * 0.03);
        const insetY = Math.floor(visH * 0.03);
        const safeVisX = visX + insetX;
        const safeVisY = visY + insetY;
        const safeVisW = Math.max(40, visW - insetX * 2);
        const safeVisH = Math.max(40, visH - insetY * 2);

        if (vw >= 100 && safeVisW >= 40 && safeVisH >= 40) {
          if (!cropCanvas) {
            cropCanvas = document.createElement('canvas');
            cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
          }

          const tick = frameTick++;
          const useCenterCrop = tick % 2 === 1;
          let srcW;
          let srcH;
          let canvasW;
          let canvasH;

          if (useCenterCrop) {
            srcW = Math.max(40, Math.floor(Math.min(safeVisW, safeVisH) * 0.58));
            srcH = srcW;
            cropX = visX + Math.floor((visW - srcW) / 2);
            cropY = visY + Math.floor((visH - srcH) / 2);
            frameScale = 1;
            canvasW = srcW;
            canvasH = srcH;
          } else {
            cropX = safeVisX;
            cropY = safeVisY;
            srcW = safeVisW;
            srcH = safeVisH;
            frameScale = Math.min(1, 1080 / Math.max(srcW, srcH));
            canvasW = Math.max(40, Math.round(srcW * frameScale));
            canvasH = Math.max(40, Math.round(srcH * frameScale));
          }

          cropCanvas.width = canvasW;
          cropCanvas.height = canvasH;
          cropCtx.drawImage(videoEl, cropX, cropY, srcW, srcH, 0, 0, canvasW, canvasH);

          // Pass 1: Native GPU BarcodeDetector strictly on the visible-viewport canvas crop
          if (nativeDetector) {
            try {
              const cropResults = await nativeDetector.detect(cropCanvas);
              if (cropResults && cropResults.length > 0 && cropResults[0].rawValue) {
                detectedCode = {
                  text: cropResults[0].rawValue,
                  box: cropResults[0].boundingBox || null,
                };
              }
            } catch (_) {}
          }

          // Pass 2: ZXing-C++ WebAssembly QR Reader strictly on the visible-viewport canvas crop
          const shouldRunWasm = !nativeDetector || wasmTick++ % 3 === 0;
          if (!detectedCode && shouldRunWasm) {
            try {
              const imgData = cropCtx.getImageData(0, 0, canvasW, canvasH);
              const wasmResults = await readBarcodesFromImageData(imgData, ZXING_QR_OPTIONS);
              if (wasmResults && wasmResults.length > 0 && wasmResults[0].text) {
                const match = wasmResults[0];
                let box = null;
                if (match.position) {
                  const minX = Math.min(match.position.topLeft.x, match.position.bottomLeft.x);
                  const maxX = Math.max(match.position.topRight.x, match.position.bottomRight.x);
                  const minY = Math.min(match.position.topLeft.y, match.position.topRight.y);
                  const maxY = Math.max(match.position.bottomLeft.y, match.position.bottomRight.y);
                  box = {
                    x: minX,
                    y: minY,
                    width: Math.max(10, maxX - minX),
                    height: Math.max(10, maxY - minY),
                  };
                }
                detectedCode = { text: match.text, box };
              }
            } catch (_) {}
          }
        }

        if (detectedCode && detectedCode.text) {
          const accepted = handleScanSuccess(
            detectedCode.text,
            { format: 'QR_CODE', raw: detectedCode },
            { source: 'camera' }
          );

          if (accepted && detectedCode.box && boxW > 0 && boxH > 0) {
            const sx = cropX + detectedCode.box.x / frameScale;
            const sy = cropY + detectedCode.box.y / frameScale;
            const sw = detectedCode.box.width / frameScale;
            const sh = detectedCode.box.height / frameScale;
            state.detectedBox = {
              x: (sx - visX) * effectiveScale,
              y: (sy - visY) * effectiveScale,
              w: sw * effectiveScale,
              h: sh * effectiveScale,
            };
            notify();
            if (boxTimer) clearTimeout(boxTimer);
            boxTimer = setTimeout(() => {
              state.detectedBox = null;
              notify();
            }, 350);
          }
        }
      } catch (_) {
      } finally {
        isDetecting = false;
      }
    }, 50);
  }

  async function startScanning(opts = {}) {
    const { silentOnFail = false, retryOnBusy = false } = opts || {};
    if (destroyed) return false;
    if (state.isScanning) {
      if (isStreamHealthy()) return true;
      await stopScanning({ internalSuspend: true });
    }
    if (state.isInitializing) return false;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg =
        cfg.lang === 'el'
          ? 'Η πρόσβαση στην κάμερα απαιτεί HTTPS και υποστηριζόμενο browser.'
          : 'Camera access requires HTTPS and a supported browser.';
      if (!silentOnFail) emitError({ name: 'HttpsRequiredError', message: msg }, msg);
      return false;
    }

    suspendedByVisibility = false;
    suspendedWhilePaused = false;
    state.errorMessage = '';
    state.isInitializing = true;
    state.currentZoom = 1;
    state.maxZoom = 1;
    state.digitalZoomFallback = 1;
    notify();

    try {
      if (state.cameras.length === 0) {
        await enumerateRearCameras();
      }
      if (!state.selectedCameraId && state.cameras.length > 0) {
        const cam0 = findCameraZero(state.cameras);
        state.selectedCameraId = cam0 ? cam0.id : state.normalCameraId;
      }
      if (!nativeDetector) {
        nativeDetector = await createNativeQrDetector();
        state.isNativeDetectorAvailable = Boolean(nativeDetector);
      }

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(buildConstraints(state.selectedCameraId));
      } catch (firstErr) {
        // Right after phone unlock, FaceID / lock-screen HAL can hold the camera for ~300ms
        if (
          retryOnBusy &&
          firstErr &&
          (firstErr.name === 'NotReadableError' || firstErr.name === 'AbortError' || firstErr.name === 'OverconstrainedError')
        ) {
          await new Promise((r) => setTimeout(r, 450));
          if (destroyed) return false;
          stream = await navigator.mediaDevices.getUserMedia(buildConstraints(null));
        } else {
          throw firstErr;
        }
      }

      if (!state.selectedCameraId && state.cameras.length === 0) {
        const hasLabels = await enumerateRearCameras();
        if (hasLabels && state.selectedCameraId) {
          const track = stream.getVideoTracks()[0];
          const activeId = track && track.getSettings ? track.getSettings().deviceId : null;
          if (activeId && activeId !== state.selectedCameraId) {
            stream.getTracks().forEach((t) => t.stop());
            stream = await navigator.mediaDevices.getUserMedia(buildConstraints(state.selectedCameraId));
          }
        }
      }

      if (!videoEl || destroyed) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      detachTrackListeners();
      mediaStream = stream;
      const primaryTrack = stream.getVideoTracks && stream.getVideoTracks()[0];
      if (primaryTrack && primaryTrack.addEventListener) {
        const onEnded = () => {
          if (state.isScanning && mediaStream === stream) {
            handleUnexpectedStreamDeath();
          }
        };
        primaryTrack.addEventListener('ended', onEnded);
        activeTrackCleanup = () => {
          try { primaryTrack.removeEventListener('ended', onEnded); } catch (_) {}
        };
      }

      videoEl.srcObject = stream;
      await new Promise((resolve) => {
        if (videoEl.readyState >= 1) {
          resolve();
          return;
        }
        const onLoaded = () => {
          videoEl.removeEventListener('loadedmetadata', onLoaded);
          resolve();
        };
        videoEl.addEventListener('loadedmetadata', onLoaded);
        setTimeout(resolve, 1000);
      });
      await videoEl.play().catch(() => {});

      state.isScanning = true;
      state.isScanPaused = false;
      frameTick = 0;
      wasmTick = 0;
      resetDedupe();
      notify();
      if (typeof cfg.onStatusChange === 'function') cfg.onStatusChange(true);

      if (startTimer) clearTimeout(startTimer);
      startTimer = setTimeout(async () => {
        startTimer = null;
        if (!state.isScanning || destroyed) return;
        checkHardwareCapabilities();
        await syncTrackConstraints();
        await triggerActiveRefocus();
        if (videoEl && videoEl.videoWidth) {
          state.videoResolution = `${videoEl.videoWidth}x${videoEl.videoHeight}`;
          notify();
        }
        startQrLoop();
      }, 280);
      return true;
    } catch (err) {
      if (!silentOnFail) {
        emitError(err);
      } else {
        state.isScanning = false;
      }
      return false;
    } finally {
      state.isInitializing = false;
      notify();
    }
  }

  async function stopScanning(opts = {}) {
    const { internalSuspend = false } = opts || {};
    if (!internalSuspend) {
      suspendedByVisibility = false;
      suspendedWhilePaused = false;
    }
    detachTrackListeners();
    if (scanInterval) {
      clearInterval(scanInterval);
      scanInterval = null;
    }
    clearTimers();
    state.isScanPaused = false;
    state.detectedBox = null;
    state.videoResolution = '';
    resetDedupe();
    cropCanvas = null;
    cropCtx = null;

    const wasScanning = state.isScanning;
    if (mediaStream) {
      try { mediaStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      mediaStream = null;
    }
    if (videoEl && videoEl.srcObject) {
      videoEl.srcObject = null;
    }

    state.isScanning = false;
    state.isTorchOn = false;
    state.hasTorch = false;
    state.currentZoom = 1;
    state.maxZoom = 1;
    state.digitalZoomFallback = 1;
    notify();

    if (wasScanning && typeof cfg.onStatusChange === 'function') {
      cfg.onStatusChange(false);
    }
  }

  function pauseScanning() {
    if (!state.isScanning || state.isScanPaused) return;
    state.isScanPaused = true;
    notify();
    if (typeof cfg.onPausedChange === 'function') cfg.onPausedChange(true);
  }

  function resumeScanning(opts = {}) {
    const { keepDedupe = false } = opts || {};
    if (!state.isScanning) {
      if (suspendedByVisibility) {
        suspendedWhilePaused = false;
        scheduleWakeRestart(false);
      }
      return;
    }
    if (!isStreamHealthy()) {
      handleUnexpectedStreamDeath();
      return;
    }
    state.isScanPaused = false;
    if (!keepDedupe) {
      const prev = lastConfirmedText;
      resetDedupe();
      // Keep sliding-window release-to-rearm lock on the QR still under the lens so
      // resuming while pointed at the same code never re-fires until moved away (or different QR)
      if (prev && cfg.cooldownMs > 0) {
        recentScans[prev] = Date.now();
      }
    }
    if (videoEl && videoEl.paused) {
      videoEl.play().catch(() => {});
    }
    notify();
    if (typeof cfg.onPausedChange === 'function') cfg.onPausedChange(false);
  }

  async function toggleTorch() {
    if (!state.isScanning) return;
    const target = !state.isTorchOn;
    state.isTorchOn = target;
    const ok = await syncTrackConstraints();
    if (ok) {
      state.hasTorch = true;
      showToast(
        state.isTorchOn
          ? cfg.lang === 'el' ? '🔦 Φακός: Ενεργός' : '🔦 Flashlight: ON'
          : cfg.lang === 'el' ? '💡 Φακός: Ανενεργός' : '💡 Flashlight: OFF',
        'info',
        1800
      );
      refocusTimers.push(setTimeout(() => { if (state.isScanning) triggerActiveRefocus(); }, 150));
    } else {
      state.isTorchOn = !target;
      showToast(
        cfg.lang === 'el' ? '⚠️ Ο φακός δεν υποστηρίζεται σε αυτή την κάμερα.' : '⚠️ Torch not supported.',
        'error',
        2400
      );
    }
    notify();
  }

  async function cycleCamera() {
    if (state.cameras.length < 2) return;
    const idx = state.cameras.findIndex((c) => c.id === state.selectedCameraId);
    const next = state.cameras[(idx + 1) % state.cameras.length];
    state.selectedCameraId = next.id;
    state.isMacroMode = Boolean(state.macroCameraId && next.id === state.macroCameraId);
    showToast(`📷 ${next.label || 'Camera'}`, 'info', 1800);
    if (state.isScanning) {
      await stopScanning();
      await startScanning();
    }
  }

  async function applyZoom(val) {
    if (state.maxZoom > 1 || state.minZoom < 1) {
      const target = Math.max(state.minZoom, Math.min(val, state.maxZoom));
      state.currentZoom = target;
      state.digitalZoomFallback = 1;
      notify();
      await syncTrackConstraints({ zoom: target });
    } else {
      state.currentZoom = val;
      state.digitalZoomFallback = val;
      notify();
    }
  }

  async function decodeImageFile(file) {
    if (!file) return false;
    state.errorMessage = '';
    notify();
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = objectUrl;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const maxSide = Math.max(img.width, img.height);
      const caps = maxSide > 1800 ? [1600, Math.min(maxSide, 3000)] : [maxSide];

      for (let i = 0; i < caps.length; i++) {
        const scale = Math.min(1, caps[i] / maxSide);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const wasmResults = await readBarcodesFromImageData(imgData, ZXING_QR_OPTIONS);
        if (wasmResults && wasmResults.length > 0 && wasmResults[0].text) {
          return handleScanSuccess(wasmResults[0].text, { format: 'QR_CODE' }, { source: 'file', bypassCooldown: true });
        }

        if (!nativeDetector) {
          nativeDetector = await createNativeQrDetector();
        }
        if (nativeDetector) {
          try {
            const nativeResults = await nativeDetector.detect(canvas);
            if (nativeResults && nativeResults.length > 0 && nativeResults[0].rawValue) {
              return handleScanSuccess(nativeResults[0].rawValue, { format: 'QR_CODE' }, { source: 'file', bypassCooldown: true });
            }
          } catch (_) {}
        }
      }

      emitError(
        { name: 'QrNotFoundError' },
        cfg.lang === 'el'
          ? 'Δεν εντοπίστηκε έγκυρος κωδικός QR στην εικόνα.'
          : 'Could not detect a valid QR code in this image.'
      );
      return false;
    } catch (_) {
      emitError(
        { name: 'ImageDecodeError' },
        cfg.lang === 'el'
          ? 'Αποτυχία ανάγνωσης του αρχείου εικόνας.'
          : 'Failed to decode the selected image file.'
      );
      return false;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  function updateConfig(nextConfig = {}) {
    if (nextConfig.wasmPath && nextConfig.wasmPath !== cfg.wasmPath) {
      configureZXingWasmPath(nextConfig.wasmPath);
    }
    Object.assign(cfg, nextConfig);
  }

  function attachVideo(el) {
    videoEl = el;
  }

  function handleVisibilityChange() {
    if (destroyed || typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      if (state.isScanning || state.isInitializing) {
        suspendedByVisibility = true;
        suspendedWhilePaused = state.isScanPaused;
        stopScanning({ internalSuspend: true });
      }
    } else if (document.visibilityState === 'visible') {
      if (suspendedByVisibility) {
        scheduleWakeRestart(suspendedWhilePaused);
      } else if (state.isScanning && !isStreamHealthy()) {
        handleUnexpectedStreamDeath();
      }
    }
  }

  function handlePageHide() {
    if (destroyed) return;
    if (state.isScanning || state.isInitializing) {
      suspendedByVisibility = true;
      suspendedWhilePaused = state.isScanPaused;
      stopScanning({ internalSuspend: true });
    }
  }

  function handleWindowWake() {
    if (destroyed) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (suspendedByVisibility) {
      scheduleWakeRestart(suspendedWhilePaused);
    } else if (state.isScanning && !isStreamHealthy()) {
      handleUnexpectedStreamDeath();
    } else if (state.isScanning && videoEl && videoEl.paused && !state.isScanPaused) {
      videoEl.play().catch(() => {});
    }
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handleWindowWake);
    window.addEventListener('focus', handleWindowWake);
  }

  async function destroy() {
    destroyed = true;
    if (typeof document !== 'undefined' && document.removeEventListener) {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handleWindowWake);
      window.removeEventListener('focus', handleWindowWake);
    }
    await stopScanning();
    if (audioCtx && typeof audioCtx.close === 'function') {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  }

  return {
    getState: () => ({ ...state }),
    attachVideo,
    updateConfig,
    startScanning,
    stopScanning,
    pauseScanning,
    resumeScanning,
    resetDedupe,
    toggleTorch,
    cycleCamera,
    applyZoom,
    triggerActiveRefocus,
    decodeImageFile,
    clearError,
    destroy,
  };
}
