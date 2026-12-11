// This file was generated with the assistance of an AI coding tool.
//
// Resource loads: one row for each resource, with its load each week as a
// bar strip on the time axis of the schedule, in sections (crews,
// equipment, materials…). Ported from the project review of Construction
// Protocol (review-ui.js: renderResources, loadStrip).

import { el } from './dom.js';
import { gridLines, labelWidth, shortDay, timeAxis, timeHeader } from './timeline.js';
import type { Day, TimeAxis } from './timeline.js';

/** A resource and its load each week. */
export interface LoadRow {
  key: string;
  name: string;
  /** the line under the name */
  meta?: string;
  /** the load of each week of `weeks` */
  load: number[];
  unit?: string;
  /** the weeks it is on site: a light band behind the bars */
  onSite?: boolean[];
}

/** A section of resources. */
export interface LoadSection {
  title: string;
  rows: LoadRow[];
}

export interface LoadOptions {
  /** the Mondays of the weeks */
  weeks: Day[];
  today?: Day | null;
  zoom?: 'fit' | number;
  selected?: string | null;
  linked?: Set<string>;
  onSelect?(key: string): void;
}

export interface LoadSheet extends HTMLDivElement {
  update(sections?: LoadSection[], options?: Partial<LoadOptions>): void;
}

const SVG = 'http://www.w3.org/2000/svg';

function svg(tag: string, attrs: Record<string, string | number> = {}): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

function loadStrip(row: LoadRow, a: TimeAxis): SVGElement {
  const top = Math.max(1, ...row.load);
  const h = 26;
  const s = svg('svg', { width: a.span, height: h, class: 'Review-load' });
  row.onSite?.forEach((on, i) => {
    if (on) s.append(svg('rect', { x: i * a.pxWeek, y: 0, width: a.pxWeek, height: h, class: 'site' }));
  });
  row.load.forEach((v, i) => {
    if (!v) return;
    const bh = Math.max(1, (v / top) * (h - 3));
    const bar = svg('rect', { x: i * a.pxWeek + 1, y: h - bh, width: Math.max(1, a.pxWeek - 2), height: bh, class: 'bar' });
    const title = svg('title');
    title.textContent = `w/c ${shortDay(a.weeks[i])}: ${Math.round(v * 10) / 10} ${row.unit ?? ''}`;
    bar.append(title);
    s.append(bar);
  });
  return s;
}

/** The loads of the resources of `sections`, week by week. */
export function loads(sections: LoadSection[] = [], options: LoadOptions = { weeks: [] }): LoadSheet {
  const root = el('div', { class: 'Review-scroll' });
  let current = sections;
  let opts = options;

  const state = (key: string): string => {
    if (!opts.selected) return '';
    if (key === opts.selected) return ' is-selected';
    if (opts.linked?.has(key)) return ' is-linked';
    return ' is-other';
  };

  const draw = (): void => {
    root.classList.toggle('has-selection', Boolean(opts.selected));
    if (!opts.weeks.length || !current.some((section) => section.rows.length)) {
      root.replaceChildren(el('p', { class: 'Review-empty' }, 'No resource.'));
      return;
    }
    const sheet = el('div', { class: 'Review-sheet' });
    root.replaceChildren(sheet);
    const label = labelWidth(sheet);
    const a = timeAxis(opts.weeks, { zoom: opts.zoom ?? 'fit', width: root.clientWidth || 1200, label });
    sheet.style.width = `${label + a.span + a.tail}px`;
    sheet.append(timeHeader(a, null, { today: opts.today ?? null, legend: 'Load each week' }), gridLines(a, { left: label, today: opts.today ?? null }));
    for (const section of current) {
      if (!section.rows.length) continue;
      sheet.append(el('div', { class: 'Review-row Review-group' }, el('div', { class: 'Review-label' }, el('span', {}, section.title), el('small', {}, `${section.rows.length}`)), el('div', { class: 'Review-track', style: { width: `${a.span}px` } })));
      for (const r of section.rows) {
        sheet.append(el('div', { class: `Review-row Review-res${state(r.key)}`, data: { key: r.key }, onclick: () => opts.onSelect?.(r.key) },
          el('div', { class: 'Review-label', title: r.name }, el('span', {}, r.name), r.meta ? el('small', {}, r.meta) : null),
          el('div', { class: 'Review-track', style: { width: `${a.span}px` } }, loadStrip(r, a)),
        ));
      }
    }
  };

  const update = (next?: LoadSection[], more?: Partial<LoadOptions>): void => {
    if (next) current = next;
    if (more) opts = { ...opts, ...more };
    draw();
  };
  draw();
  return Object.assign(root, { update });
}
