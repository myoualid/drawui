// This file was generated with the assistance of an AI coding tool.
//
// The cash flow chart: the cost of each month as bars (work done, works to
// complete, contingency) and the cumulative cost as a line, with the
// milestones and the status date. Ported from the project review of
// Construction Protocol (cash-flow.js: cashFlowSvg).

import { el } from './dom.js';

/** One month of a cash flow. */
export interface CashFlowMonth {
  /** 'YYYY-MM' */
  key: string;
  /** the name under the bar: 'Mar 27' */
  label: string;
  done?: number;
  works: number;
  contingency: number;
  total: number;
  cumulative: number;
}

/** A cash flow, month by month. */
export interface CashFlow {
  /** the symbol before the amounts */
  currency: string;
  /** the sum of all the months */
  total: number;
  /** the cost to date that has no date: where the cumulative line starts */
  before?: number;
  /** the status date: the work done is on its left */
  status?: string | null;
  /** the contingency is spent on one day after the last works (else pro rata) */
  contingencyDay?: string | null;
  rows: CashFlowMonth[];
  /** milestones (and loan tranche dates: kind 'tranche') */
  marks?: { day: string, name: string, kind?: string }[];
}

/** The colours of a chart. */
export interface ChartTheme {
  done: string;
  bg: string;
  ink: string;
  dim: string;
  grid: string;
  works: string;
  contingency: string;
  line: string;
  marker: string;
  tranche: string;
}

export interface CashFlowOptions {
  width?: number;
  height?: number;
  /** 'dark', 'light', 'print' or colours; default: the theme of the page */
  theme?: 'dark' | 'light' | 'print' | ChartTheme;
  font?: number;
  /** 'both' (bars and line, two scales), 'bars' or 'line' */
  part?: 'both' | 'bars' | 'line';
}

const THEMES: Record<'dark' | 'light' | 'print', ChartTheme> = {
  dark: { done: '#7fbf6a', bg: 'transparent', ink: '#f3f4ea', dim: 'rgba(243,244,234,0.58)', grid: 'rgba(228,230,208,0.14)', works: '#2a9d8f', contingency: 'rgba(243,244,234,0.35)', line: '#d6e632', marker: 'rgba(243,244,234,0.45)', tranche: '#f2b84b' },
  light: { done: '#6aa84f', bg: 'transparent', ink: '#1d2430', dim: 'rgba(29,36,48,0.76)', grid: 'rgba(29,36,48,0.12)', works: '#1f8275', contingency: 'rgba(29,36,48,0.5)', line: '#1f3a5f', marker: 'rgba(29,36,48,0.76)', tranche: '#9a5b00' },
  print: { done: '#6aa84f', bg: '#ffffff', ink: '#1f3a5f', dim: '#555555', grid: '#d9d9d9', works: '#2a9d8f', contingency: '#c8c8c8', line: '#1f3a5f', marker: '#999999', tranche: '#c77d14' },
};

