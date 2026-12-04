// Laporan Penjualan: tab Harian / Kategori / Pembayaran mengubah gaya tab dan tombol cetak.
const ON = ['bg-slate-900', 'font-medium', 'text-white'];
const OFF = ['text-slate-500', 'hover:bg-slate-100'];

export function init() {
  const tabs = [...document.querySelectorAll('[data-report-tab]')];
  const printBtn = document.querySelector('[data-print-label]');
  const select = (tab) => {
    tabs.forEach((b) => {
      const active = b === tab;
      b.classList.remove(...(active ? OFF : ON));
      b.classList.add(...(active ? ON : OFF));
    });
    const daily = tab.dataset.reportTab === 'harian';
    printBtn.dataset.print = daily ? printBtn.dataset.printDaily : printBtn.dataset.printRecap;
    printBtn.lastChild.textContent = daily ? 'Cetak Harian' : 'Cetak Rekap';
  };
  tabs.forEach((b) => b.addEventListener('click', () => select(b)));
}
