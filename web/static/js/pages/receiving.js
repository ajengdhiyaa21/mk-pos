// Mutasi Masuk: selisih dihitung dari jumlah diterima; Approval aktif hanya bila semua sesuai.
export function init() {
  const rows = [...document.querySelectorAll('tbody tr')].filter((tr) => tr.querySelector('input[type=number]'));
  const approve = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Approval Penerimaan'));
  let approved = false;
  const refresh = () => {
    let ok = true;
    rows.forEach((tr) => {
      const td = tr.cells;
      const sent = Number(td[3].textContent), got = Number(td[4].querySelector('input').value);
      td[6].textContent = `${got - sent} ${td[5].textContent.trim()}`;
      if (got !== sent) ok = false;
    });
    if (approve) approve.disabled = approved || !ok;
  };
  rows.forEach((tr) => tr.cells[4].querySelector('input').addEventListener('input', refresh));
  approve?.addEventListener('click', () => {
    approved = true;
    approve.lastChild.textContent = 'Sudah Disetujui';
    refresh();
  });
  refresh();
}
