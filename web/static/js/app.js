// Entry point. Memuat perilaku global lalu modul khusus halaman (data-page pada <body>).
import { initSidebar } from './core/sidebar.js';
import { initActions } from './core/actions.js';
import { initTableSearch } from './core/table-search.js';

const PAGE_MODULES = {
  pos: './pages/pos.js',
  'mutation-new': './pages/mutation-form.js',
  'mutation-in': './pages/receiving.js',
  discrepancy: './pages/discrepancy.js',
  'sales-report': './pages/reports.js',
};

initSidebar();
initActions();
initTableSearch();

const page = document.body.dataset.page;
if (PAGE_MODULES[page]) {
  import(PAGE_MODULES[page]).then((m) => m.init && m.init());
}
