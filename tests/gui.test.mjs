// The widgets, on the built library (dist/gui.js) and a DOM in Node.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { click, press, tick } from './dom.mjs';

const gui = await import('../dist/gui.js');
const { button, checkbox, dialog, drillList, dropdown, el, field, iconButton, labeled, listItem, menu, numberInput, popover, propertyGrid, readDrop, row, section, shortcuts, statusBar, summaryCard, switchInput, tabs, tile, toolbar, tree, workspace } = gui;

test('el() sets properties, the short forms and children', () => {
  const element = el('div', { id: 'a', class: 'Row wide', style: { gap: '2px' }, data: { kind: 'x' }, attrs: { 'aria-label': 'A' } }, 'text', null, false, el('span'));
  assert.equal(element.id, 'a');
  assert.equal(element.className, 'Row wide');
  assert.equal(element.style.gap, '2px');
  assert.equal(element.dataset.kind, 'x');
  assert.equal(element.getAttribute('aria-label'), 'A');
  assert.equal(element.childNodes.length, 2);
});

test('each export is a function: the library has no class and no object to configure', () => {
  for (const [name, value] of Object.entries(gui)) assert.equal(typeof value, 'function', name);
  for (const name of Object.keys(gui)) assert.match(name, /^[a-z]/, `${name} starts with a lower-case letter`);
});

test('each factory returns a DOM element', () => {
  const made = {
    text: gui.text('a'), caption: gui.caption('a'), badge: gui.badge('a'), kbd: gui.kbd('A'), icon: gui.icon('home'), row: gui.row(), column: gui.column(),
    button: button('Save'), iconButton: iconButton('save', 'Save'), checkbox: checkbox(), switchInput: switchInput(), textInput: gui.textInput(), searchInput: gui.searchInput(),
    numberInput: numberInput(), colorInput: gui.colorInput(), dropdown: dropdown({ a: 'A' }), field: field('X', numberInput()), labeled: labeled(checkbox(), 'Grid'),
    section: section({ title: 'S' }), tabs: tabs([]), dialog: dialog({ title: 'D' }), list: gui.list(), listItem: listItem({ label: 'L' }),
    propertyGrid: propertyGrid(), summaryCard: summaryCard('home'), statusBar: statusBar(), tree: tree({ id: String, label: String, children: () => [] }),
    drillList: drillList({ id: String, label: String, children: () => [], title: String }), workspace: workspace(),
    toolbar: toolbar({}), menu: menu(), tile: tile('Shaded', el('span')),
    schedule: gui.schedule(), costs: gui.costs(), loads: gui.loads(), cashFlowChart: gui.cashFlowChart(null),
    spreadsheet: gui.spreadsheet([], { columns: [] }), sheetBar: gui.sheetBar({ root: el('div'), items: [] }),
  };
  for (const [name, element] of Object.entries(made)) assert.ok(element instanceof HTMLElement, name);
  const factories = Object.keys(gui).filter((name) => !['el', 'isTyping', 'shortcuts', 'fileDrop', 'readDrop', 'popover', 'isCompact', 'watchCompact'].includes(name));
  assert.deepEqual(Object.keys(made).sort(), factories.sort());
});

test('a small screen is compact: upright, or 900 pixels wide or less', () => {
  assert.equal(gui.isCompact(390, 844), true);
  assert.equal(gui.isCompact(820, 1180), true);
  assert.equal(gui.isCompact(900, 600), true);
  assert.equal(gui.isCompact(1280, 800), false);
});

