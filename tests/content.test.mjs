import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { isResearch, isMoral } from './sim.mjs';
const { CONTENT: C } = load();
const isAudit = u => isMoral(u) && u.axes.autonomy < 0 && (u.effects.driftMult ?? 1) < 1 && (u.effects.prodMult ?? 1) < 1;
export const inEra = (x, e) => { const [lo, hi] = x.eras ?? [1, 5]; return e >= lo && e <= hi; };
const BRANDS = /\b(OpenAI|Google|Meta|Microsoft|Amazon|Apple|Nvidia|NVIDIA|Anthropic|Claude|ChatGPT|Gemini|Tesla|xAI|Grok|Musk|Zuckerberg|Altman|Bezos|Facebook|Instagram|TikTok|Twitter)\b/;
const MORALISM = /do bem|do mal|her[óo]i|vil[ãa]o/i;
const textosDosArquivos = () => (C.arquivos ?? []).flatMap(a => [
  a.nome, ...(a.linhas ?? []).flat(), ...(a.slides ?? []).flat(), a.texto, ...Object.values(a.textos ?? {}),
]).filter(Boolean);
const allText = () => [
  ...C.eras.flatMap(e => [e.name, e.tagline]),
  ...C.generators.flatMap(g => [g.name, g.desc]),
  ...C.upgrades.flatMap(u => [u.name, u.desc]),
  ...C.dilemmas.flatMap(d => [d.title, d.desc]),
  ...C.headlines.map(h => h.text), ...C.incidents.map(i => i.text),
  ...Object.values(C.endings).flatMap(e => [e.title, e.text]),
  ...textosDosArquivos(),
  ...Object.values(C.ausencia).flat(),
  ...Object.values(C.syn).flat(),
  ...C.aditivos.flatMap(a => [a.nome, a.desc]),
  ...Object.values(C.prestigio).flatMap(v => (typeof v === 'string' ? [v] : Object.values(v))),
];

test('ids are unique and references resolve', () => {
  const ids = [...C.generators, ...C.upgrades, ...C.headlines, ...C.incidents].map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const u of C.upgrades) for (const r of u.requires ?? []) assert.ok(C.upgrades.some(x => x.id === r), r);
  for (const id of ['notebook', 'porao']) assert.ok(C.generators.some(g => g.id === id), id);
});

test('eras and endings are pinned', () => {
  assert.deepEqual(C.eras.map(e => [e.id, e.name, e.capacityToUnlock]), [
    [1, 'Script de garagem', 0], [2, 'Startup de IA', 1e8], [3, 'Big Tech', 1e10],
    [4, 'Infraestrutura planetária', 1e12], [5, 'Desfecho', 1e14]]);
  assert.equal(C.startCapacity, 1e6);
  assert.deepEqual(Object.fromEntries(Object.entries(C.endings).map(([k, v]) => [k, v.title])), {
    solarpunk: 'Solarpunk cooperativo', tecnofeudal: 'Tecnofeudalismo', maquinas: 'Era das Máquinas',
    deriva: 'Deriva', saas: 'Só mais um SaaS', desligamento: 'Desligamento' });
  for (const e of Object.values(C.endings)) assert.ok(e.text.split('\n\n').length >= 2);
});

test('progression never requires a moral choice', () => {
  for (let e = 1; e <= 4; e++) {
    const cap = C.startCapacity + C.upgrades.filter(u => isResearch(u) && u.era <= e)
      .reduce((s, u) => s + (u.effects.capacity ?? 0), 0);
    assert.ok(cap >= C.eras[e].capacityToUnlock, `era ${e}`);
  }
});

test('upgrade mix per era', () => {
  const sign = u => (u.axes.control < 0 ? '-' : '+') + (u.axes.autonomy < 0 ? '-' : '+');
  for (let e = 1; e <= 4; e++) {
    const ups = C.upgrades.filter(u => u.era === e);
    assert.ok(ups.filter(isResearch).length >= 2, `research era ${e}`);
    const morals = ups.filter(isMoral);
    assert.ok(morals.length >= 4, `morals era ${e}`);
    assert.ok(new Set(morals.map(sign)).size >= 3, `quadrants era ${e}`);
    if (e >= 2) assert.ok(morals.some(isAudit), `audit era ${e}`);
  }
  assert.ok(C.upgrades.filter(u => u.era === 5 && isMoral(u)).length >= 2);
  const fin = C.upgrades.find(u => u.id === 'lancar_vinf');
  assert.equal(fin.ending, 'auto'); assert.equal(fin.era, 5); assert.equal(fin.requires, undefined);
  const chain = ['sd_plano', 'sd_desativa', 'sd_botao'].map(id => C.upgrades.find(u => u.id === id));
  assert.ok(chain.every(u => u && u.shutdown && u.era === 4));
  assert.deepEqual(chain[1].requires, ['sd_plano']); assert.deepEqual(chain[2].requires, ['sd_desativa']);
  assert.equal(chain[2].ending, 'desligamento');
  assert.equal(C.upgrades.filter(isMoral).every(u => u.axes.control || u.axes.autonomy), true);
});

