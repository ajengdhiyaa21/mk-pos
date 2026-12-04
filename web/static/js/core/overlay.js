// Modal biasa dan pratinjau dokumen cetak. Konten diambil dari <template id="tpl-...">.
const root = () => document.getElementById('overlay-root');

const MODAL_CLASS =
  'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px]';
const PRINT_CLASS =
  'print-overlay fixed inset-0 z-[80] overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm md:p-8';

function mount(className, html) {
  const el = document.createElement('div');
  el.className = className;
  el.dataset.overlay = '';
  if (typeof html === 'string') el.innerHTML = html;
  else el.append(html);
  root().append(el);
  return el;
}

export function openModal(templateId) {
  const tpl = document.getElementById(`tpl-modal-${templateId}`);
  if (!tpl) return null;
  const el = mount(MODAL_CLASS, tpl.innerHTML);
  // Klik di luar kartu menutup modal (perilaku sama dengan versi React).
  el.addEventListener('mousedown', (e) => e.target === el && closeTop());
  return el;
}

/** `source` = id template ("abc123") atau elemen DOM siap pakai. */
export function openPrint(source) {
  let content;
  if (typeof source === 'string') {
    const tpl = document.getElementById(`tpl-print-${source}`);
    if (!tpl) return null;
    content = tpl.innerHTML;
  } else content = source;
  const el = mount(PRINT_CLASS, content);
  const [closeBtn, printBtn] = el.querySelectorAll('.print-controls button');
  closeBtn?.addEventListener('click', closeTop);
  printBtn?.addEventListener('click', () => window.print());
  return el;
}

export function closeTop() {
  const all = root().querySelectorAll('[data-overlay]');
  all[all.length - 1]?.remove();
}
