import { setZXingModuleOverrides as xe, readBarcodesFromImageData as ee } from "zxing-wasm/reader";
import { p as be, a as Se } from "./parser-C5q_qK6k.js";
const te = {
  formats: ["QRCode"],
  tryHarder: !0,
  tryRotate: !0,
  tryInvert: !0,
  tryDownscale: !0,
  maxNumberOfSymbols: 1
};
function ae(g) {
  if (!g) return;
  const i = g.endsWith("/") ? g : `${g}/`;
  xe({
    locateFile: (c) => `${i}${c}`
  });
}
function ne(g) {
  if (!g || g.length === 0) return null;
  const i = g.find((x) => {
    const o = (x.label || "").toLowerCase();
    return o.includes("0.5") || o.includes("0.6") || o.includes("front") || o.includes("selfie") ? !1 : o.includes("camera2 0") || o.includes("camera 0") || o.includes("cam 0") || o.includes("rear 0") || o.includes("back 0") || o.includes("facing back 0") || o.includes("id 0") || /\b0\b/.test(o);
  });
  return i || g.find((x) => {
    const o = (x.label || "").toLowerCase();
    return o.includes("ultra") || o.includes("0.5") || o.includes("0.6") || o.includes("tele") || o.includes("depth") || o.includes("macro") || o.includes("front") ? !1 : o.includes("main") || o.includes("primary") || o.includes("wide") || o.includes("back") || o.includes("rear");
  }) || g[0];
}
async function ie() {
  if (typeof window == "undefined" || !("BarcodeDetector" in window))
    return null;
  try {
    const g = await window.BarcodeDetector.getSupportedFormats();
    return Array.isArray(g) && g.includes("qr_code") ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
  } catch (g) {
    try {
      return new window.BarcodeDetector({ formats: ["qr_code"] });
    } catch (i) {
      return null;
    }
  }
}
function Me(g = {}) {
  const i = {
    urlOnly: !0,
    soundOnScan: !0,
    vibrateOnScan: !0,
    lang: "el",
    cooldownMs: 2e3,
    stopOnScan: !1,
    pauseOnScan: !1,
    wasmPath: "",
    preventConsecutive: !0,
    onStateChange: null,
    onScan: null,
    onInvalidQr: null,
    onError: null,
    onStatusChange: null,
    onPausedChange: null,
    ...g
  };
  i.wasmPath && ae(i.wasmPath);
  let c = null, x = null, o = null, I = null, T = null, Z = [], M = null, R = null, O = null, p = null, b = null, D = null, A = !1, H = 0, W = 0, U = "", V = 0, z = 0, S = {}, k = !1;
  const e = {
    isScanning: !1,
    isInitializing: !1,
    isScanPaused: !1,
    isTorchOn: !1,
    hasTorch: !1,
    cameras: [],
    selectedCameraId: null,
    normalCameraId: null,
    macroCameraId: null,
    hasMacroCamera: !1,
    isMacroMode: !1,
    currentZoom: 1,
    minZoom: 1,
    maxZoom: 1,
    digitalZoomFallback: 1,
    videoResolution: "",
    isNativeDetectorAvailable: !1,
    scanFlashActive: !1,
    detectedBox: null,
    toast: null,
    errorMessage: ""
  };
  function m() {
    !k && typeof i.onStateChange == "function" && i.onStateChange({ ...e });
  }
  function E(t, a = "info", n = 2200) {
    e.toast = { message: t, type: a }, m(), O && clearTimeout(O), O = setTimeout(() => {
      e.toast = null, m();
    }, n);
  }
  function oe(t) {
    return typeof t == "string" ? t : t ? t.name === "NotAllowedError" || t.message && t.message.includes("Permission") ? i.lang === "el" ? "Η πρόσβαση στην κάμερα απορρίφθηκε. Επιτρέψτε την κάμερα στις ρυθμίσεις του browser." : "Camera permission denied. Please allow camera access in browser settings." : t.name === "NotFoundError" ? i.lang === "el" ? "Δεν βρέθηκε κάμερα στη συσκευή." : "No camera found on this device." : t.name === "NotReadableError" ? i.lang === "el" ? "Η κάμερα χρησιμοποιείται ήδη από άλλη εφαρμογή." : "Camera is already in use by another app." : t.message || "Failed to start camera." : i.lang === "el" ? "Αποτυχία εκκίνησης κάμερας." : "Failed to start camera.";
  }
  function _(t, a) {
    const n = a || oe(t);
    e.errorMessage = n, m(), typeof i.onError == "function" && i.onError({ name: t && t.name || "ScannerError", message: n, raw: t || null });
  }
  function re() {
    e.errorMessage = "", m();
  }
  function se() {
    T && (clearTimeout(T), T = null), Z.length > 0 && (Z.forEach((t) => clearTimeout(t)), Z = []), M && (clearTimeout(M), M = null), R && (clearTimeout(R), R = null), O && (clearTimeout(O), O = null);
  }
  function P() {
    U = "", V = 0, z = 0, S = {};
  }
  function N() {
    const t = x || c && c.srcObject;
    return t && t.getVideoTracks && t.getVideoTracks()[0] || null;
  }
  async function $() {
    if (typeof navigator == "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices)
      return !1;
    try {
      const a = (await navigator.mediaDevices.enumerateDevices()).filter((r) => r.kind === "videoinput").map((r) => ({ id: r.deviceId, label: r.label || "" }));
      if (a.length === 0 || a.every((r) => !r.label))
        return !1;
      const n = a.filter((r) => {
        const l = r.label.toLowerCase();
        return !(!(l.includes("facing back") || l.includes("rear")) && (l.includes("front") || l.includes("user") || l.includes("selfie") || l.includes("μπροστά") || l.includes("face") || l.includes("camera2 1") || l.includes("forward")));
      });
      e.cameras = n.length > 0 ? n : a;
      const u = ne(e.cameras);
      e.normalCameraId = u ? u.id : e.cameras[0].id;
      const s = e.cameras.find((r) => /\bmacro\b|\bclose\b/i.test(r.label || ""));
      return e.macroCameraId = s ? s.id : null, e.hasMacroCamera = !!s, (!e.selectedCameraId || !e.cameras.some((r) => r.id === e.selectedCameraId)) && (e.selectedCameraId = e.normalCameraId), e.isMacroMode = !!(e.macroCameraId && e.selectedCameraId === e.macroCameraId), m(), !0;
    } catch (t) {
      return !1;
    }
  }
  function X(t = null) {
    const a = {
      width: { ideal: 1920, max: 3840 },
      height: { ideal: 1080, max: 2160 }
    };
    return t ? a.deviceId = { exact: t } : a.facingMode = { ideal: "environment" }, { video: a, audio: !1 };
  }
  async function B(t = {}) {
    const a = N();
    if (!a) return !1;
    const n = a.getCapabilities && a.getCapabilities() || {}, u = {
      torch: !!e.isTorchOn,
      focusMode: "continuous",
      exposureMode: "continuous",
      whiteBalanceMode: "continuous"
    };
    if (n.zoom && e.currentZoom !== 1) {
      const s = n.zoom.min || 1, r = n.zoom.max || 1;
      u.zoom = Math.max(s, Math.min(e.currentZoom, r));
    }
    if (n.exposureCompensation)
      if (e.isTorchOn) {
        const s = n.exposureCompensation.min !== void 0 ? n.exposureCompensation.min : -2;
        u.exposureCompensation = Math.max(s, -1);
      } else
        u.exposureCompensation = 0;
    Object.assign(u, t);
    try {
      return await a.applyConstraints({ advanced: [u] }), !0;
    } catch (s) {
    }
    try {
      return await a.applyConstraints({ advanced: [{ torch: !!e.isTorchOn }] }), !0;
    } catch (s) {
    }
    return !1;
  }
  async function j() {
    const t = N();
    if (!t) return;
    try {
      await t.applyConstraints({ advanced: [{ focusMode: "single-shot" }] });
    } catch (n) {
    }
    const a = setTimeout(() => {
      e.isScanning && B();
    }, 150);
    Z.push(a);
  }
  function ce() {
    try {
      const t = N(), a = (t && t.getCapabilities ? t.getCapabilities() : null) || {};
      e.hasTorch = a.torch !== void 0 ? !!a.torch : !1, a.zoom && (e.minZoom = a.zoom.min || 1, e.maxZoom = Math.min(a.zoom.max || 1, 5), e.currentZoom = 1 >= e.minZoom && 1 <= e.maxZoom ? 1 : e.minZoom);
    } catch (t) {
      e.hasTorch = !1, e.maxZoom = 1;
    }
    m();
  }
  function le() {
    try {
      const t = window.AudioContext || window.webkitAudioContext;
      if (!t) return;
      p || (p = new t()), p.state === "suspended" && p.resume();
      const a = p.createOscillator(), n = p.createGain();
      a.type = "sine", a.frequency.setValueAtTime(950, p.currentTime), a.frequency.exponentialRampToValueAtTime(1200, p.currentTime + 0.08), n.gain.setValueAtTime(0.25, p.currentTime), n.gain.exponentialRampToValueAtTime(1e-3, p.currentTime + 0.12), a.connect(n), n.connect(p.destination), a.start(), a.stop(p.currentTime + 0.12);
    } catch (t) {
    }
  }
  function q(t, a = null, { source: n = "camera", bypassCooldown: u = !1 } = {}) {
    if (!t || typeof t != "string") return !1;
    const s = t.trim();
    if (!s || !u && e.isScanPaused) return !1;
    const r = Date.now(), l = be(s);
    if (i.urlOnly && !l)
      return typeof i.onInvalidQr == "function" && i.onInvalidQr({ text: s, source: n, timestamp: (/* @__PURE__ */ new Date()).toISOString() }), n === "file" ? _(
        null,
        i.lang === "el" ? "Ο κωδικός QR στην εικόνα δεν περιέχει έγκυρο σύνδεσμο (http/https URL)." : "The QR code in this image does not contain a valid http/https URL."
      ) : r - z > 2500 && (z = r, E(
        i.lang === "el" ? "⚠️ Το QR δεν είναι σύνδεσμος URL" : "⚠️ QR code is not a valid URL",
        "warning",
        1800
      )), !1;
    if (!u && i.preventConsecutive && U === s)
      return r - V > 2500 && (V = r, E(
        i.lang === "el" ? "✓ Ήδη σαρώθηκε (σαρώστε επόμενο QR)" : "✓ Already scanned (scan next QR)",
        "info",
        1500
      )), !1;
    if (!u && i.cooldownMs > 0) {
      if (Object.keys(S).forEach((f) => {
        r - S[f] >= i.cooldownMs && delete S[f];
      }), S[s] && r - S[s] < i.cooldownMs)
        return S[s] = r, !1;
      S[s] = r;
    }
    if (U = s, e.scanFlashActive = !0, m(), M && clearTimeout(M), M = setTimeout(() => {
      e.scanFlashActive = !1, m();
    }, 250), i.soundOnScan && le(), i.vibrateOnScan && typeof navigator != "undefined" && "vibrate" in navigator)
      try {
        navigator.vibrate(80);
      } catch (f) {
      }
    const h = l || Se(s), w = {
      url: l ? l.url : null,
      text: s,
      isUrl: !!l,
      parsedUrl: l || null,
      parsed: h,
      format: "QR_CODE",
      source: n,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      result: a
    };
    return typeof i.onScan == "function" && i.onScan(w), i.stopOnScan && e.isScanning ? Q() : i.pauseOnScan && e.isScanning && G(), !0;
  }
  function ue() {
    e.isScanning && (I && clearInterval(I), I = setInterval(async () => {
      if (!(!e.isScanning || e.isScanPaused || A || !c || c.readyState < 2)) {
        A = !0;
        try {
          const t = c.videoWidth, a = c.videoHeight;
          if (!t || !a || t < 50 || a < 50) return;
          e.videoResolution || (e.videoResolution = `${t}x${a}`, m());
          let n = null, u = !1, s = 0, r = 0, l = 1;
          if (o)
            try {
              const h = await o.detect(c);
              h && h.length > 0 && h[0].rawValue && (n = {
                text: h[0].rawValue,
                box: h[0].boundingBox || null
              });
            } catch (h) {
            }
          if (!n && t >= 100) {
            b || (b = document.createElement("canvas"), D = b.getContext("2d", { willReadFrequently: !0 }));
            const w = H++ % 2 === 1;
            let f = t, y = a;
            if (w) {
              const d = Math.floor(Math.min(t, a) * 0.55);
              s = Math.floor((t - d) / 2), r = Math.floor((a - d) / 2), f = d, y = d, u = !0, l = 1, b.width = f, b.height = y, D.drawImage(c, s, r, d, d, 0, 0, f, y);
            } else
              l = Math.min(1, 1080 / Math.max(t, a)), f = Math.round(t * l), y = Math.round(a * l), u = !1, b.width = f, b.height = y, D.drawImage(c, 0, 0, t, a, 0, 0, f, y);
            if (o && w)
              try {
                const d = await o.detect(b);
                d && d.length > 0 && d[0].rawValue && (n = {
                  text: d[0].rawValue,
                  box: d[0].boundingBox || null
                });
              } catch (d) {
              }
            const F = !o || W++ % 3 === 0;
            if (!n && F)
              try {
                const d = D.getImageData(0, 0, f, y), v = await ee(d, te);
                if (v && v.length > 0 && v[0].text) {
                  const C = v[0];
                  let L = null;
                  if (C.position) {
                    const J = Math.min(C.position.topLeft.x, C.position.bottomLeft.x), ve = Math.max(C.position.topRight.x, C.position.bottomRight.x), K = Math.min(C.position.topLeft.y, C.position.topRight.y), Ce = Math.max(C.position.bottomLeft.y, C.position.bottomRight.y);
                    L = {
                      x: J,
                      y: K,
                      width: Math.max(10, ve - J),
                      height: Math.max(10, Ce - K)
                    };
                  }
                  n = { text: C.text, box: L };
                }
              } catch (d) {
              }
          }
          if (n && n.text && q(
            n.text,
            { format: "QR_CODE", raw: n },
            { source: "camera" }
          ) && n.box && c) {
            const w = c.getBoundingClientRect(), f = Math.max(w.width / t, w.height / a), y = (t * f - w.width) / 2, F = (a * f - w.height) / 2;
            let d = n.box.x / l, v = n.box.y / l;
            const C = n.box.width / l, L = n.box.height / l;
            u && (d += s, v += r), e.detectedBox = {
              x: d * f - y,
              y: v * f - F,
              w: C * f,
              h: L * f
            }, m(), R && clearTimeout(R), R = setTimeout(() => {
              e.detectedBox = null, m();
            }, 350);
          }
        } catch (t) {
        } finally {
          A = !1;
        }
      }
    }, 50));
  }
  async function Y() {
    if (!(e.isScanning || e.isInitializing || k)) {
      if (typeof navigator == "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const t = i.lang === "el" ? "Η πρόσβαση στην κάμερα απαιτεί HTTPS και υποστηριζόμενο browser." : "Camera access requires HTTPS and a supported browser.";
        _({ name: "HttpsRequiredError", message: t }, t);
        return;
      }
      e.errorMessage = "", e.isInitializing = !0, e.currentZoom = 1, e.maxZoom = 1, e.digitalZoomFallback = 1, m();
      try {
        if (e.cameras.length === 0 && await $(), !e.selectedCameraId && e.cameras.length > 0) {
          const a = ne(e.cameras);
          e.selectedCameraId = a ? a.id : e.normalCameraId;
        }
        o || (o = await ie(), e.isNativeDetectorAvailable = !!o);
        let t = await navigator.mediaDevices.getUserMedia(X(e.selectedCameraId));
        if (!e.selectedCameraId && e.cameras.length === 0 && await $() && e.selectedCameraId) {
          const n = t.getVideoTracks()[0], u = n && n.getSettings ? n.getSettings().deviceId : null;
          u && u !== e.selectedCameraId && (t.getTracks().forEach((s) => s.stop()), t = await navigator.mediaDevices.getUserMedia(X(e.selectedCameraId)));
        }
        if (!c || k) {
          t.getTracks().forEach((a) => a.stop());
          return;
        }
        x = t, c.srcObject = t, await new Promise((a) => {
          if (c.readyState >= 1) {
            a();
            return;
          }
          const n = () => {
            c.removeEventListener("loadedmetadata", n), a();
          };
          c.addEventListener("loadedmetadata", n), setTimeout(a, 1e3);
        }), await c.play().catch(() => {
        }), e.isScanning = !0, e.isScanPaused = !1, H = 0, W = 0, P(), m(), typeof i.onStatusChange == "function" && i.onStatusChange(!0), T && clearTimeout(T), T = setTimeout(async () => {
          T = null, !(!e.isScanning || k) && (ce(), await B(), await j(), c && c.videoWidth && (e.videoResolution = `${c.videoWidth}x${c.videoHeight}`, m()), ue());
        }, 280);
      } catch (t) {
        _(t);
      } finally {
        e.isInitializing = !1, m();
      }
    }
  }
  async function Q() {
    I && (clearInterval(I), I = null), se(), e.isScanPaused = !1, e.detectedBox = null, e.videoResolution = "", P(), b = null, D = null;
    const t = e.isScanning;
    if (x) {
      try {
        x.getTracks().forEach((a) => a.stop());
      } catch (a) {
      }
      x = null;
    }
    c && c.srcObject && (c.srcObject = null), e.isScanning = !1, e.isTorchOn = !1, e.hasTorch = !1, e.currentZoom = 1, e.maxZoom = 1, e.digitalZoomFallback = 1, m(), t && typeof i.onStatusChange == "function" && i.onStatusChange(!1);
  }
  function G() {
    !e.isScanning || e.isScanPaused || (e.isScanPaused = !0, m(), typeof i.onPausedChange == "function" && i.onPausedChange(!0));
  }
  function de() {
    e.isScanning && (e.isScanPaused = !1, P(), m(), typeof i.onPausedChange == "function" && i.onPausedChange(!1));
  }
  async function me() {
    if (!e.isScanning) return;
    const t = !e.isTorchOn;
    e.isTorchOn = t, await B() ? (e.hasTorch = !0, E(
      e.isTorchOn ? i.lang === "el" ? "🔦 Φακός: Ενεργός" : "🔦 Flashlight: ON" : i.lang === "el" ? "💡 Φακός: Ανενεργός" : "💡 Flashlight: OFF",
      "info",
      1800
    ), Z.push(setTimeout(() => {
      e.isScanning && j();
    }, 150))) : (e.isTorchOn = !t, E(
      i.lang === "el" ? "⚠️ Ο φακός δεν υποστηρίζεται σε αυτή την κάμερα." : "⚠️ Torch not supported.",
      "error",
      2400
    )), m();
  }
  async function fe() {
    if (e.cameras.length < 2) return;
    const t = e.cameras.findIndex((n) => n.id === e.selectedCameraId), a = e.cameras[(t + 1) % e.cameras.length];
    e.selectedCameraId = a.id, e.isMacroMode = !!(e.macroCameraId && a.id === e.macroCameraId), E(`📷 ${a.label || "Camera"}`, "info", 1800), e.isScanning && (await Q(), await Y());
  }
  async function he(t) {
    if (e.maxZoom > 1 || e.minZoom < 1) {
      const a = Math.max(e.minZoom, Math.min(t, e.maxZoom));
      e.currentZoom = a, e.digitalZoomFallback = 1, m(), await B({ zoom: a });
    } else
      e.currentZoom = t, e.digitalZoomFallback = t, m();
  }
  async function ge(t) {
    if (!t) return !1;
    e.errorMessage = "", m();
    const a = URL.createObjectURL(t);
    try {
      const n = new Image();
      n.src = a, await new Promise((h, w) => {
        n.onload = h, n.onerror = w;
      });
      const u = document.createElement("canvas"), s = u.getContext("2d", { willReadFrequently: !0 }), r = Math.max(n.width, n.height), l = r > 1800 ? [1600, Math.min(r, 3e3)] : [r];
      for (let h = 0; h < l.length; h++) {
        const w = Math.min(1, l[h] / r), f = Math.max(1, Math.round(n.width * w)), y = Math.max(1, Math.round(n.height * w));
        u.width = f, u.height = y, s.drawImage(n, 0, 0, f, y);
        const F = s.getImageData(0, 0, f, y), d = await ee(F, te);
        if (d && d.length > 0 && d[0].text)
          return q(d[0].text, { format: "QR_CODE" }, { source: "file", bypassCooldown: !0 });
        if (o || (o = await ie()), o)
          try {
            const v = await o.detect(u);
            if (v && v.length > 0 && v[0].rawValue)
              return q(v[0].rawValue, { format: "QR_CODE" }, { source: "file", bypassCooldown: !0 });
          } catch (v) {
          }
      }
      return _(
        { name: "QrNotFoundError" },
        i.lang === "el" ? "Δεν εντοπίστηκε έγκυρος κωδικός QR στην εικόνα." : "Could not detect a valid QR code in this image."
      ), !1;
    } catch (n) {
      return _(
        { name: "ImageDecodeError" },
        i.lang === "el" ? "Αποτυχία ανάγνωσης του αρχείου εικόνας." : "Failed to decode the selected image file."
      ), !1;
    } finally {
      URL.revokeObjectURL(a);
    }
  }
  function pe(t = {}) {
    t.wasmPath && t.wasmPath !== i.wasmPath && ae(t.wasmPath), Object.assign(i, t);
  }
  function we(t) {
    c = t;
  }
  async function ye() {
    k = !0, await Q(), p && typeof p.close == "function" && (p.close().catch(() => {
    }), p = null);
  }
  return {
    getState: () => ({ ...e }),
    attachVideo: we,
    updateConfig: pe,
    startScanning: Y,
    stopScanning: Q,
    pauseScanning: G,
    resumeScanning: de,
    resetDedupe: P,
    toggleTorch: me,
    cycleCamera: fe,
    applyZoom: he,
    triggerActiveRefocus: j,
    decodeImageFile: ge,
    clearError: re,
    destroy: ye
  };
}
export {
  te as Z,
  ie as a,
  Me as b,
  ae as c,
  ne as f
};