test('the sheet bar opens one panel at a time on a small screen, and a selection covers it', () => {
  const sized = (width, height) => {
    const root = el('div');
    Object.defineProperty(root, 'clientWidth', { value: width });
    Object.defineProperty(root, 'clientHeight', { value: height });
    return root;
  };
  const model = el('aside');
  const tables = el('section');
  let covered = false;
  let more = false;
  const root = sized(390, 844);
  const bar = gui.sheetBar({ root, items: [
    { id: 'model', label: 'Model', icon: 'tune', panel: model },
    { id: 'tables', label: 'Tables', icon: 'table_rows', panel: tables, when: () => more },
  ], covered: () => covered });
  const [modelButton, tablesButton] = bar.querySelectorAll('[data-sheet]');
  assert.equal(root.classList.contains('is-compact'), true);
  // nothing open: the view alone; a button with no use now does not show
  assert.equal(model.classList.contains('is-sheet-closed'), true);
  assert.equal(tablesButton.hidden, true);
  click(modelButton);
  assert.equal(bar.opened, 'model');
  assert.equal(model.classList.contains('is-sheet-closed'), false);
  assert.equal(modelButton.classList.contains('active'), true);
  more = true;
  bar.refresh();
  click(tablesButton);
  assert.equal(model.classList.contains('is-sheet-closed'), true);
  assert.equal(tables.classList.contains('is-sheet-closed'), false);
  // a selection covers the open panel, and gives it back
  covered = true;
  bar.refresh();
  assert.equal(tables.classList.contains('is-sheet-closed'), true);
  covered = false;
  bar.refresh();
  assert.equal(tables.classList.contains('is-sheet-closed'), false);
  // the open button again closes it
  click(tablesButton);
  assert.equal(bar.opened, null);
  // a large screen: the page puts the panels, the bar does nothing to them
  const wide = sized(1280, 800);
  const panel = el('aside');
  gui.sheetBar({ root: wide, items: [{ id: 'model', label: 'Model', icon: 'tune', panel }] });
  assert.equal(wide.classList.contains('is-compact'), false);
  assert.equal(panel.classList.contains('is-sheet-closed'), false);
});

test('a button calls its handler; an icon button has its title as its name', () => {
  let clicks = 0;
  click(button('Save', () => clicks++, 'save'));
  assert.equal(clicks, 1);
  const icon = iconButton('save', 'Save file');
  assert.equal(icon.title, 'Save file');
  assert.equal(icon.ariaLabel, 'Save file');
  assert.equal(icon.querySelector('.Icon').textContent, 'save');
});

test('inputs are native: a checkbox reports its value, a dropdown has its options, a number field reads NaN for no number', () => {
  const seen = [];
  const box = checkbox(false, (on) => seen.push(on));
  box.checked = true;
  box.dispatchEvent(new Event('change'));
  assert.deepEqual(seen, [true]);
  const menu = dropdown({ m: 'metre', mm: 'millimetre' }, 'mm');
  assert.equal(menu.value, 'mm');
  assert.equal(menu.options.length, 2);
  const number = numberInput(1.5, 0.01);
  assert.equal(number.valueAsNumber, 1.5);
  number.value = '';
  assert.ok(Number.isNaN(number.valueAsNumber));
});

test('a section closes and opens from its header, and not from a button in it', () => {
  const action = iconButton('filter_alt', 'Filter');
  const part = section({ title: 'Properties', actions: [action] }, el('span'));
  assert.equal(part.classList.contains('collapsed'), false);
  assert.equal(part.body.children.length, 1);
  click(part.header);
  assert.equal(part.classList.contains('collapsed'), true);
  assert.equal(part.header.ariaExpanded, 'false');
  click(action);
  assert.equal(part.classList.contains('collapsed'), true);
  part.toggle(true);
  assert.equal(part.classList.contains('collapsed'), false);
  assert.equal(section({ title: 'Closed', collapsed: true }).classList.contains('collapsed'), true);
});

test('tabs show the content of the selected tab and report a click', () => {
  const picked = [];
  const a = el('div');
  const b = el('div');
  const view = tabs([{ id: 'a', label: 'A', content: a }, { id: 'b', label: 'B', content: b }], (id) => picked.push(id));
  assert.equal(view.selected, 'a');
  assert.equal(b.hidden, true);
  click(view.querySelectorAll('.Tab')[1]);
  assert.deepEqual(picked, ['b']);
  assert.equal(a.hidden, true);
  assert.equal(b.hidden, false);
  view.select('a');
  assert.deepEqual(picked, ['b']);
  view.add({ id: 'c', label: 'C' });
  assert.equal(view.querySelectorAll('.Tab').length, 3);
  assert.equal(view.selected, 'a');
});

