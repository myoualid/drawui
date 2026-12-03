import {
  Icon,
  Container,
  Text,
} from "../../primitives/ui.js";
import { Header } from "../panels/Header.js";
import { createHierarchicalListOptions } from "../../utils/hierarchicalListOptions.js";

/**
 * Hierarchical list that drills into children one level at a time,
 * with a back control to return up the stack.
 *
 * Same data shape as TreeView (`getChildren` / `getLabel`) so apps can
 * switch between drill-down and tree presentation without reshaping data.
 * @category Collections
 */
class NavigationList {
  /**
   * @param {Object} [options={}]
   * @param {Function|null} [options.onItemClick] - (item, list, event) => void; the event has the modifier keys
   * @param {Function|null} [options.onNavigate] - (item, "forward"|"back") => void
   * @param {Function} [options.renderItem] - (item, list) => Control
   * @param {Function} [options.getChildren] - (item) => array
   * @param {Function} [options.getLabel] - (item) => string
   * @param {Function} [options.getTitle] - (item) => string
   * @param {string} [options.emptyMessage]
   * @param {boolean} [options.autoNavigate=true] - Drill into items that have children on click.
   *   false: a click only calls onItemClick, and the chevron (a button) drills in.
   */
  constructor(options = {}) {
    this.history = [];
    this.currentData = null;
    this.rootData = null;

    const defaults = createHierarchicalListOptions(options);
    this.onItemClick = defaults.onItemClick;
    this.onNavigate = options.onNavigate || null;
    this.renderItem = options.renderItem || this.defaultRenderItem.bind(this);
    this.getChildren = defaults.getChildren;
    this.getLabel = defaults.getLabel;
    this.getTitle = options.getTitle || ((item) => item.name || "Items");
    this.emptyMessage = defaults.emptyMessage;
    this.autoNavigate = options.autoNavigate !== false;

    this.panel = new Container();
    this.panel.addClass("NavigationList");
    this.panel.dom.setAttribute("role", "navigation");

    this.header = new Header({ title: "" });
    this.panel.add(this.header);

    this.content = new Container();
    this.content.addClass("NavigationList-content");
    this.content.dom.setAttribute("role", "list");
    this.panel.add(this.content);
  }

  /**
   * @param {Object|null} data - Root node (typically has children); null empties the list.
   */
  setData(data) {
    this.rootData = data;
    this.currentData = data;
    this.history = [];
    this.refresh();
    return this;
  }

  /**
   * @param {Object} item
   */
  navigateTo(item) {
    this.history.push(this.currentData);
    this.currentData = item;
    this.refresh();
    if (this.onNavigate) this.onNavigate(item, "forward");
    return this;
  }

  /**
   * Show the last node of `path`, with the nodes before it as the way back.
   * @param {Object[]} path - From the root down; an empty path shows the root.
   */
  showPath(path) {
    if (!this.rootData) return this;
    this.history = path.length ? path.slice(0, -1) : [];
    this.currentData = path.length ? path[path.length - 1] : this.rootData;
    this.refresh();
    return this;
  }

  navigateBack() {
    if (this.history.length === 0) return this;
    this.currentData = this.history.pop();
    this.refresh();
    if (this.onNavigate) this.onNavigate(this.currentData, "back");
    return this;
  }

  refresh() {
    if (!this.currentData) {
      this.header.setLeadingActions([]);
      this.header.setTitle("");
      this.content.clear();
      return;
    }

    const leadingActions = [];

    if (this.history.length > 0) {
      const backBtn = new Icon("arrow_back");
      backBtn.addClass("NavigationList-back");
      backBtn.dom.setAttribute("role", "button");
      backBtn.dom.setAttribute("aria-label", "Go back");
      backBtn.dom.tabIndex = 0;
      backBtn.onClick(() => this.navigateBack());
      backBtn.dom.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " " || event.code === "Space") {
          event.preventDefault();
          this.navigateBack();
        }
      });
      leadingActions.push(backBtn);
    }

    this.header.setLeadingActions(leadingActions);
    this.header.setTitle(this.getTitle(this.currentData));

    this.content.clear();

    const children = this.getChildren(this.currentData);

    if (children.length === 0) {
      const emptyMsg = new Text(this.emptyMessage);
      emptyMsg.addClass("NavigationList-empty");
      this.content.add(emptyMsg);
      return;
    }

    children.forEach((child) => {
      this.content.add(this.renderItem(child, this));
    });
  }

  /**
   * @param {Object} item
   * @param {NavigationList} list
   * @returns {Container}
   */
  defaultRenderItem(item, list) {
    const children = this.getChildren(item);
    const hasChildren = children.length > 0;

    const row = new Container();
    row.addClass("NavigationList-item");
    if (hasChildren) row.addClass("has-children");
    row.dom.setAttribute("role", "listitem");
    row.dom.tabIndex = 0;

    const label = new Text(this.getLabel(item));
    label.addClass("NavigationList-label");
    row.add(label);

    if (hasChildren) {
      const arrow = new Icon("chevron_right");
      arrow.addClass("NavigationList-chevron");
      if (this.autoNavigate) {
        arrow.dom.setAttribute("aria-hidden", "true");
      } else {
        arrow.dom.setAttribute("role", "button");
        arrow.dom.setAttribute("aria-label", "Open");
        arrow.dom.tabIndex = 0;
        const open = (event) => {
          event.preventDefault();
          event.stopPropagation();
          this.navigateTo(item);
        };
        arrow.dom.addEventListener("click", open);
        arrow.dom.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " " || event.code === "Space") open(event);
        });
      }
      row.add(arrow);
    }

    const activate = (event) => {
      if (this.onItemClick) this.onItemClick(item, list, event);
      if (this.autoNavigate && hasChildren) this.navigateTo(item);
    };

    row.onClick(activate);
    row.dom.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " " || event.code === "Space") {
        event.preventDefault();
        activate(event);
      }
    });

    return row;
  }

  /**
   * @returns {Container}
   */
  getElement() {
    return this.panel;
  }
}

export { NavigationList };