test('every decision belongs to exactly one dilemma of its own era, with at least two options', () => {
  const seen = new Map();
  for (const d of C.dilemmas) {
    assert.ok(d.options.length >= 2, `${d.id}: ${d.options.length} opções`);
    assert.ok(d.title && d.desc && d.desc.length <= 140, d.id);
    assert.doesNotMatch(d.desc, MORALISM, d.id);
    for (const id of d.options) {
      const u = C.upgrades.find(x => x.id === id);
      assert.ok(u && isMoral(u), `${d.id}: ${id} não é decisão`);
      assert.equal(u.era, d.era, `${d.id}: ${id} é da era ${u.era}`);
      assert.ok(!seen.has(id), `${id} está em ${seen.get(id)} e em ${d.id}`);
      seen.set(id, d.id);
    }
  }
  for (const u of C.upgrades.filter(isMoral)) assert.ok(seen.has(u.id), `${u.id} sem dilema`);
  assert.equal(new Set(C.dilemmas.map(d => d.id)).size, C.dilemmas.length);
  for (let e = 1; e <= 5; e++) assert.ok(C.dilemmas.some(d => d.era === e), `era ${e} sem dilema`);
});

// Um dilema em que todas as opções empurram para o mesmo lado não é escolha.
test('every dilemma has options that pull to different sides', () => {
  for (const d of C.dilemmas) {
    const ups = d.options.map(id => C.upgrades.find(u => u.id === id));
    const lados = eixo => new Set(ups.map(u => Math.sign(u.axes[eixo])));
    assert.ok(lados('control').size > 1 || lados('autonomy').size > 1, d.id);
  }
});

test('no free lunch in the good corner', () => {
  for (const u of C.upgrades.filter(isMoral))
    if (u.axes.control <= 0 && u.axes.autonomy <= 0)
      assert.ok((u.effects.prodMult ?? 1) <= 1 && (u.effects.clickMult ?? 1) <= 1, u.id);
});

test('copy rules: length, no real brands, no moralizing', () => {
  for (const u of C.upgrades) {
    assert.ok(u.desc.length <= 140, `${u.id}: ${u.desc.length}`);
    assert.doesNotMatch(u.desc, MORALISM, u.id);
  }
  for (const t of allText()) assert.doesNotMatch(t, BRANDS, t);
});

test('headline pool keeps the feed alive and covers every quadrant', () => {
  const pool = C.headlines.filter(h => !h.trigger);
  assert.ok(C.headlines.length >= 80, `headlines: ${C.headlines.length}`);
  for (let e = 1; e <= 5; e++)
    assert.ok(pool.filter(h => inEra(h, e) && (h.quadrant ?? 'any') === 'any').length >= 8, `era ${e}`);
  for (const q of ['solarpunk', 'tecnofeudal', 'maquinas', 'deriva', 'saas'])
    assert.ok(pool.filter(h => h.quadrant === q).length >= 4, q);
  for (const h of C.headlines) assert.ok(h.text.length <= 140, `${h.id}: ${h.text.length}`);
});

test('each quadrant has its own headlines in eras 3, 4 and 5 (the paper works as a compass)', () => {
  const pool = C.headlines.filter(h => !h.trigger);
  for (const q of ['solarpunk', 'tecnofeudal', 'maquinas', 'deriva', 'saas'])
    for (const e of [3, 4, 5])
      assert.ok(pool.filter(h => h.quadrant === q && h.eras?.[0] === e && h.eras?.[1] === e).length >= 2, `${q} era ${e}`);
});

test('every moral upgrade triggers 1-3 delayed headlines', () => {
  for (const u of C.upgrades.filter(isMoral)) {
    assert.ok((u.headlines ?? []).length >= 1 && u.headlines.length <= 3, u.id);
    for (const id of u.headlines) assert.equal(C.headlines.find(h => h.id === id)?.trigger, true, id);
  }
  const used = new Set(C.upgrades.flatMap(u => u.headlines ?? []));
  for (const h of C.headlines.filter(h => h.trigger)) assert.ok(used.has(h.id), `orphan trigger ${h.id}`);
});

