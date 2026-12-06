<template>
  <div class="scanner-wrapper">
    <!-- Quick Action Bar Above Viewport -->
    <div class="scanner-top-bar">
      <!-- File Upload Scan Option -->
      <button @click="triggerFileInput" class="top-btn" :title="lang === 'el' ? 'Σάρωση από αρχείο εικόνας / συλλογή' : 'Scan Image from Gallery / File'">
        <span class="btn-icon">📁</span>
        <span class="btn-label">{{ lang === 'el' ? 'Εικόνα' : 'File' }}</span>
      </button>
      <input 
        type="file" 
        ref="fileInput" 
        accept="image/*" 
        class="hidden-file-input" 
        @change="handleFileUpload" 
      />

      <!-- Quick Macro Mode Toggle in Top Bar -->
      <button 
        @click="toggleMacroMode" 
        :class="['top-btn', 'macro-top-btn', { active: isMacroMode }]"
        :title="lang === 'el' ? 'Macro Mode για πολύ μικρά QR' : 'Macro Mode for small QR codes'"
      >
        <span class="btn-icon">🌿</span>
        <span class="btn-label">Macro</span>
        <span v-if="isMacroMode" class="macro-badge-mini">ON</span>
      </button>

      <!-- Torch / Flashlight Toggle in Top Bar (Always visible in grid) -->
      <button 
        @click="toggleTorch" 
        :class="['top-btn', 'torch-top-btn', { active: isTorchOn, 'btn-dim': !isScanning }]"
        :title="lang === 'el' ? 'Άναμμα / Σβήσιμο Φακού Κινητού' : 'Toggle Camera Flashlight'"
      >
        <span class="btn-icon">{{ isTorchOn ? '🔦' : '💡' }}</span>
        <span class="btn-label">{{ isTorchOn ? (lang === 'el' ? 'Φακός ON' : 'Flash ON') : (lang === 'el' ? 'Φακός' : 'Flash') }}</span>
      </button>

      <!-- Scanner Tuning Toggle -->
      <button @click="showSettings = !showSettings" class="top-btn" :class="{ active: showSettings }">
        <span class="btn-icon">⚙️</span>
        <span class="btn-label">{{ lang === 'el' ? 'Ρυθμίσεις' : 'Tuning' }}</span>
      </button>
    </div>

    <!-- Tuning & Settings Accordion Panel -->
    <div v-if="showSettings" class="settings-panel">
      <div class="panel-header">
        <h4>🔧 {{ lang === 'el' ? 'Ρυθμίσεις Κάμερας & Σάρωσης' : 'Camera & Scanner Settings' }}</h4>
        <button @click="showSettings = false" class="btn-close">✕</button>
      </div>

      <!-- Engine Status Box -->
      <div class="setting-group engine-info-group">
        <label>{{ lang === 'el' ? 'Μηχανή Σάρωσης:' : 'Scanning Engine:' }}</label>
        <div class="engine-status-row">
          <span class="engine-pill" :class="{ 'hw-active': isNativeDetectorAvailable }">
            {{ isNativeDetectorAvailable ? '⚡ Android Native ML Kit (BarcodeDetector)' : '⚙️ Software ZXing WASM' }}
          </span>
        </div>
        <small v-if="isNativeDetectorAvailable">
          {{ lang === 'el' ? 'Ενεργή η native μηχανή του Android (ML Kit) σε πλήρες κάδρο για ακαριαία ανάγνωση QR & Barcode!' : 'Native Android Google ML Kit active on full GPU stream for instant QR & Barcode reading!' }}
        </small>
        <small v-else>
          {{ lang === 'el' ? 'Χρήση μηχανής ZXing WebAssembly σε πλήρες κάδρο.' : 'Using ZXing WebAssembly engine on full frame.' }}
        </small>
      </div>

      <!-- Format Filter Mode -->
      <div v-if="!formats || formats.length === 0" class="setting-group">
        <label>{{ lang === 'el' ? 'Τύποι Κωδικών:' : 'Code Formats:' }}</label>
        <div class="pill-group">
          <button 
            :class="['pill-btn', { selected: localQrOnly }]" 
            @click="setQrOnly(true)"
          >
            🎯 {{ lang === 'el' ? 'Μόνο QR (Προτεινόμενο για ΑΑΔΕ)' : 'QR Only' }}
          </button>
          <button 
            :class="['pill-btn', { selected: !localQrOnly }]" 
            @click="setQrOnly(false)"
          >
            🏷️ {{ lang === 'el' ? 'QR + Barcodes' : 'QR + Barcodes' }}
          </button>
        </div>
      </div>

      <!-- Camera Selection & Hardware Capabilities Group -->
      <div v-if="cameras.length > 0" class="setting-group camera-selection-group">
        <label>📷 {{ lang === 'el' ? 'Πίσω Κάμερα (Αυτόματη επιλογή):' : 'Rear Camera (Auto-Selected):' }}</label>
        <select 
          v-model="selectedCameraId" 
          @change="onCameraSelectChange" 
          class="camera-select-dropdown"
        >
          <option v-for="(cam, idx) in cameras" :key="cam.id" :value="cam.id">
            {{ isCameraZero(cam) ? '⭐ ' + (cam.label || 'Camera 0') + ' (' + (lang === 'el' ? 'Κύρια - Φακός & AF' : 'Main - Flash & AF') + ')' : (cam.label || `Camera ${idx + 1}`) }}
          </option>
        </select>
        <div class="camera-caps-summary">
          <span class="cap-tag" :class="{ 'cap-ok': hasTorch, 'cap-no': !hasTorch }">
            {{ hasTorch ? '🔦 Φακός LED: ΝΑΙ' : '💡 Φακός LED: ΟΧΙ' }}
          </span>
          <span class="cap-tag cap-ok">
            🎯 Autofocus: ΝΑΙ
          </span>
          <span class="cap-tag" v-if="videoResolution">
            📐 {{ videoResolution }}
          </span>
          <span class="cap-tag" v-if="maxZoom > 1">
            🔍 Zoom: {{ maxZoom.toFixed(1) }}x
          </span>
        </div>
      </div>

      <!-- Macro Mode Switch & Zoom setting -->
      <div class="setting-group macro-setting-box">
        <div class="setting-row">
          <label>🌿 {{ lang === 'el' ? 'Λειτουργία Macro (Πολύ μικρά QR)' : 'Macro Mode (Small QR Codes)' }}</label>
          <button 
            :class="['pill-btn', { selected: isMacroMode }]" 
            @click="toggleMacroMode"
          >
            {{ isMacroMode ? '✔ ' + (lang === 'el' ? 'ΕΝΕΡΓΟ' : 'ACTIVE') : (lang === 'el' ? 'ΑΝΕΝΕΡΓΟ' : 'OFF') }}
          </button>
        </div>
        <small>{{ lang === 'el' ? 'Εφαρμόζει zoom εστίασης για πολύ μικρά QR codes από απόσταση 12-18cm.' : 'Applies zoom and close-range focus for small QR codes at 12-18cm.' }}</small>
        
        <div v-if="isMacroMode" class="macro-sub-settings">
          <label>{{ lang === 'el' ? 'Επίπεδο Macro Zoom:' : 'Macro Zoom Level:' }} {{ macroZoomLevel }}x</label>
          <input 
            type="range" 
            min="1.5" 
            :max="maxZoom > 1 ? maxZoom : 4.0" 
            step="0.5" 
            v-model.number="macroZoomLevel" 
            @input="onMacroZoomChanged"
          >
        </div>
      </div>

      <!-- Video Orientation & Contrast Quick Toggles -->
      <div class="setting-group filter-setting-box">
        <label>{{ lang === 'el' ? 'Εικόνα & Φίλτρα:' : 'Image & Filters:' }}</label>
        <div class="pill-group">
          <button 
            :class="['pill-btn', { selected: isFlipped }]" 
            @click="toggleFlip"
            :title="lang === 'el' ? 'Χρήσιμο αν η κάμερα δείχνει τα γράμματα ανάποδα' : 'Useful if camera mirrors text'"
          >
            🪞 {{ lang === 'el' ? 'Αντιστροφή Καθρέφτη (Flip)' : 'Mirror Flip' }}
          </button>
          <button 
            :class="['pill-btn', { selected: isHighContrast }]" 
            @click="isHighContrast = !isHighContrast"
            :title="lang === 'el' ? 'Αυξάνει την αντίθεση σε γυαλιστερές επιφάνειες' : 'Boosts contrast on glossy packaging'"
          >
            🌓 {{ lang === 'el' ? 'Ενίσχυση Αντίθεσης' : 'High Contrast' }}
          </button>
        </div>
      </div>

      <!-- Scan Area Mode -->
      <div class="setting-group">
        <label>{{ lang === 'el' ? 'Περιοχή Σάρωσης:' : 'Scan Area Mode:' }}</label>
        <div class="pill-group">
          <button 
            :class="['pill-btn', { selected: scanAreaMode === 'full' }]" 
            @click="setScanAreaMode('full')"
          >
            🌐 {{ lang === 'el' ? 'Πλήρης Οθόνη (Όλα τα μεγέθη)' : 'Full Viewport' }}
          </button>
          <button 
            :class="['pill-btn', { selected: scanAreaMode === 'box' }]" 
            @click="setScanAreaMode('box')"
          >
            🎯 {{ lang === 'el' ? 'Στοχευμένο Πλαίσιο' : 'Target Box' }}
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
        <label>Manual Zoom: {{ currentZoom.toFixed(1) }}x</label>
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
          <span>🔔 {{ lang === 'el' ? 'Ήχος Σάρωσης' : 'Beep Sound' }}</span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" v-model="localVibrate"> 
          <span>📳 {{ lang === 'el' ? 'Δόνηση' : 'Vibration' }}</span>
        </label>
      </div>

      <div class="setting-group" style="margin-top: 12px; margin-bottom: 0;">
        <label class="checkbox-label">
          <input type="checkbox" v-model="localPreventConsecutive">
          <span>🛡️ {{ lang === 'el' ? 'Αποφυγή διπλής σάρωσης στη σειρά' : 'Block consecutive duplicate scans' }}</span>
        </label>
        <small>{{ lang === 'el' ? 'Δεν ξανασαρώνει τον ίδιο κωδικό αν βγει και ξαναμπεί στο κάδρο, μέχρι να σαρωθεί άλλος.' : 'Ignores the same code re-entering frame until a different code is scanned.' }}</small>
      </div>
    </div>

    <!-- Primary Control Action Bar - Top Placement for Instant Visibility -->
    <div class="action-bar action-bar-top">
      <button 
        v-if="!isScanning" 
        @click="startScanning" 
        class="mobicam-btn mobicam-btn-primary"
        :disabled="isInitializing"
      >
        <span v-if="isInitializing" class="spinner">⏳ {{ lang === 'el' ? 'Εκκίνηση Κάμερας...' : 'Starting Camera...' }}</span>
        <span v-else>▶ {{ lang === 'el' ? 'Έναρξη Σάρωσης (Live)' : 'Start Scanner (Live)' }}</span>
      </button>

      <div v-else class="action-bar-split">
        <button 
          v-if="isScanPaused"
          @click="resumeScanning" 
          class="mobicam-btn mobicam-btn-primary"
        >
          ▶ {{ lang === 'el' ? 'Επόμενη Σάρωση' : 'Scan Next' }}
        </button>
        <button 
          @click="stopScanning" 
          class="mobicam-btn mobicam-btn-danger"
        >
          ⏹ {{ lang === 'el' ? 'Διακοπή Σάρωσης' : 'Stop Scanner' }}
        </button>
      </div>
    </div>

    <!-- Viewport Container -->
    <div 
      class="viewport-box" 
      :class="{ 'macro-active-viewport': isMacroMode, 'is-idle': !isScanning }" ref="viewportBox"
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

      <!-- Detected Code Real-time Bounding Box -->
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
        <p class="idle-text">{{ lang === 'el' ? 'Η κάμερα είναι σε αναμονή' : 'Camera is in standby' }}</p>
        <span class="idle-sub">{{ lang === 'el' ? 'Πατήστε εδώ για έναρξη ή ανεβάστε αρχείο εικόνας' : 'Tap here to start or upload an image file' }}</span>
      </div>

      <!-- Paused Overlay (When pauseOnScan is enabled) -->
      <div v-if="isScanning && isScanPaused" class="paused-overlay" @click.stop="resumeScanning">
        <div class="paused-pill">
          <span>✔ {{ lang === 'el' ? 'Σαρώθηκε! Πατήστε για επόμενο' : 'Scanned! Tap to scan next' }}</span>
        </div>
      </div>

      <!-- Active Scanning Overlay (Laser & Reticle) -->
      <div v-if="isScanning && !isScanPaused" class="viewfinder-overlay" :class="{ 'box-mode': scanAreaMode === 'box', 'macro-overlay': isMacroMode }">
        <!-- Reticle Corners -->
        <div class="reticle-box" :style="reticleBoxStyle" :class="{ 'macro-reticle': isMacroMode }">
          <!-- Laser Scanning Line -->
          <div v-if="showLaser" class="laser-beam" :class="{ 'laser-macro': isMacroMode }"></div>
          <div class="corner top-left"></div>
          <div class="corner top-right"></div>
          <div class="corner bottom-left"></div>
          <div class="corner bottom-right"></div>

          <!-- Macro Mode Center Target Crosshair -->
          <div v-if="isMacroMode" class="macro-crosshair">
            <div class="crosshair-h"></div>
            <div class="crosshair-v"></div>
            <div class="crosshair-box"></div>
          </div>
        </div>

        <!-- Success Flash Effect -->
        <div v-if="scanFlashActive" class="scan-flash-overlay"></div>
      </div>

      <!-- Macro Mode Floating HUD Badge -->
      <div v-if="isScanning && isMacroMode" class="macro-hud-badge">
        <span class="macro-glow-dot"></span>
        <span>🌿 MACRO {{ currentZoom > 1 ? currentZoom.toFixed(1) + 'x' : 'ACTIVE' }}</span>
      </div>

      <!-- Floating Over-Video Controls -->
      <div v-if="isScanning" class="floating-overlay-controls">
        <!-- Dedicated Macro Mode Toggle Button -->
        <button 
          @click.stop="toggleMacroMode" 
          :class="['icon-btn', 'macro-btn', { active: isMacroMode }]" 
          :title="lang === 'el' ? 'Macro Mode (για ένσημα & μικρά QR)' : 'Macro Mode (for tiny QR & stamps)'"
        >
          🌿
        </button>

        <!-- Mirror Flip Toggle -->
        <button 
          @click.stop="toggleFlip" 
          :class="['icon-btn', 'flip-btn', { active: isFlipped }]" 
          :title="lang === 'el' ? 'Αντιστροφή Καθρέφτη (Flip)' : 'Mirror Flip'"
        >
          🪞
        </button>

        <!-- Contrast Boost Toggle -->
        <button 
          @click.stop="isHighContrast = !isHighContrast" 
          :class="['icon-btn', 'contrast-btn', { active: isHighContrast }]" 
          :title="lang === 'el' ? 'Ενίσχυση Αντίθεσης' : 'Contrast Boost'"
        >
          🌓
        </button>

        <!-- Torch Toggle (Always visible during scan) -->
        <button 
          @click.stop="toggleTorch" 
          :class="['icon-btn', 'torch-btn', { active: isTorchOn }]" 
          :title="lang === 'el' ? 'Άναμμα / Σβήσιμο Φακού' : 'Flashlight'"
        >
          {{ isTorchOn ? '🔦' : '💡' }}
        </button>

        <!-- Switch Camera Toggle -->
        <button 
          v-if="cameras.length > 1" 
          @click.stop="cycleCamera" 
          class="icon-btn" 
          :title="lang === 'el' ? 'Εναλλαγή Κάμερας' : 'Switch Camera'"
        >
          🔄
        </button>
      </div>

      <!-- Quick Zoom Pill Bar (Bottom Overlay on Camera) - Always Available like Google Lens -->
      <div v-if="isScanning" class="floating-zoom-bar">
        <button 
          v-for="zoomLevel in availableZoomPresets" 
          :key="zoomLevel.val"
          @click.stop="applySpecificZoom(zoomLevel.val)"
          :class="['zoom-pill', { active: Math.abs(currentZoom - zoomLevel.val) < 0.2, 'macro-pill': zoomLevel.isMacro }]"
        >
          {{ zoomLevel.label }}
        </button>
      </div>
    </div>

    <!-- Guidance Chips -->
    <div v-if="isScanning && isMacroMode && macroGuidanceVisible" class="macro-guidance-chip">
      <span class="chip-text">
        🌿 <strong>{{ lang === 'el' ? 'Συμβουλή Macro:' : 'Macro Tip:' }}</strong>
        {{ lang === 'el' ? 'Κρατήστε το κινητό στα 12-18cm και αγγίξτε την οθόνη (Tap) πάνω στο QR για να κλειδώσει η εστίαση!' : 'Hold phone at 12-18cm and tap the screen on the QR to lock focus!' }}
      </span>
      <button @click="macroGuidanceVisible = false" class="chip-dismiss">✕</button>
    </div>

    <!-- Torch Anti-Glare & Focus Guidance Chip -->
    <div v-if="isScanning && isTorchOn && torchGuidanceVisible" class="torch-guidance-chip">
      <span class="chip-text">
        🔦 <strong>{{ lang === 'el' ? 'Συμβουλή Φακού:' : 'Torch Tip:' }}</strong>
        {{ lang === 'el' ? 'Κρατήστε απόσταση 15-20 εκ. για αποφυγή αντανάκλασης. Αγγίξτε την οθόνη (Tap) για άμεση εστίαση!' : 'Hold 15-20cm away to avoid glare. Tap screen to refocus!' }}
      </span>
      <button @click="torchGuidanceVisible = false" class="chip-dismiss">✕</button>
    </div>

    <!-- Camera & Engine Metadata Badges -->
    <div v-if="isScanning" class="status-badges-container">
      <div class="badge-row">
        <span class="info-badge engine-badge">
          {{ isNativeDetectorAvailable ? '⚡ Google Lens ML Kit' : '⚙️ SW ZXing' }}
        </span>
        <span v-if="videoResolution" class="info-badge camera-badge">
          📐 {{ videoResolution }}
        </span>
        <span class="info-badge" :class="isMacroMode ? 'macro-status-badge' : 'mode-badge'">
          {{ isMacroMode ? '🌿 Macro Mode' : (localQrOnly ? '🎯 QR Only' : '⚡ QR + Barcodes') }}
        </span>
        <span v-if="isHighContrast" class="info-badge contrast-badge">
          🌓 High Contrast
        </span>
        <span v-if="currentZoom > 1" class="info-badge zoom-badge">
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
      <button @click="errorMessage = ''" class="btn-dismiss-err">✕</button>
    </div>
  </div>
