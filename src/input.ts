// What the user does that is not a click on a widget: keyboard shortcuts,
// files dropped on the page, and a menu that closes at a click outside it.

import { isTyping } from './dom.js';

/**
 * Runs a function for a key and its modifiers:
 * `shortcuts( { 'ctrl+z': undo, 'ctrl+shift+z': redo } )`. The modifiers are
 * in the order ctrl, alt, shift; ctrl is also ⌘. Nothing runs while a text
 * field has the focus. Returns the function that stops.
 */
export function shortcuts(bindings: Record<string, () => void>): () => void {
  const onKey = (event: KeyboardEvent): void => {
    if (isTyping()) return;
    const combo = [(event.ctrlKey || event.metaKey) && 'ctrl', event.altKey && 'alt', event.shiftKey && 'shift', event.key.toLowerCase()].filter(Boolean).join('+');
    const run = bindings[combo];
    if (!run) return;
    event.preventDefault();
    run();
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}

/** A dropped file; `path` has the folders of a dropped folder: `site/models/a.ifc`. */
export interface DroppedFile {
  path: string;
  file: File;
}

/** What a drop carries: its files, and the text of each drag type that was asked for. */
export interface Drop {
  files: DroppedFile[];
  data: Record<string, string>;
}

// A file or a folder of the Drag and Drop API, which the DOM types do not have whole.
interface Entry {
  isFile: boolean;
  name: string;
  file(done: (file: File) => void, fail: (error: unknown) => void): void;
  createReader(): { readEntries(done: (batch: Entry[]) => void, fail: (error: unknown) => void): void };
}

async function walk(entry: Entry, prefix: string, out: DroppedFile[]): Promise<void> {
  const path = `${prefix}${entry.name}`;
  if (entry.isFile) {
    out.push({ path, file: await new Promise<File>((done, fail) => entry.file(done, fail)) });
    return;
  }
  const reader = entry.createReader();
  // a folder gives its entries in batches, and an empty batch at the end
  for (;;) {
    const batch = await new Promise<Entry[]>((done, fail) => reader.readEntries(done, fail));
    if (!batch.length) return;
    for (const child of batch) await walk(child, `${path}/`, out);
  }
}

/** Reads a drop: each file, each file of a dropped folder, and the text of `types`. */
export async function readDrop(transfer: DataTransfer, types: readonly string[] = []): Promise<Drop> {
  // the browser empties the transfer when the drop event ends: read it all first
  const data = Object.fromEntries(types.map((type) => [type, transfer.getData(type)]).filter(([, value]) => value));
  const entries = [...transfer.items].map((item) => item.webkitGetAsEntry() as Entry | null).filter((entry) => entry !== null);
  const loose = [...transfer.files].map((file) => ({ path: file.name, file }));
  const files: DroppedFile[] = [];
  for (const entry of entries) await walk(entry, '', files);
  return { files: entries.length ? files : loose, data };
}

/**
 * Gives `onDrop` what the user drops on `target`. While something is
 * dragged over the page, `target` has the class `is-file-drop`, and a drop
 * outside it does nothing: the browser does not open the file. Returns the
 * function that stops.
 */
export function fileDrop(target: HTMLElement, onDrop: (drop: Drop) => void, types: readonly string[] = []): () => void {
  const mark = (on: boolean): void => void target.classList.toggle('is-file-drop', on);
  const over = (event: Event): void => {
    event.preventDefault();
    mark(true);
  };
  const leave = (event: Event): void => {
    event.preventDefault();
    mark(false);
  };
  const drop = (event: DragEvent): void => {
    event.stopPropagation();
    leave(event);
    if (event.dataTransfer) void readDrop(event.dataTransfer, types).then(onDrop);
  };
  window.addEventListener('dragover', over);
  window.addEventListener('drop', leave);
  window.addEventListener('dragend', leave);
  target.addEventListener('drop', drop);
  return () => {
    window.removeEventListener('dragover', over);
    window.removeEventListener('drop', leave);
    window.removeEventListener('dragend', leave);
    target.removeEventListener('drop', drop);
    mark(false);
  };
}

/**
 * Makes `menu` the menu of `button`: a click on the button shows and hides
 * it, a click outside the two or Escape hides it. A menu that would pass
 * the left edge of the place of its toolbar opens on the other side.
 * Returns the function that shows (true) or hides (false) it.
 */
export function popover(button: HTMLElement, menu: HTMLElement): (open: boolean) => void {
  const outside = (event: Event): void => {
    const target = event.target as Node;
    if (!menu.contains(target) && !button.contains(target)) show(false);
  };
  const escape = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') show(false);
  };
  const show = (open: boolean): void => {
    menu.hidden = !open;
    // the place of the toolbar: the element that the page put it in
    const place = (menu.offsetParent as HTMLElement | null)?.offsetParent ?? document.documentElement;
    menu.classList.remove('is-flipped');
    menu.classList.toggle('is-flipped', open && menu.getBoundingClientRect().left < place.getBoundingClientRect().left);
    button.ariaExpanded = String(open);
    const listen = open ? 'addEventListener' : 'removeEventListener';
    document[listen]('pointerdown', outside);
    document[listen]('keydown', escape as EventListener);
  };
  button.ariaHasPopup = 'menu';
  button.addEventListener('click', () => show(menu.hidden));
  show(false);
  return show;
}
