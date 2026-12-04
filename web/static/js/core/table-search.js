// Pencarian client-side: input "Cari..." menyaring baris <tbody> pada kartu yang sama.
// Saat integrasi backend, ganti dengan query string (?q=) dan render ulang dari server.
export function initTableSearch() {
  document.addEventListener('input', (e) => {
    const input = e.target.closest('input[placeholder^="Cari"]');
    if (!input) return;
    filter(input);
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (btn && btn.textContent.trim() === 'Reset Filter') {
      const input = btn.closest('section')?.querySelector('input[placeholder^="Cari"]');
      if (input) { input.value = ''; filter(input); }
    }
  });
}

function filter(input) {
  const card = input.closest('section') || document;
  const q = input.value.trim().toLowerCase();
  const rows = card.querySelectorAll('tbody tr:not([data-empty])');
  let visible = 0;
  rows.forEach((tr) => {
    const hit = tr.textContent.toLowerCase().includes(q);
    tr.hidden = !hit;
    if (hit) visible++;
  });
  const tbody = card.querySelector('tbody');
  card.querySelector('tr[data-empty]')?.remove();
  if (tbody && !visible) {
    const cols = tbody.rows[0]?.cells.length || 1;
    tbody.insertAdjacentHTML('beforeend',
      `<tr data-empty><td colspan="${cols}" class="p-10 text-center text-xs text-slate-500">Tidak ada data yang sesuai dengan pencarian.</td></tr>`);
  }
}
