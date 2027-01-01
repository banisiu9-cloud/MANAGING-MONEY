function tglLokal(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function amanHtml(teks) {
  return String(teks ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function isiCepat(nominal) {
  document.getElementById("nominal").value = nominal;
}

function tambahTarget() {
  const nama = document.getElementById("targetBaruNama");
  const nominal = document.getElementById("targetBaruNominal");
  if (!nama.value.trim() || !(Number(nominal.value) > 0)) return;
  state.targetLain = [...(state.targetLain || []), { id: Date.now(), nama: nama.value.trim(), nominal: Number(nominal.value) }];
  nama.value = "";
  nominal.value = "";
  saveState();
  renderApp();
}

function hapusTarget(id) {
  if (!confirm("Hapus target ini?")) return;
  state.targetLain = (state.targetLain || []).filter((t) => t.id !== id);
  saveState();
  renderApp();
}

function rataNabungPerHari() {
  const awal = new Date();
  awal.setDate(awal.getDate() - 29);
  const batas = tglLokal(awal);
  const list = (state.logs || []).filter((l) =>
    l.type === "nabung" && l.date >= batas && l.tujuan !== "rekening" && !String(l.note).endsWith("[Rekening]"));
  if (!list.length) return 0;
  const pertama = list.reduce((min, l) => (l.date < min ? l.date : min), TODAY);
  const hari = Math.round((new Date(TODAY) - new Date(pertama)) / 86400000) + 1;
  return list.reduce((s, l) => s + Number(l.amount || 0), 0) / Math.max(7, hari);
}

function renderTarget() {
  const rata = rataNabungPerHari();
  const tabungan = Number(state.tabungan || 0);
  const semua = [];
  if (Number(state.targetNominal) > 0) {
    semua.push({ nama: state.targetNama, nominal: Number(state.targetNominal), utama: true });
  }
  semua.push(...(state.targetLain || []));
  let sisa = tabungan;
  let kumulatif = 0;
  document.getElementById("daftarTarget").innerHTML = semua.map((t) => {
    const terisi = Math.min(sisa, t.nominal);
    sisa -= terisi;
    kumulatif += t.nominal;
    const persen = Math.round((terisi / t.nominal) * 100);
    let info = "Tercapai!";
    if (terisi < t.nominal) {
      if (rata > 0) {
        const d = new Date();
        d.setDate(d.getDate() + Math.ceil((kumulatif - tabungan) / rata));
        info = "Perkiraan " + d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
      } else {
        info = "Belum ada data nabung";
      }
    }
    return `<div style="margin-bottom:12px;">
      <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
        <span>${amanHtml(t.nama)}${t.utama ? " (utama)" : ""}</span>
        <span>${formatRp(t.nominal)}</span>
      </div>
      <div class="bar-bg"><div class="bar-fill" style="width:${persen}%"></div></div>
      <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--muted);">
        <span>${persen}% · ${info}</span>
        ${t.utama ? "" : `<button onclick="hapusTarget(${Number(t.id)})" style="border:none; background:none; color:var(--red); font-weight:700;">Hapus</button>`}
      </div>
    </div>`;
  }).join("") || `<div class="empty">Belum ada target.</div>`;
}

function tambahWishlist() {
  const nama = document.getElementById("wishBaruNama");
  const harga = document.getElementById("wishBaruHarga");
  if (!nama.value.trim() || !(Number(harga.value) > 0)) return;
  state.wishlist = [...(state.wishlist || []), { id: Date.now(), nama: nama.value.trim(), harga: Number(harga.value) }];
  nama.value = "";
  harga.value = "";
  saveState();
  renderApp();
}

function hapusWishlist(id) {
  if (!confirm("Hapus dari wishlist?")) return;
  state.wishlist = (state.wishlist || []).filter((w) => w.id !== id);
  saveState();
  renderApp();
}

function renderWishlist(totalUang) {
  const el = document.getElementById("daftarWishlist");
  if (!el) return;
  const list = [...(state.wishlist || [])].sort((a, b) => a.harga - b.harga);
  el.innerHTML = list.map((w) => {
    const persen = Math.min(100, Math.round((totalUang / w.harga) * 100));
    const cukup = totalUang >= w.harga;
    return `<div class="wish-item">
      <div class="wish-info">
        <div class="wish-nama">${amanHtml(w.nama)}${cukup ? '<span class="wish-badge">Udah bisa dibeli! 🎉</span>' : ""}</div>
        <div class="wish-harga">${formatRp(w.harga)} · ${persen}%</div>
        <div class="wish-bar-bg"><div class="wish-bar-fill" style="width:${persen}%"></div></div>
      </div>
      <button class="wish-hapus" onclick="hapusWishlist(${Number(w.id)})">Hapus</button>
    </div>`;
  }).join("") || `<div class="empty">Belum ada barang di wishlist.</div>`;
}

function hitungStreakNabung() {
  const tanggalNabung = new Set(
    (state.logs || []).filter((l) => l.type === "nabung").map((l) => l.date)
  );
  let streak = 0;
  const d = new Date();
  while (tanggalNabung.has(tglLokal(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function tutupPengingat() {
  state.pengingatDismiss = TODAY;
  saveState();
  document.getElementById("pengingatNabung").style.display = "none";
}

function renderPengingatNabung() {
  const kotak = document.getElementById("pengingatNabung");
  if (!kotak) return;
  const nabungHariIni = (state.logs || []).some((l) => l.type === "nabung" && l.date === TODAY);
  const streak = hitungStreakNabung();
  if (nabungHariIni) {
    document.getElementById("pengingatJudul").textContent = `Mantap, udah nabung hari ini! 🔥`;
    document.getElementById("pengingatSub").textContent =
      streak > 1 ? `${streak} hari berturut-turut nabung.` : "Pertahankan terus ya.";
    kotak.style.display = state.pengingatDismiss === TODAY ? "none" : "flex";
    return;
  }
  if (state.pengingatDismiss === TODAY) {
    kotak.style.display = "none";
    return;
  }
  document.getElementById("pengingatJudul").textContent =
    streak > 0 ? `Sayang kalau putus, ${streak} hari beruntun lho!` : "Yuk nabung hari ini!";
  document.getElementById("pengingatSub").textContent = "Sisihin sedikit uang jajan kamu.";
  kotak.style.display = "flex";
}

function renderGrafik() {
  const jajan = (state.logs || []).filter((l) => l.type === "jajan");
  const hari = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = tglLokal(d);
    hari.push({
      label: d.toLocaleDateString("id-ID", { weekday: "short" }),
      total: jajan.filter((l) => l.date === key).reduce((s, l) => s + Number(l.amount || 0), 0)
    });
  }
  const maks = Math.max(1, ...hari.map((h) => h.total));
  document.getElementById("grafik").innerHTML = hari.map((h) => `
    <div style="flex:1; text-align:center; font-size:10px; color:var(--muted);">
      <div>${state.hidden || !h.total ? "" : h.total >= 1000 ? Math.round(h.total / 100) / 10 + "rb" : h.total}</div>
      <div style="height:${Math.round((h.total / maks) * 90) + 2}px; background:var(--green); border-radius:6px; margin:3px 0;"></div>
      <div>${h.label}</div>
    </div>`).join("");

  const perKategori = {};
  jajan.filter((l) => String(l.date).startsWith(TODAY.slice(0, 7))).forEach((l) => {
    const k = l.kategori || "Lainnya";
    perKategori[k] = (perKategori[k] || 0) + Number(l.amount || 0);
  });
  document.getElementById("ringkasanKategori").innerHTML = Object.entries(perKategori)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `<div class="info-row"><span>${amanHtml(k)}</span><strong>${formatRp(v)}</strong></div>`)
    .join("") || `<div class="empty">Belum ada jajan bulan ini.</div>`;
}

function renderFitur(totalUang) {
  renderTarget();
  renderGrafik();
  renderWishlist(Number(totalUang || 0));
  renderPengingatNabung();
}

function backupData() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `jajanku-backup-${TODAY}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function restoreData(input) {
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.logs)) throw new Error("format");
    if (!confirm("Timpa data sekarang dengan isi backup?")) return;
    state = { ...baseConfig, ...data };
    saveState();
    renderApp();
    alert("Data berhasil dipulihkan.");
  } catch (_) {
    alert("File backup tidak valid.");
  }
}
