/* =========================================================
   timbangan.js – layar Timbangan Drop Point (Mode Admin)
   Muncul setelah QR di-scan. Menampilkan akun yang terhubung dan
   berat terbaca. "Simpan ke akun" menambah setoran ke akun tsb.

   Sensor timbangan di sini hanya SIMULASI (angka acak 0,5 – 3,5 kg).
   Untuk alat sungguhan, ganti startWeighing() dengan data dari alat.
   ========================================================= */

const user = currentUser();
const scale = getScale();

const weightEl = $("weight");
const stateEl = $("weightState");
const saveBtn = $("btnSave");

let timer = null;
let current = 0;   // berat stabil yang siap disimpan
let ready = false;

function showWeight(v) { weightEl.textContent = fmtKg(v); }

/* Simulasi: angka naik lalu stabil di berat acak */
function startWeighing() {
  clearInterval(timer);
  ready = false;
  current = 0;
  saveBtn.disabled = true;
  stateEl.textContent = "Menimbang…";

  const target = round1(0.5 + Math.random() * 3);
  const t0 = performance.now();
  const DURATION = 1800;

  timer = setInterval(() => {
    const t = Math.min(1, (performance.now() - t0) / DURATION);
    if (t >= 1) {
      clearInterval(timer);
      current = target;
      ready = true;
      showWeight(target);
      stateEl.textContent = "Berat stabil – siap disimpan";
      saveBtn.disabled = false;
      return;
    }
    const eased = 1 - Math.pow(1 - t, 3);
    showWeight(Math.max(0, target * eased + (Math.random() - 0.5) * 0.3 * (1 - t)));
  }, 80);
}

function save() {
  if (!ready) return;
  ready = false;
  saveBtn.disabled = true;

  const kg = current;
  const res = addDeposit(user.email, kg);
  let msg = `+${fmtKg(kg)} kg tersimpan. Total ${fmtKg(res.after)} kg.`;
  if (res.reached.length) msg += ` Milestone ${res.reached[res.reached.length - 1]} kg tercapai!`;
  toast(msg);

  current = 0;
  showWeight(0);
  stateEl.textContent = "Tersimpan. Menunggu kertas berikutnya.";
}

function logoutScale() {
  clearInterval(timer);
  disconnectScale();
  setFlash("Akun berhasil keluar dari timbangan.");
  location.href = "index.html";
}

if (!scale) {
  location.replace("scan.html"); // belum scan QR
} else {
  $("accName").textContent = user.name;
  $("accNim").textContent = user.nim;
  saveBtn.addEventListener("click", save);
  $("btnLogout").addEventListener("click", logoutScale);
  $("btnReweigh").addEventListener("click", startWeighing);
  startWeighing();
}
