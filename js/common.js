/* =========================================================
   common.js – dipakai semua halaman SmartPaper
   Dimuat di <head> supaya pengecekan login jalan sebelum halaman tampil.

   Atribut pada tag <script>:
     data-auth="required"  -> wajib login (kalau belum, ke login.html)
     data-auth="guest"     -> halaman tamu (kalau sudah login, ke index.html)

   Semua data disimpan di localStorage (tanpa database / server).
   PROTOTIPE SAJA: ini bukan sistem keamanan yang sebenarnya.
   ========================================================= */
"use strict";

/* ---------- Konfigurasi ---------- */
const KEYS = {
  users: "smartpaper_users",       // { [email]: { name, nim, email, passHash } }
  session: "smartpaper_session",   // { email, ts }   <- sesi login aplikasi
  scale: "smartpaper_scale",       // { code, email, since } <- akun yang terhubung ke timbangan
  flash: "smartpaper_flash",       // pesan toast sekali tampil (sessionStorage)
  data: (email) => "smartpaper_data_" + email // { deposits: [], redeemed: [] }
};
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // sesi berlaku 7 hari
const MILESTONES = [5, 15, 30];                  // kg
const QR_PREFIX = "SMARTPAPER:";
const DROP_POINT_NAME = "Drop Point Kampus";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/* ---------- localStorage aman (tidak error di mode privat) ---------- */
function readJSON(key, fallback = null, store = localStorage) {
  try {
    const raw = store.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function writeJSON(key, value, store = localStorage) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
function removeKey(key, store = localStorage) {
  try { store.removeItem(key); } catch { /* abaikan */ }
}

/* ---------- Akun & sesi ---------- */
const normEmail = (e) => String(e || "").trim().toLowerCase();

async function hashPassword(pw) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("smartpaper:" + pw));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return "plain:" + pw; // cadangan bila browser tidak mendukung crypto.subtle
}

function getUsers() { return readJSON(KEYS.users, {}); }
function getUser(email) { return getUsers()[normEmail(email)] || null; }
function saveUser(user) {
  const users = getUsers();
  users[normEmail(user.email)] = user;
  return writeJSON(KEYS.users, users);
}

function getSession() {
  const s = readJSON(KEYS.session, null);
  if (!s) return null;
  if (Date.now() - s.ts > SESSION_TTL_MS || !getUser(s.email)) {
    removeKey(KEYS.session);
    return null;
  }
  return s;
}
function currentUser() {
  const s = getSession();
  return s ? getUser(s.email) : null;
}
function startSession(email) {
  return writeJSON(KEYS.session, { email: normEmail(email), ts: Date.now() });
}
function logout() {
  removeKey(KEYS.session);
  location.href = "login.html";
}

/* Pengecekan akses halaman – jalan langsung saat file dimuat */
(function guard() {
  const mode = document.currentScript && document.currentScript.dataset.auth;
  if (mode === "required" && !getSession()) location.replace("login.html");
  if (mode === "guest" && getSession()) location.replace("index.html");
})();

/* ---------- Data setoran per akun ---------- */
function getData(email) {
  const d = readJSON(KEYS.data(email), null) || {};
  return { deposits: d.deposits || [], redeemed: d.redeemed || [] };
}
function saveData(email, data) { return writeJSON(KEYS.data(email), data); }

const round1 = (n) => Math.round(n * 10) / 10;
const totalKg = (data) => round1(data.deposits.reduce((sum, d) => sum + d.kg, 0));

function addDeposit(email, kg) {
  const data = getData(email);
  const before = totalKg(data);
  data.deposits.push({ id: Date.now(), place: DROP_POINT_NAME, kg: round1(kg), ts: Date.now() });
  saveData(email, data);
  const after = totalKg(data);
  const reached = MILESTONES.filter((m) => before < m && after >= m);
  return { before, after, reached };
}

/* Voucher: tiap milestone = 1 voucher */
function voucherStatus(data) {
  const total = totalKg(data);
  return MILESTONES.map((m) => {
    const redeemed = data.redeemed.find((r) => r.milestone === m) || null;
    return { milestone: m, reached: total >= m, redeemed, remaining: round1(Math.max(0, m - total)) };
  });
}
function readyVoucherCount(data) {
  return voucherStatus(data).filter((v) => v.reached && !v.redeemed).length;
}
function redeemVoucher(email, milestone) {
  const data = getData(email);
  const v = voucherStatus(data).find((x) => x.milestone === milestone);
  if (!v || !v.reached || v.redeemed) return null;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const entry = { milestone, code: `SP-${milestone}KG-${rand}`, ts: Date.now() };
  data.redeemed.push(entry);
  saveData(email, data);
  return entry;
}

