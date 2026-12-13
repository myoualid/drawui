---
name: aeco-dev-gui
description: Use when building a page or a Bonsai Web panel with @aeco-dev/gui. The widgets are functions that return DOM elements.
---

# aeco-dev GUI

`@aeco-dev/gui` has the widgets for the pages of a Bonsai Web application. This guide is for coding agents that write code with the package, or that change the package.

## Rules

- Import the functions that you use: `import { button, column, text } from '@aeco-dev/gui'`. The package has one entry and no class.
- A widget is its DOM element. Do not look for `.dom`, `setValue` or `add`: use `textContent`, `value`, `checked`, `hidden`, `append`, `classList` and `style`.
- Read `dist/types/index.d.ts` before you guess a name. It lists each function with its description.
- Put children in the call: `column( a, b )`, `section( { title: 'Attributes' }, grid )`. A child that is `null`, `undefined` or `false` is not added.
- Use `el( tag, props, ...children )` for an element that has no factory. Do not write `document.createElement` chains.
- Do not read a widget back from the page with `querySelector` or `getElementById`. Keep the element that the factory returned.
- A widget with state has a small number of methods on its element: `section.toggle()`, `tabs.select( id )`, `dialog.toggle()`, `tree.setData( roots )`, `propertyGrid.setRows( rows )`, `statusBar.show( message, ratio )`.
- Styles come from `gui.css`, and the fonts from `fonts.css`. Use the `--dui-` variables for colours and sizes in your own styles.

## Choose a widget

- Text: `text`, `caption` (small), `badge` (framed value), `kbd` (key cap), `icon`.
- Arrangement: `row`, `column`. For a label above a control use `field`; for a checkbox with its label use `labeled`.
- Input: `button`, `iconButton`, `checkbox`, `switchInput`, `textInput`, `searchInput`, `numberInput` (read `valueAsNumber`), `colorInput`, `dropdown`.
- Groups: `section` closes and opens, `tabs` shows one content at a time, `dialog` floats over the page.
- Data: `spreadsheet` for rows in columns (sort, edit, keys), `list` with `listItem`, `propertyGrid` for names and values, `summaryCard`, `tree` or `drillList` for a hierarchy.
- Planning and cost: `schedule` (Gantt chart), `costs` (cost plan), `loads` (resource loads), `cashFlowChart`. Each one takes plain rows and `selected`, `linked` and `onSelect`, so that a selection in one lights up the others.
- Toolbars: `toolbar( { vertical } )` for icon buttons over a viewport or at the side of a page. For the menu of a button, add `menu()` after the button and join the two with `popover`. Use `tile` for a choice with a picture.
- Application frame: `workspace()`, then `ribbon.addTab`, `ribbon.addGroup` and `addPanel`.
- Small screens: a page with its own layout uses `watchCompact( root )` and styles `.is-compact`, and `sheetBar()` to open one panel at a time. Do not write a media query of your own for a phone.
- Behaviour: `shortcuts`, `fileDrop`, `popover`, `isTyping`.

## Example: a Bonsai Web panel

```ts
import { button, column, text } from '@aeco-dev/gui';
import { definePanel, selectAll } from '@aeco-dev/bonsaiweb';

export default definePanel( {
	id: 'counts',
	spec: { position: 'right', label: 'Counts', icon: 'tag' },
	mount( { watch, run } ) {

		const count = text( '0 selected' );
		watch( ( context ) => context.selection.length, ( n ) => void ( count.textContent = `${ n } selected` ), { immediate: true } );
		return { root: column( count, button( 'Clear', () => void run( selectAll, false ) ) ) };

	},
} );
```

## Change the package

- The sources are in `src/`, one file for each family of widgets. Add a widget as a function that returns an element, and export it from `src/index.ts`.
- Name each CSS class in the sources as it is in the styles. `npm test` fails when the styles name a class that the sources do not make.
- Run `npm test` and `npm run typecheck`, and look at `examples/index.html`.