</template>

<script>
import { readBarcodesFromImageData, setZXingModuleOverrides } from "zxing-wasm/reader";

const FORMAT_MAP = {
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
};

const DEFAULT_SCAN_FORMATS = [
  "qr_code",
  "code_128",
  "code_39",
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e"
];

const TWO_D_FORMATS = new Set([
  "QR_CODE",
  "QRCODE",
  "DATA_MATRIX",
  "DATAMATRIX",
  "AZTEC",
  "PDF417",
  "PDF_417"
]);

export default {
  name: "BarcodeScanner",
  props: {
    elementId: {
      type: String,
      default: "barcode-reader-view"
    },
    autoStart: {
      type: Boolean,
      default: false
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
    qrOnly: {
      type: Boolean,
      default: false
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
      default: true
    },
    showLaser: {
      type: Boolean,
      default: true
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
      isTorchOn: false,
      hasTorch: false,
      toastMessage: "",
      toastType: "info",
      toastTimer: null,
      hardwareCapabilities: {},
      isAutoSwitching: false,
      audioCtx: null,
      isNativeDetectorAvailable: false,
      supportedNativeFormats: [],
      nativeBarcodeDetector: null,
      nativeScanTimer: null,
      scanFlashActive: false,
      videoResolution: "",
      cropCanvas: null,
      cropCtx: null,
      isDetecting: false,
      wasmTick: 0,

      // Target Tracking Overlay
      detectedBox: {
        show: false,
        x: 0,
        y: 0,
        w: 0,
        h: 0
      },

      // Macro Mode & Image Features
      isMacroMode: false,
      macroZoomLevel: 2.5,
      normalSavedZoom: 1,
      hasMacroCamera: false,
      macroCameraId: null,
      normalCameraId: null,
      macroGuidanceVisible: true,
      torchGuidanceVisible: true,
      digitalZoomFallback: 1,
      isFlipped: false,
      isHighContrast: false,

      // Settings & Scan Tuning
      showSettings: false,
      localQrOnly: this.qrOnly,
      scanAreaMode: "full", // 'full' (omni-scan) | 'box'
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
        show: false,
        x: 0,
        y: 0,
        timer: null
      }
    };
  },
  computed: {
    engineName() {
      const hw = this.isNativeDetectorAvailable ? "HW BarcodeDetector (ML Kit)" : "SW ZXing";
      return hw;
    },
    activeCameraLabel() {
      if (!this.selectedCameraId || this.cameras.length === 0) return "";
      const cam = this.cameras.find(c => c.id === this.selectedCameraId);
      let label = cam ? cam.label : "Camera";
      if (label.length > 32) {
        label = label.split(',').pop().trim();
      }
      return label;
    },
    cssZoomTransform() {
      const transforms = [];
      if (this.isFlipped) {
        transforms.push('scaleX(-1)');
      }
      if (this.digitalZoomFallback > 1) {
        transforms.push(`scale(${this.digitalZoomFallback})`);
      }
      const styles = {};
      if (transforms.length > 0) {
        styles.transform = transforms.join(' ');
        styles.transformOrigin = 'center center';
        styles.transition = 'transform 0.2s ease';
      }
      if (this.isHighContrast) {
        styles.filter = 'contrast(1.65) brightness(1.08) grayscale(0.85)';
      }
      return styles;
    },
    availableZoomPresets() {
      const presets = [
        { label: "1x", val: 1.0, isMacro: false },
        { label: "1.5x", val: 1.5, isMacro: false },
        { label: "2x", val: 2.0, isMacro: false },
        { label: "🌿 Macro", val: 2.5, isMacro: true },
        { label: "3x", val: 3.0, isMacro: false }
      ];
      if (this.maxZoom > 3.0 && !presets.some(p => Math.abs(p.val - this.maxZoom) < 0.1)) {
        presets.push({ label: `${this.maxZoom.toFixed(1)}x`, val: this.maxZoom, isMacro: false });
      }
      return presets;
    },
    activeFormatKeys() {
      if (this.formats && this.formats.length > 0) {
        return this.formats.map(f => String(f).trim().toLowerCase()).filter(Boolean);
      }
      return this.localQrOnly ? ["qr_code"] : DEFAULT_SCAN_FORMATS;
    },
    zxingFormats() {
      const mapped = this.activeFormatKeys
        .map(k => (FORMAT_MAP[k] ? FORMAT_MAP[k].zxing : null))
        .filter(Boolean);
      return [...new Set(mapped.length > 0 ? mapped : ["QRCode"])];
    },
    reticleBoxStyle() {
      if (this.scanAreaMode === 'full') {
        return {
          width: '88%',
          height: '88%',
          top: '6%',
          left: '6%'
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
    soundOnScan(val) { this.localSound = val; },
    vibrateOnScan(val) { this.localVibrate = val; },
    preventConsecutive(val) { this.localPreventConsecutive = val; },
    wasmPath(val) { this.configureZXingWasmPath(val); },
    qrOnly(val) {
      this.localQrOnly = val;
      this.rebuildNativeDetector();
    },
    formats() {
      this.rebuildNativeDetector();
    }
  },
  mounted() {
    try {
      localStorage.removeItem("mobicam_torch_camera_id");
    } catch (_) {}
    this.configureZXingWasmPath(this.wasmPath);
    this.checkNativeBarcodeDetector();
    if (this.autoStart) {
      this.startScanning();
    }
  },
  beforeDestroy() {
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

    resumeScanning() {
      if (!this.isScanning) return;
      this.isScanPaused = false;
      this.resetDedupe();
      this.$emit("paused", false);
    },

    resetDedupe() {
      this.lastConfirmedText = "";
      this.lastDuplicateToastAt = 0;
      this.recentScans = {};
      this.pending1d = { text: "", format: "", count: 0, lastAt: 0 };
    },

    setQrOnly(enabled) {
      if (this.localQrOnly === enabled) return;
      this.localQrOnly = enabled;
      this.pending1d = { text: "", format: "", count: 0, lastAt: 0 };
      this.rebuildNativeDetector();
    },

    rebuildNativeDetector() {
      if (!this.isNativeDetectorAvailable || typeof window === "undefined" || !("BarcodeDetector" in window)) {
        return;
      }
      const desiredNative = [...new Set(
        this.activeFormatKeys
          .map(k => (FORMAT_MAP[k] ? FORMAT_MAP[k].native : k))
          .filter(Boolean)
      )];
      const filtered = this.supportedNativeFormats.length > 0
        ? desiredNative.filter(f => this.supportedNativeFormats.includes(f))
        : desiredNative;
      try {
        this.nativeBarcodeDetector = filtered.length > 0
          ? new window.BarcodeDetector({ formats: filtered })
          : new window.BarcodeDetector();
      } catch (ctorErr) {
        console.warn("[Google ML Kit] Error rebuilding BarcodeDetector with formats:", ctorErr);
        this.nativeBarcodeDetector = new window.BarcodeDetector();
      }
    },

    async checkNativeBarcodeDetector() {
      if (typeof window !== "undefined" && "BarcodeDetector" in window) {
        try {
          const supported = await window.BarcodeDetector.getSupportedFormats();
          console.log("[Google ML Kit] Supported formats on this device:", supported);
          if (supported && supported.length > 0) {
            this.supportedNativeFormats = supported;
            this.isNativeDetectorAvailable = true;
            this.rebuildNativeDetector();
            console.log("[Google ML Kit] Successfully initialized Android BarcodeDetector!");
          }
        } catch (e) {
          console.warn("[Google ML Kit] BarcodeDetector init error:", e);
          try {
            this.nativeBarcodeDetector = new window.BarcodeDetector();
            this.isNativeDetectorAvailable = true;
          } catch (e2) {
            this.isNativeDetectorAvailable = false;
            this.nativeBarcodeDetector = null;
          }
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

    // Macro Mode Master Toggle
    async toggleMacroMode() {
      this.isMacroMode = !this.isMacroMode;
      this.macroGuidanceVisible = true;

      if (this.isMacroMode) {
        this.normalSavedZoom = this.currentZoom;
        const targetMacroZoom = this.maxZoom > 1 
          ? Math.min(this.maxZoom, Math.max(this.minZoom, this.macroZoomLevel))
          : this.macroZoomLevel;
        
        await this.applySpecificZoom(targetMacroZoom);
        this.applyCloseFocusOptimization();
      } else {
        await this.applySpecificZoom(this.normalSavedZoom || 1);
        this.digitalZoomFallback = 1;
        this.applyContinuousFocus();
      }
    },

    onMacroZoomChanged() {
      if (this.isMacroMode && this.isScanning) {
        this.applySpecificZoom(this.macroZoomLevel);
      }
    },

    async applyCloseFocusOptimization() {
      await this.triggerActiveRefocus();
    },

    async applyContinuousFocus() {
      await this.syncTrackConstraints();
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

    showToast(msg, type = "info", duration = 3500) {
      this.toastMessage = msg;
      this.toastType = type;
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastMessage = "";
      }, duration);
    },

    async onCameraSelectChange() {
      await this.restartScanner();
    },

    findCameraZero(cameras) {
      if (!cameras || cameras.length === 0) return null;

      // 1. Explicitly search for Camera 0 (Android Camera2 Main Sensor with Flash & AF)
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

      // 2. Search for main or primary or wide (excluding auxiliary)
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

        // Browsers hide device labels until camera permission has been granted
        if (videoDevices.length === 0 || videoDevices.every(d => !d.label)) {
          return false;
        }

        // 1. Filter out all front / selfie cameras
        const rearCameras = videoDevices.filter(d => {
          const label = d.label.toLowerCase();
          const isFront = label.includes("front") || 
                          label.includes("user") || 
                          label.includes("selfie") || 
                          label.includes("μπροστά") || 
                          label.includes("face") || 
                          label.includes("camera2 1") ||
                          label.includes("forward");
          return !isFront;
        });

        this.cameras = rearCameras.length > 0 ? rearCameras : videoDevices;
        console.log("[Available Rear Cameras]:", this.cameras.map(d => `${d.id}: ${d.label}`));

        // 2. ALWAYS identify Camera 0 as the primary camera
        const cam0 = this.findCameraZero(this.cameras);
        this.normalCameraId = cam0 ? cam0.id : this.cameras[0].id;
        if (!this.selectedCameraId || !this.cameras.some(c => c.id === this.selectedCameraId)) {
          this.selectedCameraId = this.normalCameraId;
        }
        return true;
      } catch (err) {
        console.warn("Could not enumerate cameras, falling back to facingMode 'environment'", err);
        return false;
      }
    },

    measureVideoResolution() {
      const video = this.getVideoElement();
      if (video && video.videoWidth && video.videoHeight) {
        this.videoResolution = `${video.videoWidth}x${video.videoHeight}`;
        console.log("[Camera] Active sensor resolution:", this.videoResolution);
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

      // On first-ever permission prompt, labels were hidden before getUserMedia.
      // Now that permission is granted, enumerate cameras and switch to Camera 0 if needed.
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

      this.mediaStream = stream;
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

    async startScanning() {
      if (this.isScanning || this.isInitializing) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.errorMessage = this.lang === "el"
          ? "Η πρόσβαση στην κάμερα απαιτεί HTTPS και υποστηριζόμενο browser."
          : "Camera access requires HTTPS and a supported browser.";
        return;
      }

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
          await this.checkNativeBarcodeDetector();
        }

        await this.openCameraStream(this.selectedCameraId);

        this.isScanning = true;
        this.isScanPaused = false;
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
          
          if (this.isMacroMode) {
            const targetZoom = this.maxZoom > 1 ? Math.min(this.maxZoom, this.macroZoomLevel) : this.macroZoomLevel;
            await this.applySpecificZoom(targetZoom);
            await this.applyCloseFocusOptimization();
          }

          // Start Ultra-Fast Google Lens / ML Kit + ZXing-WASM detector loop
          this.startNativeVideoLoop();
        }, 350);

      } catch (err) {
        console.error("Camera start error:", err);
        this.errorMessage = this.formatErrorMessage(err);
      } finally {
        this.isInitializing = false;
      }
    },

    // Single Unified Turbo Loop: Google ML Kit GPU + WebAssembly ZXing-C++ reader
    startNativeVideoLoop() {
      if (!this.isScanning) return;
      if (this.nativeScanTimer) clearInterval(this.nativeScanTimer);

      this.nativeScanTimer = setInterval(async () => {
        if (!this.isScanning || this.isScanPaused || this.isDetecting) return;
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
          let fromCrop = false;
          let cropX = 0;
          let cropY = 0;
          let frameScale = 1;

          const useTargetedCrop = this.scanAreaMode === "box" || this.isMacroMode;

          // Engine 1: Native Google ML Kit on full unclipped video (when in full viewport mode)
          if (this.nativeBarcodeDetector && !useTargetedCrop) {
            try {
              const fullResults = await this.nativeBarcodeDetector.detect(video);
              if (fullResults && fullResults.length > 0) {
                detectedCode = {
                  text: fullResults[0].rawValue,
                  format: (fullResults[0].format || "QR_CODE").toUpperCase(),
                  box: fullResults[0].boundingBox
                };
              }
            } catch (e) { }
          }

          // Engine 2 / Targeted Crop:
          // - In normal 'full' mode: draw the ENTIRE unclipped frame (scaled to max 960px) so wide/rotated barcodes are never chopped!
          // - In 'box' or 'macro' mode: crop the targeted center region at 1:1 sensor resolution.
          if (!detectedCode && vw >= 100) {
            if (!this.cropCanvas) {
              this.cropCanvas = document.createElement("canvas");
              this.cropCtx = this.cropCanvas.getContext("2d", { willReadFrequently: true });
            }

            let canvasW = vw;
            let canvasH = vh;

            if (useTargetedCrop) {
              const cropRatio = this.scanAreaMode === "box"
                ? Math.max(0.3, Math.min(0.95, this.localCrop / 100))
                : 0.40;
              const cropW = Math.floor(Math.min(vw, vh) * cropRatio);
              cropX = Math.floor((vw - cropW) / 2);
              cropY = Math.floor((vh - cropW) / 2);
              canvasW = cropW;
              canvasH = cropW;
              fromCrop = true;
              this.cropCanvas.width = canvasW;
              this.cropCanvas.height = canvasH;
              this.cropCtx.drawImage(video, cropX, cropY, cropW, cropW, 0, 0, canvasW, canvasH);
            } else {
              frameScale = Math.min(1, 960 / Math.max(vw, vh));
              canvasW = Math.round(vw * frameScale);
              canvasH = Math.round(vh * frameScale);
              this.cropCanvas.width = canvasW;
              this.cropCanvas.height = canvasH;
              this.cropCtx.drawImage(video, 0, 0, vw, vh, 0, 0, canvasW, canvasH);
            }

            // Try ML Kit on targeted crop when in box/macro mode
            if (this.nativeBarcodeDetector && useTargetedCrop) {
              try {
                const cropResults = await this.nativeBarcodeDetector.detect(this.cropCanvas);
                if (cropResults && cropResults.length > 0) {
                  detectedCode = {
                    text: cropResults[0].rawValue,
                    format: (cropResults[0].format || "QR_CODE").toUpperCase(),
                    box: cropResults[0].boundingBox
                  };
                }
              } catch (e) { }
            }

            // WebAssembly ZXing-C++ Reader (primary on iOS/desktop; throttled backup on Android)
            const shouldRunWasm = !this.nativeBarcodeDetector || (this.wasmTick++ % 5 === 0);
            if (!detectedCode && shouldRunWasm) {
              try {
                const imgData = this.cropCtx.getImageData(0, 0, canvasW, canvasH);
                const wasmResults = await readBarcodesFromImageData(imgData, {
                  formats: this.zxingFormats,
                  tryHarder: true,
                  tryRotate: true,
                  tryInvert: this.isMacroMode,
                  tryDownscale: false,
                  minLineCount: 3
                });

                if (wasmResults && wasmResults.length > 0) {
                  const match = wasmResults[0];
                  let box = null;
                  if (match.position) {
                    const minX = Math.min(match.position.topLeft.x, match.position.bottomLeft.x);
                    const maxX = Math.max(match.position.topRight.x, match.position.bottomRight.x);
                    const minY = Math.min(match.position.topLeft.y, match.position.topRight.y);
                    const maxY = Math.max(match.position.bottomLeft.y, match.position.bottomRight.y);
                    box = { x: minX, y: minY, width: Math.max(10, maxX - minX), height: Math.max(10, maxY - minY) };
                  }
                  detectedCode = {
                    text: match.text,
                    format: (match.format || "QR_CODE").toUpperCase(),
                    box: box
                  };
                }
              } catch (wasmErr) { }
            }
          }

          if (detectedCode && detectedCode.text) {
            const accepted = this.handleScanSuccess(detectedCode.text, {
              result: {
                format: { formatName: detectedCode.format },
                raw: detectedCode
              }
            });

            if (accepted && detectedCode.box) {
              const videoRect = video.getBoundingClientRect();
              // Video renders with object-fit: cover inside a 1:1 viewport; compute actual cover scale & crop offset
              const coverScale = Math.max(videoRect.width / vw, videoRect.height / vh);
              const offsetX = (vw * coverScale - videoRect.width) / 2;
              const offsetY = (vh * coverScale - videoRect.height) / 2;

              let bx = detectedCode.box.x / frameScale;
              let by = detectedCode.box.y / frameScale;
              const bw = detectedCode.box.width / frameScale;
              const bh = detectedCode.box.height / frameScale;

              if (fromCrop) {
                bx += cropX;
                by += cropY;
              }

              this.detectedBox = {
                show: true,
                x: bx * coverScale - offsetX,
                y: by * coverScale - offsetY,
                w: bw * coverScale,
                h: bh * coverScale
              };
              if (this.detectedBoxTimer) clearTimeout(this.detectedBoxTimer);
              this.detectedBoxTimer = setTimeout(() => { this.detectedBox.show = false; }, 350);
            }
          }
        } catch (_) { } finally {
          this.isDetecting = false;
        }
      }, 50); // Single unified loop runs every 50ms (20fps)!
    },

    stopNativeVideoLoop() {
      if (this.nativeScanTimer) {
        clearInterval(this.nativeScanTimer);
        this.nativeScanTimer = null;
      }
      this.detectedBox.show = false;
    },

    async stopScanning() {
      this.stopNativeVideoLoop();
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
        } catch (err) {
          console.error("Failed to stop media tracks cleanly:", err);
        }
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

    handleScanSuccess(decodedText, decodedResult, { bypassCooldown = false, bypassConsensus = false } = {}) {
      if (!decodedText) return false;
      if (!bypassCooldown && this.isScanPaused) return false;

      const now = Date.now();
      const formatName = String(
        decodedResult?.result?.format?.formatName || "QR_CODE"
      ).toUpperCase();
      const is2d = TWO_D_FORMATS.has(formatName);

      // 1D linear barcodes can suffer single-frame motion/glare misreads while moving.
      // Require N consistent reads within 600ms before accepting a 1D code.
      if (!bypassConsensus && !is2d && this.confirm1dFrames > 1) {
        if (this.pending1d.text === decodedText && (now - this.pending1d.lastAt) <= 600) {
          this.pending1d.count += 1;
          this.pending1d.lastAt = now;
        } else {
          this.pending1d = { text: decodedText, format: formatName, count: 1, lastAt: now };
        }
        if (this.pending1d.count < this.confirm1dFrames) {
          return false;
        }
      }

      if (!bypassCooldown && this.localPreventConsecutive && this.lastConfirmedText === decodedText) {
        if ((now - this.lastDuplicateToastAt) > 2500) {
          this.lastDuplicateToastAt = now;
          this.showToast(
            this.lang === "el" ? "✓ Ήδη σαρώθηκε (σαρώστε επόμενο κωδικό)" : "✓ Already scanned (scan next code)",
            "info",
            1500
          );
        }
        return false;
      }

      if (!bypassCooldown && this.cooldownMs > 0) {
        // Prune expired cooldown entries
        Object.keys(this.recentScans).forEach(key => {
          if ((now - this.recentScans[key]) >= this.cooldownMs) {
            delete this.recentScans[key];
          }
        });

        // Sliding per-code gate: keeps refreshing while code stays in frame
        // and prevents a stray misread from resetting cooldown for the real code.
        if (this.recentScans[decodedText] && (now - this.recentScans[decodedText]) < this.cooldownMs) {
          this.recentScans[decodedText] = now;
          return false;
        }
        this.recentScans[decodedText] = now;
      }

      this.lastConfirmedText = decodedText;
      this.pending1d = { text: "", format: "", count: 0, lastAt: 0 };

      this.scanFlashActive = true;
      if (this.scanFlashTimer) clearTimeout(this.scanFlashTimer);
      this.scanFlashTimer = setTimeout(() => { this.scanFlashActive = false; }, 250);

      if (this.localSound) {
        try { this.playSuccessBeep(); } catch (e) { }
      }

      if (this.localVibrate && "vibrate" in navigator) {
        try { navigator.vibrate(80); } catch (e) { }
      }

      this.$emit("scan", {
        text: decodedText,
        result: decodedResult,
        timestamp: new Date().toISOString()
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
      this.selectedCameraId = this.cameras[nextIndex].id;
      const camLabel = this.cameras[nextIndex].label || `Camera ${nextIndex + 1}`;
      this.showToast(`📷 ${camLabel}`, "info", 2000);

      await this.restartScanner();
    },

    checkHardwareCapabilities() {
      try {
        const track = this.getActiveVideoTrack();
        const capabilities = (track && track.getCapabilities ? track.getCapabilities() : null) || {};
        this.hardwareCapabilities = capabilities;
        console.log("[Camera Capabilities]", capabilities);

        this.hasTorch = capabilities.torch !== undefined ? Boolean(capabilities.torch) : false;
        if (capabilities.zoom) {
          this.minZoom = capabilities.zoom.min || 1;
          this.maxZoom = Math.min(capabilities.zoom.max || 1, 5);
          this.currentZoom = this.minZoom;
        }
      } catch (e) {
        this.hasTorch = false;
        this.maxZoom = 1;
      }
    },

    async applySpecificZoom(zoomVal) {
      if (this.maxZoom > 1) {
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

      // 1. Build the unified advanced constraint set
      const adv = {};

      // Torch / Flashlight state
      adv.torch = !!this.isTorchOn;

      // Continuous Autofocus (Crucial: Prevents lens freezing or resetting to infinity!)
      adv.focusMode = "continuous";

      // Continuous Auto-Exposure
      adv.exposureMode = "continuous";

      // Continuous White Balance
      adv.whiteBalanceMode = "continuous";

      // Hardware Zoom
      if (caps.zoom && this.currentZoom > 1) {
        const minZ = caps.zoom.min || 1;
        const maxZ = caps.zoom.max || 1;
        adv.zoom = Math.max(minZ, Math.min(this.currentZoom, maxZ));
      }

      // Anti-Glare Exposure Compensation:
      // When torch shines on white receipt paper at close range, reduce exposure by -0.8 to -1.0 EV
      // to eliminate white burnout / glare reflection that blinds the sensor and autofocus.
      if (caps.exposureCompensation) {
        if (this.isTorchOn) {
          const minEV = caps.exposureCompensation.min !== undefined ? caps.exposureCompensation.min : -2;
          adv.exposureCompensation = Math.max(minEV, -1.0);
        } else {
          adv.exposureCompensation = 0;
        }
      }

      // Merge runtime overrides
      Object.assign(adv, options);

      // Attempt 1: Combined full constraint
      try {
        await track.applyConstraints({ advanced: [adv] });
        return true;
      } catch (errCombined) {
        console.warn("[CameraConstraints] Combined applyConstraints failed, trying minimal:", errCombined);
      }

      // Attempt 2: Minimal torch + focusMode continuous
      try {
        const minAdv = { torch: !!this.isTorchOn };
        if (!caps.focusMode || (Array.isArray(caps.focusMode) && caps.focusMode.includes("continuous"))) {
          minAdv.focusMode = "continuous";
        }
        await track.applyConstraints({ advanced: [minAdv] });
        return true;
      } catch (errMin) {
        console.warn("[CameraConstraints] Minimal torch+focus failed:", errMin);
      }

      // Attempt 3: Isolated torch applyConstraints
      try {
        await track.applyConstraints({ advanced: [{ torch: !!this.isTorchOn }] });
        try {
          await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
        } catch (_) {}
        return true;
      } catch (errIsolated) {
        console.warn("[CameraConstraints] Isolated torch failed:", errIsolated);
      }

      return false;
    },

    async triggerActiveRefocus() {
      const track = this.getActiveVideoTrack();
      if (!track) return;

      try {
        // Step 1: Force Android Camera2 to perform an active autofocus sweep
        await track.applyConstraints({
          advanced: [{ focusMode: "single-shot" }]
        });
      } catch (_) {}

      // Step 2: Lock back into continuous autofocus & re-sync all parameters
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
            ? (this.lang === "el" ? "🔦 Φακός: Ενεργός (Anti-Glare & Εστίαση)" : "🔦 Flashlight: ON") 
            : (this.lang === "el" ? "💡 Φακός: Ανενεργός" : "💡 Flashlight: OFF"),
          "info",
          2500
        );

        // When torch turns ON or OFF, immediately trigger autofocus sweeps so the lens never blurs!
        this.refocusTimers.push(
          setTimeout(() => { if (this.isScanning) this.triggerActiveRefocus(); }, 100),
          setTimeout(() => { if (this.isScanning) this.triggerActiveRefocus(); }, 450)
        );

      } else {
        // Fallback: If combined failed, try isolated torch application
        let isolatedSuccess = false;
        try {
          await track.applyConstraints({
            advanced: [{ torch: targetTorch }]
          });
          isolatedSuccess = true;
        } catch (e1) {
          console.warn("[Torch] Isolated track.applyConstraints failed:", e1);
        }

        if (isolatedSuccess) {
          this.isTorchOn = targetTorch;
          this.hasTorch = true;
          this.showToast(
            this.isTorchOn ? "🔦 Φακός: Ενεργός" : "💡 Φακός: Ανενεργός",
            "info",
            2000
          );
          this.refocusTimers.push(
            setTimeout(() => { if (this.isScanning) this.triggerActiveRefocus(); }, 120)
          );
        } else {
          // Revert state
          this.isTorchOn = !targetTorch;
          this.showToast(
            this.lang === "el" 
              ? "⚠️ Ο φακός δεν υποστηρίζεται σε αυτή την κάμερα." 
              : "⚠️ Torch not supported on this camera.",
            "error",
            3000
          );
        }
      }
    },

    // Pinch-to-Zoom Gesture Handlers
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

    // Tap-to-Focus Handler (Locks camera focus on tapped point & triggers AF sweep)
    async handleViewportClick(e) {
      if (!this.isScanning) return;
      const rect = this.$refs.viewportBox.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      this.focusIndicator = { show: true, x, y };
      if (this.focusIndicator.timer) clearTimeout(this.focusIndicator.timer);
      this.focusIndicator.timer = setTimeout(() => {
        this.focusIndicator.show = false;
      }, 1000);

      // Re-trigger hardware AF sweep & continuous focus lock
      await this.triggerActiveRefocus();
    },

    // File / Gallery Upload Scan Handler
    triggerFileInput() {
      if (this.$refs.fileInput) {
        this.$refs.fileInput.click();
      }
    },

    async handleFileUpload(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      this.errorMessage = "";
      try {
        // Step 1: Load image to canvas and decode via modern C++ WebAssembly
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        try {
          img.src = objectUrl;
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
          });

          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(img, 0, 0);

          const imgData = ctx.getImageData(0, 0, img.width, img.height);
          const wasmResults = await readBarcodesFromImageData(imgData, {
            formats: this.zxingFormats,
            tryHarder: true,
            tryRotate: true,
            tryInvert: true,
            tryDownscale: true
          });

          if (wasmResults && wasmResults.length > 0) {
            const match = wasmResults[0];
            this.handleScanSuccess(
              match.text,
              { result: { format: { formatName: (match.format || "QR_CODE").toUpperCase() } } },
              { bypassCooldown: true, bypassConsensus: true }
            );
            return;
          }

          // Step 2: Optional native BarcodeDetector fallback on the uploaded canvas
          if (!this.nativeBarcodeDetector) {
            await this.checkNativeBarcodeDetector();
          }
          if (this.nativeBarcodeDetector) {
            const nativeResults = await this.nativeBarcodeDetector.detect(canvas);
            if (nativeResults && nativeResults.length > 0) {
              this.handleScanSuccess(
                nativeResults[0].rawValue,
                { result: { format: { formatName: (nativeResults[0].format || "QR_CODE").toUpperCase() } } },
                { bypassCooldown: true, bypassConsensus: true }
              );
              return;
            }
          }
        } finally {
          URL.revokeObjectURL(objectUrl);
        }

        throw new Error("No barcode detected");
      } catch (err) {
        this.errorMessage = this.lang === 'el' 
          ? "Δεν βρέθηκε αναγνωρίσιμο QR ή Barcode στην εικόνα." 
          : "Could not detect a valid QR or Barcode in this image.";
      } finally {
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
      } catch (e) { }
    },

    formatErrorMessage(err) {
      if (typeof err === "string") return err;
      if (err.name === "NotAllowedError" || err.message?.includes("Permission")) {
        return this.lang === 'el' 
          ? "Η πρόσβαση στην κάμερα απορρίφθηκε. Παρακαλούμε επιτρέψτε την κάμερα στις ρυθμίσεις του browser."
          : "Camera permission denied. Please allow camera access in browser settings.";
      }
      if (err.name === "NotFoundError") {
        return this.lang === 'el' ? "Δεν βρέθηκε κάμερα στη συσκευή." : "No camera found on this device.";
      }
      if (err.name === "NotReadableError") {
        return this.lang === 'el' ? "Η κάμερα χρησιμοποιείται ήδη από άλλη εφαρμογή." : "Camera is already in use by another app.";
      }
      return err.message || "Failed to start camera.";
    }
  }
};
</script>

