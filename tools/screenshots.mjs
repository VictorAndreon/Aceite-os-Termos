// Gera as screenshots de referência de docs/telas/ (todas as telas e estados do jogo).
// Uso: node tools/screenshots.mjs   (precisa de Playwright com Chromium)
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = new URL('../docs/telas/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const { server, url } = await serve();
const browser = await chromium.launch();

const DESK = { width: 1280, height: 800 }, TABLET = { width: 820, height: 1180 }, PHONE = { width: 390, height: 844 };

async function page(viewport, colorScheme = 'light', { intro = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, colorScheme });
  // A abertura (termos de uso) só aparece no primeiro acesso; as outras fotos começam com ela já aceita.
  if (!intro) await ctx.addInitScript(() => { try { localStorage.setItem('aceito-os-termos-intro', '1'); } catch {} });
  const p = await ctx.newPage();
  await p.goto(url);
  await p.waitForFunction(() => window.__game);
  return p;
}

// Monta um estado típico de meio de era: pesquisa das eras anteriores comprada, alguns dilemas respondidos
// (com a primeira opção que centraliza), jornal cheio.
async function midEra(p, era, { feed = true } = {}) {
  await p.evaluate(({ era, feed }) => {
    // Recomeçar zera o estado e o render; __game.render() sozinho não reabre um final já mostrado.
    window.__game.restart();
    document.activeElement?.blur(); // restart() foca o chip; sem isso o anel de foco aparece na foto
    const g = window.__game, E = g.Engine, C = g.CONTENT, s = g.state;
    s.era = era;
    s.capacity = Math.max(C.startCapacity, C.eras[era - 1].capacityToUnlock * 2);
    C.generators.filter(x => x.era <= era).forEach((x, i, all) => { s.generators[x.id] = 6 + 4 * (all.length - i); });
    for (const u of C.upgrades) {
      const research = u.axes.control === 0 && u.axes.autonomy === 0 && !u.shutdown && !u.ending;
      if (u.era < era && research) s.upgrades[u.id] = true;
    }
    for (const d of C.dilemmas.filter(d => d.era < era)) {
      const op = E.dilemmaOptions(C, d).find(u => u.axes.control > 0);
      if (op) s.upgrades[op.id] = true;
    }
    if (feed) { const rng = E.makeRng(7); for (let i = 0; i < 400; i++) E.tick(s, C, 1, rng); }
    s.era = era;
    const costs = E.availableUpgrades(s, C).filter(u => u.era === era).map(u => u.cost).sort((a, b) => a - b);
    s.money = costs[Math.floor(costs.length / 2)] ?? 1e3;
    g.render();
  }, { era, feed });
  await p.waitForTimeout(400);
}

const ENDS = {
  solarpunk: [-55, -40], tecnofeudal: [60, -35], maquinas: [45, 80], deriva: [-70, 60], saas: [8, -6], desligamento: [20, 55],
};
async function ending(p, id) {
  await midEra(p, id === 'desligamento' ? 4 : 5, { feed: false });
  await p.evaluate(({ id, end }) => {
    const g = window.__game, C = g.CONTENT, s = g.state;
    s.trajectory = Array.from({ length: 41 }, (_, i) => {
      const k = i / 40, wob = Math.sin(i / 3) * 6 * (1 - k);
      return { t: i * 90, control: end[0] * k + wob, autonomy: end[1] * k * k + 30 * k * (1 - k) };
    });
    s.axes = { control: end[0], autonomy: end[1] };
    s.upgrades = {};
    const same = u => Math.sign(u.axes.control) === Math.sign(end[0]) || Math.sign(u.axes.autonomy) === Math.sign(end[1]);
    C.dilemmas.map(d => g.Engine.dilemmaOptions(C, d).find(same)).filter(Boolean).slice(0, 6)
      .forEach(u => { s.upgrades[u.id] = true; });
    s.ending = id;
    g.render();
  }, { id, end: ENDS[id] });
  await p.waitForSelector('#ending', { state: 'visible' });
  await p.waitForTimeout(300);
}

const shots = [];
async function shot(p, name, opts = {}) {
  await p.screenshot({ path: new URL(`${name}.jpg`, OUT).pathname, type: 'jpeg', quality: 82, ...opts });
  shots.push(name);
}

