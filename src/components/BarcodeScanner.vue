<template>
  <div class="scanner-wrapper">
    <input
      type="file"
      ref="fileInput"
      accept="image/*"
      class="hidden-file-input"
      @change="handleFileUpload"
    />

    <!-- Tuning & Settings Panel (only when showAdvanced is enabled) -->
    <div v-if="showAdvanced && showSettings" class="settings-panel">
      <div class="panel-header">
        <h4>🔧 {{ lang === 'el' ? 'Ρυθμίσεις Κάμερας & QR' : 'Camera & QR Settings' }}</h4>
        <button type="button" @click="showSettings = false" class="btn-close">✕</button>
      </div>

      <!-- Engine Status Box -->
      <div class="setting-group engine-info-group">
        <label>{{ lang === 'el' ? 'Μηχανή Ανάγνωσης QR:' : 'QR Engine:' }}</label>
        <div class="engine-status-row">
          <span class="engine-pill" :class="{ 'hw-active': isNativeDetectorAvailable }">
            {{ isNativeDetectorAvailable ? '⚡ Native GPU ML Kit + ZXing WASM' : '⚙️ ZXing C++ WebAssembly (QR)' }}
          </span>
        </div>
        <small>
          {{ lang === 'el'
            ? 'Διπλή ανάλυση (Πλήρες κάδρο + 1:1 κέντρο) αποκλειστικά για QR κωδικούς εγγράφων.'
            : 'Dual-pass (Full frame + 1:1 native center crop) dedicated to document QR codes.' }}
        </small>
      </div>

      <!-- URL Filter Mode -->
      <div class="setting-group">
        <label>{{ lang === 'el' ? 'Φίλτρο Περιεχομένου QR:' : 'QR Payload Filter:' }}</label>
        <div class="pill-group">
          <button
            type="button"
            :class="['pill-btn', { selected: localUrlOnly }]"
            @click="localUrlOnly = true"
          >
            🔗 {{ lang === 'el' ? 'Μόνο Σύνδεσμοι URL (http/https)' : 'URLs Only (http/https)' }}
          </button>
          <button
            type="button"
            :class="['pill-btn', { selected: !localUrlOnly }]"
            @click="localUrlOnly = false"
          >
            📄 {{ lang === 'el' ? 'Όλα τα QR' : 'Any QR Payload' }}
          </button>
        </div>
      </div>

      <!-- Camera Selection & Hardware Capabilities Group -->
      <div v-if="cameras.length > 0" class="setting-group camera-selection-group">
        <label>📷 {{ lang === 'el' ? 'Πίσω Κάμερα:' : 'Rear Camera:' }}</label>
        <select
          v-model="selectedCameraId"
          @change="onCameraSelectChange"
          class="camera-select-dropdown"
        >
          <option v-for="(cam, idx) in cameras" :key="cam.id" :value="cam.id">
            {{ isCameraZero(cam)
              ? '⭐ ' + (cam.label || 'Camera 0') + ' (' + (lang === 'el' ? 'Κύρια - Φακός & AF' : 'Main - Flash & AF') + ')'
              : (cam.label || `Camera ${idx + 1}`) }}
          </option>
        </select>
        <div class="camera-caps-summary">
          <span class="cap-tag" :class="{ 'cap-ok': hasTorch, 'cap-no': !hasTorch }">
            {{ hasTorch
              ? (lang === 'el' ? '🔦 Φακός LED: ΝΑΙ' : '🔦 Torch: YES')
              : (lang === 'el' ? '💡 Φακός LED: ΟΧΙ' : '💡 Torch: NO') }}
          </span>
          <span class="cap-tag cap-ok">🎯 Autofocus</span>
          <span class="cap-tag" v-if="videoResolution">📐 {{ videoResolution }}</span>
          <span class="cap-tag" v-if="maxZoom > 1">🔍 {{ maxZoom.toFixed(1) }}x</span>
        </div>
      </div>

      <!-- Dedicated Hardware Macro Lens Switch (only if device actually exposes one) -->
      <div v-if="hasMacroCamera" class="setting-group macro-setting-box">
        <div class="setting-row">
          <label>🌿 {{ lang === 'el' ? 'Φακός Macro' : 'Hardware Macro Lens' }}</label>
          <button
            type="button"
            :class="['pill-btn', { selected: isMacroMode }]"
            @click="toggleMacroMode"
          >
            {{ isMacroMode ? '✔ ' + (lang === 'el' ? 'ΕΝΕΡΓΟΣ' : 'ACTIVE') : (lang === 'el' ? 'ΑΝΕΝΕΡΓΟΣ' : 'OFF') }}
          </button>
        </div>
      </div>

      <!-- Video Orientation & Contrast Quick Toggles -->
      <div class="setting-group filter-setting-box">
        <label>{{ lang === 'el' ? 'Εικόνα & Αντίθεση:' : 'Image & Contrast:' }}</label>
        <div class="pill-group">
          <button
            type="button"
            :class="['pill-btn', { selected: isFlipped }]"
            @click="toggleFlip"
          >
            🪞 {{ lang === 'el' ? 'Καθρέφτης (Flip)' : 'Mirror Flip' }}
          </button>
          <button
            type="button"
            :class="['pill-btn', { selected: isHighContrast }]"
            @click="isHighContrast = !isHighContrast"
          >
            🌓 {{ lang === 'el' ? 'Ενίσχυση Αντίθεσης' : 'High Contrast' }}
          </button>
        </div>
      </div>

      <!-- Scan Area Mode -->
      <div class="setting-group">
        <label>{{ lang === 'el' ? 'Περιοχή Σάρωσης:' : 'Scan Area:' }}</label>
        <div class="pill-group">
          <button
            type="button"
            :class="['pill-btn', { selected: scanAreaMode === 'full' }]"
            @click="setScanAreaMode('full')"
          >
            🌐 {{ lang === 'el' ? 'Πλήρες Κάδρο + 1:1 Κέντρο' : 'Full Frame + 1:1 Center' }}
          </button>
          <button
            type="button"
            :class="['pill-btn', { selected: scanAreaMode === 'box' }]"
            @click="setScanAreaMode('box')"
          >
            🎯 {{ lang === 'el' ? 'Μόνο Πλαίσιο Κέντρου' : 'Target Box Only' }}
          </button>
        </div>
      </div>

      <!-- Crop Area Slider (When box mode is active) -->
      <div v-if="scanAreaMode === 'box'" class="setting-group">
        <label>{{ lang === 'el' ? 'Μέγεθος Πλαισίου:' : 'Box Size:' }} {{ localCrop }}%</label>
        <input type="range" min="30" max="95" v-model.number="localCrop">
      </div>

      <!-- Granular Zoom Slider -->
      <div v-if="maxZoom > 1" class="setting-group">
        <label>Zoom: {{ currentZoom.toFixed(1) }}x</label>
        <input
          type="range"
          :min="minZoom"
          :max="maxZoom"
          step="0.1"
          v-model.number="currentZoom"
          @input="applySpecificZoom(currentZoom)"
        >
      </div>

      <!-- Feedback Toggles -->
      <div class="setting-group toggles-row">
        <label class="checkbox-label">
          <input type="checkbox" v-model="localSound">
          <span>🔔 {{ lang === 'el' ? 'Ήχος' : 'Beep' }}</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" v-model="localVibrate">
          <span>📳 {{ lang === 'el' ? 'Δόνηση' : 'Vibrate' }}</span>
        </label>
      </div>

      <div class="setting-group" style="margin-top: 12px; margin-bottom: 0;">
        <label class="checkbox-label">
          <input type="checkbox" v-model="localPreventConsecutive">
          <span>🛡️ {{ lang === 'el' ? 'Αποφυγή διπλής σάρωσης στη σειρά' : 'Block consecutive duplicate scans' }}</span>
        </label>
      </div>
    </div>

    <!-- Primary Control Action Bar -->
    <div class="action-bar action-bar-top">
      <div class="action-bar-split">
        <button
          v-if="!isScanning"
          type="button"
          @click="startScanning"
          class="mobicam-btn mobicam-btn-primary mobicam-btn-grow"
          :disabled="isInitializing"
        >
          <span v-if="isInitializing" class="spinner">⏳ {{ lang === 'el' ? 'Εκκίνηση Κάμερας...' : 'Starting Camera...' }}</span>
          <span v-else>▶ {{ lang === 'el' ? 'Σάρωση QR' : 'Scan QR' }}</span>
        </button>

        <template v-else>
          <button
            v-if="isScanPaused"
            type="button"
            @click="resumeScanning"
            class="mobicam-btn mobicam-btn-primary mobicam-btn-grow"
          >
            ▶ {{ lang === 'el' ? 'Επόμενο QR' : 'Scan Next QR' }}
          </button>
          <button
            type="button"
            @click="stopScanning"
            class="mobicam-btn mobicam-btn-danger mobicam-btn-grow"
          >
            ⏹ {{ lang === 'el' ? 'Διακοπή' : 'Stop' }}
          </button>
        </template>

        <button
          type="button"
          @click="triggerFileInput"
          class="mobicam-btn-icon"
          :title="lang === 'el' ? 'Σάρωση QR από εικόνα / αρχείο' : 'Scan QR from image file'"
        >
          📁
        </button>

        <button
          v-if="showAdvanced"
          type="button"
          @click="showSettings = !showSettings"
          :class="['mobicam-btn-icon', { active: showSettings }]"
          :title="lang === 'el' ? 'Ρυθμίσεις' : 'Settings'"
        >
          ⚙️
        </button>
      </div>
    </div>

    <!-- Viewport Container -->
    <div
      class="viewport-box"
      :class="{ 'macro-active-viewport': isMacroMode, 'is-idle': !isScanning }"
      ref="viewportBox"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
      @click="handleViewportClick"
    >
      <!-- On-screen Toast Notification -->
      <transition name="toast-fade">
        <div v-if="toastMessage" :class="['scanner-toast', `toast-${toastType}`]">
          <span>{{ toastMessage }}</span>
        </div>
      </transition>

      <!-- Camera Video Target -->
      <div
        v-show="isScanning"
        :id="elementId"
        class="qr-video-target"
        :style="cssZoomTransform"
      >
        <video
          ref="videoEl"
          class="scanner-video"
          autoplay
          playsinline
          muted
        ></video>
      </div>

      <!-- Tap-to-Focus Visual Indicator Ring -->
      <div
        v-if="focusIndicator.show"
        class="focus-indicator"
        :class="{ 'macro-focus': isMacroMode }"
        :style="{ left: focusIndicator.x + 'px', top: focusIndicator.y + 'px' }"
      ></div>

      <!-- Detected QR Real-time Bounding Box -->
      <div
        v-if="detectedBox.show"
        class="detected-box-overlay"
        :style="{
          left: detectedBox.x + 'px',
          top: detectedBox.y + 'px',
          width: detectedBox.w + 'px',
          height: detectedBox.h + 'px'
        }"
      ></div>

      <!-- Idle Placeholder (When Camera is Stopped) -->
      <div v-if="!isScanning" class="idle-placeholder" @click.stop="startScanning">
        <div class="idle-icon-wrapper">
          <div class="idle-icon">📷</div>
          <div class="idle-ring"></div>
        </div>
        <p class="idle-text">{{ lang === 'el' ? 'Κάμερα QR σε αναμονή' : 'QR Camera in standby' }}</p>
        <span class="idle-sub">{{ lang === 'el' ? 'Πατήστε για σάρωση QR ή επιλέξτε εικόνα' : 'Tap to scan QR code or upload an image' }}</span>
      </div>

      <!-- Paused Overlay (When pauseOnScan is enabled) -->
      <div v-if="isScanning && isScanPaused" class="paused-overlay" @click.stop="resumeScanning">
        <div class="paused-pill">
          <span>✔ {{ lang === 'el' ? 'Σαρώθηκε! Πατήστε για επόμενο' : 'Scanned! Tap to scan next' }}</span>
        </div>
      </div>

      <!-- Active Scanning Overlay (Laser & Square QR Reticle) -->
      <div v-if="isScanning && !isScanPaused" class="viewfinder-overlay" :class="{ 'box-mode': scanAreaMode === 'box', 'macro-overlay': isMacroMode }">
        <div class="reticle-box" :style="reticleBoxStyle" :class="{ 'macro-reticle': isMacroMode }">
          <div v-if="showLaser" class="laser-beam" :class="{ 'laser-macro': isMacroMode }"></div>
          <div class="corner top-left"></div>
          <div class="corner top-right"></div>
          <div class="corner bottom-left"></div>
          <div class="corner bottom-right"></div>

          <div v-if="isMacroMode" class="macro-crosshair">
            <div class="crosshair-h"></div>
            <div class="crosshair-v"></div>
            <div class="crosshair-box"></div>
          </div>
        </div>

        <!-- Success Flash Effect -->
        <div v-if="scanFlashActive" class="scan-flash-overlay"></div>
      </div>

      <!-- Macro Lens Active HUD Badge (only when switched to hardware macro lens) -->
      <div v-if="isScanning && isMacroMode" class="macro-hud-badge">
        <span class="macro-glow-dot"></span>
        <span>🌿 MACRO LENS</span>
      </div>

      <!-- Floating Over-Video Controls -->
      <div v-if="isScanning" class="floating-overlay-controls">
        <button
          v-if="hasMacroCamera"
          type="button"
          @click.stop="toggleMacroMode"
          :class="['icon-btn', 'macro-btn', { active: isMacroMode }]"
          :title="lang === 'el' ? 'Εναλλαγή σε φακό Macro' : 'Switch to Macro Lens'"
        >
          🌿
        </button>

        <button
          type="button"
          @click.stop="toggleTorch"
          :class="['icon-btn', 'torch-btn', { active: isTorchOn }]"
          :title="lang === 'el' ? 'Φακός' : 'Flashlight'"
        >
          {{ isTorchOn ? '🔦' : '💡' }}
        </button>

        <button
          v-if="cameras.length > 1"
          type="button"
          @click.stop="cycleCamera"
          class="icon-btn"
          :title="lang === 'el' ? 'Εναλλαγή Κάμερας' : 'Switch Camera'"
        >
          🔄
        </button>
      </div>

      <!-- Quick Zoom Pill Bar -->
      <div v-if="isScanning" class="floating-zoom-bar">
        <button
          v-for="zoomLevel in availableZoomPresets"
          :key="zoomLevel.val"
          type="button"
          @click.stop="applySpecificZoom(zoomLevel.val)"
          :class="['zoom-pill', { active: Math.abs(currentZoom - zoomLevel.val) < 0.15 }]"
        >
          {{ zoomLevel.label }}
        </button>
      </div>
    </div>

    <!-- Camera & Engine Metadata Badges (only when showAdvanced is enabled) -->
    <div v-if="showAdvanced && isScanning" class="status-badges-container">
      <div class="badge-row">
        <span class="info-badge engine-badge">
          {{ isNativeDetectorAvailable ? '⚡ ML Kit + WASM QR' : '⚙️ ZXing WASM QR' }}
        </span>
        <span v-if="videoResolution" class="info-badge camera-badge">
          📐 {{ videoResolution }}
        </span>
        <span class="info-badge" :class="isMacroMode ? 'macro-status-badge' : 'mode-badge'">
          {{ isMacroMode ? '🌿 Macro Lens' : (localUrlOnly ? '🔗 QR URL' : '🎯 QR') }}
        </span>
        <span v-if="isHighContrast" class="info-badge contrast-badge">
          🌓 High Contrast
        </span>
        <span v-if="currentZoom !== 1" class="info-badge zoom-badge">
          🔍 {{ currentZoom.toFixed(1) }}x
        </span>
        <span v-if="isTorchOn" class="info-badge torch-active-badge">
          🔦 {{ lang === 'el' ? 'Φακός ON' : 'Flash ON' }}
        </span>
      </div>
    </div>

    <!-- Error Alert Banner -->
    <div v-if="errorMessage" class="error-banner">
      <span>⚠️ {{ errorMessage }}</span>
      <button type="button" @click="errorMessage = ''" class="btn-dismiss-err">✕</button>
    </div>
  </div>
