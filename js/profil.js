/* profil.js – Profil pengguna */

const user = currentUser();
const data = getData(user.email);

$("avatar").textContent = user.name.charAt(0).toUpperCase();
$("pName").textContent = user.name;
$("pNim").textContent = user.nim;

const rows = [
  { ico: "weight", label: "Total disetor", value: `${fmtKg(totalKg(data))} kg` },
  { ico: "clipboard", label: "Jumlah setoran", value: `${data.deposits.length}x` },
  { ico: "ticket", label: "Voucher ditukar", value: String(data.redeemed.length) }
];
$("statList").innerHTML = rows.map((r) => `
  <li>
    <span class="circle">${icon(r.ico, 28)}</span>
    <span class="label">${r.label}</span>
    <span class="value">${r.value}</span>
  </li>`).join("");

$("btnLogout").addEventListener("click", logout);
