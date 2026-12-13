// Gera os ícones do app (PWA) a partir do chip SYN do index.html.
// Uso: node tools/icons.mjs  (precisa do Playwright com Chromium)
import { readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
let svg = html.match(/<button id="click-btn"[\s\S]*?(<svg[\s\S]*?<\/svg>)/)[1];

// Olho meio aberto (era 3) e as cores fixas do tema claro.
const k = 24, eye = `M38 100 Q100 ${100 - k * 2} 162 100 Q100 ${100 + k * 2} 38 100Z`;
svg = svg.replace(/d="M38 100 Q100 94 162 100 Q100 106 38 100Z"/g, `d="${eye}"`)
  .replaceAll('var(--chip-edge)', 'transparent').replaceAll('var(--chip)', '#1E1A2E')
  .replaceAll('var(--accent)', '#e8590c').replaceAll('var(--muted)', '#5E5870');

const vt323 = readFileSync(new URL('fonts/vt323-latin.woff2', root)).toString('base64');
const page = (size, scale) => `<!DOCTYPE html><style>
@font-face{font-family:VT323;src:url(data:font/woff2;base64,${vt323})}
html,body{margin:0;width:${size}px;height:${size}px;background:#FFF8EC;display:grid;place-items:center;overflow:hidden}
svg{width:${Math.round(size * scale)}px;height:auto}</style>${svg}`;

// scale = fração da largura ocupada pelo chip; os maskable precisam caber no círculo seguro (80%).
const out = [
  ['icon-192.png', 192, 0.9], ['icon-512.png', 512, 0.9],
  ['maskable-512.png', 512, 0.62], ['apple-touch-icon.png', 180, 0.8], ['favicon-32.png', 32, 1],
];
mkdirSync(new URL('icons/', root), { recursive: true });
const browser = await chromium.launch();
for (const [name, size, scale] of out) {
  const p = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await p.setContent(page(size, scale));
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: new URL(`icons/${name}`, root).pathname });
  await p.close();
}
await browser.close();
console.log('ícones gerados em icons/');