test('a dialog shows on toggle, reports it, and closes with its button', () => {
  const seen = [];
  const window = dialog({ title: 'Settings', onToggle: (open) => seen.push(open) }, el('span'));
  assert.equal(window.open, false);
  window.toggle();
  assert.equal(window.open, true);
  assert.equal(window.parentNode, document.body);
  window.setTitle('Other');
  assert.equal(window.querySelector('.Header .Text').textContent, 'Other');
  click(window.querySelector('.Panel-close'));
  assert.equal(window.open, false);
  assert.deepEqual(seen, [true, false]);
  window.remove();
});

test('a property grid shows a dash for no value, and its empty text for no row', () => {
  const grid = propertyGrid([['Name', 'Wall'], ['Tag', null]], { title: 'Set', emptyText: 'No rows' });
  assert.deepEqual([...grid.querySelectorAll('.PropertyGrid-value')].map((cell) => cell.textContent), ['Wall', '—']);
  assert.equal(grid.querySelector('.PropertyGrid-title').textContent, 'Set');
  grid.setRows([]);
  assert.equal(grid.querySelector('.PropertyGrid-empty').textContent, 'No rows');
});

test('a status bar shows a message, then hides after it settles', async () => {
  const bar = statusBar();
  assert.equal(bar.hidden, true);
  bar.show('Loading', null);
  assert.equal(bar.hidden, false);
  assert.equal(bar.classList.contains('is-indeterminate'), true);
  bar.show('Half', 0.5);
  assert.equal(bar.querySelector('.StatusBar-percentage').textContent, '50%');
  bar.settle('Done', 5);
  assert.equal(bar.querySelector('.StatusBar-text').textContent, 'Done');
  await tick(20);
  assert.equal(bar.hidden, true);
});

const site = { id: 'site', name: 'Site', children: [{ id: 'building', name: 'Building', children: [{ id: 'wall', name: 'Wall', children: [] }] }] };
const reads = (seen) => ({
  id: (item) => item.id,
  label: (item) => item.name,
  children: (item) => item.children,
  subtitle: (item) => item.id,
  actions: (item) => [iconButton('visibility', `Hide ${item.name}`, () => seen.push(`hide ${item.id}`))],
  onClick: (item) => seen.push(item.id),
  emptyText: () => 'Nothing',
});

test('a tree opens its roots, opens a row from its toggle, and reports a click on a row but not on its buttons', () => {
  const seen = [];
  const view = tree(reads(seen));
  assert.equal(view.querySelector('.TreeView-empty').textContent, 'Nothing');
  view.setData([site]);
  const labels = () => [...view.querySelectorAll('.TreeView-label')].map((label) => label.textContent);
  assert.deepEqual(labels(), ['Site', 'Building']);
  click(view.querySelectorAll('.TreeView-toggle')[1]);
  assert.deepEqual(labels(), ['Site', 'Building', 'Wall']);
  assert.deepEqual(seen, []);
  click(view.querySelectorAll('.TreeView-label')[2]);
  click(view.querySelectorAll('.TreeView-actions button')[2]);
  assert.deepEqual(seen, ['wall', 'hide wall']);
  view.select('wall');
  assert.equal(view.querySelector('.is-selected .TreeView-label').textContent, 'Wall');
  assert.equal(view.querySelector('.TreeView-subtitle').textContent, 'site');
});

