// Builds dist/: gui.js (one ES module), gui.css, fonts.css and the type
// declarations.

import { execFileSync } from 'node:child_process';
import { cp, rm } from 'node:fs/promises';
import * as esbuild from 'esbuild';

const common = { bundle: true, minify: true, sourcemap: true, logLevel: 'info' };

await rm('dist', { recursive: true, force: true });
await esbuild.build({ ...common, entryPoints: ['src/index.ts'], outfile: 'dist/gui.js', format: 'esm', target: 'es2022' });
await esbuild.build({ ...common, entryPoints: ['styles/gui.css'], outfile: 'dist/gui.css' });
await cp('styles/fonts.css', 'dist/fonts.css');
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc'], { stdio: 'inherit' });
