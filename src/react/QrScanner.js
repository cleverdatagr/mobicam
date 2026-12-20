import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { createQrScannerEngine } from '../core/scanner-engine.js';

const h = React.createElement;

export const QrScanner = forwardRef(function QrScanner(props, ref) {
  const {
    autoStart = false,
    urlOnly = true,
    soundOnScan = true,
    vibrateOnScan = true,
    lang = 'el',
    cooldownMs = 2000,
    stopOnScan = false,
    pauseOnScan = false,
    wasmPath = '',
    preventConsecutive = true,
    showLaser = true,
    showActionBar = true,
    fillContainer = false,
    className = '',
    onScan,
    onInvalidQr,
    onError,
    onStatusChange,
    onPausedChange,
  } = props || {};

  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const viewportRef = useRef(null);
  const engineRef = useRef(null);
  const callbacksRef = useRef({ onScan, onInvalidQr, onError, onStatusChange, onPausedChange });
  callbacksRef.current = { onScan, onInvalidQr, onError, onStatusChange, onPausedChange };

  const [snap, setSnap] = useState({
    isScanning: false,
    isInitializing: false,
    isScanPaused: false,
    isTorchOn: false,
    hasTorch: false,
    cameras: [],
    currentZoom: 1,
    minZoom: 1,
    maxZoom: 1,
    digitalZoomFallback: 1,
    scanFlashActive: false,
    detectedBox: null,
    toast: null,
    errorMessage: '',
  });

  const [focusRing, setFocusRing] = useState(null);
  const focusTimerRef = useRef(null);
  const pinchRef = useRef({ dist: null, zoom: 1 });

  useEffect(() => {
    const engine = createQrScannerEngine({
      urlOnly,
      soundOnScan,
      vibrateOnScan,
      lang,
      cooldownMs,
      stopOnScan,
      pauseOnScan,
      wasmPath,
      preventConsecutive,
      onStateChange: (nextState) => setSnap(nextState),
      onScan: (evt) => callbacksRef.current.onScan && callbacksRef.current.onScan(evt),
      onInvalidQr: (evt) => callbacksRef.current.onInvalidQr && callbacksRef.current.onInvalidQr(evt),
      onError: (evt) => callbacksRef.current.onError && callbacksRef.current.onError(evt),
      onStatusChange: (val) => callbacksRef.current.onStatusChange && callbacksRef.current.onStatusChange(val),
      onPausedChange: (val) => callbacksRef.current.onPausedChange && callbacksRef.current.onPausedChange(val),
    });
    engineRef.current = engine;
    if (videoRef.current) {
      engine.attachVideo(videoRef.current);
    }
    if (autoStart) {
      engine.startScanning();
    }
    return () => {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (engineRef.current && videoRef.current) {
      engineRef.current.attachVideo(videoRef.current);
    }
  });

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.updateConfig({
        urlOnly,
        soundOnScan,
        vibrateOnScan,
        lang,
        cooldownMs,
        stopOnScan,
        pauseOnScan,
        wasmPath,
        preventConsecutive,
      });
    }
  }, [urlOnly, soundOnScan, vibrateOnScan, lang, cooldownMs, stopOnScan, pauseOnScan, wasmPath, preventConsecutive]);

  useImperativeHandle(ref, () => ({
    startScanning: () => engineRef.current && engineRef.current.startScanning(),
    stopScanning: () => engineRef.current && engineRef.current.stopScanning(),
    pauseScanning: () => engineRef.current && engineRef.current.pauseScanning(),
    resumeScanning: (opts) => engineRef.current && engineRef.current.resumeScanning(opts),
    resetDedupe: () => engineRef.current && engineRef.current.resetDedupe(),
    toggleTorch: () => engineRef.current && engineRef.current.toggleTorch(),
    cycleCamera: () => engineRef.current && engineRef.current.cycleCamera(),
    triggerFileUpload: () => fileInputRef.current && fileInputRef.current.click(),
  }));

  const zoomPresets = useMemo(() => {
    const list = [];
    if (snap.minZoom < 0.95) {
      list.push({ label: `${Number(snap.minZoom.toFixed(1))}x`, val: snap.minZoom });
    }
    list.push({ label: '1x', val: 1.0 });
    const upper = snap.maxZoom > 1 ? snap.maxZoom : 3.0;
    [1.5, 2.0, 3.0].forEach((val) => {
      if (val <= upper + 0.05) list.push({ label: `${val}x`, val });
    });
    return list;
  }, [snap.minZoom, snap.maxZoom]);

  const videoTargetStyle = useMemo(() => {
    if (snap.digitalZoomFallback > 1) {
      return {
        transform: `scale(${snap.digitalZoomFallback})`,
        transformOrigin: 'center center',
        transition: 'transform 0.2s ease',
      };
    }
    return undefined;
  }, [snap.digitalZoomFallback]);

  const handleViewportClick = (e) => {
    if (!snap.isScanning) {
      if (engineRef.current) engineRef.current.startScanning();
      return;
    }
    if (!viewportRef.current || !engineRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    setFocusRing({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => setFocusRing(null), 900);
    engineRef.current.triggerActiveRefocus();
  };

  const handleTouchStart = (e) => {
    if (!snap.isScanning || e.touches.length !== 2) return;
    pinchRef.current = {
      dist: Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      ),
      zoom: snap.currentZoom,
    };
  };

  const handleTouchMove = (e) => {
    if (!snap.isScanning || e.touches.length !== 2 || !pinchRef.current.dist || !engineRef.current) return;
    const dist = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );
    const ratio = dist / pinchRef.current.dist;
    const maxLimit = snap.maxZoom > 1 ? snap.maxZoom : 4.0;
    const target = Math.max(snap.minZoom, Math.min(pinchRef.current.zoom * ratio, maxLimit));
    engineRef.current.applyZoom(target);
  };

  const handleTouchEnd = (e) => {
    if (e.touches.length < 2) pinchRef.current.dist = null;
  };

  const handleFileChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (file && engineRef.current) {
      await engineRef.current.decodeImageFile(file);
    }
    e.target.value = '';
  };

  const rootClass = [
    'mobicam-react-root',
    fillContainer ? 'mobicam-fill' : '',
    className || '',
  ]
    .filter(Boolean)
    .join(' ');

  return h(
    'div',
    { className: rootClass },
    h('input', {
      type: 'file',
      ref: fileInputRef,
      accept: 'image/*',
      className: 'mobicam-hidden-file',
      onChange: handleFileChange,
    }),
    showActionBar &&
      h(
        'div',
        { className: 'mobicam-action-bar' },
        !snap.isScanning
          ? h(
              'button',
              {
                type: 'button',
                className: 'mobicam-btn mobicam-btn-primary',
                disabled: snap.isInitializing,
                onClick: () => engineRef.current && engineRef.current.startScanning(),
              },
              snap.isInitializing
                ? lang === 'el'
                  ? '⏳ Εκκίνηση Κάμερας...'
                  : '⏳ Starting Camera...'
                : lang === 'el'
                ? '▶ Σάρωση QR'
                : '▶ Scan QR'
            )
          : h(
              React.Fragment,
              null,
              snap.isScanPaused &&
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'mobicam-btn mobicam-btn-primary',
                    onClick: () => engineRef.current && engineRef.current.resumeScanning(),
                  },
                  lang === 'el' ? '▶ Επόμενο QR' : '▶ Scan Next QR'
                ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'mobicam-btn mobicam-btn-danger',
                  onClick: () => engineRef.current && engineRef.current.stopScanning(),
                },
                lang === 'el' ? '⏹ Διακοπή' : '⏹ Stop'
              )
            ),
        h(
          'button',
          {
            type: 'button',
            className: 'mobicam-btn-icon',
            title: lang === 'el' ? 'Σάρωση QR από εικόνα' : 'Scan QR from image',
            onClick: () => fileInputRef.current && fileInputRef.current.click(),
          },
          '📁'
        )
      ),
    h(
      'div',
      {
        ref: viewportRef,
        className: `mobicam-viewport${!snap.isScanning ? ' is-idle' : ''}`,
        onClick: handleViewportClick,
        onTouchStart: handleTouchStart,
        onTouchMove: handleTouchMove,
        onTouchEnd: handleTouchEnd,
      },
      snap.toast &&
        h(
          'div',
          { className: `mobicam-toast ${snap.toast.type || 'info'}` },
          snap.toast.message
        ),
      h(
        'div',
        {
          className: 'mobicam-video-target',
          style: {
            display: snap.isScanning ? 'block' : 'none',
            ...(videoTargetStyle || {}),
          },
        },
        h('video', {
          ref: videoRef,
          className: 'mobicam-video',
          autoPlay: true,
          playsInline: true,
          muted: true,
        })
      ),
      focusRing &&
        h('div', {
          className: 'mobicam-focus-ring',
          style: { left: `${focusRing.x}px`, top: `${focusRing.y}px` },
        }),
      snap.detectedBox &&
        h('div', {
          className: 'mobicam-detected-box',
          style: {
            left: `${snap.detectedBox.x}px`,
            top: `${snap.detectedBox.y}px`,
            width: `${snap.detectedBox.w}px`,
            height: `${snap.detectedBox.h}px`,
          },
        }),
      !snap.isScanning &&
        h(
          'div',
          { className: 'mobicam-idle' },
          h('div', { className: 'mobicam-idle-icon' }, '📷'),
          h(
            'p',
            { className: 'mobicam-idle-title' },
            lang === 'el' ? 'Κάμερα QR σε αναμονή' : 'QR Camera in standby'
          ),
          h(
            'span',
            { className: 'mobicam-idle-sub' },
            lang === 'el' ? 'Πατήστε για ενεργοποίηση κάμερας' : 'Tap to start camera'
          )
        ),
      snap.isScanning &&
        snap.isScanPaused &&
        h(
          'div',
          {
            className: 'mobicam-paused',
            onClick: (e) => {
              e.stopPropagation();
              if (engineRef.current) engineRef.current.resumeScanning();
            },
          },
          h(
            'div',
            { className: 'mobicam-paused-pill' },
            lang === 'el' ? '✔ Σαρώθηκε! Πατήστε για επόμενο' : '✔ Scanned! Tap for next'
          )
        ),
      snap.isScanning &&
        !snap.isScanPaused &&
        h(
          'div',
          { className: 'mobicam-viewfinder' },
          h(
            'div',
            { className: 'mobicam-reticle' },
            showLaser && h('div', { className: 'mobicam-laser' }),
            h('div', { className: 'mobicam-corner tl' }),
            h('div', { className: 'mobicam-corner tr' }),
            h('div', { className: 'mobicam-corner bl' }),
            h('div', { className: 'mobicam-corner br' })
          ),
          snap.scanFlashActive && h('div', { className: 'mobicam-flash' })
        ),
      snap.isScanning &&
        h(
          'div',
          { className: 'mobicam-floating-controls' },
          h(
            'button',
            {
              type: 'button',
              className: 'mobicam-float-btn',
              title: lang === 'el' ? 'Σάρωση από εικόνα' : 'Scan from image',
              onClick: (e) => {
                e.stopPropagation();
                if (fileInputRef.current) fileInputRef.current.click();
              },
            },
            '📁'
          ),
          h(
            'button',
            {
              type: 'button',
              className: `mobicam-float-btn${snap.isTorchOn ? ' active' : ''}`,
              title: lang === 'el' ? 'Φακός' : 'Flashlight',
              onClick: (e) => {
                e.stopPropagation();
                if (engineRef.current) engineRef.current.toggleTorch();
              },
            },
            snap.isTorchOn ? '🔦' : '💡'
          ),
          snap.cameras.length > 1 &&
            h(
              'button',
              {
                type: 'button',
                className: 'mobicam-float-btn',
                title: lang === 'el' ? 'Εναλλαγή Κάμερας' : 'Switch Camera',
                onClick: (e) => {
                  e.stopPropagation();
                  if (engineRef.current) engineRef.current.cycleCamera();
                },
              },
              '🔄'
            )
        ),
      snap.isScanning &&
        h(
          'div',
          { className: 'mobicam-zoom-bar' },
          zoomPresets.map((z) =>
            h(
              'button',
              {
                key: z.val,
                type: 'button',
                className: `mobicam-zoom-pill${Math.abs(snap.currentZoom - z.val) < 0.15 ? ' active' : ''}`,
                onClick: (e) => {
                  e.stopPropagation();
                  if (engineRef.current) engineRef.current.applyZoom(z.val);
                },
              },
              z.label
            )
          )
        )
    ),
    snap.errorMessage &&
      h(
        'div',
        { className: 'mobicam-error-banner' },
        h('span', null, `⚠️ ${snap.errorMessage}`),
        h(
          'button',
          {
            type: 'button',
            style: { background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' },
            onClick: () => engineRef.current && engineRef.current.clearError(),
          },
          '✕'
        )
      )
  );
});

export default QrScanner;
