// Rows of data: a list of items, a grid of names and values, the card on
// top of an inspector, and the status bar.

import { checkbox, text } from './controls.js';
import { el, icon } from './dom.js';
import type { Child } from './dom.js';

/** A list of items, one under the other. */
export const list = (...items: Child[]): HTMLDivElement => el('div', { class: 'InputList' }, ...items);

export interface ListItemOptions {
  label: string;
  icon?: string;
  /** shows a checkbox with this value; a click on the item flips it */
  checked?: boolean;
  onToggle?(checked: boolean): void;
  /** buttons at the end of the item */
  actions?: HTMLElement[];
}

/** One item of a list: a checkbox, an icon, a label and buttons. */
export function listItem(options: ListItemOptions): HTMLLabelElement {
  return el('label', { class: 'InputListItem LabeledBoxItem' },
    options.checked === undefined ? null : checkbox(options.checked, options.onToggle),
    options.icon ? icon(options.icon, 'LabeledBoxItem-icon') : null,
    text(options.label, 'LabeledBoxItem-label'),
    el('div', { class: 'LabeledBoxItem-actions' }, ...options.actions ?? []),
  );
}

/** A name and its value. A value that is empty shows as a dash. */
export type GridRow = [name: string, value: string | number | null | undefined];

export interface PropertyGrid extends HTMLDivElement {
  setRows(rows: GridRow[]): void;
}

/**
 * Names and values in two columns. With a `title` it is a framed set; with
 * no rows it shows `emptyText`.
 */
export function propertyGrid(rows: GridRow[] = [], options: { title?: string, emptyText?: string } = {}): PropertyGrid {
  const body = el('div', { class: 'PropertyGrid-body' });
  const cell = (value: GridRow[1], className: string): HTMLDivElement => {
    const shown = value == null || value === '' ? '—' : String(value);
    return el('div', { class: `PropertyGrid-cell ${className}`, title: shown }, shown);
  };
  const root = el('div', { class: 'PropertyGrid' }, options.title ? text(options.title, 'PropertyGrid-title') : null, body);
  const setRows = (next: GridRow[]): void => {
    body.replaceChildren(...next.map(([name, value]) => el('div', { class: 'PropertyGrid-row' }, cell(name, 'PropertyGrid-label'), cell(value, 'PropertyGrid-value'))));
    if (!next.length && options.emptyText) body.append(text(options.emptyText, 'PropertyGrid-empty'));
  };
  setRows(rows);
  return Object.assign(root, { setRows });
}

export interface SummaryCard extends HTMLDivElement {
  set(title: string, subtitle?: string): void;
}

/** An icon beside a title and a subtitle: what the rows under it are about. */
export function summaryCard(iconName: string, title = '', subtitle = ''): SummaryCard {
  const first = text('', 'SummaryCard-title');
  const second = text('', 'SummaryCard-subtitle');
  const root = el('div', { class: 'SummaryCard' }, icon(iconName, 'SummaryCard-icon'), el('div', { class: 'SummaryCard-text' }, first, second));
  const set = (nextTitle: string, nextSubtitle = ''): void => {
    first.textContent = first.title = nextTitle;
    second.textContent = second.title = nextSubtitle;
    second.hidden = !nextSubtitle;
  };
  set(title, subtitle);
  return Object.assign(root, { set });
}

export interface StatusBar extends HTMLDivElement {
  /** shows a message and how far the work is: 0 to 1, or null while the end is not known */
  show(message: string, ratio?: number | null): void;
  /** shows a last message with the bar full, then hides after `delay` ms */
  settle(message: string, delay?: number): void;
}

/** A line of text with a progress bar. It is hidden until `show`. */
export function statusBar(): StatusBar {
  const message = text('', 'StatusBar-text');
  const fill = el('div', { class: 'StatusBar-fill' });
  const percentage = text('', 'StatusBar-percentage');
  const root = el('div', { class: 'StatusBar', hidden: true, role: 'status' }, message, el('div', { class: 'StatusBar-track' }, fill), percentage);
  let timer = 0;
  const show = (next: string, ratio: number | null = null): void => {
    clearTimeout(timer);
    const percent = ratio == null ? null : Math.round(Math.max(0, Math.min(1, ratio)) * 100);
    root.hidden = false;
    root.classList.toggle('is-indeterminate', percent == null);
    fill.style.width = percent == null ? '' : `${percent}%`;
    percentage.textContent = percent == null ? '' : `${percent}%`;
    message.textContent = next;
  };
  const settle = (next: string, delay = 700): void => {
    show(next, 1);
    timer = setTimeout(() => void (root.hidden = true), delay) as unknown as number;
  };
  return Object.assign(root, { show, settle });
}