</template>

<script>
import { readBarcodesFromImageData, setZXingModuleOverrides } from "zxing-wasm/reader";
import { parseQrUrl, parseScanResult } from "../utils/parser.js";

const ZXING_QR_OPTIONS = {
  formats: ["QRCode"],
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  tryDownscale: true,
  maxNumberOfSymbols: 1
};

export default {
  name: "QrScanner",
  props: {
    elementId: {
      type: String,
      default: "qr-reader-view"
    },
    autoStart: {
      type: Boolean,
      default: false
    },
    urlOnly: {
      type: Boolean,
      default: true
    },
    soundOnScan: {
      type: Boolean,
      default: true
    },
    vibrateOnScan: {
      type: Boolean,
      default: true
    },
    lang: {
      type: String,
      default: "el"
    },
    cooldownMs: {
      type: Number,
      default: 2000
    },
    stopOnScan: {
      type: Boolean,
      default: false
    },
    pauseOnScan: {
      type: Boolean,
      default: false
    },
    wasmPath: {
      type: String,
      default: ""
    },
    preventConsecutive: {
      type: Boolean,
      default: true
    },
    showLaser: {
      type: Boolean,
      default: true
    },
    showAdvanced: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      mediaStream: null,
      isScanning: false,
      isInitializing: false,
      isScanPaused: false,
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
      isTorchOn: false,
      hasTorch: false,
      toastMessage: "",
      toastType: "info",
      toastTimer: null,
      hardwareCapabilities: {},
      audioCtx: null,
      isNativeDetectorAvailable: false,
      nativeBarcodeDetector: null,
      nativeScanTimer: null,
      scanFlashActive: false,
      videoResolution: "",
      cropCanvas: null,
      cropCtx: null,
      isDetecting: false,
      frameTick: 0,
      wasmTick: 0,

      detectedBox: {
        show: false,
        x: 0,
        y: 0,
        w: 0,
        h: 0
      },

      isMacroMode: false,
      hasMacroCamera: false,
      macroCameraId: null,
      normalCameraId: null,
      digitalZoomFallback: 1,
      isFlipped: false,
      isHighContrast: false,

      showSettings: false,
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
        show: false,
        x: 0,
        y: 0,
        timer: null
      }
    };
  },
  computed: {
    cssZoomTransform() {
      const transforms = [];
      if (this.isFlipped) {
        transforms.push("scaleX(-1)");
      }
      if (this.digitalZoomFallback > 1) {
        transforms.push(`scale(${this.digitalZoomFallback})`);
      }
      const styles = {};
      if (transforms.length > 0) {
        styles.transform = transforms.join(" ");
        styles.transformOrigin = "center center";
        styles.transition = "transform 0.2s ease";
      }
      if (this.isHighContrast) {
        styles.filter = "contrast(1.65) brightness(1.08) grayscale(0.85)";
      }
      return styles;
    },
    availableZoomPresets() {
      const presets = [];
      if (this.minZoom < 0.95) {
        presets.push({ label: `${Number(this.minZoom.toFixed(1))}x`, val: this.minZoom });
      }
      presets.push({ label: "1x", val: 1.0 });
      const upper = this.maxZoom > 1 ? this.maxZoom : 3.0;
      [1.5, 2.0, 3.0].forEach(val => {
        if (val <= upper + 0.05) {
          presets.push({ label: `${val}x`, val });
        }
      });
      if (this.maxZoom > 3.1 && !presets.some(p => Math.abs(p.val - this.maxZoom) < 0.15)) {
        presets.push({ label: `${this.maxZoom.toFixed(1)}x`, val: this.maxZoom });
      }
      return presets;
    },
    reticleBoxStyle() {
      if (this.scanAreaMode === "full") {
        return {
          width: "84%",
          height: "84%",
          top: "8%",
          left: "8%"
        };
      }
      const size = this.localCrop;
      const offset = (100 - size) / 2;
      return {
        width: `${size}%`,
        height: `${size}%`,
        top: `${offset}%`,
        left: `${offset}%`
      };
    }
  },
  watch: {
    urlOnly(val) { this.localUrlOnly = val; },
    soundOnScan(val) { this.localSound = val; },
    vibrateOnScan(val) { this.localVibrate = val; },
    preventConsecutive(val) { this.localPreventConsecutive = val; },
    wasmPath(val) { this.configureZXingWasmPath(val); }
  },
  mounted() {
    this.configureZXingWasmPath(this.wasmPath);
    this.initNativeQrDetector();
    this._onVisibilityChange = () => this.handlePageVisibilityChange();
    this._onWindowWake = () => this.handleWindowWake();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._onVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("pageshow", this._onWindowWake);
      window.addEventListener("focus", this._onWindowWake);
    }
    if (this.autoStart) {
      this.startScanning();
    }
  },
  beforeDestroy() {
    if (typeof document !== "undefined" && this._onVisibilityChange) {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
    }
    if (typeof window !== "undefined" && this._onWindowWake) {
      window.removeEventListener("pageshow", this._onWindowWake);
      window.removeEventListener("focus", this._onWindowWake);
    }
    if (this._wakeTimer) {
      clearTimeout(this._wakeTimer);
      this._wakeTimer = null;
    }
    this.cleanupScanner();
    if (this.audioCtx && typeof this.audioCtx.close === "function") {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  },
  methods: {
    configureZXingWasmPath(basePath) {
      if (!basePath) return;
      const normalized = basePath.endsWith("/") ? basePath : `${basePath}/`;
      setZXingModuleOverrides({
        locateFile: (fileName) => `${normalized}${fileName}`
      });
    },

    clearTimers() {
      if (this.startLoopTimer) {
        clearTimeout(this.startLoopTimer);
        this.startLoopTimer = null;
      }
      if (this.refocusTimers.length > 0) {
        this.refocusTimers.forEach(t => clearTimeout(t));
        this.refocusTimers = [];
      }
      if (this.detectedBoxTimer) {
        clearTimeout(this.detectedBoxTimer);
        this.detectedBoxTimer = null;
      }
      if (this.scanFlashTimer) {
        clearTimeout(this.scanFlashTimer);
        this.scanFlashTimer = null;
      }
      if (this.toastTimer) {
        clearTimeout(this.toastTimer);
        this.toastTimer = null;
      }
      if (this.focusIndicator.timer) {
        clearTimeout(this.focusIndicator.timer);
        this.focusIndicator.timer = null;
      }
    },

    pauseScanning() {
      if (!this.isScanning || this.isScanPaused) return;
      this.isScanPaused = true;
      this.$emit("paused", true);
    },

    resumeScanning(opts = {}) {
      const { keepDedupe = false } = opts || {};
      if (!this.isScanning) return;
      this.isScanPaused = false;
      if (!keepDedupe) {
        const prev = this.lastConfirmedText;
        this.resetDedupe();
        if (prev && this.cooldownMs > 0) {
          this.recentScans[prev] = Date.now();
        }
      }
      this.$emit("paused", false);
    },

    resetDedupe() {
      this.lastConfirmedText = "";
      this.lastDuplicateToastAt = 0;
      this.lastInvalidToastAt = 0;
      this.recentScans = {};
    },

    async initNativeQrDetector() {
      if (typeof window === "undefined" || !("BarcodeDetector" in window)) {
        this.isNativeDetectorAvailable = false;
        this.nativeBarcodeDetector = null;
        return;
      }
      try {
        const supported = await window.BarcodeDetector.getSupportedFormats();
        if (Array.isArray(supported) && supported.includes("qr_code")) {
          this.nativeBarcodeDetector = new window.BarcodeDetector({ formats: ["qr_code"] });
          this.isNativeDetectorAvailable = true;
        } else {
          this.nativeBarcodeDetector = null;
          this.isNativeDetectorAvailable = false;
        }
      } catch (_) {
        try {
          this.nativeBarcodeDetector = new window.BarcodeDetector({ formats: ["qr_code"] });
          this.isNativeDetectorAvailable = true;
        } catch (__) {
          this.nativeBarcodeDetector = null;
          this.isNativeDetectorAvailable = false;
        }
      }
    },

    getVideoElement() {
      return this.$refs.videoEl || (this.$el && this.$el.querySelector("video")) || null;
    },

    getActiveVideoTrack() {
      const video = this.getVideoElement();
      const stream = this.mediaStream || (video && video.srcObject);
      return stream && stream.getVideoTracks ? stream.getVideoTracks()[0] || null : null;
    },

    toggleFlip() {
      this.isFlipped = !this.isFlipped;
    },

    async toggleMacroMode() {
      if (!this.hasMacroCamera || !this.macroCameraId) {
        this.showToast(
          this.lang === "el" ? "Δεν εντοπίστηκε ξεχωριστός φακός Macro" : "No separate macro lens detected",
          "info",
          2000
        );
        return;
      }

      if (this.isMacroMode) {
        this.selectedCameraId = this.normalCameraId || (this.cameras[0] && this.cameras[0].id) || null;
        this.isMacroMode = false;
      } else {
        this.selectedCameraId = this.macroCameraId;
        this.isMacroMode = true;
      }

      if (this.isScanning) {
        await this.restartScanner();
      }
    },

    setScanAreaMode(mode) {
      if (this.scanAreaMode === mode) return;
      this.scanAreaMode = mode;
    },

    async restartScanner() {
      if (this.isScanning) {
        await this.stopScanning();
        await this.startScanning();
      }
    },

    showToast(msg, type = "info", duration = 3000) {
      this.toastMessage = msg;
      this.toastType = type;
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastMessage = "";
      }, duration);
    },

    emitError(err, fallbackMsg) {
      const message = fallbackMsg || this.formatErrorMessage(err);
      this.errorMessage = message;
      this.$emit("error", {
        name: (err && err.name) || "ScannerError",
        message,
        raw: err || null
      });
    },

    async onCameraSelectChange() {
      this.isMacroMode = Boolean(this.macroCameraId && this.selectedCameraId === this.macroCameraId);
      await this.restartScanner();
    },

    findCameraZero(cameras) {
      if (!cameras || cameras.length === 0) return null;

      const cam0 = cameras.find(c => {
        const l = (c.label || "").toLowerCase();
        if (l.includes("0.5") || l.includes("0.6") || l.includes("front") || l.includes("selfie")) return false;
        return l.includes("camera2 0") ||
               l.includes("camera 0") ||
               l.includes("cam 0") ||
               l.includes("rear 0") ||
               l.includes("back 0") ||
               l.includes("facing back 0") ||
               l.includes("id 0") ||
               /\b0\b/.test(l);
      });
      if (cam0) return cam0;

      const mainCam = cameras.find(c => {
        const l = (c.label || "").toLowerCase();
        if (l.includes("ultra") || l.includes("0.5") || l.includes("0.6") || l.includes("tele") || l.includes("depth") || l.includes("macro") || l.includes("front")) return false;
        return l.includes("main") || l.includes("primary") || l.includes("wide") || l.includes("back") || l.includes("rear");
      });
      if (mainCam) return mainCam;

      return cameras[0];
    },

    isCameraZero(cam) {
      if (!cam) return false;
      const l = (cam.label || "").toLowerCase();
      if (l.includes("0.5") || l.includes("0.6") || l.includes("front") || l.includes("selfie")) return false;
      return l.includes("camera2 0") ||
             l.includes("camera 0") ||
             l.includes("rear 0") ||
             l.includes("back 0") ||
             l.includes("id 0") ||
             /\b0\b/.test(l) ||
             cam.id === this.normalCameraId;
    },

    async fetchAvailableCameras() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        return false;
      }
      try {
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = allDevices
          .filter(d => d.kind === "videoinput")
          .map(d => ({ id: d.deviceId, label: d.label || "" }));

        if (videoDevices.length === 0 || videoDevices.every(d => !d.label)) {
          return false;
        }

        const rearCameras = videoDevices.filter(d => {
          const label = d.label.toLowerCase();
          const isExplicitRear = label.includes("facing back") || label.includes("rear");
          const isFront = !isExplicitRear && (
            label.includes("front") ||
            label.includes("user") ||
            label.includes("selfie") ||
            label.includes("μπροστά") ||
            label.includes("face") ||
            label.includes("camera2 1") ||
            label.includes("forward")
          );
          return !isFront;
        });

        this.cameras = rearCameras.length > 0 ? rearCameras : videoDevices;

        const cam0 = this.findCameraZero(this.cameras);
        this.normalCameraId = cam0 ? cam0.id : this.cameras[0].id;
        const macroCam = this.cameras.find(c => /\bmacro\b|\bclose\b/i.test(c.label || ""));
        this.macroCameraId = macroCam ? macroCam.id : null;
        this.hasMacroCamera = Boolean(macroCam);
        if (!this.selectedCameraId || !this.cameras.some(c => c.id === this.selectedCameraId)) {
          this.selectedCameraId = this.normalCameraId;
        }
        this.isMacroMode = Boolean(this.macroCameraId && this.selectedCameraId === this.macroCameraId);
        return true;
      } catch (_) {
        return false;
      }
    },

    measureVideoResolution() {
      const video = this.getVideoElement();
      if (video && video.videoWidth && video.videoHeight) {
        this.videoResolution = `${video.videoWidth}x${video.videoHeight}`;
      }
    },

    buildVideoConstraints(deviceId = null) {
      const constraints = {
        width: { ideal: 1920, max: 3840 },
        height: { ideal: 1080, max: 2160 }
      };
      if (deviceId) {
        constraints.deviceId = { exact: deviceId };
      } else {
        constraints.facingMode = { ideal: "environment" };
      }
      return { video: constraints, audio: false };
    },

    async openCameraStream(deviceId = null) {
      let stream = await navigator.mediaDevices.getUserMedia(this.buildVideoConstraints(deviceId));

      if (!deviceId && this.cameras.length === 0) {
        const hasLabels = await this.fetchAvailableCameras();
        if (hasLabels && this.selectedCameraId) {
          const activeTrack = stream.getVideoTracks()[0];
          const activeDeviceId = activeTrack && activeTrack.getSettings ? activeTrack.getSettings().deviceId : null;
          if (activeDeviceId && activeDeviceId !== this.selectedCameraId) {
            stream.getTracks().forEach(t => t.stop());
            stream = await navigator.mediaDevices.getUserMedia(this.buildVideoConstraints(this.selectedCameraId));
          }
        }
      }

      const video = this.getVideoElement();
      if (!video) {
        stream.getTracks().forEach(t => t.stop());
        throw new Error("Video element not mounted.");
      }

      if (this._trackCleanup) {
        try { this._trackCleanup(); } catch (_) {}
        this._trackCleanup = null;
      }
      this.mediaStream = stream;
      const primaryTrack = stream.getVideoTracks && stream.getVideoTracks()[0];
      if (primaryTrack && primaryTrack.addEventListener) {
        const onEnded = () => {
          if (this.isScanning && this.mediaStream === stream) {
            this.handleUnexpectedStreamLoss();
          }
        };
        primaryTrack.addEventListener("ended", onEnded);
        this._trackCleanup = () => {
          try { primaryTrack.removeEventListener("ended", onEnded); } catch (_) {}
        };
      }
      video.srcObject = stream;
      await new Promise((resolve) => {
        if (video.readyState >= 1) {
          resolve();
          return;
        }
        const onLoaded = () => {
          video.removeEventListener("loadedmetadata", onLoaded);
          resolve();
        };
        video.addEventListener("loadedmetadata", onLoaded);
        setTimeout(resolve, 1000);
      });
      await video.play().catch(() => {});
    },

    isStreamHealthy() {
      const stream = this.mediaStream;
      if (!stream || stream.active === false) return false;
      const track = stream.getVideoTracks && stream.getVideoTracks()[0];
      if (!track || track.readyState === "ended" || track.enabled === false) return false;
      return true;
    },

    scheduleWakeRestart(restorePaused = false) {
      if (this._wakeTimer) clearTimeout(this._wakeTimer);
      this._wakeTimer = setTimeout(async () => {
        this._wakeTimer = null;
        if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
        if (this.isScanning && this.isStreamHealthy()) return;
        await this.startScanning({ silentOnFail: true, retryOnBusy: true });
        if (this.isScanning && restorePaused) {
          this.pauseScanning();
        }
      }, 240);
    },

    async handleUnexpectedStreamLoss() {
      const wasPaused = this.isScanPaused;
      const isHidden = typeof document !== "undefined" && document.visibilityState === "hidden";
      if (isHidden) {
        this._suspendedByVisibility = true;
        this._suspendedWhilePaused = wasPaused;
        await this.stopScanning({ internalSuspend: true });
        return;
      }
      await this.stopScanning({ internalSuspend: true });
      this.scheduleWakeRestart(wasPaused);
    },

    handlePageVisibilityChange() {
      if (typeof document === "undefined") return;
      if (document.visibilityState === "hidden") {
        if (this.isScanning || this.isInitializing) {
          this._suspendedByVisibility = true;
          this._suspendedWhilePaused = this.isScanPaused;
          this.stopScanning({ internalSuspend: true });
        }
      } else if (document.visibilityState === "visible") {
        if (this._suspendedByVisibility) {
          this.scheduleWakeRestart(this._suspendedWhilePaused);
        } else if (this.isScanning && !this.isStreamHealthy()) {
          this.handleUnexpectedStreamLoss();
        }
      }
    },

    handleWindowWake() {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (this._suspendedByVisibility) {
        this.scheduleWakeRestart(this._suspendedWhilePaused);
      } else if (this.isScanning && !this.isStreamHealthy()) {
        this.handleUnexpectedStreamLoss();
      }
    },

    async startScanning(opts = {}) {
      const { silentOnFail = false, retryOnBusy = false } = opts || {};
      if (this.isScanning) {
        if (this.isStreamHealthy()) return;
        await this.stopScanning({ internalSuspend: true });
      }
      if (this.isInitializing) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const msg = this.lang === "el"
          ? "Η πρόσβαση στην κάμερα απαιτεί HTTPS και υποστηριζόμενο browser."
          : "Camera access requires HTTPS and a supported browser.";
        if (!silentOnFail) this.emitError({ name: "HttpsRequiredError", message: msg }, msg);
        return;
      }

      this._suspendedByVisibility = false;
      this._suspendedWhilePaused = false;
      this.errorMessage = "";
      this.isInitializing = true;
      this.currentZoom = 1;
      this.maxZoom = 1;

      try {
        if (this.cameras.length === 0) {
          await this.fetchAvailableCameras();
        }

        if (!this.selectedCameraId && this.cameras.length > 0) {
          const cam0 = this.findCameraZero(this.cameras);
          this.selectedCameraId = cam0 ? cam0.id : (this.normalCameraId || null);
        }

        if (!this.nativeBarcodeDetector) {
          await this.initNativeQrDetector();
        }

        try {
          await this.openCameraStream(this.selectedCameraId);
        } catch (firstErr) {
          if (retryOnBusy && firstErr && (firstErr.name === "NotReadableError" || firstErr.name === "AbortError" || firstErr.name === "OverconstrainedError")) {
            await new Promise(r => setTimeout(r, 450));
            await this.openCameraStream(null);
          } else {
            throw firstErr;
          }
        }

        this.isScanning = true;
        this.isScanPaused = false;
        this.frameTick = 0;
        this.wasmTick = 0;
        this.resetDedupe();
        this.$emit("status-change", true);

        if (this.startLoopTimer) clearTimeout(this.startLoopTimer);
        this.startLoopTimer = setTimeout(async () => {
          this.startLoopTimer = null;
          if (!this.isScanning) return;
          this.checkHardwareCapabilities();
          await this.syncTrackConstraints();
          await this.triggerActiveRefocus();
          this.measureVideoResolution();
          this.startQrVideoLoop();
        }, 300);
      } catch (err) {
        if (!silentOnFail) {
          this.emitError(err);
        } else {
          this.isScanning = false;
        }
      } finally {
        this.isInitializing = false;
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
      if (!this.isScanning) return;
      if (this.nativeScanTimer) clearInterval(this.nativeScanTimer);
      this._healthTick = 0;

      this.nativeScanTimer = setInterval(async () => {
        if (!this.isScanning) return;
        if (++this._healthTick % 20 === 0 && !this.isStreamHealthy()) {
          this.handleUnexpectedStreamLoss();
          return;
        }
        if (this.isScanPaused || this.isDetecting) return;
        const video = this.getVideoElement();
        if (!video || video.readyState < 2) return;

        this.isDetecting = true;
        try {
          if (!this.videoResolution && video.videoWidth) {
            this.measureVideoResolution();
          }

          const vw = video.videoWidth;
          const vh = video.videoHeight;
          if (!vw || !vh || vw < 50 || vh < 50) return;

          let detectedCode = null;
          let cropX = 0;
          let cropY = 0;
          let frameScale = 1;

          const forceBoxMode = this.scanAreaMode === "box";

          // Compute exact on-screen visible sensor region under CSS `object-fit: cover` (+ digital zoom)
          // so off-screen pixels clipped outside `.viewport-box` are NEVER scanned.
          const viewportEl =
            (video.closest && video.closest(".viewport-box, .mobicam-viewport")) ||
            video.parentElement ||
            video;
          const boxRect = viewportEl.getBoundingClientRect();
          const boxW = boxRect.width > 20 ? boxRect.width : 0;
          const boxH = boxRect.height > 20 ? boxRect.height : 0;
          const digitalZoom = Math.max(1, this.digitalZoomFallback || 1);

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

          const insetX = Math.floor(visW * 0.03);
          const insetY = Math.floor(visH * 0.03);
          const safeVisX = visX + insetX;
          const safeVisY = visY + insetY;
          const safeVisW = Math.max(40, visW - insetX * 2);
          const safeVisH = Math.max(40, visH - insetY * 2);

          if (vw >= 100 && safeVisW >= 40 && safeVisH >= 40) {
            if (!this.cropCanvas) {
              this.cropCanvas = document.createElement("canvas");
              this.cropCtx = this.cropCanvas.getContext("2d", { willReadFrequently: true });
            }

            const tick = this.frameTick++;
            const useCenterDetailCrop = forceBoxMode || (tick % 2 === 1);

            let srcW;
            let srcH;
            let canvasW;
            let canvasH;

            if (useCenterDetailCrop) {
              const cropRatio = forceBoxMode
                ? Math.max(0.3, Math.min(0.95, this.localCrop / 100))
                : 0.58;
              srcW = Math.max(40, Math.floor(Math.min(safeVisW, safeVisH) * cropRatio));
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

            this.cropCanvas.width = canvasW;
            this.cropCanvas.height = canvasH;
            this.cropCtx.drawImage(video, cropX, cropY, srcW, srcH, 0, 0, canvasW, canvasH);

            // Pass 1: Native GPU ML Kit strictly on the visible-viewport canvas crop
            if (this.nativeBarcodeDetector) {
              try {
                const cropResults = await this.nativeBarcodeDetector.detect(this.cropCanvas);
                if (cropResults && cropResults.length > 0 && cropResults[0].rawValue) {
                  detectedCode = {
                    text: cropResults[0].rawValue,
                    box: cropResults[0].boundingBox || null
                  };
                }
              } catch (_) {}
            }

            // Pass 2: ZXing-C++ WebAssembly QR Reader strictly on the visible-viewport canvas crop
            const shouldRunWasm = !this.nativeBarcodeDetector || (this.wasmTick++ % 3 === 0);
            if (!detectedCode && shouldRunWasm) {
              try {
                const imgData = this.cropCtx.getImageData(0, 0, canvasW, canvasH);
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
                      height: Math.max(10, maxY - minY)
                    };
                  }
                  detectedCode = {
                    text: match.text,
                    box
                  };
                }
              } catch (_) {}
            }
          }

          if (detectedCode && detectedCode.text) {
            const accepted = this.handleScanSuccess(
              detectedCode.text,
              { format: "QR_CODE", raw: detectedCode },
              { source: "camera" }
            );

            if (accepted && detectedCode.box && boxW > 0 && boxH > 0) {
              const sx = cropX + (detectedCode.box.x / frameScale);
              const sy = cropY + (detectedCode.box.y / frameScale);
              const sw = detectedCode.box.width / frameScale;
              const sh = detectedCode.box.height / frameScale;

              this.detectedBox = {
                show: true,
                x: (sx - visX) * effectiveScale,
                y: (sy - visY) * effectiveScale,
                w: sw * effectiveScale,
                h: sh * effectiveScale
              };
              if (this.detectedBoxTimer) clearTimeout(this.detectedBoxTimer);
              this.detectedBoxTimer = setTimeout(() => { this.detectedBox.show = false; }, 350);
            }
          }
        } catch (_) {
        } finally {
          this.isDetecting = false;
        }
      }, 50);
    },

    stopQrVideoLoop() {
      if (this.nativeScanTimer) {
        clearInterval(this.nativeScanTimer);
        this.nativeScanTimer = null;
      }
      this.detectedBox.show = false;
    },

    async stopScanning(opts = {}) {
      const { internalSuspend = false } = opts || {};
      if (!internalSuspend) {
        this._suspendedByVisibility = false;
        this._suspendedWhilePaused = false;
      }
      if (this._trackCleanup) {
        try { this._trackCleanup(); } catch (_) {}
        this._trackCleanup = null;
      }
      this.stopQrVideoLoop();
      this.clearTimers();
      this.isScanPaused = false;
      this.resetDedupe();
      this.videoResolution = "";
      this.cropCanvas = null;
      this.cropCtx = null;

      const wasScanning = this.isScanning;
      if (this.mediaStream) {
        try {
          this.mediaStream.getTracks().forEach(track => track.stop());
        } catch (_) {}
        this.mediaStream = null;
      }
      const video = this.getVideoElement();
      if (video && video.srcObject) {
        video.srcObject = null;
      }

      if (wasScanning) {
        this.isScanning = false;
        this.$emit("status-change", false);
      }
      this.isTorchOn = false;
      this.hasTorch = false;
      this.currentZoom = 1;
      this.maxZoom = 1;
      this.digitalZoomFallback = 1;
    },

    async cleanupScanner() {
      await this.stopScanning();
    },

    handleScanSuccess(decodedText, rawMeta = null, { source = "camera", bypassCooldown = false } = {}) {
      if (!decodedText || typeof decodedText !== "string") return false;
      const trimmed = decodedText.trim();
      if (!trimmed) return false;
      if (!bypassCooldown && this.isScanPaused) return false;

      const now = Date.now();
      const parsedUrl = parseQrUrl(trimmed);

      if (this.localUrlOnly && !parsedUrl) {
        this.$emit("invalid-qr", {
          text: trimmed,
          source,
          timestamp: new Date().toISOString()
        });

        if (source === "file") {
          this.errorMessage = this.lang === "el"
            ? "Ο κωδικός QR στην εικόνα δεν περιέχει έγκυρο σύνδεσμο (http/https URL)."
            : "The QR code in this image does not contain a valid http/https URL.";
        } else if ((now - this.lastInvalidToastAt) > 2500) {
          this.lastInvalidToastAt = now;
          this.showToast(
            this.lang === "el" ? "⚠️ Το QR δεν είναι σύνδεσμος URL" : "⚠️ QR code is not a valid URL",
            "warning",
            1800
          );
        }
        return false;
      }

      if (!bypassCooldown && this.localPreventConsecutive && this.lastConfirmedText === trimmed) {
        if ((now - this.lastDuplicateToastAt) > 2500) {
          this.lastDuplicateToastAt = now;
          this.showToast(
            this.lang === "el" ? "✓ Ήδη σαρώθηκε (σαρώστε επόμενο QR)" : "✓ Already scanned (scan next QR)",
            "info",
            1500
          );
        }
        return false;
      }

      if (!bypassCooldown && this.cooldownMs > 0) {
        Object.keys(this.recentScans).forEach(key => {
          if ((now - this.recentScans[key]) >= this.cooldownMs) {
            delete this.recentScans[key];
          }
        });

        if (this.recentScans[trimmed] && (now - this.recentScans[trimmed]) < this.cooldownMs) {
          this.recentScans[trimmed] = now;
          return false;
        }
        this.recentScans[trimmed] = now;
      }

      this.lastConfirmedText = trimmed;

      this.scanFlashActive = true;
      if (this.scanFlashTimer) clearTimeout(this.scanFlashTimer);
      this.scanFlashTimer = setTimeout(() => { this.scanFlashActive = false; }, 250);

      if (this.localSound) {
        try { this.playSuccessBeep(); } catch (_) {}
      }

      if (this.localVibrate && "vibrate" in navigator) {
        try { navigator.vibrate(80); } catch (_) {}
      }

      const parsed = parsedUrl || parseScanResult(trimmed);
      this.$emit("scan", {
        url: parsedUrl ? parsedUrl.url : null,
        text: trimmed,
        isUrl: Boolean(parsedUrl),
        parsedUrl: parsedUrl || null,
        parsed,
        format: "QR_CODE",
        source,
        timestamp: new Date().toISOString(),
        result: rawMeta
      });

      if (this.stopOnScan && this.isScanning) {
        this.stopScanning();
      } else if (this.pauseOnScan && this.isScanning) {
        this.pauseScanning();
      }

      return true;
    },

    async cycleCamera() {
      if (this.cameras.length < 2) return;
      const currentIndex = this.cameras.findIndex(c => c.id === this.selectedCameraId);
      const nextIndex = (currentIndex + 1) % this.cameras.length;
      const nextCam = this.cameras[nextIndex];
      this.selectedCameraId = nextCam.id;
      this.isMacroMode = Boolean(this.macroCameraId && nextCam.id === this.macroCameraId);
      const camLabel = nextCam.label || `Camera ${nextIndex + 1}`;
      this.showToast(`📷 ${camLabel}`, "info", 2000);

      await this.restartScanner();
    },

    checkHardwareCapabilities() {
      try {
        const track = this.getActiveVideoTrack();
        const capabilities = (track && track.getCapabilities ? track.getCapabilities() : null) || {};
        this.hardwareCapabilities = capabilities;

        this.hasTorch = capabilities.torch !== undefined ? Boolean(capabilities.torch) : false;
        if (capabilities.zoom) {
          this.minZoom = capabilities.zoom.min || 1;
          this.maxZoom = Math.min(capabilities.zoom.max || 1, 5);
          this.currentZoom = 1 >= this.minZoom && 1 <= this.maxZoom ? 1 : this.minZoom;
        }
      } catch (_) {
        this.hasTorch = false;
        this.maxZoom = 1;
      }
    },

    async applySpecificZoom(zoomVal) {
      if (this.maxZoom > 1 || this.minZoom < 1) {
        const targetZoom = Math.max(this.minZoom, Math.min(zoomVal, this.maxZoom));
        this.currentZoom = targetZoom;
        this.digitalZoomFallback = 1;
        await this.syncTrackConstraints({ zoom: targetZoom });
      } else {
        this.currentZoom = zoomVal;
        this.digitalZoomFallback = zoomVal;
      }
    },

    async syncTrackConstraints(options = {}) {
      const track = this.getActiveVideoTrack();
      if (!track) return false;

      const caps = (track.getCapabilities && track.getCapabilities()) || {};
      const adv = {
        torch: !!this.isTorchOn,
        focusMode: "continuous",
        exposureMode: "continuous",
        whiteBalanceMode: "continuous"
      };

      if (caps.zoom && this.currentZoom !== 1) {
        const minZ = caps.zoom.min || 1;
        const maxZ = caps.zoom.max || 1;
        adv.zoom = Math.max(minZ, Math.min(this.currentZoom, maxZ));
      }

      // Anti-glare exposure compensation on white A4 / glossy thermal shipping paper
      if (caps.exposureCompensation) {
        if (this.isTorchOn) {
          const minEV = caps.exposureCompensation.min !== undefined ? caps.exposureCompensation.min : -2;
          adv.exposureCompensation = Math.max(minEV, -1.0);
        } else {
          adv.exposureCompensation = 0;
        }
      }

      Object.assign(adv, options);

      try {
        await track.applyConstraints({ advanced: [adv] });
        return true;
      } catch (_) {}

      try {
        const minAdv = { torch: !!this.isTorchOn };
        if (!caps.focusMode || (Array.isArray(caps.focusMode) && caps.focusMode.includes("continuous"))) {
          minAdv.focusMode = "continuous";
        }
        await track.applyConstraints({ advanced: [minAdv] });
        return true;
      } catch (_) {}

      try {
        await track.applyConstraints({ advanced: [{ torch: !!this.isTorchOn }] });
        try {
          await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
        } catch (_) {}
        return true;
      } catch (_) {}

      return false;
    },

    async triggerActiveRefocus() {
      const track = this.getActiveVideoTrack();
      if (!track) return;

      try {
        await track.applyConstraints({
          advanced: [{ focusMode: "single-shot" }]
        });
      } catch (_) {}

      const refocusTimer = setTimeout(async () => {
        if (!this.isScanning) return;
        try {
          await this.syncTrackConstraints();
        } catch (_) {}
      }, 150);
      this.refocusTimers.push(refocusTimer);
    },

    async toggleTorch() {
      if (!this.isScanning) {
        this.showToast(this.lang === "el" ? "⚠️ Ξεκινήστε πρώτα την κάμερα" : "⚠️ Start camera first", "warning");
        return;
      }

      const track = this.getActiveVideoTrack();
      if (!track) {
        this.showToast(this.lang === "el" ? "⚠️ Δεν βρέθηκε ενεργή κάμερα" : "⚠️ No active video track", "error");
        return;
      }

      const targetTorch = !this.isTorchOn;
      this.isTorchOn = targetTorch;

      const applied = await this.syncTrackConstraints();
      if (applied) {
        this.hasTorch = true;
        this.showToast(
          this.isTorchOn
            ? (this.lang === "el" ? "🔦 Φακός: Ενεργός (Anti-Glare)" : "🔦 Flashlight: ON")
            : (this.lang === "el" ? "💡 Φακός: Ανενεργός" : "💡 Flashlight: OFF"),
          "info",
          2200
        );
        this.refocusTimers.push(
          setTimeout(() => { if (this.isScanning) this.triggerActiveRefocus(); }, 100),
          setTimeout(() => { if (this.isScanning) this.triggerActiveRefocus(); }, 450)
        );
      } else {
        this.isTorchOn = !targetTorch;
        this.showToast(
          this.lang === "el"
            ? "⚠️ Ο φακός δεν υποστηρίζεται σε αυτή την κάμερα."
            : "⚠️ Torch not supported on this camera.",
          "error",
          2800
        );
      }
    },

    handleTouchStart(e) {
      if (!this.isScanning) return;
      if (e.touches.length === 2) {
        this.initialPinchDistance = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        this.initialPinchZoom = this.currentZoom;
      }
    },

    handleTouchMove(e) {
      if (!this.isScanning || e.touches.length !== 2 || !this.initialPinchDistance) return;
      const currentDistance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = currentDistance / this.initialPinchDistance;
      const maxLimit = this.maxZoom > 1 ? this.maxZoom : 4.0;
      const targetZoom = Math.max(this.minZoom, Math.min(this.initialPinchZoom * ratio, maxLimit));
      this.applySpecificZoom(targetZoom);
    },

    handleTouchEnd(e) {
      if (e.touches.length < 2) {
        this.initialPinchDistance = null;
      }
    },

    async handleViewportClick(e) {
      if (!this.isScanning) return;
      const rect = this.$refs.viewportBox.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      this.focusIndicator = { show: true, x, y, timer: null };
      if (this.focusIndicator.timer) clearTimeout(this.focusIndicator.timer);
      this.focusIndicator.timer = setTimeout(() => {
        this.focusIndicator.show = false;
      }, 1000);

      await this.triggerActiveRefocus();
    },

    triggerFileInput() {
      if (this.$refs.fileInput) {
        this.$refs.fileInput.click();
      }
    },

    async decodeQrFromImageElement(img) {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const maxSide = Math.max(img.width, img.height);
      const candidateCaps = maxSide > 1800 ? [1600, Math.min(maxSide, 3000)] : [maxSide];

      for (let i = 0; i < candidateCaps.length; i++) {
        const cap = candidateCaps[i];
        const scale = Math.min(1, cap / maxSide);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const wasmResults = await readBarcodesFromImageData(imgData, ZXING_QR_OPTIONS);
        if (wasmResults && wasmResults.length > 0 && wasmResults[0].text) {
          return wasmResults[0].text;
        }

        if (!this.nativeBarcodeDetector) {
          await this.initNativeQrDetector();
        }
        if (this.nativeBarcodeDetector) {
          try {
            const nativeResults = await this.nativeBarcodeDetector.detect(canvas);
            if (nativeResults && nativeResults.length > 0 && nativeResults[0].rawValue) {
              return nativeResults[0].rawValue;
            }
          } catch (_) {}
        }
      }

      return null;
    },

    async handleFileUpload(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      this.errorMessage = "";
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = new Image();
        img.src = objectUrl;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });

        const qrText = await this.decodeQrFromImageElement(img);
        if (qrText) {
          this.handleScanSuccess(
            qrText,
            { format: "QR_CODE" },
            { source: "file", bypassCooldown: true }
          );
          return;
        }

        const msg = this.lang === "el"
          ? "Δεν εντοπίστηκε έγκυρος κωδικός QR στην εικόνα."
          : "Could not detect a valid QR code in this image.";
        this.emitError({ name: "QrNotFoundError", message: msg }, msg);
      } catch (_) {
        const msg = this.lang === "el"
          ? "Αποτυχία ανάγνωσης του αρχείου εικόνας."
          : "Failed to decode the selected image file.";
        this.emitError({ name: "ImageDecodeError", message: msg }, msg);
      } finally {
        URL.revokeObjectURL(objectUrl);
        event.target.value = "";
      }
    },

    playSuccessBeep() {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        if (!this.audioCtx) this.audioCtx = new AudioContext();
        if (this.audioCtx.state === "suspended") this.audioCtx.resume();
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(950, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, this.audioCtx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.25, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.12);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.12);
      } catch (_) {}
    },

    formatErrorMessage(err) {
      if (typeof err === "string") return err;
      if (!err) return "Failed to start camera.";
      if (err.name === "NotAllowedError" || (err.message && err.message.includes("Permission"))) {
        return this.lang === "el"
          ? "Η πρόσβαση στην κάμερα απορρίφθηκε. Επιτρέψτε την κάμερα στις ρυθμίσεις του browser."
          : "Camera permission denied. Please allow camera access in browser settings.";
      }
      if (err.name === "NotFoundError") {
        return this.lang === "el" ? "Δεν βρέθηκε κάμερα στη συσκευή." : "No camera found on this device.";
      }
      if (err.name === "NotReadableError") {
        return this.lang === "el" ? "Η κάμερα χρησιμοποιείται ήδη από άλλη εφαρμογή." : "Camera is already in use by another app.";
      }
      return err.message || "Failed to start camera.";
    }
  }
};
</script>

