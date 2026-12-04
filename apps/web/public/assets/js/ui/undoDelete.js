import { h } from './dom.js';
import { toast, toastError } from './feedback.js';

const pending = new Set();
export const hasPendingDelete = (id) => pending.has(id);
export function scheduleDelete(id, action) {
  if (pending.size) return toast('Espera a que termine la eliminación pendiente o pulsa Deshacer', 'warn');
  pending.add(id);
  const warn = (event) => {
    event.preventDefault();
    event.returnValue = '';
  };
  window.addEventListener('beforeunload', warn);
  const cleanup = () => {
    pending.delete(id);
    window.removeEventListener('beforeunload', warn);
    notice.remove();
  };
  const button = h(
    'button',
    {
      type: 'button',
      class: 'btn btn-ghost',
      onclick: () => {
        clearTimeout(timer);
        cleanup();
        toast('Eliminación cancelada');
      },
    },
    'Deshacer',
  );
  const notice = h('div', { class: 'undo-notice', role: 'status' }, [
    h('span', {}, 'El movimiento se eliminará en 8 segundos.'),
    button,
  ]);
  document.body.append(notice);
  const timer = setTimeout(async () => {
    button.disabled = true;
    notice.firstChild.textContent = 'Eliminando movimiento…';
    try {
      await action();
      toast('Movimiento eliminado');
    } catch (error) {
      toastError(error);
    } finally {
      cleanup();
    }
  }, 8000);
}
