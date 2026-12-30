function hitungTabungan(state, sisaJajan) {
  const tabungan = Math.max(0, Number(state.tabungan || 0));
  const targetNominal = Math.max(0, Number(state.targetNominal || 0));
  const totalUang = tabungan + sisaJajan;

  const persen = targetNominal > 0
    ? Math.min(100, Math.round((tabungan / targetNominal) * 100))
    : 0;

  const kurang = Math.max(0, targetNominal - tabungan);

  return {
    tabungan,
    targetNominal,
    totalUang,
    persen,
    kurang
  };
}