<style scoped>
.scanner-wrapper,
.scanner-wrapper * {
  box-sizing: border-box;
}

.scanner-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
}

.hidden-file-input {
  display: none;
}

.settings-panel {
  width: 100%;
  margin-bottom: 14px;
  background: #1e293b;
  border: 1px solid #3b82f6;
  padding: 16px;
  border-radius: 14px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
}

.engine-info-group {
  background: rgba(56, 189, 248, 0.08);
  border: 1px solid rgba(56, 189, 248, 0.25);
  padding: 10px 12px;
  border-radius: 10px;
  margin-bottom: 14px;
}

.engine-pill {
  display: inline-block;
  font-size: 0.76rem;
  font-weight: 700;
  color: #94a3b8;
  padding: 4px 8px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
}

.engine-pill.hw-active {
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.2);
  border: 1px solid rgba(56, 189, 248, 0.4);
}

.macro-setting-box {
  background: rgba(16, 185, 129, 0.08);
  border: 1px solid rgba(16, 185, 129, 0.25);
  padding: 10px 12px;
  border-radius: 10px;
}

.filter-setting-box {
  background: rgba(59, 130, 246, 0.06);
  border: 1px solid rgba(59, 130, 246, 0.2);
  padding: 10px 12px;
  border-radius: 10px;
}

