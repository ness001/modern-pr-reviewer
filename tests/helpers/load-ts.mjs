import { after } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '../..');
const tempDir = mkdtempSync(join(tmpdir(), 'mpr-test-'));
const moduleCache = new Map();

after(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

export function loadTs(relPath) {
  let pending = moduleCache.get(relPath);
  if (!pending) {
    const outFile = join(tempDir, `${relPath.replace(/[/.]/g, '_')}.mjs`);
    pending = build({
      entryPoints: [resolve(root, relPath)],
      outfile: outFile,
      bundle: true,
      format: 'esm',
      platform: 'node',
    }).then(() => import(pathToFileURL(outFile).href));
    moduleCache.set(relPath, pending);
  }
  return pending;
}