const parse = (day: string): number => Date.parse(`${day}T00:00:00Z`);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FONT = "Montserrat, 'Segoe UI', system-ui, sans-serif";
const escape = (text: string): string => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The month name of a 'YYYY-MM' key: 'Mar 27'. */
export const monthLabel = (key: string): string => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(2, 4)}`;

/** An amount in millions, with the currency symbol. */
export function millions(data: CashFlow, value: number): string {
  const m = value / 1e6;
  return `${data.currency}${m.toFixed(Math.abs(m) < 10 ? 3 : 2)}M`;
}

function niceStep(max: number, ticks = 5): number {
  const raw = Math.max(max, 1e-9) / ticks;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw) ?? 10 * p;
}

const themeOf = (theme: CashFlowOptions['theme']): ChartTheme => {
  if (typeof theme === 'object') return theme;
  if (theme) return THEMES[theme];
  return document.documentElement.dataset.theme === 'light' ? THEMES.light : THEMES.dark;
};

/** The chart as an SVG string. */
export function cashFlowSvg(data: CashFlow, { width = 1000, height = 380, theme, font = 12, part = 'both' }: CashFlowOptions = {}): string {
  const colours = themeOf(theme);
  const x0 = 0;
  const y0 = 0;
  const bars = part !== 'line';
  const line = part !== 'bars';
  const marks = data.marks ?? [];
  const pad = { left: 62 * font / 12, right: (part === 'both' ? 74 : 24) * font / 12, top: 16 + font * (part === 'line' ? 3 : 9), bottom: font * 3.2 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;
  const n = data.rows.length;
  if (!n) return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"></svg>`;
  const slot = W / n;
  // The value on each bar needs room above the highest bar.
  const barMax = Math.max(...data.rows.map((r) => r.total)) * (part === 'bars' ? 1.16 : 1);
  const barStep = niceStep(barMax);
  const barTop = Math.ceil(barMax / barStep) * barStep || barStep;
  const cumStep = niceStep(data.total);
  const cumTop = Math.ceil(data.total * 1.08 / cumStep) * cumStep || cumStep;
  const X = (i: number): number => x0 + pad.left + slot * (i + 0.5);
  const Yb = (v: number): number => y0 + pad.top + H * (1 - v / barTop);
  const Yc = (v: number): number => y0 + pad.top + H * (1 - v / cumTop);
  const first = parse(`${data.rows[0]!.key}-01`);
  const lastKey = data.rows.at(-1)!.key;
  const end = Date.UTC(Number(lastKey.slice(0, 4)), Number(lastKey.slice(5, 7)), 1);
  const Xd = (day: string): number => x0 + pad.left + W * (parse(day) - first) / (end - first);
  const out: string[] = [];
  const text = (x: number, y: number, s: string, { size = font, fill = colours.ink, anchor = 'middle', weight = 400, rotate = null as number | null } = {}): void => {
    out.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}"${rotate != null ? ` transform="rotate(${rotate} ${x.toFixed(1)} ${y.toFixed(1)})"` : ''}>${escape(s)}</text>`);
  };
  // the scale in millions when the amounts are large, else in units
  const scale = Math.max(barTop, cumTop) >= 1e6 ? 1e6 : 1;
  const unitName = scale === 1e6 ? 'million' : '';
  const tick = (v: number, step: number): string => (scale === 1e6 ? (v / 1e6).toFixed(step < 1e5 ? 2 : 1) : Math.round(v).toLocaleString('en-GB'));

  // grid and axes (the line alone: its own scale at the left)
  const [gTop, gStep, gY] = bars ? [barTop, barStep, Yb] : [cumTop, cumStep, Yc];
  for (let v = 0; v <= gTop + 1e-6; v += gStep) {
    out.push(`<line x1="${x0 + pad.left}" x2="${x0 + pad.left + W}" y1="${gY(v).toFixed(1)}" y2="${gY(v).toFixed(1)}" stroke="${colours.grid}" stroke-width="1"/>`);
    text(x0 + pad.left - 6, gY(v) + font * 0.35, tick(v, gStep), { anchor: 'end', fill: colours.dim });
  }
  if (part === 'both') for (let v = 0; v <= cumTop + 1e-6; v += cumStep) text(x0 + pad.left + W + 6, Yc(v) + font * 0.35, tick(v, cumStep), { anchor: 'start', fill: colours.dim });
  text(x0 + 14, y0 + pad.top + H / 2, bars ? `${data.currency} ${unitName} per month` : `${data.currency} ${unitName}, cumulative`, { rotate: -90, fill: colours.dim });
  if (part === 'both') text(x0 + width - 12, y0 + pad.top + H / 2, `${data.currency} ${unitName}, cumulative`, { rotate: 90, fill: colours.dim });

  // milestones and loan tranche dates
  // A label too close to the one before it is joined to it, so that no two labels overlap.
  const groups: { x: number, colour: string, labels: string[] }[] = [];
  for (const mk of marks) {
    const x = Xd(mk.day);
    if (x < x0 + pad.left || x > x0 + pad.left + W) continue;
    const colour = mk.kind === 'tranche' ? colours.tranche : colours.marker;
    out.push(`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y0 + pad.top}" y2="${y0 + pad.top + H}" stroke="${colour}" stroke-width="1" stroke-dasharray="2 3"><title>${escape(`${mk.name}: ${mk.day}`)}</title></line>`);
    const label = `${mk.name.replace(/ \(bank plan\)$/, '')} ${Number(mk.day.slice(8, 10))} ${MONTHS[Number(mk.day.slice(5, 7)) - 1]}`;
    const last = groups.at(-1);
    if (last && x - last.x < font * 1.05) last.labels.push(label);
    else groups.push({ x, colour, labels: [label] });
  }
  if (bars) for (const g of groups) text(g.x - 3, y0 + pad.top + 4, g.labels.join(' / '), { rotate: -90, anchor: 'end', size: font * 0.78, fill: g.colour });

  // bars
  const bw = Math.max(4, slot * 0.62);
  const amount = (v: number): string => `${data.currency}${v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(v >= 1e5 ? 0 : 1)}k` : Math.round(v)}`;
  data.rows.forEach((r, i) => {
    const x = X(i) - bw / 2;
    const dn = r.done ?? 0;
    text(X(i), y0 + pad.top + H + font * 1.4, r.label, { fill: colours.dim, size: font * (n > 24 ? 0.75 : 0.9) });
    if (!bars) return;
    if (dn > 0) out.push(`<rect x="${x.toFixed(1)}" y="${Yb(dn).toFixed(1)}" width="${bw.toFixed(1)}" height="${(Yb(0) - Yb(dn)).toFixed(1)}" fill="${colours.done}"><title>${escape(`${r.label}: works done ${amount(dn)}`)}</title></rect>`);
    if (r.works > 0) out.push(`<rect x="${x.toFixed(1)}" y="${Yb(dn + r.works).toFixed(1)}" width="${bw.toFixed(1)}" height="${(Yb(dn) - Yb(dn + r.works)).toFixed(1)}" fill="${colours.works}"><title>${escape(`${r.label}: works ${amount(r.works)}`)}</title></rect>`);
    if (r.contingency > 0) out.push(`<rect x="${x.toFixed(1)}" y="${Yb(r.total).toFixed(1)}" width="${bw.toFixed(1)}" height="${(Yb(dn + r.works) - Yb(r.total)).toFixed(1)}" fill="${colours.contingency}"><title>${escape(`${r.label}: contingency ${amount(r.contingency)}`)}</title></rect>`);
    // The bars alone: the value of each month above its bar (upright when the bar is narrow).
    if (part === 'bars' && r.total > 0) {
      if (slot < font * 5.2) text(X(i) + font * 0.3, Yb(r.total) - 4, amount(r.total), { rotate: -90, anchor: 'start', size: font * 0.78, weight: 600 });
      else text(X(i), Yb(r.total) - 5, amount(r.total), { size: font * 0.8, weight: 600 });
    }
  });

  // status date: the work done is on its left
  const hasDone = data.rows.some((r) => (r.done ?? 0) > 0);
  if (hasDone && data.status) {
    const xs = Xd(data.status);
    if (xs > x0 + pad.left && xs < x0 + pad.left + W) {
      out.push(`<line x1="${xs.toFixed(1)}" x2="${xs.toFixed(1)}" y1="${y0 + pad.top}" y2="${y0 + pad.top + H}" stroke="${colours.ink}" stroke-width="1.2"><title>${escape(`Status date ${data.status}`)}</title></line>`);
      text(xs + 4, part === 'bars' ? y0 + pad.top + font : y0 + pad.top + H - 6, 'Today', { anchor: 'start', size: font * 0.8, weight: 600 });
    }
  }

  // cumulative line, from zero (or the cost to date that has no dates) at the start of the first month
  if (line) {
    const pts = [[x0 + pad.left, Yc(data.before ?? 0)], ...data.rows.map((r, i) => [X(i), Yc(r.cumulative)])] as [number, number][];
    out.push(`<polyline points="${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" fill="none" stroke="${colours.line}" stroke-width="${font / 5}"/>`);
    data.rows.forEach((r, i) => {
      out.push(`<circle cx="${X(i).toFixed(1)}" cy="${Yc(r.cumulative).toFixed(1)}" r="${font / 4}" fill="${colours.line}"><title>${escape(`${r.label}: cumulative ${amount(r.cumulative)}`)}</title></circle>`);
      if (i % 3 === 0 || i === n - 1) text(X(i), Yc(r.cumulative) - font * 0.9, amount(r.cumulative), { size: font * 0.85, weight: 600 });
    });
  }

  // legend
  const ly = y0 + font * 1.2;
  let lx = x0 + pad.left;
  const key = (draw: (x: number, y: number) => string, label: string): void => {
    out.push(draw(lx, ly));
    text(lx + font * 1.6, ly + font * 0.4, label, { anchor: 'start', size: font * 0.9 });
    lx += font * 1.6 + label.length * font * 0.55 + font * 1.5;
  };
  const swatch = (fill: string) => (x: number, y: number): string => `<rect x="${x}" y="${y - font * 0.45}" width="${font * 1.1}" height="${font * 0.9}" fill="${fill}"/>`;
  const dash = (stroke: string) => (x: number, y: number): string => `<line x1="${x + font * 0.55}" x2="${x + font * 0.55}" y1="${y - font * 0.5}" y2="${y + font * 0.5}" stroke="${stroke}" stroke-dasharray="2 3"/>`;
  if (bars && hasDone) key(swatch(colours.done), 'Works done');
  if (bars) key(swatch(colours.works), 'Works, cost to complete');
  if (bars && data.rows.some((r) => r.contingency > 0)) key(swatch(colours.contingency), data.contingencyDay ? 'Contingency (after the last works)' : 'Contingency (pro rata)');
  if (line) key((x, y) => `<line x1="${x}" x2="${x + font * 1.1}" y1="${y}" y2="${y}" stroke="${colours.line}" stroke-width="${font / 5}"/>`, 'Cumulative, including the work done');
  if (bars && marks.length) key(dash(colours.marker), 'Milestone');
  if (bars && marks.some((m) => m.kind === 'tranche')) key(dash(colours.tranche), 'Loan tranche date');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}"><rect width="100%" height="100%" fill="${colours.bg}"/>${out.join('')}</svg>`;
}

/** The cash flow chart as an element, at the width of its container. */
export function cashFlowChart(data: CashFlow | null, options: CashFlowOptions = {}): HTMLDivElement & { update(next: CashFlow | null): void } {
  const root = el('div', { class: 'Review-chart' });
  let current = data;
  const draw = (): void => {
    if (!current?.rows.length) {
      root.replaceChildren(el('p', { class: 'Review-empty' }, 'No cost on the programme.'));
      return;
    }
    root.innerHTML = cashFlowSvg(current, { width: root.clientWidth || options.width || 900, ...options, ...root.clientWidth ? { width: root.clientWidth } : {} });
  };
  let width = 0;
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => {
    if (Math.abs(root.clientWidth - width) < 8) return;
    width = root.clientWidth;
    draw();
  }).observe(root);
  draw();
  return Object.assign(root, { update: (next: CashFlow | null) => { current = next; draw(); } });
}
