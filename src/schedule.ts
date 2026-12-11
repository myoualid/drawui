// This file was generated with the assistance of an AI coding tool.
//
// The schedule: a task list with its columns at the left (WBS code, name,
// start, end, duration, float, progress) and a Gantt chart at the right
// (live bars on the baseline, summary bars, milestones, links, status
// date). Groups open and close. Ported from the project review of
// Construction Protocol (review-ui.js: renderSchedule, columns, nameCell,
// taskRow, linkLayer); the groups come from the task tree here.

import { el } from './dom.js';
import { dmy, gridLines, labelWidth, shortDay, timeAxis, timeHeader, weeksBetween } from './timeline.js';
import type { Day, TimeAxis } from './timeline.js';

/** A task, or a group of tasks when it has children. */
export interface ScheduleTask {
  /** the key of the task for the selection */
  key: string;
  name: string;
  /** the code before the name: the WBS code or the identification */
  code?: string;
  start: Day | null;
  finish: Day | null;
  baselineStart?: Day | null;
  baselineFinish?: Day | null;
  /** working days */
  duration?: number | null;
  /** total float, working days */
  float?: number | null;
  critical?: boolean;
  /** 0 to 1 */
  completion?: number | null;
  milestone?: boolean;
  /** days late */
  slip?: number;
  /** the label after the bar, as the budget */
  amount?: string;
  /** the tooltip of the row */
  tip?: string;
  children?: ScheduleTask[];
}

/** A link between two tasks, by key. */
export interface ScheduleLink {
  from: string;
  to: string;
  type?: string;
}

export interface ScheduleOptions {
  /** the name of the row with the sum of all the tasks; none when not given */
  title?: string;
  today?: Day | null;
  links?: ScheduleLink[];
  showLinks?: boolean;
  /** px a week, or 'fit' (default) */
  zoom?: 'fit' | number;
  selected?: string | null;
  /** the keys linked to the selection: they light up, the rest dims */
  linked?: Set<string>;
  onSelect?(key: string): void;
}

export interface ScheduleSheet extends HTMLDivElement {
  /** draws the tasks again, with the options given merged on the others */
  update(tasks?: ScheduleTask[], options?: ScheduleOptions): void;
}

interface Bounds {
  start: Day;
  finish: Day;
  done: number;
}

function leaves(tasks: ScheduleTask[]): ScheduleTask[] {
  return tasks.flatMap((task) => (task.children?.length ? leaves(task.children) : [task]));
}

function bounds(list: ScheduleTask[]): Bounds | null {
  const dated = list.filter((t) => t.start && t.finish);
  if (!dated.length) return null;
  let start = dated[0]!.start!;
  let finish = dated[0]!.finish!;
  let weighted = 0;
  let duration = 0;
  for (const t of dated) {
    if (t.start! < start) start = t.start!;
    if (t.finish! > finish) finish = t.finish!;
    weighted += (t.completion ?? 0) * (t.duration ?? 0);
    duration += t.duration ?? 0;
  }
  // Milestones have no duration: a group of milestones only counts the ones reached.
  if (!duration) return { start, finish, done: dated.filter((t) => (t.completion ?? 0) >= 1).length / dated.length };
  return { start, finish, done: weighted / Math.max(1, duration) };
}

