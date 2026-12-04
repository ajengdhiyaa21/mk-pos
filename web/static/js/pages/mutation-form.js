// Form Buat Mutasi: tambah/hapus baris dan ringkasan kuantitas.
export function init() {
  const tbody = document.querySelector('table tbody');
  const summary = [...document.querySelectorAll('p')].find((p) => p.textContent.includes('Ringkasan:'));
  const addBtn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Tambah Baris'));

  const refresh = () => {
    const rows = [...tbody.rows];
    rows.forEach((tr, i) => (tr.cells[0].textContent = i + 1));
    const qty = rows.reduce((s, tr) => s + (Number(tr.querySelector('input[type=number]')?.value) || 0), 0);
    summary.innerHTML = `<b>Ringkasan:</b> ${rows.length} baris • ${qty} total kuantitas`;
  };

  addBtn.addEventListener('click', () => {
    const row = tbody.rows[tbody.rows.length - 1].cloneNode(true);
    row.querySelector('select').selectedIndex = 0;
    const [name, asset, qty, unit] = row.querySelectorAll('input');
    name.value = ''; asset.value = ''; qty.value = 1; unit.value = 'pcs';
    tbody.append(row);
    refresh();
  });
  tbody.addEventListener('click', (e) => {
    if (e.target.closest('[aria-label="Hapus baris"]')) { e.target.closest('tr').remove(); refresh(); }
  });
  tbody.addEventListener('input', refresh);
}
