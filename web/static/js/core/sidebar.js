// Drawer sidebar untuk layar kecil.
export function initSidebar() {
  const aside = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const opener = document.querySelector('[data-sidebar-open]');
  if (!aside || !backdrop) return;
  const set = (open) => {
    aside.classList.toggle('translate-x-0', open);
    aside.classList.toggle('-translate-x-full', !open);
    backdrop.classList.toggle('hidden', !open);
    document.body.classList.toggle('overflow-hidden', open);
    opener?.setAttribute('aria-expanded', String(open));
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-sidebar-open]')) set(true);
    else if (e.target.closest('[data-sidebar-close]')) set(false);
    else if (e.target.closest('#sidebar a')) set(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') set(false);
  });
}
