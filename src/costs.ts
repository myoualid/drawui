// This file was generated with the assistance of an AI coding tool.
//
// The cost plan: a tree of cost lines with their amounts in columns
// (budget, committed, spent, forecast, variance…) and a meter of what is
// spent and committed of the budget. Lines open and close. Ported from the
// project review of Construction Protocol (review-ui.js: renderCost).

import { el } from './dom.js';

/** A cost line, with its children. */
export interface CostLine {
  key: string;
  code: string;
  name: string;
  /** the amounts, by column id */
  amounts: Record<string, number | null | undefined>;
  /** small tags after the name: 'task', 'formula'… */
  tags?: string[];
  /** spent over the budget: the name shows red */
  over?: boolean;
  children?: CostLine[];
}

/** A column of amounts. */
export interface CostColumn {
  id: string;
  title: string;
}

export interface CostOptions {
  columns?: CostColumn[];
  /** the amount as text */
  money?(value: number): string;
  /** the line of the totals, as amounts by column id */
  total?: { name: string, amounts: Record<string, number | null | undefined> };
  /** shows the meter of spent ('actual') and committed of the budget */
  meter?: boolean;
  selected?: string | null;
  linked?: Set<string>;
  onSelect?(key: string): void;
}

export interface CostSheet extends HTMLDivElement {
  update(lines?: CostLine[], options?: CostOptions): void;
}

const COST_COLUMNS: CostColumn[] = [
  { id: 'budget', title: 'Budget' },
  { id: 'committed', title: 'Committed' },
  { id: 'actual', title: 'Spent' },
  { id: 'forecast', title: 'Forecast' },
  { id: 'variance', title: 'Variance' },
];

const MONEY = (value: number): string => Math.round(value).toLocaleString('en-GB');

/** The cost plan of `lines`. The top lines show open. */
export function costs(lines: CostLine[] = [], options: CostOptions = {}): CostSheet {
  const root = el('div', { class: 'Review-scroll' });
  const expanded = new Set<string>(lines.map((line) => line.key));
  let current = lines;
  let opts = options;

  const state = (key: string): string => {
    if (!opts.selected) return '';
    if (key === opts.selected) return ' is-selected';
    if (opts.linked?.has(key)) return ' is-linked';
    return ' is-other';
  };

  const draw = (): void => {
    const cols = opts.columns ?? COST_COLUMNS;
    const money = opts.money ?? MONEY;
    const shown = (value: number | null | undefined): string => (value == null ? '' : money(value));
    const grid = `minmax(280px, 1fr) repeat(${cols.length}, 112px)${opts.meter ? ' 160px' : ''}`;
    const line = (className: string, ...cells: HTMLElement[]): HTMLDivElement => el('div', { class: `Review-cost-row ${className}`, style: { gridTemplateColumns: grid } }, ...cells);
    root.classList.toggle('has-selection', Boolean(opts.selected));
    if (!current.length) {
      root.replaceChildren(el('p', { class: 'Review-empty' }, 'No cost plan.'));
      return;
    }
    const wrap = el('div', { class: 'Review-cost' });
    wrap.append(line('head', el('span', {}, 'WBS'), ...cols.map((c) => el('span', {}, c.title)), ...opts.meter ? [el('span', {}, 'Spent · committed of budget')] : []));

    const add = (r: CostLine, level: number): void => {
      const leaf = !r.children?.length;
      const open = expanded.has(r.key);
      const budget = Math.max(1, r.amounts.budget ?? 0);
      const pct = (v: number | null | undefined): string => `${Math.max(0, Math.min(100, ((v ?? 0) / budget) * 100))}%`;
      const variance = r.amounts.variance ?? 0;
      const row = line(`${state(r.key)}${r.over ? ' over' : ''}${leaf ? '' : ' branch'}${open ? ' open' : ''}`,
        el('span', { style: { paddingLeft: `${level * 12}px` } },
          leaf ? el('i', { class: 'Review-twist' }) : el('i', {
            class: 'Review-twist', title: open ? 'Close' : 'Open', onclick: (e) => {
              e.stopPropagation();
              if (expanded.has(r.key)) expanded.delete(r.key);
              else expanded.add(r.key);
              draw();
            },
          }, open ? '▾' : '▸'),
          el('code', {}, r.code), ` ${r.name}`,
          ...(r.tags ?? []).map((tag) => el('small', { class: 'Review-tag' }, tag)),
        ),
        ...cols.map((c) => el('span', { class: c.id === 'variance' ? (variance < 0 ? 'neg' : variance > 0 ? 'pos' : '') : '' }, shown(r.amounts[c.id]))),
        ...opts.meter ? [el('span', { class: 'Review-meter', title: `Spent ${shown(r.amounts.actual)} · committed ${shown(r.amounts.committed)} · budget ${shown(r.amounts.budget)}` },
          el('i', { class: 'committed', style: { width: pct(r.amounts.committed) } }), el('i', { class: 'spent', style: { width: pct(r.amounts.actual) } }),
          r.over ? el('i', { class: 'overrun' }) : null,
        )] : [],
      );
      row.dataset.key = r.key;
      row.onclick = () => opts.onSelect?.(r.key);
      wrap.append(row);
      if (open) for (const child of r.children ?? []) add(child, level + 1);
    };

    for (const r of current) add(r, 0);
    if (opts.total) wrap.append(line('total', el('span', {}, opts.total.name), ...cols.map((c) => el('span', {}, shown(opts.total!.amounts[c.id]))), ...opts.meter ? [el('span')] : []));
    root.replaceChildren(wrap);
  };

  const update = (next?: CostLine[], more?: CostOptions): void => {
    if (next) {
      current = next;
      for (const line of next) expanded.add(line.key);
    }
    if (more) opts = { ...opts, ...more };
    draw();
  };
  draw();
  return Object.assign(root, { update });
}