.setting-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.panel-header h4 {
  font-size: 0.92rem;
  color: #38bdf8;
  font-weight: 700;
  margin: 0;
}

.btn-close {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1rem;
  cursor: pointer;
  padding: 4px;
}

.setting-group {
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
}

.setting-group label {
  font-size: 0.82rem;
  font-weight: 600;
  margin-bottom: 6px;
  color: #e2e8f0;
}

.pill-group {
  display: flex;
  gap: 6px;
  margin-bottom: 4px;
  flex-wrap: wrap;
}

.pill-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #94a3b8;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.76rem;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.15s;
}

.pill-btn.selected {
  background: #2563eb;
  border-color: #38bdf8;
  color: white;
  box-shadow: 0 0 10px rgba(37, 99, 235, 0.4);
}

.setting-group input[type="range"] {
  width: 100%;
  accent-color: #38bdf8;
  margin-bottom: 4px;
}

.setting-group small {
  font-size: 0.72rem;
  color: #64748b;
  line-height: 1.35;
  margin-top: 4px;
}

.toggles-row {
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 0;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  color: #e2e8f0;
  cursor: pointer;
}

/* Viewport Area */
.viewport-box {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  background-color: #020617;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: pan-y;
  transition: box-shadow 0.3s ease;
}

.viewport-box.macro-active-viewport {
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.7), 0 0 0 2px rgba(16, 185, 129, 0.5);
}

