# aeco-dev GUI

`@aeco-dev/gui` has the widgets for the pages of a Bonsai Web application: a ribbon, docked panels, dialogs, lists, a tree and fields.

Each widget is a function that returns a DOM element. There is no wrapper object and no class. To change a widget, use the DOM: `text.textContent = 'Saved'`, `input.value`, `panel.hidden = true`.

```js
import { button, column, text, workspace } from '@aeco-dev/gui';

const app = workspace();
document.body.append( app );

app.ribbon.addTab( 'file', 'File' );
app.ribbon.addGroup( 'file', 'File', button( 'Save', () => save(), 'save' ) );

const count = text( '0 models' );
app.addPanel( { id: 'models', dock: 'left', label: 'Models', icon: 'folder_open' }, column( count ) );
app.viewport.append( myCanvas );
```

`examples/index.html` shows each widget in one workspace. The same page is online at <https://myoualid.github.io/drawui/>.

## Install

```sh
npm install @aeco-dev/gui
```

A bundler resolves the package name. A page with no build tool maps it:

```html
<link rel="stylesheet" href="./node_modules/@aeco-dev/gui/dist/fonts.css">
<link rel="stylesheet" href="./node_modules/@aeco-dev/gui/dist/gui.css">
<script type="importmap">
{ "imports": { "@aeco-dev/gui": "./node_modules/@aeco-dev/gui/dist/gui.js" } }
</script>
```

The package has no dependency.

## The widgets

`dist/types/index.d.ts` is the full reference: each function has its description there.

| Function | Returns | Use |
| --- | --- | --- |
| `el( tag, props, ...children )` | the element | Any element. `props` are DOM properties, and `class`, `style`, `data`, `attrs` |
| `text`, `caption`, `badge`, `kbd`, `icon` | a `span` or `small` | Text, small text, a framed value, a key cap, a Material Symbols icon |
| `row( ...children )`, `column( ...children )` | a `div` | Children side by side, or one under the other, with a gap |
| `button( label, onClick, icon )` | a `button` | A button with a label |
| `iconButton( icon, title, onClick )` | a `button` | A button that is only an icon |
| `checkbox`, `switchInput`, `textInput`, `searchInput`, `numberInput`, `colorInput` | an `input` | Native fields: read `value`, `checked`, `valueAsNumber`. A switch is a checkbox drawn as a switch |
| `dropdown( options, value, onChange )` | a `select` | `options` maps each value to its label |
| `field( label, control, tip )` | a `label` | A control with its label above it |
| `labeled( control, label )` | a `label` | A control with its label after it |
| `section( { title, actions, collapsed }, ...children )` | a `div` with `body`, `header`, `toggle()` | A titled group that closes and opens |
| `tabs( [ { id, label, content } ], onSelect )` | a `div` with `selected`, `select()`, `add()` | A tab strip over the content of the selected tab |
| `dialog( { title, icon, width, onToggle }, ...children )` | a `dialog` with `body`, `setTitle()`, `toggle()` | A window over the page that does not block it |
| `list( ...items )`, `listItem( { label, icon, checked, onToggle, actions } )` | a `div`, a `label` | A list of items with a checkbox and buttons |
| `propertyGrid( rows, { title, emptyText } )` | a `div` with `setRows()` | Names and values in two columns |
| `spreadsheet( rows, { columns, key, numbers, selected, rowClass, group, groupsClosed, checks, empty, onSelect, onEdit, onCheck } )` | a `div` with `update()`, `rows()`, `checked()` and `check()` | A table of rows: a header that sorts, row numbers, groups that close and open, check boxes for an action on many rows, the arrow keys, and cells that the user edits (text, a number or a choice) |
| `summaryCard( icon, title, subtitle )` | a `div` with `set()` | What the rows under it are about |
| `statusBar()` | a `div` with `show()`, `settle()` | A message with a progress bar |
| `toolbar( { vertical, label }, ...children )` | a `div` | Icon buttons in one frame, in a row or in a column |
| `menu( ...children )`, `tile( label, preview, onClick )` | a `div`, a `button` | The choices that a toolbar button opens, and a choice with a picture |
| `tree( options )` | a `div` with `setData()`, `refresh()`, `select()`, `expanded` | A hierarchy that opens in place |
| `drillList( options )` | a `div` with `setData()`, `refresh()`, `select()`, `open()`, `current` | A hierarchy, one level at a time |
| `schedule( tasks, { title, today, links, showLinks, zoom, selected, linked, onSelect } )` | a `div` with `update()` | A task list with its columns and a Gantt chart. A task with `children` is a group that opens and closes |
| `costs( lines, { columns, money, total, meter, selected, linked, onSelect } )` | a `div` with `update()` | A cost plan: a tree of cost lines with their amounts in columns |
| `loads( sections, { weeks, today, zoom, selected, linked, onSelect } )` | a `div` with `update()` | The load of each resource, week by week, on the time axis of the schedule |
| `cashFlowChart( data, { width, height, theme, part } )` | a `div` with `update()` | The cost of each month as bars and the cumulative cost as a line |
| `sheetBar( { root, items, actions, covered, onChange } )` | a `nav` with `show()`, `refresh()` and `opened` | On a small screen, the bar at the foot of a page with its own layout: it opens one panel at a time over the view |
| `workspace( { left, right, bottom, compactPanel } )` | a `div` with `ribbon`, `viewport`, `footer`, `addPanel()`… | The frame of an application |
| `shortcuts( { 'ctrl+z': undo } )` | the function that stops | Keyboard shortcuts, not while the user types |
| `fileDrop( target, onDrop, types )` | the function that stops | The files and folders that the user drops on `target` |
| `popover( button, menu )` | the function that shows or hides the menu | A menu that closes at a click outside it |

