import { readBarcodesFromImageData as y, setZXingModuleOverrides as w } from "zxing-wasm/reader";
function S(a, t, e, i, s, o, r, c) {
  var n = typeof a == "function" ? a.options : a;
  return t && (n.render = t, n.staticRenderFns = e, n._compiled = !0), n._scopeId = "data-v-" + o, {
    exports: a,
    options: n
  };
}
const v = {
  qr_code: { native: "qr_code", zxing: "QRCode" },
  qrcode: { native: "qr_code", zxing: "QRCode" },
  code_128: { native: "code_128", zxing: "Code128" },
  code128: { native: "code_128", zxing: "Code128" },
  code_39: { native: "code_39", zxing: "Code39" },
  code39: { native: "code_39", zxing: "Code39" },
  ean_13: { native: "ean_13", zxing: "EAN-13" },
  "ean-13": { native: "ean_13", zxing: "EAN-13" },
  ean13: { native: "ean_13", zxing: "EAN-13" },
  ean_8: { native: "ean_8", zxing: "EAN-8" },
  "ean-8": { native: "ean_8", zxing: "EAN-8" },
  ean8: { native: "ean_8", zxing: "EAN-8" },
  upc_a: { native: "upc_a", zxing: "UPC-A" },
  "upc-a": { native: "upc_a", zxing: "UPC-A" },
  upca: { native: "upc_a", zxing: "UPC-A" },
  upc_e: { native: "upc_e", zxing: "UPC-E" },
  "upc-e": { native: "upc_e", zxing: "UPC-E" },
  upce: { native: "upc_e", zxing: "UPC-E" },
  data_matrix: { native: "data_matrix", zxing: "DataMatrix" },
  datamatrix: { native: "data_matrix", zxing: "DataMatrix" },
  aztec: { native: "aztec", zxing: "Aztec" },
  pdf417: { native: "pdf417", zxing: "PDF417" },
  pdf_417: { native: "pdf417", zxing: "PDF417" },
  itf: { native: "itf", zxing: "ITF" }
}, M = [
  "qr_code",
  "code_128",
  "code_39",
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e"
], T = /* @__PURE__ */ new Set([
  "QR_CODE",
  "QRCODE",
  "DATA_MATRIX",
  "DATAMATRIX",
  "AZTEC",
  "PDF417",
  "PDF_417"
]), A = {
  name: "BarcodeScanner",
  props: {
    elementId: {
      type: String,
      default: "barcode-reader-view"
    },
    autoStart: {
      type: Boolean,
      default: !1
    },
    soundOnScan: {
      type: Boolean,
      default: !0
    },
    vibrateOnScan: {
      type: Boolean,
      default: !0
    },
    lang: {
      type: String,
      default: "el"
    },
    cooldownMs: {
      type: Number,
      default: 2e3
    },
    stopOnScan: {
      type: Boolean,
      default: !1
    },
    pauseOnScan: {
      type: Boolean,
      default: !1
    },
    wasmPath: {
      type: String,
      default: ""
    },
    qrOnly: {
      type: Boolean,
      default: !1
    },
    formats: {
      type: Array,
      default: null
    },
    confirm1dFrames: {
      type: Number,
      default: 3
    },
    preventConsecutive: {
      type: Boolean,
      default: !0
    },
    showLaser: {
      type: Boolean,
      default: !0
    }
  },
  data() {
    return {
      mediaStream: null,
      isScanning: !1,
      isInitializing: !1,
      isScanPaused: !1,
      lastConfirmedText: "",
      lastDuplicateToastAt: 0,
      recentScans: {},
      pending1d: {
        text: "",
        format: "",
        count: 0,
        lastAt: 0
      },
      startLoopTimer: null,
      refocusTimers: [],
      detectedBoxTimer: null,
      scanFlashTimer: null,
      errorMessage: "",
      cameras: [],
      selectedCameraId: null,
      isTorchOn: !1,
      hasTorch: !1,
      toastMessage: "",
      toastType: "info",
      toastTimer: null,
      hardwareCapabilities: {},
      isAutoSwitching: !1,
      audioCtx: null,
      isNativeDetectorAvailable: !1,
      supportedNativeFormats: [],
      nativeBarcodeDetector: null,
      nativeScanTimer: null,
      scanFlashActive: !1,
      videoResolution: "",
      cropCanvas: null,
      cropCtx: null,
      isDetecting: !1,
      wasmTick: 0,
      // Target Tracking Overlay
      detectedBox: {
        show: !1,
        x: 0,
        y: 0,
        w: 0,
        h: 0
      },
      // Macro Mode & Image Features
      isMacroMode: !1,
      macroZoomLevel: 2.5,
      normalSavedZoom: 1,
      hasMacroCamera: !1,
      macroCameraId: null,
      normalCameraId: null,
      macroGuidanceVisible: !0,
      torchGuidanceVisible: !0,
      digitalZoomFallback: 1,
      isFlipped: !1,
      isHighContrast: !1,
      // Settings & Scan Tuning
      showSettings: !1,
      localQrOnly: this.qrOnly,
      scanAreaMode: "full",
      // 'full' (omni-scan) | 'box'
      localCrop: 70,
      localSound: this.soundOnScan,
      localVibrate: this.vibrateOnScan,
      localPreventConsecutive: this.preventConsecutive,
      // Hardware Zoom & Capabilities
      currentZoom: 1,
      minZoom: 1,
      maxZoom: 1,
      // Pinch to Zoom state
      initialPinchDistance: null,
      initialPinchZoom: 1,
      // Tap-to-Focus UI state
      focusIndicator: {
        show: !1,
        x: 0,
        y: 0,
        timer: null
      }
    };
  },
  computed: {
    engineName() {
      return this.isNativeDetectorAvailable ? "HW BarcodeDetector (ML Kit)" : "SW ZXing";
    },
    activeCameraLabel() {
      if (!this.selectedCameraId || this.cameras.length === 0) return "";
      const a = this.cameras.find((e) => e.id === this.selectedCameraId);
      let t = a ? a.label : "Camera";
      return t.length > 32 && (t = t.split(",").pop().trim()), t;
    },
    cssZoomTransform() {
      const a = [];
      this.isFlipped && a.push("scaleX(-1)"), this.digitalZoomFallback > 1 && a.push(`scale(${this.digitalZoomFallback})`);
      const t = {};
      return a.length > 0 && (t.transform = a.join(" "), t.transformOrigin = "center center", t.transition = "transform 0.2s ease"), this.isHighContrast && (t.filter = "contrast(1.65) brightness(1.08) grayscale(0.85)"), t;
    },
    availableZoomPresets() {
      const a = [
        { label: "1x", val: 1, isMacro: !1 },
        { label: "1.5x", val: 1.5, isMacro: !1 },
        { label: "2x", val: 2, isMacro: !1 },
        { label: "🌿 Macro", val: 2.5, isMacro: !0 },
        { label: "3x", val: 3, isMacro: !1 }
      ];
      return this.maxZoom > 3 && !a.some((t) => Math.abs(t.val - this.maxZoom) < 0.1) && a.push({ label: `${this.maxZoom.toFixed(1)}x`, val: this.maxZoom, isMacro: !1 }), a;
    },
    activeFormatKeys() {
      return this.formats && this.formats.length > 0 ? this.formats.map((a) => String(a).trim().toLowerCase()).filter(Boolean) : this.localQrOnly ? ["qr_code"] : M;
    },
    zxingFormats() {
      const a = this.activeFormatKeys.map((t) => v[t] ? v[t].zxing : null).filter(Boolean);
      return [...new Set(a.length > 0 ? a : ["QRCode"])];
    },
    reticleBoxStyle() {
      if (this.scanAreaMode === "full")
        return {
          width: "88%",
          height: "88%",
          top: "6%",
          left: "6%"
        };
      const a = this.localCrop, t = (100 - a) / 2;
      return {
        width: `${a}%`,
        height: `${a}%`,
        top: `${t}%`,
        left: `${t}%`
      };
    }
  },
  watch: {
    soundOnScan(a) {
      this.localSound = a;
    },
    vibrateOnScan(a) {
      this.localVibrate = a;
    },
    preventConsecutive(a) {
      this.localPreventConsecutive = a;
    },
    wasmPath(a) {
      this.configureZXingWasmPath(a);
    },
    qrOnly(a) {
      this.localQrOnly = a, this.rebuildNativeDetector();
    },
    formats() {
      this.rebuildNativeDetector();
    }
  },
  mounted() {
    try {
      localStorage.removeItem("mobicam_torch_camera_id");
    } catch (a) {
    }
    this.configureZXingWasmPath(this.wasmPath), this.checkNativeBarcodeDetector(), this.autoStart && this.startScanning();
  },
  beforeDestroy() {
    this.cleanupScanner(), this.audioCtx && typeof this.audioCtx.close == "function" && (this.audioCtx.close().catch(() => {
    }), this.audioCtx = null);
  },
  methods: {
    configureZXingWasmPath(a) {
      if (!a) return;
      const t = a.endsWith("/") ? a : `${a}/`;
      w({
        locateFile: (e) => `${t}${e}`
      });
    },
    clearTimers() {
      this.startLoopTimer && (clearTimeout(this.startLoopTimer), this.startLoopTimer = null), this.refocusTimers.length > 0 && (this.refocusTimers.forEach((a) => clearTimeout(a)), this.refocusTimers = []), this.detectedBoxTimer && (clearTimeout(this.detectedBoxTimer), this.detectedBoxTimer = null), this.scanFlashTimer && (clearTimeout(this.scanFlashTimer), this.scanFlashTimer = null), this.toastTimer && (clearTimeout(this.toastTimer), this.toastTimer = null), this.focusIndicator.timer && (clearTimeout(this.focusIndicator.timer), this.focusIndicator.timer = null);
    },
    pauseScanning() {
      !this.isScanning || this.isScanPaused || (this.isScanPaused = !0, this.$emit("paused", !0));
    },
    resumeScanning() {
      this.isScanning && (this.isScanPaused = !1, this.resetDedupe(), this.$emit("paused", !1));
    },
    resetDedupe() {
      this.lastConfirmedText = "", this.lastDuplicateToastAt = 0, this.recentScans = {}, this.pending1d = { text: "", format: "", count: 0, lastAt: 0 };
    },
    setQrOnly(a) {
      this.localQrOnly !== a && (this.localQrOnly = a, this.pending1d = { text: "", format: "", count: 0, lastAt: 0 }, this.rebuildNativeDetector());
    },
    rebuildNativeDetector() {
      if (!this.isNativeDetectorAvailable || typeof window == "undefined" || !("BarcodeDetector" in window))
        return;
      const a = [...new Set(
        this.activeFormatKeys.map((e) => v[e] ? v[e].native : e).filter(Boolean)
      )], t = this.supportedNativeFormats.length > 0 ? a.filter((e) => this.supportedNativeFormats.includes(e)) : a;
      try {
        this.nativeBarcodeDetector = t.length > 0 ? new window.BarcodeDetector({ formats: t }) : new window.BarcodeDetector();
      } catch (e) {
        console.warn("[Google ML Kit] Error rebuilding BarcodeDetector with formats:", e), this.nativeBarcodeDetector = new window.BarcodeDetector();
      }
    },
    async checkNativeBarcodeDetector() {
      if (typeof window != "undefined" && "BarcodeDetector" in window)
        try {
          const a = await window.BarcodeDetector.getSupportedFormats();
          console.log("[Google ML Kit] Supported formats on this device:", a), a && a.length > 0 && (this.supportedNativeFormats = a, this.isNativeDetectorAvailable = !0, this.rebuildNativeDetector(), console.log("[Google ML Kit] Successfully initialized Android BarcodeDetector!"));
        } catch (a) {
          console.warn("[Google ML Kit] BarcodeDetector init error:", a);
          try {
            this.nativeBarcodeDetector = new window.BarcodeDetector(), this.isNativeDetectorAvailable = !0;
          } catch (t) {
            this.isNativeDetectorAvailable = !1, this.nativeBarcodeDetector = null;
          }
        }
    },
    getVideoElement() {
      return this.$refs.videoEl || this.$el && this.$el.querySelector("video") || null;
    },
    getActiveVideoTrack() {
      const a = this.getVideoElement(), t = this.mediaStream || a && a.srcObject;
      return t && t.getVideoTracks && t.getVideoTracks()[0] || null;
    },
    toggleFlip() {
      this.isFlipped = !this.isFlipped;
    },
    // Macro Mode Master Toggle
    async toggleMacroMode() {
      if (this.isMacroMode = !this.isMacroMode, this.macroGuidanceVisible = !0, this.isMacroMode) {
        this.normalSavedZoom = this.currentZoom;
        const a = this.maxZoom > 1 ? Math.min(this.maxZoom, Math.max(this.minZoom, this.macroZoomLevel)) : this.macroZoomLevel;
        await this.applySpecificZoom(a), this.applyCloseFocusOptimization();
      } else
        await this.applySpecificZoom(this.normalSavedZoom || 1), this.digitalZoomFallback = 1, this.applyContinuousFocus();
    },
    onMacroZoomChanged() {
      this.isMacroMode && this.isScanning && this.applySpecificZoom(this.macroZoomLevel);
    },
    async applyCloseFocusOptimization() {
      await this.triggerActiveRefocus();
    },
    async applyContinuousFocus() {
      await this.syncTrackConstraints();
    },
    setScanAreaMode(a) {
      this.scanAreaMode !== a && (this.scanAreaMode = a);
    },
    async restartScanner() {
      this.isScanning && (await this.stopScanning(), await this.startScanning());
    },
    showToast(a, t = "info", e = 3500) {
      this.toastMessage = a, this.toastType = t, this.toastTimer && clearTimeout(this.toastTimer), this.toastTimer = setTimeout(() => {
        this.toastMessage = "";
      }, e);
    },
    async onCameraSelectChange() {
      await this.restartScanner();
    },
    findCameraZero(a) {
      if (!a || a.length === 0) return null;
      const t = a.find((i) => {
        const s = (i.label || "").toLowerCase();
        return s.includes("0.5") || s.includes("0.6") || s.includes("front") || s.includes("selfie") ? !1 : s.includes("camera2 0") || s.includes("camera 0") || s.includes("cam 0") || s.includes("rear 0") || s.includes("back 0") || s.includes("facing back 0") || s.includes("id 0") || /\b0\b/.test(s);
      });
      if (t) return t;
      const e = a.find((i) => {
        const s = (i.label || "").toLowerCase();
        return s.includes("ultra") || s.includes("0.5") || s.includes("0.6") || s.includes("tele") || s.includes("depth") || s.includes("macro") || s.includes("front") ? !1 : s.includes("main") || s.includes("primary") || s.includes("wide") || s.includes("back") || s.includes("rear");
      });
      return e || a[0];
    },
    isCameraZero(a) {
      if (!a) return !1;
      const t = (a.label || "").toLowerCase();
      return t.includes("0.5") || t.includes("0.6") || t.includes("front") || t.includes("selfie") ? !1 : t.includes("camera2 0") || t.includes("camera 0") || t.includes("rear 0") || t.includes("back 0") || t.includes("id 0") || /\b0\b/.test(t) || a.id === this.normalCameraId;
    },
    async fetchAvailableCameras() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices)
        return !1;
      try {
        const t = (await navigator.mediaDevices.enumerateDevices()).filter((s) => s.kind === "videoinput").map((s) => ({ id: s.deviceId, label: s.label || "" }));
        if (t.length === 0 || t.every((s) => !s.label))
          return !1;
        const e = t.filter((s) => {
          const o = s.label.toLowerCase();
          return !(o.includes("front") || o.includes("user") || o.includes("selfie") || o.includes("μπροστά") || o.includes("face") || o.includes("camera2 1") || o.includes("forward"));
        });
        this.cameras = e.length > 0 ? e : t, console.log("[Available Rear Cameras]:", this.cameras.map((s) => `${s.id}: ${s.label}`));
        const i = this.findCameraZero(this.cameras);
        return this.normalCameraId = i ? i.id : this.cameras[0].id, (!this.selectedCameraId || !this.cameras.some((s) => s.id === this.selectedCameraId)) && (this.selectedCameraId = this.normalCameraId), !0;
      } catch (a) {
        return console.warn("Could not enumerate cameras, falling back to facingMode 'environment'", a), !1;
      }
    },
    measureVideoResolution() {
      const a = this.getVideoElement();
      a && a.videoWidth && a.videoHeight && (this.videoResolution = `${a.videoWidth}x${a.videoHeight}`, console.log("[Camera] Active sensor resolution:", this.videoResolution));
    },
    buildVideoConstraints(a = null) {
      const t = {
        width: { ideal: 1920, max: 3840 },
        height: { ideal: 1080, max: 2160 }
      };
      return a ? t.deviceId = { exact: a } : t.facingMode = { ideal: "environment" }, { video: t, audio: !1 };
    },
    async openCameraStream(a = null) {
      let t = await navigator.mediaDevices.getUserMedia(this.buildVideoConstraints(a));
      if (!a && this.cameras.length === 0 && await this.fetchAvailableCameras() && this.selectedCameraId) {
        const s = t.getVideoTracks()[0], o = s && s.getSettings ? s.getSettings().deviceId : null;
        o && o !== this.selectedCameraId && (t.getTracks().forEach((r) => r.stop()), t = await navigator.mediaDevices.getUserMedia(this.buildVideoConstraints(this.selectedCameraId)));
      }
      const e = this.getVideoElement();
      if (!e)
        throw t.getTracks().forEach((i) => i.stop()), new Error("Video element not mounted.");
      this.mediaStream = t, e.srcObject = t, await new Promise((i) => {
        if (e.readyState >= 1) {
          i();
          return;
        }
        const s = () => {
          e.removeEventListener("loadedmetadata", s), i();
        };
        e.addEventListener("loadedmetadata", s), setTimeout(i, 1e3);
      }), await e.play().catch(() => {
      });
    },
    async startScanning() {
      if (!(this.isScanning || this.isInitializing)) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          this.errorMessage = this.lang === "el" ? "Η πρόσβαση στην κάμερα απαιτεί HTTPS και υποστηριζόμενο browser." : "Camera access requires HTTPS and a supported browser.";
          return;
        }
        this.errorMessage = "", this.isInitializing = !0, this.currentZoom = 1, this.maxZoom = 1;
        try {
          if (this.cameras.length === 0 && await this.fetchAvailableCameras(), !this.selectedCameraId && this.cameras.length > 0) {
            const a = this.findCameraZero(this.cameras);
            this.selectedCameraId = a ? a.id : this.normalCameraId || null;
          }
          this.nativeBarcodeDetector || await this.checkNativeBarcodeDetector(), await this.openCameraStream(this.selectedCameraId), this.isScanning = !0, this.isScanPaused = !1, this.resetDedupe(), this.$emit("status-change", !0), this.startLoopTimer && clearTimeout(this.startLoopTimer), this.startLoopTimer = setTimeout(async () => {
            if (this.startLoopTimer = null, !!this.isScanning) {
              if (this.checkHardwareCapabilities(), await this.syncTrackConstraints(), await this.triggerActiveRefocus(), this.measureVideoResolution(), this.isMacroMode) {
                const a = this.maxZoom > 1 ? Math.min(this.maxZoom, this.macroZoomLevel) : this.macroZoomLevel;
                await this.applySpecificZoom(a), await this.applyCloseFocusOptimization();
              }
              this.startNativeVideoLoop();
            }
          }, 350);
        } catch (a) {
          console.error("Camera start error:", a), this.errorMessage = this.formatErrorMessage(a);
        } finally {
          this.isInitializing = !1;
        }
      }
    },
    // Single Unified Turbo Loop: Google ML Kit GPU + WebAssembly ZXing-C++ reader
    startNativeVideoLoop() {
      this.isScanning && (this.nativeScanTimer && clearInterval(this.nativeScanTimer), this.nativeScanTimer = setInterval(async () => {
        if (!this.isScanning || this.isScanPaused || this.isDetecting) return;
        const a = this.getVideoElement();
        if (!(!a || a.readyState < 2)) {
          this.isDetecting = !0;
          try {
            !this.videoResolution && a.videoWidth && this.measureVideoResolution();
            const t = a.videoWidth, e = a.videoHeight;
            if (!t || !e || t < 50 || e < 50) return;
            let i = null, s = !1, o = 0, r = 0, c = 1;
            const n = this.scanAreaMode === "box" || this.isMacroMode;
            if (this.nativeBarcodeDetector && !n)
              try {
                const l = await this.nativeBarcodeDetector.detect(a);
                l && l.length > 0 && (i = {
                  text: l[0].rawValue,
                  format: (l[0].format || "QR_CODE").toUpperCase(),
                  box: l[0].boundingBox
                });
              } catch (l) {
              }
            if (!i && t >= 100) {
              this.cropCanvas || (this.cropCanvas = document.createElement("canvas"), this.cropCtx = this.cropCanvas.getContext("2d", { willReadFrequently: !0 }));
              let l = t, h = e;
              if (n) {
                const u = this.scanAreaMode === "box" ? Math.max(0.3, Math.min(0.95, this.localCrop / 100)) : 0.4, m = Math.floor(Math.min(t, e) * u);
                o = Math.floor((t - m) / 2), r = Math.floor((e - m) / 2), l = m, h = m, s = !0, this.cropCanvas.width = l, this.cropCanvas.height = h, this.cropCtx.drawImage(a, o, r, m, m, 0, 0, l, h);
              } else
                c = Math.min(1, 960 / Math.max(t, e)), l = Math.round(t * c), h = Math.round(e * c), this.cropCanvas.width = l, this.cropCanvas.height = h, this.cropCtx.drawImage(a, 0, 0, t, e, 0, 0, l, h);
              if (this.nativeBarcodeDetector && n)
                try {
                  const u = await this.nativeBarcodeDetector.detect(this.cropCanvas);
                  u && u.length > 0 && (i = {
                    text: u[0].rawValue,
                    format: (u[0].format || "QR_CODE").toUpperCase(),
                    box: u[0].boundingBox
                  });
                } catch (u) {
                }
              const p = !this.nativeBarcodeDetector || this.wasmTick++ % 5 === 0;
              if (!i && p)
                try {
                  const u = this.cropCtx.getImageData(0, 0, l, h), m = await y(u, {
                    formats: this.zxingFormats,
                    tryHarder: !0,
                    tryRotate: !0,
                    tryInvert: this.isMacroMode,
                    tryDownscale: !1,
                    minLineCount: 3
                  });
                  if (m && m.length > 0) {
                    const d = m[0];
                    let g = null;
                    if (d.position) {
                      const f = Math.min(d.position.topLeft.x, d.position.bottomLeft.x), C = Math.max(d.position.topRight.x, d.position.bottomRight.x), _ = Math.min(d.position.topLeft.y, d.position.topRight.y), x = Math.max(d.position.bottomLeft.y, d.position.bottomRight.y);
                      g = { x: f, y: _, width: Math.max(10, C - f), height: Math.max(10, x - _) };
                    }
                    i = {
                      text: d.text,
                      format: (d.format || "QR_CODE").toUpperCase(),
                      box: g
                    };
                  }
                } catch (u) {
                }
            }
            if (i && i.text && this.handleScanSuccess(i.text, {
              result: {
                format: { formatName: i.format },
                raw: i
              }
            }) && i.box) {
              const h = a.getBoundingClientRect(), p = Math.max(h.width / t, h.height / e), u = (t * p - h.width) / 2, m = (e * p - h.height) / 2;
              let d = i.box.x / c, g = i.box.y / c;
              const f = i.box.width / c, C = i.box.height / c;
              s && (d += o, g += r), this.detectedBox = {
                show: !0,
                x: d * p - u,
                y: g * p - m,
                w: f * p,
                h: C * p
              }, this.detectedBoxTimer && clearTimeout(this.detectedBoxTimer), this.detectedBoxTimer = setTimeout(() => {
                this.detectedBox.show = !1;
              }, 350);
            }
          } catch (t) {
          } finally {
            this.isDetecting = !1;
          }
        }
      }, 50));
    },
    stopNativeVideoLoop() {
      this.nativeScanTimer && (clearInterval(this.nativeScanTimer), this.nativeScanTimer = null), this.detectedBox.show = !1;
    },
    async stopScanning() {
      this.stopNativeVideoLoop(), this.clearTimers(), this.isScanPaused = !1, this.resetDedupe(), this.videoResolution = "", this.cropCanvas = null, this.cropCtx = null;
      const a = this.isScanning;
      if (this.mediaStream) {
        try {
          this.mediaStream.getTracks().forEach((e) => e.stop());
        } catch (e) {
          console.error("Failed to stop media tracks cleanly:", e);
        }
        this.mediaStream = null;
      }
      const t = this.getVideoElement();
      t && t.srcObject && (t.srcObject = null), a && (this.isScanning = !1, this.$emit("status-change", !1)), this.isTorchOn = !1, this.hasTorch = !1, this.currentZoom = 1, this.maxZoom = 1, this.digitalZoomFallback = 1;
    },
    async cleanupScanner() {
      await this.stopScanning();
    },
    handleScanSuccess(a, t, { bypassCooldown: e = !1, bypassConsensus: i = !1 } = {}) {
      var c, n;
      if (!a || !e && this.isScanPaused) return !1;
      const s = Date.now(), o = String(
        ((n = (c = t == null ? void 0 : t.result) == null ? void 0 : c.format) == null ? void 0 : n.formatName) || "QR_CODE"
      ).toUpperCase(), r = T.has(o);
      if (!i && !r && this.confirm1dFrames > 1 && (this.pending1d.text === a && s - this.pending1d.lastAt <= 600 ? (this.pending1d.count += 1, this.pending1d.lastAt = s) : this.pending1d = { text: a, format: o, count: 1, lastAt: s }, this.pending1d.count < this.confirm1dFrames))
        return !1;
      if (!e && this.localPreventConsecutive && this.lastConfirmedText === a)
        return s - this.lastDuplicateToastAt > 2500 && (this.lastDuplicateToastAt = s, this.showToast(
          this.lang === "el" ? "✓ Ήδη σαρώθηκε (σαρώστε επόμενο κωδικό)" : "✓ Already scanned (scan next code)",
          "info",
          1500
        )), !1;
      if (!e && this.cooldownMs > 0) {
        if (Object.keys(this.recentScans).forEach((l) => {
          s - this.recentScans[l] >= this.cooldownMs && delete this.recentScans[l];
        }), this.recentScans[a] && s - this.recentScans[a] < this.cooldownMs)
          return this.recentScans[a] = s, !1;
        this.recentScans[a] = s;
      }
      if (this.lastConfirmedText = a, this.pending1d = { text: "", format: "", count: 0, lastAt: 0 }, this.scanFlashActive = !0, this.scanFlashTimer && clearTimeout(this.scanFlashTimer), this.scanFlashTimer = setTimeout(() => {
        this.scanFlashActive = !1;
      }, 250), this.localSound)
        try {
          this.playSuccessBeep();
        } catch (l) {
        }
      if (this.localVibrate && "vibrate" in navigator)
        try {
          navigator.vibrate(80);
        } catch (l) {
        }
      return this.$emit("scan", {
        text: a,
        result: t,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      }), this.stopOnScan && this.isScanning ? this.stopScanning() : this.pauseOnScan && this.isScanning && this.pauseScanning(), !0;
    },
    async cycleCamera() {
      if (this.cameras.length < 2) return;
      const t = (this.cameras.findIndex((i) => i.id === this.selectedCameraId) + 1) % this.cameras.length;
      this.selectedCameraId = this.cameras[t].id;
      const e = this.cameras[t].label || `Camera ${t + 1}`;
      this.showToast(`📷 ${e}`, "info", 2e3), await this.restartScanner();
    },
    checkHardwareCapabilities() {
      try {
        const a = this.getActiveVideoTrack(), t = (a && a.getCapabilities ? a.getCapabilities() : null) || {};
        this.hardwareCapabilities = t, console.log("[Camera Capabilities]", t), this.hasTorch = t.torch !== void 0 ? !!t.torch : !1, t.zoom && (this.minZoom = t.zoom.min || 1, this.maxZoom = Math.min(t.zoom.max || 1, 5), this.currentZoom = this.minZoom);
      } catch (a) {
        this.hasTorch = !1, this.maxZoom = 1;
      }
    },
    async applySpecificZoom(a) {
      if (this.maxZoom > 1) {
        const t = Math.max(this.minZoom, Math.min(a, this.maxZoom));
        this.currentZoom = t, this.digitalZoomFallback = 1, await this.syncTrackConstraints({ zoom: t });
      } else
        this.currentZoom = a, this.digitalZoomFallback = a;
    },
    async syncTrackConstraints(a = {}) {
      const t = this.getActiveVideoTrack();
      if (!t) return !1;
      const e = t.getCapabilities && t.getCapabilities() || {}, i = {};
      if (i.torch = !!this.isTorchOn, i.focusMode = "continuous", i.exposureMode = "continuous", i.whiteBalanceMode = "continuous", e.zoom && this.currentZoom > 1) {
        const s = e.zoom.min || 1, o = e.zoom.max || 1;
        i.zoom = Math.max(s, Math.min(this.currentZoom, o));
      }
      if (e.exposureCompensation)
        if (this.isTorchOn) {
          const s = e.exposureCompensation.min !== void 0 ? e.exposureCompensation.min : -2;
          i.exposureCompensation = Math.max(s, -1);
        } else
          i.exposureCompensation = 0;
      Object.assign(i, a);
      try {
        return await t.applyConstraints({ advanced: [i] }), !0;
      } catch (s) {
        console.warn("[CameraConstraints] Combined applyConstraints failed, trying minimal:", s);
      }
      try {
        const s = { torch: !!this.isTorchOn };
        return (!e.focusMode || Array.isArray(e.focusMode) && e.focusMode.includes("continuous")) && (s.focusMode = "continuous"), await t.applyConstraints({ advanced: [s] }), !0;
      } catch (s) {
        console.warn("[CameraConstraints] Minimal torch+focus failed:", s);
      }
      try {
        await t.applyConstraints({ advanced: [{ torch: !!this.isTorchOn }] });
        try {
          await t.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
        } catch (s) {
        }
        return !0;
      } catch (s) {
        console.warn("[CameraConstraints] Isolated torch failed:", s);
      }
      return !1;
    },
    async triggerActiveRefocus() {
      const a = this.getActiveVideoTrack();
      if (!a) return;
      try {
        await a.applyConstraints({
          advanced: [{ focusMode: "single-shot" }]
        });
      } catch (e) {
      }
      const t = setTimeout(async () => {
        if (this.isScanning)
          try {
            await this.syncTrackConstraints();
          } catch (e) {
          }
      }, 150);
      this.refocusTimers.push(t);
    },
    async toggleTorch() {
      if (!this.isScanning) {
        this.showToast(this.lang === "el" ? "⚠️ Ξεκινήστε πρώτα την κάμερα" : "⚠️ Start camera first", "warning");
        return;
      }
      const a = this.getActiveVideoTrack();
      if (!a) {
        this.showToast(this.lang === "el" ? "⚠️ Δεν βρέθηκε ενεργή κάμερα" : "⚠️ No active video track", "error");
        return;
      }
      const t = !this.isTorchOn;
      if (this.isTorchOn = t, await this.syncTrackConstraints())
        this.hasTorch = !0, this.showToast(
          this.isTorchOn ? this.lang === "el" ? "🔦 Φακός: Ενεργός (Anti-Glare & Εστίαση)" : "🔦 Flashlight: ON" : this.lang === "el" ? "💡 Φακός: Ανενεργός" : "💡 Flashlight: OFF",
          "info",
          2500
        ), this.refocusTimers.push(
          setTimeout(() => {
            this.isScanning && this.triggerActiveRefocus();
          }, 100),
          setTimeout(() => {
            this.isScanning && this.triggerActiveRefocus();
          }, 450)
        );
      else {
        let i = !1;
        try {
          await a.applyConstraints({
            advanced: [{ torch: t }]
          }), i = !0;
        } catch (s) {
          console.warn("[Torch] Isolated track.applyConstraints failed:", s);
        }
        i ? (this.isTorchOn = t, this.hasTorch = !0, this.showToast(
          this.isTorchOn ? "🔦 Φακός: Ενεργός" : "💡 Φακός: Ανενεργός",
          "info",
          2e3
        ), this.refocusTimers.push(
          setTimeout(() => {
            this.isScanning && this.triggerActiveRefocus();
          }, 120)
        )) : (this.isTorchOn = !t, this.showToast(
          this.lang === "el" ? "⚠️ Ο φακός δεν υποστηρίζεται σε αυτή την κάμερα." : "⚠️ Torch not supported on this camera.",
          "error",
          3e3
        ));
      }
    },
    // Pinch-to-Zoom Gesture Handlers
    handleTouchStart(a) {
      this.isScanning && a.touches.length === 2 && (this.initialPinchDistance = Math.hypot(
        a.touches[0].clientX - a.touches[1].clientX,
        a.touches[0].clientY - a.touches[1].clientY
      ), this.initialPinchZoom = this.currentZoom);
    },
    handleTouchMove(a) {
      if (!this.isScanning || a.touches.length !== 2 || !this.initialPinchDistance) return;
      const e = Math.hypot(
        a.touches[0].clientX - a.touches[1].clientX,
        a.touches[0].clientY - a.touches[1].clientY
      ) / this.initialPinchDistance, i = this.maxZoom > 1 ? this.maxZoom : 4, s = Math.max(this.minZoom, Math.min(this.initialPinchZoom * e, i));
      this.applySpecificZoom(s);
    },
    handleTouchEnd(a) {
      a.touches.length < 2 && (this.initialPinchDistance = null);
    },
    // Tap-to-Focus Handler (Locks camera focus on tapped point & triggers AF sweep)
    async handleViewportClick(a) {
      if (!this.isScanning) return;
      const t = this.$refs.viewportBox.getBoundingClientRect(), e = a.clientX - t.left, i = a.clientY - t.top;
      this.focusIndicator = { show: !0, x: e, y: i }, this.focusIndicator.timer && clearTimeout(this.focusIndicator.timer), this.focusIndicator.timer = setTimeout(() => {
        this.focusIndicator.show = !1;
      }, 1e3), await this.triggerActiveRefocus();
    },
    // File / Gallery Upload Scan Handler
    triggerFileInput() {
      this.$refs.fileInput && this.$refs.fileInput.click();
    },
    async handleFileUpload(a) {
      const t = a.target.files && a.target.files[0];
      if (t) {
        this.errorMessage = "";
        try {
          const e = new Image(), i = URL.createObjectURL(t);
          try {
            e.src = i, await new Promise((n, l) => {
              e.onload = n, e.onerror = l;
            });
            const s = document.createElement("canvas");
            s.width = e.width, s.height = e.height;
            const o = s.getContext("2d", { willReadFrequently: !0 });
            o.drawImage(e, 0, 0);
            const r = o.getImageData(0, 0, e.width, e.height), c = await y(r, {
              formats: this.zxingFormats,
              tryHarder: !0,
              tryRotate: !0,
              tryInvert: !0,
              tryDownscale: !0
            });
            if (c && c.length > 0) {
              const n = c[0];
              this.handleScanSuccess(
                n.text,
                { result: { format: { formatName: (n.format || "QR_CODE").toUpperCase() } } },
                { bypassCooldown: !0, bypassConsensus: !0 }
              );
              return;
            }
            if (this.nativeBarcodeDetector || await this.checkNativeBarcodeDetector(), this.nativeBarcodeDetector) {
              const n = await this.nativeBarcodeDetector.detect(s);
              if (n && n.length > 0) {
                this.handleScanSuccess(
                  n[0].rawValue,
                  { result: { format: { formatName: (n[0].format || "QR_CODE").toUpperCase() } } },
                  { bypassCooldown: !0, bypassConsensus: !0 }
                );
                return;
              }
            }
          } finally {
            URL.revokeObjectURL(i);
          }
          throw new Error("No barcode detected");
        } catch (e) {
          this.errorMessage = this.lang === "el" ? "Δεν βρέθηκε αναγνωρίσιμο QR ή Barcode στην εικόνα." : "Could not detect a valid QR or Barcode in this image.";
        } finally {
          a.target.value = "";
        }
      }
    },
    playSuccessBeep() {
      try {
        const a = window.AudioContext || window.webkitAudioContext;
        if (!a) return;
        this.audioCtx || (this.audioCtx = new a()), this.audioCtx.state === "suspended" && this.audioCtx.resume();
        const t = this.audioCtx.createOscillator(), e = this.audioCtx.createGain();
        t.type = "sine", t.frequency.setValueAtTime(950, this.audioCtx.currentTime), t.frequency.exponentialRampToValueAtTime(1200, this.audioCtx.currentTime + 0.08), e.gain.setValueAtTime(0.25, this.audioCtx.currentTime), e.gain.exponentialRampToValueAtTime(1e-3, this.audioCtx.currentTime + 0.12), t.connect(e), e.connect(this.audioCtx.destination), t.start(), t.stop(this.audioCtx.currentTime + 0.12);
      } catch (a) {
      }
    },
    formatErrorMessage(a) {
      var t;
      return typeof a == "string" ? a : a.name === "NotAllowedError" || (t = a.message) != null && t.includes("Permission") ? this.lang === "el" ? "Η πρόσβαση στην κάμερα απορρίφθηκε. Παρακαλούμε επιτρέψτε την κάμερα στις ρυθμίσεις του browser." : "Camera permission denied. Please allow camera access in browser settings." : a.name === "NotFoundError" ? this.lang === "el" ? "Δεν βρέθηκε κάμερα στη συσκευή." : "No camera found on this device." : a.name === "NotReadableError" ? this.lang === "el" ? "Η κάμερα χρησιμοποιείται ήδη από άλλη εφαρμογή." : "Camera is already in use by another app." : a.message || "Failed to start camera.";
    }
  }
};
var D = function() {
  var t = this, e = t._self._c;
  return e("div", { staticClass: "scanner-wrapper" }, [e("div", { staticClass: "scanner-top-bar" }, [e("button", { staticClass: "top-btn", attrs: { title: t.lang === "el" ? "Σάρωση από αρχείο εικόνας / συλλογή" : "Scan Image from Gallery / File" }, on: { click: t.triggerFileInput } }, [e("span", { staticClass: "btn-icon" }, [t._v("📁")]), e("span", { staticClass: "btn-label" }, [t._v(t._s(t.lang === "el" ? "Εικόνα" : "File"))])]), e("input", { ref: "fileInput", staticClass: "hidden-file-input", attrs: { type: "file", accept: "image/*" }, on: { change: t.handleFileUpload } }), e("button", { class: ["top-btn", "macro-top-btn", { active: t.isMacroMode }], attrs: { title: t.lang === "el" ? "Macro Mode για πολύ μικρά QR" : "Macro Mode for small QR codes" }, on: { click: t.toggleMacroMode } }, [e("span", { staticClass: "btn-icon" }, [t._v("🌿")]), e("span", { staticClass: "btn-label" }, [t._v("Macro")]), t.isMacroMode ? e("span", { staticClass: "macro-badge-mini" }, [t._v("ON")]) : t._e()]), e("button", { class: ["top-btn", "torch-top-btn", { active: t.isTorchOn, "btn-dim": !t.isScanning }], attrs: { title: t.lang === "el" ? "Άναμμα / Σβήσιμο Φακού Κινητού" : "Toggle Camera Flashlight" }, on: { click: t.toggleTorch } }, [e("span", { staticClass: "btn-icon" }, [t._v(t._s(t.isTorchOn ? "🔦" : "💡"))]), e("span", { staticClass: "btn-label" }, [t._v(t._s(t.isTorchOn ? t.lang === "el" ? "Φακός ON" : "Flash ON" : t.lang === "el" ? "Φακός" : "Flash"))])]), e("button", { staticClass: "top-btn", class: { active: t.showSettings }, on: { click: function(i) {
    t.showSettings = !t.showSettings;
  } } }, [e("span", { staticClass: "btn-icon" }, [t._v("⚙️")]), e("span", { staticClass: "btn-label" }, [t._v(t._s(t.lang === "el" ? "Ρυθμίσεις" : "Tuning"))])])]), t.showSettings ? e("div", { staticClass: "settings-panel" }, [e("div", { staticClass: "panel-header" }, [e("h4", [t._v("🔧 " + t._s(t.lang === "el" ? "Ρυθμίσεις Κάμερας & Σάρωσης" : "Camera & Scanner Settings"))]), e("button", { staticClass: "btn-close", on: { click: function(i) {
    t.showSettings = !1;
  } } }, [t._v("✕")])]), e("div", { staticClass: "setting-group engine-info-group" }, [e("label", [t._v(t._s(t.lang === "el" ? "Μηχανή Σάρωσης:" : "Scanning Engine:"))]), e("div", { staticClass: "engine-status-row" }, [e("span", { staticClass: "engine-pill", class: { "hw-active": t.isNativeDetectorAvailable } }, [t._v(" " + t._s(t.isNativeDetectorAvailable ? "⚡ Android Native ML Kit (BarcodeDetector)" : "⚙️ Software ZXing WASM") + " ")])]), t.isNativeDetectorAvailable ? e("small", [t._v(" " + t._s(t.lang === "el" ? "Ενεργή η native μηχανή του Android (ML Kit) σε πλήρες κάδρο για ακαριαία ανάγνωση QR & Barcode!" : "Native Android Google ML Kit active on full GPU stream for instant QR & Barcode reading!") + " ")]) : e("small", [t._v(" " + t._s(t.lang === "el" ? "Χρήση μηχανής ZXing WebAssembly σε πλήρες κάδρο." : "Using ZXing WebAssembly engine on full frame.") + " ")])]), !t.formats || t.formats.length === 0 ? e("div", { staticClass: "setting-group" }, [e("label", [t._v(t._s(t.lang === "el" ? "Τύποι Κωδικών:" : "Code Formats:"))]), e("div", { staticClass: "pill-group" }, [e("button", { class: ["pill-btn", { selected: t.localQrOnly }], on: { click: function(i) {
    return t.setQrOnly(!0);
  } } }, [t._v(" 🎯 " + t._s(t.lang === "el" ? "Μόνο QR (Προτεινόμενο για ΑΑΔΕ)" : "QR Only") + " ")]), e("button", { class: ["pill-btn", { selected: !t.localQrOnly }], on: { click: function(i) {
    return t.setQrOnly(!1);
  } } }, [t._v(" 🏷️ " + t._s((t.lang === "el", "QR + Barcodes")) + " ")])])]) : t._e(), t.cameras.length > 0 ? e("div", { staticClass: "setting-group camera-selection-group" }, [e("label", [t._v("📷 " + t._s(t.lang === "el" ? "Πίσω Κάμερα (Αυτόματη επιλογή):" : "Rear Camera (Auto-Selected):"))]), e("select", { directives: [{ name: "model", rawName: "v-model", value: t.selectedCameraId, expression: "selectedCameraId" }], staticClass: "camera-select-dropdown", on: { change: [function(i) {
    var s = Array.prototype.filter.call(i.target.options, function(o) {
      return o.selected;
    }).map(function(o) {
      var r = "_value" in o ? o._value : o.value;
      return r;
    });
    t.selectedCameraId = i.target.multiple ? s : s[0];
  }, t.onCameraSelectChange] } }, t._l(t.cameras, function(i, s) {
    return e("option", { key: i.id, domProps: { value: i.id } }, [t._v(" " + t._s(t.isCameraZero(i) ? "⭐ " + (i.label || "Camera 0") + " (" + (t.lang === "el" ? "Κύρια - Φακός & AF" : "Main - Flash & AF") + ")" : i.label || `Camera ${s + 1}`) + " ")]);
  }), 0), e("div", { staticClass: "camera-caps-summary" }, [e("span", { staticClass: "cap-tag", class: { "cap-ok": t.hasTorch, "cap-no": !t.hasTorch } }, [t._v(" " + t._s(t.hasTorch ? "🔦 Φακός LED: ΝΑΙ" : "💡 Φακός LED: ΟΧΙ") + " ")]), e("span", { staticClass: "cap-tag cap-ok" }, [t._v(" 🎯 Autofocus: ΝΑΙ ")]), t.videoResolution ? e("span", { staticClass: "cap-tag" }, [t._v(" 📐 " + t._s(t.videoResolution) + " ")]) : t._e(), t.maxZoom > 1 ? e("span", { staticClass: "cap-tag" }, [t._v(" 🔍 Zoom: " + t._s(t.maxZoom.toFixed(1)) + "x ")]) : t._e()])]) : t._e(), e("div", { staticClass: "setting-group macro-setting-box" }, [e("div", { staticClass: "setting-row" }, [e("label", [t._v("🌿 " + t._s(t.lang === "el" ? "Λειτουργία Macro (Πολύ μικρά QR)" : "Macro Mode (Small QR Codes)"))]), e("button", { class: ["pill-btn", { selected: t.isMacroMode }], on: { click: t.toggleMacroMode } }, [t._v(" " + t._s(t.isMacroMode ? "✔ " + (t.lang === "el" ? "ΕΝΕΡΓΟ" : "ACTIVE") : t.lang === "el" ? "ΑΝΕΝΕΡΓΟ" : "OFF") + " ")])]), e("small", [t._v(t._s(t.lang === "el" ? "Εφαρμόζει zoom εστίασης για πολύ μικρά QR codes από απόσταση 12-18cm." : "Applies zoom and close-range focus for small QR codes at 12-18cm."))]), t.isMacroMode ? e("div", { staticClass: "macro-sub-settings" }, [e("label", [t._v(t._s(t.lang === "el" ? "Επίπεδο Macro Zoom:" : "Macro Zoom Level:") + " " + t._s(t.macroZoomLevel) + "x")]), e("input", { directives: [{ name: "model", rawName: "v-model.number", value: t.macroZoomLevel, expression: "macroZoomLevel", modifiers: { number: !0 } }], attrs: { type: "range", min: "1.5", max: t.maxZoom > 1 ? t.maxZoom : 4, step: "0.5" }, domProps: { value: t.macroZoomLevel }, on: { input: t.onMacroZoomChanged, __r: function(i) {
    t.macroZoomLevel = t._n(i.target.value);
  }, blur: function(i) {
    return t.$forceUpdate();
  } } })]) : t._e()]), e("div", { staticClass: "setting-group filter-setting-box" }, [e("label", [t._v(t._s(t.lang === "el" ? "Εικόνα & Φίλτρα:" : "Image & Filters:"))]), e("div", { staticClass: "pill-group" }, [e("button", { class: ["pill-btn", { selected: t.isFlipped }], attrs: { title: t.lang === "el" ? "Χρήσιμο αν η κάμερα δείχνει τα γράμματα ανάποδα" : "Useful if camera mirrors text" }, on: { click: t.toggleFlip } }, [t._v(" 🪞 " + t._s(t.lang === "el" ? "Αντιστροφή Καθρέφτη (Flip)" : "Mirror Flip") + " ")]), e("button", { class: ["pill-btn", { selected: t.isHighContrast }], attrs: { title: t.lang === "el" ? "Αυξάνει την αντίθεση σε γυαλιστερές επιφάνειες" : "Boosts contrast on glossy packaging" }, on: { click: function(i) {
    t.isHighContrast = !t.isHighContrast;
  } } }, [t._v(" 🌓 " + t._s(t.lang === "el" ? "Ενίσχυση Αντίθεσης" : "High Contrast") + " ")])])]), e("div", { staticClass: "setting-group" }, [e("label", [t._v(t._s(t.lang === "el" ? "Περιοχή Σάρωσης:" : "Scan Area Mode:"))]), e("div", { staticClass: "pill-group" }, [e("button", { class: ["pill-btn", { selected: t.scanAreaMode === "full" }], on: { click: function(i) {
    return t.setScanAreaMode("full");
  } } }, [t._v(" 🌐 " + t._s(t.lang === "el" ? "Πλήρης Οθόνη (Όλα τα μεγέθη)" : "Full Viewport") + " ")]), e("button", { class: ["pill-btn", { selected: t.scanAreaMode === "box" }], on: { click: function(i) {
    return t.setScanAreaMode("box");
  } } }, [t._v(" 🎯 " + t._s(t.lang === "el" ? "Στοχευμένο Πλαίσιο" : "Target Box") + " ")])])]), t.scanAreaMode === "box" ? e("div", { staticClass: "setting-group" }, [e("label", [t._v(t._s(t.lang === "el" ? "Μέγεθος Πλαισίου:" : "Box Size:") + " " + t._s(t.localCrop) + "%")]), e("input", { directives: [{ name: "model", rawName: "v-model.number", value: t.localCrop, expression: "localCrop", modifiers: { number: !0 } }], attrs: { type: "range", min: "30", max: "95" }, domProps: { value: t.localCrop }, on: { __r: function(i) {
    t.localCrop = t._n(i.target.value);
  }, blur: function(i) {
    return t.$forceUpdate();
  } } })]) : t._e(), t.maxZoom > 1 ? e("div", { staticClass: "setting-group" }, [e("label", [t._v("Manual Zoom: " + t._s(t.currentZoom.toFixed(1)) + "x")]), e("input", { directives: [{ name: "model", rawName: "v-model.number", value: t.currentZoom, expression: "currentZoom", modifiers: { number: !0 } }], attrs: { type: "range", min: t.minZoom, max: t.maxZoom, step: "0.1" }, domProps: { value: t.currentZoom }, on: { input: function(i) {
    return t.applySpecificZoom(t.currentZoom);
  }, __r: function(i) {
    t.currentZoom = t._n(i.target.value);
  }, blur: function(i) {
    return t.$forceUpdate();
  } } })]) : t._e(), e("div", { staticClass: "setting-group toggles-row" }, [e("label", { staticClass: "checkbox-label" }, [e("input", { directives: [{ name: "model", rawName: "v-model", value: t.localSound, expression: "localSound" }], attrs: { type: "checkbox" }, domProps: { checked: Array.isArray(t.localSound) ? t._i(t.localSound, null) > -1 : t.localSound }, on: { change: function(i) {
    var s = t.localSound, o = i.target, r = !!o.checked;
    if (Array.isArray(s)) {
      var c = null, n = t._i(s, c);
      o.checked ? n < 0 && (t.localSound = s.concat([c])) : n > -1 && (t.localSound = s.slice(0, n).concat(s.slice(n + 1)));
    } else
      t.localSound = r;
  } } }), e("span", [t._v("🔔 " + t._s(t.lang === "el" ? "Ήχος Σάρωσης" : "Beep Sound"))])]), e("label", { staticClass: "checkbox-label" }, [e("input", { directives: [{ name: "model", rawName: "v-model", value: t.localVibrate, expression: "localVibrate" }], attrs: { type: "checkbox" }, domProps: { checked: Array.isArray(t.localVibrate) ? t._i(t.localVibrate, null) > -1 : t.localVibrate }, on: { change: function(i) {
    var s = t.localVibrate, o = i.target, r = !!o.checked;
    if (Array.isArray(s)) {
      var c = null, n = t._i(s, c);
      o.checked ? n < 0 && (t.localVibrate = s.concat([c])) : n > -1 && (t.localVibrate = s.slice(0, n).concat(s.slice(n + 1)));
    } else
      t.localVibrate = r;
  } } }), e("span", [t._v("📳 " + t._s(t.lang === "el" ? "Δόνηση" : "Vibration"))])])]), e("div", { staticClass: "setting-group", staticStyle: { "margin-top": "12px", "margin-bottom": "0" } }, [e("label", { staticClass: "checkbox-label" }, [e("input", { directives: [{ name: "model", rawName: "v-model", value: t.localPreventConsecutive, expression: "localPreventConsecutive" }], attrs: { type: "checkbox" }, domProps: { checked: Array.isArray(t.localPreventConsecutive) ? t._i(t.localPreventConsecutive, null) > -1 : t.localPreventConsecutive }, on: { change: function(i) {
    var s = t.localPreventConsecutive, o = i.target, r = !!o.checked;
    if (Array.isArray(s)) {
      var c = null, n = t._i(s, c);
      o.checked ? n < 0 && (t.localPreventConsecutive = s.concat([c])) : n > -1 && (t.localPreventConsecutive = s.slice(0, n).concat(s.slice(n + 1)));
    } else
      t.localPreventConsecutive = r;
  } } }), e("span", [t._v("🛡️ " + t._s(t.lang === "el" ? "Αποφυγή διπλής σάρωσης στη σειρά" : "Block consecutive duplicate scans"))])]), e("small", [t._v(t._s(t.lang === "el" ? "Δεν ξανασαρώνει τον ίδιο κωδικό αν βγει και ξαναμπεί στο κάδρο, μέχρι να σαρωθεί άλλος." : "Ignores the same code re-entering frame until a different code is scanned."))])])]) : t._e(), e("div", { staticClass: "action-bar action-bar-top" }, [t.isScanning ? e("div", { staticClass: "action-bar-split" }, [t.isScanPaused ? e("button", { staticClass: "mobicam-btn mobicam-btn-primary", on: { click: t.resumeScanning } }, [t._v(" ▶ " + t._s(t.lang === "el" ? "Επόμενη Σάρωση" : "Scan Next") + " ")]) : t._e(), e("button", { staticClass: "mobicam-btn mobicam-btn-danger", on: { click: t.stopScanning } }, [t._v(" ⏹ " + t._s(t.lang === "el" ? "Διακοπή Σάρωσης" : "Stop Scanner") + " ")])]) : e("button", { staticClass: "mobicam-btn mobicam-btn-primary", attrs: { disabled: t.isInitializing }, on: { click: t.startScanning } }, [t.isInitializing ? e("span", { staticClass: "spinner" }, [t._v("⏳ " + t._s(t.lang === "el" ? "Εκκίνηση Κάμερας..." : "Starting Camera..."))]) : e("span", [t._v("▶ " + t._s(t.lang === "el" ? "Έναρξη Σάρωσης (Live)" : "Start Scanner (Live)"))])])]), e("div", { ref: "viewportBox", staticClass: "viewport-box", class: { "macro-active-viewport": t.isMacroMode, "is-idle": !t.isScanning }, on: { touchstart: t.handleTouchStart, touchmove: t.handleTouchMove, touchend: t.handleTouchEnd, click: t.handleViewportClick } }, [e("transition", { attrs: { name: "toast-fade" } }, [t.toastMessage ? e("div", { class: ["scanner-toast", `toast-${t.toastType}`] }, [e("span", [t._v(t._s(t.toastMessage))])]) : t._e()]), e("div", { directives: [{ name: "show", rawName: "v-show", value: t.isScanning, expression: "isScanning" }], staticClass: "qr-video-target", style: t.cssZoomTransform, attrs: { id: t.elementId } }, [e("video", { ref: "videoEl", staticClass: "scanner-video", attrs: { autoplay: "", playsinline: "", muted: "" }, domProps: { muted: !0 } })]), t.focusIndicator.show ? e("div", { staticClass: "focus-indicator", class: { "macro-focus": t.isMacroMode }, style: { left: t.focusIndicator.x + "px", top: t.focusIndicator.y + "px" } }) : t._e(), t.detectedBox.show ? e("div", { staticClass: "detected-box-overlay", style: {
    left: t.detectedBox.x + "px",
    top: t.detectedBox.y + "px",
    width: t.detectedBox.w + "px",
    height: t.detectedBox.h + "px"
  } }) : t._e(), t.isScanning ? t._e() : e("div", { staticClass: "idle-placeholder", on: { click: function(i) {
    return i.stopPropagation(), t.startScanning.apply(null, arguments);
  } } }, [t._m(0), e("p", { staticClass: "idle-text" }, [t._v(t._s(t.lang === "el" ? "Η κάμερα είναι σε αναμονή" : "Camera is in standby"))]), e("span", { staticClass: "idle-sub" }, [t._v(t._s(t.lang === "el" ? "Πατήστε εδώ για έναρξη ή ανεβάστε αρχείο εικόνας" : "Tap here to start or upload an image file"))])]), t.isScanning && t.isScanPaused ? e("div", { staticClass: "paused-overlay", on: { click: function(i) {
    return i.stopPropagation(), t.resumeScanning.apply(null, arguments);
  } } }, [e("div", { staticClass: "paused-pill" }, [e("span", [t._v("✔ " + t._s(t.lang === "el" ? "Σαρώθηκε! Πατήστε για επόμενο" : "Scanned! Tap to scan next"))])])]) : t._e(), t.isScanning && !t.isScanPaused ? e("div", { staticClass: "viewfinder-overlay", class: { "box-mode": t.scanAreaMode === "box", "macro-overlay": t.isMacroMode } }, [e("div", { staticClass: "reticle-box", class: { "macro-reticle": t.isMacroMode }, style: t.reticleBoxStyle }, [t.showLaser ? e("div", { staticClass: "laser-beam", class: { "laser-macro": t.isMacroMode } }) : t._e(), e("div", { staticClass: "corner top-left" }), e("div", { staticClass: "corner top-right" }), e("div", { staticClass: "corner bottom-left" }), e("div", { staticClass: "corner bottom-right" }), t.isMacroMode ? e("div", { staticClass: "macro-crosshair" }, [e("div", { staticClass: "crosshair-h" }), e("div", { staticClass: "crosshair-v" }), e("div", { staticClass: "crosshair-box" })]) : t._e()]), t.scanFlashActive ? e("div", { staticClass: "scan-flash-overlay" }) : t._e()]) : t._e(), t.isScanning && t.isMacroMode ? e("div", { staticClass: "macro-hud-badge" }, [e("span", { staticClass: "macro-glow-dot" }), e("span", [t._v("🌿 MACRO " + t._s(t.currentZoom > 1 ? t.currentZoom.toFixed(1) + "x" : "ACTIVE"))])]) : t._e(), t.isScanning ? e("div", { staticClass: "floating-overlay-controls" }, [e("button", { class: ["icon-btn", "macro-btn", { active: t.isMacroMode }], attrs: { title: t.lang === "el" ? "Macro Mode (για ένσημα & μικρά QR)" : "Macro Mode (for tiny QR & stamps)" }, on: { click: function(i) {
    return i.stopPropagation(), t.toggleMacroMode.apply(null, arguments);
  } } }, [t._v(" 🌿 ")]), e("button", { class: ["icon-btn", "flip-btn", { active: t.isFlipped }], attrs: { title: t.lang === "el" ? "Αντιστροφή Καθρέφτη (Flip)" : "Mirror Flip" }, on: { click: function(i) {
    return i.stopPropagation(), t.toggleFlip.apply(null, arguments);
  } } }, [t._v(" 🪞 ")]), e("button", { class: ["icon-btn", "contrast-btn", { active: t.isHighContrast }], attrs: { title: t.lang === "el" ? "Ενίσχυση Αντίθεσης" : "Contrast Boost" }, on: { click: function(i) {
    i.stopPropagation(), t.isHighContrast = !t.isHighContrast;
  } } }, [t._v(" 🌓 ")]), e("button", { class: ["icon-btn", "torch-btn", { active: t.isTorchOn }], attrs: { title: t.lang === "el" ? "Άναμμα / Σβήσιμο Φακού" : "Flashlight" }, on: { click: function(i) {
    return i.stopPropagation(), t.toggleTorch.apply(null, arguments);
  } } }, [t._v(" " + t._s(t.isTorchOn ? "🔦" : "💡") + " ")]), t.cameras.length > 1 ? e("button", { staticClass: "icon-btn", attrs: { title: t.lang === "el" ? "Εναλλαγή Κάμερας" : "Switch Camera" }, on: { click: function(i) {
    return i.stopPropagation(), t.cycleCamera.apply(null, arguments);
  } } }, [t._v(" 🔄 ")]) : t._e()]) : t._e(), t.isScanning ? e("div", { staticClass: "floating-zoom-bar" }, t._l(t.availableZoomPresets, function(i) {
    return e("button", { key: i.val, class: ["zoom-pill", { active: Math.abs(t.currentZoom - i.val) < 0.2, "macro-pill": i.isMacro }], on: { click: function(s) {
      return s.stopPropagation(), t.applySpecificZoom(i.val);
    } } }, [t._v(" " + t._s(i.label) + " ")]);
  }), 0) : t._e()], 1), t.isScanning && t.isMacroMode && t.macroGuidanceVisible ? e("div", { staticClass: "macro-guidance-chip" }, [e("span", { staticClass: "chip-text" }, [t._v(" 🌿 "), e("strong", [t._v(t._s(t.lang === "el" ? "Συμβουλή Macro:" : "Macro Tip:"))]), t._v(" " + t._s(t.lang === "el" ? "Κρατήστε το κινητό στα 12-18cm και αγγίξτε την οθόνη (Tap) πάνω στο QR για να κλειδώσει η εστίαση!" : "Hold phone at 12-18cm and tap the screen on the QR to lock focus!") + " ")]), e("button", { staticClass: "chip-dismiss", on: { click: function(i) {
    t.macroGuidanceVisible = !1;
  } } }, [t._v("✕")])]) : t._e(), t.isScanning && t.isTorchOn && t.torchGuidanceVisible ? e("div", { staticClass: "torch-guidance-chip" }, [e("span", { staticClass: "chip-text" }, [t._v(" 🔦 "), e("strong", [t._v(t._s(t.lang === "el" ? "Συμβουλή Φακού:" : "Torch Tip:"))]), t._v(" " + t._s(t.lang === "el" ? "Κρατήστε απόσταση 15-20 εκ. για αποφυγή αντανάκλασης. Αγγίξτε την οθόνη (Tap) για άμεση εστίαση!" : "Hold 15-20cm away to avoid glare. Tap screen to refocus!") + " ")]), e("button", { staticClass: "chip-dismiss", on: { click: function(i) {
    t.torchGuidanceVisible = !1;
  } } }, [t._v("✕")])]) : t._e(), t.isScanning ? e("div", { staticClass: "status-badges-container" }, [e("div", { staticClass: "badge-row" }, [e("span", { staticClass: "info-badge engine-badge" }, [t._v(" " + t._s(t.isNativeDetectorAvailable ? "⚡ Google Lens ML Kit" : "⚙️ SW ZXing") + " ")]), t.videoResolution ? e("span", { staticClass: "info-badge camera-badge" }, [t._v(" 📐 " + t._s(t.videoResolution) + " ")]) : t._e(), e("span", { staticClass: "info-badge", class: t.isMacroMode ? "macro-status-badge" : "mode-badge" }, [t._v(" " + t._s(t.isMacroMode ? "🌿 Macro Mode" : t.localQrOnly ? "🎯 QR Only" : "⚡ QR + Barcodes") + " ")]), t.isHighContrast ? e("span", { staticClass: "info-badge contrast-badge" }, [t._v(" 🌓 High Contrast ")]) : t._e(), t.currentZoom > 1 ? e("span", { staticClass: "info-badge zoom-badge" }, [t._v(" 🔍 " + t._s(t.currentZoom.toFixed(1)) + "x ")]) : t._e(), t.isTorchOn ? e("span", { staticClass: "info-badge torch-active-badge" }, [t._v(" 🔦 " + t._s(t.lang === "el" ? "Φακός ON" : "Flash ON") + " ")]) : t._e()])]) : t._e(), t.errorMessage ? e("div", { staticClass: "error-banner" }, [e("span", [t._v("⚠️ " + t._s(t.errorMessage))]), e("button", { staticClass: "btn-dismiss-err", on: { click: function(i) {
    t.errorMessage = "";
  } } }, [t._v("✕")])]) : t._e()]);
}, Z = [function() {
  var a = this, t = a._self._c;
  return t("div", { staticClass: "idle-icon-wrapper" }, [t("div", { staticClass: "idle-icon" }, [a._v("📷")]), t("div", { staticClass: "idle-ring" })]);
}], F = /* @__PURE__ */ S(
  A,
  D,
  Z,
  !1,
  null,
  "8ce345d7"
);
const k = F.exports, I = [
  /(^|\.)aade\.gr$/i,
  /(^|\.)primer\.gr$/i
], R = /\/(mydata|registertransfer|deliverynote)\b/i;
function B(a) {
  if (!a || typeof a != "string") return null;
  const t = a.trim();
  try {
    const e = new URL(t);
    if (e.protocol !== "http:" && e.protocol !== "https:")
      return null;
    const i = I.some((n) => n.test(e.hostname)), s = R.test(e.pathname);
    if (!i && !s)
      return null;
    const o = e.searchParams.get("mark") || e.searchParams.get("MARK") || null, r = e.searchParams.get("groupId") || e.searchParams.get("groupid") || null, c = !!r || /group/i.test(e.pathname);
    return {
      type: "aade_delivery",
      title: "Ψηφιακό Δελτίο Αποστολής (ΑΑΔΕ myDATA)",
      url: t,
      qrUrl: t,
      hostname: e.hostname,
      mark: o,
      groupId: r,
      isGroupQr: c,
      isAadeDeliveryNote: !0,
      raw: t
    };
  } catch (e) {
    return null;
  }
}
function P(a, t = "") {
  if (!a || typeof a != "string")
    return { type: "text", text: "" };
  const e = a.trim();
  if (e.startsWith("WIFI:") || e.startsWith("wifi:")) {
    const r = e.match(/S:([^;]+)/i), c = e.match(/P:([^;]+)/i), n = e.match(/T:([^;]+)/i), l = e.match(/H:([^;]+)/i);
    return {
      type: "wifi",
      title: "WiFi Network",
      ssid: r ? r[1] : "Unknown SSID",
      password: c ? c[1] : "",
      security: n ? n[1] : "WPA",
      hidden: l ? l[1] === "true" : !1,
      raw: e
    };
  }
  if (e.startsWith("BEGIN:VCARD") || e.startsWith("begin:vcard")) {
    const r = e.match(/\nFN:(.+)/i) || e.match(/FN:(.+)/i), c = e.match(/\nTEL[^:]*:(.+)/i) || e.match(/TEL[^:]*:(.+)/i), n = e.match(/\nEMAIL[^:]*:(.+)/i) || e.match(/EMAIL[^:]*:(.+)/i), l = e.match(/\nORG:(.+)/i) || e.match(/ORG:(.+)/i), h = e.match(/\nTITLE:(.+)/i) || e.match(/TITLE:(.+)/i);
    return {
      type: "vcard",
      title: "Contact Card (vCard)",
      name: r ? r[1].trim() : "Contact",
      phone: c ? c[1].trim() : "",
      email: n ? n[1].trim() : "",
      org: l ? l[1].trim() : "",
      jobTitle: h ? h[1].trim() : "",
      raw: e
    };
  }
  const i = B(e);
  if (i)
    return i;
  try {
    const r = new URL(e);
    if (r.protocol === "http:" || r.protocol === "https:")
      return {
        type: "url",
        title: "Web Link",
        url: e,
        hostname: r.hostname,
        raw: e
      };
  } catch (r) {
  }
  if (e.startsWith("tel:") || e.startsWith("TEL:")) {
    const r = e.replace(/^tel:/i, "").trim();
    return {
      type: "tel",
      title: "Phone Number",
      phone: r,
      actionUrl: `tel:${r}`,
      raw: e
    };
  }
  if (e.startsWith("mailto:") || e.startsWith("MAILTO:"))
    return {
      type: "email",
      title: "Email Address",
      email: e.replace(/^mailto:/i, "").split("?")[0].trim(),
      actionUrl: e,
      raw: e
    };
  if (e.startsWith("sms:") || e.startsWith("SMS:") || e.startsWith("smsto:")) {
    const r = e.replace(/^(sms:|smsto:)/i, "").split(":"), c = r[0] ? r[0].trim() : "", n = r[1] ? r[1].trim() : "";
    return {
      type: "sms",
      title: "SMS Message",
      number: c,
      body: n,
      actionUrl: `sms:${c}`,
      raw: e
    };
  }
  if (e.startsWith("geo:")) {
    const r = e.replace(/^geo:/i, "").split("?")[0].split(","), c = r[0], n = r[1];
    return {
      type: "geo",
      title: "Geographic Location",
      lat: c,
      lng: n,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${c},${n}`,
      raw: e
    };
  }
  const s = /^\d{8,14}$/.test(e);
  return /EAN|UPC/i.test(t) || s && (e.length === 8 || e.length === 12 || e.length === 13 || e.length === 14) ? {
    type: "product",
    title: "Product Barcode",
    code: e,
    formatName: t || "EAN/UPC",
    searchUrl: `https://www.google.com/search?q=${e}`,
    openFoodFactsUrl: `https://world.openfoodfacts.org/product/${e}`,
    barcodeLookupUrl: `https://www.barcodelookup.com/${e}`,
    raw: e
  } : {
    type: "text",
    title: "Text / Code",
    text: e,
    raw: e
  };
}
function N(a, t = "scanned_codes.csv") {
  if (!a || a.length === 0) return;
  const e = ["Timestamp", "Date", "Time", "Format", "Type", "Content"], i = a.map((o) => {
    var p;
    const r = new Date(o.time), c = r.toISOString().split("T")[0], n = r.toLocaleTimeString(), l = ((p = o.parsed) == null ? void 0 : p.type) || "text", h = (o.text || "").replace(/"/g, '""');
    return `"${o.time}","${c}","${n}","${o.formatName || ""}","${l}","${h}"`;
  }), s = "\uFEFF" + [e.join(","), ...i].join(`\r
`);
  b(s, t, "text/csv;charset=utf-8;");
}
function L(a, t = "scanned_codes.json") {
  if (!a || a.length === 0) return;
  const e = JSON.stringify(a, null, 2);
  b(e, t, "application/json;charset=utf-8;");
}
function E(a, t = "scanned_codes.txt") {
  if (!a || a.length === 0) return;
  const e = a.map((i, s) => `[${s + 1}] ${i.timeFormatted} (${i.formatName}): ${i.text}`);
  b(e.join(`\r
`), t, "text/plain;charset=utf-8;");
}
function b(a, t, e) {
  const i = new Blob([a], { type: e }), s = URL.createObjectURL(i), o = document.createElement("a");
  o.setAttribute("href", s), o.setAttribute("download", t), document.body.appendChild(o), o.click(), document.body.removeChild(o), URL.revokeObjectURL(s);
}
function $(a) {
  a.component("BarcodeScanner", k);
}
export {
  k as BarcodeScanner,
  k as default,
  N as exportToCSV,
  L as exportToJSON,
  E as exportToTXT,
  $ as install,
  B as parseAadeDeliveryUrl,
  P as parseScanResult
};