/* ---------- Koneksi akun ke timbangan ---------- */
function getScale() {
  const s = readJSON(KEYS.scale, null);
  const sess = getSession();
  return s && sess && s.email === sess.email ? s : null;
}
function connectScale(code) {
  const sess = getSession();
  if (!sess) return false;
  return writeJSON(KEYS.scale, { code, email: sess.email, since: Date.now() });
}
function disconnectScale() { removeKey(KEYS.scale); }

/* ---------- Format tampilan ---------- */
const fmtKg = (n) => round1(n).toFixed(1).replace(".", ",");
function fmtDate(ts) {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (id) => document.getElementById(id);

/* ---------- Ikon (SVG inline, warna mengikuti currentColor) ---------- */
const ICONS = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
  box: '<path d="M3.5 8 12 4l8.5 4v8.5L12 20.5l-8.5-4z"/><path d="m3.5 8 8.5 4 8.5-4"/><path d="M12 12v8.5"/>',
  gift: '<rect x="3.5" y="9" width="17" height="11" rx="1.5"/><path d="M12 9v11M3.5 13.5h17"/><path d="M12 9C9.8 9 7.5 8.2 7.5 6.5S9.6 4.2 12 9zm0 0c2.2 0 4.5-.8 4.5-2.5S14.4 4.2 12 9z"/>',
  building: '<path d="M5 20V8.5L12 4l7 4.5V20"/><path d="M3 20h18"/><path d="M9 11h1.5M13.5 11H15M9 14.5h1.5M13.5 14.5H15M10.5 20v-3h3v3"/>',
  weight: '<path d="M7.5 8h9l2.2 11.5H5.3z"/><path d="M9.5 8a2.5 2.5 0 0 1 5 0"/><path d="M12 17.2c-1.8 0-2.8-.9-2.8-2.7 1.8 0 2.8.9 2.8 2.7zm0 0c1.8 0 2.8-.9 2.8-2.7-1.8 0-2.8.9-2.8 2.7z"/>',
  clipboard: '<rect x="5.5" y="5" width="13" height="16" rx="2"/><path d="M9 5V4h6v1M8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
  ticket: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M9.5 7v10" stroke-dasharray="2 2.2"/>',
  ticketLock: '<path d="M4 7h16v3a2 2 0 0 0 0 4v1M4 7v3a2 2 0 0 1 0 4v3h8"/><path d="M9.5 7v10" stroke-dasharray="2 2.2"/><rect x="14" y="15" width="7" height="5.5" rx="1.2" fill="currentColor"/><path d="M15.6 15v-1.4a1.9 1.9 0 0 1 3.8 0V15"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>'
};
function icon(name, size = 24) {
  return `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

/* ---------- Toast & pesan antar-halaman ---------- */
function toast(msg) {
  let t = $("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.className = "toast";
    t.setAttribute("role", "status");
    (document.querySelector(".app") || document.body).appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 3000);
}
function setFlash(msg) { try { sessionStorage.setItem(KEYS.flash, msg); } catch { /* abaikan */ } }

/* ---------- Navigasi bawah (Beranda / Setor / Hadiah) ---------- */
function renderNav() {
  const nav = $("nav");
  if (!nav) return;
  const active = nav.dataset.active;
  const items = [
    { id: "home", href: "index.html", label: "Beranda", ico: "home" },
    { id: "setor", href: "scan.html", label: "Setor", ico: "box" },
    { id: "hadiah", href: "hadiah.html", label: "Hadiah", ico: "gift" }
  ];
  nav.className = "nav";
  nav.setAttribute("aria-label", "Navigasi utama");
  nav.innerHTML = items.map((i) =>
    `<a class="nav-item${i.id === active ? " active" : ""}" href="${i.href}"${i.id === active ? ' aria-current="page"' : ""}>${icon(i.ico, 26)}<span>${i.label}</span></a>`
  ).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  renderNav();
  try {
    const flash = sessionStorage.getItem(KEYS.flash);
    if (flash) {
      sessionStorage.removeItem(KEYS.flash);
      toast(flash);
    }
  } catch { /* abaikan */ }
});