/** The columns of a row: the WBS code (before the name), then start, end, duration, float, progress. */
function columns({ code = '', start, finish, duration = null, float = null, done = 0, critical = false, milestone = false }: { code?: string, start: Day | null, finish: Day | null, duration?: number | null, float?: number | null, done?: number, critical?: boolean, milestone?: boolean }): HTMLSpanElement[] {
  const wbs = el('span', { class: 'Review-col is-wbs', title: code }, code ? el('code', {}, code) : '');
  // A milestone is a date, not a task with a duration: one date, no duration, reached or to come.
  if (milestone) return [
    wbs,
    el('span', { class: 'Review-when is-start' }, ''),
    el('span', { class: 'Review-when is-end' }, dmy(finish)),
    el('span', { class: 'Review-col is-duration is-mile', title: 'Milestone: a date, no duration' }, '◆'),
    el('span', { class: 'Review-col is-float' }, ''),
    el('span', { class: `Review-col is-progress is-text${done >= 1 ? ' is-done' : ''}` }, done >= 1 ? 'Reached' : 'To come'),
  ];
  return [
    wbs,
    el('span', { class: 'Review-when is-start' }, dmy(start)),
    el('span', { class: 'Review-when is-end' }, dmy(finish)),
    el('span', { class: 'Review-col is-duration', title: duration == null ? '' : `${duration} working days` }, duration == null ? '' : `${duration}d`),
    el('span', { class: `Review-col is-float${critical ? ' is-critical' : ''}`, title: critical ? 'Critical: no float' : '' }, float == null ? '' : `${float}d`),
    el('span', { class: `Review-col is-progress${done >= 1 ? ' is-done' : ''}` },
      el('i', {}, el('b', { style: { width: `${Math.round(done * 100)}%` } })), `${Math.round(done * 100)}%`),
  ];
}

/** Code and name on the first line, indented with the parent. */
function nameCell(depth: number, { twist, title }: { twist: HTMLElement, title: string }): HTMLSpanElement {
  return el('span', { class: 'Review-name', style: { paddingLeft: `${depth * 14}px` } },
    el('span', { class: 'Review-line' }, twist, el('span', { class: 'Review-title' }, title)),
  );
}

/** The column titles of the schedule. */
function columnHead(): HTMLDivElement {
  return el('div', { class: 'Review-label Review-colhead', title: 'Baseline (thin) · live (bar) · status date' },
    el('span', { class: 'Review-col is-wbs' }, 'WBS code'),
    el('span', { class: 'Review-name' }, el('span', { class: 'Review-title' }, 'Task')),
    el('span', { class: 'Review-when is-start' }, 'Start'),
    el('span', { class: 'Review-when is-end' }, 'End'),
    el('span', { class: 'Review-col is-duration', title: 'Duration, working days' }, 'Duration'),
    el('span', { class: 'Review-col is-float', title: 'Total float, working days' }, 'Float'),
    el('span', { class: 'Review-col is-progress' }, 'Progress'),
  );
}

/**
 * The schedule of `tasks` (a tree: a task with children is a group). A click
 * on a group opens or closes it; a click on a task calls `onSelect`.
 */
