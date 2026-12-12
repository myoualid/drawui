// This file was generated with the assistance of an AI coding tool.
//
// The spreadsheet: rows in columns, with a header that sorts, row numbers,
// one active cell that the arrow keys move, and cells that the user edits
// (text, a number or a choice). The rows are plain objects; the sheet does
// not change them: it reports each edit with onEdit. With `checks`, a box
// on each row, on each group and in the header checks rows, for an action
// on many rows.

import { el } from './dom.js';
import type { Child } from './dom.js';

type Value = string | number | boolean | null | undefined;

/** A column of a spreadsheet. */
export interface SheetColumn<R> {
  key: string;
  title: string;
  /** the value of the cell, for the text, the sort and the editor; the default is row[key] */
  value?(row: R): Value;
  /** what the cell shows; the default is the value as text */
  render?(row: R): Child;
  /** the user can edit the cell: 'text', 'number', or the choices as { value: label } */
  edit?: 'text' | 'number' | Record<string, string>;
  /** a CSS width: '80px', '12rem', '30%' */
  width?: string;
  align?: 'start' | 'end' | 'center';
  /** a click on the header sorts by this column; the default is true */
  sortable?: boolean;
}

export interface SheetOptions<R> {
  columns: SheetColumn<R>[];
  /** the key of a row; the default is row.id */
  key?(row: R): string;
  /** the row numbers in the first column, as in a spreadsheet; the default is true */
  numbers?: boolean;
  /** the key of the selected row; its group opens when it changes */
  selected?: string | null;
  /** more classes for a row: 'is-dim'… */
  rowClass?(row: R): string;
  /** the text when there is no row */
  empty?: string;
  /** the name of the group of a row: the rows show under a header for each group, which closes and opens */
  group?(row: R): string;
  /** the groups start closed: for many rows */
  groupsClosed?: boolean;
  /** the rows drawn at first in each group (or in the sheet), with a row that shows more; the default is 200, 0 draws all */
  limit?: number;
  /** a check box on each row, on each group and in the header; Space checks the active row */
  checks?: boolean;
  /** the keys of the checked rows, after each change */
  onCheck?(keys: string[]): void;
  onSelect?(key: string, row: R): void;
  onEdit?(key: string, column: string, value: string | number, row: R): void;
}

export interface Spreadsheet<R = Record<string, unknown>> extends HTMLDivElement {
  /** draws new rows, new options, or both */
  update(rows?: R[], options?: Partial<SheetOptions<R>>): void;
  /** the rows that show, in the order of the sheet: sorted, grouped, with no row of a closed group */
  rows(): R[];
  /** the keys of the checked rows that the sheet has */
  checked(): string[];
  /** checks these rows, and no other */
  check(keys: Iterable<string>): void;
}

const text = (value: Value): string => (value === null || value === undefined ? '' : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value));
const compare = (a: Value, b: Value): number => {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return text(a).localeCompare(text(b), undefined, { numeric: true, sensitivity: 'base' });
};

/**
 * A spreadsheet of `rows`. A click selects a row; the arrow keys, Tab and
 * Home/End move the active cell. Enter, F2, a double click or a typed key
 * edits an editable cell; Enter or a click away keeps the edit, Escape drops it.
 * With `group`, a header row names each group and its number of rows; a
 * click on it closes or opens the group.
 */
