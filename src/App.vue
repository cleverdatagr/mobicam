<template>
  <div class="app-container">
    <header class="app-header">
      <div class="brand">
        <span class="logo-icon">📷</span>
        <div>
          <h1>MobiCam <span class="version-tag">v4.0 QR</span></h1>
          <span class="subtitle">{{ t('appSubtitle') }}</span>
        </div>
      </div>
      <div class="header-actions">
        <button type="button" @click="toggleLanguage" class="btn-lang" :title="t('switchLang')">
          {{ currentLang === 'el' ? '🇬🇷 EL' : '🇬🇧 EN' }}
        </button>

        <div class="header-badges">
          <div class="unique-badge" v-if="uniqueCount > 0">
            🔗 {{ uniqueCount }} {{ t('unique') }}
          </div>
          <div class="status-badge" :class="{ live: isScannerActive }">
            <span class="dot"></span>
            {{ isScannerActive ? 'LIVE' : 'STANDBY' }}
          </div>
        </div>
      </div>
    </header>

    <main class="main-content">
      <section class="card scanner-card">
        <QrScanner
          ref="scanner"
          :autoStart="false"
          :urlOnly="true"
          :soundOnScan="true"
          :vibrateOnScan="true"
          :showAdvanced="true"
          :lang="currentLang"
          @scan="onQrDetected"
          @status-change="isScannerActive = $event"
        />
      </section>

      <section v-if="latestScan" class="card result-card">
        <div class="card-header">
          <div class="result-type-badge">
            <span>{{ latestScan.isUrl ? '🔗' : '📄' }}</span>
            <span class="card-title">{{ latestScan.isUrl ? t('scannedUrl') : t('scannedQr') }}</span>
          </div>
          <span class="format-tag">QR</span>
        </div>

        <div class="parsed-content-area">
          <div v-if="latestScan.parsedUrl" class="url-meta-box">
            <div class="url-field">
              <span class="label">Host:</span>
              <strong class="value">{{ latestScan.parsedUrl.hostname }}</strong>
            </div>
            <div v-if="latestScan.parsedUrl.pathname && latestScan.parsedUrl.pathname !== '/'" class="url-field">
              <span class="label">Path:</span>
              <code class="value-code">{{ latestScan.parsedUrl.pathname }}</code>
            </div>
            <div
              v-for="(val, key) in latestScan.parsedUrl.query"
              :key="key"
              class="url-field"
            >
              <span class="label">?{{ key }}:</span>
              <code class="value-code">{{ val }}</code>
            </div>
          </div>

          <div class="payload-box">
            <code>{{ latestScan.url || latestScan.text }}</code>
          </div>
        </div>

        <div class="result-actions">
          <button type="button" @click="copyToClipboard(latestScan.url || latestScan.text)" class="btn-sm btn-outline">
            📋 {{ copied ? t('copied') : t('copyUrl') }}
          </button>

          <a
            v-if="latestScan.isUrl"
            :href="latestScan.url"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-sm btn-action"
          >
            🔗 {{ t('openLink') }}
          </a>
        </div>
      </section>

      <section v-if="scans.length > 0" class="card history-card">
        <div class="card-header">
          <span class="card-title">📜 {{ t('history') }} ({{ filteredScans.length }})</span>
          <div class="history-controls">
            <button type="button" @click="exportCSV" class="btn-xs btn-outline">📊 CSV</button>
            <button type="button" @click="exportJSON" class="btn-xs btn-outline">🗄️ JSON</button>
            <button type="button" @click="clearHistory" class="btn-xs btn-danger-link">🗑️ {{ t('clear') }}</button>
          </div>
        </div>

        <div class="history-search-bar">
          <span class="search-icon">🔎</span>
          <input
            type="text"
            v-model="searchQuery"
            :placeholder="t('searchPlaceholder')"
            class="search-input"
          />
          <button v-if="searchQuery" type="button" @click="searchQuery = ''" class="btn-clear-search">✕</button>
        </div>

        <ul class="history-list">
          <li v-for="(item, index) in filteredScans" :key="item.time + '-' + index" class="history-item">
            <div class="history-meta">
              <div class="meta-left">
                <span class="type-pill">{{ item.parsedUrl ? item.parsedUrl.hostname : 'QR' }}</span>
                <span class="source-badge">{{ item.source }}</span>
              </div>
              <div class="meta-right">
                <span class="time">{{ item.timeFormatted }}</span>
                <button type="button" @click="copyToClipboard(item.url || item.text)" class="btn-icon" :title="t('copyUrl')">📋</button>
                <button type="button" @click="removeScan(item)" class="btn-icon delete-icon" :title="t('delete')">✕</button>
              </div>
            </div>
            <div class="history-text" @click="copyToClipboard(item.url || item.text)">{{ item.url || item.text }}</div>
          </li>
        </ul>
      </section>
    </main>

    <transition name="toast">
      <div v-if="toastMessage" class="app-toast">
        {{ toastMessage }}
      </div>
    </transition>
  </div>
