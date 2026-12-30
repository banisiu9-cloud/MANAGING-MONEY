const TODAY = new Date().toISOString().slice(0, 10);
const STORAGE_KEY = "jajanku_multifile_nol_v1";

const FALLBACK_CONFIG = {
  namaApp: "JajanKu",
  badgeApp: "Uang Jajan",
  hidden: false,
  dark: false,
  budgetJajan: 0,
  tabungan: 0,
  targetNama: "Target Tabungan",
  targetNominal: 0,
  logs: []
};

let baseConfig = JSON.parse(JSON.stringify(FALLBACK_CONFIG));
let state = JSON.parse(JSON.stringify(FALLBACK_CONFIG));

function formatRp(amount) {
  if (state.hidden) return "Rp ••••••";
  return "Rp " + Math.max(0, Math.round(Number(amount || 0))).toLocaleString("id-ID");
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toggleHide() {
  state.hidden = !state.hidden;
  saveState();
  renderApp();
}

function toggleTheme() {
  state.dark = !state.dark;
  saveState();
  renderApp();
}

function addEntry(type) {
  const nominalEl = document.getElementById("nominal");
  const ketEl = document.getElementById("ket");

  const amount = Number(nominalEl.value);
  const note = ketEl.value.trim() || (type === "jajan" ? "Jajan" : "Nabung");
  if (!amount || amount <= 0) return;

  if (type === "nabung") {
    state.tabungan = Number(state.tabungan || 0) + amount;
  }

  state.logs.unshift({
    id: Date.now(),
    type,
    amount,
    note,
    date: TODAY
  });

  nominalEl.value = "";
  ketEl.value = "";
  saveState();
  renderApp();
}

function resetKeConfig() {
  if (!confirm("Kembalikan semua data sesuai config.json?")) return;
  state = JSON.parse(JSON.stringify(baseConfig));
  saveState();
  renderApp();
}

function clearLogs() {
  if (!confirm("Hapus semua riwayat transaksi?")) return;
  state.logs = [];
  saveState();
  renderApp();
}

function renderApp() {
  document.body.classList.toggle("dark", Boolean(state.dark));

  const namaApp = state.namaApp || "JajanKu";
  const badgeApp = state.badgeApp || "Uang Jajan";
  document.title = namaApp;
  document.getElementById("judulApp").textContent = namaApp;
  document.getElementById("logoHuruf").textContent = namaApp.charAt(0).toUpperCase() || "J";
  document.getElementById("badgeApp").textContent = badgeApp;

  const jajan = hitungJajan(state, TODAY);
  const tab = hitungTabungan(state, jajan.sisaJajan);

  document.getElementById("totalUang").textContent = formatRp(tab.totalUang);
  document.getElementById("tabunganHero").textContent = formatRp(tab.tabungan);
  document.getElementById("sisaJajan").textContent = formatRp(jajan.sisaJajan);
  document.getElementById("budgetInfo").textContent = `Dari budget ${formatRp(state.budgetJajan)}`;
  document.getElementById("totalJajan").textContent = formatRp(jajan.totalJajan);
  document.getElementById("jmlJajan").textContent = `${jajan.jumlahTransaksi} transaksi`;
  document.getElementById("jajanHariIni").textContent = formatRp(jajan.hariIni);

  const now = new Date();
  document.getElementById("tglLabel").textContent = now.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  document.getElementById("rataHari").textContent = formatRp(jajan.rataHari);
  document.getElementById("hariJalan").textContent = `Dari ${jajan.tgl} hari`;
  document.getElementById("targetVal").textContent = formatRp(tab.targetNominal);
  document.getElementById("persenVal").textContent = `${tab.persen}% tercapai`;
  document.getElementById("batasAman").textContent = formatRp(jajan.batasAman);
  document.getElementById("sisaHariLabel").textContent = `Sisa ${jajan.sisaHari} hari`;

  document.getElementById("judulTarget").textContent = `Target: ${state.targetNama || "Target Tabungan"}`;
  document.getElementById("persenBar").textContent = `${tab.persen}%`;
  document.getElementById("barFill").style.width = `${tab.persen}%`;
  document.getElementById("kurangText").textContent =
    tab.targetNominal > 0 && tab.kurang === 0 ? "Target tercapai!" : `Kurang ${formatRp(tab.kurang)}`;

  const listEl = document.getElementById("riwayat");
  if (!state.logs || state.logs.length === 0) {
    listEl.innerHTML = `<div class="empty">Belum ada catatan.</div>`;
  } else {
    listEl.innerHTML = state.logs
      .slice(0, 10)
      .map(
        (l) => `
        <div class="log">
          <div>
            <div style="font-weight:600;">${l.note}</div>
            <div style="font-size:11px; color:var(--muted);">${l.date}</div>
          </div>
          <div class="${l.type === "nabung" ? "green" : "red"}" style="font-weight:700;">
            ${l.type === "nabung" ? "+" : "-"} ${formatRp(l.amount)}
          </div>
        </div>
      `
      )
      .join("");
  }
}

async function initApp() {
  try {
    const res = await fetch("./config.json", { cache: "no-store" });
    if (res.ok) {
      const cfg = await res.json();
      baseConfig = { ...FALLBACK_CONFIG, ...cfg };
    }
  } catch (_) {}

  const saved = localStorage.getItem(STORAGE_KEY);
  state = saved ? { ...baseConfig, ...JSON.parse(saved) } : JSON.parse(JSON.stringify(baseConfig));
  renderApp();
}

initApp();
const TODAY = new Date().toISOString().slice(0, 10);
const STORAGE_KEY = "jajanku_multifile_nol_v1";

const FALLBACK_CONFIG = {
  namaApp: "JajanKu",
  badgeApp: "Uang Jajan",
  hidden: false,
  dark: false,
  budgetJajan: 0,
  tabungan: 0,
  saldoRekening: 0,
  targetNama: "Target Tabungan",
  targetNominal: 0,
  logs: []
};

let baseConfig = JSON.parse(JSON.stringify(FALLBACK_CONFIG));
let state = JSON.parse(JSON.stringify(FALLBACK_CONFIG));
let saldoTerbuka = false;

function formatRp(amount) {
  if (state.hidden) return "Rp ••••••";
  return "Rp " + Math.max(0, Math.round(Number(amount || 0))).toLocaleString("id-ID");
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toggleHide() {
  state.hidden = !state.hidden;
  saveState();
  renderApp();
}

function toggleTheme() {
  state.dark = !state.dark;
  saveState();
  renderApp();
}

function renderDetailRekening(jajan, tab) {
  const detailEl = document.getElementById("rekeningDetail");
  if (!detailEl) return;

  const saldoRek = Number(state.saldoRekening || 0) > 0
    ? Number(state.saldoRekening)
    : tab.totalUang;

  detailEl.innerHTML = `
    <div><strong>Saldo Rekening:</strong> ${formatRp(saldoRek)}</div>
    <div><strong>Tabungan:</strong> ${formatRp(tab.tabungan)}</div>
    <div><strong>Sisa Jajan:</strong> ${formatRp(jajan.sisaJajan)}</div>
  `;
  detailEl.classList.toggle("show", saldoTerbuka);
}

function toggleSaldoRekening() {
  saldoTerbuka = !saldoTerbuka;
  const jajan = hitungJajan(state, TODAY);
  const tab = hitungTabungan(state, jajan.sisaJajan);
  renderDetailRekening(jajan, tab);
}

function addEntry(type) {
  const nominalEl = document.getElementById("nominal");
  const ketEl = document.getElementById("ket");

  const amount = Number(nominalEl.value);
  const note = ketEl.value.trim() || (type === "jajan" ? "Jajan" : "Nabung");
  if (!amount || amount <= 0) return;

  if (type === "nabung") {
    state.tabungan = Number(state.tabungan || 0) + amount;
  }

  state.logs.unshift({
    id: Date.now(),
    type,
    amount,
    note,
    date: TODAY
  });

  nominalEl.value = "";
  ketEl.value = "";
  saveState();
  renderApp();
}

function resetKeConfig() {
  if (!confirm("Kembalikan semua data sesuai config.json?")) return;
  state = JSON.parse(JSON.stringify(baseConfig));
  saveState();
  renderApp();
}

function clearLogs() {
  if (!confirm("Hapus semua riwayat transaksi?")) return;
  state.logs = [];
  saveState();
  renderApp();
}

function renderApp() {
  document.body.classList.toggle("dark", Boolean(state.dark));

  const namaApp = state.namaApp || "JajanKu";
  const badgeApp = state.badgeApp || "Uang Jajan";
  document.title = namaApp;
  document.getElementById("judulApp").textContent = namaApp;
  document.getElementById("logoHuruf").textContent = namaApp.charAt(0).toUpperCase() || "J";
  document.getElementById("badgeApp").textContent = badgeApp;

  const jajan = hitungJajan(state, TODAY);
  const tab = hitungTabungan(state, jajan.sisaJajan);

  document.getElementById("totalUang").textContent = formatRp(tab.totalUang);
  document.getElementById("tabunganHero").textContent = formatRp(tab.tabungan);
  document.getElementById("sisaJajan").textContent = formatRp(jajan.sisaJajan);
  document.getElementById("budgetInfo").textContent = `Dari budget ${formatRp(state.budgetJajan)}`;
  document.getElementById("totalJajan").textContent = formatRp(jajan.totalJajan);
  document.getElementById("jmlJajan").textContent = `${jajan.jumlahTransaksi} transaksi`;
  document.getElementById("jajanHariIni").textContent = formatRp(jajan.hariIni);

  const now = new Date();
  document.getElementById("tglLabel").textContent = now.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  document.getElementById("rataHari").textContent = formatRp(jajan.rataHari);
  document.getElementById("hariJalan").textContent = `Dari ${jajan.tgl} hari`;
  document.getElementById("targetVal").textContent = formatRp(tab.targetNominal);
  document.getElementById("persenVal").textContent = `${tab.persen}% tercapai`;
  document.getElementById("batasAman").textContent = formatRp(jajan.batasAman);
  document.getElementById("sisaHariLabel").textContent = `Sisa ${jajan.sisaHari} hari`;

  document.getElementById("judulTarget").textContent = `Target: ${state.targetNama || "Target Tabungan"}`;
  document.getElementById("persenBar").textContent = `${tab.persen}%`;
  document.getElementById("barFill").style.width = `${tab.persen}%`;
  document.getElementById("kurangText").textContent =
    tab.targetNominal > 0 && tab.kurang === 0 ? "Target tercapai!" : `Kurang ${formatRp(tab.kurang)}`;

  renderDetailRekening(jajan, tab);

  const listEl = document.getElementById("riwayat");
  if (!state.logs || state.logs.length === 0) {
    listEl.innerHTML = `<div class="empty">Belum ada catatan.</div>`;
  } else {
    listEl.innerHTML = state.logs
      .slice(0, 10)
      .map(
        (l) => `
        <div class="log">
          <div>
            <div style="font-weight:600;">${l.note}</div>
            <div style="font-size:11px; color:var(--muted);">${l.date}</div>
          </div>
          <div class="${l.type === "nabung" ? "green" : "red"}" style="font-weight:700;">
            ${l.type === "nabung" ? "+" : "-"} ${formatRp(l.amount)}
          </div>
        </div>
      `
      )
      .join("");
  }
}

async function initApp() {
  try {
    const res = await fetch("./config.json", { cache: "no-store" });
    if (res.ok) {
      const cfg = await res.json();
      baseConfig = { ...FALLBACK_CONFIG, ...cfg };
    }
  } catch (_) {}

  const saved = localStorage.getItem(STORAGE_KEY);
  state = saved ? { ...baseConfig, ...JSON.parse(saved) } : JSON.parse(JSON.stringify(baseConfig));

  const tabunganBtn = document.getElementById("tabunganBtn");
  if (tabunganBtn) {
    tabunganBtn.addEventListener("click", toggleSaldoRekening);
  }

  renderApp();
}

initApp();

