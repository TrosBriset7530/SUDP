/* home.js – Beranda */

const user = currentUser();
const data = getData(user.email);
const total = totalKg(data);

$("firstName").textContent = user.name.split(" ")[0];
$("avatarBtn").textContent = user.name.charAt(0).toUpperCase();

/* Kartu hijau: total + progres menuju milestone berikutnya */
const next = MILESTONES.find((m) => m > total);
const pct = next ? Math.min(100, Math.round((total / next) * 100)) : 100;
$("totalKg").textContent = fmtKg(total);
$("progressPct").textContent = pct + "%";
$("milestoneText").textContent = next
  ? `${fmtKg(next - total)} kg lagi menuju milestone ${next} kg`
  : "Semua milestone sudah tercapai";
requestAnimationFrame(() => requestAnimationFrame(() => { $("progressFill").style.width = pct + "%"; }));

/* Statistik */
$("depositCount").textContent = data.deposits.length + "x";
$("voucherReady").textContent = readyVoucherCount(data);

/* Riwayat: 3 setoran terbaru */
const latest = [...data.deposits].sort((a, b) => b.ts - a.ts).slice(0, 3);
$("historyList").innerHTML = latest.length
  ? latest.map((d) => `
      <li>
        <span class="circle">${icon("building", 24)}</span>
        <div class="name">${esc(d.place)}<div class="date">${fmtDate(d.ts)}</div></div>
        <span class="amount">+${fmtKg(d.kg)} kg</span>
      </li>`).join("")
  : '<li class="empty">Belum ada setoran.</li>';