test('a drill-down list shows one level, and its chevron and back button change the level', () => {
  const seen = [];
  const view = drillList({ ...reads(seen), title: (item) => item.name });
  view.setData(site);
  const labels = () => [...view.querySelectorAll('.NavigationList-label')].map((label) => label.textContent);
  assert.deepEqual(labels(), ['Building']);
  assert.equal(view.querySelector('.NavigationList-back').hidden, true);
  click(view.querySelector('.NavigationList-chevron'));
  assert.deepEqual(labels(), ['Wall']);
  assert.equal(view.current.id, 'building');
  assert.equal(view.querySelector('.Header .Text').textContent, 'Building');
  click(view.querySelector('.NavigationList-back'));
  assert.deepEqual(labels(), ['Building']);
  view.open([site, site.children[0], site.children[0].children[0]]);
  assert.equal(view.querySelector('.NavigationList-empty').textContent, 'Nothing');
  assert.deepEqual(seen, []);
});

test('shortcuts run for a key with its modifiers, and not while the user types', () => {
  const seen = [];
  const stop = shortcuts({ 'ctrl+z': () => seen.push('undo'), 'ctrl+shift+z': () => seen.push('redo'), 'ctrl+alt+b': () => seen.push('dock') });
  press('z', { ctrlKey: true });
  press('Z', { ctrlKey: true, shiftKey: true });
  press('b', { ctrlKey: true, altKey: true });
  press('z');
  const input = document.body.appendChild(el('input'));
  input.focus();
  press('z', { ctrlKey: true });
  input.remove();
  stop();
  press('z', { ctrlKey: true });
  assert.deepEqual(seen, ['undo', 'redo', 'dock']);
});

test('a drop gives its files with their folders, and the text of the drag types asked for', async () => {
  const file = (name) => ({ name });
  const fileEntry = (name) => ({ isFile: true, name, file: (done) => done(file(name)) });
  const folder = (name, children) => ({
    isFile: false,
    name,
    createReader() {
      const batches = [children, []];
      return { readEntries: (done) => done(batches.shift()) };
    },
  });
  const transfer = {
    getData: (type) => (type === 'text/x-row' ? '{"id":1}' : ''),
    items: [{ webkitGetAsEntry: () => folder('site', [fileEntry('a.ifc'), folder('more', [fileEntry('b.ifc')])]) }, { webkitGetAsEntry: () => null }],
    files: [file('loose.ifc')],
  };
  const drop = await readDrop(transfer, ['text/x-row', 'text/x-none']);
  assert.deepEqual(drop.files.map((item) => item.path), ['site/a.ifc', 'site/more/b.ifc']);
  assert.deepEqual(drop.data, { 'text/x-row': '{"id":1}' });
  const loose = await readDrop({ getData: () => '', items: [], files: [file('loose.ifc')] });
  assert.deepEqual(loose.files.map((item) => item.path), ['loose.ifc']);
});

test('a workspace opens the dock of a panel that shows, and closes a dock with none', () => {
  const app = workspace();
  document.body.append(app);
  const columns = () => app.style.gridTemplateColumns;
  assert.equal(app.isOpen('left'), false);
  const spatial = app.addPanel({ id: 'spatial', dock: 'left', label: 'Spatial', icon: 'account_tree' }, el('span'));
  const log = app.addPanel({ id: 'log', dock: 'bottom', label: 'Log', icon: 'terminal', hidden: true });
  assert.equal(app.isOpen('left'), true);
  assert.equal(app.isOpen('bottom'), false);
  assert.match(columns(), /^minmax\(0(px)?, 320px\) 7px/);
  assert.equal(spatial.shown(), true);
  assert.equal(log.shown(), false);
  log.show();
  assert.equal(app.isOpen('bottom'), true);
  spatial.show(false);
  assert.equal(app.isOpen('left'), false);
  assert.match(columns(), /^minmax\(0(px)?, 0px\) 0px/);
  app.toggle('left');
  assert.equal(app.isOpen('left'), true);
  app.removePanel(log);
  assert.equal(app.isOpen('bottom'), false);
  assert.deepEqual(app.panels, [spatial]);
  app.destroy();
  assert.equal(app.isConnected, false);
});

