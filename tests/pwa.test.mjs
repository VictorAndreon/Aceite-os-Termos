import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const exists = p => existsSync(new URL(p, root));

// cache.addAll falha inteiro se um arquivo der 404: o jogo deixaria de funcionar offline.
test('every file the service worker precaches exists', () => {
  const list = read('sw.js').match(/const ASSETS = \[([\s\S]*?)\];/)[1];
  const assets = [...list.matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(assets.includes('./'), 'precaches the page');
  for (const a of assets.filter(a => a !== './')) assert.ok(exists(a), `${a} exists`);
});

test('the deploy can stamp the service worker version', () => {
  assert.match(read('sw.js'), /^const VERSION = 'dev';$/m);
  assert.match(read('.github/workflows/pages.yml'), /const VERSION = 'dev';/);
});

test('the manifest is valid and its icons exist', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  for (const key of ['name', 'short_name', 'start_url', 'display', 'icons']) assert.ok(m[key], key);
  assert.ok(m.icons.some(i => i.sizes === '192x192'), '192px icon');
  assert.ok(m.icons.some(i => i.sizes === '512x512' && i.purpose === 'any'), '512px icon');
  assert.ok(m.icons.some(i => i.purpose === 'maskable'), 'maskable icon');
  for (const i of m.icons) assert.ok(exists(i.src), `${i.src} exists`);
});

test('the page loads nothing from other sites and its local files exist', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /(href|src)="https?:/, 'no external stylesheets, scripts or images');
  assert.doesNotMatch(html, /url\(https?:/, 'no external fonts');
  const refs = [...html.matchAll(/(?:href|src)="((?:fonts|icons)\/[^"]+|manifest\.webmanifest)"|url\(((?:fonts|icons)\/[^)]+)\)/g)].map(m => m[1] ?? m[2]);
  assert.ok(refs.length >= 5, 'references manifest, icons and fonts');
  for (const r of refs) assert.ok(exists(r), `${r} exists`);
});