</template>

<script>
import { QrScanner } from "./index.js";
import { exportToCSV, exportToJSON } from "./utils/export.js";

const STORAGE_KEY = "mobicam_qr_history_v4";
const LANG_KEY = "mobicam_lang_pref";

const translations = {
  el: {
    appSubtitle: "Αναγνώστης QR Συνδέσμων Εγγράφων",
    switchLang: "Switch to English",
    unique: "Μοναδικά",
    scannedUrl: "Σαρωμένος Σύνδεσμος QR",
    scannedQr: "Σαρωμένο QR",
    copyUrl: "Αντιγραφή",
    copied: "Αντιγράφηκε!",
    openLink: "Άνοιγμα URL",
    history: "Ιστορικό QR",
    clear: "Καθαρισμός",
    searchPlaceholder: "Φιλτράρισμα ιστορικού...",
    delete: "Διαγραφή",
    csvExportSuccess: "Το αρχείο CSV δημιουργήθηκε!",
    jsonExportSuccess: "Το αρχείο JSON δημιουργήθηκε!"
  },
  en: {
    appSubtitle: "Document QR URL Camera Scanner",
    switchLang: "Αλλαγή σε Ελληνικά",
    unique: "Unique",
    scannedUrl: "Scanned QR URL",
    scannedQr: "Scanned QR",
    copyUrl: "Copy",
    copied: "Copied!",
    openLink: "Open URL",
    history: "QR History",
    clear: "Clear",
    searchPlaceholder: "Filter history...",
    delete: "Delete",
    csvExportSuccess: "CSV file generated!",
    jsonExportSuccess: "JSON file generated!"
  }
};

export default {
  name: "App",
  components: {
    QrScanner
  },
  data() {
    return {
      currentLang: localStorage.getItem(LANG_KEY) || "el",
      latestScan: null,
      scans: [],
      copied: false,
      isScannerActive: false,
      searchQuery: "",
      toastMessage: "",
      toastTimer: null
    };
  },
  computed: {
    uniqueCount() {
      return new Set(this.scans.map(s => s.url || s.text)).size;
    },
    filteredScans() {
      if (!this.searchQuery.trim()) return this.scans;
      const q = this.searchQuery.toLowerCase();
      return this.scans.filter(s =>
        (s.text && s.text.toLowerCase().includes(q)) ||
        (s.parsedUrl && s.parsedUrl.hostname && s.parsedUrl.hostname.toLowerCase().includes(q))
      );
    }
  },
  created() {
    this.loadHistoryFromStorage();
  },
  methods: {
    t(key) {
      return (translations[this.currentLang] && translations[this.currentLang][key]) || key;
    },
    toggleLanguage() {
      this.currentLang = this.currentLang === "el" ? "en" : "el";
      localStorage.setItem(LANG_KEY, this.currentLang);
    },
    showToast(msg) {
      this.toastMessage = msg;
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastMessage = "";
      }, 2200);
    },
    loadHistoryFromStorage() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            this.scans = parsed;
            if (this.scans.length > 0) {
              this.latestScan = this.scans[0];
            }
          }
        }
      } catch (_) {}
    },
    saveHistoryToStorage() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.scans));
      } catch (_) {}
    },
    onQrDetected(payload) {
      if (this.latestScan && this.latestScan.text === payload.text && (Date.now() - this.latestScan.time) < 1200) {
        return;
      }

      const scanEntry = {
        url: payload.url,
        text: payload.text,
        isUrl: payload.isUrl,
        parsedUrl: payload.parsedUrl,
        source: payload.source || "camera",
        time: Date.now(),
        timeFormatted: new Date().toLocaleTimeString()
      };

      this.latestScan = scanEntry;
      this.scans.unshift(scanEntry);
      if (this.scans.length > 100) {
        this.scans.pop();
      }
      this.saveHistoryToStorage();
    },
    async copyToClipboard(text) {
      try {
        await navigator.clipboard.writeText(text);
        this.copied = true;
        this.showToast(this.t("copied"));
        setTimeout(() => {
          this.copied = false;
        }, 2000);
      } catch (_) {}
    },
    exportCSV() {
      exportToCSV(this.scans, `qr_scans_${new Date().toISOString().slice(0, 10)}.csv`);
      this.showToast(this.t("csvExportSuccess"));
    },
    exportJSON() {
      exportToJSON(this.scans, `qr_scans_${new Date().toISOString().slice(0, 10)}.json`);
      this.showToast(this.t("jsonExportSuccess"));
    },
    removeScan(item) {
      this.scans = this.scans.filter(s => s !== item);
      if (this.latestScan === item) {
        this.latestScan = this.scans.length > 0 ? this.scans[0] : null;
      }
      this.saveHistoryToStorage();
    },
    clearHistory() {
      this.scans = [];
      this.latestScan = null;
      this.saveHistoryToStorage();
    }
  }
};
</script>

