import { Control, Icon } from "../../primitives/ui.js";

/**
 * @typedef {Object} NavRailItem
 * @property {string} id - Unique id, passed to `onSelect`
 * @property {string} label - Visible name
 * @property {string | Node | Control} [icon] - Material Symbols name, or a node the app owns
 * @property {string | number} [badge] - Short count or mark shown after the label
 * @property {boolean} [disabled]
 */

/**
 * @typedef {Object} NavRailSection
 * @property {string} [label] - Section heading; leave empty for an unlabelled group
 * @property {NavRailItem[]} items
 */

/**
 * @typedef {Object} NavRailOptions
 * @property {string} [label="Navigation"] - Accessible name of the landmark
 * @property {NavRailSection[]} [sections]
 * @property {string | null} [selected] - Id of the current item
 * @property {boolean} [collapsed=false] - Show icons only
 * @property {boolean} [collapsible=true] - Show the collapse control
 * @property {(id: string, item: NavRailItem) => void} [onSelect]
 * @property {(collapsed: boolean) => void} [onToggle]
 */

/**
 * Vertical app navigation: sections of icon-and-label items with one current
 * item. It collapses to an icon strip; a collapsed item shows its label as a
 * tooltip. The app decides what selecting an item does.
 *
 * @example <caption>Two sections</caption>
 * // live
 * const rail = new NavRail({
 *   sections: [
 *     { label: "Documents", items: [
 *       { id: "files", label: "Files", icon: "folder" },
 *       { id: "issues", label: "Issues", icon: "error", badge: 3 },
 *     ] },
 *     { label: "Site", items: [{ id: "deliveries", label: "Deliveries", icon: "local_shipping" }] },
 *   ],
 *   selected: "files",
 *   onSelect: (id) => rail.select(id),
 * });
 * rail.setStyle("height", ["240px"]);
 * return rail;
 *
 * @category Shell
 */
export class NavRail extends Control {
  /**
   * @param {NavRailOptions} [options]
   */
  constructor(options = {}) {
    super(document.createElement("nav"));

    const {
      label = "Navigation",
      sections = [],
      selected = null,
      collapsed = false,
      collapsible = true,
      onSelect = null,
      onToggle = null,
    } = options;

    this.addClass("NavRail");
    this.dom.setAttribute("aria-label", label);

    this.onSelect = onSelect;
    this.onToggle = onToggle;
    /** @type {string | null} */
    this.selected = selected;
    /** @type {Map<string, { item: NavRailItem, button: HTMLButtonElement, badge: HTMLElement }>} */
    this.items = new Map();

    this.list = document.createElement("div");
    this.list.className = "NavRail-list";

    this.toggleButton = document.createElement("button");
    this.toggleButton.type = "button";
    this.toggleButton.className = "NavRail-toggle";
    this.toggleIcon = new Icon("chevron_left");
    this.toggleButton.append(this.toggleIcon.dom);
    this.toggleButton.hidden = !collapsible;
    this.toggleButton.addEventListener("click", () => this.toggle());

    this.dom.append(this.list, this.toggleButton);

    this.setSections(sections);
    this.setCollapsed(collapsed, false);
  }

  /**
   * Replace every section. Keeps the current selection when its id still exists.
   * @param {NavRailSection[]} sections
   * @returns {this}
   */
  setSections(sections) {
    this.list.replaceChildren();
    this.items.clear();

    for (const section of sections || []) {
      const items = (section.items || []).filter(Boolean);
      if (!items.length) continue;

      const group = document.createElement("div");
      group.className = "NavRail-section";
      group.setAttribute("role", "group");

      if (section.label) {
        const heading = document.createElement("div");
        heading.className = "NavRail-heading";
        heading.textContent = section.label;
        group.setAttribute("aria-label", section.label);
        group.append(heading);
      }

      for (const item of items) {
        group.append(this.buildItem(item));
      }
      this.list.append(group);
    }

    return this.select(this.selected);
  }

  /**
   * @param {NavRailItem} item
   * @returns {HTMLButtonElement}
   */
  buildItem(item) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "NavRail-item";
    button.dataset.id = item.id;
    button.title = item.label;
    button.disabled = Boolean(item.disabled);

    const icon = document.createElement("span");
    icon.className = "NavRail-icon";
    icon.setAttribute("aria-hidden", "true");
    if (typeof item.icon === "string" && item.icon) {
      icon.append(new Icon(item.icon).dom);
    } else if (item.icon instanceof Control) {
      icon.append(item.icon.dom);
    } else if (item.icon) {
      icon.append(item.icon);
    }

    const text = document.createElement("span");
    text.className = "NavRail-label";
    text.textContent = item.label;

    const badge = document.createElement("span");
    badge.className = "NavRail-badge";

    button.append(icon, text, badge);
    button.addEventListener("click", () => {
      if (typeof this.onSelect === "function") {
        this.onSelect(item.id, item);
      }
    });

    this.items.set(item.id, { item, button, badge });
    this.setBadge(item.id, item.badge);
    return button;
  }

  /**
   * Mark one item as the current one. Pass null to clear.
   * @param {string | null} id
   * @returns {this}
   */
  select(id) {
    this.selected = id ?? null;
    for (const [itemId, entry] of this.items) {
      const current = itemId === this.selected;
      entry.button.classList.toggle("is-selected", current);
      if (current) {
        entry.button.setAttribute("aria-current", "page");
      } else {
        entry.button.removeAttribute("aria-current");
      }
    }
    return this;
  }

  /**
   * @param {string} id
   * @param {string | number | null} [value] - Empty, null or 0 hides the badge
   * @returns {this}
   */
  setBadge(id, value) {
    const entry = this.items.get(id);
    if (!entry) return this;
    const text = value == null || value === 0 || value === "0" ? "" : String(value);
    entry.badge.textContent = text;
    entry.badge.hidden = !text;
    return this;
  }

  /**
   * @param {boolean} collapsed
   * @param {boolean} [notify=true] - Call `onToggle`
   * @returns {this}
   */
  setCollapsed(collapsed, notify = true) {
    this.collapsed = Boolean(collapsed);
    this.dom.classList.toggle("is-collapsed", this.collapsed);
    this.toggleIcon.setIcon(this.collapsed ? "chevron_right" : "chevron_left");
    const label = this.collapsed ? "Show labels" : "Hide labels";
    this.toggleButton.setAttribute("aria-label", label);
    this.toggleButton.title = label;
    this.toggleButton.setAttribute("aria-expanded", this.collapsed ? "false" : "true");
    if (notify && typeof this.onToggle === "function") {
      this.onToggle(this.collapsed);
    }
    return this;
  }

  /**
   * @returns {this}
   */
  toggle() {
    return this.setCollapsed(!this.collapsed);
  }
}
