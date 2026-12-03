/* login.js – halaman Masuk / Daftar
   Sesi disimpan di localStorage (lihat startSession() di common.js). */

const DEMO_EMAIL = "demo@student.upj.ac.id";
const DEMO_PASSWORD = "demo123";

/* Akun demo – isinya sama dengan contoh di desain UI:
   12,4 kg, 6x setoran, 1 voucher siap tukar. */
async function seedDemo() {
  if (getUser(DEMO_EMAIL)) return;
  saveUser({
    name: "Mahasiswa Demo",
    nim: "2021010001",
    email: DEMO_EMAIL,
    passHash: await hashPassword(DEMO_PASSWORD)
  });
  const at = (m, d, h = 10) => new Date(2026, m, d, h, 15).getTime();
  const rows = [
    [7, 28, 1.8], [8, 5, 2.2], [8, 15, 1.5],   // 28 Agu, 5 Sep, 15 Sep
    [8, 24, 3.0], [9, 3, 1.8], [9, 12, 2.1]    // 24 Sep, 3 Okt, 12 Okt
  ];
  saveData(DEMO_EMAIL, {
    deposits: rows.map(([m, d, kg], i) => ({ id: i + 1, place: DROP_POINT_NAME, kg, ts: at(m, d) })),
    redeemed: []
  });
}

let mode = "login"; // "login" | "register"

const form = $("authForm");
const errorEl = $("formError");

function setMode(next) {
  mode = next;
  const reg = mode === "register";
  $("fieldName").hidden = !reg;
  $("fieldNim").hidden = !reg;
  $("btnSubmit").textContent = reg ? "Daftar" : "Masuk";
  $("btnSwitch").textContent = reg ? "Sudah punya akun? Masuk" : "Daftar akun baru";
  $("password").autocomplete = reg ? "new-password" : "current-password";
  showError("");
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = !msg;
}

function setBusy(busy) {
  $("btnSubmit").disabled = busy;
  $("btnSwitch").disabled = busy;
}

/* Tombol mata (tampilkan / sembunyikan kata sandi) */
const pw = $("password");
const eye = $("togglePw");
eye.innerHTML = icon("eye", 24);
eye.addEventListener("click", () => {
  const show = pw.type === "password";
  pw.type = show ? "text" : "password";
  eye.innerHTML = icon(show ? "eyeOff" : "eye", 24);
  eye.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
});

$("btnSwitch").addEventListener("click", () => setMode(mode === "login" ? "register" : "login"));

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  showError("");

  const email = normEmail($("email").value);
  const password = pw.value;
  if (!/^\S+@\S+\.\S+$/.test(email)) return showError("Masukkan email yang valid.");
  if (!password) return showError("Kata sandi wajib diisi.");

  setBusy(true);
  try {
    if (mode === "login") {
      const user = getUser(email);
      if (!user || user.passHash !== (await hashPassword(password))) {
        return showError("Email atau kata sandi salah.");
      }
    } else {
      const name = $("name").value.trim();
      const nim = $("nim").value.trim();
      if (!name) return showError("Nama lengkap wajib diisi.");
      if (!nim) return showError("NIM wajib diisi.");
      if (password.length < 6) return showError("Kata sandi minimal 6 karakter.");
      if (getUser(email)) return showError("Email ini sudah terdaftar. Silakan masuk.");
      if (!saveUser({ name, nim, email, passHash: await hashPassword(password) })) {
        return showError("Gagal menyimpan akun. Pastikan penyimpanan browser tidak diblokir.");
      }
    }

    if (!startSession(email)) return showError("Gagal menyimpan sesi. Pastikan penyimpanan browser tidak diblokir.");
    location.href = "index.html";
  } finally {
    setBusy(false);
  }
});

seedDemo();
