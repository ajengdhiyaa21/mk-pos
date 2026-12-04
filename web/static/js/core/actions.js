// Perilaku deklaratif lewat atribut data-* (dihasilkan dari analisis versi React):
//   data-toast='["Judul","Detail"]'   -> tampilkan toast
//   data-print="<id>"                 -> buka pratinjau cetak  (<template id="tpl-print-<id>">)
//   data-modal="<id>"                 -> buka modal            (<template id="tpl-modal-<id>">)
//   data-href="/path"                 -> pindah halaman
//   data-overlay-close                -> tutup modal teratas
import { toast } from './toast.js';
import { openModal, openPrint, closeTop } from './overlay.js';

export function initActions() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, [data-href]');
    if (!el || el.disabled) return;
    if (el.dataset.toast) {
      const [title, detail] = JSON.parse(el.dataset.toast);
      toast(title, detail);
    }
    if (el.dataset.print) openPrint(el.dataset.print);
    if (el.dataset.modal) openModal(el.dataset.modal);
    if (el.dataset.href) window.location.href = el.dataset.href;
    if ('overlayClose' in el.dataset) closeTop();
  });
}
