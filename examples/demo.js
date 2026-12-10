// Each widget of the library in one workspace. Build the library first
// (npm run build), then serve the repository folder and open this page.

import {
  badge, button, caption, checkbox, colorInput, column, dialog, drillList, dropdown, field, fileDrop, icon, iconButton, kbd, labeled, list, listItem,
  menu, numberInput, popover, propertyGrid, row, searchInput, section, shortcuts, statusBar, summaryCard, switchInput, tabs, text, tile, toolbar, tree, workspace,
} from '../dist/gui.js';

const app = workspace({ compactPanel: 'properties' });
document.body.append(app);

// THE FOOTER AND THE VIEWPORT

const status = statusBar();
app.footer.append(status);
const report = (message) => status.settle(message, 1500);
const view = column(text('Viewport'), caption('Drop a file here, or press Ctrl+Z.'));
Object.assign(view.style, { alignItems: 'center', height: '100%', justifyContent: 'center' });
app.viewport.append(view);
fileDrop(app.viewport, (drop) => report(`Dropped ${drop.files.map((file) => file.path).join(', ')}`));
shortcuts({ 'ctrl+z': () => report('Undo') });

// TWO TOOLBARS OVER THE VIEWPORT: ONE ACROSS WITH A MENU, ONE DOWN

const modes = ['grid_on', 'circle', 'contrast'].map((name, index) => iconButton(name, `Style ${index + 1}`, () => {
  for (const mode of modes) mode.classList.toggle('is-active', mode === modes[index]);
  report(`Style ${index + 1}`);
}));
modes[1].classList.add('is-active');
const more = iconButton('tune', 'More display options');
const display = menu(
  'Style',
  row(tile('Shaded + edges', icon('deployed_code'), () => showDisplay(false)), tile('X-ray', icon('blur_on'), () => showDisplay(false))),
  'Overlays',
  labeled(switchInput(false, (on) => report(`X-ray ${on ? 'on' : 'off'}`)), 'X-ray'),
  labeled(switchInput(true), 'Selection outline'),
  button('Clear colors', () => showDisplay(false), 'format_color_reset'),
);
const showDisplay = popover(more, display);
const shading = toolbar({ label: 'Viewport shading' }, ...modes, document.createElement('hr'), more, display);
Object.assign(shading.style, { position: 'absolute', right: '12px', top: '12px' });

const layers = iconButton('layers', 'Layers');
const layerMenu = menu('Layers', labeled(switchInput(true), 'Walls'), labeled(switchInput(true), 'Slabs'));
popover(layers, layerMenu);
const tools = toolbar({ vertical: true, label: 'Tools' },
  iconButton('arrow_selector_tool', 'Select', () => report('Select')),
  iconButton('straighten', 'Measure', () => report('Measure')),
  document.createElement('hr'),
  layers,
  layerMenu,
);
Object.assign(tools.style, { position: 'absolute', left: '12px', top: '12px' });
app.viewport.append(shading, tools);

// A DIALOG

const settings = dialog({ title: 'Settings', icon: 'settings', width: '24rem', onToggle: (open) => settingsButton.classList.toggle('selected', open) },
  tabs([
    {
      id: 'view',
      label: 'View',
      content: column(
        field('Background', colorInput('#202329', (value) => report(`Background ${value}`))),
        field('Snapshot size', dropdown({ viewport: 'Viewport', hd: '1920 × 1080' }, 'viewport')),
        labeled(checkbox(true), 'Transparent background'),
      ),
    },
    {
      id: 'controls',
      label: 'Controls',
      content: column(row(text('Orbit'), kbd('Shift'), kbd('MMB')), row(text('Zoom'), kbd('Wheel'))),
    },
  ]),
);

// THE RIBBON

