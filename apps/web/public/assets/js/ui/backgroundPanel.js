import { h, field, mount } from './dom.js';
import { panel } from './widgets.js';
import { toast } from './feedback.js';
import { BACKGROUNDS, getBackground, setBackground, backgroundImage, readBackgroundFile } from '../core/background.js';

export function backgroundPanel() {
  const body = h('div', { class: 'form' });
  function save(value) {
    try {
      setBackground(value);
    } catch (err) {
      toast(err.message, 'warn');
    }
    draw();
  }
  function draw() {
    const value = getBackground();
    const options = value.custom
      ? [...BACKGROUNDS, { id: 'custom', name: 'Mi imagen', description: 'Tu fondo personal.' }]
      : BACKGROUNDS;
    const intensity = h('input', {
      type: 'range',
      min: 2,
      max: 15,
      step: 1,
      value: value.intensity,
      disabled: value.id === 'none',
    });
    const output = h('output', {}, `${value.intensity}%`);
    intensity.addEventListener('input', () => {
      output.textContent = `${intensity.value}%`;
    });
    intensity.addEventListener('change', () => save({ ...value, intensity: Number(intensity.value) }));
    const upload = h('input', { type: 'file', class: 'input', accept: 'image/jpeg,image/png,image/webp' });
    upload.addEventListener('change', async () => {
      const file = upload.files[0];
      if (!file) return;
      upload.disabled = true;
      try {
        save({ ...getBackground(), id: 'custom', custom: await readBackgroundFile(file) });
      } catch (err) {
        toast(err.message, 'warn');
        upload.disabled = false;
        upload.value = '';
      }
    });
    mount(
      body,
      h(
        'div',
        { class: 'background-options', role: 'radiogroup', 'aria-label': 'Imagen de fondo' },
        options.map((option) =>
          h('label', { class: 'background-option' }, [
            h('input', {
              type: 'radio',
              name: 'background',
              value: option.id,
              checked: value.id === option.id,
              onchange: () => save({ ...value, id: option.id }),
            }),
            h('span', {
              class: 'background-preview',
              'aria-hidden': 'true',
              style: { backgroundImage: backgroundImage({ ...value, id: option.id }) },
            }),
            h('b', {}, option.name),
            h('span', { class: 'field-hint' }, option.description),
          ]),
        ),
      ),
      field('Intensidad del fondo', intensity, 'Mantén una intensidad baja para leer tus datos cómodamente.'),
      output,
      field(
        'Usar mi propia imagen',
        upload,
        'JPG, PNG o WebP · hasta 8 MB. Se guarda solo en este navegador; no se sube al servidor.',
      ),
      value.custom
        ? h(
            'button',
            {
              type: 'button',
              class: 'btn btn-ghost sm',
              onclick: () => save({ ...value, custom: '', id: value.id === 'custom' ? 'none' : value.id }),
            },
            'Eliminar mi imagen guardada',
          )
        : null,
    );
  }
  draw();
  return panel('Fondo de la aplicación', 'Elige tu espacio. La preferencia se recuerda en este navegador.', body);
}
