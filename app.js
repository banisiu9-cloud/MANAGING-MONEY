const TODAY = tglLokal(new Date());
const STORAGE_KEY = "jajanku_multifile_nol_v1";
let editId = null;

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
  logs: [],
  wishlist: [],
  pengingatDismiss: ""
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

function switchMenu(menuName) {
  const validMenus = ["beranda", "rekening", "target", "hitung", "riwayat"];
  activeMenu = validMenus.includes(menuName) ? menuName : "beranda";

  validMenus.forEach((m) => {
    const page = document.getElementById(`page-${m}`);
    const nav = document.getElementById(`nav-${m}`);
    if (page) page.classList.toggle("active", m === activeMenu);
    if (nav) nav.classList.toggle("active", m === activeMenu);
  });
  document.body.classList.toggle("layar-kalk", activeMenu === "hitung");
  const tombolAnimasi = document.getElementById("btnAnimasi");
  if (tombolAnimasi) tombolAnimasi.style.display = activeMenu === "riwayat" ? "" : "none";
  const lencana = document.getElementById("badgeApp");
  if (lencana) lencana.style.display = activeMenu === "riwayat" ? "none" : "";
  const bar = document.querySelector(".bottom-nav");
  if (bar) document.body.style.setProperty("--tinggi-nav", bar.offsetHeight + "px");
  window.scrollTo(0, 0);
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

  if (!adaPerubahan) return;

  if (budgetEl) budgetEl.value = "";
  if (targetNomEl) targetNomEl.value = "";
  if (targetNamaEl) targetNamaEl.value = "";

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
  const nominalEl = document.getElementById("nominal");
  const ketEl = document.getElementById("ket");
  const tujuanEl = document.getElementById("tujuanCatat");

  const amount = Number(nominalEl.value);
  const tujuan = tujuanEl ? tujuanEl.value : "utama";
  const labelTujuan = tujuan === "rekening" ? " [Rekening]" : "";
  const note = (ketEl.value.trim() || (type === "jajan" ? "Jajan" : "Nabung")) + labelTujuan;
  if (!amount || amount <= 0) return;

  const saldoAwal = Number(state.saldoRekening || 0);

  if (tujuan === "rekening") {
    const saldoSaatIni = Number(state.saldoRekening || 0);
    state.saldoRekening = type === "nabung"
      ? saldoSaatIni + amount
      : Math.max(0, saldoSaatIni - amount);
  } else if (type === "nabung") {
    state.tabungan = Number(state.tabungan || 0) + amount;
  }

  state.logs.unshift({
    id: Date.now(),
    type,
    amount,
    note,
    date: TODAY,
    tujuan,
    potong: type === "jajan" && tujuan === "rekening" ? saldoAwal - state.saldoRekening : amount,
    kategori: type === "jajan" ? document.getElementById("kategori").value : ""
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

function pindahSaldo() {
  const input = document.getElementById("nominalPindah");
  const amount = Number(input.value);
  const dari = document.getElementById("arahPindah").value;
  const ke = dari === "tabungan" ? "saldoRekening" : "tabungan";
  if (!(amount > 0)) return;
  if (amount > Number(state[dari] || 0)) {
    alert("Saldo asal tidak cukup.");
    return;
  }
  const log = { id: Date.now(), type: "pindah", amount, dari, ke, note: `${namaBank(dari)} → ${namaBank(ke)}`, date: TODAY };
  terapkanSaldo(log, 1);
  state.logs.unshift(log);
  input.value = "";
  saveState();
  renderApp();
  alert("Saldo sudah dipindah.");
}

const BANK = [
  { id: "tabungan", awal: "Bank Celengan", warna: "linear-gradient(135deg,#1a56b8,#0a2153)" },
  { id: "saldoRekening", awal: "Bank Jajan", warna: "linear-gradient(135deg,#0f6e8c,#0a3550)" }
];

function namaBank(id) {
  return (state.namaBank || {})[id] || BANK.find((b) => b.id === id).awal;
}

function gantiNamaBank(id) {
  const nama = (prompt("Nama bank / dompet:", namaBank(id)) || "").trim().slice(0, 20);
  if (!nama) return;
  state.namaBank = { ...state.namaBank, [id]: nama };
  saveState();
  renderApp();
}

function renderBank() {
  const wadah = document.getElementById("kartuBank");
  if (!wadah) return;
  wadah.innerHTML = BANK.map((b) => `
    <div class="kartu-bank" style="background:${b.warna}; color:#fff; border-radius:18px; padding:16px; margin-bottom:12px; box-shadow:0 8px 20px rgba(0,0,0,.18);">
      <div style="display:flex; justify-content:space-between; align-items:center; font-weight:800;">
        <span>🏦 ${amanHtml(namaBank(b.id))}</span>
        <button onclick="gantiNamaBank('${b.id}')" style="border:none; background:rgba(255,255,255,.18); color:#fff; border-radius:8px; padding:5px 10px; font-size:11px; font-weight:700;">Ganti nama</button>
      </div>
      <div style="width:36px; height:26px; border-radius:6px; background:linear-gradient(135deg,#f5d98b,#c9a14a); margin:14px 0 10px;"></div>
      <div style="font-size:11px; opacity:.8;">${b.id === "tabungan" ? "Tabungan" : "Rekening"}</div>
      <div style="font-size:22px; font-weight:800;">${formatRp(state[b.id])}</div>
    </div>`).join("");
  const pilih = document.getElementById("arahPindah");
  pilih.options[0].text = `${namaBank("tabungan")} → ${namaBank("saldoRekening")}`;
  pilih.options[1].text = `${namaBank("saldoRekening")} → ${namaBank("tabungan")}`;
}

let rumus = "";

// hitung tanpa eval: kurung, %, kali/bagi, lalu tambah/kurang
function hitungRumus(teks) {
  let t = teks.replace(/,/g, ".").replace(/[+\-×÷(.]+$/, "");
  if (!t) return 0;
  const token = t.match(/\d+\.?\d*|\.\d+|[+\-×÷()%]/g) || [];
  let i = 0;
  const nilai = () => {
    const x = token[i++];
    if (x === "-") return -nilai();
    let n;
    if (x === "(") {
      n = jumlah();
      if (token[i] === ")") i++;
    } else n = Number(x);
    return n;
  };
  const faktor = () => {
    let n = nilai();
    let persen = false;
    while (token[i] === "%") { i++; n /= 100; persen = true; }
    return { n, persen };
  };
  const suku = () => {
    let { n, persen } = faktor();
    while (token[i] === "×" || token[i] === "÷" || token[i] === "(") {
      const op = token[i] === "(" ? "×" : token[i++];
      const f = faktor().n;
      n = op === "×" ? n * f : n / f;
      persen = false;
    }
    return { n, persen };
  };
  const jumlah = () => {
    let total = suku().n;
    while (token[i] === "+" || token[i] === "-") {
      const op = token[i++];
      const s = suku();
      const n = s.persen ? total * s.n : s.n;
      total = op === "+" ? total + n : total - n;
    }
    return total;
  };
  return Math.round(jumlah() * 1e8) / 1e8;
}

function angka(n) {
  return Number.isFinite(n) ? n.toLocaleString("id-ID", { maximumFractionDigits: 8 }) : "Tidak bisa";
}

function tekan(k) {
  navigator.vibrate?.(15);
  const akhir = rumus.slice(-1);
  if (k === "AC") rumus = "";
  else if (k === "⌫") rumus = rumus.slice(0, -1);
  else if (k === "=") {
    const h = hitungRumus(rumus);
    if (Number.isFinite(h)) rumus = String(h).includes("e") ? "" : String(h).replace(".", ",");
  } else if (rumus.length >= 60) return;
  else if (k === "( )") {
    const buka = rumus.split("(").length - rumus.split(")").length;
    rumus += buka > 0 && /[\d)%]/.test(akhir) ? ")" : "(";
  } else if ("+-×÷".includes(k)) {
    if (!rumus || akhir === "(") { if (k === "-") rumus += k; }
    else rumus = rumus.replace(/[+\-×÷]+$/, "") + k;
  } else if (k === "%") {
    if (/[\d)%]/.test(akhir)) rumus += k;
  } else if (k === ",") {
    const bagian = rumus.split(/[+\-×÷()%]/).pop();
    if (!bagian.includes(",")) rumus += bagian ? "," : "0,";
  } else rumus += /[)%]/.test(akhir) ? "×" + k : k;
  const h = hitungRumus(rumus);
  document.getElementById("layarRumus").textContent = rumus;
  document.getElementById("layarHasil").textContent = /[+\-×÷%(]/.test(rumus) ? angka(h) : "";
}

function pasangKalkulator() {
  const hal = document.createElement("section");
  hal.className = "menu-page";
  hal.id = "page-hitung";
  const tombol = ["AC", "( )", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "-", "1", "2", "3", "+", "0", ",", "⌫", "="];
  const jenis = (k) => k === "AC" ? "k-ac" : k === "=" ? "k-sama" : ["( )", "%", "÷", "×", "-", "+"].includes(k) ? "k-op" : "k-angka";
  hal.innerHTML = `
    <div class="layar"><div id="layarRumus"></div><div id="layarHasil"></div></div>
    <div class="papan">${tombol.map((k) => `<button class="k ${jenis(k)}" onclick="tekan('${k}')">${k === "-" ? "−" : k}</button>`).join("")}</div>`;
  document.getElementById("page-riwayat").before(hal);

  const nav = document.createElement("button");
  nav.className = "nav-btn";
  nav.id = "nav-hitung";
  nav.innerHTML = "🧮 Kalkulator";
  nav.onclick = () => switchMenu("hitung");
  document.getElementById("nav-riwayat").before(nav);
  const gaya = document.createElement("style");
  gaya.textContent = `
    .bottom-nav-inner{grid-template-columns:repeat(5,1fr);gap:2px;padding:6px 4px}
    .nav-btn{font-size:10px;white-space:nowrap}
    body.layar-kalk{padding-bottom:0;overflow:hidden;background:#131314}
    body.layar-kalk .topbar{display:none}
    body.layar-kalk .bottom-nav{background:#0b0b0c;border-color:#0b0b0c}
    #page-hitung.active{display:flex;flex-direction:column;position:fixed;top:0;left:0;right:0;bottom:var(--tinggi-nav,62px);max-width:480px;margin:0 auto;padding:10px 4px;background:#131314;color:#e3e3e3}
    .layar{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;text-align:right;padding:10px 20px 18px;overflow:hidden;overflow-wrap:anywhere}
    #layarRumus{font-size:44px;line-height:1.2}
    #layarHasil{font-size:28px;color:#9aa0a6;min-height:36px}
    .papan{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(5,1fr);gap:4px;height:62%}
    .papan .k{border:0;border-radius:999px;min-height:0;font-size:32px;cursor:pointer;touch-action:manipulation;transition:border-radius .12s,transform .08s,filter .08s}
    .papan .k:active{transform:scale(.94);border-radius:18px;filter:brightness(1.35)}
    .k-angka{background:#333537;color:#e3e3e3}
    .k-op{background:#004a77;color:#c2e7ff}
    .k-ac{background:#0842a0;color:#d3e3fd}
    .k-sama{background:#6dd58c;color:#0a3818}`;
  document.head.append(gaya);
  document.querySelectorAll(".nav-btn").forEach((b) => (b.innerHTML = b.innerHTML.trim().replace(" ", "<br>")));
}

// saldo utama menghitung naik saat aplikasi dibuka
function animasiSaldo() {
  if (state.hidden || state.animasi === false || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = document.getElementById("totalUang");
  const akhir = Number(el.textContent.replace(/\D/g, ""));
  let mulai;
  const langkah = (t) => {
    mulai ??= t;
    const p = Math.min(1, (t - mulai) / 900);
    if (p < 1) {
      el.textContent = formatRp(akhir * (1 - Math.pow(1 - p, 3)));
      requestAnimationFrame(langkah);
    } else renderApp();
  };
  requestAnimationFrame(langkah);
}

function pasangAnimasi() {
  const gaya = document.createElement("style");
  gaya.textContent = `
    @keyframes masuk { from { opacity: 0; transform: translateX(24px); } }
    @keyframes kilau { from { background-position: -120px 0; } to { background-position: 400px 0; } }
    @keyframes pantul { 0%, 60% { left: -60%; } 100% { left: 140%; } }
    .menu-page.active { animation: masuk .28s ease-out; }
    .bar-fill {
      background-image: linear-gradient(100deg, transparent 30%, rgba(255,255,255,.65) 50%, transparent 70%);
      background-size: 120px 100%;
      background-repeat: no-repeat;
      animation: kilau 2.2s linear infinite;
      transition: width .8s ease;
    }
    .kartu-bank { position: relative; overflow: hidden; }
    .kartu-bank::after {
      content: "";
      position: absolute;
      top: 0;
      bottom: 0;
      left: -60%;
      width: 40%;
      background: linear-gradient(100deg, transparent, rgba(255,255,255,.22), transparent);
      animation: pantul 4s ease-in-out infinite;
      pointer-events: none;
    }
    #splash {
      position: fixed;
      inset: 0;
      z-index: 99;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 18px;
      background: radial-gradient(circle at 50% 40%, #1a56b8, #0a2153 70%);
      color: #fff;
      transition: opacity .35s;
    }
    #splash.hilang { opacity: 0; }
    .s-logo { position: relative; width: 120px; height: 120px; animation: muncul .7s cubic-bezier(.2,1.6,.4,1); }
    .s-logo img { width: 100%; height: 100%; border-radius: 28px; box-shadow: 0 16px 40px rgba(0,0,0,.35); }
    .s-logo span {
      position: absolute;
      inset: -16px;
      border-radius: 50%;
      border: 3px solid transparent;
      border-top-color: #63c7ff;
      border-right-color: #e7b75f;
      animation: putar 1s linear infinite;
    }
    .s-nama { font-size: 28px; font-weight: 800; letter-spacing: 1px; animation: naik .6s .25s ease-out backwards; }
    .s-garis { width: 140px; height: 4px; border-radius: 9px; background: rgba(255,255,255,.2); overflow: hidden; }
    .s-garis i { display: block; height: 100%; background: #e7b75f; animation: isi 1.4s ease-in-out forwards; }
    @keyframes muncul { from { transform: scale(.2) rotate(-25deg); opacity: 0; } }
    @keyframes putar { to { transform: rotate(360deg); } }
    @keyframes naik { from { transform: translateY(20px); opacity: 0; } }
    @keyframes isi { from { width: 0; } to { width: 100%; } }
    body.tanpa-animasi *, body.tanpa-animasi *::after { animation: none !important; transition: none !important; }
    @media (prefers-reduced-motion: reduce) {
      .menu-page.active, .bar-fill, .kartu-bank::after { animation: none; }
    }`;
  document.head.append(gaya);
}

function pasangSplash() {
  let mati = false;
  try { mati = JSON.parse(localStorage.getItem(STORAGE_KEY))?.animasi === false; } catch (_) {}
  if (mati || matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  const layar = document.createElement("div");
  layar.id = "splash";
  layar.innerHTML = `
    <div class="s-logo"><span></span><img src="./bank-192.png" alt="" /></div>
    <div class="s-nama">JajanKu</div>
    <div class="s-garis"><i></i></div>`;
  document.body.append(layar);
  return new Promise((selesai) => setTimeout(() => {
    layar.classList.add("hilang");
    setTimeout(() => { layar.remove(); selesai(); }, 350);
  }, 1500));
}

function pasangTombolAnimasi() {
  const tombol = document.createElement("button");
  tombol.className = "icon-btn";
  tombol.id = "btnAnimasi";
  tombol.style.display = "none";
  tombol.onclick = () => {
    state.animasi = state.animasi === false;
    saveState();
    renderApp();
  };
  document.querySelector(".topbar .icon-btn").parentElement.append(tombol);
}

function renderTombolAnimasi() {
  const mati = state.animasi === false;
  document.body.classList.toggle("tanpa-animasi", mati);
  const tombol = document.getElementById("btnAnimasi");
  if (!tombol) return;
  tombol.textContent = mati ? "🚫" : "✨";
  tombol.title = mati ? "Nyalakan animasi" : "Matikan animasi";
  tombol.setAttribute("aria-label", tombol.title);
}

function pasangKartuPindah() {
  const kartu = document.createElement("div");
  kartu.className = "card";
  kartu.innerHTML = `
    <div class="title">Pindah Saldo</div>
    <div style="margin-bottom:8px;">
      <select id="arahPindah">
        <option value="tabungan">Tabungan → Rekening</option>
        <option value="saldoRekening">Rekening → Tabungan</option>
      </select>
    </div>
    <div style="margin-bottom:8px;"><input type="number" id="nominalPindah" placeholder="Nominal" min="1" /></div>
    <button class="act btn-green" style="width:100%;" onclick="pindahSaldo()">Pindahkan</button>`;
  const halaman = document.getElementById("page-rekening");
  halaman.insertBefore(kartu, halaman.children[1]);
  const bank = document.createElement("div");
  bank.id = "kartuBank";
  halaman.insertBefore(bank, kartu);
}

function barisLog(l) {
  const id = Number(l.id);
  if (l.type === "pindah") {
    return `
      <div class="log">
        <div>
          <div style="font-weight:600;">${amanHtml(l.note)}</div>
          <div style="font-size:11px; color:var(--muted);">${amanHtml(l.date)} · Pindah saldo</div>
        </div>
        <div style="text-align:right;">
          <div style="font-weight:700;">${formatRp(l.amount)}</div>
          <button class="red" style="border:none; background:none; font-size:12px; font-weight:700; padding-top:4px;" onclick="hapusLog(${id})">Hapus</button>
        </div>
      </div>`;
  }
  const kecil = "border:none; background:none; font-size:12px; font-weight:700; padding:4px 0 0; cursor:pointer;";
  if (id === editId) {
    const pilihan = ["Makan", "Minum", "Game", "Transport", "Lainnya"]
      .map((k) => `<option${k === (l.kategori || "Lainnya") ? " selected" : ""}>${k}</option>`)
      .join("");
    return `
      <div class="log" style="display:block;">
        <div class="row">
          <input type="number" id="editNominal" min="1" value="${Number(l.amount)}" />
          <input type="text" id="editKet" value="${amanHtml(l.note.replace(" [Rekening]", ""))}" />
        </div>
        ${l.type === "jajan" ? `<div style="margin-bottom:8px;"><select id="editKategori">${pilihan}</select></div>` : ""}
        <div class="btn-row">
          <button class="act btn-green" onclick="simpanEdit(${id})">Simpan</button>
          <button class="act btn-red" onclick="mulaiEdit(null)">Batal</button>
        </div>
      </div>`;
  }
  return `
    <div class="log">
      <div>
        <div style="font-weight:600;">${amanHtml(l.note)}</div>
        <div style="font-size:11px; color:var(--muted);">${amanHtml(l.date)}${l.kategori ? " · " + amanHtml(l.kategori) : ""}</div>
      </div>
      <div style="text-align:right;">
        <div class="${l.type === "nabung" ? "green" : "red"}" style="font-weight:700;">${l.type === "nabung" ? "+" : "-"} ${formatRp(l.amount)}</div>
        <button class="green" style="${kecil} margin-right:12px;" onclick="mulaiEdit(${id})">Edit</button>
        <button class="red" style="${kecil}" onclick="hapusLog(${id})">Hapus</button>
      </div>
    </div>`;
}

// arah 1 = terapkan transaksi ke saldo, -1 = batalkan
function terapkanSaldo(l, arah) {
  if (l.type === "pindah") {
    const n = Number(l.amount) * arah;
    state[l.dari] = Number(state[l.dari] || 0) - n;
    state[l.ke] = Number(state[l.ke] || 0) + n;
    return;
  }
  const rekening = l.tujuan === "rekening" || String(l.note).endsWith("[Rekening]");
  const nilai = Number(l.potong ?? l.amount) * arah;
  if (rekening) {
    const delta = l.type === "nabung" ? nilai : -nilai;
    state.saldoRekening = Math.max(0, Number(state.saldoRekening || 0) + delta);
  } else if (l.type === "nabung") {
    state.tabungan = Math.max(0, Number(state.tabungan || 0) + nilai);
  }
}

function mulaiEdit(id) {
  editId = id;
  renderApp();
}

function simpanEdit(id) {
  const l = state.logs.find((x) => Number(x.id) === id);
  const amount = Number(document.getElementById("editNominal").value);
  if (!l || !(amount > 0)) return;
  const rekening = l.tujuan === "rekening" || String(l.note).endsWith("[Rekening]");
  const ket = document.getElementById("editKet").value.trim() || (l.type === "jajan" ? "Jajan" : "Nabung");

  terapkanSaldo(l, -1);
  const saldoAwal = Number(state.saldoRekening || 0);
  l.amount = amount;
  l.potong = amount;
  l.note = ket + (rekening ? " [Rekening]" : "");
  if (l.type === "jajan") l.kategori = document.getElementById("editKategori").value;
  terapkanSaldo(l, 1);
  if (rekening && l.type === "jajan") l.potong = saldoAwal - state.saldoRekening;

  editId = null;
  saveState();
  renderApp();
}

function hapusLog(id) {
  const l = state.logs.find((x) => Number(x.id) === id);
  if (!l || !confirm("Hapus transaksi ini? Saldo ikut disesuaikan.")) return;
  if (l.type === "pindah" && Number(state[l.ke] || 0) < Number(l.amount)) {
    alert("Tidak bisa dihapus, saldo tujuan sudah terpakai.");
    return;
  }
  terapkanSaldo(l, -1);
  state.logs = state.logs.filter((x) => x !== l);
  saveState();
  renderApp();
}

let periodeRingkas = 7;

function renderRingkasDonat(jajan, tab) {
  const batas = new Date(TODAY);
  batas.setDate(batas.getDate() - (periodeRingkas - 1));
  const kodeBatas = tglLokal(batas);
  const dalamPeriode = (l) => String(l.date) >= kodeBatas;
  const masuk = (state.logs || [])
    .filter((l) => l.type === "nabung" && dalamPeriode(l))
    .reduce((a, l) => a + Number(l.amount || 0), 0);
  const keluar = (state.logs || [])
    .filter((l) => l.type === "jajan" && dalamPeriode(l))
    .reduce((a, l) => a + Number(l.amount || 0), 0);
  const total = masuk + keluar;
  const judul = document.getElementById("judulRingkas");
  if (judul) judul.textContent = `Ringkasan ${periodeRingkas === 7 ? "7 Hari" : periodeRingkas === 30 ? "30 Hari" : "1 Tahun"}`;
  const bulanLalu = new Date(TODAY);
  bulanLalu.setMonth(bulanLalu.getMonth() - 1);
  const kodeLalu = tglLokal(bulanLalu).slice(0, 7);
  const totalLalu = (state.logs || [])
    .filter((l) => String(l.date).startsWith(kodeLalu))
    .reduce((a, l) => a + (l.type === "nabung" ? 1 : l.type === "jajan" ? -1 : 0) * Number(l.amount || 0), 0);
  const naik = document.getElementById("heroNaik");
  if (naik) {
    if (totalLalu > 0) {
      const persen = Math.round(((Number(tab.totalUang) - totalLalu) / Math.abs(totalLalu)) * 100);
      naik.textContent = `${persen >= 0 ? "▲" : "▼"} ${Math.abs(persen)}% dari bulan lalu`;
      naik.style.display = "";
    } else {
      naik.style.display = "none";
    }
  }

  const keliling = 2 * Math.PI * 50;
  const pMasuk = total > 0 ? masuk / total : 0;
  const pKeluar = total > 0 ? keluar / total : 0;
  const elMasuk = document.getElementById("donatMasuk");
  const elKeluar = document.getElementById("donatKeluar");
  if (elMasuk && elKeluar) {
    elMasuk.style.display = total > 0 ? "" : "none";
    elKeluar.style.display = total > 0 ? "" : "none";
    elMasuk.style.strokeDasharray = `${keliling * pMasuk} ${keliling}`;
    elKeluar.style.strokeDasharray = `${keliling * pKeluar} ${keliling}`;
    elKeluar.style.strokeDashoffset = -keliling * pMasuk;
  }
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set("donatTotal", formatRp(total));
  set("ringkasMasuk", formatRp(masuk));
  set("ringkasKeluar", formatRp(keluar));
  set("ringkasSisa", formatRp(jajan.sisaJajan));
}

function pasangSegmen() {
  const wadah = document.getElementById("segmenPeriode");
  if (!wadah) return;
  wadah.querySelectorAll(".segmen-btn").forEach((tombol) => {
    tombol.onclick = () => {
      periodeRingkas = Number(tombol.dataset.p);
      wadah.querySelectorAll(".segmen-btn").forEach((t) => t.classList.toggle("aktif", t === tombol));
      renderApp();
    };
  });
}

const IKON_KATEGORI = { Makan: "🍔", Minum: "🥤", Game: "🎮", Transport: "🚌", Lainnya: "🛍️" };

function renderTransaksiTerbaru() {
  const wadah = document.getElementById("transaksiTerbaru");
  if (!wadah) return;
  const list = (state.logs || [])
    .filter((l) => l.type === "jajan" || l.type === "nabung")
    .slice()
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || Number(b.id) - Number(a.id))
    .slice(0, 4);
  if (!list.length) {
    wadah.innerHTML = `<div class="empty">Belum ada transaksi.</div>`;
    return;
  }
  wadah.innerHTML = list.map((l) => {
    const keluar = l.type === "jajan";
    const ikon = keluar ? (IKON_KATEGORI[l.kategori] || "🛍️") : "💰";
    const tgl = new Date(l.date + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" });
    return `
      <div class="tx-baris">
        <div class="tx-ikon ${keluar ? "keluar" : ""}">${ikon}</div>
        <div class="tx-info">
          <div class="tx-nama">${amanHtml(l.note || (keluar ? "Jajan" : "Nabung"))}</div>
          <div class="tx-waktu">${tgl}${l.kategori ? " · " + amanHtml(l.kategori) : ""}</div>
        </div>
        <div class="tx-jumlah ${keluar ? "red" : "green"}">${keluar ? "-" : "+"} ${formatRp(l.amount)}</div>
      </div>`;
  }).join("");
}

function renderApp() {
  document.body.classList.toggle("dark", Boolean(state.dark));

  const namaApp = state.namaApp || "JajanKu";
  const badgeApp = state.badgeApp || "Uang Jajan";
  document.title = namaApp;
  document.getElementById("judulApp").textContent = namaApp;
  document.getElementById("logoHuruf").textContent = "🏦";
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

  document.getElementById("sisaKlikLabel")?.remove();
  renderRingkasDonat(jajan, tab);
  renderTransaksiTerbaru();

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
      .map(barisLog)
      .join("");
  }

  renderFitur(tab.totalUang);
  renderBank();
  renderTombolAnimasi();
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

pasangKartuPindah();
pasangKalkulator();
pasangAnimasi();
pasangTombolAnimasi();
pasangSegmen();
const splash = pasangSplash();
initApp().then(() => splash).then(animasiSaldo);
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