.qr-video-target {
  width: 100% !important;
  height: 100% !important;
  position: absolute;
  top: 0;
  left: 0;
}

.scanner-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* Macro HUD Badge */
.macro-hud-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  background: rgba(6, 78, 59, 0.85);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(52, 211, 153, 0.6);
  color: #34d399;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.5px;
  padding: 4px 10px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  gap: 6px;
  z-index: 22;
  box-shadow: 0 2px 10px rgba(16, 185, 129, 0.4);
}

.macro-glow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: #34d399;
  box-shadow: 0 0 8px #34d399;
  animation: pulseDot 1.2s infinite;
}

@keyframes pulseDot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}

/* Detected Box Highlight */
.detected-box-overlay {
  position: absolute;
  border: 3px solid #10b981;
  background: rgba(16, 185, 129, 0.25);
  border-radius: 8px;
  box-shadow: 0 0 16px #10b981;
  pointer-events: none;
  z-index: 28;
  animation: boxDetectPulse 0.3s ease-out;
}

@keyframes boxDetectPulse {
  from { transform: scale(1.1); opacity: 0.8; }
  to { transform: scale(1); opacity: 1; }
}

/* Tap-to-Focus Indicator */
.focus-indicator {
  position: absolute;
  width: 50px;
  height: 50px;
  border: 2px solid #38bdf8;
  border-radius: 8px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 30;
  box-shadow: 0 0 12px #38bdf8;
  animation: pulseFocus 0.9s cubic-bezier(0.1, 0.8, 0.2, 1) forwards;
}

