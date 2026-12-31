const TODAY = new Date().toISOString().slice(0, 10);
const STORAGE_KEY = "jajanku_multifile_nol_v1";
const MAX_KLIK_HARIAN = 3;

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
  klikHarian: { date: TODAY, count: 0 },
  logs: []
};

let baseConfig = JSON.parse(JSON.stringify(FALLBACK_CONFIG));
let state = JSON.parse(JSON.stringify(FALLBACK_CONFIG));
let activeMenu = "beranda";

function formatRp(amount) {
  if (state.hidden) return "Rp ••••••";
  return "Rp " + Math.max(0, Math.round(Number(amount || 0))).toLocaleString("id-ID");
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getKlikHariIni() {
  if (!state.klikHarian || state.klikHarian.date !== TODAY) {
    state.klikHarian = { date: TODAY, count: 0 };
  }
  return Number(state.klikHarian.count || 0);
}

function switchMenu(menuName) {
  const validMenus = ["beranda", "rekening", "riwayat"];
  activeMenu = validMenus.includes(menuName) ? menuName : "beranda";

  validMenus.forEach((m) => {
    const page = document.getElementById(`page-${m}`);
    const nav = document.getElementById(`nav-${m}`);
    if (page) page.classList.toggle("active", m === activeMenu);
    if (nav) nav.classList.toggle("active", m === activeMenu);
  });
}

function simpanSaldoRekening() {
  const inputEl = document.getElementById("inputSaldoRek");
  if (!inputEl) return;

  const nilai = Number(inputEl.value);
  if (Number.isNaN(nilai) || nilai < 0) return;

  state.saldoRekening = nilai;
  inputEl.value = "";
  saveState();
  renderApp();
}

function simpanPengaturan() {
  const budgetEl = document.getElementById("inputBudgetJajan");
  const targetNomEl = document.getElementById("inputTargetNominal");
  const targetNamaEl = document.getElementById("inputTargetNama");
  const totalJajanEl = document.getElementById("inputTotalJajan");
  const hariIniEl = document.getElementById("inputJajanHariIni");
  const rataHariEl = document.getElementById("inputRataHari");

  let adaPerubahan = false;

  if (budgetEl && budgetEl.value !== "") {
    const valBudget = Number(budgetEl.value);
    if (!Number.isNaN(valBudget) && valBudget >= 0) {
      state.budgetJajan = valBudget;
      adaPerubahan = true;
    }
  }

  if (targetNomEl && targetNomEl.value !== "") {
    const valTarget = Number(targetNomEl.value);
    if (!Number.isNaN(valTarget) && valTarget >= 0) {
      state.targetNominal = valTarget;
      adaPerubahan = true;
    }
  }

  if (targetNamaEl && targetNamaEl.value.trim() !== "") {
    state.targetNama = targetNamaEl.value.trim();
    adaPerubahan = true;
  }

  if (totalJajanEl && totalJajanEl.value !== "") {
    const valTotal = Number(totalJajanEl.value);
    if (!Number.isNaN(valTotal) && valTotal >= 0) {
      state.customTotalJajan = valTotal;
      adaPerubahan = true;
    }
  }

  if (hariIniEl && hariIniEl.value !== "") {
    const valHariIni = Number(hariIniEl.value);
    if (!Number.isNaN(valHariIni) && valHariIni >= 0) {
      state.customHariIni = valHariIni;
      adaPerubahan = true;
    }
  }

  if (rataHariEl && rataHariEl.value !== "") {
    const valRata = Number(rataHariEl.value);
    if (!Number.isNaN(valRata) && valRata >= 0) {
      state.customRataHari = valRata;
      adaPerubahan = true;
    }
  }

  if (!adaPerubahan) return;

  if (budgetEl) budgetEl.value = "";
  if (targetNomEl) targetNomEl.value = "";
  if (targetNamaEl) targetNamaEl.value = "";
  if (totalJajanEl) totalJajanEl.value = "";
  if (hariIniEl) hariIniEl.value = "";
  if (rataHariEl) rataHariEl.value = "";

  saveState();
  renderApp();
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
  const terpakai = getKlikHariIni();
  if (terpakai >= MAX_KLIK_HARIAN) {
    alert(`Batas klik hari ini sudah habis (maksimal ${MAX_KLIK_HARIAN} kali per hari).`);
    return;
  }

  const nominalEl = document.getElementById("nominal");
  const ketEl = document.getElementById("ket");
  const tujuanEl = document.getElementById("tujuanCatat");

  const amount = Number(nominalEl.value);
  const tujuan = tujuanEl ? tujuanEl.value : "utama";
  const labelTujuan = tujuan === "rekening" ? " [Rekening]" : "";
  const note = (ketEl.value.trim() || (type === "jajan" ? "Jajan" : "Nabung")) + labelTujuan;
  if (!amount || amount <= 0) return;

  if (tujuan === "rekening") {
    const saldoSaatIni = Number(state.saldoRekening || 0);
    state.saldoRekening = type === "nabung"
      ? saldoSaatIni + amount
      : Math.max(0, saldoSaatIni - amount);
  } else if (type === "nabung") {
    state.tabungan = Number(state.tabungan || 0) + amount;
  }

  state.klikHarian = {
    date: TODAY,
    count: terpakai + 1
  };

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
  delete state.customTotalJajan;
  delete state.customHariIni;
  delete state.customRataHari;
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

  const jajan = typeof hitungJajan === "function"
    ? hitungJajan(state, TODAY)
    : { sisaJajan: 0, totalJajan: 0, jumlahTransaksi: 0, hariIni: 0, rataHari: 0, tgl: 1, batasAman: 0, sisaHari: 1 };

  const tab = typeof hitungTabungan === "function"
    ? hitungTabungan(state, jajan.sisaJajan)
    : { totalUang: Number(state.tabungan || 0), tabungan: Number(state.tabungan || 0), targetNominal: Number(state.targetNominal || 0), persen: 0, kurang: 0 };

  document.getElementById("totalUang").textContent = formatRp(tab.totalUang);
  document.getElementById("tabunganHero").textContent = formatRp(tab.tabungan);
  document.getElementById("sisaJajan").textContent = formatRp(jajan.sisaJajan);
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

  const totalJajanFinal = state.customTotalJajan !== undefined ? state.customTotalJajan : jajan.totalJajan;
  const hariIniFinal = state.customHariIni !== undefined ? state.customHariIni : jajan.hariIni;
  const rataHariFinal = state.customRataHari !== undefined ? state.customRataHari : jajan.rataHari;

  document.getElementById("totalJajan").textContent = formatRp(totalJajanFinal);
  document.getElementById("jajanHariIni").textContent = formatRp(hariIniFinal);
  document.getElementById("rataHari").textContent = formatRp(rataHariFinal);

  document.getElementById("hariJalan").textContent = `Dari ${jajan.tgl} hari`;
  document.getElementById("batasAman").textContent = formatRp(jajan.batasAman);
  document.getElementById("sisaHariLabel").textContent = `Sisa ${jajan.sisaHari} hari`;

  const targetNomFinal = Number(tab.targetNominal || state.targetNominal || 0);
  const tabunganFinal = Number(tab.tabungan || state.tabungan || 0);
  const persenFinal = targetNomFinal > 0
    ? Math.min(100, Math.round((tabunganFinal / targetNomFinal) * 100))
    : Number(tab.persen || 0);
  const kurangFinal = Math.max(0, targetNomFinal - tabunganFinal);

  document.getElementById("budgetInfo").textContent = `Dari budget ${formatRp(state.budgetJajan)}`;
  document.getElementById("targetVal").textContent = formatRp(targetNomFinal);
  document.getElementById("persenVal").textContent = `${persenFinal}% tercapai`;
  document.getElementById("judulTarget").textContent = `Target: ${state.targetNama || "Target Tabungan"}`;
  document.getElementById("persenBar").textContent = `${persenFinal}%`;
  document.getElementById("barFill").style.width = `${persenFinal}%`;
  document.getElementById("kurangText").textContent =
    targetNomFinal > 0 && kurangFinal === 0 ? "Target tercapai!" : `Kurang ${formatRp(kurangFinal)}`;

  const terpakai = getKlikHariIni();
  const sisaKlik = Math.max(0, MAX_KLIK_HARIAN - terpakai);
  const sisaKlikEl = document.getElementById("sisaKlikLabel");
  if (sisaKlikEl) {
    sisaKlikEl.textContent = `Sisa klik hari ini: ${sisaKlik}/${MAX_KLIK_HARIAN}`;
  }

  const btnJajan = document.getElementById("btnJajan");
  const btnNabung = document.getElementById("btnNabung");
  const habisKlik = sisaKlik <= 0;
  if (btnJajan) btnJajan.disabled = habisKlik;
  if (btnNabung) btnNabung.disabled = habisKlik;

  const saldoRek = Number(state.saldoRekening || 0);
  document.getElementById("saldoRekeningTampil").textContent = formatRp(saldoRek);
  document.getElementById("totalUangRekening").textContent = formatRp(tab.totalUang);
  document.getElementById("tabunganRekening").textContent = formatRp(tab.tabungan);
  document.getElementById("infoSaldoRek").textContent = formatRp(saldoRek);
  document.getElementById("infoTabungan").textContent = formatRp(tab.tabungan);
  document.getElementById("infoSisaJajan").textContent = formatRp(jajan.sisaJajan);

  const listEl = document.getElementById("riwayat");
  if (!state.logs || state.logs.length === 0) {
    listEl.innerHTML = `<div class="empty">Belum ada catatan.</div>`;
  } else {
    listEl.innerHTML = state.logs
      .slice(0, 20)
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
  switchMenu(activeMenu);
}

initApp();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

