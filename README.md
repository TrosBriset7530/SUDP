# SmartPaper – Prototype

Prototype web app untuk menyetor kertas bekas ke drop point kampus.
Mahasiswa scan QR di timbangan, kertas ditimbang, beratnya tercatat di akun, lalu
bisa ditukar voucher belanja saat mencapai milestone.

Hanya HTML + CSS + JavaScript biasa (tanpa build tool, tanpa backend).
Semua data disimpan di **localStorage** browser.

## Menjalankan

**Lokal** – buka lewat server statis (kamera butuh `localhost` atau HTTPS):

```bash
python -m http.server 8000
# buka http://localhost:8000
```

**GitHub Pages** – push semua file ke repo, lalu:
`Settings → Pages → Branch: main / (root) → Save`.
Alamatnya `https://<username>.github.io/<nama-repo>/`.
Semua path di proyek ini relatif, jadi tidak perlu diubah walau repo ada di subfolder.

## Halaman

| File | Isi |
|---|---|
| `login.html` | Masuk / daftar akun baru, sesi disimpan di localStorage |
| `index.html` | Beranda: total kertas, progres milestone, riwayat setoran |
| `scan.html` | Setor: scan QR timbangan atau kode manual |
| `timbangan.html` | Timbangan Drop Point (Mode Admin): berat terbaca, simpan ke akun, logout |
| `hadiah.html` | Voucher per milestone (5 / 15 / 30 kg), tukar dan lihat kode |
| `profil.html` | Profil, ringkasan statistik, keluar |

```
css/style.css          gaya + palet warna
js/common.js           storage, sesi login, helper, navigasi bawah
js/<halaman>.js        logika tiap halaman
assets/logo.svg        logo
```

## Alur demo

1. Buka `login.html`, masuk dengan **demo@student.upj.ac.id / demo123**
   (berisi data contoh: 12,4 kg, 6 setoran, 1 voucher siap tukar), atau daftar akun baru.
2. Tab **Setor** → scan QR timbangan, atau tekan **Masukkan kode manual** dan ketik `DP-01`.
3. Layar **Timbangan Drop Point** muncul. Berat terbaca (simulasi), tekan **Simpan ke akun**.
4. Tekan **Logout akun dari timbangan** → kembali ke Beranda dengan data terbaru.
5. Tab **Hadiah** → tukar voucher yang sudah tercapai.

### QR untuk timbangan
Buat QR dengan generator apa pun yang isinya persis:

```
SMARTPAPER:DP-01
```

## Data di localStorage

| Key | Isi |
|---|---|
| `smartpaper_users` | daftar akun (kata sandi di-hash SHA-256) |
| `smartpaper_session` | sesi login `{ email, ts }`, berlaku 7 hari |
| `smartpaper_scale` | akun yang sedang terhubung ke timbangan |
| `smartpaper_data_<email>` | setoran dan voucher yang sudah ditukar |

Reset semua data: DevTools → Application → Local Storage → Clear.

## Catatan

- Ini **prototype**. Login di localStorage tidak aman untuk produksi.
- Berat di timbangan masih simulasi acak (0,5 – 3,5 kg). Penggantinya ada di `startWeighing()`
  pada `js/timbangan.js`.
- Font Inter dimuat dari Google Fonts; tanpa internet otomatis memakai font sistem.
- Scan kamera memakai `BarcodeDetector`; browser yang belum mendukung memakai library
  jsQR dari CDN jsDelivr.
