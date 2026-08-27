import { build, context } from 'esbuild';
import { mkdirSync } from 'node:fs';

const watch = process.argv.includes('--watch');

mkdirSync('extension/dist', { recursive: true });

/** @type {import('esbuild').BuildOptions} */
const shared = {
  bundle: true,
  format: 'iife',
  target: ['chrome110'],
  logLevel: 'info',
  sourcemap: watch ? 'inline' : false,
  minify: !watch,
};

const bundles = [
  { entryPoints: ['src/content/index.js'], outfile: 'extension/dist/content.js' },
  { entryPoints: ['src/background/index.js'], outfile: 'extension/dist/background.js' },
  { entryPoints: ['src/popup/index.js'], outfile: 'extension/dist/popup.js' },
];

if (watch) {
  for (const b of bundles) {
    const ctx = await context({ ...shared, ...b });
    await ctx.watch();
  }
  console.log('kolveen: watching…');
} else {
  await Promise.all(bundles.map((b) => build({ ...shared, ...b })));
  console.log('kolveen: build complete');
}
