// The frame of an application: a ribbon on top, a viewport in the middle,
// docks for panels on its left, right and bottom, and a footer. On a small
// screen the viewport fills it, the ribbon is a bar along the bottom, and the
// bar opens either one panel or the tray of the ribbon, never both.

import { iconButton, text } from './controls.js';
import { el, icon, layoutChanged, onDrag } from './dom.js';
import type { Child } from './dom.js';
import { shortcuts } from './input.js';
import { list, listItem } from './lists.js';
import { dialog, section, tabs } from './panels.js';
import type { Dialog, Section } from './panels.js';

export type Dock = 'left' | 'right' | 'bottom';

const DOCKS: Dock[] = ['left', 'right', 'bottom'];
const DOCK_CLASS: Record<Dock, string> = { left: 'WorkspaceLeft', right: 'WorkspaceRight', bottom: 'WorkspaceBottom' };
const DOCK_KEYS: Record<Dock, string> = { left: 'Ctrl+B', right: 'Ctrl+Alt+B', bottom: 'Ctrl+J' };
// pixels: the least size of a dock, the width of a resizer, and the window
// width under which the workspace is compact
const MIN_SIZE = 160;
const RESIZER = 7;
const COMPACT_WIDTH = 900;
const COMPACT_BAR = 52;
const COMPACT_RESIZER = 12;

/** The ribbon: tabs, and under them the groups of the selected tab. */
export interface Ribbon {
  /** the id of the selected tab */
  selected: string;
  addTab(id: string, label: string): void;
  /**
   * Adds a named group of controls, which shows while `tab` is selected;
   * with '' it shows in each tab. Returns the element of the group.
   */
  addGroup(tab: string, name: string, ...controls: Child[]): HTMLDivElement;
  select(tab: string): void;
}

export interface PanelOptions {
  id: string;
  dock: Dock;
  label: string;
  icon: string;
  /** the text of its header; the label when not given */
  title?: string;
  /** not shown at the start: the user shows it from the panels dialog */
  hidden?: boolean;
}

/** A panel of a dock: a section, which the user can also move and undock. */
export interface Panel extends Section {
  dock: Dock;
  label: string;
  icon: string;
  /** true while the panel shows, docked or floating */
  shown(): boolean;
  /** true shows, false hides, nothing flips. A panel that shows opens its dock. */
  show(visible?: boolean): void;
}

export interface WorkspaceOptions {
  /** the width of the left dock, in pixels */
  left?: number;
  /** the width of the right dock */
  right?: number;
  /** the height of the bottom dock */
  bottom?: number;
  /** the id of the panel that a small screen shows first */
  compactPanel?: string;
}

export interface Workspace extends HTMLDivElement {
  ribbon: Ribbon;
  /** where the page puts its view: a canvas, a map */
  viewport: HTMLDivElement;
  footer: HTMLDivElement;
  panels: Panel[];
  /** a dialog with a checkbox for each panel */
  panelsDialog: Dialog;
  addPanel(options: PanelOptions, ...content: Child[]): Panel;
  removePanel(panel: Panel): void;
  /** true while the dock shows */
  isOpen(dock: Dock): boolean;
  /** true opens a dock, false closes it, nothing flips */
  toggle(dock: Dock, open?: boolean): void;
  /** removes the workspace from the page, and what it listens to */
  destroy(): void;
}

