// A hierarchy, two ways: a tree that opens in place, and a list that shows
// one level at a time. Both read the items through the same options.

import { caption, text } from './controls.js';
import { el, icon } from './dom.js';

/** How a tree or a drill-down list reads an item of yours. */
export interface HierarchyOptions<T> {
  id(item: T): string;
  label(item: T): string;
  children(item: T): T[];
  /** small text after the label */
  subtitle?(item: T): string;
  /** buttons at the end of the row */
  actions?(item: T): HTMLElement[];
  /** class names for the row: a state your styles show */
  rowClass?(item: T): string;
  /** a click on the row, or Enter on it */
  onClick?(item: T, event: MouseEvent | KeyboardEvent): void;
  /** what shows in place of no rows */
  emptyText?(parent: T | null): string;
}

type Prefix = 'TreeView' | 'NavigationList';

// The row of an item: [ start ] label subtitle [ actions ] [ end ].
function rowOf<T>(prefix: Prefix, options: HierarchyOptions<T>, item: T, selected: string | null, start: HTMLElement | null, end: HTMLElement | null): HTMLDivElement {
  const subtitle = options.subtitle?.(item);
  const actions = options.actions?.(item) ?? [];
  const row = el('div', {
    class: `${prefix}-item ${options.rowClass?.(item) ?? ''}`.trim(),
    tabIndex: 0,
    onclick: (event) => {
      if (!(event.target as Element).closest('button, [role=button]')) options.onClick?.(item, event);
    },
    onkeydown: (event) => {
      if (event.target !== row || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      options.onClick?.(item, event);
    },
  },
  start,
  text(options.label(item), `${prefix}-label`),
  subtitle ? Object.assign(caption(subtitle), { className: `Caption ${prefix}-subtitle` }) : null,
  actions.length ? el('div', { class: `${prefix}-actions` }, ...actions) : null,
  end,
  );
  row.classList.toggle('is-selected', options.id(item) === selected);
  return row;
}

const empty = (prefix: Prefix, message: string | undefined): HTMLElement | '' => (message ? text(message, `${prefix}-empty`) : '');

export interface Tree<T> extends HTMLDivElement {
  /** the ids of the open rows; change it, then `refresh` */
  expanded: Set<string>;
  /** sets the roots, opens each root, and draws */
  setData(roots: T[]): void;
  /** draws again from the same items: call it when they changed */
  refresh(): void;
  /** marks the row with this id as selected; null marks none */
  select(id: string | null): void;
}

/** A tree: each row with children opens in place. */
export function tree<T>(options: HierarchyOptions<T>): Tree<T> {
  const content = el('div', { class: 'TreeView-content' });
  const state = { roots: [] as T[], selected: null as string | null };
  const draw = (item: T, depth: number, into: HTMLElement): void => {
    const id = options.id(item);
    const children = options.children(item);
    const open = children.length > 0 && root.expanded.has(id);
    const toggle = el('div', { class: `TreeView-toggle ${children.length ? '' : 'is-leaf'}`.trim() });
    if (children.length) {
      Object.assign(toggle, { role: 'button', ariaLabel: open ? 'Collapse' : 'Expand' });
      toggle.append(icon(open ? 'expand_more' : 'chevron_right'));
      toggle.onclick = () => {
        if (!root.expanded.delete(id)) root.expanded.add(id);
        root.refresh();
      };
    }
    const row = rowOf('TreeView', options, item, state.selected, toggle, null);
    Object.assign(row, { role: 'treeitem', ariaSelected: String(id === state.selected), ariaExpanded: children.length ? String(open) : null });
    row.style.setProperty('--depth', String(depth));
    row.classList.toggle('has-children', children.length > 0);
    into.append(row);
    row.addEventListener('keydown', (event) => {
      if (event.target === row && event.key === (open ? 'ArrowLeft' : 'ArrowRight')) toggle.click();
    });
    if (!open) return;
    const group = el('div', { class: 'TreeView-children', role: 'group' });
    for (const child of children) draw(child, depth + 1, group);
    into.append(group);
  };
  const root: Tree<T> = Object.assign(el('div', { class: 'TreeView', role: 'tree' }, content), {
    expanded: new Set<string>(),
    setData(roots: T[]): void {
      state.roots = roots;
      root.expanded = new Set(roots.map(options.id));
      root.refresh();
    },
    refresh(): void {
      content.replaceChildren(empty('TreeView', state.roots.length ? '' : options.emptyText?.(null)));
      for (const item of state.roots) draw(item, 0, content);
    },
    select(id: string | null): void {
      state.selected = id;
      root.refresh();
    },
  });
  root.refresh();
  return root;
}

export interface DrillList<T> extends HTMLDivElement {
  /** the item whose children show, or null with no data */
  current: T | null;
  /** sets the item the list starts on, and draws */
  setData(top: T | null): void;
  refresh(): void;
  select(id: string | null): void;
  /** shows the children of the last item of `path`, which starts at the top */
  open(path: T[]): void;
}

/**
 * A drill-down list: the children of one item, a chevron on each row that
 * has its own, and a back button. `title` names the item that is open.
 */
export function drillList<T>(options: HierarchyOptions<T> & { title(item: T): string }): DrillList<T> {
  const title = text('');
  const back = icon('arrow_back', 'NavigationList-back');
  Object.assign(back, { role: 'button', ariaLabel: 'Go back', ariaHidden: null, tabIndex: 0 });
  const content = el('div', { class: 'NavigationList-content', role: 'list' });
  const state = { path: [] as T[], selected: null as string | null };
  back.onclick = () => root.open(state.path.slice(0, -1));
  const root: DrillList<T> = Object.assign(el('div', { class: 'NavigationList', role: 'navigation' }, el('div', { class: 'Header' }, el('div', { class: 'Header-title' }, back, title)), content), {
    current: null as T | null,
    setData(top: T | null): void {
      root.open(top ? [top] : []);
    },
    open(path: T[]): void {
      state.path = path;
      root.current = path.at(-1) ?? null;
      root.refresh();
    },
    refresh(): void {
      const current = root.current;
      back.hidden = state.path.length < 2;
      title.textContent = current ? options.title(current) : '';
      const children = current ? options.children(current) : [];
      content.replaceChildren(empty('NavigationList', children.length ? '' : options.emptyText?.(current)), ...children.map((child) => {
        const chevron = options.children(child).length ? icon('chevron_right', 'NavigationList-chevron') : null;
        if (chevron) {
          Object.assign(chevron, { role: 'button', ariaLabel: 'Open', ariaHidden: null });
          chevron.onclick = () => root.open([...state.path, child]);
        }
        const row = rowOf('NavigationList', options, child, state.selected, null, chevron);
        row.role = 'listitem';
        row.classList.toggle('has-children', Boolean(chevron));
        return row;
      }));
    },
    select(id: string | null): void {
      state.selected = id;
      root.refresh();
    },
  });
  return root;
}
