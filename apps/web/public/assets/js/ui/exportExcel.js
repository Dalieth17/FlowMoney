import { h } from './dom.js';
import { runAction } from './feedback.js';
import { store } from '../core/store.js';
import { getCurrency } from '../core/format.js';
import { movementColumns } from '../domain/transactionCsv.js';
import { expenseByCategory, totals } from '../domain/selectors.js';

const pine = '153F39',
  green = '316657',
  white = 'FFFFFF',
  ink = '17332F',
  pale = 'ECF5F1',
  clay = '99432B';
const money = '"$" #,##0.00;-"$" #,##0.00';
function cellStyle(cell, bg, fg = ink, size = 11, bold = false) {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + bg } };
  cell.font = { name: 'Calibri', size, bold, color: { argb: 'FF' + fg } };
  cell.alignment = { vertical: 'middle', indent: 1 };
}
function block(sheet, range, value, ...style) {
  sheet.mergeCells(range);
  const cell = sheet.getCell(range.split(':')[0]);
  cell.value = value;
  cellStyle(cell, ...style);
  return cell;
}
function sheetHeader(sheet, title, period, currency, last, split, next) {
  block(sheet, `A1:${split}1`, 'FlowMoney', pine, 'C6F2DF', 13, true);
  block(sheet, `${next}1:${last}1`, 'Finanzas personales', pine, white);
  block(sheet, `A2:${split}2`, title, pine, white, 24, true);
  block(sheet, `${next}2:${last}2`, period, pine, white);
  block(sheet, `A3:${last}3`, `Moneda · ${currency}`, pale);
  [28, 44, 24, 10].forEach((height, i) => (sheet.getRow(i + 1).height = height));
}
export function buildWorkbook(ExcelJS, rows, context, period) {
  const book = new ExcelJS.Workbook();
  const summary = book.addWorksheet('Resumen', { views: [{ showGridLines: false }] });
  const detail = book.addWorksheet('Movimientos', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 5, showGridLines: false }],
  });
  summary.columns = [23, 17, 23, 17, 23, 17].map((width) => ({ width }));
  detail.columns = [16, 32, 13, 22, 18, 21, 32, 17, 42].map((width) => ({ width }));
  sheetHeader(summary, 'Resumen', period, context.currency, 'F', 'D', 'E');
  sheetHeader(detail, 'Movimientos', period, context.currency, 'I', 'F', 'G');
  const { income, expense, balance } = totals(rows);
  for (const [a, b, label, value, bg, fg] of [
    ['A', 'B', 'Ingresos', income, pale, pine],
    ['C', 'D', 'Gastos', expense, 'FAEFE8', clay],
    ['E', 'F', 'Balance', balance, green, white],
  ]) {
    block(summary, a + '5:' + b + '5', label, bg, fg, 11, true);
    block(summary, a + '6:' + b + '6', value, bg, fg, 22, true).numFmt = money;
  }
  summary.getRow(5).height = 22;
  summary.getRow(6).height = 40;
  block(summary, 'A8:F8', 'Distribución de gastos', white, ink, 16, true);
  summary.getRow(8).height = 32;
  const groups = [
    ['A', 'B', 'Categoría'],
    ['C', 'D', `Gasto (${context.currency})`],
    ['E', 'F', '% del gasto'],
  ];
  for (const [a, b, label] of groups) block(summary, a + '9:' + b + '9', label, green, white, 11, true);
  summary.getRow(9).height = 25;
  const breakdown = expenseByCategory(rows, context.categories);
  breakdown.forEach(({ category, value }, i) => {
    const r = 10 + i,
      bg = i % 2 ? white : 'F5F8F6';
    block(summary, `A${r}:B${r}`, category.name, bg);
    block(summary, `C${r}:D${r}`, value, bg).numFmt = money;
    block(summary, `E${r}:F${r}`, value / expense, bg).numFmt = '0.0%';
    summary.getRow(r).height = 25;
  });
  const note = 10 + breakdown.length;
  block(
    summary,
    `A${note}:F${note}`,
    'Las transferencias y los ajustes se excluyen del balance. Las comisiones cuentan como gasto.',
    pale,
  );
  summary.getRow(note).height = 26;
  const columns = movementColumns(context);
  const header = detail.getRow(5);
  header.values = columns.map((c) => c.header);
  header.height = 27;
  header.eachCell((cell) => cellStyle(cell, green, white, 11, true));
  for (const tx of [...rows].sort((a, b) => a.date - b.date)) {
    const values = columns.map((c) => c.value(tx));
    values[0] = new Date(values[0] + 'T00:00:00Z');
    const row = detail.addRow(values);
    row.height = 25;
    row.eachCell((cell, col) =>
      cellStyle(cell, row.number % 2 ? white : 'F5F8F6', col === 6 && values[5] < 0 ? clay : ink, 11, col === 6),
    );
    row.getCell(1).numFmt = 'yyyy-mm-dd';
    row.getCell(6).numFmt = money;
  }
  detail.autoFilter = { from: 'A5', to: `I${detail.rowCount}` };
  return book;
}
export function excelButton(getRows, period, disabled = false) {
  return h(
    'button',
    {
      type: 'button',
      class: 'btn btn-ghost sm',
      disabled,
      onclick: (event) =>
        runAction(event.currentTarget, async () => {
          const rows = getRows();
          const context = { accounts: store.accounts, categories: store.categories, currency: getCurrency() };
          await import('../../vendor/exceljs/exceljs.min.js');
          const book = buildWorkbook(window.ExcelJS, rows, context, period);
          const url = URL.createObjectURL(
            new Blob([await book.xlsx.writeBuffer()], {
              type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            }),
          );
          const link = h('a', { href: url, download: `FlowMoney-${period}.xlsx` });
          document.body.append(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }),
    },
    'Exportar Excel',
  );
}