test('a panel moves its content to a dialog when it is undocked, and takes it back', () => {
  const app = workspace();
  document.body.append(app);
  const content = el('span', {}, 'content');
  const panel = app.addPanel({ id: 'properties', dock: 'right', label: 'Properties', icon: 'tune' }, content);
  click(panel.querySelector('.WorkspacePanel-float'));
  const floating = document.querySelector('dialog[open]');
  assert.ok(floating.contains(content));
  assert.equal(panel.hidden, true);
  assert.equal(panel.shown(), true);
  assert.equal(app.isOpen('right'), false);
  click(floating.querySelector('.Panel-close'));
  assert.ok(panel.body.contains(content));
  assert.equal(panel.hidden, false);
  assert.equal(app.isOpen('right'), true);
  assert.equal(document.querySelector('dialog[open]'), null);
  app.destroy();
});

test('the ribbon shows the groups of the selected tab, and the groups of no tab', () => {
  const app = workspace();
  app.ribbon.addTab('file', 'File');
  app.ribbon.addTab('view', 'View');
  const file = app.ribbon.addGroup('file', 'File', button('Open'));
  const view = app.ribbon.addGroup('view', 'Viewport', labeled(checkbox(), 'Grid'), labeled(checkbox(), 'Axes'), button('Fit'));
  const always = app.ribbon.addGroup('', 'Workspace', button('Panels'));
  assert.equal(app.ribbon.selected, 'file');
  assert.deepEqual([file.hidden, view.hidden, always.hidden], [false, true, false]);
  assert.equal(view.querySelectorAll('.RibbonChecks > label').length, 2);
  click(app.querySelectorAll('.RibbonWorkModes .Tab')[1]);
  assert.equal(app.ribbon.selected, 'view');
  assert.deepEqual([file.hidden, view.hidden, always.hidden], [true, false, false]);
  app.ribbon.select('file');
  assert.equal(app.querySelector('.RibbonWorkModes .Tab.selected').textContent, 'File');
  app.destroy();
});

test('the panels dialog has a checkbox for each panel', () => {
  const app = workspace();
  document.body.append(app);
  const spatial = app.addPanel({ id: 'spatial', dock: 'left', label: 'Spatial', icon: 'account_tree' });
  app.addPanel({ id: 'log', dock: 'bottom', label: 'Log', icon: 'terminal', hidden: true });
  app.panelsDialog.toggle();
  const boxes = [...app.panelsDialog.querySelectorAll('input')];
  assert.deepEqual(boxes.map((box) => box.checked), [true, false]);
  boxes[0].checked = false;
  boxes[0].dispatchEvent(new Event('change'));
  assert.equal(spatial.shown(), false);
  app.destroy();
  assert.equal(app.panelsDialog.isConnected, false);
});

test('a toolbar is a row or a column of buttons, with separators', () => {
  const across = toolbar({ label: 'Shading' }, iconButton('grid_on', 'Technical'), el('hr'), iconButton('tune', 'More'));
  assert.equal(across.className, 'Toolbar');
  assert.equal(across.role, 'toolbar');
  assert.equal(across.ariaLabel, 'Shading');
  assert.equal(across.ariaOrientation, 'horizontal');
  assert.deepEqual([...across.children].map((child) => child.tagName), ['BUTTON', 'HR', 'BUTTON']);
  const down = toolbar({ vertical: true }, iconButton('home', 'Home'));
  assert.equal(down.className, 'Toolbar Toolbar-vertical');
  assert.equal(down.ariaOrientation, 'vertical');
});

