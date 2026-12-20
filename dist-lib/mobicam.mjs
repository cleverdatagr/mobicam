import { readBarcodesFromImageData as P, setZXingModuleOverrides as N } from "zxing-wasm/reader";
import { p as U, a as $ } from "./parser-C5q_qK6k.js";
import { i as at } from "./parser-C5q_qK6k.js";
function H(a, t, e, i, s, n, o, c) {
  var r = typeof a == "function" ? a.options : a;
  return t && (r.render = t, r.staticRenderFns = e, r._compiled = !0), r._scopeId = "data-v-" + n, {
    exports: a,
    options: r
  };
}
const F = {
  formats: ["QRCode"],
  tryHarder: !0,
  tryRotate: !0,
  tryInvert: !0,
  tryDownscale: !0,
  maxNumberOfSymbols: 1
}, X = {
  name: "QrScanner",
  props: {
    elementId: {
      type: String,
      default: "qr-reader-view"
    },
    autoStart: {
      type: Boolean,
      default: !1
    },
    urlOnly: {
      type: Boolean,
      default: !0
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
    preventConsecutive: {
      type: Boolean,
      default: !0
    },
    showLaser: {
      type: Boolean,
      default: !0
    },
    showAdvanced: {
      type: Boolean,
      default: !1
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
      lastInvalidToastAt: 0,
      recentScans: {},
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
      audioCtx: null,
      isNativeDetectorAvailable: !1,
      nativeBarcodeDetector: null,
      nativeScanTimer: null,
      scanFlashActive: !1,
      videoResolution: "",
      cropCanvas: null,
      cropCtx: null,
      isDetecting: !1,
      frameTick: 0,
      wasmTick: 0,
      detectedBox: {
        show: !1,
        x: 0,
        y: 0,
        w: 0,
        h: 0
      },
      isMacroMode: !1,
      hasMacroCamera: !1,
      macroCameraId: null,
      normalCameraId: null,
      digitalZoomFallback: 1,
      isFlipped: !1,
      isHighContrast: !1,
      showSettings: !1,
      localUrlOnly: this.urlOnly,
      scanAreaMode: "full",
      localCrop: 65,
      localSound: this.soundOnScan,
      localVibrate: this.vibrateOnScan,
      localPreventConsecutive: this.preventConsecutive,
      currentZoom: 1,
      minZoom: 1,
      maxZoom: 1,
      initialPinchDistance: null,
      initialPinchZoom: 1,
      focusIndicator: {
        show: !1,
        x: 0,
        y: 0,
        timer: null
      }
    };
  },
  computed: {
    cssZoomTransform() {
      const a = [];
      this.isFlipped && a.push("scaleX(-1)"), this.digitalZoomFallback > 1 && a.push(`scale(${this.digitalZoomFallback})`);
      const t = {};
      return a.length > 0 && (t.transform = a.join(" "), t.transformOrigin = "center center", t.transition = "transform 0.2s ease"), this.isHighContrast && (t.filter = "contrast(1.65) brightness(1.08) grayscale(0.85)"), t;
    },
    availableZoomPresets() {
      const a = [];
      this.minZoom < 0.95 && a.push({ label: `${Number(this.minZoom.toFixed(1))}x`, val: this.minZoom }), a.push({ label: "1x", val: 1 });
      const t = this.maxZoom > 1 ? this.maxZoom : 3;
      return [1.5, 2, 3].forEach((e) => {
        e <= t + 0.05 && a.push({ label: `${e}x`, val: e });
      }), this.maxZoom > 3.1 && !a.some((e) => Math.abs(e.val - this.maxZoom) < 0.15) && a.push({ label: `${this.maxZoom.toFixed(1)}x`, val: this.maxZoom }), a;
    },
    reticleBoxStyle() {
      if (this.scanAreaMode === "full")
        return {
          width: "84%",
          height: "84%",
          top: "8%",
          left: "8%"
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
    urlOnly(a) {
      this.localUrlOnly = a;
    },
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
    }
  },
  mounted() {
    this.configureZXingWasmPath(this.wasmPath), this.initNativeQrDetector(), this._onVisibilityChange = () => this.handlePageVisibilityChange(), this._onWindowWake = () => this.handleWindowWake(), typeof document != "undefined" && document.addEventListener("visibilitychange", this._onVisibilityChange), typeof window != "undefined" && (window.addEventListener("pageshow", this._onWindowWake), window.addEventListener("focus", this._onWindowWake)), this.autoStart && this.startScanning();
  },
  beforeDestroy() {
    typeof document != "undefined" && this._onVisibilityChange && document.removeEventListener("visibilitychange", this._onVisibilityChange), typeof window != "undefined" && this._onWindowWake && (window.removeEventListener("pageshow", this._onWindowWake), window.removeEventListener("focus", this._onWindowWake)), this._wakeTimer && (clearTimeout(this._wakeTimer), this._wakeTimer = null), this.cleanupScanner(), this.audioCtx && typeof this.audioCtx.close == "function" && (this.audioCtx.close().catch(() => {
    }), this.audioCtx = null);
  },
  methods: {
    configureZXingWasmPath(a) {
      if (!a) return;
      const t = a.endsWith("/") ? a : `${a}/`;
      N({
        locateFile: (e) => `${t}${e}`
      });
    },
    clearTimers() {
      this.startLoopTimer && (clearTimeout(this.startLoopTimer), this.startLoopTimer = null), this.refocusTimers.length > 0 && (this.refocusTimers.forEach((a) => clearTimeout(a)), this.refocusTimers = []), this.detectedBoxTimer && (clearTimeout(this.detectedBoxTimer), this.detectedBoxTimer = null), this.scanFlashTimer && (clearTimeout(this.scanFlashTimer), this.scanFlashTimer = null), this.toastTimer && (clearTimeout(this.toastTimer), this.toastTimer = null), this.focusIndicator.timer && (clearTimeout(this.focusIndicator.timer), this.focusIndicator.timer = null);
    },
    pauseScanning() {
      !this.isScanning || this.isScanPaused || (this.isScanPaused = !0, this.$emit("paused", !0));
    },
    resumeScanning(a = {}) {
      const { keepDedupe: t = !1 } = a || {};
      if (this.isScanning) {
        if (this.isScanPaused = !1, !t) {
          const e = this.lastConfirmedText;
          this.resetDedupe(), e && this.cooldownMs > 0 && (this.recentScans[e] = Date.now());
        }
        this.$emit("paused", !1);
      }
    },
    resetDedupe() {
      this.lastConfirmedText = "", this.lastDuplicateToastAt = 0, this.lastInvalidToastAt = 0, this.recentScans = {};
    },
    async initNativeQrDetector() {
      if (typeof window == "undefined" || !("BarcodeDetector" in window)) {
        this.isNativeDetectorAvailable = !1, this.nativeBarcodeDetector = null;
        return;
      }
      try {
        const a = await window.BarcodeDetector.getSupportedFormats();
        Array.isArray(a) && a.includes("qr_code") ? (this.nativeBarcodeDetector = new window.BarcodeDetector({ formats: ["qr_code"] }), this.isNativeDetectorAvailable = !0) : (this.nativeBarcodeDetector = null, this.isNativeDetectorAvailable = !1);
      } catch (a) {
        try {
          this.nativeBarcodeDetector = new window.BarcodeDetector({ formats: ["qr_code"] }), this.isNativeDetectorAvailable = !0;
        } catch (t) {
          this.nativeBarcodeDetector = null, this.isNativeDetectorAvailable = !1;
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
    async toggleMacroMode() {
      if (!this.hasMacroCamera || !this.macroCameraId) {
        this.showToast(
          this.lang === "el" ? "Δεν εντοπίστηκε ξεχωριστός φακός Macro" : "No separate macro lens detected",
          "info",
          2e3
        );
        return;
      }
      this.isMacroMode ? (this.selectedCameraId = this.normalCameraId || this.cameras[0] && this.cameras[0].id || null, this.isMacroMode = !1) : (this.selectedCameraId = this.macroCameraId, this.isMacroMode = !0), this.isScanning && await this.restartScanner();
    },
    setScanAreaMode(a) {
      this.scanAreaMode !== a && (this.scanAreaMode = a);
    },
    async restartScanner() {
      this.isScanning && (await this.stopScanning(), await this.startScanning());
    },
    showToast(a, t = "info", e = 3e3) {
      this.toastMessage = a, this.toastType = t, this.toastTimer && clearTimeout(this.toastTimer), this.toastTimer = setTimeout(() => {
        this.toastMessage = "";
      }, e);
    },
    emitError(a, t) {
      const e = t || this.formatErrorMessage(a);
      this.errorMessage = e, this.$emit("error", {
        name: a && a.name || "ScannerError",
        message: e,
        raw: a || null
      });
    },
    async onCameraSelectChange() {
      this.isMacroMode = !!(this.macroCameraId && this.selectedCameraId === this.macroCameraId), await this.restartScanner();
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
        const t = (await navigator.mediaDevices.enumerateDevices()).filter((n) => n.kind === "videoinput").map((n) => ({ id: n.deviceId, label: n.label || "" }));
        if (t.length === 0 || t.every((n) => !n.label))
          return !1;
        const e = t.filter((n) => {
          const o = n.label.toLowerCase();
          return !(!(o.includes("facing back") || o.includes("rear")) && (o.includes("front") || o.includes("user") || o.includes("selfie") || o.includes("μπροστά") || o.includes("face") || o.includes("camera2 1") || o.includes("forward")));
        });
        this.cameras = e.length > 0 ? e : t;
        const i = this.findCameraZero(this.cameras);
        this.normalCameraId = i ? i.id : this.cameras[0].id;
        const s = this.cameras.find((n) => /\bmacro\b|\bclose\b/i.test(n.label || ""));
        return this.macroCameraId = s ? s.id : null, this.hasMacroCamera = !!s, (!this.selectedCameraId || !this.cameras.some((n) => n.id === this.selectedCameraId)) && (this.selectedCameraId = this.normalCameraId), this.isMacroMode = !!(this.macroCameraId && this.selectedCameraId === this.macroCameraId), !0;
      } catch (a) {
        return !1;
      }
    },
    measureVideoResolution() {
      const a = this.getVideoElement();
      a && a.videoWidth && a.videoHeight && (this.videoResolution = `${a.videoWidth}x${a.videoHeight}`);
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
        const n = t.getVideoTracks()[0], o = n && n.getSettings ? n.getSettings().deviceId : null;
        o && o !== this.selectedCameraId && (t.getTracks().forEach((c) => c.stop()), t = await navigator.mediaDevices.getUserMedia(this.buildVideoConstraints(this.selectedCameraId)));
      }
      const e = this.getVideoElement();
      if (!e)
        throw t.getTracks().forEach((s) => s.stop()), new Error("Video element not mounted.");
      if (this._trackCleanup) {
        try {
          this._trackCleanup();
        } catch (s) {
        }
        this._trackCleanup = null;
      }
      this.mediaStream = t;
      const i = t.getVideoTracks && t.getVideoTracks()[0];
      if (i && i.addEventListener) {
        const s = () => {
          this.isScanning && this.mediaStream === t && this.handleUnexpectedStreamLoss();
        };
        i.addEventListener("ended", s), this._trackCleanup = () => {
          try {
            i.removeEventListener("ended", s);
          } catch (n) {
          }
        };
      }
      e.srcObject = t, await new Promise((s) => {
        if (e.readyState >= 1) {
          s();
          return;
        }
        const n = () => {
          e.removeEventListener("loadedmetadata", n), s();
        };
        e.addEventListener("loadedmetadata", n), setTimeout(s, 1e3);
      }), await e.play().catch(() => {
      });
    },
    isStreamHealthy() {
      const a = this.mediaStream;
      if (!a || a.active === !1) return !1;
      const t = a.getVideoTracks && a.getVideoTracks()[0];
      return !(!t || t.readyState === "ended" || t.enabled === !1);
    },
    scheduleWakeRestart(a = !1) {
      this._wakeTimer && clearTimeout(this._wakeTimer), this._wakeTimer = setTimeout(async () => {
        this._wakeTimer = null, !(typeof document != "undefined" && document.visibilityState === "hidden") && (this.isScanning && this.isStreamHealthy() || (await this.startScanning({ silentOnFail: !0, retryOnBusy: !0 }), this.isScanning && a && this.pauseScanning()));
      }, 240);
    },
    async handleUnexpectedStreamLoss() {
      const a = this.isScanPaused;
      if (typeof document != "undefined" && document.visibilityState === "hidden") {
        this._suspendedByVisibility = !0, this._suspendedWhilePaused = a, await this.stopScanning({ internalSuspend: !0 });
        return;
      }
      await this.stopScanning({ internalSuspend: !0 }), this.scheduleWakeRestart(a);
    },
    handlePageVisibilityChange() {
      typeof document != "undefined" && (document.visibilityState === "hidden" ? (this.isScanning || this.isInitializing) && (this._suspendedByVisibility = !0, this._suspendedWhilePaused = this.isScanPaused, this.stopScanning({ internalSuspend: !0 })) : document.visibilityState === "visible" && (this._suspendedByVisibility ? this.scheduleWakeRestart(this._suspendedWhilePaused) : this.isScanning && !this.isStreamHealthy() && this.handleUnexpectedStreamLoss()));
    },
    handleWindowWake() {
      typeof document != "undefined" && document.visibilityState === "hidden" || (this._suspendedByVisibility ? this.scheduleWakeRestart(this._suspendedWhilePaused) : this.isScanning && !this.isStreamHealthy() && this.handleUnexpectedStreamLoss());
    },
    async startScanning(a = {}) {
      const { silentOnFail: t = !1, retryOnBusy: e = !1 } = a || {};
      if (this.isScanning) {
        if (this.isStreamHealthy()) return;
        await this.stopScanning({ internalSuspend: !0 });
      }
      if (!this.isInitializing) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          const i = this.lang === "el" ? "Η πρόσβαση στην κάμερα απαιτεί HTTPS και υποστηριζόμενο browser." : "Camera access requires HTTPS and a supported browser.";
          t || this.emitError({ name: "HttpsRequiredError", message: i }, i);
          return;
        }
        this._suspendedByVisibility = !1, this._suspendedWhilePaused = !1, this.errorMessage = "", this.isInitializing = !0, this.currentZoom = 1, this.maxZoom = 1;
        try {
          if (this.cameras.length === 0 && await this.fetchAvailableCameras(), !this.selectedCameraId && this.cameras.length > 0) {
            const i = this.findCameraZero(this.cameras);
            this.selectedCameraId = i ? i.id : this.normalCameraId || null;
          }
          this.nativeBarcodeDetector || await this.initNativeQrDetector();
          try {
            await this.openCameraStream(this.selectedCameraId);
          } catch (i) {
            if (e && i && (i.name === "NotReadableError" || i.name === "AbortError" || i.name === "OverconstrainedError"))
              await new Promise((s) => setTimeout(s, 450)), await this.openCameraStream(null);
            else
              throw i;
          }
          this.isScanning = !0, this.isScanPaused = !1, this.frameTick = 0, this.wasmTick = 0, this.resetDedupe(), this.$emit("status-change", !0), this.startLoopTimer && clearTimeout(this.startLoopTimer), this.startLoopTimer = setTimeout(async () => {
            this.startLoopTimer = null, this.isScanning && (this.checkHardwareCapabilities(), await this.syncTrackConstraints(), await this.triggerActiveRefocus(), this.measureVideoResolution(), this.startQrVideoLoop());
          }, 300);
        } catch (i) {
          t ? this.isScanning = !1 : this.emitError(i);
        } finally {
          this.isInitializing = !1;
        }
      }
    },
    /**
     * Dual-Resolution Shipping-Document QR Loop (20fps):
     * - Strictly scans QR codes only (ignores adjacent 1D courier/product barcodes on waybills).
     * - Pass A: Native GPU ML Kit on full 1080p stream.
     * - Pass B: Alternates full-frame (1080px) and 1:1 native-sensor center crop (55%) so
     *   tiny high-density URL QRs printed in corners of A4/thermal shipping documents decode
     *   without downscaling blur.
     */
    startQrVideoLoop() {
      this.isScanning && (this.nativeScanTimer && clearInterval(this.nativeScanTimer), this._healthTick = 0, this.nativeScanTimer = setInterval(async () => {
        if (!this.isScanning) return;
        if (++this._healthTick % 20 === 0 && !this.isStreamHealthy()) {
          this.handleUnexpectedStreamLoss();
          return;
        }
        if (this.isScanPaused || this.isDetecting) return;
        const a = this.getVideoElement();
        if (!(!a || a.readyState < 2)) {
          this.isDetecting = !0;
          try {
            !this.videoResolution && a.videoWidth && this.measureVideoResolution();
            const t = a.videoWidth, e = a.videoHeight;
            if (!t || !e || t < 50 || e < 50) return;
            let i = null, s = 0, n = 0, o = 1;
            const c = this.scanAreaMode === "box", f = (a.closest && a.closest(".viewport-box, .mobicam-viewport") || a.parentElement || a).getBoundingClientRect(), b = f.width > 20 ? f.width : 0, u = f.height > 20 ? f.height : 0, p = Math.max(1, this.digitalZoomFallback || 1);
            let C, y, g;
            if (b > 0 && u > 0)
              g = Math.max(b / t, u / e) * p, C = Math.min(t, Math.round(b / g)), y = Math.min(e, Math.round(u / g));
            else {
              const S = Math.round(Math.min(t, e) / p);
              C = S, y = S, g = 1;
            }
            const x = Math.max(0, Math.floor((t - C) / 2)), T = Math.max(0, Math.floor((e - y) / 2)), I = Math.floor(C * 0.03), A = Math.floor(y * 0.03), O = x + I, E = T + A, M = Math.max(40, C - I * 2), k = Math.max(40, y - A * 2);
            if (t >= 100 && M >= 40 && k >= 40) {
              this.cropCanvas || (this.cropCanvas = document.createElement("canvas"), this.cropCtx = this.cropCanvas.getContext("2d", { willReadFrequently: !0 }));
              const S = this.frameTick++, R = c || S % 2 === 1;
              let h, m, v, w;
              if (R) {
                const l = c ? Math.max(0.3, Math.min(0.95, this.localCrop / 100)) : 0.58;
                h = Math.max(40, Math.floor(Math.min(M, k) * l)), m = h, s = x + Math.floor((C - h) / 2), n = T + Math.floor((y - m) / 2), o = 1, v = h, w = m;
              } else
                s = O, n = E, h = M, m = k, o = Math.min(1, 1080 / Math.max(h, m)), v = Math.max(40, Math.round(h * o)), w = Math.max(40, Math.round(m * o));
              if (this.cropCanvas.width = v, this.cropCanvas.height = w, this.cropCtx.drawImage(a, s, n, h, m, 0, 0, v, w), this.nativeBarcodeDetector)
                try {
                  const l = await this.nativeBarcodeDetector.detect(this.cropCanvas);
                  l && l.length > 0 && l[0].rawValue && (i = {
                    text: l[0].rawValue,
                    box: l[0].boundingBox || null
                  });
                } catch (l) {
                }
              const L = !this.nativeBarcodeDetector || this.wasmTick++ % 3 === 0;
              if (!i && L)
                try {
                  const l = this.cropCtx.getImageData(0, 0, v, w), _ = await P(l, F);
                  if (_ && _.length > 0 && _[0].text) {
                    const d = _[0];
                    let Z = null;
                    if (d.position) {
                      const D = Math.min(d.position.topLeft.x, d.position.bottomLeft.x), Q = Math.max(d.position.topRight.x, d.position.bottomRight.x), B = Math.min(d.position.topLeft.y, d.position.topRight.y), W = Math.max(d.position.bottomLeft.y, d.position.bottomRight.y);
                      Z = {
                        x: D,
                        y: B,
                        width: Math.max(10, Q - D),
                        height: Math.max(10, W - B)
                      };
                    }
                    i = {
                      text: d.text,
                      box: Z
                    };
                  }
                } catch (l) {
                }
            }
            if (i && i.text && this.handleScanSuccess(
              i.text,
              { format: "QR_CODE", raw: i },
              { source: "camera" }
            ) && i.box && b > 0 && u > 0) {
              const R = s + i.box.x / o, h = n + i.box.y / o, m = i.box.width / o, v = i.box.height / o;
              this.detectedBox = {
                show: !0,
                x: (R - x) * g,
                y: (h - T) * g,
                w: m * g,
                h: v * g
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
    stopQrVideoLoop() {
      this.nativeScanTimer && (clearInterval(this.nativeScanTimer), this.nativeScanTimer = null), this.detectedBox.show = !1;
    },
    async stopScanning(a = {}) {
      const { internalSuspend: t = !1 } = a || {};
      if (t || (this._suspendedByVisibility = !1, this._suspendedWhilePaused = !1), this._trackCleanup) {
        try {
          this._trackCleanup();
        } catch (s) {
        }
        this._trackCleanup = null;
      }
      this.stopQrVideoLoop(), this.clearTimers(), this.isScanPaused = !1, this.resetDedupe(), this.videoResolution = "", this.cropCanvas = null, this.cropCtx = null;
      const e = this.isScanning;
      if (this.mediaStream) {
        try {
          this.mediaStream.getTracks().forEach((s) => s.stop());
        } catch (s) {
        }
        this.mediaStream = null;
      }
      const i = this.getVideoElement();
      i && i.srcObject && (i.srcObject = null), e && (this.isScanning = !1, this.$emit("status-change", !1)), this.isTorchOn = !1, this.hasTorch = !1, this.currentZoom = 1, this.maxZoom = 1, this.digitalZoomFallback = 1;
    },
    async cleanupScanner() {
      await this.stopScanning();
    },
    handleScanSuccess(a, t = null, { source: e = "camera", bypassCooldown: i = !1 } = {}) {
      if (!a || typeof a != "string") return !1;
      const s = a.trim();
      if (!s || !i && this.isScanPaused) return !1;
      const n = Date.now(), o = U(s);
      if (this.localUrlOnly && !o)
        return this.$emit("invalid-qr", {
          text: s,
          source: e,
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        }), e === "file" ? this.errorMessage = this.lang === "el" ? "Ο κωδικός QR στην εικόνα δεν περιέχει έγκυρο σύνδεσμο (http/https URL)." : "The QR code in this image does not contain a valid http/https URL." : n - this.lastInvalidToastAt > 2500 && (this.lastInvalidToastAt = n, this.showToast(
          this.lang === "el" ? "⚠️ Το QR δεν είναι σύνδεσμος URL" : "⚠️ QR code is not a valid URL",
          "warning",
          1800
        )), !1;
      if (!i && this.localPreventConsecutive && this.lastConfirmedText === s)
        return n - this.lastDuplicateToastAt > 2500 && (this.lastDuplicateToastAt = n, this.showToast(
          this.lang === "el" ? "✓ Ήδη σαρώθηκε (σαρώστε επόμενο QR)" : "✓ Already scanned (scan next QR)",
          "info",
          1500
        )), !1;
      if (!i && this.cooldownMs > 0) {
        if (Object.keys(this.recentScans).forEach((r) => {
          n - this.recentScans[r] >= this.cooldownMs && delete this.recentScans[r];
        }), this.recentScans[s] && n - this.recentScans[s] < this.cooldownMs)
          return this.recentScans[s] = n, !1;
        this.recentScans[s] = n;
      }
      if (this.lastConfirmedText = s, this.scanFlashActive = !0, this.scanFlashTimer && clearTimeout(this.scanFlashTimer), this.scanFlashTimer = setTimeout(() => {
        this.scanFlashActive = !1;
      }, 250), this.localSound)
        try {
          this.playSuccessBeep();
        } catch (r) {
        }
      if (this.localVibrate && "vibrate" in navigator)
        try {
          navigator.vibrate(80);
        } catch (r) {
        }
      const c = o || $(s);
      return this.$emit("scan", {
        url: o ? o.url : null,
        text: s,
        isUrl: !!o,
        parsedUrl: o || null,
        parsed: c,
        format: "QR_CODE",
        source: e,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        result: t
      }), this.stopOnScan && this.isScanning ? this.stopScanning() : this.pauseOnScan && this.isScanning && this.pauseScanning(), !0;
    },
    async cycleCamera() {
      if (this.cameras.length < 2) return;
      const t = (this.cameras.findIndex((s) => s.id === this.selectedCameraId) + 1) % this.cameras.length, e = this.cameras[t];
      this.selectedCameraId = e.id, this.isMacroMode = !!(this.macroCameraId && e.id === this.macroCameraId);
      const i = e.label || `Camera ${t + 1}`;
      this.showToast(`📷 ${i}`, "info", 2e3), await this.restartScanner();
    },
    checkHardwareCapabilities() {
      try {
        const a = this.getActiveVideoTrack(), t = (a && a.getCapabilities ? a.getCapabilities() : null) || {};
        this.hardwareCapabilities = t, this.hasTorch = t.torch !== void 0 ? !!t.torch : !1, t.zoom && (this.minZoom = t.zoom.min || 1, this.maxZoom = Math.min(t.zoom.max || 1, 5), this.currentZoom = 1 >= this.minZoom && 1 <= this.maxZoom ? 1 : this.minZoom);
      } catch (a) {
        this.hasTorch = !1, this.maxZoom = 1;
      }
    },
    async applySpecificZoom(a) {
      if (this.maxZoom > 1 || this.minZoom < 1) {
        const t = Math.max(this.minZoom, Math.min(a, this.maxZoom));
        this.currentZoom = t, this.digitalZoomFallback = 1, await this.syncTrackConstraints({ zoom: t });
      } else
        this.currentZoom = a, this.digitalZoomFallback = a;
    },
    async syncTrackConstraints(a = {}) {
      const t = this.getActiveVideoTrack();
      if (!t) return !1;
      const e = t.getCapabilities && t.getCapabilities() || {}, i = {
        torch: !!this.isTorchOn,
        focusMode: "continuous",
        exposureMode: "continuous",
        whiteBalanceMode: "continuous"
      };
      if (e.zoom && this.currentZoom !== 1) {
        const s = e.zoom.min || 1, n = e.zoom.max || 1;
        i.zoom = Math.max(s, Math.min(this.currentZoom, n));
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
      }
      try {
        const s = { torch: !!this.isTorchOn };
        return (!e.focusMode || Array.isArray(e.focusMode) && e.focusMode.includes("continuous")) && (s.focusMode = "continuous"), await t.applyConstraints({ advanced: [s] }), !0;
      } catch (s) {
      }
      try {
        await t.applyConstraints({ advanced: [{ torch: !!this.isTorchOn }] });
        try {
          await t.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
        } catch (s) {
        }
        return !0;
      } catch (s) {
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
      if (!this.getActiveVideoTrack()) {
        this.showToast(this.lang === "el" ? "⚠️ Δεν βρέθηκε ενεργή κάμερα" : "⚠️ No active video track", "error");
        return;
      }
      const t = !this.isTorchOn;
      this.isTorchOn = t, await this.syncTrackConstraints() ? (this.hasTorch = !0, this.showToast(
        this.isTorchOn ? this.lang === "el" ? "🔦 Φακός: Ενεργός (Anti-Glare)" : "🔦 Flashlight: ON" : this.lang === "el" ? "💡 Φακός: Ανενεργός" : "💡 Flashlight: OFF",
        "info",
        2200
      ), this.refocusTimers.push(
        setTimeout(() => {
          this.isScanning && this.triggerActiveRefocus();
        }, 100),
        setTimeout(() => {
          this.isScanning && this.triggerActiveRefocus();
        }, 450)
      )) : (this.isTorchOn = !t, this.showToast(
        this.lang === "el" ? "⚠️ Ο φακός δεν υποστηρίζεται σε αυτή την κάμερα." : "⚠️ Torch not supported on this camera.",
        "error",
        2800
      ));
    },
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
    async handleViewportClick(a) {
      if (!this.isScanning) return;
      const t = this.$refs.viewportBox.getBoundingClientRect(), e = a.clientX - t.left, i = a.clientY - t.top;
      this.focusIndicator = { show: !0, x: e, y: i, timer: null }, this.focusIndicator.timer && clearTimeout(this.focusIndicator.timer), this.focusIndicator.timer = setTimeout(() => {
        this.focusIndicator.show = !1;
      }, 1e3), await this.triggerActiveRefocus();
    },
    triggerFileInput() {
      this.$refs.fileInput && this.$refs.fileInput.click();
    },
    async decodeQrFromImageElement(a) {
      const t = document.createElement("canvas"), e = t.getContext("2d", { willReadFrequently: !0 }), i = Math.max(a.width, a.height), s = i > 1800 ? [1600, Math.min(i, 3e3)] : [i];
      for (let n = 0; n < s.length; n++) {
        const o = s[n], c = Math.min(1, o / i), r = Math.max(1, Math.round(a.width * c)), f = Math.max(1, Math.round(a.height * c));
        t.width = r, t.height = f, e.drawImage(a, 0, 0, r, f);
        const b = e.getImageData(0, 0, r, f), u = await P(b, F);
        if (u && u.length > 0 && u[0].text)
          return u[0].text;
        if (this.nativeBarcodeDetector || await this.initNativeQrDetector(), this.nativeBarcodeDetector)
          try {
            const p = await this.nativeBarcodeDetector.detect(t);
            if (p && p.length > 0 && p[0].rawValue)
              return p[0].rawValue;
          } catch (p) {
          }
      }
      return null;
    },
    async handleFileUpload(a) {
      const t = a.target.files && a.target.files[0];
      if (!t) return;
      this.errorMessage = "";
      const e = URL.createObjectURL(t);
      try {
        const i = new Image();
        i.src = e, await new Promise((o, c) => {
          i.onload = o, i.onerror = c;
        });
        const s = await this.decodeQrFromImageElement(i);
        if (s) {
          this.handleScanSuccess(
            s,
            { format: "QR_CODE" },
            { source: "file", bypassCooldown: !0 }
          );
          return;
        }
        const n = this.lang === "el" ? "Δεν εντοπίστηκε έγκυρος κωδικός QR στην εικόνα." : "Could not detect a valid QR code in this image.";
        this.emitError({ name: "QrNotFoundError", message: n }, n);
      } catch (i) {
        const s = this.lang === "el" ? "Αποτυχία ανάγνωσης του αρχείου εικόνας." : "Failed to decode the selected image file.";
        this.emitError({ name: "ImageDecodeError", message: s }, s);
      } finally {
        URL.revokeObjectURL(e), a.target.value = "";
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
      return typeof a == "string" ? a : a ? a.name === "NotAllowedError" || a.message && a.message.includes("Permission") ? this.lang === "el" ? "Η πρόσβαση στην κάμερα απορρίφθηκε. Επιτρέψτε την κάμερα στις ρυθμίσεις του browser." : "Camera permission denied. Please allow camera access in browser settings." : a.name === "NotFoundError" ? this.lang === "el" ? "Δεν βρέθηκε κάμερα στη συσκευή." : "No camera found on this device." : a.name === "NotReadableError" ? this.lang === "el" ? "Η κάμερα χρησιμοποιείται ήδη από άλλη εφαρμογή." : "Camera is already in use by another app." : a.message || "Failed to start camera." : "Failed to start camera.";
    }
  }
};
var z = function() {
  var t = this, e = t._self._c;
  return e("div", { staticClass: "scanner-wrapper" }, [e("input", { ref: "fileInput", staticClass: "hidden-file-input", attrs: { type: "file", accept: "image/*" }, on: { change: t.handleFileUpload } }), t.showAdvanced && t.showSettings ? e("div", { staticClass: "settings-panel" }, [e("div", { staticClass: "panel-header" }, [e("h4", [t._v("🔧 " + t._s(t.lang === "el" ? "Ρυθμίσεις Κάμερας & QR" : "Camera & QR Settings"))]), e("button", { staticClass: "btn-close", attrs: { type: "button" }, on: { click: function(i) {
    t.showSettings = !1;
  } } }, [t._v("✕")])]), e("div", { staticClass: "setting-group engine-info-group" }, [e("label", [t._v(t._s(t.lang === "el" ? "Μηχανή Ανάγνωσης QR:" : "QR Engine:"))]), e("div", { staticClass: "engine-status-row" }, [e("span", { staticClass: "engine-pill", class: { "hw-active": t.isNativeDetectorAvailable } }, [t._v(" " + t._s(t.isNativeDetectorAvailable ? "⚡ Native GPU ML Kit + ZXing WASM" : "⚙️ ZXing C++ WebAssembly (QR)") + " ")])]), e("small", [t._v(" " + t._s(t.lang === "el" ? "Διπλή ανάλυση (Πλήρες κάδρο + 1:1 κέντρο) αποκλειστικά για QR κωδικούς εγγράφων." : "Dual-pass (Full frame + 1:1 native center crop) dedicated to document QR codes.") + " ")])]), e("div", { staticClass: "setting-group" }, [e("label", [t._v(t._s(t.lang === "el" ? "Φίλτρο Περιεχομένου QR:" : "QR Payload Filter:"))]), e("div", { staticClass: "pill-group" }, [e("button", { class: ["pill-btn", { selected: t.localUrlOnly }], attrs: { type: "button" }, on: { click: function(i) {
    t.localUrlOnly = !0;
  } } }, [t._v(" 🔗 " + t._s(t.lang === "el" ? "Μόνο Σύνδεσμοι URL (http/https)" : "URLs Only (http/https)") + " ")]), e("button", { class: ["pill-btn", { selected: !t.localUrlOnly }], attrs: { type: "button" }, on: { click: function(i) {
    t.localUrlOnly = !1;
  } } }, [t._v(" 📄 " + t._s(t.lang === "el" ? "Όλα τα QR" : "Any QR Payload") + " ")])])]), t.cameras.length > 0 ? e("div", { staticClass: "setting-group camera-selection-group" }, [e("label", [t._v("📷 " + t._s(t.lang === "el" ? "Πίσω Κάμερα:" : "Rear Camera:"))]), e("select", { directives: [{ name: "model", rawName: "v-model", value: t.selectedCameraId, expression: "selectedCameraId" }], staticClass: "camera-select-dropdown", on: { change: [function(i) {
    var s = Array.prototype.filter.call(i.target.options, function(n) {
      return n.selected;
    }).map(function(n) {
      var o = "_value" in n ? n._value : n.value;
      return o;
    });
    t.selectedCameraId = i.target.multiple ? s : s[0];
  }, t.onCameraSelectChange] } }, t._l(t.cameras, function(i, s) {
    return e("option", { key: i.id, domProps: { value: i.id } }, [t._v(" " + t._s(t.isCameraZero(i) ? "⭐ " + (i.label || "Camera 0") + " (" + (t.lang === "el" ? "Κύρια - Φακός & AF" : "Main - Flash & AF") + ")" : i.label || `Camera ${s + 1}`) + " ")]);
  }), 0), e("div", { staticClass: "camera-caps-summary" }, [e("span", { staticClass: "cap-tag", class: { "cap-ok": t.hasTorch, "cap-no": !t.hasTorch } }, [t._v(" " + t._s(t.hasTorch ? t.lang === "el" ? "🔦 Φακός LED: ΝΑΙ" : "🔦 Torch: YES" : t.lang === "el" ? "💡 Φακός LED: ΟΧΙ" : "💡 Torch: NO") + " ")]), e("span", { staticClass: "cap-tag cap-ok" }, [t._v("🎯 Autofocus")]), t.videoResolution ? e("span", { staticClass: "cap-tag" }, [t._v("📐 " + t._s(t.videoResolution))]) : t._e(), t.maxZoom > 1 ? e("span", { staticClass: "cap-tag" }, [t._v("🔍 " + t._s(t.maxZoom.toFixed(1)) + "x")]) : t._e()])]) : t._e(), t.hasMacroCamera ? e("div", { staticClass: "setting-group macro-setting-box" }, [e("div", { staticClass: "setting-row" }, [e("label", [t._v("🌿 " + t._s(t.lang === "el" ? "Φακός Macro" : "Hardware Macro Lens"))]), e("button", { class: ["pill-btn", { selected: t.isMacroMode }], attrs: { type: "button" }, on: { click: t.toggleMacroMode } }, [t._v(" " + t._s(t.isMacroMode ? "✔ " + (t.lang === "el" ? "ΕΝΕΡΓΟΣ" : "ACTIVE") : t.lang === "el" ? "ΑΝΕΝΕΡΓΟΣ" : "OFF") + " ")])])]) : t._e(), e("div", { staticClass: "setting-group filter-setting-box" }, [e("label", [t._v(t._s(t.lang === "el" ? "Εικόνα & Αντίθεση:" : "Image & Contrast:"))]), e("div", { staticClass: "pill-group" }, [e("button", { class: ["pill-btn", { selected: t.isFlipped }], attrs: { type: "button" }, on: { click: t.toggleFlip } }, [t._v(" 🪞 " + t._s(t.lang === "el" ? "Καθρέφτης (Flip)" : "Mirror Flip") + " ")]), e("button", { class: ["pill-btn", { selected: t.isHighContrast }], attrs: { type: "button" }, on: { click: function(i) {
    t.isHighContrast = !t.isHighContrast;
  } } }, [t._v(" 🌓 " + t._s(t.lang === "el" ? "Ενίσχυση Αντίθεσης" : "High Contrast") + " ")])])]), e("div", { staticClass: "setting-group" }, [e("label", [t._v(t._s(t.lang === "el" ? "Περιοχή Σάρωσης:" : "Scan Area:"))]), e("div", { staticClass: "pill-group" }, [e("button", { class: ["pill-btn", { selected: t.scanAreaMode === "full" }], attrs: { type: "button" }, on: { click: function(i) {
    return t.setScanAreaMode("full");
  } } }, [t._v(" 🌐 " + t._s(t.lang === "el" ? "Πλήρες Κάδρο + 1:1 Κέντρο" : "Full Frame + 1:1 Center") + " ")]), e("button", { class: ["pill-btn", { selected: t.scanAreaMode === "box" }], attrs: { type: "button" }, on: { click: function(i) {
    return t.setScanAreaMode("box");
  } } }, [t._v(" 🎯 " + t._s(t.lang === "el" ? "Μόνο Πλαίσιο Κέντρου" : "Target Box Only") + " ")])])]), t.scanAreaMode === "box" ? e("div", { staticClass: "setting-group" }, [e("label", [t._v(t._s(t.lang === "el" ? "Μέγεθος Πλαισίου:" : "Box Size:") + " " + t._s(t.localCrop) + "%")]), e("input", { directives: [{ name: "model", rawName: "v-model.number", value: t.localCrop, expression: "localCrop", modifiers: { number: !0 } }], attrs: { type: "range", min: "30", max: "95" }, domProps: { value: t.localCrop }, on: { __r: function(i) {
    t.localCrop = t._n(i.target.value);
  }, blur: function(i) {
    return t.$forceUpdate();
  } } })]) : t._e(), t.maxZoom > 1 ? e("div", { staticClass: "setting-group" }, [e("label", [t._v("Zoom: " + t._s(t.currentZoom.toFixed(1)) + "x")]), e("input", { directives: [{ name: "model", rawName: "v-model.number", value: t.currentZoom, expression: "currentZoom", modifiers: { number: !0 } }], attrs: { type: "range", min: t.minZoom, max: t.maxZoom, step: "0.1" }, domProps: { value: t.currentZoom }, on: { input: function(i) {
    return t.applySpecificZoom(t.currentZoom);
  }, __r: function(i) {
    t.currentZoom = t._n(i.target.value);
  }, blur: function(i) {
    return t.$forceUpdate();
  } } })]) : t._e(), e("div", { staticClass: "setting-group toggles-row" }, [e("label", { staticClass: "checkbox-label" }, [e("input", { directives: [{ name: "model", rawName: "v-model", value: t.localSound, expression: "localSound" }], attrs: { type: "checkbox" }, domProps: { checked: Array.isArray(t.localSound) ? t._i(t.localSound, null) > -1 : t.localSound }, on: { change: function(i) {
    var s = t.localSound, n = i.target, o = !!n.checked;
    if (Array.isArray(s)) {
      var c = null, r = t._i(s, c);
      n.checked ? r < 0 && (t.localSound = s.concat([c])) : r > -1 && (t.localSound = s.slice(0, r).concat(s.slice(r + 1)));
    } else
      t.localSound = o;
  } } }), e("span", [t._v("🔔 " + t._s(t.lang === "el" ? "Ήχος" : "Beep"))])]), e("label", { staticClass: "checkbox-label" }, [e("input", { directives: [{ name: "model", rawName: "v-model", value: t.localVibrate, expression: "localVibrate" }], attrs: { type: "checkbox" }, domProps: { checked: Array.isArray(t.localVibrate) ? t._i(t.localVibrate, null) > -1 : t.localVibrate }, on: { change: function(i) {
    var s = t.localVibrate, n = i.target, o = !!n.checked;
    if (Array.isArray(s)) {
      var c = null, r = t._i(s, c);
      n.checked ? r < 0 && (t.localVibrate = s.concat([c])) : r > -1 && (t.localVibrate = s.slice(0, r).concat(s.slice(r + 1)));
    } else
      t.localVibrate = o;
  } } }), e("span", [t._v("📳 " + t._s(t.lang === "el" ? "Δόνηση" : "Vibrate"))])])]), e("div", { staticClass: "setting-group", staticStyle: { "margin-top": "12px", "margin-bottom": "0" } }, [e("label", { staticClass: "checkbox-label" }, [e("input", { directives: [{ name: "model", rawName: "v-model", value: t.localPreventConsecutive, expression: "localPreventConsecutive" }], attrs: { type: "checkbox" }, domProps: { checked: Array.isArray(t.localPreventConsecutive) ? t._i(t.localPreventConsecutive, null) > -1 : t.localPreventConsecutive }, on: { change: function(i) {
    var s = t.localPreventConsecutive, n = i.target, o = !!n.checked;
    if (Array.isArray(s)) {
      var c = null, r = t._i(s, c);
      n.checked ? r < 0 && (t.localPreventConsecutive = s.concat([c])) : r > -1 && (t.localPreventConsecutive = s.slice(0, r).concat(s.slice(r + 1)));
    } else
      t.localPreventConsecutive = o;
  } } }), e("span", [t._v("🛡️ " + t._s(t.lang === "el" ? "Αποφυγή διπλής σάρωσης στη σειρά" : "Block consecutive duplicate scans"))])])])]) : t._e(), e("div", { staticClass: "action-bar action-bar-top" }, [e("div", { staticClass: "action-bar-split" }, [t.isScanning ? [t.isScanPaused ? e("button", { staticClass: "mobicam-btn mobicam-btn-primary mobicam-btn-grow", attrs: { type: "button" }, on: { click: t.resumeScanning } }, [t._v(" ▶ " + t._s(t.lang === "el" ? "Επόμενο QR" : "Scan Next QR") + " ")]) : t._e(), e("button", { staticClass: "mobicam-btn mobicam-btn-danger mobicam-btn-grow", attrs: { type: "button" }, on: { click: t.stopScanning } }, [t._v(" ⏹ " + t._s(t.lang === "el" ? "Διακοπή" : "Stop") + " ")])] : e("button", { staticClass: "mobicam-btn mobicam-btn-primary mobicam-btn-grow", attrs: { type: "button", disabled: t.isInitializing }, on: { click: t.startScanning } }, [t.isInitializing ? e("span", { staticClass: "spinner" }, [t._v("⏳ " + t._s(t.lang === "el" ? "Εκκίνηση Κάμερας..." : "Starting Camera..."))]) : e("span", [t._v("▶ " + t._s(t.lang === "el" ? "Σάρωση QR" : "Scan QR"))])]), e("button", { staticClass: "mobicam-btn-icon", attrs: { type: "button", title: t.lang === "el" ? "Σάρωση QR από εικόνα / αρχείο" : "Scan QR from image file" }, on: { click: t.triggerFileInput } }, [t._v(" 📁 ")]), t.showAdvanced ? e("button", { class: ["mobicam-btn-icon", { active: t.showSettings }], attrs: { type: "button", title: t.lang === "el" ? "Ρυθμίσεις" : "Settings" }, on: { click: function(i) {
    t.showSettings = !t.showSettings;
  } } }, [t._v(" ⚙️ ")]) : t._e()], 2)]), e("div", { ref: "viewportBox", staticClass: "viewport-box", class: { "macro-active-viewport": t.isMacroMode, "is-idle": !t.isScanning }, on: { touchstart: t.handleTouchStart, touchmove: t.handleTouchMove, touchend: t.handleTouchEnd, click: t.handleViewportClick } }, [e("transition", { attrs: { name: "toast-fade" } }, [t.toastMessage ? e("div", { class: ["scanner-toast", `toast-${t.toastType}`] }, [e("span", [t._v(t._s(t.toastMessage))])]) : t._e()]), e("div", { directives: [{ name: "show", rawName: "v-show", value: t.isScanning, expression: "isScanning" }], staticClass: "qr-video-target", style: t.cssZoomTransform, attrs: { id: t.elementId } }, [e("video", { ref: "videoEl", staticClass: "scanner-video", attrs: { autoplay: "", playsinline: "", muted: "" }, domProps: { muted: !0 } })]), t.focusIndicator.show ? e("div", { staticClass: "focus-indicator", class: { "macro-focus": t.isMacroMode }, style: { left: t.focusIndicator.x + "px", top: t.focusIndicator.y + "px" } }) : t._e(), t.detectedBox.show ? e("div", { staticClass: "detected-box-overlay", style: {
    left: t.detectedBox.x + "px",
    top: t.detectedBox.y + "px",
    width: t.detectedBox.w + "px",
    height: t.detectedBox.h + "px"
  } }) : t._e(), t.isScanning ? t._e() : e("div", { staticClass: "idle-placeholder", on: { click: function(i) {
    return i.stopPropagation(), t.startScanning.apply(null, arguments);
  } } }, [t._m(0), e("p", { staticClass: "idle-text" }, [t._v(t._s(t.lang === "el" ? "Κάμερα QR σε αναμονή" : "QR Camera in standby"))]), e("span", { staticClass: "idle-sub" }, [t._v(t._s(t.lang === "el" ? "Πατήστε για σάρωση QR ή επιλέξτε εικόνα" : "Tap to scan QR code or upload an image"))])]), t.isScanning && t.isScanPaused ? e("div", { staticClass: "paused-overlay", on: { click: function(i) {
    return i.stopPropagation(), t.resumeScanning.apply(null, arguments);
  } } }, [e("div", { staticClass: "paused-pill" }, [e("span", [t._v("✔ " + t._s(t.lang === "el" ? "Σαρώθηκε! Πατήστε για επόμενο" : "Scanned! Tap to scan next"))])])]) : t._e(), t.isScanning && !t.isScanPaused ? e("div", { staticClass: "viewfinder-overlay", class: { "box-mode": t.scanAreaMode === "box", "macro-overlay": t.isMacroMode } }, [e("div", { staticClass: "reticle-box", class: { "macro-reticle": t.isMacroMode }, style: t.reticleBoxStyle }, [t.showLaser ? e("div", { staticClass: "laser-beam", class: { "laser-macro": t.isMacroMode } }) : t._e(), e("div", { staticClass: "corner top-left" }), e("div", { staticClass: "corner top-right" }), e("div", { staticClass: "corner bottom-left" }), e("div", { staticClass: "corner bottom-right" }), t.isMacroMode ? e("div", { staticClass: "macro-crosshair" }, [e("div", { staticClass: "crosshair-h" }), e("div", { staticClass: "crosshair-v" }), e("div", { staticClass: "crosshair-box" })]) : t._e()]), t.scanFlashActive ? e("div", { staticClass: "scan-flash-overlay" }) : t._e()]) : t._e(), t.isScanning && t.isMacroMode ? e("div", { staticClass: "macro-hud-badge" }, [e("span", { staticClass: "macro-glow-dot" }), e("span", [t._v("🌿 MACRO LENS")])]) : t._e(), t.isScanning ? e("div", { staticClass: "floating-overlay-controls" }, [t.hasMacroCamera ? e("button", { class: ["icon-btn", "macro-btn", { active: t.isMacroMode }], attrs: { type: "button", title: t.lang === "el" ? "Εναλλαγή σε φακό Macro" : "Switch to Macro Lens" }, on: { click: function(i) {
    return i.stopPropagation(), t.toggleMacroMode.apply(null, arguments);
  } } }, [t._v(" 🌿 ")]) : t._e(), e("button", { class: ["icon-btn", "torch-btn", { active: t.isTorchOn }], attrs: { type: "button", title: t.lang === "el" ? "Φακός" : "Flashlight" }, on: { click: function(i) {
    return i.stopPropagation(), t.toggleTorch.apply(null, arguments);
  } } }, [t._v(" " + t._s(t.isTorchOn ? "🔦" : "💡") + " ")]), t.cameras.length > 1 ? e("button", { staticClass: "icon-btn", attrs: { type: "button", title: t.lang === "el" ? "Εναλλαγή Κάμερας" : "Switch Camera" }, on: { click: function(i) {
    return i.stopPropagation(), t.cycleCamera.apply(null, arguments);
  } } }, [t._v(" 🔄 ")]) : t._e()]) : t._e(), t.isScanning ? e("div", { staticClass: "floating-zoom-bar" }, t._l(t.availableZoomPresets, function(i) {
    return e("button", { key: i.val, class: ["zoom-pill", { active: Math.abs(t.currentZoom - i.val) < 0.15 }], attrs: { type: "button" }, on: { click: function(s) {
      return s.stopPropagation(), t.applySpecificZoom(i.val);
    } } }, [t._v(" " + t._s(i.label) + " ")]);
  }), 0) : t._e()], 1), t.showAdvanced && t.isScanning ? e("div", { staticClass: "status-badges-container" }, [e("div", { staticClass: "badge-row" }, [e("span", { staticClass: "info-badge engine-badge" }, [t._v(" " + t._s(t.isNativeDetectorAvailable ? "⚡ ML Kit + WASM QR" : "⚙️ ZXing WASM QR") + " ")]), t.videoResolution ? e("span", { staticClass: "info-badge camera-badge" }, [t._v(" 📐 " + t._s(t.videoResolution) + " ")]) : t._e(), e("span", { staticClass: "info-badge", class: t.isMacroMode ? "macro-status-badge" : "mode-badge" }, [t._v(" " + t._s(t.isMacroMode ? "🌿 Macro Lens" : t.localUrlOnly ? "🔗 QR URL" : "🎯 QR") + " ")]), t.isHighContrast ? e("span", { staticClass: "info-badge contrast-badge" }, [t._v(" 🌓 High Contrast ")]) : t._e(), t.currentZoom !== 1 ? e("span", { staticClass: "info-badge zoom-badge" }, [t._v(" 🔍 " + t._s(t.currentZoom.toFixed(1)) + "x ")]) : t._e(), t.isTorchOn ? e("span", { staticClass: "info-badge torch-active-badge" }, [t._v(" 🔦 " + t._s(t.lang === "el" ? "Φακός ON" : "Flash ON") + " ")]) : t._e()])]) : t._e(), t.errorMessage ? e("div", { staticClass: "error-banner" }, [e("span", [t._v("⚠️ " + t._s(t.errorMessage))]), e("button", { staticClass: "btn-dismiss-err", attrs: { type: "button" }, on: { click: function(i) {
    t.errorMessage = "";
  } } }, [t._v("✕")])]) : t._e()]);
}, q = [function() {
  var a = this, t = a._self._c;
  return t("div", { staticClass: "idle-icon-wrapper" }, [t("div", { staticClass: "idle-icon" }, [a._v("📷")]), t("div", { staticClass: "idle-ring" })]);
}], Y = /* @__PURE__ */ H(
  X,
  z,
  q,
  !1,
  null,
  "0fc8c538"
);
const V = Y.exports, j = V;
function J(a) {
  a.component("QrScanner", j), a.component("BarcodeScanner", V);
}
export {
  V as BarcodeScanner,
  j as QrScanner,
  j as default,
  J as install,
  at as isHttpUrl,
  U as parseQrUrl,
  $ as parseScanResult
};
