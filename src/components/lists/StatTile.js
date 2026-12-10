import { Control } from "../../primitives/ui.js";

/**
 * One figure with its name: a large value over a plain label, and an optional
 * hint line. With `onClick` the tile is a button that opens the detail.
 *
 * @example <caption>Figures in a row</caption>
 * // live
 * const row = new StackPanel({ isVertical: false }).gap("0.5rem");
 * row.add(
 *   new StatTile({ label: "Files", value: 14 }),
 *   new StatTile({ label: "Open issues", value: 2, tone: "warning", onClick: () => {} }),
 * );
 * return row;
 *
 * @category Collections
 */
export class StatTile extends Control {
  /**
   * @param {Object} [options]
   * @param {string} [options.label=""]
   * @param {string | number} [options.value=""]
   * @param {string} [options.hint=""] - Secondary line; hidden while empty
   * @param {"" | "accent" | "warning" | "danger"} [options.tone=""] - Colour of the value
   * @param {() => void} [options.onClick] - Makes the tile a button
   */
  constructor(options = {}) {
    const { label = "", value = "", hint = "", tone = "", onClick = null } = options;

    super(document.createElement(typeof onClick === "function" ? "button" : "div"));

    this.addClass("StatTile");
    if (typeof onClick === "function") {
      this.dom.type = "button";
      this.addClass("is-action");
      this.dom.addEventListener("click", () => onClick());
    }

    this.valueElement = document.createElement("span");
    this.valueElement.className = "StatTile-value";
    this.labelElement = document.createElement("span");
    this.labelElement.className = "StatTile-label";
    this.hintElement = document.createElement("span");
    this.hintElement.className = "StatTile-hint";
    this.dom.append(this.valueElement, this.labelElement, this.hintElement);

    this.setLabel(label).setValue(value).setHint(hint).setTone(tone);
  }

  /**
   * @param {string | number} value
   * @returns {this}
   */
  setValue(value) {
    this.valueElement.textContent = value == null ? "" : String(value);
    return this;
  }

  /**
   * @param {string} label
   * @returns {this}
   */
  setLabel(label) {
    this.labelElement.textContent = label == null ? "" : String(label);
    return this;
  }

  /**
   * @param {string} hint
   * @returns {this}
   */
  setHint(hint) {
    const text = hint == null ? "" : String(hint);
    this.hintElement.textContent = text;
    this.hintElement.hidden = !text;
    return this;
  }

  /**
   * @param {"" | "accent" | "warning" | "danger"} tone
   * @returns {this}
   */
  setTone(tone) {
    if (tone) {
      this.dom.dataset.tone = tone;
    } else {
      delete this.dom.dataset.tone;
    }
    return this;
  }
}