test('a menu has headings, tiles and switches, and opens from its button', () => {
  const seen = [];
  const shaded = tile('Shaded', el('span'), () => seen.push('shaded'));
  const xray = switchInput(false, (on) => seen.push(`xray ${on}`));
  const options = iconButton('tune', 'More');
  const panel = menu('Style', row(shaded), 'Overlays', labeled(xray, 'X-ray'), button('Clear', () => seen.push('clear')));
  assert.deepEqual([...panel.querySelectorAll('.Menu-heading')].map((heading) => heading.textContent), ['Style', 'Overlays']);
  assert.equal(shaded.querySelector('.Tile-label').textContent, 'Shaded');
  assert.equal(xray.role, 'switch');
  const show = popover(options, panel);
  document.body.append(toolbar({}, options, panel));
  assert.equal(panel.hidden, true);
  click(options);
  assert.equal(panel.hidden, false);
  assert.equal(options.ariaExpanded, 'true');
  click(shaded);
  xray.checked = true;
  xray.dispatchEvent(new Event('change'));
  assert.deepEqual(seen, ['shaded', 'xray true']);
  // a click outside the button and the menu, or Escape, closes it
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  assert.equal(panel.hidden, true);
  show(true);
  press('Escape');
  assert.equal(panel.hidden, true);
  // a menu that would pass the left edge of the place of its toolbar opens on the other side
  panel.getBoundingClientRect = () => ({ left: -20 });
  show(true);
  assert.equal(panel.classList.contains('is-flipped'), true);
  show(false);
  options.parentNode.remove();
});

