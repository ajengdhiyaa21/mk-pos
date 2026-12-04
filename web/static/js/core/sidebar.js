// Drawer sidebar untuk layar kecil.
export function initSidebar() {
  const aside = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (!aside) return;
  const set = (open) => {
    aside.classList.toggle('translate-x-0', open);
    aside.classList.toggle('-translate-x-full', !open);
    backdrop.classList.toggle('hidden', !open);
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-sidebar-open]')) set(true);
    else if (e.target.closest('[data-sidebar-close]')) set(false);
    else if (e.target.closest('#sidebar a')) set(false);
  });
}
