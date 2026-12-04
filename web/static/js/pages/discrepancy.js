// Laporan Selisih: penerimaan susulan mengurangi sisa kekurangan per baris.
import { toast } from '../core/toast.js';

export function init() {
  const rows = [...document.querySelectorAll('tbody tr')].filter((tr) => tr.querySelector('input[type=number]'));
  const btn = (t) => [...document.querySelectorAll('button')].find((b) => b.textContent.includes(t));
  const approve = btn('Approval Penerimaan'), record = btn('Catat Penerimaan Susulan');
  const refresh = () => {
    let ok = true; const parts = [];
    rows.forEach((tr) => {
      const c = tr.cells, expected = Number(c[1].textContent) - Number(c[2].textContent);
      const v = Number(c[3].querySelector('input').value), unit = c[4].textContent.trim();
      c[5].textContent = `${expected - v} ${unit}`;
      parts.push(`${v} ${unit}`);
      if (v !== expected) ok = false;
    });
    if (approve) approve.disabled = !ok;
    if (record) record.dataset.toast = JSON.stringify(['Penerimaan susulan dicatat', `${parts.join(' dan ')} dicatat pada mutasi yang sama.`]);
  };
  rows.forEach((tr) => tr.cells[3].querySelector('input').addEventListener('input', refresh));
  approve?.addEventListener('click', () => toast('Approval selesai', 'Seluruh stok Hold kini menjadi Available.'));
  refresh();
}
