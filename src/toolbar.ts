// A toolbar: icon buttons in one frame, in a row or in a column, and the
// menu that one of its buttons opens.

import { el } from './dom.js';
import type { Child } from './dom.js';

export interface ToolbarOptions {
  /** one button under the other; side by side when not given */
  vertical?: boolean;
  /** what the toolbar is for: its name for a screen reader */
  label?: string;
}

/**
 * Icon buttons in one frame, for the top of a viewport or the side of a
 * page. The page gives the toolbar its place. An `hr` between two buttons
 * is a separator, and a button with the class `is-active` shows as on.
 * For a menu, add `menu()` after its button and join the two with `popover`.
 */
export function toolbar(options: ToolbarOptions, ...children: Child[]): HTMLDivElement {
  return el('div', {
    class: `Toolbar ${options.vertical ? 'Toolbar-vertical' : ''}`.trim(),
    role: 'toolbar',
    ariaLabel: options.label ?? null,
    ariaOrientation: options.vertical ? 'vertical' : 'horizontal',
  }, ...children);
}

/**
 * The choices that a button opens: under a horizontal toolbar, beside a
 * vertical one. A text child is a heading. In a menu, a `row` of tiles
 * shares the width, a `labeled` control has its label on the left, and a
 * `button` takes the full width.
 */
export function menu(...children: Child[]): HTMLDivElement {
  return el('div', { class: 'Menu', role: 'menu' }, ...children.map((child) => (typeof child === 'string' ? el('div', { class: 'Menu-heading' }, child) : child)));
}

/** A choice with a picture over its label. With the class `is-active` it shows as chosen. */
export function tile(label: string, preview: Node, onClick?: (event: MouseEvent) => void): HTMLButtonElement {
  return el('button', { class: 'Tile', type: 'button', role: 'menuitemradio', onclick: onClick ?? null },
    el('span', { class: 'Tile-preview' }, preview),
    el('span', { class: 'Tile-label' }, label),
  );
}
