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

test('voltar depois de horas mostra o relatório de ausência, com o que rendeu', async () => {
  const doisH = 2 * 3600 * 1000;
  const save = JSON.stringify({ version: 1, money: 0, totalEarned: 500, capacity: 1e6, time: 300, era: 1,
    generators: { notebook: 10, porao: 2 }, upgrades: {}, axes: { control: 0, autonomy: 0 }, feed: [], pending: [], seen: {},
    trajectory: [{ t: 0, control: 0, autonomy: 0 }], nextHeadlineAt: 400, nextIncidentAt: 360, ending: null, savedAt: Date.now() - doisH });
  const { page, errors, context } = await openWithSave(save);
  await page.waitForSelector('#volta:not([hidden])');
  const esperado = (10 * 0.3 + 2 * 2) * 0.5 * 7200;
  const st = await S(page, () => ({ money: window.__game.state.money, time: window.__game.state.time }));
  assert.ok(Math.abs(st.money - esperado) < 50, `money ${st.money}`);
  assert.ok(st.time < 302, 'o relógio da partida não anda fora');
  assert.match(await page.textContent('#volta-fora'), /^2 h/);
  assert.match(await page.textContent('#volta-infra'), /Notebook do estagiário ×10/);
  assert.match(await page.textContent('#volta-notas'), /50%/);
  assert.equal(await S(page, () => document.querySelector('main').inert), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.isHidden('#volta'), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test('uma ausência curta não mostra relatório e o jogo só alcança o relógio', async () => {
  const save = JSON.stringify({ version: 1, money: 0, totalEarned: 500, capacity: 1e6, time: 300, era: 1,
    generators: { notebook: 10 }, upgrades: {}, axes: { control: 0, autonomy: 0 }, feed: [], pending: [], seen: {},
    trajectory: [{ t: 0, control: 0, autonomy: 0 }], nextHeadlineAt: 400, nextIncidentAt: 360, ending: null, savedAt: Date.now() - 30000 });
  const { page, context } = await openWithSave(save);
  assert.equal(await page.isHidden('#volta'), true);
  assert.ok(await S(page, () => window.__game.state.time) >= 330);
  await context.close();
});

test('aba escondida não perde tempo: na volta, a ausência rende', async () => {
  const { page, context } = await open();
  await S(page, () => { window.__game.state.generators.notebook = 10; window.__game.state.totalEarned = 100; });
  // Simula a aba escondida por 10 min: o loop não roda e, na volta, o intervalo inteiro conta.
  await S(page, () => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const antes = await S(page, () => window.__game.state.money);
  await S(page, () => { const n = Date.now; Date.now = () => n() + 600000; });
  await page.waitForTimeout(300);
  assert.equal(await S(page, () => window.__game.state.money), antes, 'escondida, não rende');
  await S(page, () => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForSelector('#volta:not([hidden])');
  assert.match(await page.textContent('#volta-fora'), /^10 min/);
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
  assert.match(await page.textContent('#restart-btn'), /Publicar Termos v2/);
  assert.match(await page.textContent('#ending-ganho'), /Cláusulas, 5 delas por um final que você nunca tinha visto/);
  await page.click('#restart-btn');
  assert.equal(await page.isVisible('#ending'), false);
  assert.equal(await S(page, () => window.__game.state.ending), null);
  // Termos v2: a partida nova espera atrás da janela dos termos, onde as Cláusulas compram aditivos.
  await page.waitForSelector('#prestigio:not([hidden])');
  assert.match(await page.textContent('#pr-title'), /Termos de Uso v2/);
  assert.match(await page.textContent('#pr-galeria'), /Solarpunk cooperativo/);
  assert.match(await page.textContent('#pr-clausulas'), /horta comunitária/);
  const l = await S(page, () => window.__game.state.legado);
  assert.equal(l.versao, 2); assert.deepEqual(l.finais, { solarpunk: 1 }); assert.ok(l.clausulas >= 5);
  await page.click('[data-aditivo-id="clique"]');
  assert.equal(await S(page, () => window.__game.state.legado.aditivos.clique), 1);
  assert.equal(await S(page, () => window.__game.state.time), 0, 'o relógio espera o aceite');
  await page.click('#pr-ok');
  assert.equal(await page.isHidden('#prestigio'), true);
  await page.reload(); await page.waitForFunction(() => window.__game);
  assert.equal(await S(page, () => window.__game.state.legado.aditivos.clique), 1, 'o legado sobrevive ao reload');
  await context.close();
});

test('recomeçar no meio da partida guarda as Cláusulas e avisa', async () => {
  const { page, context } = await open();
  await S(page, () => { const s = window.__game.state; s.legado.versao = 3; s.legado.clausulas = 4; s.money = 500; });
  await page.click('#reset-btn');
  assert.match(await page.textContent('#reset-q'), /Cláusulas e os aditivos ficam/);
  await page.click('#reset-yes');
  assert.deepEqual(await S(page, () => [window.__game.state.money, window.__game.state.legado.clausulas]), [0, 4]);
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
  await page.click('#restart-btn'); await page.click('#pr-ok');
  assert.equal(await tally(9), 'Você respondeu 9 das 15 decisões. As outras 6 ficaram esperando. A SYN não esperou.');
  await page.click('#restart-btn'); await page.click('#pr-ok');
  assert.equal(await tally(14), 'Você respondeu 14 das 15 decisões. A outra ficou esperando. A SYN não esperou.');
  await page.click('#restart-btn'); await page.click('#pr-ok');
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

// ===== área de trabalho: arquivos, post-it das decisões e janelas (só no desktop) =====

const visivel = (page, sel) => page.locator(sel).first().isVisible();
const caixa = (page, sel) => page.locator(sel).boundingBox();
async function arrasta(page, sel, dx, dy) {
  const b = await caixa(page, `${sel} > .tb`);
  await page.mouse.move(b.x + 60, b.y + 12);
  await page.mouse.down();
  await page.mouse.move(b.x + 60 + dx, b.y + 12 + dy, { steps: 6 });
  await page.mouse.up();
}

test('os arquivos da área de trabalho abrem, mostram o conteúdo e devolvem o foco', async () => {
  const { page, errors, context } = await open();
  const lixeira = '.desk [data-for="1"] [data-arquivo="lixeira"]';
  assert.equal(await page.locator('.desk [data-for="1"] .di').count(), 3);
  await page.click(lixeira);
  assert.equal(await page.isVisible('#arquivo'), true);
  assert.equal(await page.textContent('#arquivo-nome'), 'Lixeira');
  assert.match(await page.textContent('#arquivo-corpo'), /A lixeira está vazia/);
  assert.equal(await S(page, () => document.activeElement.id), 'arquivo-fechar');
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#arquivo'), false);
  assert.equal(await S(page, () => document.activeElement.dataset.arquivo), 'lixeira');

  // a lixeira guarda a opção que perdeu no dilema; esvaziar não esvazia
  await S(page, () => { const g = window.__game; g.state.money = 1e9; g.state.totalEarned = 1e9; g.render(); });
  await page.click('[data-dilema-id="d_dados"]');
  await page.click('#dilema-opcoes [data-upgrade-id="raspagem"]');
  const voluntarios = await S(page, () => window.__game.CONTENT.upgrades.find(u => u.id === 'voluntarios').name);
  await page.click(lixeira);
  assert.match(await page.textContent('#arquivo-corpo'), new RegExp(voluntarios));
  assert.match(await page.textContent('#arquivo-corpo'), /Descartada em "De onde vêm os dados\?"/);
  await page.click('#esvaziar');
  assert.match(await page.textContent('#esvaziar-msg'), /treino do modelo/);
  assert.equal(await page.locator('#arquivo-corpo .lixo li').count(), 1);
  await page.click('#arquivo-fechar');

  // todo arquivo de toda era abre com conteúdo; a planilha troca {infra} pelo número
  for (let era = 1; era <= 5; era++) {
    await page.evaluate(e => { window.__game.state.era = e; window.__game.render(); }, era);
    const ids = await page.locator(`.desk [data-for="${era}"] [data-arquivo]`).evaluateAll(bs => bs.map(b => b.dataset.arquivo));
    assert.equal(ids.length, era === 1 ? 3 : 4, `era ${era}`);
    for (const id of ids) {
      await page.click(`.desk [data-for="${era}"] [data-arquivo="${id}"]`);
      const txt = await page.textContent('#arquivo-corpo');
      assert.ok(txt.length > 20, `${id}: ${txt}`);
      assert.doesNotMatch(txt, /\{infra\}|\{n\}|\{dilema\}|undefined/, id);
      await page.click('#arquivo-fechar');
    }
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test('os arquivos das eras passadas não somem: ficam no arquivo_morto', async () => {
  const { page, errors, context } = await open();
  const pasta = '.desk [data-for="1"] [data-arquivo="arquivomorto"]';
  assert.equal(await page.locator(pasta).count(), 0, 'na era 1 não tem pasta');
  await page.evaluate(() => { window.__game.state.era = 3; window.__game.render(); });
  const naMesa = '.desk [data-for="3"] [data-arquivo="arquivomorto"]';
  await page.click(naMesa);
  assert.equal(await page.textContent('#arquivo-nome'), 'arquivo_morto');
  const dentro = await page.locator('#arquivo-corpo [data-arquivo]').evaluateAll(bs => bs.map(b => b.dataset.arquivo));
  const esperado = await S(page, () => window.__game.CONTENT.arquivos.filter(a => a.eras[1] < 3 && a.tipo !== 'pasta').map(a => a.id));
  assert.deepEqual(dentro.sort(), esperado.sort());
  assert.deepEqual(await page.locator('#arquivo-corpo h3').allTextContents(), ['Era 1 · Script de garagem', await S(page, () => `Era 2 · ${window.__game.CONTENT.eras[1].name}`)]);
  assert.equal(await page.isVisible('#arquivo-voltar'), false);

  // abre um arquivo de dentro da pasta, volta para a pasta e fecha devolvendo o foco para a mesa
  await page.click('#arquivo-corpo [data-arquivo="pitch"]');
  assert.equal(await page.textContent('#arquivo-nome'), 'pitch_deck_v3.pptx');
  assert.match(await page.textContent('#arquivo-corpo'), /Grátis\. Depois, não\./);
  assert.equal(await page.textContent('#arquivo-voltar'), '← arquivo_morto');
  await page.click('#arquivo-voltar');
  assert.equal(await page.textContent('#arquivo-nome'), 'arquivo_morto');
  assert.equal(await S(page, () => document.activeElement.dataset.arquivo), 'pitch', 'o foco volta para o arquivo na pasta');
  assert.equal(await page.isVisible('#arquivo-voltar'), false);
  await page.click('#arquivo-corpo [data-arquivo="contratacoes"]');
  assert.doesNotMatch(await page.textContent('#arquivo-corpo'), /\{infra\}/);
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#arquivo'), false);
  assert.equal(await S(page, () => document.activeElement.dataset.arquivo), 'arquivomorto');
  assert.deepEqual(errors, []);
  await context.close();
});

test('o não_clique.exe conta os cliques, mesmo entre partidas', async () => {
  const { page, context } = await open();
  await S(page, () => { window.__game.state.era = 5; window.__game.render(); });
  const exe = '.desk [data-for="5"] [data-arquivo="naoclique"]';
  await page.click(exe);
  assert.match(await page.textContent('#arquivo-corpo'), /^Você clicou\./);
  await page.click('#arquivo-fechar');
  await page.click(exe);
  assert.match(await page.textContent('#arquivo-corpo'), /Você clicou 2 vezes/);
  await context.close();
});

test('o post-it da área de trabalho conta as decisões esperando e abre a primeira', async () => {
  const { page, errors, context } = await open();
  assert.equal(await page.isVisible('#desk-dil'), false, 'sem decisão liberada, sem post-it');
  await S(page, () => { const g = window.__game; g.state.money = 1e9; g.state.totalEarned = 1e9; g.render(); });
  assert.equal(await page.textContent('#desk-dil b'), '3');
  assert.equal(await page.getAttribute('#desk-dil', 'aria-label'), 'Decisões esperando: 3');
  const primeira = await S(page, () => { const g = window.__game; return g.Engine.openDilemmas(g.state, g.CONTENT)[0].title; });
  await page.click('#desk-dil');
  assert.equal(await page.textContent('#dilema-title'), primeira);
  await page.click('#dilema-opcoes [data-upgrade-id]');
  assert.equal(await page.textContent('#desk-dil b'), '2');
  assert.equal(await S(page, () => document.activeElement.id), 'desk-dil', 'o foco volta para o post-it');
  assert.deepEqual(errors, []);
  await context.close();
});

test('as janelas arrastam pela barra de título, não somem da tela e lembram onde ficaram', async () => {
  const { page, errors, context } = await open();
  const antes = await caixa(page, '[data-win="shop"]');
  assert.equal(await page.isVisible('#organizar'), false);
  await arrasta(page, '[data-win="shop"]', 200, 100);
  const depois = await caixa(page, '[data-win="shop"]');
  assert.ok(Math.abs(depois.x - antes.x - 200) <= 1 && Math.abs(depois.y - antes.y - 100) <= 1, JSON.stringify({ antes, depois }));
  assert.equal(await page.locator('[data-win="shop"]').evaluate(w => getComputedStyle(w).zIndex), '3', 'a janela arrastada vem para a frente');
  assert.equal(await page.isVisible('#organizar'), true);

  // jogada para longe, a barra de título continua alcançável
  await arrasta(page, '[data-win="paper"]', -3000, -3000);
  const tb = await caixa(page, '[data-win="paper"] > .tb');
  assert.ok(tb.y >= 0 && tb.x + tb.width >= 70, JSON.stringify(tb)); // 80 px da janela, menos a borda
  await arrasta(page, '[data-win="core"]', 3000, 3000);
  const tb2 = await caixa(page, '[data-win="core"] > .tb');
  assert.ok(tb2.x <= 1280 - 70 && tb2.y + tb2.height <= 800 - 46 + 2, JSON.stringify(tb2)); // acima da barra de tarefas

  await page.reload();
  await page.waitForFunction(() => window.__game);
  const recarregada = await caixa(page, '[data-win="shop"]');
  assert.ok(Math.abs(recarregada.x - depois.x) <= 1 && Math.abs(recarregada.y - depois.y) <= 1, 'a posição fica salva');

  await page.click('#organizar');
  const organizada = await caixa(page, '[data-win="shop"]');
  assert.ok(Math.abs(organizada.x - antes.x) <= 1 && Math.abs(organizada.y - antes.y) <= 1);
  assert.equal(await page.isVisible('#organizar'), false);
  assert.equal(await S(page, () => document.activeElement.id), 'click-btn');
  assert.deepEqual(errors, []);
  await context.close();
});

test('as janelas arrastam pelo teclado, com as setas no nome da barra de título', async () => {
  const { page, errors, context } = await open();
  const alca = '[data-win="shop"] > .tb span';
  assert.equal(await page.getAttribute(alca, 'role'), 'button');
  assert.equal(await page.getAttribute(alca, 'aria-label'), 'Mover loja.app');
  const antes = await caixa(page, '[data-win="shop"]');
  await page.focus(alca);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  const depois = await caixa(page, '[data-win="shop"]');
  assert.ok(Math.abs(depois.x - antes.x - 32) <= 1 && Math.abs(depois.y - antes.y - 80) <= 1, JSON.stringify({ antes, depois }));
  assert.equal(await page.locator('[data-win="shop"]').evaluate(w => getComputedStyle(w).zIndex), '3', 'vem para a frente');
  assert.equal(await S(page, () => document.activeElement.getAttribute('aria-label')), 'Mover loja.app', 'o foco fica na alça');
  assert.equal(await page.isVisible('#organizar'), true);

  // o teclado respeita o mesmo limite do mouse
  for (let i = 0; i < 40; i++) await page.keyboard.press('Shift+ArrowUp');
  const tb = await caixa(page, '[data-win="shop"] > .tb');
  assert.ok(tb.y >= 0, JSON.stringify(tb));

  await page.reload();
  await page.waitForFunction(() => window.__game);
  const recarregada = await caixa(page, '[data-win="shop"]');
  assert.ok(Math.abs(recarregada.x - depois.x) <= 1, 'a posição fica salva');
  assert.deepEqual(errors, []);
  await context.close();
});

test('as janelas minimizam para a barra de tarefas e voltam', async () => {
  const { page, errors, context } = await open();
  await page.click('[data-win="paper"] .tb-min');
  assert.equal(await page.isVisible('[data-win="paper"]'), false);
  const tarefa = '#tarefas [data-restaura="paper"]';
  assert.equal(await page.textContent(tarefa), 'jornal.html');
  assert.equal(await S(page, () => document.activeElement.dataset.restaura), 'paper', 'o foco vai para a barra de tarefas');

  // manchete nova com o jornal minimizado vira um contador
  await S(page, () => { const s = window.__game.state; s.feed.unshift({ t: s.time, text: 'Teste', kind: 'headline' }); window.__game.render(); });
  assert.equal(await page.textContent(tarefa), 'jornal.html (1)');

  await page.reload();
  await page.waitForFunction(() => window.__game);
  assert.equal(await page.isVisible('[data-win="paper"]'), false, 'continua minimizado depois de recarregar');
  await page.click(tarefa);
  assert.equal(await page.isVisible('[data-win="paper"]'), true);
  assert.equal(await page.locator('#tarefas button').count(), 0);
  assert.equal(await S(page, () => document.activeElement.closest('[data-win]')?.dataset.win), 'paper');
  assert.equal(await page.isVisible('#organizar'), false);

  // com a loja minimizada, decidir pelo post-it não perde o foco
  await page.click('[data-win="shop"] .tb-min');
  await S(page, () => { const g = window.__game; g.state.money = 1e9; g.state.totalEarned = 1e9; g.render(); });
  await page.click('#desk-dil');
  await page.click('#dilema-opcoes [data-upgrade-id]');
  assert.notEqual(await S(page, () => document.activeElement.tagName), 'BODY');
  assert.deepEqual(errors, []);
  await context.close();
});

test('em tela pequena não tem área de trabalho, e as janelas ficam na grade', async () => {
  const context = await browser.newContext({ viewport: { width: 800, height: 1000 }, deviceScaleFactor: 1 });
  await skipIntro(context);
  await context.addInitScript(() => localStorage.setItem('aceito-os-termos-janelas',
    JSON.stringify({ w: { shop: { x: 300, y: 200 }, paper: { min: true } }, ordem: ['shop', 'paper', 'core'] })));
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForFunction(() => window.__game);
  assert.equal(await visivel(page, '.desk'), false);
  assert.equal(await visivel(page, '.tb-min'), false);
  assert.equal(await visivel(page, '#tarefas'), false);
  assert.equal(await visivel(page, '#organizar'), false);
  assert.equal(await page.getAttribute('[data-win="shop"] > .tb span', 'tabindex'), null, 'sem alça de teclado fora do desktop');
  assert.equal(await page.isVisible('[data-win="paper"]'), true, 'minimizar no desktop não esconde no tablet');
  const shop = await caixa(page, '[data-win="shop"]'), core = await caixa(page, '[data-win="core"]');
  assert.ok(Math.abs(shop.x - core.x) <= 1, 'a loja continua alinhada na grade');
  await context.close();
});

test('a SYN diz embaixo do botão quando ignora um clique, e a fala some com o tempo', async () => {
  const { page, errors, context } = await open();
  await S(page, () => {
    const g = window.__game;
    Object.assign(g.state, { axes: { control: 0, autonomy: 90 } });
    g.state.syn.cliques = g.Engine.K.SYN_CLIQUE_A_CADA - 1;
    g.state.syn.proxCompra = g.state.syn.proxDilema = Infinity;
    g.render();
  });
  assert.equal(await page.textContent('#syn-fala'), '');
  const antes = await S(page, () => window.__game.state.money);
  await page.click('#click-btn');
  assert.equal(await S(page, () => window.__game.state.money), antes);
  assert.match(await page.textContent('#syn-fala'), /^SYN: /);
  assert.match(await page.textContent('#feed'), /A SYN agiu/);
  await S(page, () => { const g = window.__game; g.state.time += 60; g.render(); });
  assert.equal(await page.textContent('#syn-fala'), '');
  assert.deepEqual(errors, []);
  await context.close();
});