let p = await page(DESK, 'light', { intro: true });
await p.waitForTimeout(400);
await p.evaluate(() => document.activeElement?.blur());
await shot(p, 'abertura');
await p.click('#intro-ok');
await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(200);
await shot(p, 'principal-inicio');
for (const era of [1, 2, 3, 4, 5]) { await midEra(p, era); await shot(p, `principal-era${era}`); }
await midEra(p, 2);
await p.click('[data-dilema-id="d_produto"]');
await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(200);
await shot(p, 'dilema');
await p.click('#dilema-depois');
await midEra(p, 4);
await p.evaluate(() => { document.querySelectorAll('#upgrades details, #dilemas details').forEach(d => { d.open = true; }); });
// No desktop a loja rola por dentro da janela e a barra de tarefas é fixa: solta a altura e esconde a barra só para esta foto.
const unlock = await p.addStyleTag({ content: '.game{height:auto!important}.shop .win-body{overflow:visible!important}.top{visibility:hidden}' });
await (await p.$('.shop')).screenshot({ path: new URL('decisoes-anteriores-abertas.jpg', OUT).pathname, type: 'jpeg', quality: 82 });
await unlock.evaluate(el => el.remove());
shots.push('decisoes-anteriores-abertas');
// Relatório de ausência: uma noite fora (passa do teto de 8 h) na era 3, com decisões esperando.
await midEra(p, 3);
await p.evaluate(() => { window.__game.ausencia(11 * 3600); document.activeElement?.blur(); }); await p.waitForTimeout(200);
await shot(p, 'volta');
await p.click('#volta-ok');
// A SYN agindo sozinha: autonomia alta na era 4, um dilema esquecido respondido por ela e um clique ignorado.
await midEra(p, 4);
await p.evaluate(() => {
  const g = window.__game, E = g.Engine, C = g.CONTENT, s = g.state;
  s.axes = { control: 30, autonomy: 90 }; s.money *= 50;
  for (const d of E.openDilemmas(s, C)) s.syn.desde[d.id] = s.time - 600;
  s.syn.proxCompra = s.syn.proxDilema = 0; s.syn.cliques = E.K.SYN_CLIQUE_A_CADA - 1;
  const rng = E.makeRng(3); E.tick(s, C, 1, rng); E.click(s, C);
  g.render(); document.activeElement?.blur();
});
await p.waitForTimeout(200);
await shot(p, 'syn-age');
await p.click('#reset-btn'); await p.waitForTimeout(200); await shot(p, 'modal-recomecar');
await p.click('#reset-no');
// Área de trabalho: janelas fora da grade (loja arrastada, jornal minimizado) e três arquivos abertos.
await midEra(p, 3);
const tb = await (await p.$('[data-win="shop"] > .tb')).boundingBox();
await p.mouse.move(tb.x + 60, tb.y + 12); await p.mouse.down();
await p.mouse.move(tb.x + 400, tb.y + 150, { steps: 8 }); await p.mouse.up();
await p.click('[data-win="paper"] .tb-min');
await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(200);
await shot(p, 'janelas');
for (const [id, nome] of [['lixeira', 'arquivo-lixeira'], ['termos', 'arquivo-termos'], ['arquivomorto', 'arquivo-morto']]) {
  await p.click(`.desk [data-for="3"] [data-arquivo="${id}"]`);
  await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(200);
  await shot(p, nome);
  await p.click('#arquivo-fechar');
}
await p.click('#organizar');
for (const id of Object.keys(ENDS)) { await ending(p, id); await shot(p, `final-${id}`); }
// Termos v2: depois do Desligamento, numa partida que já viu Máquinas e Deriva, com um aditivo assinado.
await p.evaluate(() => {
  const s = window.__game.state;
  s.legado = { versao: 1, clausulas: 3, aditivos: {}, finais: { maquinas: 2, deriva: 1 } };
  s.totalEarned = 2.9e8; window.__game.render(true);
});
await p.click('#restart-btn'); await p.click('[data-aditivo-id="clique"]');
await p.evaluate(() => { document.activeElement?.blur(); document.querySelector('#prestigio .win-body').scrollTop = 0; }); await p.waitForTimeout(200);
await shot(p, 'termos-v2');
await p.click('#pr-ok');
await p.context().close();

p = await page(DESK, 'dark'); await midEra(p, 3); await shot(p, 'principal-era3-escuro');
await ending(p, 'maquinas'); await shot(p, 'final-maquinas-escuro'); await p.context().close();
p = await page(TABLET); await midEra(p, 3); await shot(p, 'principal-tablet'); await p.context().close();
p = await page(PHONE, 'light', { intro: true }); await p.waitForTimeout(400);
await p.evaluate(() => document.activeElement?.blur()); await shot(p, 'abertura-celular');
await p.click('#intro-ok'); await midEra(p, 3); await shot(p, 'principal-celular'); await shot(p, 'principal-celular-pagina-inteira', { fullPage: true });
await p.click('[data-dilema-id="d_imagem"]');
await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(200);
await shot(p, 'dilema-celular');
await p.click('#dilema-depois');
await p.evaluate(() => { window.__game.ausencia(3 * 3600 + 25 * 60); document.activeElement?.blur(); }); await p.waitForTimeout(200);
await shot(p, 'volta-celular');
await p.click('#volta-ok');
await ending(p, 'solarpunk'); await shot(p, 'final-celular');
await p.click('#restart-btn'); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(200);
await shot(p, 'termos-v2-celular'); await p.context().close();

await browser.close(); server.close();
console.log(`${shots.length} screenshots em docs/telas/:\n` + shots.join('\n'));
