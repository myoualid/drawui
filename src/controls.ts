// Text, buttons, fields and the two ways to arrange them. Each factory
// returns the native element: read `input.value`, set `text.textContent`.

import { el, icon } from './dom.js';
import type { Child } from './dom.js';

export const text = (value = '', className = ''): HTMLSpanElement => el('span', { class: `Text ${className}`.trim() }, value);

/** Small muted text: a hint, a unit, the class of a row. */
export const caption = (value = ''): HTMLElement => el('small', { class: 'Caption' }, value);

/** A short value in a frame: a count, a size. */
export const badge = (value = ''): HTMLSpanElement => text(value, 'Badge');

/** One key, as a key cap. */
export const kbd = (key: string): HTMLSpanElement => el('span', { class: 'Kbd' }, key);

/** Children side by side, centred, with a gap; they wrap when the row is narrow. */
export const row = (...children: Child[]): HTMLDivElement => el('div', { class: 'StackPanel Row' }, ...children);

/** Children one under the other, with a gap. */
export const column = (...children: Child[]): HTMLDivElement => el('div', { class: 'StackPanel Column' }, ...children);

/** A button with a label, and an icon before it. */
export function button(label: string, onClick?: (event: MouseEvent) => void, iconName?: string): HTMLButtonElement {
  return el('button', { class: 'Button', type: 'button', onclick: onClick ?? null }, iconName ? icon(iconName) : null, label);
}

/** A button that is only an icon; `title` is its tooltip and its name. */
export function iconButton(iconName: string | Node, title: string, onClick?: (event: MouseEvent) => void): HTMLButtonElement {
  return el('button', { class: 'Operator', type: 'button', title, ariaLabel: title, onclick: onClick ?? null }, icon(iconName));
}

export function checkbox(checked = false, onChange?: (checked: boolean) => void): HTMLInputElement {
  const input = el('input', { class: 'Checkbox', type: 'checkbox', checked });
  if (onChange) input.addEventListener('change', () => onChange(input.checked));
  return input;
}

/** A checkbox drawn as a switch: for a setting that is on or off. */
export function switchInput(checked = false, onChange?: (checked: boolean) => void): HTMLInputElement {
  return Object.assign(checkbox(checked, onChange), { className: 'Switch', role: 'switch' });
}

export function textInput(value = '', onChange?: (value: string) => void): HTMLInputElement {
  const input = el('input', { class: 'InputText', type: 'text', value, autocomplete: 'off' });
  if (onChange) input.addEventListener('change', () => onChange(input.value));
  return input;
}

/** A search field. `onInput` gets the text at each key. */
export function searchInput(placeholder = 'Search…', onInput?: (value: string) => void): HTMLInputElement {
  const input = el('input', { class: 'InputSearch', type: 'search', placeholder, ariaLabel: placeholder, autocomplete: 'off', spellcheck: false });
  if (onInput) input.addEventListener('input', () => onInput(input.value));
  return input;
}

/**
 * A number field. Read it with `input.valueAsNumber`, which is NaN while
 * the text is not a number. `step` is what an arrow key adds.
 */
export function numberInput(value = 0, step: number | 'any' = 'any'): HTMLInputElement {
  return el('input', { class: 'InputNumber', type: 'number', step: String(step), value: String(value), autocomplete: 'off' });
}

export function colorInput(value = '#ffffff', onInput?: (value: string) => void): HTMLInputElement {
  const input = el('input', { class: 'InputColor', type: 'color', value });
  if (onInput) input.addEventListener('input', () => onInput(input.value));
  return input;
}

/** A dropdown: `options` maps each value to its label. */
export function dropdown(options: Record<string, string>, value?: string, onChange?: (value: string) => void): HTMLSelectElement {
  const input = el('select', { class: 'InputDropdown' }, ...Object.entries(options).map(([key, label]) => el('option', { value: key }, label)));
  if (value !== undefined) input.value = value;
  if (onChange) input.addEventListener('change', () => onChange(input.value));
  return input;
}

/** A control with its label above it. `tip` is the tooltip of the control. */
export function field(label: string, control: HTMLElement, tip = ''): HTMLLabelElement {
  if (tip) control.title = tip;
  return el('label', { class: 'Field' }, el('span', { class: 'Field-label' }, label), control);
}

/** A control with its label after it, on one line: a checkbox and what it sets. */
export function labeled(control: HTMLElement, label: string): HTMLLabelElement {
  return el('label', { class: 'Labeled' }, control, el('span', {}, label));
}