export function workspace(options: WorkspaceOptions = {}): Workspace {
  const size: Record<Dock, number> = { left: options.left ?? 320, right: options.right ?? 340, bottom: options.bottom ?? 260 };
  const open: Record<Dock, boolean> = { left: false, right: false, bottom: false };
  const compact = { on: false, portrait: false, open: false, ribbon: false, active: null as Panel | null, picked: false, ratio: { landscape: 0.4, portrait: 0.45 } };
  const panels: Panel[] = [];
  const cleanups: Array<() => void> = [];

  // THE ELEMENTS

  const each = <V>(make: (dock: Dock) => V): Record<Dock, V> => Object.fromEntries(DOCKS.map((dock) => [dock, make(dock)])) as Record<Dock, V>;
  const stacks = each(() => el('div', { class: 'WorkspaceStack' }));
  const regions = each((dock) => el('div', { class: DOCK_CLASS[dock] }, stacks[dock]));
  const resizers = each((dock) => el('div', { class: `Resizer Resizer-${dock}` }));
  const toggles = each((dock) => iconButton(`${dock}_panel_open`, `Show or hide the ${dock} panels (${DOCK_KEYS[dock]})`, () => root.toggle(dock)));
  for (const dock of DOCKS) toggles[dock].dataset.dock = dock;
  const compactToggle = iconButton('vertical_split', 'Show or hide the panels', () => root.toggle('left'));
  compactToggle.classList.add('LayoutToggle-compact');
  const compactTabs = el('div', { class: 'WorkspaceTabs TabView-tabs', role: 'tablist' });
  const compactResizers = { landscape: el('div', { class: 'Resizer Resizer-right Resizer-compact' }), portrait: el('div', { class: 'Resizer Resizer-bottom Resizer-compact' }) };
  const strip = tabs([], (id) => {
    // on a small screen a tab opens the tray of the ribbon, and the selected tab closes it
    const again = id === ribbon.selected && compact.ribbon;
    ribbon.select(id);
    setTray(compact.on && !again);
  });
  strip.classList.add('RibbonWorkModes');
  const bar = el('div', { class: 'Row RibbonBar' });
  const menu = el('div', { class: 'RibbonMenu' },
    el('div', { class: 'HeaderBar' }, el('div', { class: 'Row' }, strip), el('div', { class: 'Row LayoutToggleBar' }, toggles.left, toggles.bottom, toggles.right, compactToggle)),
    bar,
  );
  const viewport = el('div', { class: 'Viewport' });
  const footer = el('div', { class: 'Footer' });

  // THE RIBBON

  const ribbon: Ribbon = {
    selected: '',
    addTab(id, label) {
      strip.add({ id, label });
      ribbon.select(ribbon.selected || id);
    },
    addGroup(tab, name, ...controls) {
      const items = el('div', { class: 'RibbonGroup-items' }, ...controls);
      // labelled checkboxes fill two rows, then the next column
      const checks = [...items.children].filter((control) => control.matches('label.Labeled'));
      const grid = el('div', { class: 'RibbonChecks' });
      checks[0]?.before(grid);
      grid.append(...checks);
      const group = el('div', { class: 'RibbonGroup', data: { tab }, hidden: Boolean(tab) && tab !== ribbon.selected }, items, text(name, 'RibbonGroup-label'));
      bar.append(group);
      return group;
    },
    select(tab) {
      ribbon.selected = tab;
      strip.select(tab);
      for (const group of bar.children as HTMLCollectionOf<HTMLElement>) group.hidden = Boolean(group.dataset.tab) && group.dataset.tab !== tab;
    },
  };
  const setTray = (on: boolean): void => {
    compact.ribbon = on && compact.on;
    root.classList.toggle('is-ribbon-open', compact.ribbon);
    if (compact.ribbon && compact.open) {
      compact.open = false;
      apply();
    }
  };
  // the tray closes at a click on one of its buttons, and at a click outside the ribbon
  bar.addEventListener('click', (event) => {
    if ((event.target as Element).closest('.Button')) setTray(false);
  });
  const outsideTray = (event: Event): void => {
    if (compact.ribbon && !menu.contains(event.target as Node)) setTray(false);
  };
  document.addEventListener('pointerdown', outsideTray, true);
  cleanups.push(() => document.removeEventListener('pointerdown', outsideTray, true));

  // THE GRID

  const shownIn = (dock: Dock): Panel[] => panels.filter((panel) => panel.dock === dock && !panel.hidden);
  const apply = (): void => {
    if (compact.on) applyCompact();
    else applyWide();
    layoutChanged();
  };

  // The docks around the viewport. A dock gives way before the viewport does.
  const applyWide = (): void => {
    const gap = (on: boolean): string => `${on ? RESIZER : 0}px`;
    const side = (dock: Dock): string => `minmax(0, ${open[dock] ? size[dock] : 0}px)`;
    Object.assign(root.style, {
      gridTemplateAreas: '',
      gridTemplateColumns: `${side('left')} ${gap(open.left)} minmax(min(280px, 34%), 1fr) ${gap(open.right)} ${side('right')}`,
      gridTemplateRows: `var(--dui-ribbon-height) minmax(0, 1fr) ${gap(open.bottom)} ${open.bottom ? size.bottom : 0}px var(--dui-footer-height)`,
    });
    compactTabs.hidden = compactResizers.landscape.hidden = compactResizers.portrait.hidden = true;
    for (const dock of DOCKS) {
      regions[dock].hidden = resizers[dock].hidden = !open[dock];
      toggles[dock].classList.toggle('Active', open[dock]);
    }
  };

  // One panel beside the viewport (landscape) or under it (portrait, in reach
  // of the thumb), a tab for each panel, and the ribbon as a bar along the bottom.
  const applyCompact = (): void => {
    const shown = panels.filter((panel) => !panel.hidden);
    if (!compact.active || compact.active.hidden) compact.active = shown.find((panel) => panel.dataset.panel === options.compactPanel) ?? shown[0] ?? null;
    const active = compact.active;
    const on = compact.open && Boolean(active);
    if (on) setTray(false);
    const gap = on ? COMPACT_RESIZER : 0;
    const room = compact.portrait ? root.clientHeight - COMPACT_BAR : root.clientWidth;
    const ratio = compact.ratio[compact.portrait ? 'portrait' : 'landscape'];
    const extent = on ? Math.round(Math.max(Math.min(MIN_SIZE, room * 0.25), Math.min(room * ratio, room * 0.75))) : 0;
    Object.assign(root.style, compact.portrait ? {
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: `minmax(0, 1fr) ${gap}px auto ${extent}px ${COMPACT_BAR}px`,
      gridTemplateAreas: '"viewport" "resizer" "tabs" "workspace" "bar"',
    } : {
      gridTemplateColumns: `minmax(0, 1fr) ${gap}px ${extent}px`,
      gridTemplateRows: `auto minmax(0, 1fr) ${COMPACT_BAR}px`,
      gridTemplateAreas: '"viewport resizer tabs" "viewport resizer workspace" "bar bar bar"',
    });
    compactTabs.hidden = !on;
    compactResizers.portrait.hidden = !on || !compact.portrait;
    compactResizers.landscape.hidden = !on || compact.portrait;
    compactToggle.classList.toggle('Active', on);
    for (const dock of DOCKS) {
      regions[dock].hidden = !on || active?.dock !== dock;
      resizers[dock].hidden = true;
    }
    compactTabs.replaceChildren(...shown.map((panel) => {
      panel.classList.toggle('is-compact-active', panel === active);
      return el('div', {
        class: `Tab ${panel === active ? 'selected' : ''}`.trim(),
        role: 'tab',
        ariaSelected: String(panel === active),
        onclick: () => {
          compact.active = panel;
          compact.open = compact.picked = true;
          apply();
        },
      }, icon(panel.icon), text(panel.label, 'Title'));
    }));
  };

  // Follows the size of the window: compact when it is narrow or upright.
  const measure = (): void => {
    const { clientWidth: width, clientHeight: height } = root;
    if (!width || !height) return;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const on = height > width || width <= COMPACT_WIDTH || (coarse && Math.min(width, height) <= COMPACT_WIDTH);
    const portrait = height > width;
    if (on === compact.on && portrait === compact.portrait) return;
    Object.assign(compact, { on, portrait });
    root.classList.toggle('is-compact', on);
    root.classList.toggle('is-portrait', on && portrait);
    root.classList.toggle('is-landscape', on && !portrait);
    compactToggle.replaceChildren(icon(portrait ? 'horizontal_split' : 'vertical_split'), text('Panels'));
    if (!on) setTray(false);
    apply();
  };

  // THE RESIZERS

  const resize = (handle: HTMLElement, start: () => number, set: (from: number, dx: number, dy: number) => void, onDouble: () => void): void => {
    let from = 0;
    onDrag(handle, {
      start: () => {
        from = start();
        handle.classList.add('active');
      },
      move: (dx, dy) => {
        set(from, dx, dy);
        apply();
      },
      end: () => handle.classList.remove('active'),
    });
    handle.addEventListener('dblclick', onDouble);
  };

  for (const dock of DOCKS) {
    resize(resizers[dock], () => size[dock], (from, dx, dy) => {
      size[dock] = Math.max(MIN_SIZE, from + (dock === 'left' ? dx : dock === 'right' ? -dx : -dy));
    }, () => root.toggle(dock));
  }

  for (const kind of ['landscape', 'portrait'] as const) {
    resize(compactResizers[kind], () => compact.ratio[kind], (from, dx, dy) => {
      const room = kind === 'portrait' ? root.clientHeight - COMPACT_BAR : root.clientWidth;
      compact.ratio[kind] = Math.max(0.2, Math.min(0.8, from - (kind === 'portrait' ? dy : dx) / room));
    }, () => root.toggle('left'));
  }

  // THE PANELS

  // Moves the content of a panel into a dialog; the ✕ of the dialog docks it again.
  const undock = (panel: Panel, floating: { window: Dialog | null }): void => {
    floating.window = dialog({ title: panel.label, icon: panel.icon, onToggle: (shown) => void (shown || panel.show(true)) }, ...panel.body.childNodes);
    panel.hidden = true;
    floating.window.toggle(true);
    settle(panel.dock);
  };

  // A dock with no panel to show closes.
  const settle = (dock: Dock): void => {
    if (!shownIn(dock).length) open[dock] = false;
    apply();
  };

  // The user drags a panel by its header onto another dock, or onto the
  // toggle of a dock that is closed.
  const dragToDock = (panel: Panel): void => {
    const state = { dragged: false, target: null as Dock | null };
    const mark = (target: Dock | null): void => {
      for (const dock of DOCKS) regions[dock].classList.toggle('DropTarget', dock === target);
      state.target = target;
    };
    panel.header.classList.add('is-panel-drag-handle');
    onDrag(panel.header, {
      start: (event) => {
        state.dragged = false;
        return !compact.on && !(event.target as Element).closest('button');
      },
      move: (dx, dy, event) => {
        if (!state.dragged && Math.hypot(dx, dy) < 4) return;
        state.dragged = true;
        panel.classList.add('is-panel-dragging');
        const under = document.elementFromPoint(event.clientX, event.clientY);
        mark(DOCKS.find((dock) => dock !== panel.dock && (regions[dock].contains(under) || toggles[dock].contains(under))) ?? null);
      },
      end: () => {
        panel.classList.remove('is-panel-dragging');
        const from = panel.dock;
        const target = state.target;
        mark(null);
        if (!target) return;
        panel.dock = target;
        stacks[target].append(panel);
        open[target] = true;
        settle(from);
      },
    });
    // the click that ends a drag does not close the section
    panel.header.addEventListener('click', (event) => {
      if (state.dragged) event.stopImmediatePropagation();
    }, true);
  };

  const panelsDialog = dialog({
    title: 'Panels',
    icon: 'view_sidebar',
    width: '16rem',
    onToggle: (shown) => void (shown && panelsDialog.body.replaceChildren(list(...panels.map((panel) => listItem({
      label: panel.label,
      icon: panel.icon,
      checked: panel.shown(),
      onToggle: (checked) => panel.show(checked),
    }))))),
  });

  // THE WORKSPACE

  const root: Workspace = Object.assign(el('div', { class: 'World' }, menu, regions.bottom, regions.left, regions.right, viewport, footer, resizers.left, resizers.right, resizers.bottom, compactTabs, compactResizers.landscape, compactResizers.portrait), {
    ribbon,
    viewport,
    footer,
    panels,
    panelsDialog,
    addPanel(spec: PanelOptions, ...content: Child[]): Panel {
      const floating = { window: null as Dialog | null };
      const float = iconButton('open_in_new', 'Undock', () => undock(panel, floating));
      float.classList.add('WorkspacePanel-float');
      const panel: Panel = Object.assign(section({ title: spec.title ?? spec.label, icon: spec.icon, actions: [float] }, ...content), {
        dock: spec.dock,
        label: spec.label,
        icon: spec.icon,
        shown: () => !panel.hidden || Boolean(floating.window),
        show(visible = !panel.shown()): void {
          if (floating.window) {
            panel.body.append(...floating.window.body.childNodes);
            floating.window.remove();
            floating.window = null;
          }

          panel.hidden = !visible;
          if (visible) {
            open[panel.dock] = true;
            Object.assign(compact, { active: panel, open: true, picked: true });
          }

          settle(panel.dock);
        },
      });
      panel.classList.add('WorkspacePanel');
      panel.dataset.panel = spec.id;
      panel.hidden = Boolean(spec.hidden);
      dragToDock(panel);
      panels.push(panel);
      stacks[spec.dock].append(panel);
      if (!spec.hidden) open[spec.dock] = true;
      // until the user picks a panel, a small screen shows the panel of the options
      if (!compact.picked) compact.active = null;
      apply();
      return panel;
    },
    removePanel(panel: Panel): void {
      panel.show(false);
      panels.splice(panels.indexOf(panel), 1);
      panel.remove();
      apply();
    },
    isOpen: (dock: Dock): boolean => (compact.on ? compact.open : open[dock]),
    toggle(dock: Dock, next = !root.isOpen(dock)): void {
      if (compact.on) compact.open = next;
      else open[dock] = next;
      if (!next) setTray(false);
      apply();
    },
    destroy(): void {
      for (const cleanup of cleanups) cleanup();
      panelsDialog.remove();
      root.remove();
    },
  });

  const observer = new ResizeObserver(measure);
  observer.observe(root);
  cleanups.push(() => observer.disconnect(), shortcuts({
    'ctrl+b': () => root.toggle('left'),
    'ctrl+alt+b': () => root.toggle('right'),
    'ctrl+j': () => root.toggle('bottom'),
  }));
  apply();
  return root;
}