A tree and a drill-down list read your items through the same options: `id`, `label`, `children`, and optionally `subtitle`, `actions`, `rowClass`, `onClick`, `emptyText`.

## The workspace

`workspace()` makes the page of an application: a ribbon with tabs on top, a viewport in the middle, docks on the left, the right and the bottom, and a footer.

- `ribbon.addTab( id, label )` and `ribbon.addGroup( tab, name, ...controls )` fill the ribbon. A group shows while its tab is selected.
- `addPanel( { id, dock, label, icon }, ...content )` adds a panel to a dock. `panel.show( false )` hides it. A dock opens when a panel shows in it, and closes when none shows.
- The user drags a panel by its header to another dock, and undocks it into a dialog.
- `panelsDialog` has a checkbox for each panel.
- On a phone or a tablet, the workspace shows one panel at a time with a tab for each, and the ribbon is a bar along the bottom.

## Small screens

A screen is small (compact) when it is upright, 900 pixels wide or less, or a touch screen whose short side is 900 pixels or less. `isCompact( width, height )` gives the rule. `workspace()` uses it, and so does a page with its own layout:

- `watchCompact( element )` gives the element the class `is-compact` (and `is-portrait` or `is-landscape`) while it is small. Style the small layout with these classes, not with a media query of your own.
- `sheetBar( { root, items } )` is the bar at the foot of a small screen. Each item has a panel, and the bar opens one at a time. Give `covered` for a selection that covers the open panel, and call `refresh()` when it changes. On a large screen the bar does not show and does not change the panels.

```js
import { el, sheetBar } from '@aeco-dev/gui';

const model = el( 'aside', {}, 'The model' );
const tables = el( 'section', {}, 'The tables' );
const root = el( 'div', {}, model, tables );
const bar = sheetBar( { root, items: [
	{ id: 'model', label: 'Model', icon: 'tune', panel: model },
	{ id: 'tables', label: 'Tables', icon: 'table_rows', panel: tables },
] } );
root.append( bar );
```

On a touch screen, buttons are 36 pixels high or more.

## Toolbars

`toolbar()` draws icon buttons in one frame. It is horizontal, or vertical with `{ vertical: true }`. The page gives it its place, for example in a corner of the viewport.

```js
import { button, iconButton, labeled, menu, popover, switchInput, toolbar } from '@aeco-dev/gui';

const more = iconButton( 'tune', 'More display options' );
const choices = menu( 'Overlays', labeled( switchInput( false, setXray ), 'X-ray' ), button( 'Clear colors', clear ) );
popover( more, choices );

const bar = toolbar( { label: 'Shading' }, iconButton( 'grid_on', 'Technical', technical ), document.createElement( 'hr' ), more, choices );
Object.assign( bar.style, { position: 'absolute', top: '12px', right: '12px' } );
app.viewport.append( bar );
```

- An `hr` between two buttons is a separator. A button with the class `is-active` shows as on.
- A menu opens under a horizontal toolbar and beside a vertical one. It opens on the other side when it would leave the place of the toolbar.
- In a menu, a text is a heading, a `row` of tiles shares the width, a `labeled` control has its label on the left, and a `button` takes the full width.

## Styles

- `gui.css` has the styles of the widgets. `fonts.css` loads Nunito, Inconsolata and Material Symbols from Google Fonts. The two files are separate, so the widgets do not wait for the font host. A page with its own copy of the fonts does not load `fonts.css`.
- The colours, sizes and fonts are CSS variables with the prefix `--dui-` (`styles/tokens.css`). The default theme is dark. `<html data-theme="light">` selects the light theme.
- A page adds these classes itself: `primary` or `secondary` on a button, `is-active` on an icon button or a tile that is on, and `Logo` on an element that holds a logo image.

## Develop

```sh
npm install
npm run build       # dist/gui.js, dist/gui.css, dist/fonts.css, dist/types/
npm test            # builds, then runs the tests on the built library
npm run typecheck
```

The sources are TypeScript in `src/`, one file for each family of widgets. The tests run in Node on a DOM (happy-dom). One test fails when the styles name a class that the sources do not make.

## Changes from 0.2

- One package: `@aeco-dev/layout` is now `workspace()` of this package.
- Functions in place of classes: `button( 'Save', onClick )`, not `new Button( 'Save' )`. A widget is its DOM element, so there is no `.dom`.
- These widgets are removed: `NodeGraph`, `GanttChart`, `DataGrid`, `Chart`, `Markdown`, `RadialMenu`, `Toast`, `Flyout`, `SortableList`, `NavigationView`, `AppShell`, `FloatingWindow`, `Slider`, `InputDate`, `ThemeToggle`, `Tooltip` and `LoadingCube`. A tooltip is the `title` of an element. Version 0.2.4 on npm keeps them.

## License

MIT
