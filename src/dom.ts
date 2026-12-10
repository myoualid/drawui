// The one helper every widget is made with. A widget is a plain DOM element:
// set its text, style and listeners with the DOM itself.

/** What a factory takes as a child. Nothing is added for null, undefined or false. */
export type Child = Node | string | null | undefined | false;

/**
 * The properties of an element, as the DOM names them (`id`, `title`,
 * `hidden`, `onclick`, `ariaLabel`…), and four short forms: `class`,
 * `style` (an object), `data` (the dataset) and `attrs` (attributes).
 */
export type Props<E> = Partial<Omit<E, 'style' | 'dataset'>> & {
  class?: string;
  style?: Partial<CSSStyleDeclaration>;
  data?: Record<string, string>;
  attrs?: Record<string, string>;
};

/** Makes an element: `el( 'div', { class: 'Row', onclick }, child, 'text' )`. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props<HTMLElementTagNameMap[K]> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const { class: className, style, data, attrs, ...rest } = props;
  const element = Object.assign(document.createElement(tag), rest);
  if (className) element.className = className;
  Object.assign(element.style, style);
  Object.assign(element.dataset, data);
  for (const [name, value] of Object.entries(attrs ?? {})) element.setAttribute(name, value);
  element.append(...children.filter((child): child is Node | string => child != null && child !== false));
  return element;
}

/** A Material Symbols icon by its name, or the element given. */
export function icon(name: string | Node, className = ''): HTMLElement {
  const classes = `Icon ${className}`.trim();
  if (typeof name !== 'string') return el('span', { class: classes, ariaHidden: 'true' }, name);
  return el('span', { class: `material-symbols-outlined ${classes}`, ariaHidden: 'true' }, name);
}

/** true while a text field has the focus: a keyboard shortcut must not run. */
export function isTyping(): boolean {
  const focused = document.activeElement as HTMLElement | null;
  return focused?.tagName === 'INPUT' || focused?.tagName === 'TEXTAREA' || focused?.tagName === 'SELECT' || Boolean(focused?.isContentEditable);
}

/** Tells the page that the layout changed, so a canvas can take its new size. */
export function layoutChanged(): void {
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

/**
 * Calls `move` with the distance from the press while the pointer drags
 * `handle`, and `end` at the release. `start` returns false to refuse a drag.
 */
export function onDrag(
  handle: HTMLElement,
  handlers: {
    start?(event: PointerEvent): boolean | void;
    move(dx: number, dy: number, event: PointerEvent): void;
    end?(event: PointerEvent): void;
  },
): void {
  handle.addEventListener('pointerdown', (down) => {
    if (down.button !== 0 || handlers.start?.(down) === false) return;
    handle.setPointerCapture(down.pointerId);
    const move = (event: PointerEvent): void => handlers.move(event.clientX - down.clientX, event.clientY - down.clientY, event);
    const end = (event: PointerEvent): void => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      handlers.end?.(event);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  });
}
