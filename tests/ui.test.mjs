import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { serve } from '../tools/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

let server, browser, url;
before(async () => {
  ({ server, url } = await serve());
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

// Quase todos os testes pulam a abertura (os termos de uso), que só aparece no primeiro acesso.
const skipIntro = context => context.addInitScript(() => { try { localStorage.setItem('aceito-os-termos-intro', '1'); } catch {} });

async function open(viewport = { width: 1280, height: 800 }, { intro = false, path = '' } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  if (!intro) await skipIntro(context);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url + path);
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

test('infrastructure can be bought 1, 10, 100 at a time or as many as the money pays', async () => {
  const { page, errors, context } = await open();
  await S(page, () => { const g = window.__game; g.state.money = 1e5; g.state.totalEarned = 1e5; g.render(); });
  const card = '[data-gen-id="notebook"]';
  assert.equal(await page.textContent(card + ' .qty'), '');
  await page.click('[data-lote="10"]');
  assert.equal(await page.getAttribute('[data-lote="10"]', 'aria-pressed'), 'true');
  assert.equal(await page.getAttribute('[data-lote="1"]', 'aria-pressed'), 'false');
  const custo10 = await S(page, () => { const g = window.__game; return g.Engine.generatorCost(g.state, g.CONTENT.generators[0], 10); });
  assert.equal(await page.textContent(card + ' .qty'), '×10');
  assert.equal(await page.textContent(card + ' .cost'), '$ ' + await page.evaluate(c => window.__game.Engine.formatMoney(c), custo10));
  await page.click(card);
  assert.equal(await S(page, () => window.__game.state.generators.notebook), 10);
  await page.click('[data-lote="max"]');
  const max = await S(page, () => { const g = window.__game; return g.Engine.maxAffordable(g.state, g.CONTENT.generators[0]); });
  assert.ok(max > 10, `máx: ${max}`);
  assert.equal(await page.textContent(card + ' .qty'), `×${max}`);
  await page.click(card);
  assert.equal(await S(page, () => window.__game.state.generators.notebook), 10 + max);
  await page.click('[data-lote="100"]');
  assert.equal(await page.isDisabled(card), true, 'cem não cabem no bolso');
  await page.reload(); await page.waitForFunction(() => window.__game);
  assert.equal(await page.getAttribute('[data-lote="100"]', 'aria-pressed'), 'true', 'a escolha fica salva');
  assert.deepEqual(errors, []);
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

async function openWithSave(raw) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await skipIntro(context);
  await context.addInitScript(v => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('aceito-os-termos-v1', v); sessionStorage.setItem('seeded', '1'); } }, raw);
  const page = await context.newPage(); page.setDefaultTimeout(5000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(url); await page.waitForFunction(() => window.__game);
  await page.waitForTimeout(300);
  return { page, errors, context };
}

test('a corrupted save starts a fresh game', async () => {
  const { page, errors, context } = await openWithSave('{lixo');
  assert.equal(await S(page, () => window.__game.state.time < 5 && window.__game.state.generators.notebook === undefined), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test('a save with wrong nested types still plays', async () => {
  const bad = JSON.stringify({ version: 1, money: 50, capacity: 1e6, time: 10, era: 99, generators: null, upgrades: null, axes: null, feed: {}, pending: null, seen: null, ending: 'foo' });
  const { page, errors, context } = await openWithSave(bad);
  await page.click('#click-btn');
  assert.equal(await S(page, () => window.__game.state.money > 50), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test('double-clicking an upgrade buys only that upgrade', async () => {
  const { page, context } = await open();
  await S(page, () => { window.__game.state.money = 1e6; window.__game.render(); });
  await page.dblclick('[data-upgrade-id="r_ngram"]');
  await page.waitForTimeout(100);
  const owned = await S(page, () => Object.keys(window.__game.state.upgrades));
  assert.deepEqual(owned, ['r_ngram']);
  await context.close();
});

test('project cards show their mechanical effect and stale projects are tucked away', async () => {
  const { page, context } = await open();
  assert.match(await page.textContent('[data-upgrade-id="r_ngram"] .effect'), /\+30M parâmetros/);
  assert.equal(await page.locator('#upgrades [data-upgrade-id="raspagem"]').count(), 0, 'decisão não é projeto');
  assert.match(await page.textContent('#capacity'), /próxima era/);
  await S(page, () => { const g = window.__game; g.state.era = 3; g.state.capacity = 1e10; g.render(); });
  assert.equal(await page.locator('#upgrades > .list > [data-upgrade-id="r_ngram"]').count(), 0);
  assert.equal(await page.locator('#upgrades details [data-upgrade-id="r_ngram"]').count(), 1);
  const y = await S(page, () => document.querySelector('#generators').getBoundingClientRect().top);
  assert.ok(y < 1800, `generators at ${y}px`);
  await context.close();
});

test('a released decision opens a window, waits when postponed and keeps only the chosen option', async () => {
  const { page, errors, context } = await open();
  await S(page, () => { const g = window.__game; g.state.money = 400; g.state.totalEarned = 400; g.render(); });
  const card = page.locator('[data-dilema-id="d_dados"]');
  assert.equal(await card.isVisible(), true);
  assert.match(await card.textContent(), /Decisão liberada[\s\S]*De onde vêm os dados\?[\s\S]*2 opções · a partir de \$ 300/);
  await card.click();
  assert.equal(await page.isVisible('#dilema'), true);
  assert.equal(await S(page, () => document.activeElement.id), 'dilema-depois', 'o foco não cai numa opção');
  assert.equal(await S(page, () => document.querySelector('main').inert), true);
  assert.deepEqual(await page.locator('#dilema-opcoes [data-upgrade-id]').evaluateAll(bs => bs.map(b => b.dataset.upgradeId)), ['voluntarios', 'raspagem']);
  assert.match(await page.textContent('#dilema [data-upgrade-id="raspagem"] .effect'), /\+5% receita/);
  assert.equal(await page.isDisabled('#dilema [data-upgrade-id="voluntarios"]'), true, 'cara demais por enquanto');
  await page.click('#dilema-depois');
  assert.equal(await page.isVisible('#dilema'), false);
  await page.waitForTimeout(300);
  assert.equal(await card.isVisible(), true, 'sem resposta, ele espera');
  await card.click();
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#dilema'), false);
  await card.click();
  await page.click('#dilema [data-upgrade-id="raspagem"]');
  assert.equal(await page.isVisible('#dilema'), false);
  assert.deepEqual(await S(page, () => Object.keys(window.__game.state.upgrades)), ['raspagem']);
  assert.equal(await card.count(), 0);
  assert.equal(await S(page, () => document.activeElement.id), 'dilemas-h');
  await S(page, () => { const g = window.__game; g.state.money = 1e6; g.render(); });
  await page.click('[data-dilema-id="d_atendimento"]');
  await page.dblclick('#dilema [data-upgrade-id="faq_bot"]');
  await page.waitForTimeout(100);
  assert.deepEqual(await S(page, () => Object.keys(window.__game.state.upgrades)), ['raspagem', 'faq_bot'], 'duplo clique escolhe uma vez só');
  assert.match(await page.textContent('#dilemas details[data-k="done"] summary'), /Já decididas \(2\)/);
  assert.match(await page.textContent('#dilemas .decididas'), /De onde vêm os dados\?\s*Raspagem da internet inteira/);
  assert.deepEqual(errors, []);
  await context.close();
});

test('unanswered decisions from past eras keep waiting in the list', async () => {
  const { page, context } = await open();
  await S(page, () => { const g = window.__game; Object.assign(g.state, { era: 3, capacity: 1e10, totalEarned: 1e9 }); g.render(); });
  assert.match(await page.textContent('[data-dilema-id="d_agentes"] .tag'), /Decisão liberada/);
  assert.equal(await page.locator('#dilemas > .list [data-dilema-id]:visible').count(), 4, 'só as da era atual ficam abertas');
  assert.match(await page.textContent('#dilemas details[data-k="old"] summary'), /Esperando desde eras anteriores \(6\)/);
  await page.click('#dilemas details[data-k="old"] summary');
  assert.match(await page.textContent('[data-dilema-id="d_dados"] .tag'), /Esperando desde a era 1/);
  await page.click('[data-dilema-id="d_dados"]');
  assert.equal(await page.isVisible('#dilema'), true, 'e continuam respondíveis');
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

test('the terms warn about decisions and the six endings without saying which', async () => {
  const { page, context } = await open({ width: 1280, height: 800 }, { intro: true });
  const terms = await page.locator('#intro ol.terms li').allTextContents();
  assert.equal(terms.length, 5);
  assert.match(terms.join(' '), /decisões.*Não diremos quais/);
  assert.match(terms.join(' '), /seis finais/);
  await context.close();
});

test('the ending says it is one of six and how many decisions were answered', async () => {
  const { page, context } = await open();
  const tally = async n => {
    await page.evaluate(n => {
      const g = window.__game, C = g.CONTENT;
      g.state.ending = null;
      Object.assign(g.state, { era: 5, money: 1e30, capacity: 1e14, upgrades: {} });
      for (const d of C.dilemmas.slice(0, n)) g.state.upgrades[d.options[0]] = true;
      g.render(true);
    }, n === 'all' ? 99 : n);
    await page.waitForTimeout(450); // a loja ignora compras a menos de 400 ms da anterior (trava de clique duplo)
    await page.click('[data-upgrade-id="lancar_vinf"]');
    await page.waitForSelector('#ending', { state: 'visible' });
    return (await page.textContent('#ending-tally')).trim();
  };
  assert.equal(await tally('all'), 'Você respondeu todas as 15 decisões que apareceram.');
  assert.match(await page.textContent('#ending .kicker'), /um de seis/);
  await page.click('#restart-btn');
  assert.equal(await tally(9), 'Você respondeu 9 das 15 decisões. As outras 6 ficaram esperando. A SYN não esperou.');
  await page.click('#restart-btn');
  assert.equal(await tally(14), 'Você respondeu 14 das 15 decisões. A outra ficou esperando. A SYN não esperou.');
  await page.click('#restart-btn');
  assert.equal(await tally(0), 'Você deixou as 15 decisões esperando. A SYN não esperou.');
  await context.close();
});

test('fits a 360px phone without horizontal scroll', async () => {
  const { page, context } = await open({ width: 360, height: 740 });
  assert.ok(await S(page, () => document.documentElement.scrollWidth) <= 360);
  await context.close();
});

test('on a phone the ending opens at its title and explains natural drift', async () => {
  const { page, context } = await open({ width: 360, height: 740 });
  await S(page, () => {
    const g = window.__game;
    Object.assign(g.state, { era: 5, money: 1e30, capacity: 1e14, axes: { control: 20, autonomy: 60 } });
    g.render();
  });
  await page.click('[data-upgrade-id="lancar_vinf"]');
  await page.waitForSelector('#ending', { state: 'visible' });
  assert.equal(await S(page, () => document.querySelector('#ending .card').scrollTop), 0);
  assert.match(await page.textContent('#ending-influences'), /sozinha/);
  await context.close();
});

test('the ending plot draws the SaaS zone as a square', async () => {
  const { page, context } = await open();
  await S(page, () => { const g = window.__game; Object.assign(g.state, { era: 5, money: 1e30, capacity: 1e14 }); g.render(); });
  await page.click('[data-upgrade-id="lancar_vinf"]');
  await page.waitForSelector('#ending', { state: 'visible' });
  assert.equal(await page.locator('#ending-plot rect.saas').count(), 1);
  assert.equal(await page.getAttribute('#ending-plot rect.saas', 'width'), '36');
  assert.match(await page.textContent('#ending-plot'), /SaaS/);
  await context.close();
});

test('the autonomy axis reads "Obedece" at the bottom and "Age por conta própria" at the top, inside the plot', async () => {
  const { page, context } = await open();
  await S(page, () => { const g = window.__game; Object.assign(g.state, { era: 5, money: 1e30, capacity: 1e14 }); g.render(); });
  await page.click('[data-upgrade-id="lancar_vinf"]');
  await page.waitForSelector('#ending', { state: 'visible' });
  const labels = await S(page, () => [...document.querySelectorAll('#ending-plot text')].map(t => {
    const b = t.getBBox(); return { s: t.textContent, y: b.y, x0: b.x, x1: b.x + b.width };
  }));
  const top = labels.find(l => l.s === 'Age por conta própria'), bottom = labels.find(l => l.s === 'Obedece');
  assert.ok(top && bottom, JSON.stringify(labels.map(l => l.s)));
  assert.ok(top.y < bottom.y, 'Age por conta própria fica em cima');
  assert.doesNotMatch(await page.textContent('#ending-plot'), /Serve/);
  for (const l of labels) assert.ok(l.x0 >= 0 && l.x1 <= 320, `${l.s} sai do gráfico: ${l.x0}..${l.x1}`);
  await context.close();
});

test('generator cards show the multiplied rate and survive an era change', async () => {
  const { page, context } = await open();
  const r = await S(page, () => {
    const g = window.__game; const b = document.querySelector('[data-gen-id="notebook"]');
    Object.assign(g.state, { era: 3, capacity: 1e10 }); g.state.upgrades.autoaperf = true; g.render();
    return { same: b.isConnected && document.querySelector('[data-gen-id="notebook"]') === b,
      rate: document.querySelector('[data-gen-id="datacenter"] .rate').textContent };
  });
  assert.equal(r.same, true);
  assert.match(r.rate, /\+616\/s/);
  await context.close();
});

test('open modals make the page behind them inert', async () => {
  const { page, context } = await open();
  await page.click('#reset-btn');
  assert.equal(await S(page, () => document.querySelector('main').inert && document.querySelector('.top').inert), true);
  await page.click('#reset-no');
  assert.equal(await S(page, () => document.querySelector('main').inert || document.querySelector('.top').inert), false);
  await context.close();
});

test('buying an upgrade with the keyboard keeps focus in the decisions section', async () => {
  const { page, context } = await open();
  await S(page, () => { window.__game.state.money = 1e6; window.__game.render(); });
  await page.focus('[data-upgrade-id="r_ngram"]');
  await page.keyboard.press('Enter');
  assert.equal(await S(page, () => document.activeElement.id), 'upgrades-h');
  assert.deepEqual(await S(page, () => Object.keys(window.__game.state.upgrades)), ['r_ngram']);
  await context.close();
});

test('the first visit opens the terms, and accepting them starts the game', async () => {
  const { page, errors, context } = await open({ width: 1280, height: 800 }, { intro: true });
  assert.equal(await page.isVisible('#intro'), true);
  assert.equal(await S(page, () => document.activeElement.id), 'intro-ok');
  assert.equal(await S(page, () => document.querySelector('main').inert), true);
  await page.waitForTimeout(300);
  assert.equal(await S(page, () => window.__game.state.time), 0, 'o jogo fica pausado atrás dos termos');
  await page.click('#intro-ok');
  assert.equal(await page.isVisible('#intro'), false);
  assert.equal(await S(page, () => document.querySelector('main').inert), false);
  await page.click('#click-btn');
  assert.equal(await S(page, () => window.__game.state.money > 0), true);
  await page.reload(); await page.waitForFunction(() => window.__game);
  assert.equal(await page.isVisible('#intro'), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('the shop unlocks items as the company earns', async () => {
  const { page, context } = await open();
  assert.equal(await page.locator('#upgrades [data-upgrade-id]:visible').count(), 0);
  assert.equal(await page.locator('#dilemas [data-dilema-id]:visible').count(), 0);
  assert.match(await page.textContent('#up-next'), /próximo projeto… 0%/);
  assert.match(await page.textContent('#dil-next'), /próxima decisão… 0%/);
  assert.equal(await page.isVisible('[data-gen-id="notebook"]'), true);
  assert.equal(await page.isVisible('[data-gen-id="porao"]'), false);
  await S(page, () => { const g = window.__game; g.state.totalEarned = 150; g.render(); });
  assert.equal(await page.isVisible('[data-upgrade-id="r_ngram"]'), true);
  assert.equal(await page.isVisible('[data-dilema-id="d_dados"]'), false);
  assert.match(await page.textContent('#up-next'), /próximo projeto… 10%/);
  assert.match(await page.textContent('#dil-next'), /50%/);
  await S(page, () => { const g = window.__game; g.state.totalEarned = 1e6; g.render(); });
  assert.equal(await page.isVisible('#up-next'), false);
  assert.equal(await page.isVisible('#dil-next'), false);
  assert.equal(await page.isVisible('#gen-next'), false);
  assert.equal(await page.isVisible('[data-gen-id="porao"]'), true);
  await context.close();
});

test('after the first visit the game opens and saves offline', { timeout: 30000 }, async () => {
  const { page, errors, context } = await open();
  await page.evaluate(() => navigator.serviceWorker.ready);
  // A primeira visita não passa pelo service worker; recarrega para a página ficar sob controle dele.
  await page.reload(); await page.waitForFunction(() => navigator.serviceWorker.controller && window.__game);
  for (let i = 0; i < 5; i++) await page.click('#click-btn');
  await S(page, () => window.__game.save());
  const money = await S(page, () => window.__game.state.money);
  assert.ok(money > 0);

  await context.setOffline(true);
  await page.reload(); await page.waitForFunction(() => window.__game);
  const fonts = await S(page, async () => {
    for (const f of ['22px VT323', '16px Archivo', '16px Newsreader']) await document.fonts.load(f).catch(() => {});
    return [...document.fonts].filter(f => /VT323|Archivo|Newsreader/.test(f.family) && !/fallback/.test(f.family)).map(f => `${f.family}:${f.status}`);
  });
  assert.deepEqual(fonts, ['VT323:loaded', 'Archivo:loaded', 'Newsreader:loaded'], 'fontes vêm do cache');
  assert.ok(await S(page, () => window.__game.state.money) >= money, 'o save continua lá');
  await page.click('#click-btn');
  assert.ok(await S(page, () => window.__game.state.money) > money, 'dá para jogar sem rede');
  assert.deepEqual(errors, []);
  await context.close();
});

test('o modo debug (?debug) faz o clique render muito e mostra a régua dos eixos', async () => {
  const { page, errors, context } = await open(undefined, { path: '?debug' });
  await page.click('#click-btn');
  assert.ok(await S(page, () => window.__game.state.money) >= 1e6, 'um clique rende pelo menos 1 milhão');
  assert.equal(await page.isVisible('#debug'), true);
  await S(page, () => { const g = window.__game; g.state.axes.control = 40; g.state.axes.autonomy = -30; g.render(); });
  const txt = await page.textContent('#debug');
  assert.match(txt, /40/); assert.match(txt, /-30|−30/); assert.match(txt, /Tecnofeudal/);
  assert.equal(await S(page, () => localStorage.getItem('aceito-os-termos-v1')), null, 'o debug não mexe no save de verdade');
  await S(page, () => window.__game.save());
  assert.ok(await S(page, () => localStorage.getItem('aceito-os-termos-v1-debug')));
  assert.equal(await S(page, () => localStorage.getItem('aceito-os-termos-v1')), null);
  assert.deepEqual(errors, []);
  await context.close();
});

test('sem ?debug, o clique rende o normal e a régua não existe', async () => {
  const { page, context } = await open();
  await page.click('#click-btn');
  assert.ok(await S(page, () => window.__game.state.money) < 10);
  assert.equal(await page.locator('#debug').count(), 0);
  await context.close();
});

test('?debug=50 multiplica o clique por 50', async () => {
  const { page, context } = await open(undefined, { path: '?debug=50' });
  await page.click('#click-btn');
  assert.equal(await S(page, () => window.__game.state.money), 50);
  await context.close();
});