app.ribbon.addTab('file', 'File');
app.ribbon.addTab('view', 'View');
app.ribbon.addGroup('file', 'File', button('Open', () => report('Open'), 'folder_open'), button('Save', () => report('Saved'), 'save'));
const settingsButton = button('Settings', () => settings.toggle(), 'settings');
app.ribbon.addGroup('file', 'Settings', settingsButton);
app.ribbon.addGroup('view', 'Viewport', labeled(checkbox(true), 'Grid'), labeled(checkbox(false), 'Axes'), labeled(checkbox(false), 'Fog'));
app.ribbon.addGroup('view', 'Objects', button('Hide', () => report('Hidden'), 'visibility_off'), searchInput('GlobalId'));
app.ribbon.addGroup('', 'Workspace', button('Panels', () => app.panelsDialog.toggle(), 'view_sidebar'));

// A HIERARCHY, AS A TREE AND AS A DRILL-DOWN LIST

const site = {
  id: 'site',
  name: 'Site',
  type: 'IfcSite',
  children: [
    {
      id: 'building',
      name: 'Building',
      type: 'IfcBuilding',
      children: [
        { id: 'storey-0', name: 'Ground floor', type: 'IfcBuildingStorey', children: [{ id: 'wall', name: 'Wall', type: 'IfcWall', children: [] }, { id: 'window', name: 'Window', type: 'IfcWindow', children: [] }] },
        { id: 'storey-1', name: 'First floor', type: 'IfcBuildingStorey', children: [] },
      ],
    },
  ],
};
const hierarchy = {
  id: (item) => item.id,
  label: (item) => item.name,
  children: (item) => item.children,
  subtitle: (item) => item.type,
  actions: (item) => [iconButton('visibility', 'Hide', () => report(`Hide ${item.name}`))],
  emptyText: () => 'Nothing here',
  onClick: (item) => {
    spatial.select(item.id);
    drill.select(item.id);
    card.set(item.type, item.name);
    attributes.setRows([['Name', item.name], ['GlobalId', item.id], ['Description', null]]);
  },
};
const spatial = tree(hierarchy);
spatial.setData([site]);
const drill = drillList({ ...hierarchy, title: (item) => item.name });
drill.setData(site);
app.addPanel({ id: 'spatial', dock: 'left', label: 'Spatial', icon: 'account_tree', title: 'Navigator' }, spatial);
app.addPanel({ id: 'levels', dock: 'left', label: 'Levels', icon: 'view_list' }, drill);

// AN INSPECTOR

const card = summaryCard('deployed_code', 'No item selected');
const attributes = propertyGrid([], { emptyText: 'No attributes' });
const filter = iconButton('filter_alt', 'Filter', () => report('Filter'));
app.addPanel({ id: 'properties', dock: 'right', label: 'Properties', icon: 'tune' },
  card,
  section({ title: 'Attributes' }, attributes),
  section({ title: 'Properties', actions: [filter] }, propertyGrid([['IsExternal', 'true'], ['LoadBearing', 'false']], { title: 'Pset_WallCommon' })),
  section({ title: 'Quantities', collapsed: true }, propertyGrid([['Length', 4.2], ['Height', 2.7]], { title: 'Qto_WallBaseQuantities' })),
);

// A LIST, AND A PANEL THAT STARTS HIDDEN

app.addPanel({ id: 'models', dock: 'left', label: 'Models', icon: 'folder_open' },
  row(badge('2 models'), badge('1 visible')),
  list(
    listItem({ label: 'architecture.ifc', icon: 'folder_open', checked: true, onToggle: (on) => report(on ? 'Shown' : 'Hidden'), actions: [iconButton('download', 'Download')] }),
    listItem({ label: 'structure.ifc', icon: 'folder_open', checked: false, actions: [iconButton('download', 'Download')] }),
  ),
  row(field('X', numberInput(0, 0.01)), field('Y', numberInput(0, 0.01)), field('Z', numberInput(0, 0.01))),
);
app.addPanel({ id: 'log', dock: 'bottom', label: 'Log', icon: 'terminal', hidden: true }, text('Nothing happened yet.'));

status.show('Loading…');
setTimeout(() => report('Ready'), 600);
window.app = app;
