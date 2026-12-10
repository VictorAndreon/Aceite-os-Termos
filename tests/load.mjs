import { readFileSync } from 'node:fs';
import vm from 'node:vm';
export function load() {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['content', 'engine']) {
    const m = html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`));
    if (!m) throw new Error(`script #${id} not found`);
    vm.runInThisContext(m[1], { filename: `index.html#${id}` });
  }
  return { CONTENT: globalThis.CONTENT, Engine: globalThis.Engine };
}
