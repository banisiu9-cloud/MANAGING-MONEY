function hitungJajan(state, todayStr) {
  const jajanList = (state.logs || []).filter((l) => l.type === "jajan");
  const bulanIni = jajanList.filter((l) => String(l.date).startsWith(todayStr.slice(0, 7)));
  const totalJajan = bulanIni.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const sisaJajan = Math.max(0, Number(state.budgetJajan || 0) - totalJajan);

  const hariIni = jajanList
    .filter((item) => item.date === todayStr)
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const now = new Date();
  const tgl = Math.max(1, now.getDate());
  const akhirBulan = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const sisaHari = Math.max(1, akhirBulan - tgl + 1);

  const rataHari = totalJajan / tgl;
  const batasAman = sisaJajan / sisaHari;

  return {
    jumlahTransaksi: bulanIni.length,
    totalJajan,
    sisaJajan,
    hariIni,
    tgl,
    sisaHari,
    rataHari,
    batasAman
  };
}