export function spreadsheet<R>(rows: R[], options: SheetOptions<R>): Spreadsheet<R> {
  let current = rows;
  let opts: SheetOptions<R> = options;
  let sort: { key: string, down: boolean } | null = null;
  let cell = { row: -1, col: 0 };
  let editing = false;
  // the groups that the user closed, or opened when the groups start closed
  const toggled = new Set<string>();
  const isOpen = (name: string): boolean => (opts.groupsClosed ? toggled.has(name) : !toggled.has(name));
  let marks = new Set<string>();
  // per group ('' with no groups): how many rows the user asked to see
  const shownCount = new Map<string, number>();
  const table = el('table', { class: 'Sheet-table' });
  const root = el('div', { class: 'Sheet', tabIndex: 0, attrs: { role: 'grid' } }, table);

  const keyOf = (row: R): string => (opts.key ? opts.key(row) : String((row as { id?: unknown }).id));
  const valueOf = (row: R, column: SheetColumn<R>): Value => (column.value ? column.value(row) : (row as Record<string, Value>)[column.key]);
  const ordered = (): R[] => {
    if (!sort) return current;
    const column = opts.columns.find((item) => item.key === sort!.key);
    if (!column) return current;
    const sign = sort.down ? -1 : 1;
    return [...current].sort((a, b) => sign * compare(valueOf(a, column), valueOf(b, column)));
  };

  // the groups in the order of their names, each with its rows in the order of the sheet
  const groups = (): Array<{ name: string, rows: R[] }> | null => {
    if (!opts.group) return null;
    const byName = new Map<string, R[]>();
    for (const row of ordered()) {
      const name = opts.group(row);
      byName.set(name, [...byName.get(name) ?? [], row]);
    }
    return [...byName].sort(([a], [b]) => compare(a, b)).map(([name, rows]) => ({ name, rows }));
  };
  const visible = (): R[] => groups()?.flatMap((group) => (isOpen(group.name) ? group.rows : [])) ?? ordered();

  // a check box for some rows: on when all are checked, mixed when some are
  const checkedKeys = (): string[] => current.map(keyOf).filter((key) => marks.has(key));
  const setMarks = (keys: string[], on: boolean): void => {
    for (const key of keys) {
      if (on) marks.add(key);
      else marks.delete(key);
    }
    opts.onCheck?.(checkedKeys());
    draw();
  };
  const box = (keys: string[], label: string): HTMLElement => {
    const count = keys.filter((key) => marks.has(key)).length;
    const input = el('input', { type: 'checkbox', class: 'Sheet-check', attrs: { 'aria-label': label } });
    input.checked = keys.length > 0 && count === keys.length;
    input.indeterminate = count > 0 && count < keys.length;
    input.addEventListener('click', (event) => event.stopPropagation());
    input.addEventListener('change', () => setMarks(keys, input.checked));
    return el('span', { class: 'Sheet-box' }, input);
  };

  const editor = (row: R, column: SheetColumn<R>, td: HTMLTableCellElement, first?: string): void => {
    if (!column.edit || !opts.onEdit) return;
    editing = true;
    const start = text(valueOf(row, column));
    const input = typeof column.edit === 'object'
      ? el('select', { class: 'Sheet-edit' }, ...Object.entries(column.edit).map(([value, label]) => el('option', { value }, label)))
      : el('input', { class: 'Sheet-edit', type: column.edit === 'number' ? 'number' : 'text', step: 'any' });
    input.value = first ?? start;
    let done = false;
    const finish = (keep: boolean): void => {
      if (done) return;
      done = true;
      editing = false;
      const next = input.value;
      if (keep && next !== start) opts.onEdit!(keyOf(row), column.key, column.edit === 'number' ? Number(next) : next, row);
      draw();
      root.focus();
    };
    const choice = input.tagName === 'SELECT';
    input.addEventListener('keydown', (e: Event) => {
      const event = e as KeyboardEvent;
      event.stopPropagation();
      if (event.key === 'Enter') finish(true);
      else if (event.key === 'Escape') finish(false);
      else if (event.key === 'Tab') {
        event.preventDefault();
        finish(true);
        move(0, event.shiftKey ? -1 : 1);
      }
    });
    input.addEventListener('blur', () => finish(true));
    if (choice) input.addEventListener('change', () => finish(true));
    td.replaceChildren(input);
    input.focus();
    if (!choice && first === undefined) (input as HTMLInputElement).select();
  };

  const draw = (): void => {
    const list = visible();
    const numbers = opts.numbers !== false;
    const checks = opts.checks === true;
    const span = opts.columns.length + (numbers ? 1 : 0) + (checks ? 1 : 0);
    if (cell.row >= list.length) cell.row = list.length - 1;
    const sel = opts.selected ?? null;
    const head = el('tr', {},
      checks ? el('th', { class: 'Sheet-num', attrs: { scope: 'col' } }, box(current.map(keyOf), 'Check all rows')) : null,
      numbers ? el('th', { class: 'Sheet-num', attrs: { scope: 'col' } }) : null,
      ...opts.columns.map((column) => {
        const on = sort?.key === column.key;
        const th = el('th', { class: `Sheet-head${column.sortable === false ? '' : ' is-sortable'}`, style: { width: column.width ?? '', textAlign: column.align ?? '' }, attrs: { scope: 'col', 'aria-sort': on ? (sort!.down ? 'descending' : 'ascending') : 'none' } },
          column.title, on ? el('span', { class: 'Sheet-sort' }, sort!.down ? ' ▼' : ' ▲') : null);
        if (column.sortable !== false) th.onclick = () => {
          sort = on && sort!.down ? null : { key: column.key, down: on };
          draw();
        };
        return th;
      }));
    const line = (row: R, r: number): HTMLTableRowElement => {
      const key = keyOf(row);
      const tr = el('tr', { class: `Sheet-row${key === sel ? ' is-selected' : ''}${marks.has(key) ? ' is-checked' : ''}${opts.rowClass ? ` ${opts.rowClass(row)}` : ''}`, attrs: { 'aria-selected': String(key === sel) } },
        checks ? el('td', { class: 'Sheet-num' }, box([key], 'Check the row')) : null,
        numbers ? el('td', { class: 'Sheet-num' }, String(r + 1)) : null,
        ...opts.columns.map((column, c) => {
          const td = el('td', { class: `Sheet-cell${column.edit && opts.onEdit ? ' is-editable' : ''}${r === cell.row && c === cell.col ? ' is-active' : ''}`, style: { textAlign: column.align ?? '' } },
            column.render ? column.render(row) : text(valueOf(row, column)));
          // a second click on the same cell draws nothing: the double click finds its cell
          td.onclick = () => {
            if (cell.row === r && cell.col === c && key === sel) return;
            cell = { row: r, col: c };
            if (key !== sel) opts.onSelect?.(key, row);
            draw();
          };
          return td;
        }));
      return tr;
    };
    // the first rows of a group, the selected and the active row in them, and a row that shows more
    const limit = opts.limit ?? 200;
    let index = 0;
    const page = (name: string, rows: R[]): HTMLTableRowElement[] => {
      const start = index;
      let count = limit > 0 ? Math.max(limit, shownCount.get(name) ?? 0) : rows.length;
      const at = Math.max(rows.findIndex((row) => keyOf(row) === sel), cell.row - start);
      if (at >= count && at < rows.length) count = at + 1;
      const lines = rows.slice(0, count).map((row) => line(row, index++));
      index = start + rows.length;
      if (rows.length <= count) return lines;
      const more = el('tr', { class: 'Sheet-more' }, el('td', { colSpan: span }, `Show ${Math.min(limit, rows.length - count)} more of ${rows.length - count}`));
      more.onclick = () => {
        shownCount.set(name, count + limit);
        draw();
      };
      return [...lines, more];
    };
    const body = groups()?.flatMap((group) => {
      const open = isOpen(group.name);
      const header = el('tr', { class: `Sheet-group${open ? ' is-open' : ''}`, attrs: { 'aria-expanded': String(open) } },
        el('td', { colSpan: span }, checks ? box(group.rows.map(keyOf), `Check the group ${group.name}`) : null,
          el('span', { class: 'Sheet-twist' }, open ? '▾' : '▸'), group.name, el('span', { class: 'Sheet-count' }, String(group.rows.length))));
      header.onclick = () => {
        if (toggled.has(group.name)) toggled.delete(group.name);
        else toggled.add(group.name);
        cell.row = -1;
        draw();
      };
      return [header, ...(open ? page(group.name, group.rows) : [])];
    }) ?? page('', list);
    table.replaceChildren(el('thead', {}, head), el('tbody', {}, ...body));
    if (!current.length) table.append(el('tbody', {}, el('tr', {}, el('td', { class: 'Sheet-empty', colSpan: span }, opts.empty ?? 'No rows.'))));
  };

  const activeTd = (): HTMLTableCellElement | null => table.querySelector('td.is-active');
  const move = (rows: number, cols: number): void => {
    const list = visible();
    if (!list.length) return;
    const row = Math.max(0, Math.min(list.length - 1, (cell.row < 0 ? 0 : cell.row + rows)));
    const col = Math.max(0, Math.min(opts.columns.length - 1, cell.col + cols));
    const changed = row !== cell.row;
    cell = { row, col };
    if (changed) opts.onSelect?.(keyOf(list[row]!), list[row]!);
    draw();
    activeTd()?.scrollIntoView({ block: 'nearest' });
  };

  // the first click of a double click sets the active cell, and the page can
  // draw the sheet again in between: the second click finds a new cell
  root.addEventListener('dblclick', () => {
    const row = visible()[cell.row];
    const column = opts.columns[cell.col];
    const td = activeTd();
    if (row && column && td && !editing) editor(row, column, td);
  });

  root.addEventListener('keydown', (event) => {
    if (editing || event.ctrlKey || event.metaKey || event.altKey) return;
    const list = visible();
    const row = list[cell.row];
    const column = opts.columns[cell.col];
    const steps: Record<string, [number, number]> = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1], Tab: [0, event.shiftKey ? -1 : 1] };
    if (steps[event.key]) move(...steps[event.key]!);
    else if (event.key === 'Home') move(-list.length, 0);
    else if (event.key === 'End') move(list.length, 0);
    else if (row && column && (event.key === 'Enter' || event.key === 'F2')) editor(row, column, activeTd()!);
    else if (row && opts.checks && event.key === ' ') setMarks([keyOf(row)], !marks.has(keyOf(row)));
    else if (row && column?.edit && typeof column.edit === 'string' && event.key.length === 1) editor(row, column, activeTd()!, event.key);
    else return;
    event.preventDefault();
  });

  draw();
  return Object.assign(root, {
    update(next?: R[], more?: Partial<SheetOptions<R>>): void {
      if (next) current = next;
      if (more?.group !== undefined && more.group !== opts.group) {
        toggled.clear();
        shownCount.clear();
      }
      const before = opts.selected;
      if (more) opts = { ...opts, ...more };
      // a row selected from outside (the next clash…) shows: its group opens
      const row = opts.group && opts.selected && opts.selected !== before ? current.find((item) => keyOf(item) === opts.selected) : undefined;
      if (row && !isOpen(opts.group!(row))) {
        if (opts.groupsClosed) toggled.add(opts.group!(row));
        else toggled.delete(opts.group!(row));
      }
      if (!editing) draw();
    },
    rows: visible,
    checked: checkedKeys,
    check(keys: Iterable<string>): void {
      marks = new Set(keys);
      draw();
    },
  }) as Spreadsheet<R>;
}
