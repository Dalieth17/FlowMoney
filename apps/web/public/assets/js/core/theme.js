// Tema elegido por la persona: "Oscuro" (por defecto) o "Claro".
// Se guarda en este navegador y se aplica con <html data-theme="…">.

// Luna para Oscuro y sol para Claro. Ambos heredan el color del botón.
const ICONS = {
  green:
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 13a8.5 8.5 0 0 1-9.5-9.5A8.5 8.5 0 1 0 20.5 13Z"/></svg>',
  mono: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
};

export const THEMES = Object.freeze([
  { id: 'green', label: 'Oscuro', icon: ICONS.green },
  { id: 'mono', label: 'Claro', icon: ICONS.mono },
]);
export const DEFAULT_THEME = 'green';
const KEY = 'flowmoney.theme';
export const THEME_EVENT = 'flowmoney:theme';

export const isTheme = (id) => THEMES.some((t) => t.id === id);

export function getTheme() {
  const current = document.documentElement.dataset.theme;
  return isTheme(current) ? current : DEFAULT_THEME;
}

export function setTheme(id) {
  if (!isTheme(id) || id === getTheme()) return;
  document.documentElement.dataset.theme = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* sin almacenamiento: el cambio dura hasta recargar */
  }
  document.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: id }));
}

/** Lee un color del tema actual (lo usan las escenas 3D). */
export const themeColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Convierte cada [data-theme-switch] en un selector de dos botones que se mantiene sincronizado. */
export function mountThemeSwitches(root = document) {
  root.querySelectorAll('[data-theme-switch]').forEach((host) => {
    host.classList.add('theme-switch');
    host.setAttribute('role', 'group');
    host.setAttribute('aria-label', 'Tema de colores');
    host.replaceChildren(
      ...THEMES.map((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.theme = t.id;
        // Solo ícono: el nombre del tema lo dan aria-label (lectores de pantalla) y title (al pasar el mouse).
        b.title = `Tema ${t.label}`;
        b.setAttribute('aria-label', `Tema ${t.label}`);
        b.innerHTML = t.icon;
        b.addEventListener('click', () => setTheme(t.id));
        return b;
      }),
    );
  });
  syncSwitches();
}

function syncSwitches() {
  const current = getTheme();
  document.querySelectorAll('input[name="theme"]').forEach((input) => {
    input.checked = input.value === current;
  });
  document.querySelectorAll('[data-theme-switch] button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.theme === current));
  });
}
document.addEventListener(THEME_EVENT, syncSwitches);
