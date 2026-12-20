import { b as K } from "./scanner-engine-DTjLajU2.js";
import F, { forwardRef as W, useRef as s, useState as $, useEffect as x, useImperativeHandle as _, useMemo as w } from "react";
import { i as oe, p as ie, a as se } from "./parser-C5q_qK6k.js";
const a = F.createElement, ae = W(function(M, E) {
  const {
    autoStart: I = !1,
    urlOnly: g = !0,
    soundOnScan: b = !0,
    vibrateOnScan: p = !0,
    lang: c = "el",
    cooldownMs: f = 2e3,
    stopOnScan: h = !1,
    pauseOnScan: S = !1,
    wasmPath: v = "",
    preventConsecutive: N = !0,
    showLaser: B = !0,
    showActionBar: O = !0,
    fillContainer: z = !1,
    className: X = "",
    onScan: k,
    onInvalidQr: R,
    onError: Z,
    onStatusChange: T,
    onPausedChange: P
  } = M || {}, l = s(null), i = s(null), y = s(null), n = s(null), o = s({ onScan: k, onInvalidQr: R, onError: Z, onStatusChange: T, onPausedChange: P });
  o.current = { onScan: k, onInvalidQr: R, onError: Z, onStatusChange: T, onPausedChange: P };
  const [e, Y] = $({
    isScanning: !1,
    isInitializing: !1,
    isScanPaused: !1,
    isTorchOn: !1,
    hasTorch: !1,
    cameras: [],
    currentZoom: 1,
    minZoom: 1,
    maxZoom: 1,
    digitalZoomFallback: 1,
    scanFlashActive: !1,
    detectedBox: null,
    toast: null,
    errorMessage: ""
  }), [C, Q] = $(null), u = s(null), m = s({ dist: null, zoom: 1 });
  x(() => {
    const t = K({
      urlOnly: g,
      soundOnScan: b,
      vibrateOnScan: p,
      lang: c,
      cooldownMs: f,
      stopOnScan: h,
      pauseOnScan: S,
      wasmPath: v,
      preventConsecutive: N,
      onStateChange: (r) => Y(r),
      onScan: (r) => o.current.onScan && o.current.onScan(r),
      onInvalidQr: (r) => o.current.onInvalidQr && o.current.onInvalidQr(r),
      onError: (r) => o.current.onError && o.current.onError(r),
      onStatusChange: (r) => o.current.onStatusChange && o.current.onStatusChange(r),
      onPausedChange: (r) => o.current.onPausedChange && o.current.onPausedChange(r)
    });
    return n.current = t, l.current && t.attachVideo(l.current), I && t.startScanning(), () => {
      u.current && clearTimeout(u.current), t.destroy(), n.current = null;
    };
  }, []), x(() => {
    n.current && l.current && n.current.attachVideo(l.current);
  }), x(() => {
    n.current && n.current.updateConfig({
      urlOnly: g,
      soundOnScan: b,
      vibrateOnScan: p,
      lang: c,
      cooldownMs: f,
      stopOnScan: h,
      pauseOnScan: S,
      wasmPath: v,
      preventConsecutive: N
    });
  }, [g, b, p, c, f, h, S, v, N]), _(E, () => ({
    startScanning: () => n.current && n.current.startScanning(),
    stopScanning: () => n.current && n.current.stopScanning(),
    pauseScanning: () => n.current && n.current.pauseScanning(),
    resumeScanning: () => n.current && n.current.resumeScanning(),
    resetDedupe: () => n.current && n.current.resetDedupe(),
    toggleTorch: () => n.current && n.current.toggleTorch(),
    cycleCamera: () => n.current && n.current.cycleCamera(),
    triggerFileUpload: () => i.current && i.current.click()
  }));
  const A = w(() => {
    const t = [];
    e.minZoom < 0.95 && t.push({ label: `${Number(e.minZoom.toFixed(1))}x`, val: e.minZoom }), t.push({ label: "1x", val: 1 });
    const r = e.maxZoom > 1 ? e.maxZoom : 3;
    return [1.5, 2, 3].forEach((d) => {
      d <= r + 0.05 && t.push({ label: `${d}x`, val: d });
    }), t;
  }, [e.minZoom, e.maxZoom]), U = w(() => {
    if (e.digitalZoomFallback > 1)
      return {
        transform: `scale(${e.digitalZoomFallback})`,
        transformOrigin: "center center",
        transition: "transform 0.2s ease"
      };
  }, [e.digitalZoomFallback]), V = (t) => {
    if (!e.isScanning) {
      n.current && n.current.startScanning();
      return;
    }
    if (!y.current || !n.current) return;
    const r = y.current.getBoundingClientRect();
    Q({ x: t.clientX - r.left, y: t.clientY - r.top }), u.current && clearTimeout(u.current), u.current = setTimeout(() => Q(null), 900), n.current.triggerActiveRefocus();
  }, D = (t) => {
    !e.isScanning || t.touches.length !== 2 || (m.current = {
      dist: Math.hypot(
        t.touches[0].clientX - t.touches[1].clientX,
        t.touches[0].clientY - t.touches[1].clientY
      ),
      zoom: e.currentZoom
    });
  }, H = (t) => {
    if (!e.isScanning || t.touches.length !== 2 || !m.current.dist || !n.current) return;
    const d = Math.hypot(
      t.touches[0].clientX - t.touches[1].clientX,
      t.touches[0].clientY - t.touches[1].clientY
    ) / m.current.dist, G = e.maxZoom > 1 ? e.maxZoom : 4, J = Math.max(e.minZoom, Math.min(m.current.zoom * d, G));
    n.current.applyZoom(J);
  }, L = (t) => {
    t.touches.length < 2 && (m.current.dist = null);
  }, j = async (t) => {
    const r = t.target.files && t.target.files[0];
    r && n.current && await n.current.decodeImageFile(r), t.target.value = "";
  }, q = [
    "mobicam-react-root",
    z ? "mobicam-fill" : "",
    X || ""
  ].filter(Boolean).join(" ");
  return a(
    "div",
    { className: q },
    a("input", {
      type: "file",
      ref: i,
      accept: "image/*",
      className: "mobicam-hidden-file",
      onChange: j
    }),
    O && a(
      "div",
      { className: "mobicam-action-bar" },
      e.isScanning ? a(
        F.Fragment,
        null,
        e.isScanPaused && a(
          "button",
          {
            type: "button",
            className: "mobicam-btn mobicam-btn-primary",
            onClick: () => n.current && n.current.resumeScanning()
          },
          c === "el" ? "▶ Επόμενο QR" : "▶ Scan Next QR"
        ),
        a(
          "button",
          {
            type: "button",
            className: "mobicam-btn mobicam-btn-danger",
            onClick: () => n.current && n.current.stopScanning()
          },
          c === "el" ? "⏹ Διακοπή" : "⏹ Stop"
        )
      ) : a(
        "button",
        {
          type: "button",
          className: "mobicam-btn mobicam-btn-primary",
          disabled: e.isInitializing,
          onClick: () => n.current && n.current.startScanning()
        },
        e.isInitializing ? c === "el" ? "⏳ Εκκίνηση Κάμερας..." : "⏳ Starting Camera..." : c === "el" ? "▶ Σάρωση QR" : "▶ Scan QR"
      ),
      a(
        "button",
        {
          type: "button",
          className: "mobicam-btn-icon",
          title: c === "el" ? "Σάρωση QR από εικόνα" : "Scan QR from image",
          onClick: () => i.current && i.current.click()
        },
        "📁"
      )
    ),
    a(
      "div",
      {
        ref: y,
        className: `mobicam-viewport${e.isScanning ? "" : " is-idle"}`,
        onClick: V,
        onTouchStart: D,
        onTouchMove: H,
        onTouchEnd: L
      },
      e.toast && a(
        "div",
        { className: `mobicam-toast ${e.toast.type || "info"}` },
        e.toast.message
      ),
      a(
        "div",
        {
          className: "mobicam-video-target",
          style: {
            display: e.isScanning ? "block" : "none",
            ...U || {}
          }
        },
        a("video", {
          ref: l,
          className: "mobicam-video",
          autoPlay: !0,
          playsInline: !0,
          muted: !0
        })
      ),
      C && a("div", {
        className: "mobicam-focus-ring",
        style: { left: `${C.x}px`, top: `${C.y}px` }
      }),
      e.detectedBox && a("div", {
        className: "mobicam-detected-box",
        style: {
          left: `${e.detectedBox.x}px`,
          top: `${e.detectedBox.y}px`,
          width: `${e.detectedBox.w}px`,
          height: `${e.detectedBox.h}px`
        }
      }),
      !e.isScanning && a(
        "div",
        { className: "mobicam-idle" },
        a("div", { className: "mobicam-idle-icon" }, "📷"),
        a(
          "p",
          { className: "mobicam-idle-title" },
          c === "el" ? "Κάμερα QR σε αναμονή" : "QR Camera in standby"
        ),
        a(
          "span",
          { className: "mobicam-idle-sub" },
          c === "el" ? "Πατήστε για ενεργοποίηση κάμερας" : "Tap to start camera"
        )
      ),
      e.isScanning && e.isScanPaused && a(
        "div",
        {
          className: "mobicam-paused",
          onClick: (t) => {
            t.stopPropagation(), n.current && n.current.resumeScanning();
          }
        },
        a(
          "div",
          { className: "mobicam-paused-pill" },
          c === "el" ? "✔ Σαρώθηκε! Πατήστε για επόμενο" : "✔ Scanned! Tap for next"
        )
      ),
      e.isScanning && !e.isScanPaused && a(
        "div",
        { className: "mobicam-viewfinder" },
        a(
          "div",
          { className: "mobicam-reticle" },
          B && a("div", { className: "mobicam-laser" }),
          a("div", { className: "mobicam-corner tl" }),
          a("div", { className: "mobicam-corner tr" }),
          a("div", { className: "mobicam-corner bl" }),
          a("div", { className: "mobicam-corner br" })
        ),
        e.scanFlashActive && a("div", { className: "mobicam-flash" })
      ),
      e.isScanning && a(
        "div",
        { className: "mobicam-floating-controls" },
        a(
          "button",
          {
            type: "button",
            className: "mobicam-float-btn",
            title: c === "el" ? "Σάρωση από εικόνα" : "Scan from image",
            onClick: (t) => {
              t.stopPropagation(), i.current && i.current.click();
            }
          },
          "📁"
        ),
        a(
          "button",
          {
            type: "button",
            className: `mobicam-float-btn${e.isTorchOn ? " active" : ""}`,
            title: c === "el" ? "Φακός" : "Flashlight",
            onClick: (t) => {
              t.stopPropagation(), n.current && n.current.toggleTorch();
            }
          },
          e.isTorchOn ? "🔦" : "💡"
        ),
        e.cameras.length > 1 && a(
          "button",
          {
            type: "button",
            className: "mobicam-float-btn",
            title: c === "el" ? "Εναλλαγή Κάμερας" : "Switch Camera",
            onClick: (t) => {
              t.stopPropagation(), n.current && n.current.cycleCamera();
            }
          },
          "🔄"
        )
      ),
      e.isScanning && a(
        "div",
        { className: "mobicam-zoom-bar" },
        A.map(
          (t) => a(
            "button",
            {
              key: t.val,
              type: "button",
              className: `mobicam-zoom-pill${Math.abs(e.currentZoom - t.val) < 0.15 ? " active" : ""}`,
              onClick: (r) => {
                r.stopPropagation(), n.current && n.current.applyZoom(t.val);
              }
            },
            t.label
          )
        )
      )
    ),
    e.errorMessage && a(
      "div",
      { className: "mobicam-error-banner" },
      a("span", null, `⚠️ ${e.errorMessage}`),
      a(
        "button",
        {
          type: "button",
          style: { background: "none", border: "none", color: "#fca5a5", cursor: "pointer" },
          onClick: () => n.current && n.current.clearError()
        },
        "✕"
      )
    )
  );
});
export {
  ae as QrScanner,
  ae as default,
  oe as isHttpUrl,
  ie as parseQrUrl,
  se as parseScanResult
};
