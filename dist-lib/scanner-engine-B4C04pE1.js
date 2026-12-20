import { setZXingModuleOverrides as Ke, readBarcodesFromImageData as ke } from "zxing-wasm/reader";
import { p as et, a as tt } from "./parser-C5q_qK6k.js";
const Oe = {
  formats: ["QRCode"],
  tryHarder: !0,
  tryRotate: !0,
  tryInvert: !0,
  tryDownscale: !0,
  maxNumberOfSymbols: 1
};
function De(f) {
  if (!f) return;
  const o = f.endsWith("/") ? f : `${f}/`;
  Ke({
    locateFile: (s) => `${o}${s}`
  });
}
function Le(f) {
  if (!f || f.length === 0) return null;
  const o = f.find((v) => {
    const c = (v.label || "").toLowerCase();
    return c.includes("0.5") || c.includes("0.6") || c.includes("front") || c.includes("selfie") ? !1 : c.includes("camera2 0") || c.includes("camera 0") || c.includes("cam 0") || c.includes("rear 0") || c.includes("back 0") || c.includes("facing back 0") || c.includes("id 0") || /\b0\b/.test(c);
  });
  return o || f.find((v) => {
    const c = (v.label || "").toLowerCase();
    return c.includes("ultra") || c.includes("0.5") || c.includes("0.6") || c.includes("tele") || c.includes("depth") || c.includes("macro") || c.includes("front") ? !1 : c.includes("main") || c.includes("primary") || c.includes("wide") || c.includes("back") || c.includes("rear");
  }) || f[0];
}
async function Ze() {
  if (typeof window == "undefined" || !("BarcodeDetector" in window))
    return null;
  try {
    const f = await window.BarcodeDetector.getSupportedFormats();
    return Array.isArray(f) && f.includes("qr_code") ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
  } catch (f) {
    try {
      return new window.BarcodeDetector({ formats: ["qr_code"] });
    } catch (o) {
      return null;
    }
  }
}
function it(f = {}) {
  const o = {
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
    ...f
  };
  o.wasmPath && De(o.wasmPath);
  let s = null, v = null, c = null, F = null, O = null, U = [], _ = null, B = null, Q = null, m = null, D = null, j = null, ie = !1, we = 0, ve = 0, ye = 0, q = 0, X = 0, $ = -1, L = null, E = !1, R = !1, Y = null, G = "", oe = 0, re = 0, b = {}, w = !1;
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
  function d() {
    !w && typeof o.onStateChange == "function" && o.onStateChange({ ...e });
  }
  function H(t, n = "info", a = 2200) {
    e.toast = { message: t, type: n }, d(), Q && clearTimeout(Q), Q = setTimeout(() => {
      e.toast = null, d();
    }, a);
  }
  function Pe(t) {
    return typeof t == "string" ? t : t ? t.name === "NotAllowedError" || t.message && t.message.includes("Permission") ? o.lang === "el" ? "Η πρόσβαση στην κάμερα απορρίφθηκε. Επιτρέψτε την κάμερα στις ρυθμίσεις του browser." : "Camera permission denied. Please allow camera access in browser settings." : t.name === "NotFoundError" ? o.lang === "el" ? "Δεν βρέθηκε κάμερα στη συσκευή." : "No camera found on this device." : t.name === "NotReadableError" ? o.lang === "el" ? "Η κάμερα χρησιμοποιείται ήδη από άλλη εφαρμογή." : "Camera is already in use by another app." : t.message || "Failed to start camera." : o.lang === "el" ? "Αποτυχία εκκίνησης κάμερας." : "Failed to start camera.";
  }
  function z(t, n) {
    const a = n || Pe(t);
    e.errorMessage = a, d(), typeof o.onError == "function" && o.onError({ name: t && t.name || "ScannerError", message: a, raw: t || null });
  }
  function Fe() {
    e.errorMessage = "", d();
  }
  function _e() {
    O && (clearTimeout(O), O = null), L && (clearTimeout(L), L = null), U.length > 0 && (U.forEach((t) => clearTimeout(t)), U = []), _ && (clearTimeout(_), _ = null), B && (clearTimeout(B), B = null), Q && (clearTimeout(Q), Q = null);
  }
  function J() {
    G = "", oe = 0, re = 0, b = {};
  }
  function K() {
    const t = v || s && s.srcObject;
    return t && t.getVideoTracks && t.getVideoTracks()[0] || null;
  }
  function V() {
    const t = K();
    return !(!v || v.active === !1 || !t || t.readyState === "ended" || t.enabled === !1);
  }
  function Se() {
    if (Y) {
      try {
        Y();
      } catch (t) {
      }
      Y = null;
    }
  }
  function ee(t = !1) {
    w || (L && clearTimeout(L), L = setTimeout(async () => {
      if (L = null, w || typeof document != "undefined" && document.visibilityState === "hidden" || e.isScanning && V()) return;
      await ue({ silentOnFail: !0, retryOnBusy: !0 }) && t && de();
    }, 240));
  }
  async function Z() {
    if (w) return;
    const t = e.isScanPaused;
    if (typeof document != "undefined" && document.visibilityState === "hidden") {
      E = !0, R = t, await T({ internalSuspend: !0 });
      return;
    }
    await T({ internalSuspend: !0 }), ee(t);
  }
  async function xe() {
    if (typeof navigator == "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices)
      return !1;
    try {
      const n = (await navigator.mediaDevices.enumerateDevices()).filter((i) => i.kind === "videoinput").map((i) => ({ id: i.deviceId, label: i.label || "" }));
      if (n.length === 0 || n.every((i) => !i.label))
        return !1;
      const a = n.filter((i) => {
        const u = i.label.toLowerCase();
        return !(!(u.includes("facing back") || u.includes("rear")) && (u.includes("front") || u.includes("user") || u.includes("selfie") || u.includes("μπροστά") || u.includes("face") || u.includes("camera2 1") || u.includes("forward")));
      });
      e.cameras = a.length > 0 ? a : n;
      const r = Le(e.cameras);
      e.normalCameraId = r ? r.id : e.cameras[0].id;
      const l = e.cameras.find((i) => /\bmacro\b|\bclose\b/i.test(i.label || ""));
      return e.macroCameraId = l ? l.id : null, e.hasMacroCamera = !!l, (!e.selectedCameraId || !e.cameras.some((i) => i.id === e.selectedCameraId)) && (e.selectedCameraId = e.normalCameraId), e.isMacroMode = !!(e.macroCameraId && e.selectedCameraId === e.macroCameraId), d(), !0;
    } catch (t) {
      return !1;
    }
  }
  function se(t = null) {
    const n = {
      width: { ideal: 1920, max: 3840 },
      height: { ideal: 1080, max: 2160 }
    };
    return t ? n.deviceId = { exact: t } : n.facingMode = { ideal: "environment" }, { video: n, audio: !1 };
  }
  async function te(t = {}) {
    const n = K();
    if (!n) return !1;
    const a = n.getCapabilities && n.getCapabilities() || {}, r = {
      torch: !!e.isTorchOn,
      focusMode: "continuous",
      exposureMode: "continuous",
      whiteBalanceMode: "continuous"
    };
    if (a.zoom && e.currentZoom !== 1) {
      const l = a.zoom.min || 1, i = a.zoom.max || 1;
      r.zoom = Math.max(l, Math.min(e.currentZoom, i));
    }
    if (a.exposureCompensation)
      if (e.isTorchOn) {
        const l = a.exposureCompensation.min !== void 0 ? a.exposureCompensation.min : -2;
        r.exposureCompensation = Math.max(l, -1);
      } else
        r.exposureCompensation = 0;
    Object.assign(r, t);
    try {
      return await n.applyConstraints({ advanced: [r] }), !0;
    } catch (l) {
    }
    try {
      return await n.applyConstraints({ advanced: [{ torch: !!e.isTorchOn }] }), !0;
    } catch (l) {
    }
    return !1;
  }
  async function ce() {
    const t = K();
    if (!t) return;
    try {
      await t.applyConstraints({ advanced: [{ focusMode: "single-shot" }] });
    } catch (a) {
    }
    const n = setTimeout(() => {
      e.isScanning && te();
    }, 150);
    U.push(n);
  }
  function Be() {
    try {
      const t = K(), n = (t && t.getCapabilities ? t.getCapabilities() : null) || {};
      e.hasTorch = n.torch !== void 0 ? !!n.torch : !1, n.zoom && (e.minZoom = n.zoom.min || 1, e.maxZoom = Math.min(n.zoom.max || 1, 5), e.currentZoom = 1 >= e.minZoom && 1 <= e.maxZoom ? 1 : e.minZoom);
    } catch (t) {
      e.hasTorch = !1, e.maxZoom = 1;
    }
    d();
  }
  function Qe() {
    try {
      const t = window.AudioContext || window.webkitAudioContext;
      if (!t) return;
      m || (m = new t()), m.state === "suspended" && m.resume();
      const n = m.createOscillator(), a = m.createGain();
      n.type = "sine", n.frequency.setValueAtTime(950, m.currentTime), n.frequency.exponentialRampToValueAtTime(1200, m.currentTime + 0.08), a.gain.setValueAtTime(0.25, m.currentTime), a.gain.exponentialRampToValueAtTime(1e-3, m.currentTime + 0.12), n.connect(a), a.connect(m.destination), n.start(), n.stop(m.currentTime + 0.12);
    } catch (t) {
    }
  }
  function le(t, n = null, { source: a = "camera", bypassCooldown: r = !1 } = {}) {
    if (!t || typeof t != "string") return !1;
    const l = t.trim();
    if (!l || !r && e.isScanPaused) return !1;
    const i = Date.now(), u = et(l);
    if (o.urlOnly && !u)
      return typeof o.onInvalidQr == "function" && o.onInvalidQr({ text: l, source: a, timestamp: (/* @__PURE__ */ new Date()).toISOString() }), a === "file" ? z(
        null,
        o.lang === "el" ? "Ο κωδικός QR στην εικόνα δεν περιέχει έγκυρο σύνδεσμο (http/https URL)." : "The QR code in this image does not contain a valid http/https URL."
      ) : i - re > 2500 && (re = i, H(
        o.lang === "el" ? "⚠️ Το QR δεν είναι σύνδεσμος URL" : "⚠️ QR code is not a valid URL",
        "warning",
        1800
      )), !1;
    if (!r && o.preventConsecutive && G === l)
      return i - oe > 2500 && (oe = i, H(
        o.lang === "el" ? "✓ Ήδη σαρώθηκε (σαρώστε επόμενο QR)" : "✓ Already scanned (scan next QR)",
        "info",
        1500
      )), !1;
    if (!r && o.cooldownMs > 0) {
      if (Object.keys(b).forEach((y) => {
        i - b[y] >= o.cooldownMs && delete b[y];
      }), b[l] && i - b[l] < o.cooldownMs)
        return b[l] = i, !1;
      b[l] = i;
    }
    if (G = l, e.scanFlashActive = !0, d(), _ && clearTimeout(_), _ = setTimeout(() => {
      e.scanFlashActive = !1, d();
    }, 250), o.soundOnScan && Qe(), o.vibrateOnScan && typeof navigator != "undefined" && "vibrate" in navigator)
      try {
        navigator.vibrate(80);
      } catch (y) {
      }
    const h = u || tt(l), g = {
      url: u ? u.url : null,
      text: l,
      isUrl: !!u,
      parsedUrl: u || null,
      parsed: h,
      format: "QR_CODE",
      source: a,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      result: n
    };
    return typeof o.onScan == "function" && o.onScan(g), o.stopOnScan && e.isScanning ? T() : o.pauseOnScan && e.isScanning && de(), !0;
  }
  function Ve() {
    e.isScanning && (F && clearInterval(F), ye = 0, q = 0, X = 0, $ = -1, F = setInterval(async () => {
      if (!(!e.isScanning || w)) {
        if (++ye % 20 === 0) {
          if (!V()) {
            Z();
            return;
          }
          if (s && !e.isScanPaused)
            if (s.paused || s.ended) {
              if (q++, s.play().catch(() => {
              }), q >= 2) {
                Z();
                return;
              }
            } else {
              q = 0;
              const t = typeof s.currentTime == "number" ? s.currentTime : -1;
              if (t > 0 && $ > 0 && t === $) {
                if (X++, X >= 3) {
                  Z();
                  return;
                }
              } else
                X = 0;
              $ = t;
            }
        }
        if (!(e.isScanPaused || ie || !s || s.readyState < 2)) {
          ie = !0;
          try {
            const t = s.videoWidth, n = s.videoHeight;
            if (!t || !n || t < 50 || n < 50) return;
            e.videoResolution || (e.videoResolution = `${t}x${n}`, d());
            let a = null, r = 0, l = 0, i = 1;
            const h = (s.closest && s.closest(".mobicam-viewport, .viewport-box") || s.parentElement || s).getBoundingClientRect(), g = h.width > 20 ? h.width : 0, y = h.height > 20 ? h.height : 0, A = Math.max(1, e.digitalZoomFallback || 1);
            let k, S, p;
            if (g > 0 && y > 0)
              p = Math.max(g / t, y / n) * A, k = Math.min(t, Math.round(g / p)), S = Math.min(n, Math.round(y / p));
            else {
              const W = Math.round(Math.min(t, n) / A);
              k = W, S = W, p = 1;
            }
            const fe = Math.max(0, Math.floor((t - k) / 2)), me = Math.max(0, Math.floor((n - S) / 2)), Te = Math.floor(k * 0.03), Me = Math.floor(S * 0.03), Xe = fe + Te, $e = me + Me, he = Math.max(40, k - Te * 2), ge = Math.max(40, S - Me * 2);
            if (t >= 100 && he >= 40 && ge >= 40) {
              D || (D = document.createElement("canvas"), j = D.getContext("2d", { willReadFrequently: !0 }));
              const pe = we++ % 2 === 1;
              let x, M, P, N;
              if (pe ? (x = Math.max(40, Math.floor(Math.min(he, ge) * 0.58)), M = x, r = fe + Math.floor((k - x) / 2), l = me + Math.floor((S - M) / 2), i = 1, P = x, N = M) : (r = Xe, l = $e, x = he, M = ge, i = Math.min(1, 1080 / Math.max(x, M)), P = Math.max(40, Math.round(x * i)), N = Math.max(40, Math.round(M * i))), D.width = P, D.height = N, j.drawImage(s, r, l, x, M, 0, 0, P, N), c)
                try {
                  const I = await c.detect(D);
                  I && I.length > 0 && I[0].rawValue && (a = {
                    text: I[0].rawValue,
                    box: I[0].boundingBox || null
                  });
                } catch (I) {
                }
              const Ye = !c || ve++ % 3 === 0;
              if (!a && Ye)
                try {
                  const I = j.getImageData(0, 0, P, N), ae = await ke(I, Oe);
                  if (ae && ae.length > 0 && ae[0].text) {
                    const C = ae[0];
                    let Ie = null;
                    if (C.position) {
                      const Ee = Math.min(C.position.topLeft.x, C.position.bottomLeft.x), Ge = Math.max(C.position.topRight.x, C.position.bottomRight.x), Re = Math.min(C.position.topLeft.y, C.position.topRight.y), Je = Math.max(C.position.bottomLeft.y, C.position.bottomRight.y);
                      Ie = {
                        x: Ee,
                        y: Re,
                        width: Math.max(10, Ge - Ee),
                        height: Math.max(10, Je - Re)
                      };
                    }
                    a = { text: C.text, box: Ie };
                  }
                } catch (I) {
                }
            }
            if (a && a.text && le(
              a.text,
              { format: "QR_CODE", raw: a },
              { source: "camera" }
            ) && a.box && g > 0 && y > 0) {
              const pe = r + a.box.x / i, x = l + a.box.y / i, M = a.box.width / i, P = a.box.height / i;
              e.detectedBox = {
                x: (pe - fe) * p,
                y: (x - me) * p,
                w: M * p,
                h: P * p
              }, d(), B && clearTimeout(B), B = setTimeout(() => {
                e.detectedBox = null, d();
              }, 350);
            }
          } catch (t) {
          } finally {
            ie = !1;
          }
        }
      }
    }, 50));
  }
  async function ue(t = {}) {
    const { silentOnFail: n = !1, retryOnBusy: a = !1 } = t || {};
    if (w) return !1;
    if (e.isScanning) {
      if (V()) return !0;
      await T({ internalSuspend: !0 });
    }
    if (e.isInitializing) return !1;
    if (typeof navigator == "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const r = o.lang === "el" ? "Η πρόσβαση στην κάμερα απαιτεί HTTPS και υποστηριζόμενο browser." : "Camera access requires HTTPS and a supported browser.";
      return n || z({ name: "HttpsRequiredError", message: r }, r), !1;
    }
    E = !1, R = !1, e.errorMessage = "", e.isInitializing = !0, e.currentZoom = 1, e.maxZoom = 1, e.digitalZoomFallback = 1, d();
    try {
      if (e.cameras.length === 0 && await xe(), !e.selectedCameraId && e.cameras.length > 0) {
        const i = Le(e.cameras);
        e.selectedCameraId = i ? i.id : e.normalCameraId;
      }
      c || (c = await Ze(), e.isNativeDetectorAvailable = !!c);
      let r;
      try {
        r = await navigator.mediaDevices.getUserMedia(se(e.selectedCameraId));
      } catch (i) {
        if (a && i && (i.name === "NotReadableError" || i.name === "AbortError" || i.name === "OverconstrainedError")) {
          if (await new Promise((u) => setTimeout(u, 450)), w) return !1;
          r = await navigator.mediaDevices.getUserMedia(se(null));
        } else
          throw i;
      }
      if (!e.selectedCameraId && e.cameras.length === 0 && await xe() && e.selectedCameraId) {
        const u = r.getVideoTracks()[0], h = u && u.getSettings ? u.getSettings().deviceId : null;
        h && h !== e.selectedCameraId && (r.getTracks().forEach((g) => g.stop()), r = await navigator.mediaDevices.getUserMedia(se(e.selectedCameraId)));
      }
      if (!s || w)
        return r.getTracks().forEach((i) => i.stop()), !1;
      Se(), v = r;
      const l = r.getVideoTracks && r.getVideoTracks()[0];
      if (l && l.addEventListener) {
        const i = () => {
          e.isScanning && v === r && Z();
        };
        l.addEventListener("ended", i), Y = () => {
          try {
            l.removeEventListener("ended", i);
          } catch (u) {
          }
        };
      }
      return s.srcObject = r, await new Promise((i) => {
        if (s.readyState >= 1) {
          i();
          return;
        }
        const u = () => {
          s.removeEventListener("loadedmetadata", u), i();
        };
        s.addEventListener("loadedmetadata", u), setTimeout(i, 1e3);
      }), await s.play().catch(() => {
      }), e.isScanning = !0, e.isScanPaused = !1, we = 0, ve = 0, J(), d(), typeof o.onStatusChange == "function" && o.onStatusChange(!0), O && clearTimeout(O), O = setTimeout(async () => {
        O = null, !(!e.isScanning || w) && (Be(), await te(), await ce(), s && s.videoWidth && (e.videoResolution = `${s.videoWidth}x${s.videoHeight}`, d()), Ve());
      }, 280), !0;
    } catch (r) {
      return n ? e.isScanning = !1 : z(r), !1;
    } finally {
      e.isInitializing = !1, d();
    }
  }
  async function T(t = {}) {
    const { internalSuspend: n = !1 } = t || {};
    n || (E = !1, R = !1), Se(), F && (clearInterval(F), F = null), _e(), e.isScanPaused = !1, e.detectedBox = null, e.videoResolution = "", J(), D = null, j = null;
    const a = e.isScanning;
    if (v) {
      try {
        v.getTracks().forEach((r) => r.stop());
      } catch (r) {
      }
      v = null;
    }
    s && s.srcObject && (s.srcObject = null), e.isScanning = !1, e.isTorchOn = !1, e.hasTorch = !1, e.currentZoom = 1, e.maxZoom = 1, e.digitalZoomFallback = 1, d(), a && typeof o.onStatusChange == "function" && o.onStatusChange(!1);
  }
  function de() {
    !e.isScanning || e.isScanPaused || (e.isScanPaused = !0, d(), typeof o.onPausedChange == "function" && o.onPausedChange(!0));
  }
  function Ae(t = {}) {
    const { keepDedupe: n = !1 } = t || {};
    if (!e.isScanning) {
      E && (R = !1, ee(!1));
      return;
    }
    if (!V()) {
      Z();
      return;
    }
    if (e.isScanPaused = !1, !n) {
      const a = G;
      J(), a && o.cooldownMs > 0 && (b[a] = Date.now());
    }
    s && s.paused && s.play().catch(() => {
    }), d(), typeof o.onPausedChange == "function" && o.onPausedChange(!1);
  }
  async function Ue() {
    if (!e.isScanning) return;
    const t = !e.isTorchOn;
    e.isTorchOn = t, await te() ? (e.hasTorch = !0, H(
      e.isTorchOn ? o.lang === "el" ? "🔦 Φακός: Ενεργός" : "🔦 Flashlight: ON" : o.lang === "el" ? "💡 Φακός: Ανενεργός" : "💡 Flashlight: OFF",
      "info",
      1800
    ), U.push(setTimeout(() => {
      e.isScanning && ce();
    }, 150))) : (e.isTorchOn = !t, H(
      o.lang === "el" ? "⚠️ Ο φακός δεν υποστηρίζεται σε αυτή την κάμερα." : "⚠️ Torch not supported.",
      "error",
      2400
    )), d();
  }
  async function He() {
    if (e.cameras.length < 2) return;
    const t = e.cameras.findIndex((a) => a.id === e.selectedCameraId), n = e.cameras[(t + 1) % e.cameras.length];
    e.selectedCameraId = n.id, e.isMacroMode = !!(e.macroCameraId && n.id === e.macroCameraId), H(`📷 ${n.label || "Camera"}`, "info", 1800), e.isScanning && (await T(), await ue());
  }
  async function ze(t) {
    if (e.maxZoom > 1 || e.minZoom < 1) {
      const n = Math.max(e.minZoom, Math.min(t, e.maxZoom));
      e.currentZoom = n, e.digitalZoomFallback = 1, d(), await te({ zoom: n });
    } else
      e.currentZoom = t, e.digitalZoomFallback = t, d();
  }
  async function We(t) {
    if (!t) return !1;
    e.errorMessage = "", d();
    const n = URL.createObjectURL(t);
    try {
      const a = new Image();
      a.src = n, await new Promise((h, g) => {
        a.onload = h, a.onerror = g;
      });
      const r = document.createElement("canvas"), l = r.getContext("2d", { willReadFrequently: !0 }), i = Math.max(a.width, a.height), u = i > 1800 ? [1600, Math.min(i, 3e3)] : [i];
      for (let h = 0; h < u.length; h++) {
        const g = Math.min(1, u[h] / i), y = Math.max(1, Math.round(a.width * g)), A = Math.max(1, Math.round(a.height * g));
        r.width = y, r.height = A, l.drawImage(a, 0, 0, y, A);
        const k = l.getImageData(0, 0, y, A), S = await ke(k, Oe);
        if (S && S.length > 0 && S[0].text)
          return le(S[0].text, { format: "QR_CODE" }, { source: "file", bypassCooldown: !0 });
        if (c || (c = await Ze()), c)
          try {
            const p = await c.detect(r);
            if (p && p.length > 0 && p[0].rawValue)
              return le(p[0].rawValue, { format: "QR_CODE" }, { source: "file", bypassCooldown: !0 });
          } catch (p) {
          }
      }
      return z(
        { name: "QrNotFoundError" },
        o.lang === "el" ? "Δεν εντοπίστηκε έγκυρος κωδικός QR στην εικόνα." : "Could not detect a valid QR code in this image."
      ), !1;
    } catch (a) {
      return z(
        { name: "ImageDecodeError" },
        o.lang === "el" ? "Αποτυχία ανάγνωσης του αρχείου εικόνας." : "Failed to decode the selected image file."
      ), !1;
    } finally {
      URL.revokeObjectURL(n);
    }
  }
  function Ne(t = {}) {
    t.wasmPath && t.wasmPath !== o.wasmPath && De(t.wasmPath), Object.assign(o, t);
  }
  function je(t) {
    s = t;
  }
  function Ce() {
    w || typeof document == "undefined" || (document.visibilityState === "hidden" ? (e.isScanning || e.isInitializing) && (E = !0, R = e.isScanPaused, T({ internalSuspend: !0 })) : document.visibilityState === "visible" && (E ? ee(R) : e.isScanning && !V() && Z()));
  }
  function be() {
    w || (e.isScanning || e.isInitializing) && (E = !0, R = e.isScanPaused, T({ internalSuspend: !0 }));
  }
  function ne() {
    w || typeof document != "undefined" && document.visibilityState === "hidden" || (E ? ee(R) : e.isScanning && !V() ? Z() : e.isScanning && s && s.paused && !e.isScanPaused && s.play().catch(() => {
    }));
  }
  typeof document != "undefined" && document.addEventListener && document.addEventListener("visibilitychange", Ce), typeof window != "undefined" && window.addEventListener && (window.addEventListener("pagehide", be), window.addEventListener("pageshow", ne), window.addEventListener("focus", ne));
  async function qe() {
    w = !0, typeof document != "undefined" && document.removeEventListener && document.removeEventListener("visibilitychange", Ce), typeof window != "undefined" && window.removeEventListener && (window.removeEventListener("pagehide", be), window.removeEventListener("pageshow", ne), window.removeEventListener("focus", ne)), await T(), m && typeof m.close == "function" && (m.close().catch(() => {
    }), m = null);
  }
  return {
    getState: () => ({ ...e }),
    attachVideo: je,
    updateConfig: Ne,
    startScanning: ue,
    stopScanning: T,
    pauseScanning: de,
    resumeScanning: Ae,
    resetDedupe: J,
    toggleTorch: Ue,
    cycleCamera: He,
    applyZoom: ze,
    triggerActiveRefocus: ce,
    decodeImageFile: We,
    clearError: Fe,
    destroy: qe
  };
}
export {
  Oe as Z,
  Ze as a,
  it as b,
  De as c,
  Le as f
};
