/**
 * Widgets for the pages of a Bonsai Web application. Each factory returns
 * a plain DOM element, so the DOM is the rest of the API.
 *
 * @packageDocumentation
 */

export { el, icon, isTyping } from './dom.js';
export type { Child, Props } from './dom.js';
export { badge, button, caption, checkbox, colorInput, column, dropdown, field, iconButton, kbd, labeled, numberInput, row, searchInput, switchInput, text, textInput } from './controls.js';
export { dialog, section, tabs } from './panels.js';
export type { Dialog, DialogOptions, Section, SectionOptions, TabSpec, Tabs } from './panels.js';
export { list, listItem, propertyGrid, statusBar, summaryCard } from './lists.js';
export type { GridRow, ListItemOptions, PropertyGrid, StatusBar, SummaryCard } from './lists.js';
export { drillList, tree } from './tree.js';
export type { DrillList, HierarchyOptions, Tree } from './tree.js';
export { menu, tile, toolbar } from './toolbar.js';
export type { ToolbarOptions } from './toolbar.js';
export { fileDrop, popover, readDrop, shortcuts } from './input.js';
export type { Drop, DroppedFile } from './input.js';
export { isCompact, sheetBar, watchCompact } from './compact.js';
export type { SheetBar, SheetBarOptions, SheetItem } from './compact.js';
export { workspace } from './workspace.js';
export type { Dock, Panel, PanelOptions, Ribbon, Workspace, WorkspaceOptions } from './workspace.js';
export type { Day } from './timeline.js';
export { schedule } from './schedule.js';
export type { ScheduleLink, ScheduleOptions, ScheduleSheet, ScheduleTask } from './schedule.js';
export { costs } from './costs.js';
export type { CostColumn, CostLine, CostOptions, CostSheet } from './costs.js';
export { loads } from './loads.js';
export type { LoadOptions, LoadRow, LoadSection, LoadSheet } from './loads.js';
export { spreadsheet } from './sheet.js';
export type { SheetColumn, SheetOptions, Spreadsheet } from './sheet.js';
export { cashFlowChart } from './charts.js';
export type { CashFlow, CashFlowMonth, CashFlowOptions, ChartTheme } from './charts.js';
