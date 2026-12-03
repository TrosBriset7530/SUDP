/* =========================================================
   scan.js – halaman Setor (scan QR timbangan)
   Scan QR -> akun terhubung ke timbangan -> timbangan.html

   Format QR di timbangan:  SMARTPAPER:DP-01
   (kode manual boleh ditulis "DP-01" saja)
   ========================================================= */

const JSQR_URL = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js"; // cadangan untuk browser tanpa BarcodeDetector

const video = $("video");
const statusEl = $("scanStatus");
let stream = null;
let timer = null;
let busy = false;

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
}

/* Ambil kode timbangan dari teks QR / input manual. null = tidak valid */
function parseCode(raw, requirePrefix) {
  const t = String(raw || "").trim();
  const hasPrefix = t.toUpperCase().startsWith(QR_PREFIX);
  if (requirePrefix && !hasPrefix) return null;
  const code = (hasPrefix ? t.slice(QR_PREFIX.length) : t).trim().toUpperCase();
  return /^[A-Z0-9][A-Z0-9_-]{1,29}$/.test(code) ? code : null;
}

function connect(code) {
  stopCamera();
  if (!connectScale(code)) {
    setStatus("Gagal menghubungkan. Pastikan penyimpanan browser tidak diblokir.", true);
    return;
  }
  location.href = "timbangan.html";
}

/* ---------- Kamera ---------- */
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function makeDecoder() {
  if ("BarcodeDetector" in window) {
    try {
      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      return async () => {
        const found = await detector.detect(video);
        return found[0] ? found[0].rawValue : null;
      };
    } catch { /* format tidak didukung -> pakai jsQR */ }
  }
  try { await loadScript(JSQR_URL); } catch { return null; }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  return () => {
    const w = video.videoWidth, h = video.videoHeight;
    if (!w || !h) return null;
    const scale = Math.min(1, 640 / w);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const res = window.jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
    return res ? res.data : null;
  };
}

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return setStatus("Kamera tidak tersedia. Gunakan kode manual.", true);
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
  } catch {
    return setStatus("Izin kamera ditolak. Gunakan kode manual.", true);
  }
  video.srcObject = stream;
  video.hidden = false;
  try { await video.play(); } catch { /* abaikan */ }
  setStatus("Menunggu pemindaian…");

  const decode = await makeDecoder();
  if (!decode) return setStatus("Pemindai QR tidak didukung. Gunakan kode manual.", true);

  timer = setInterval(async () => {
    if (busy || video.readyState < 2) return;
    busy = true;
    try {
      const raw = await decode();
      if (raw) {
        const code = parseCode(raw, true);
        if (code) connect(code);
        else setStatus("QR ini bukan milik timbangan SmartPaper.", true);
      }
    } catch { /* abaikan error per frame */ }
    busy = false;
  }, 350);
}

function stopCamera() {
  clearInterval(timer);
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  video.hidden = true;
}
window.addEventListener("pagehide", stopCamera);

/* ---------- Kode manual ---------- */
const dialog = $("manualDialog");
const manualError = $("manualError");

$("btnManual").addEventListener("click", () => {
  manualError.hidden = true;
  $("manualCode").value = "";
  dialog.showModal();
  $("manualCode").focus();
});
$("manualCancel").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

$("manualForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const code = parseCode($("manualCode").value, false);
  if (!code) {
    manualError.textContent = "Kode tidak valid. Contoh: DP-01";
    manualError.hidden = false;
    return;
  }
  dialog.close();
  connect(code);
});

/* ---------- Mulai ---------- */
if (getScale()) {
  // Akun masih terhubung ke timbangan -> lanjut ke layar timbangan
  setFlash("Akunmu masih terhubung ke timbangan.");
  location.replace("timbangan.html");
} else {
  startCamera();
}
