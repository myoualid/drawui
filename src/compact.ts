// This file was generated with the assistance of an AI coding tool.
//
// A small screen: a phone, or a tablet held upright. The workspace and the
// sheet bar follow the same rule, so that each page of an application
// changes its layout at the same size.
//
// On a small screen the view of a page fills it, and a bar at the foot opens
// one panel at a time over the view: the sheet bar. A selection (an
// inspector) can cover the open panel; its close button gives the panel back.

import { button } from './controls.js';
import { el } from './dom.js';

/** Pixels: a window this wide or narrower is small. */
const COMPACT_WIDTH = 900;

/**
 * Whether a page of this size is compact: upright, or narrow, or a touch
 * screen whose short side is narrow.
 */
export function isCompact(width: number, height: number): boolean {
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  return height > width || width <= COMPACT_WIDTH || (coarse && Math.min(width, height) <= COMPACT_WIDTH);
}

/**
 * Follows the size of an element: it has the class `is-compact` while it is
 * compact, and `is-portrait` or `is-landscape` with it. A page styles its
 * small layout with these classes, not with a media query of its own.
 * Returns a function that stops it.
 */
export function watchCompact(element: HTMLElement, onChange?: (on: boolean, portrait: boolean) => void): () => void {
  let state = '';
  const measure = (): void => {
    const { clientWidth: width, clientHeight: height } = element;
    if (!width || !height) return;
    const on = isCompact(width, height);
    const portrait = height > width;
    const next = `${on}:${portrait}`;
    if (next === state) return;
    state = next;
    element.classList.toggle('is-compact', on);
    element.classList.toggle('is-portrait', on && portrait);
    element.classList.toggle('is-landscape', on && !portrait);
    onChange?.(on, portrait);
  };
  const observer = new ResizeObserver(measure);
  observer.observe(element);
  measure();
  return () => observer.disconnect();
}

/** A panel that the sheet bar opens. */
export interface SheetItem {
  id: string;
  label: string;
  icon: string;
  /** the panel: on a small screen it shows only while it is open */
  panel: HTMLElement;
  /** whether the bar has a button for it now (default: always) */
  when?: () => boolean;
}

export interface SheetBarOptions {
  /** the element that has the panels: it gets `is-compact` on a small screen */
  root: HTMLElement;
  items: SheetItem[];
  /** more buttons at the end of the bar, for example Fit */
  actions?: HTMLElement[];
  /** whether a selection covers the open panel now */
  covered?: () => boolean;
  /** the panel that opens, or null when they all close */
  onChange?: (id: string | null) => void;
}

/** The bar at the foot of a small screen. */
export interface SheetBar extends HTMLElement {
  /** the id of the open panel, or null */
  readonly opened: string | null;
  /** opens a panel, or closes them all with null */
  show(id: string | null): void;
  /** shows the panels again after the page changed: their buttons and the cover */
  refresh(): void;
}

/**
 * A bar that opens one panel at a time on a small screen. On a large screen
 * it does not show, and the panels are as the page puts them.
 */
export function sheetBar(options: SheetBarOptions): SheetBar {
  const { root, items } = options;
  let opened: string | null = null;
  let compact = false;
  const buttons = items.map((item) => {
    const control = button(item.label, () => bar.show(opened === item.id ? null : item.id), item.icon);
    control.dataset.sheet = item.id;
    return control;
  });
  const bar = el('nav', { class: 'SheetBar' }, ...buttons, ...(options.actions ?? [])) as unknown as SheetBar;
  const refresh = (): void => {
    const covered = compact && Boolean(options.covered?.());
    items.forEach((item, i) => {
      const control = buttons[i]!;
      control.hidden = item.when ? !item.when() : false;
      if (control.hidden && opened === item.id) opened = null;
      control.classList.toggle('active', opened === item.id && !covered);
      item.panel.classList.toggle('is-sheet-closed', compact && (covered || opened !== item.id));
    });
  };
  Object.defineProperty(bar, 'opened', { get: () => opened });
  bar.show = (id) => {
    if (id === opened) return;
    opened = id;
    refresh();
    options.onChange?.(id);
  };
  bar.refresh = refresh;
  watchCompact(root, (on) => {
    compact = on;
    refresh();
  });
  return bar;
}
