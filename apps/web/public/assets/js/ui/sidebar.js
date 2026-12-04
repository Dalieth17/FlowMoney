import { h } from './dom.js';

export function mountSidebarToggle() {
  const root = document.documentElement;
  const sidebar = document.getElementById('sidebar');
  if (!sidebar || document.getElementById('sidebar-toggle')) return;
  for (const link of sidebar.querySelectorAll('.side-nav a')) {
    const label = link.querySelector('.lbl')?.textContent.trim();
    if (label) {
      link.setAttribute('aria-label', label);
      link.title = label;
    }
  }
  const button = h('button', {
    id: 'sidebar-toggle',
    type: 'button',
    class: 'icon-btn sidebar-toggle no-print',
    'aria-controls': 'sidebar',
    html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path class="sidebar-arrow" d="m16 9-3 3 3 3"/></svg>',
    onclick: () => {
      root.dataset.sidebar = root.dataset.sidebar === 'collapsed' ? 'expanded' : 'collapsed';
      try {
        localStorage.setItem('flowmoney.sidebar', root.dataset.sidebar);
      } catch {
        /* Funciona incluso sin almacenamiento. */
      }
      sync();
    },
  });
  function sync() {
    const expanded = root.dataset.sidebar !== 'collapsed';
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-label', expanded ? 'Contraer panel lateral' : 'Expandir panel lateral');
    button.title = button.getAttribute('aria-label');
  }
  sync();
  document.querySelector('.topbar').prepend(button);
}
