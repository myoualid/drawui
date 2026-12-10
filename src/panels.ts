// What holds other widgets: a section that collapses, tabs, and a dialog
// that floats over the page.

import { iconButton, text } from './controls.js';
import { el, icon, layoutChanged, onDrag } from './dom.js';
import type { Child } from './dom.js';

function header(title: string, iconName: string | undefined, leading: Child, actions: Child[]): HTMLDivElement {
  return el('div', { class: 'Header' },
    el('div', { class: 'Header-title' }, leading, iconName ? icon(iconName) : null, text(title)),
    el('div', { class: 'Header-actions' }, ...actions),
  );
}

export interface SectionOptions {
  title: string;
  icon?: string;
  /** closed at the start */
  collapsed?: boolean;
  /** buttons at the end of the header */
  actions?: HTMLElement[];
}

/** A section: add to `body`, open or close it with `toggle`. */
export interface Section extends HTMLDivElement {
  header: HTMLDivElement;
  body: HTMLDivElement;
  /** true opens, false closes, nothing flips */
  toggle(open?: boolean): void;
}

/** A titled group of widgets. A click on its header closes and opens it. */
export function section(options: SectionOptions, ...children: Child[]): Section {
  const mark = text('', 'CollapsiblePanel-toggle');
  const head = header(options.title, options.icon, mark, options.actions ?? []);
  const body = el('div', { class: 'PanelContent' }, ...children);
  const root = el('div', { class: 'Rectangle Panel CollapsiblePanel' }, head, body);
  const toggle = (open = root.classList.contains('collapsed')): void => {
    root.classList.toggle('collapsed', !open);
    mark.textContent = open ? '▾' : '▸';
    head.ariaExpanded = String(open);
  };
  Object.assign(head, { tabIndex: 0, role: 'button' });
  head.addEventListener('click', (event) => {
    if (!(event.target as Element).closest('button, input, select')) toggle();
  });
  head.addEventListener('keydown', (event) => {
    if (event.target !== head || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    toggle();
  });
  toggle(!options.collapsed);
  return Object.assign(root, { header: head, body, toggle });
}

export interface TabSpec {
  id: string;
  label: string;
  icon?: string;
  /** shown while the tab is selected */
  content?: HTMLElement;
}

export interface Tabs extends HTMLDivElement {
  /** the id of the selected tab */
  selected: string;
  /** selects a tab; `onSelect` is not called */
  select(id: string): void;
  add(tab: TabSpec): void;
}

/** A tab strip over the content of the selected tab. `onSelect` gets the tab the user clicks. */
export function tabs(items: TabSpec[], onSelect?: (id: string) => void): Tabs {
  const strip = el('div', { class: 'TabView-tabs', role: 'tablist' });
  const content = el('div', { class: 'TabView-content' });
  const root = Object.assign(el('div', { class: 'TabView' }, strip, content), {
    selected: '',
    select(id: string): void {
      root.selected = id;
      for (const tab of strip.children as HTMLCollectionOf<HTMLElement>) {
        const on = tab.dataset.tab === id;
        tab.classList.toggle('selected', on);
        tab.ariaSelected = String(on);
      }
      for (const page of content.children as HTMLCollectionOf<HTMLElement>) page.hidden = page.dataset.tab !== id;
      layoutChanged();
    },
    add(tab: TabSpec): void {
      strip.append(el('div', {
        class: 'Tab',
        role: 'tab',
        data: { tab: tab.id },
        onclick: () => {
          root.select(tab.id);
          onSelect?.(tab.id);
        },
      }, tab.icon ? icon(tab.icon) : null, text(tab.label, 'Title')));
      if (tab.content) {
        tab.content.dataset.tab = tab.id;
        content.append(tab.content);
      }
      root.select(root.selected || tab.id);
    },
  });
  for (const item of items) root.add(item);
  return root;
}

export interface DialogOptions {
  title: string;
  icon?: string;
  /** a CSS width; 22rem when not given */
  width?: string;
  /** a CSS height the dialog does not pass: its content scrolls */
  maxHeight?: string;
  /** the dialog opened (true) or closed (false) */
  onToggle?(open: boolean): void;
}

/** A dialog: `open` says if it shows, `toggle` shows and hides it. */
export interface Dialog extends HTMLDialogElement {
  body: HTMLDivElement;
  setTitle(title: string): void;
  /** true shows, false hides, nothing flips */
  toggle(open?: boolean): void;
}

/**
 * A window over the page that does not block it. It shows in the middle;
 * the user drags it by its header and closes it with its ✕.
 */
export function dialog(options: DialogOptions, ...children: Child[]): Dialog {
  const close = iconButton('close', 'Close', () => root.close());
  close.classList.add('Panel-close');
  const head = header(options.title, options.icon, null, [close]);
  const body = el('div', { class: 'PanelContent' }, ...children);
  const root = Object.assign(el('dialog', { class: 'Rectangle Panel FloatingDialog' }, head, body), {
    body,
    setTitle(title: string): void {
      head.querySelector('.Text')!.textContent = title;
    },
    toggle(open = !root.open): void {
      if (open === root.open) return;
      if (!open) return root.close();
      if (!root.isConnected) document.body.append(root);
      root.show();
      options.onToggle?.(true);
    },
  });
  Object.assign(root.style, { width: options.width ?? '22rem', maxHeight: options.maxHeight ?? '' });
  root.addEventListener('close', () => options.onToggle?.(false));
  let origin = { left: 0, top: 0 };
  onDrag(head, {
    start: (event) => {
      if ((event.target as Element).closest('button')) return false;
      origin = root.getBoundingClientRect();
    },
    move: (dx, dy) => Object.assign(root.style, { margin: '0', inset: 'auto', left: `${origin.left + dx}px`, top: `${Math.max(0, origin.top + dy)}px` }),
  });
  return root;
}