.focus-indicator.macro-focus {
  border-color: #34d399;
  box-shadow: 0 0 14px #34d399;
}

@keyframes pulseFocus {
  0% { transform: translate(-50%, -50%) scale(1.4); opacity: 1; }
  50% { transform: translate(-50%, -50%) scale(0.95); opacity: 0.8; }
  100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
}

/* Viewfinder Overlay, Reticle & Laser */
.viewfinder-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 10;
}

.reticle-box {
  position: absolute;
  transition: all 0.25s ease;
}

.corner {
  position: absolute;
  width: 24px;
  height: 24px;
  border-color: #38bdf8;
  border-style: solid;
  transition: border-color 0.3s;
}

.macro-reticle .corner {
  border-color: #34d399 !important;
}

.top-left { top: 0; left: 0; border-width: 4px 0 0 4px; border-top-left-radius: 10px; }
.top-right { top: 0; right: 0; border-width: 4px 4px 0 0; border-top-right-radius: 10px; }
.bottom-left { bottom: 0; left: 0; border-width: 0 0 4px 4px; border-bottom-left-radius: 10px; }
.bottom-right { bottom: 0; right: 0; border-width: 0 4px 4px 0; border-bottom-right-radius: 10px; }

.macro-crosshair {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.crosshair-h {
  position: absolute;
  width: 20px;
  height: 1px;
  background: rgba(52, 211, 153, 0.7);
}

.crosshair-v {
  position: absolute;
  width: 1px;
  height: 20px;
  background: rgba(52, 211, 153, 0.7);
}

.crosshair-box {
  width: 24px;
  height: 24px;
  border: 1px dashed rgba(52, 211, 153, 0.6);
  border-radius: 4px;
}

.laser-beam {
  position: absolute;
  left: 4%;
  width: 92%;
  height: 2px;
  background: linear-gradient(90deg, transparent, #38bdf8, #818cf8, #38bdf8, transparent);
  box-shadow: 0 0 14px #38bdf8, 0 0 4px #fff;
  animation: scanMove 1.1s cubic-bezier(0.65, 0, 0.35, 1) infinite alternate;
  z-index: 12;
}

.laser-beam.laser-macro {
  background: linear-gradient(90deg, transparent, #34d399, #10b981, #34d399, transparent) !important;
  box-shadow: 0 0 14px #10b981, 0 0 6px #fff !important;
  animation: scanMove 0.9s cubic-bezier(0.65, 0, 0.35, 1) infinite alternate !important;
}

@keyframes scanMove {
  0% { top: 8%; opacity: 0.25; }
  12% { opacity: 1; }
  88% { opacity: 1; }
  100% { top: 92%; opacity: 0.25; }
}

.scan-flash-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(34, 197, 94, 0.35);
  z-index: 25;
  animation: flashFade 0.25s ease-out forwards;
}

@keyframes flashFade {
  from { opacity: 1; }
  to { opacity: 0; }
}

.floating-overlay-controls {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 8px;
  z-index: 20;
}

.icon-btn {
  background: rgba(15, 23, 42, 0.75);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
}

.icon-btn:active { transform: scale(0.92); }

.macro-btn.active {
  background: #059669;
  border-color: #34d399;
  box-shadow: 0 0 16px rgba(52, 211, 153, 0.7);
}

.torch-btn.active {
  background: #f59e0b;
  border-color: #fbbf24;
  box-shadow: 0 0 16px rgba(245, 158, 11, 0.7);
}

.floating-zoom-bar {
  position: absolute;
  bottom: 12px;
  display: flex;
  gap: 6px;
  z-index: 20;
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(8px);
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.zoom-pill {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 4px 8px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s;
}

.zoom-pill.active {
  background: #3b82f6;
  color: white;
  box-shadow: 0 0 8px rgba(59, 130, 246, 0.6);
}

/* Idle State */
.idle-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #64748b;
  text-align: center;
  padding: 24px;
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 5;
}

.idle-icon-wrapper {
  position: relative;
  width: 76px;
  height: 76px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
}

.idle-icon {
  font-size: 2.6rem;
  z-index: 2;
}

.idle-ring {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2px dashed rgba(56, 189, 248, 0.3);
  animation: rotateRing 12s linear infinite;
}

@keyframes rotateRing {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.idle-text {
  font-size: 1.02rem;
  font-weight: 600;
  color: #cbd5e1;
  margin: 0;
}

.idle-sub {
  font-size: 0.8rem;
  color: #64748b;
  margin-top: 6px;
  max-width: 260px;
}

/* Badges */
.status-badges-container {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  margin-top: 12px;
  align-items: center;
}

.badge-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
}

.info-badge {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 8px;
}

.engine-badge {
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.2);
}

.mode-badge {
  color: #a855f7;
  background: rgba(168, 85, 247, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.2);
}

.macro-status-badge {
  color: #34d399;
  background: rgba(16, 185, 129, 0.15);
  border: 1px solid rgba(16, 185, 129, 0.35);
  font-weight: 700;
}

.contrast-badge {
  color: #fbbf24;
  background: rgba(245, 158, 11, 0.15);
  border: 1px solid rgba(245, 158, 11, 0.35);
  font-weight: 700;
}

.zoom-badge {
  color: #f59e0b;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.2);
}

.camera-badge {
  color: #10b981;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.2);
  max-width: 90%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Error Banner */
.error-banner {
  margin-top: 12px;
  padding: 10px 14px;
  background: rgba(239, 68, 68, 0.15);
  border: 1px solid rgba(239, 68, 68, 0.4);
  color: #fca5a5;
  border-radius: 10px;
  font-size: 0.82rem;
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.btn-dismiss-err {
  background: none;
  border: none;
  color: #fca5a5;
  cursor: pointer;
  font-size: 0.9rem;
}

/* Action Bar & Paused Overlay */
.action-bar {
  width: 100%;
}

.action-bar-top {
  margin-top: 0;
  margin-bottom: 10px;
}

.action-bar-split {
  display: flex;
  gap: 8px;
  width: 100%;
}

.viewport-box.is-idle {
  aspect-ratio: auto !important;
  min-height: 200px;
  max-height: 240px;
  cursor: pointer;
}

.paused-overlay {
  position: absolute;
  inset: 0;
  background: rgba(2, 6, 23, 0.55);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 26;
  cursor: pointer;
}

.paused-pill {
  background: rgba(16, 185, 129, 0.92);
  color: #022c22;
  padding: 10px 18px;
  border-radius: 999px;
  font-size: 0.9rem;
  font-weight: 800;
  box-shadow: 0 4px 18px rgba(16, 185, 129, 0.5);
}

.mobicam-btn {
  width: 100%;
  padding: 13px 14px;
  font-size: 0.98rem;
  font-weight: 700;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s ease;
}

.mobicam-btn-grow {
  flex: 1;
  width: auto;
}

.mobicam-btn-icon {
  flex: 0 0 auto;
  width: 48px;
  padding: 0;
  border-radius: 12px;
  background: #1e293b;
  border: 1px solid #334155;
  color: #f8fafc;
  font-size: 1.15rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.mobicam-btn-icon:hover,
.mobicam-btn-icon.active {
  background: rgba(59, 130, 246, 0.2);
  border-color: #3b82f6;
}

.mobicam-btn-primary {
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  color: white;
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.4);
}

.mobicam-btn-primary:active { transform: scale(0.98); }
.mobicam-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }

.mobicam-btn-danger {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: white;
  box-shadow: 0 4px 16px rgba(239, 68, 68, 0.4);
}

.mobicam-btn-danger:active { transform: scale(0.98); }

.camera-select-dropdown {
  width: 100%;
  padding: 8px 12px;
  background: rgba(30, 41, 59, 0.9);
  color: #f1f5f9;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  font-size: 0.85rem;
  margin-top: 6px;
  outline: none;
}

.camera-caps-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.cap-tag {
  font-size: 0.72rem;
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  color: #94a3b8;
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-weight: 600;
}

.cap-tag.cap-ok {
  color: #34d399;
  background: rgba(16, 185, 129, 0.12);
  border-color: rgba(16, 185, 129, 0.3);
}

.cap-tag.cap-no {
  color: #f87171;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.25);
}

.scanner-toast {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 0.82rem;
  font-weight: 600;
  z-index: 120;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  text-align: center;
  max-width: 90%;
  pointer-events: none;
}

.toast-info {
  background: rgba(15, 23, 42, 0.95);
  color: #38bdf8;
  border: 1px solid rgba(56, 189, 248, 0.4);
  backdrop-filter: blur(8px);
}

.toast-warning {
  background: rgba(45, 26, 0, 0.95);
  color: #fbbf24;
  border: 1px solid rgba(245, 158, 11, 0.4);
  backdrop-filter: blur(8px);
}

.toast-error {
  background: rgba(69, 10, 10, 0.95);
  color: #fca5a5;
  border: 1px solid rgba(239, 68, 68, 0.4);
  backdrop-filter: blur(8px);
}

.toast-fade-enter-active, .toast-fade-leave-active {
  transition: all 0.25s ease;
}

.toast-fade-enter, .toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -10px);
}

.torch-active-badge {
  color: #facc15;
  background: rgba(234, 179, 8, 0.2);
  border: 1px solid rgba(234, 179, 8, 0.4);
  font-weight: 700;
}
</style>
