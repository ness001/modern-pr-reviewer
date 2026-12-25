import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '..');
const outDir = resolve(root, 'dist');
const isDev = process.argv.includes('--dev');

mkdirSync(outDir, { recursive: true });

// Perf regression note: shipping minified production React reduced content.js
// from 1,381.5 KB (react-dom-client.development.js) to ~302 KB (-78%, measured via esbuild).
const shared = {
  bundle: true,
  minify: !isDev,
  sourcemap: isDev,
  target: ['chrome120'],
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': JSON.stringify(isDev ? 'development' : 'production'),
    __MPR_DEV__: JSON.stringify(isDev),
  },
};

await Promise.all([
  build({
    ...shared,
    entryPoints: [resolve(root, 'src/content/index.tsx')],
    outfile: resolve(outDir, 'content.js'),
    format: 'iife',
  }),
  build({
    ...shared,
    entryPoints: [resolve(root, 'src/background/service-worker.ts')],
    outfile: resolve(outDir, 'background.js'),
    format: 'esm',
  }),
  build({
    ...shared,
    entryPoints: [resolve(root, 'src/options/index.tsx')],
    outfile: resolve(outDir, 'options.js'),
    format: 'iife',
  }),
]);

cpSync(resolve(root, 'manifest.json'), resolve(outDir, 'manifest.json'));
cpSync(resolve(root, 'public/options.html'), resolve(outDir, 'options.html'));
cpSync(resolve(root, 'public/icons'), resolve(outDir, 'icons'), { recursive: true });
if (isDev) {
  writeFileSync(resolve(outDir, 'build-id.txt'), `${Date.now()}\n`, 'utf8');
}
console.log(`Built extension (${isDev ? 'dev' : 'prod'}) into dist/`);
