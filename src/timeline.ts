// This file was generated with the assistance of an AI coding tool.
//
// The time axis that the schedule and the resource loads share: weeks at a
// zoom, the month and week header with the status date, and the month lines
// behind the rows. Ported from the project review of Construction Protocol
// (review-ui.js: axis, timeHeader, gridLines).

import { el } from './dom.js';
import type { Child } from './dom.js';

/** A day as 'YYYY-MM-DD'. */
export type Day = string;

/** Where the time axis puts a day: x in px from the first week. */
export interface TimeAxis {
  /** the Mondays of the weeks shown */
  weeks: Day[];
  pxWeek: number;
  pxDay: number;
  origin: number;
  /** the width of all the weeks */
  span: number;
  /** room after the last week, for the labels of the last bars */
  tail: number;
  x(day: Day): number;
  xMs(ms: number): number;
  msAt(px: number): number;
}

export const DAY = 86400000;
export const parseDay = (day: Day): number => Date.parse(`${day}T00:00:00Z`);
export const shortDay = (day: Day | null | undefined): string => (day ? new Date(parseDay(day)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '—');
export const dmy = (day: Day | null | undefined): string => (day ? `${day.slice(8, 10)}-${day.slice(5, 7)}-${day.slice(2, 4)}` : '—');

/** The Mondays from the week of `first` to the week of `last`, both in. */
export function weeksBetween(first: Day, last: Day): Day[] {
  const start = parseDay(first);
  const monday = start - ((new Date(start).getUTCDay() + 6) % 7) * DAY;
  const weeks: Day[] = [];
  for (let ms = monday; ms <= parseDay(last); ms += 7 * DAY) weeks.push(new Date(ms).toISOString().slice(0, 10));
  return weeks.length ? weeks : [new Date(monday).toISOString().slice(0, 10)];
}

/**
 * The time axis of `weeks`: `pxWeek` px a week, or 'fit' to share `width`
 * (less the label column) between the weeks.
 */
export function timeAxis(weeks: Day[], { zoom = 'fit', width = 900, label = 260 }: { zoom?: 'fit' | number, width?: number, label?: number } = {}): TimeAxis {
  const tail = 64;
  const pxWeek = zoom === 'fit' ? Math.max(1.5, (width - label - tail - 16) / weeks.length) : zoom;
  const pxDay = pxWeek / 7;
  const origin = parseDay(weeks[0] ?? '1970-01-05');
  return {
    weeks, pxWeek, pxDay, origin, tail, span: weeks.length * pxWeek,
    x: (day) => ((parseDay(day) - origin) / DAY) * pxDay,
    xMs: (ms) => ((ms - origin) / DAY) * pxDay,
    msAt: (px) => origin + (px / pxDay) * DAY,
  };
}

/** The header row: `label` at the left, the months and the weeks, and the status date. */
export function timeHeader(a: TimeAxis, label: Child, { today = null, legend = '' }: { today?: Day | null, legend?: string } = {}): HTMLDivElement {
  const months = el('div', { class: 'Review-months', style: { width: `${a.span}px` } });
  let current = '';
  // A month name needs about 46px: in a narrow scale, name one month in two, three or more.
  const every = Math.max(1, Math.ceil(46 / (a.pxWeek * 4.35)));
  let count = -1;
  a.weeks.forEach((w, i) => {
    const month = w.slice(0, 7);
    if (month === current) return;
    current = month;
    count++;
    if (count % every) return;
    const d = new Date(parseDay(w));
    months.append(el('span', { style: { left: `${i * a.pxWeek}px` } }, d.toLocaleDateString('en-GB', { month: 'short', year: a.pxWeek > 20 || every > 1 || d.getUTCMonth() === 0 ? '2-digit' : undefined, timeZone: 'UTC' })));
  });
  const weeks = el('div', { class: 'Review-weeks', style: { width: `${a.span}px` } });
  if (a.pxWeek >= 40) a.weeks.forEach((w, i) => weeks.append(el('span', { style: { left: `${i * a.pxWeek}px`, width: `${a.pxWeek}px` } }, shortDay(w))));
  const track = el('div', { class: 'Review-track', style: { width: `${a.span}px` } }, months, weeks);
  if (today) track.append(el('em', { class: 'Review-today', style: { left: `${a.x(today)}px` } }));
  const head = typeof label === 'object' && label instanceof HTMLElement ? label : el('div', { class: 'Review-label' }, el('small', {}, legend));
  return el('div', { class: 'Review-row Review-axis' }, head, track);
}

/** The month lines and the status date, drawn once behind the rows. */
export function gridLines(a: TimeAxis, { left, today = null }: { left: number, today?: Day | null }): HTMLDivElement {
  const layer = el('div', { class: 'Review-grid', style: { left: `${left}px`, width: `${a.span}px` } });
  let current = '';
  a.weeks.forEach((w, i) => {
    if (w.slice(0, 7) === current) return;
    current = w.slice(0, 7);
    layer.append(el('i', { style: { left: `${i * a.pxWeek}px` } }));
  });
  if (today) layer.append(el('em', { style: { left: `${a.x(today)}px` } }));
  return layer;
}

/** The width of the label column of a sheet, from its CSS (--review-label). */
export const labelWidth = (sheet: HTMLElement, fallback = 260): number => parseFloat(window.getComputedStyle(sheet).getPropertyValue('--review-label')) || fallback;