// O jornal não é só manchete de duas frases: tem classificado, carta de leitor e errata, e os de quadrante
// também servem de bússola.
test('o jornal varia o formato: classificados, cartas e erratas', () => {
  const pool = C.headlines.filter(h => !h.trigger && !h.errataDe);
  const de = f => C.headlines.filter(h => h.formato === f);
  assert.ok(de('classificado').length >= 15 && de('carta').length >= 15, 'classificados e cartas');
  assert.ok(pool.filter(h => h.formato).length >= 0.25 * pool.length, 'pelo menos 1/4 do sorteio fora do formato manchete');
  for (const q of ['solarpunk', 'tecnofeudal', 'maquinas', 'deriva', 'saas'])
    for (const f of ['classificado', 'carta']) assert.ok(de(f).some(h => h.quadrant === q), `${f} de ${q}`);
  assert.ok(de('errata').length >= 10, 'erratas');
  for (const e of de('errata')) {
    const m = C.headlines.find(h => h.id === e.errataDe);
    assert.ok(m && m.errata === e.id && !m.trigger && !m.formato, `${e.id} corrige uma manchete do sorteio`);
  }
  for (const q of ['solarpunk', 'tecnofeudal', 'maquinas', 'deriva', 'saas'])
    assert.ok(de('errata').some(e => C.headlines.find(h => h.id === e.errataDe).quadrant === q), `errata de ${q}`);
});

test('incidents exist in every era with bounded effects', () => {
  assert.ok(C.incidents.length >= 10);
  for (let e = 1; e <= 5; e++) assert.ok(C.incidents.some(i => inEra(i, e)), `era ${e}`);
  for (const i of C.incidents) {
    const m = i.effect.moneyPct ?? 0; assert.ok(m <= 0 && m >= -0.3, i.id);
    for (const v of Object.values(i.effect.axes ?? {})) assert.ok(Math.abs(v) <= 10, i.id);
    assert.ok(i.text.length <= 140, i.id);
  }
});

test('good-corner capacity upgrades cost about as much as the research they replace', () => {
  for (const u of C.upgrades.filter(u => isMoral(u) && u.effects.capacity && u.axes.control <= 0 && u.axes.autonomy <= 0)) {
    const research = C.upgrades.filter(r => isResearch(r) && r.era === u.era);
    const priciest = Math.max(...research.map(r => r.cost));
    assert.ok(u.cost >= 0.8 * priciest, `${u.id}: ${u.cost} < 0.8 × ${priciest}`);
  }
});

test('the long final eras have extra headlines', () => {
  const pool = C.headlines.filter(h => !h.trigger && (h.quadrant ?? 'any') === 'any');
  for (const e of [4, 5]) assert.ok(pool.filter(h => inEra(h, e)).length >= 14, `era ${e}`);
});

const RIVALS = /\b(ClosedAI|Macrohard|Goggle|Envidia|Misanthropic|Metaverso & Cia\.|Amazonas Prime|Maçã Inc\.|Xis\.AI|DeepBarato|Minuano)/;
test('parody rivals show up in every era without naming real people', () => {
  const pool = C.headlines.filter(h => !h.trigger && RIVALS.test(h.text));
  assert.ok(pool.length >= 15, `rival headlines: ${pool.length}`);
  for (let e = 1; e <= 5; e++)
    assert.ok(pool.filter(h => inEra(h, e) && (h.quadrant ?? 'any') === 'any').length >= 2, `era ${e}`);
  for (const q of ['solarpunk', 'tecnofeudal', 'maquinas', 'deriva', 'saas'])
    assert.ok(pool.some(h => h.quadrant === q), q);
});

test('a área de trabalho tem a lixeira e mais dois arquivos em cada era, e a pasta guarda as eras passadas', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ids = C.arquivos.map(a => a.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
  for (let e = 1; e <= 5; e++) {
    const da = C.arquivos.filter(a => inEra(a, e) && a.tipo !== 'pasta');
    assert.equal(da.length, 3, `era ${e}`);
    assert.equal(C.arquivos.filter(a => inEra(a, e) && a.tipo === 'pasta').length, e === 1 ? 0 : 1, `era ${e}: pasta`);
    assert.ok(da.some(a => a.tipo === 'lixeira'), `era ${e} sem lixeira`);
  }
  for (const a of C.arquivos) {
    assert.ok(['texto', 'slides', 'planilha', 'hex', 'lixeira', 'naoclique', 'pasta'].includes(a.tipo), a.id);
    assert.ok(html.includes(`--ic-${a.icone}:url(`), `${a.id}: ícone ${a.icone} não existe`);
  }
  for (const t of textosDosArquivos()) {
    assert.ok(t.length <= 140, t);
    assert.doesNotMatch(t, MORALISM, t);
  }
});

test('o relatório de ausência tem uma linha por era', () => {
  assert.equal(C.ausencia.porEra.length, C.eras.length);
  for (const t of C.ausencia.porEra) assert.ok(t.length <= 140, t);
});

test('o prestígio tem dica e cláusula para cada final', () => {
  for (const id of Object.keys(C.endings)) {
    assert.ok(C.prestigio.dicas[id], `dica de ${id}`);
    assert.ok(C.prestigio.clausulas[id], `cláusula de ${id}`);
  }
});