<style scoped>
.scanner-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
}

.scanner-top-bar {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  width: 100%;
  margin-bottom: 12px;
  gap: 6px;
  box-sizing: border-box;
}

.hidden-file-input {
  display: none;
}

.top-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #cbd5e1;
  padding: 8px 4px;
  border-radius: 10px;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  transition: all 0.2s;
  box-sizing: border-box;
}

.top-btn .btn-icon {
  font-size: 0.95rem;
  flex-shrink: 0;
}

.top-btn .btn-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.top-btn.btn-dim {
  opacity: 0.7;
}

.top-btn:hover, .top-btn.active {
  background: rgba(59, 130, 246, 0.15);
  border-color: #3b82f6;
  color: #38bdf8;
}

.macro-top-btn.active {
  background: rgba(16, 185, 129, 0.2);
  border-color: #10b981;
  color: #34d399;
  box-shadow: 0 0 12px rgba(16, 185, 129, 0.35);
}

.macro-badge-mini {
  background: #10b981;
  color: #064e3b;
  font-size: 0.6rem;
  font-weight: 800;
  padding: 1px 4px;
  border-radius: 3px;
  margin-left: 2px;
}

.torch-top-btn.active {
  background: rgba(245, 158, 11, 0.25);
  border-color: #f59e0b;
  color: #fbbf24;
  box-shadow: 0 0 14px rgba(245, 158, 11, 0.5);
}