test('the styles name no class that the sources do not make', () => {
  const sources = readdirSync('src').map((file) => readFileSync(`src/${file}`, 'utf8')).join('\n');
  // what a page adds itself, as README.md says
  const forPages = ['primary', 'secondary', 'Logo', 'Image', 'is-active'];
  // a name is in the sources whole, or in two parts: `Resizer-${ dock }`, `${ prefix }-label`
  const made = (name) => {
    const [first, ...rest] = name.split('-');
    return new RegExp(`\\b${name}\\b`).test(sources) || sources.includes(`${first}-\${`) || (rest.length > 0 && sources.includes(`}-${rest.join('-')}`) && sources.includes(`'${first}'`));
  };
  const classes = new Set();
  for (const file of ['components.css', 'structure.css', 'rules.css', 'review.css']) {
    const css = readFileSync(`styles/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, name] of css.matchAll(/\.([A-Za-z][\w-]*)/g)) classes.add(name);
  }
  const unknown = [...classes].filter((name) => !forPages.includes(name) && !made(name));
  assert.deepEqual(unknown, []);
});

test('the schedule draws groups, tasks and milestones; a group closes; a task selects', () => {
  const selected = [];
  const tasks = [{
    key: 'shell', name: 'Shell', code: 'A', start: '2027-03-01', finish: '2027-03-18', children: [
      { key: 'slab', name: 'Pour the slab', code: 'A.1', start: '2027-03-01', finish: '2027-03-03', duration: 3, float: 0, critical: true, completion: 1 },
      { key: 'walls', name: 'Build the walls', code: 'A.2', start: '2027-03-08', finish: '2027-03-18', duration: 8, float: 0, completion: 0.15, amount: '2,200' },
      { key: 'done', name: 'Shell done', start: '2027-03-18', finish: '2027-03-18', milestone: true },
    ],
  }];
  const sheet = gui.schedule(tasks, { title: 'Programme', today: '2027-03-10', onSelect: (key) => selected.push(key) });
  assert.equal(sheet.querySelectorAll('.Review-group').length, 2);
  assert.equal(sheet.querySelectorAll('.Review-task').length, 3);
  assert.equal(sheet.querySelectorAll('.Review-bar.critical.done').length, 1);
  assert.equal(sheet.querySelectorAll('.Review-diamond').length, 1);
  assert.ok(sheet.querySelector('.Review-today'));
  click(sheet.querySelector('[data-key="walls"]'));
  assert.deepEqual(selected, ['walls']);
  sheet.update(undefined, { selected: 'walls', linked: new Set(['slab']) });
  assert.ok(sheet.querySelector('[data-key="walls"]').classList.contains('is-selected'));
  assert.ok(sheet.querySelector('[data-key="slab"]').classList.contains('is-linked'));
  assert.ok(sheet.querySelector('[data-key="done"]').classList.contains('is-other'));
  click(sheet.querySelectorAll('.Review-group .Review-label')[1]);
  assert.equal(sheet.querySelectorAll('.Review-task').length, 0);
});

test('the cost plan shows its lines in columns, opens a line, and adds the total', () => {
  const lines = [{ key: 'c1', code: '1', name: 'Shell', amounts: { budget: 4120 }, children: [
    { key: 'c11', code: '1.1', name: 'Slab concrete', amounts: { budget: 1920 }, tags: ['task'] },
  ] }];
  const sheet = gui.costs(lines, { columns: [{ id: 'budget', title: 'Budget' }], total: { name: 'Total', amounts: { budget: 4120 } } });
  assert.deepEqual([...sheet.querySelectorAll('.Review-cost-row')].map((row) => row.lastElementChild.textContent), ['Budget', '4,120', '1,920', '4,120']);
  click(sheet.querySelector('.Review-cost-row.branch .Review-twist'));
  assert.equal(sheet.querySelectorAll('.Review-cost-row').length, 3);
});

test('a spreadsheet numbers its rows, sorts by a header, selects a row and reports an edit', () => {
  const selected = [];
  const edits = [];
  const sheet = gui.spreadsheet([{ id: 'a', name: 'Wall', depth: 50 }, { id: 'b', name: 'Beam', depth: 120 }], {
    columns: [{ key: 'name', title: 'Name', edit: 'text' }, { key: 'depth', title: 'Depth', edit: 'number' }, { key: 'state', title: 'State', value: () => 'new', edit: { new: 'New', done: 'Done' } }],
    onSelect: (key) => selected.push(key),
    onEdit: (key, column, value) => edits.push([key, column, value]),
  });
  document.body.append(sheet);
  const names = () => [...sheet.querySelectorAll('tbody tr')].map((row) => [...row.children].slice(0, 2).map((td) => td.textContent).join(' '));
  assert.deepEqual(names(), ['1 Wall', '2 Beam']);
  click(sheet.querySelectorAll('th')[1]);
  assert.deepEqual(names(), ['1 Beam', '2 Wall'], 'up');
  click(sheet.querySelectorAll('th')[1]);
  assert.deepEqual(names(), ['1 Wall', '2 Beam'], 'down');
  assert.deepEqual(sheet.rows().map((row) => row.id), ['a', 'b']);

  click(sheet.querySelectorAll('tbody td')[1]);
  assert.deepEqual(selected, ['a']);
  sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  assert.deepEqual(selected, ['a', 'b']);
  assert.equal(sheet.querySelector('.is-active').textContent, 'Beam');

  sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  const input = sheet.querySelector('.Sheet-edit');
  input.value = 'Steel beam';
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.deepEqual(edits, [['b', 'name', 'Steel beam']]);

  sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  const number = sheet.querySelector('.Sheet-edit');
  number.value = '80';
  number.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(edits.length, 1, 'Escape drops the edit');

  // a click, a redraw by the page, then the double click: the active cell edits
  click(sheet.querySelectorAll('tbody td')[1]);
  sheet.update(undefined, { selected: 'a' });
  sheet.querySelector('.is-active').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  assert.ok(sheet.querySelector('.Sheet-edit'), 'a double click edits');
  sheet.querySelector('.Sheet-edit').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

  sheet.update([], { empty: 'No clash.' });
  assert.equal(sheet.querySelector('.Sheet-empty').textContent, 'No clash.');
  sheet.remove();
});

test('a spreadsheet groups its rows under a header that closes and opens', () => {
  const sheet = gui.spreadsheet([{ id: 'a', kind: 'Pipe' }, { id: 'b', kind: 'Duct' }, { id: 'c', kind: 'Pipe' }], {
    columns: [{ key: 'id', title: 'Id' }],
    group: (row) => `${row.kind}s`,
  });
  const lines = () => [...sheet.querySelectorAll('tbody tr')].map((row) => row.textContent);
  assert.deepEqual(lines(), ['▾Ducts1', '1b', '▾Pipes2', '2a', '3c']);
  click(sheet.querySelectorAll('.Sheet-group')[1]);
  assert.deepEqual(lines(), ['▾Ducts1', '1b', '▸Pipes2']);
  assert.deepEqual(sheet.rows().map((row) => row.id), ['b'], 'the rows that show');
});

test('a spreadsheet draws many rows in pages, with the selected row in them', () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({ id: `r${i}` }));
  const sheet = gui.spreadsheet(rows, { columns: [{ key: 'id', title: 'Id' }], limit: 3 });
  const drawn = () => sheet.querySelectorAll('.Sheet-row').length;
  assert.equal(drawn(), 3);
  assert.equal(sheet.querySelector('.Sheet-more').textContent, 'Show 3 more of 4');
  assert.equal(sheet.rows().length, 7, 'rows() gives all the rows, also the ones not drawn');
  click(sheet.querySelector('.Sheet-more td'));
  assert.equal(drawn(), 6);
  sheet.update(undefined, { selected: 'r6' });
  assert.equal(drawn(), 7, 'the selected row is drawn');
  assert.equal(sheet.querySelector('.is-selected .Sheet-num').textContent, '7');
});

test('a spreadsheet checks rows, a whole group, or all rows', () => {
  const seen = [];
  const sheet = gui.spreadsheet([{ id: 'a', kind: 'Pipe' }, { id: 'b', kind: 'Duct' }, { id: 'c', kind: 'Pipe' }], {
    columns: [{ key: 'id', title: 'Id' }],
    group: (row) => row.kind,
    groupsClosed: true,
    checks: true,
    onCheck: (keys) => seen.push(keys),
  });
  document.body.append(sheet);
  assert.deepEqual(sheet.rows(), [], 'the groups start closed');
  const boxes = () => [...sheet.querySelectorAll('.Sheet-check')];
  const tick = (input) => {
    input.checked = !input.checked;
    input.dispatchEvent(new Event('change'));
  };
  tick(boxes()[2]); // header, Duct, Pipe
  assert.deepEqual(sheet.checked(), ['a', 'c'], 'the group Pipe');
  assert.equal(boxes()[0].indeterminate, true, 'the header box is mixed');
  tick(boxes()[0]);
  assert.deepEqual(seen.at(-1), ['a', 'b', 'c'], 'all rows');
  sheet.check([]);
  assert.deepEqual(sheet.checked(), []);
  sheet.update(undefined, { selected: 'b' });
  assert.deepEqual(sheet.rows().map((row) => row.id), ['b'], 'the group of the selected row opens');
  sheet.remove();
});

test('the loads draw one bar for each week with a load', () => {
  const sheet = gui.loads([{ title: 'Labour', rows: [{ key: 'r1', name: 'Operatives', load: [2, 0, 4], unit: 'h' }] }], { weeks: ['2027-03-01', '2027-03-08', '2027-03-15'] });
  assert.equal(sheet.querySelectorAll('.Review-res').length, 1);
  assert.equal(sheet.querySelectorAll('.Review-load .bar').length, 2);
});

test('the cash flow chart draws a bar for each month and the cumulative line', () => {
  const chart = gui.cashFlowChart({ currency: '£', total: 300, rows: [
    { key: '2027-03', label: 'Mar 27', works: 100, contingency: 0, total: 100, cumulative: 100 },
    { key: '2027-04', label: 'Apr 27', works: 200, contingency: 0, total: 200, cumulative: 300 },
  ] }, { width: 600, height: 300 });
  assert.equal(chart.querySelectorAll('rect[fill]').length, 1 + 2 + 1);
  assert.ok(chart.querySelector('polyline'));
});
