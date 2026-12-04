import { icon } from './icons.js';

let timer;
/** Menampilkan toast di kanan bawah; hilang otomatis setelah 3,6 detik. */
export function toast(title, detail) {
  const root = document.getElementById('toast-root');
  clearTimeout(timer);
  root.innerHTML = `
    <div class="fixed bottom-5 right-5 z-[60] flex max-w-sm items-start gap-3 rounded-xl border border-emerald-200 bg-white p-4 shadow-xl">
      ${icon('circle-check', 'mt-0.5 size-5 text-emerald-600')}
      <div>
        <p class="text-sm font-semibold"></p>
        <p class="mt-1 text-xs leading-relaxed text-slate-500"></p>
      </div>
      <button aria-label="Tutup notifikasi" data-toast-close>${icon('x', 'size-4 text-slate-400')}</button>
    </div>`;
  const p = root.querySelectorAll('p');
  p[0].textContent = title;
  p[1].textContent = detail;
  root.querySelector('[data-toast-close]').addEventListener('click', () => (root.innerHTML = ''));
  timer = setTimeout(() => (root.innerHTML = ''), 3600);
}