<style scoped>
.app-container {
  max-width: 520px;
  margin: 0 auto;
  min-height: 100vh;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo-icon {
  font-size: 1.9rem;
}

h1 {
  font-size: 1.25rem;
  font-weight: 700;
  color: #f8fafc;
  line-height: 1.2;
}

.version-tag {
  font-size: 0.68rem;
  background: rgba(59, 130, 246, 0.25);
  color: #60a5fa;
  border: 1px solid rgba(96, 165, 250, 0.4);
  padding: 1px 6px;
  border-radius: 4px;
  vertical-align: middle;
  font-weight: 600;
  margin-left: 4px;
}

.subtitle {
  font-size: 0.72rem;
  color: #94a3b8;
  display: block;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-lang {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #cbd5e1;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-lang:hover {
  background: rgba(59, 130, 246, 0.2);
  border-color: #3b82f6;
  color: #38bdf8;
}

.header-badges {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.unique-badge {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 999px;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  color: white;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.1);
  color: #94a3b8;
  border: 1px solid rgba(148, 163, 184, 0.2);
}

.status-badge.live {
  background: rgba(34, 197, 94, 0.15);
  color: #4ade80;
  border-color: rgba(34, 197, 94, 0.3);
}

.status-badge .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: currentColor;
}

.status-badge.live .dot {
  box-shadow: 0 0 6px #4ade80;
  animation: blink 1.5s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.main-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex: 1;
}

.card {
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.result-type-badge {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: #e2e8f0;
}

.format-tag {
  font-size: 0.7rem;
  background: #3b82f6;
  color: white;
  padding: 3px 8px;
  border-radius: 6px;
  font-weight: 700;
}

.result-card {
  border-color: rgba(56, 189, 248, 0.3);
  background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%);
}

.parsed-content-area {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.url-meta-box {
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.url-field {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
}

.url-field .label {
  color: #94a3b8;
  flex-shrink: 0;
}

.url-field .value {
  color: #38bdf8;
  word-break: break-all;
  text-align: right;
}

.value-code {
  background: #020617;
  padding: 2px 6px;
  border-radius: 4px;
  color: #4ade80;
  font-family: monospace;
  word-break: break-all;
  text-align: right;
}

.payload-box {
  background: #020617;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 10px 12px;
  word-break: break-all;
}

.payload-box code {
  color: #38bdf8;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.86rem;
}

.result-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-sm {
  padding: 8px 14px;
  font-size: 0.82rem;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  transition: all 0.2s;
}

.btn-outline {
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.btn-outline:hover { background: rgba(255, 255, 255, 0.12); }

.btn-action { background: #10b981; color: white; }
.btn-action:hover { background: #059669; }

.history-card {
  max-height: 420px;
  display: flex;
  flex-direction: column;
}

.history-controls {
  display: flex;
  gap: 6px;
  align-items: center;
}

.btn-xs {
  padding: 4px 8px;
  font-size: 0.72rem;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.btn-danger-link {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 0.72rem;
  cursor: pointer;
  padding: 4px;
}

.btn-danger-link:hover {
  color: #ef4444;
}

.history-search-bar {
  position: relative;
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.search-icon {
  position: absolute;
  left: 10px;
  font-size: 0.8rem;
  color: #64748b;
}

.search-input {
  width: 100%;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 8px 32px 8px 30px;
  color: #f8fafc;
  font-size: 0.82rem;
  outline: none;
}

.search-input:focus {
  border-color: #38bdf8;
}

.btn-clear-search {
  position: absolute;
  right: 8px;
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
}

.history-list {
  list-style: none;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 4px;
}

.history-item {
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 8px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: all 0.15s;
}

.history-item:hover {
  border-color: rgba(56, 189, 248, 0.3);
}

.history-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.meta-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.type-pill {
  font-size: 0.65rem;
  background: rgba(255, 255, 255, 0.08);
  color: #38bdf8;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
}

.source-badge {
  font-size: 0.62rem;
  color: #94a3b8;
  text-transform: uppercase;
  font-weight: 600;
}

.meta-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.time {
  font-size: 0.65rem;
  color: #64748b;
}

.btn-icon {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  font-size: 0.8rem;
  padding: 2px;
}

.btn-icon:hover { color: #f8fafc; }
.delete-icon:hover { color: #ef4444; }

.history-text {
  font-size: 0.82rem;
  color: #cbd5e1;
  word-break: break-all;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  cursor: pointer;
}

.app-toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: #2563eb;
  color: white;
  padding: 10px 20px;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
  z-index: 1000;
  pointer-events: none;
}

.toast-enter-active, .toast-leave-active {
  transition: all 0.25s ease;
}

.toast-enter {
  opacity: 0;
  transform: translate(-50%, 15px);
}

.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -15px);
}
</style>