export function schedule(tasks: ScheduleTask[] = [], options: ScheduleOptions = {}): ScheduleSheet {
  const root = el('div', { class: 'Review-scroll' });
  const collapsed = new Set<string>();
  let current = tasks;
  let opts = options;

  const state = (key: string): string => {
    if (!opts.selected) return '';
    if (key === opts.selected) return ' is-selected';
    if (opts.linked?.has(key)) return ' is-linked';
    return ' is-other';
  };

  const draw = (): void => {
    const all = leaves(current);
    const span = bounds(all);
    root.classList.toggle('has-selection', Boolean(opts.selected));
    if (!span) {
      root.replaceChildren(el('p', { class: 'Review-empty' }, 'No dated task.'));
      return;
    }
    const sheet = el('div', { class: 'Review-sheet is-dated' });
    root.replaceChildren(sheet);
    const label = labelWidth(sheet, 640);
    const a = timeAxis(weeksBetween(span.start, span.finish), { zoom: opts.zoom ?? 'fit', width: root.clientWidth || 1200, label });
    sheet.style.width = `${label + a.span + a.tail}px`;
    sheet.append(timeHeader(a, columnHead(), { today: opts.today ?? null }), gridLines(a, { left: label, today: opts.today ?? null }));
    const w = (from: Day, to: Day): number => Math.max(3, a.x(to) - a.x(from) + a.pxDay);

    const summary = ({ start, finish, done }: Bounds): HTMLElement => el('i', {
      class: 'Review-summary',
      style: { left: `${a.x(start)}px`, width: `${w(start, finish)}px` },
    }, el('b', { style: { width: `${done * 100}%` } }));

    const branch = (key: string, depth: number, code: string, title: string, list: ScheduleTask[]): boolean => {
      const open = !collapsed.has(key);
      const b = bounds(leaves(list));
      const cols = columns({ code, start: b?.start ?? null, finish: b?.finish ?? null, done: b?.done ?? 0 });
      sheet.append(el('div', { class: 'Review-row Review-group' },
        el('div', {
          class: 'Review-label', onclick: () => {
            if (collapsed.has(key)) collapsed.delete(key);
            else collapsed.add(key);
            draw();
          },
        },
        cols[0]!,
        nameCell(depth, { twist: el('i', { class: 'Review-twist' }, open ? '▾' : '▸'), title: `${title} (${leaves(list).length})` }),
        ...cols.slice(1),
        ),
        el('div', { class: 'Review-track', style: { width: `${a.span}px` } }, b ? summary(b) : null),
      ));
      return open;
    };

    const taskRow = (t: ScheduleTask, depth: number): HTMLDivElement => {
      const done = t.completion ?? 0;
      const select = (): void => opts.onSelect?.(t.key);
      if (t.milestone && t.finish) {
        // A milestone: a diamond on its date, with the date beside it. No bar, no duration.
        const reached = done >= 1;
        const cols = columns({ code: t.code, start: null, finish: t.finish, done, milestone: true });
        const tip = `Milestone: ${t.name}\n${dmy(t.finish)} · ${reached ? 'reached' : 'to come'}`;
        return el('div', { class: `Review-row Review-task is-milestone${state(t.key)}`, data: { key: t.key }, onclick: select },
          el('div', { class: 'Review-label', title: tip }, cols[0]!, nameCell(depth, { twist: el('i', { class: 'Review-twist Review-mile' }, '◆'), title: t.name }), ...cols.slice(1)),
          el('div', { class: 'Review-track', style: { width: `${a.span}px` } },
            el('i', { class: `Review-diamond${reached ? ' done' : ''}`, style: { left: `${a.x(t.finish) + a.pxDay / 2}px` }, title: tip }),
            el('span', { class: 'Review-bar-label', style: { left: `${a.x(t.finish) + a.pxDay / 2 + 11}px` } }, shortDay(t.finish)),
          ),
        );
      }
      const cls = ['live', t.critical ? 'critical' : '', (t.slip ?? 0) > 0 ? 'late' : '', done >= 1 ? 'done' : ''].filter(Boolean).join(' ');
      const cols = columns({ code: t.code, start: t.start, finish: t.finish, duration: t.duration ?? null, float: t.float ?? null, done, critical: t.critical });
      const track = el('div', { class: 'Review-track', style: { width: `${a.span}px` } });
      if (t.baselineStart && t.baselineFinish) track.append(el('i', { class: 'Review-base', style: { left: `${a.x(t.baselineStart)}px`, width: `${w(t.baselineStart, t.baselineFinish)}px` } }));
      if (t.start && t.finish) {
        track.append(el('i', { class: `Review-bar ${cls}`, style: { left: `${a.x(t.start)}px`, width: `${w(t.start, t.finish)}px` }, title: `${t.name}\n${dmy(t.start)} – ${dmy(t.finish)}${t.baselineStart ? ` · baseline ${dmy(t.baselineStart)} – ${dmy(t.baselineFinish)}` : ''}` },
          el('b', { style: { width: `${done * 100}%` } })));
        if (t.amount) track.append(el('span', { class: 'Review-bar-label', style: { left: `${a.x(t.finish) + a.pxDay + 4}px` } }, t.amount));
      }
      return el('div', { class: `Review-row Review-task${state(t.key)}`, data: { key: t.key }, onclick: select },
        el('div', { class: 'Review-label', title: t.tip ?? `${t.name}${(t.slip ?? 0) > 0 ? `\n${t.slip} days late` : ''}` }, cols[0]!, nameCell(depth, { twist: el('i', { class: 'Review-twist' }), title: t.name }), ...cols.slice(1)),
        track,
      );
    };

    const walk = (list: ScheduleTask[], depth: number): void => {
      for (const t of list) {
        if (t.children?.length) {
          if (branch(t.key, depth, t.code ?? '', t.name, t.children)) walk(t.children, depth + 1);
        } else sheet.append(taskRow(t, depth));
      }
    };

    // Root row: the sum of all the tasks.
    if (opts.title) {
      if (branch('', 0, '', opts.title, current)) walk(current, 1);
    } else walk(current, 0);
    requestAnimationFrame(() => linkLayer(sheet, a, all));
  };

  /**
   * After the sheet is on the page: put the grid on the real left edge of the
   * timeline, and with showLinks, draw the links between the task rows shown.
   */
  const linkLayer = (sheet: HTMLElement, a: TimeAxis, all: ScheduleTask[]): void => {
    if (!sheet.isConnected) return;
    const head = sheet.querySelector<HTMLElement>('.Review-axis .Review-track');
    const left = head ? head.offsetLeft : labelWidth(sheet, 640);
    const grid = sheet.querySelector<HTMLElement>(':scope > .Review-grid');
    if (grid) grid.style.left = `${left}px`;
    if (!opts.showLinks || !opts.links?.length) return;
    const byKey = new Map(all.map((t) => [t.key, t]));
    const rowY = new Map<string, number>();
    for (const row of sheet.querySelectorAll<HTMLElement>(':scope > .Review-task[data-key]')) rowY.set(row.dataset.key!, row.offsetTop + row.offsetHeight / 2);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'Review-links');
    Object.assign(svg.style, { left: `${left}px`, width: `${a.span}px`, height: `${sheet.scrollHeight}px` });
    const paths: string[] = [];
    for (const l of opts.links) {
      const type = l.type ?? 'FINISH_START';
      if (!['FINISH_START', 'START_START'].includes(type)) continue;
      const p = byKey.get(l.from);
      const s = byKey.get(l.to);
      if (!p?.start || !p.finish || !s?.start) continue;
      const yp = rowY.get(p.key);
      const ys = rowY.get(s.key);
      if (yp == null || ys == null) continue;
      const xp = type === 'FINISH_START' ? a.x(p.finish) + a.pxDay : a.x(p.start);
      const xs = a.x(s.start) + (s.milestone ? a.pxDay / 2 : Math.min(6, a.pxDay));
      const xv = Math.max(xp + 4, xs);
      const down = ys > yp;
      const ye = ys + (down ? -7 : 7);
      paths.push(`<path d="M${xp.toFixed(1)} ${yp.toFixed(1)} H${xv.toFixed(1)} V${ye.toFixed(1)}"/>`,
        `<path class="tip" d="M${(xv - 3).toFixed(1)} ${(ye - (down ? 4 : -4)).toFixed(1)} L${(xv + 3).toFixed(1)} ${(ye - (down ? 4 : -4)).toFixed(1)} L${xv.toFixed(1)} ${ye.toFixed(1)} Z"/>`);
    }
    svg.innerHTML = paths.join('');
    sheet.append(svg);
  };

  const update = (next?: ScheduleTask[], more?: ScheduleOptions): void => {
    if (next) current = next;
    if (more) opts = { ...opts, ...more };
    draw();
  };
  // 'fit' shares the width: draw again when it changes.
  let width = 0;
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => {
    if (Math.abs(root.clientWidth - width) < 8) return;
    width = root.clientWidth;
    draw();
  }).observe(root);
  draw();
  return Object.assign(root, { update });
}