@media (max-width: 380px) {
  .scanner-top-bar {
    gap: 4px;
  }
  .top-btn {
    padding: 7px 2px;
    font-size: 0.7rem;
    gap: 2px;
  }
  .top-btn .btn-icon {
    font-size: 0.85rem;
  }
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

.macro-sub-settings {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed rgba(16, 185, 129, 0.2);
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
  line-height: 1.3;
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
  touch-action: pan-y; /* Allows vertical touch scroll on mobile */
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

/* Macro Mode Center Target Crosshair */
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

/* Animated Laser Beam (fast sweep across center, smooth deceleration at ends) */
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

/* Flash on Scan */
.scan-flash-overlay {
  position: absolute;
  top: 0; left: 0; width: 100%; height: 100%;
  background: rgba(34, 197, 94, 0.35);
  z-index: 25;
  animation: flashFade 0.25s ease-out forwards;
}

@keyframes flashFade {
  from { opacity: 1; }
  to { opacity: 0; }
}

/* Floating Overlays */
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

.flip-btn.active {
  background: #6366f1;
  border-color: #818cf8;
  box-shadow: 0 0 16px rgba(99, 102, 241, 0.7);
}

.contrast-btn.active {
  background: #d97706;
  border-color: #f59e0b;
  box-shadow: 0 0 16px rgba(245, 158, 11, 0.7);
}

.torch-btn.active {
  background: #f59e0b;
  border-color: #fbbf24;
  box-shadow: 0 0 16px rgba(245, 158, 11, 0.7);
}

/* Floating Zoom Bar */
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

.zoom-pill.macro-pill.active {
  background: #10b981 !important;
  color: white !important;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.7) !important;
}

/* Macro Guidance Chip */
.macro-guidance-chip {
  width: 100%;
  margin-top: 10px;
  background: rgba(6, 78, 59, 0.7);
  border: 1px solid rgba(52, 211, 153, 0.4);
  color: #d1fae5;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 0.78rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  line-height: 1.35;
}

/* Torch Guidance Chip */
.torch-guidance-chip {
  width: 100%;
  margin-top: 10px;
  background: rgba(120, 53, 15, 0.75);
  border: 1px solid rgba(245, 158, 11, 0.45);
  color: #fef3c7;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 0.78rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  line-height: 1.35;
}

.chip-dismiss {
  background: none;
  border: none;
  color: #6ee7b7;
  cursor: pointer;
  font-size: 0.85rem;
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
  top: 0; left: 0; width: 100%; height: 100%;
  z-index: 5;
}

.idle-icon-wrapper {
  position: relative;
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
}

.idle-icon {
  font-size: 2.8rem;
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
  font-size: 1.05rem;
  font-weight: 600;
  color: #cbd5e1;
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

.flipped-badge {
  color: #818cf8;
  background: rgba(99, 102, 241, 0.15);
  border: 1px solid rgba(99, 102, 241, 0.35);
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

/* Action Button & Paused Overlay */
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
  padding: 14px;
  font-size: 1rem;
  font-weight: 700;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s ease;
  box-sizing: border-box;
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

/* Camera Selector Dropdown & Capabilities */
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
  border-color: rgba(239, 68, 68, 0.25);
}

/* Scanner On-Screen Toast Messages */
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
