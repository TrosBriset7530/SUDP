/* hadiah.js – daftar voucher per milestone */

const user = currentUser();
const listEl = $("rewardList");
const dialog = $("rewardDialog");
const body = $("dialogBody");

function render() {
  const data = getData(user.email);
  listEl.innerHTML = voucherStatus(data).map((v) => {
    const state = v.redeemed ? "done" : v.reached ? "ready" : "locked";
    const text = {
      done: "Ditukar",
      ready: "Tercapai",
      locked: `Sisa ${fmtKg(v.remaining)} kg`
    }[state];
    const btn = {
      done: `<button class="btn btn-done" data-action="view" data-ms="${v.milestone}">Lihat kode</button>`,
      ready: `<button class="btn btn-primary" data-action="redeem" data-ms="${v.milestone}">Tukar</button>`,
      locked: '<button class="btn btn-locked" disabled>Terkunci</button>'
    }[state];
    return `
      <article class="card reward${state === "locked" ? " locked" : ""}">
        <div class="reward-tile">${icon(state === "locked" ? "ticketLock" : "ticket", 40)}</div>
        <div class="reward-info">
          <p class="reward-name">Voucher belanja</p>
          <p class="reward-ms"><span>Milestone ${v.milestone} kg</span> <span>– ${text}</span></p>
        </div>
        ${btn}
      </article>`;
  }).join("");
}

function showCode(entry) {
  body.innerHTML = `
    <h2>Voucher berhasil ditukar</h2>
    <p>Voucher belanja milestone ${entry.milestone} kg. Tunjukkan kode ini saat berbelanja (contoh untuk prototipe).</p>
    <div class="voucher-code">${esc(entry.code)}</div>
    <button class="btn btn-primary" data-action="close">Tutup</button>`;
  if (!dialog.open) dialog.showModal();
}

function confirmRedeem(ms) {
  body.innerHTML = `
    <h2>Tukar voucher?</h2>
    <p>Voucher belanja milestone ${ms} kg akan ditukar. Voucher hanya bisa ditukar satu kali.</p>
    <button class="btn btn-primary" data-action="confirm" data-ms="${ms}">Tukar sekarang</button>
    <button class="btn btn-ghost" data-action="close">Batal</button>`;
  dialog.showModal();
}

listEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const ms = Number(btn.dataset.ms);
  if (btn.dataset.action === "redeem") confirmRedeem(ms);
  if (btn.dataset.action === "view") {
    const entry = getData(user.email).redeemed.find((r) => r.milestone === ms);
    if (entry) showCode(entry);
  }
});

body.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  if (btn.dataset.action === "close") dialog.close();
  if (btn.dataset.action === "confirm") {
    const entry = redeemVoucher(user.email, Number(btn.dataset.ms));
    if (entry) {
      render();
      showCode(entry);
    } else {
      dialog.close();
      toast("Voucher belum bisa ditukar.");
    }
  }
});

dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

render();
