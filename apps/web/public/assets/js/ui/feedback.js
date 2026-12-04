// Modal, avisos (toast) y confirmación. Accesible: el foco entra al modal,
// Tab no se escapa, Escape cierra y el foco vuelve a donde estaba.

import { h } from './dom.js';

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
let active = null;

export function openModal(title, content, { onClose } = {}) {
  closeModal(true);
  const previousFocus = document.activeElement;
  const titleId = `modal-title-${Date.now()}`;

  const card = h('div', { class: 'modal-card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId }, [
    h('div', { class: 'modal-head' }, [
      h('h3', { id: titleId }, title),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Cerrar', onclick: closeModal }, '✕'),
    ]),
    h('div', { class: 'modal-body' }, content),
  ]);
  const overlay = h('div', { class: 'modal-overlay' }, card);
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) closeModal();
  });

  const onKey = (e) => {
    if (e.key === 'Escape') return closeModal();
    if (e.key !== 'Tab') return;
    const items = [...card.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled);
    if (!items.length) return;
    const [first, last] = [items[0], items[items.length - 1]];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  document.body.append(overlay);
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKey);
  let dirty = false;
  const markDirty = () => {
    dirty = true;
  };
  card.addEventListener('input', markDirty);
  card.addEventListener('change', markDirty);
  card.addEventListener('click', (event) => {
    if (event.target.closest('.seg, .sugg-chip')) markDirty();
  });
  const beforeUnload = (event) => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  };
  window.addEventListener('beforeunload', beforeUnload);
  active = { overlay, onKey, previousFocus, onClose, beforeUnload, isDirty: () => dirty };

  requestAnimationFrame(() => {
    if (active?.overlay === overlay) card.querySelector('.modal-body ' + FOCUSABLE)?.focus();
  });
  // Una respuesta tardía solo puede cerrar el formulario que inició su petición.
  return {
    close: () => {
      if (active?.overlay === overlay) closeModal(true);
    },
  };
}

export function closeModal(force = false) {
  if (!active) return;
  if (force !== true && active.isDirty()) {
    const card = active.overlay.querySelector('.modal-card');
    if (card.querySelector('.unsaved-notice')) return;
    const keep = h(
      'button',
      {
        type: 'button',
        class: 'btn btn-primary',
        onclick: () => {
          notice.remove();
          card.querySelector('input, textarea, button')?.focus();
        },
      },
      'Seguir editando',
    );
    const notice = h('div', { class: 'unsaved-notice', role: 'alert', tabindex: '-1' }, [
      h('strong', {}, 'Tienes cambios sin guardar'),
      h('p', {}, 'Puedes continuar editando o descartar lo que escribiste.'),
      h('div', { class: 'modal-actions' }, [
        keep,
        h(
          'button',
          { type: 'button', class: 'btn ghost-danger', onclick: () => closeModal(true) },
          'Descartar cambios',
        ),
      ]),
    ]);
    card.append(notice);
    keep.focus();
    return;
  }
  const { overlay, onKey, previousFocus, onClose, beforeUnload } = active;
  active = null;
  window.removeEventListener('beforeunload', beforeUnload);
  document.removeEventListener('keydown', onKey);
  overlay.remove();
  document.body.style.overflow = '';
  previousFocus?.focus?.();
  onClose?.();
}

export function toast(message, type = 'ok') {
  let host = document.querySelector('.toast-host');
  if (!host) {
    host = h('div', { class: 'toast-host', role: 'status', 'aria-live': 'polite' });
    document.body.append(host);
  }
  // Con cambios rápidos, conserva los avisos recientes sin repetir el mismo texto.
  for (const previous of [...host.children]) if (previous.textContent === String(message)) previous.remove();
  while (host.childElementCount >= 3) host.firstElementChild.remove();
  const el = h('div', { class: `toast ${type}` }, message);
  host.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
  }, 2800);
}

/** Muestra el mensaje de un error de la API como aviso. */
export const toastError = (err) => toast(err?.message || 'Algo salió mal', 'warn');

export function confirmDialog(message, { confirmText = 'Eliminar', danger = true } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (value) => {
      if (settled) return;
      settled = true;
      closeModal(true);
      resolve(value);
    };
    openModal(
      '¿Confirmas?',
      [
        h('p', { class: 'confirm-msg' }, message),
        h('div', { class: 'modal-actions' }, [
          h('div', { class: 'spacer' }),
          h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => done(false) }, 'Cancelar'),
          h(
            'button',
            { type: 'button', class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, onclick: () => done(true) },
            confirmText,
          ),
        ]),
      ],
      { onClose: () => done(false) },
    );
  });
}

/**
 * Ejecuta una acción async desde un botón: lo deshabilita mientras corre,
 * muestra el error si falla y devuelve true si salió bien.
 */
export async function runAction(button, action) {
  if (button?.getAttribute('aria-busy') === 'true') return false;
  const previousBusy = button?.getAttribute('aria-busy');
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  try {
    await action();
    return true;
  } catch (err) {
    toastError(err);
    return false;
  } finally {
    if (button) {
      if (previousBusy == null) button.removeAttribute('aria-busy');
      else button.setAttribute('aria-busy', previousBusy);
    }
    if (button?.isConnected) button.disabled = false;
  }
}
