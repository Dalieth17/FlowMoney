import { h, mount } from './dom.js';
import { movementFilter } from './movementFilter.js';
import { MONTHS, isoDate, isoDateToMs } from '../core/format.js';

let sequence = 0;
export function periodFields(month, year, onChange) {
  const id = ++sequence;
  const months = movementFilter({
    key: 'calendar',
    id: `calendar-month-${id}`,
    label: 'Mes',
    value: String(month),
    options: MONTHS.map((name, index) => ({ value: String(index), name })),
    onChange: (value) => onChange(Number(value), Number(years.value)),
  });
  const years = movementFilter({
    key: 'calendar',
    id: `calendar-year-${id}`,
    label: 'Año',
    value: String(year),
    options: Array.from({ length: 101 }, (_, index) => ({ value: String(2000 + index), name: String(2000 + index) })),
    onChange: (value) => onChange(Number(months.value), Number(value)),
  });
  return h('div', { class: 'calendar-period' }, [months.root, years.root]);
}

export function datePicker(value) {
  let selected = value;
  let [year, month] = value.split('-').map(Number);
  month--;
  const calendar = h('div', { class: 'date-calendar', hidden: true, id: `date-calendar-${++sequence}` });
  const trigger = h('button', {
    type: 'button',
    class: 'input date-trigger',
    'aria-label': 'Fecha',
    'aria-expanded': 'false',
    'aria-controls': calendar.id,
    onclick: () => {
      calendar.hidden = !calendar.hidden;
      trigger.setAttribute('aria-expanded', String(!calendar.hidden));
      if (!calendar.hidden) draw();
    },
  });
  const root = h('div', { class: 'date-picker' }, [trigger, calendar]);
  function caption() {
    const [y, m, d] = selected.split('-').map(Number);
    trigger.textContent = `${d} ${MONTHS[m - 1]} ${y} ▾`;
  }
  function choose(next) {
    if (!Number.isFinite(isoDateToMs(next))) return;
    selected = next;
    [year, month] = next.split('-').map(Number);
    month--;
    caption();
    calendar.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
    root.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function draw() {
    const first = (new Date(year, month, 1).getDay() + 6) % 7;
    const count = new Date(year, month + 1, 0).getDate();
    const cells = Array.from({ length: first }, () => h('span', { 'aria-hidden': 'true' }));
    for (let day = 1; day <= count; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push(
        h(
          'button',
          {
            type: 'button',
            class: 'calendar-day',
            'aria-label': `${day} ${MONTHS[month]} ${year}`,
            'aria-pressed': String(iso === selected),
            'aria-current': iso === isoDate(Date.now()) ? 'date' : null,
            onclick: () => choose(iso),
          },
          day,
        ),
      );
    }
    mount(
      calendar,
      periodFields(month, year, (m, y) => {
        month = m;
        year = y;
        draw();
      }),
      h(
        'div',
        { class: 'calendar-week', 'aria-hidden': 'true' },
        ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => h('span', {}, d)),
      ),
      h('div', { class: 'calendar-days', role: 'group', 'aria-label': 'Día del mes' }, cells),
      h('button', { type: 'button', class: 'btn btn-ghost sm', onclick: () => choose(isoDate(Date.now())) }, 'Hoy'),
    );
  }
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !calendar.hidden) {
      event.preventDefault();
      event.stopPropagation();
      calendar.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      trigger.focus();
    }
  });
  caption();
  return {
    root,
    get value() {
      return selected;
    },
  };
}
