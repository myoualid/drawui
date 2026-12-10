// A DOM for the tests, in Node: the built library runs on it as in a page.

import { Window } from 'happy-dom';

const window = new Window({ url: 'http://localhost/' });
for (const name of ['document', 'Node', 'Element', 'HTMLElement', 'Event', 'KeyboardEvent', 'MouseEvent', 'ResizeObserver']) globalThis[name] = window[name];
globalThis.window = window;
globalThis.requestAnimationFrame = (run) => setTimeout(run, 0);
globalThis.matchMedia = () => ({ matches: false });

/** Sends a click that bubbles, as a user click does. */
export const click = (element) => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));

/** Sends a key to the document. */
export const press = (key, modifiers = {}) => window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers }));

export const tick = (ms = 0) => new Promise((done) => setTimeout(done, ms));
