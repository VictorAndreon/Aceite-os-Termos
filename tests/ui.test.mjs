import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

let server, browser, url;
before(async () => {
  server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(readFileSync(new URL('../index.html', import.meta.url)));
  });
  await new Promise(r => server.listen(0, r));
  url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function open(viewport = { width: 1280, height: 800 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.__game);
  return { page, errors, context };
}
const S = (page, fn) => page.evaluate(fn);

test('loads without errors and clicking earns money', async () => {
  const { page, errors, context } = await open();
  for (let i = 0; i < 10; i++) await page.click('#click-btn');
  assert.equal(await S(page, () => window.__game.state.money >= 10), true);
  await page.waitForFunction(() => /\d/.test(document.querySelector('#money').textContent));
  assert.match(await page.textContent('#money'), /1\d/);
  assert.deepEqual(errors, []);
  await context.close();
});

test('rapid clicks on a buy button all count', async () => {
  const { page, context } = await open();
  await S(page, () => { window.__game.state.money = 1e6; window.__game.render(); });
  const btn = page.locator('[data-gen-id="notebook"]');
  await Promise.all([0, 1, 2, 3, 4].map(() => btn.click()));
  await page.waitForTimeout(250);
  assert.equal(await S(page, () => window.__game.state.generators.notebook), 5);
  await context.close();
});

test('progress survives a reload', async () => {
  const { page, context } = await open();
  await S(page, () => { window.__game.state.money = 100; window.__game.render(); });
  await page.click('[data-gen-id="notebook"]');
  await S(page, () => window.__game.save());
  await page.reload(); await page.waitForFunction(() => window.__game);
  assert.equal(await S(page, () => window.__game.state.generators.notebook), 1);
  await context.close();
});

test('a corrupted save starts a fresh game', async () => {
  const { page, errors, context } = await open();
  await S(page, () => localStorage.setItem('aceito-os-termos-v1', '{lixo'));
  await page.reload(); await page.waitForFunction(() => window.__game);
  assert.equal(await S(page, () => window.__game.state.money), 0);
  assert.deepEqual(errors, []);
  await context.close();
});

test('reset asks inside the page and starts over', async () => {
  const { page, context } = await open();
  await S(page, () => { window.__game.state.money = 500; });
  await page.click('#reset-btn');
  assert.equal(await page.isVisible('#reset-dialog'), true);
  await page.click('#reset-yes');
  assert.equal(await S(page, () => window.__game.state.money < 1), true);
  assert.equal(await page.isVisible('#reset-dialog'), false);
  await context.close();
});

test('buying the final upgrade shows the ending', async () => {
  const { page, context } = await open();
  await S(page, () => {
    const g = window.__game;
    Object.assign(g.state, { era: 5, money: 1e30, capacity: 1e14, axes: { control: -40, autonomy: -40 } });
    g.render();
  });
  await page.click('[data-upgrade-id="lancar_vinf"]');
  await page.waitForSelector('#ending', { state: 'visible' });
  assert.equal((await page.textContent('#ending-title')).trim(), 'Solarpunk cooperativo');
  assert.equal(await page.locator('#ending-plot polyline').count(), 1);
  const before = await S(page, () => window.__game.state.money);
  await page.locator('#click-btn').click({ force: true }).catch(() => {});
  assert.equal(await S(page, () => window.__game.state.money), before);
  await page.click('#restart-btn');
  assert.equal(await page.isVisible('#ending'), false);
  assert.equal(await S(page, () => window.__game.state.ending), null);
  await context.close();
});

test('fits a 360px phone without horizontal scroll', async () => {
  const { page, context } = await open({ width: 360, height: 740 });
  assert.ok(await S(page, () => document.documentElement.scrollWidth) <= 360);
  await context.close();
});
