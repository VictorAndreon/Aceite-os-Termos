import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { FIX } from './fixture.mjs';
const { Engine } = load();

test('newState starts empty at era 1', () => {
  const s = Engine.newState(FIX);
  assert.equal(s.money, 0); assert.equal(s.capacity, 1e6); assert.equal(s.era, 1);
  assert.deepEqual(s.axes, { control: 0, autonomy: 0 });
  assert.deepEqual(s.trajectory, [{ t: 0, control: 0, autonomy: 0 }]);
  assert.equal(s.nextHeadlineAt, 8); assert.equal(s.nextIncidentAt, 60); assert.equal(s.ending, null);
});

test('formatMoney uses pt-BR short scale', () => {
  assert.equal(Engine.formatMoney(999), '999');
  assert.equal(Engine.formatMoney(12430), '12,4 mil');
  assert.equal(Engine.formatMoney(3.5e6), '3,5 mi');
  assert.equal(Engine.formatMoney(2e9), '2 bi');
  assert.equal(Engine.formatMoney(1e18), '1 qui');
  assert.doesNotMatch(Engine.formatMoney(1e30), /NaN|Infinity/);
  assert.equal(Engine.formatMoney(NaN), '0');
  assert.equal(Engine.formatMoney(-5), '0');
});

test('formatParams uses K/M/B/T/Q', () => {
  assert.equal(Engine.formatParams(1.25e8), '125M');
  assert.equal(Engine.formatParams(7e9), '7B');
  assert.equal(Engine.formatParams(1.2e12), '1,2T');
  assert.equal(Engine.formatParams(1e15), '1Q');
});

test('generator cost, production and click value', () => {
  const s = Engine.newState(FIX);
  s.generators.g1 = 2; assert.equal(Engine.generatorCost(s, FIX.generators[0]), 14);
  s.generators.g1 = 3; assert.equal(Engine.productionPerSecond(s, FIX), 3);
  assert.equal(Engine.clickValue(s, FIX), 1.15);
  s.upgrades.m1 = true; assert.equal(Engine.productionPerSecond(s, FIX), 6);
});

test('click adds click value to money and totalEarned', () => {
  const t = Engine.newState(FIX);
  assert.equal(Engine.click(t, FIX), 1); assert.equal(t.money, 1); assert.equal(t.totalEarned, 1);
});

test('buyGenerator checks money and era', () => {
  const b = Engine.newState(FIX);
  assert.equal(Engine.buyGenerator(b, FIX, 'g1'), false); assert.equal(b.money, 0);
  b.money = 100; assert.equal(Engine.buyGenerator(b, FIX, 'g1'), true);
  assert.equal(b.money, 90); assert.equal(b.generators.g1, 1);
  assert.equal(Engine.buyGenerator(b, FIX, 'g2'), false);
  assert.deepEqual(Engine.visibleGenerators(b, FIX).map(g => g.id), ['g1']);
});

test('serialize/deserialize roundtrip and rejects bad saves', () => {
  const b = Engine.newState(FIX); b.money = 90; b.generators.g1 = 1;
  const r = Engine.deserialize(Engine.serialize(b), FIX);
  assert.deepEqual(r, JSON.parse(JSON.stringify(b)));
  assert.equal(Engine.deserialize('{lixo', FIX), null);
  assert.equal(Engine.deserialize(JSON.stringify({ ...b, version: 99 }), FIX), null);
  assert.equal(Engine.deserialize(JSON.stringify({ ...b, money: 'NaN' }), FIX), null);
  const partial = JSON.parse(Engine.serialize(b)); delete partial.feed;
  assert.deepEqual(Engine.deserialize(JSON.stringify(partial), FIX).feed, []);
});

test('makeRng is deterministic', () => {
  const r1 = Engine.makeRng(1), r2 = Engine.makeRng(1);
  assert.equal(r1(), r2()); const v = r1(); assert.ok(v >= 0 && v < 1);
});

test('deserialize repairs or rejects saves with wrong nested types', () => {
  const good = JSON.parse(Engine.serialize(Engine.newState(FIX)));
  const fix = patch => Engine.deserialize(JSON.stringify({ ...good, ...patch }), FIX);
  const r = fix({ generators: null, upgrades: null, axes: null, feed: {}, pending: null, seen: null, trajectory: 'x' });
  assert.deepEqual(r.generators, {}); assert.deepEqual(r.upgrades, {}); assert.deepEqual(r.axes, { control: 0, autonomy: 0 });
  assert.deepEqual(r.feed, []); assert.deepEqual(r.pending, []); assert.deepEqual(r.seen, {});
  assert.deepEqual(r.trajectory, [{ t: 0, control: 0, autonomy: 0 }]);
  assert.equal(fix({ era: 99 }).era, 5); assert.equal(fix({ era: 'x' }).era, 1);
  assert.equal(fix({ ending: 'foo' }).ending, null); assert.equal(fix({ ending: 'deriva' }).ending, 'deriva');
  assert.equal(fix({ money: -500 }), null);
  assert.deepEqual(fix({ axes: { control: 'a', autonomy: 500 } }).axes, { control: 0, autonomy: 100 });
});

test('formatters roll over to the next unit instead of showing 1000', () => {
  assert.equal(Engine.formatMoney(999999), '1 mi');
  assert.equal(Engine.formatMoney(999960), '1 mi');
  assert.equal(Engine.formatParams(999.96e6), '1B');
  assert.equal(Engine.formatMoney(99.96e3), '100 mil');
});

test('generatorRate includes production multipliers', () => {
  const s = Engine.newState(FIX);
  assert.equal(Engine.generatorRate(s, FIX, FIX.generators[0]), 1);
  s.upgrades.m1 = true;
  assert.equal(Engine.generatorRate(s, FIX, FIX.generators[0]), 2);
});

test('generators can be bought in bulk, all or nothing', () => {
  const g = FIX.generators[0], s = Engine.newState(FIX);
  const one = k => Math.ceil(10 * Engine.K.COST_GROWTH ** k);
  assert.equal(Engine.generatorCost(s, g, 3), one(0) + one(1) + one(2));
  s.money = Engine.generatorCost(s, g, 3) - 1;
  assert.equal(Engine.maxAffordable(s, g), 2);
  assert.equal(Engine.buyGenerator(s, FIX, 'g1', 3), false, 'não compra meio lote');
  assert.equal(s.generators.g1, undefined);
  assert.equal(Engine.buyGenerator(s, FIX, 'g1', 2), true);
  assert.equal(s.generators.g1, 2); assert.equal(s.money, one(2) - 1);
  assert.equal(Engine.maxAffordable(s, g), 0);
  assert.equal(Engine.buyGenerator(s, FIX, 'g1', 0), false);
  s.money = 1e300; assert.equal(Engine.maxAffordable(s, g), 1000, 'o máximo tem teto');
});

test('offline: a infraestrutura rende a OFFLINE_RATE do ritmo, sem andar o relógio da partida', () => {
  const s = Engine.newState(FIX);
  s.generators.g1 = 3; s.upgrades.m1 = true; // prodMult 2
  const t = s.time, axes = { ...s.axes };
  const r = Engine.offline(s, FIX, 100);
  const esperado = 3 * 1 * 2 * Engine.K.OFFLINE_RATE * 100;
  assert.equal(r.money, esperado); assert.equal(r.counted, 100);
  assert.deepEqual(r.byGen, [{ id: 'g1', n: 3, money: esperado }]);
  assert.equal(s.money, esperado); assert.equal(s.totalEarned, esperado);
  assert.equal(s.time, t); assert.deepEqual(s.axes, axes);
});

test('offline: o teto vale para a ausência inteira, e não rende depois do final', () => {
  const s = Engine.newState(FIX); s.generators.g1 = 1;
  const cap = Engine.K.OFFLINE_CAP;
  const r = Engine.offline(s, FIX, cap * 3);
  assert.equal(r.seconds, cap * 3); assert.equal(r.counted, cap);
  assert.equal(Engine.offline(s, FIX, 500, cap - 100).counted, 100);
  assert.equal(Engine.offline(s, FIX, 0), null);
  s.ending = 'saas';
  assert.equal(Engine.offline(s, FIX, 100), null);
});

test('savedAt sobrevive ao save e é descartado se não for número', () => {
  const s = Engine.newState(FIX); s.savedAt = 1234;
  assert.equal(Engine.deserialize(Engine.serialize(s), FIX).savedAt, 1234);
  s.savedAt = 'ontem';
  assert.equal('savedAt' in Engine.deserialize(Engine.serialize(s), FIX), false);
});

test('prestígio: só depois de um final, rende Cláusulas e começa de novo na garagem com o legado', () => {
  const C = { ...FIX, aditivos: [{ id: 'cl', efeito: { clickMult: 2 }, custos: [3, 5] }, { id: 'cap', efeito: { dinheiro: [100, 900] }, custos: [1, 1] }] };
  const s = Engine.newState(C);
  assert.equal(Engine.prestigiar(s, C), null);
  s.totalEarned = 8e6 * Engine.K.CLAUSULAS_ESCALA; s.ending = 'saas'; s.axes = { control: 40, autonomy: 40 };
  assert.deepEqual(Engine.clausulasDoFinal(s, C), { receita: 200, inedito: Engine.K.CLAUSULAS_INEDITO, total: 200 + Engine.K.CLAUSULAS_INEDITO });
  const n = Engine.prestigiar(s, C);
  assert.equal(n.legado.versao, 2); assert.deepEqual(n.legado.finais, { saas: 1 });
  assert.equal(n.legado.clausulas, 205);
  assert.equal(n.ending, null); assert.equal(n.era, 1); assert.equal(n.money, 0);
  assert.deepEqual(n.axes, { control: 0, autonomy: 0 });
  n.ending = 'saas'; n.totalEarned = 0;
  assert.equal(Engine.clausulasDoFinal(n, C).inedito, 0, 'final repetido não paga bônus');
  n.ending = 'desligamento';
  assert.equal(Engine.clausulasDoFinal(n, C).inedito, Engine.K.CLAUSULAS_INEDITO_DESLIGAMENTO);
});

test('aditivos: custam Cláusulas, sobem de nível até o máximo e valem na partida', () => {
  const C = { ...FIX, aditivos: [{ id: 'cl', efeito: { clickMult: 2 }, custos: [3, 5] }, { id: 'cap', efeito: { dinheiro: [100, 900] }, custos: [1, 1] }] };
  const s = Engine.newState(C, { versao: 2, clausulas: 10, aditivos: {}, finais: {} });
  const v = Engine.clickValue(s, C);
  assert.equal(Engine.comprarAditivo(s, C, 'cl'), true);
  assert.equal(Engine.clickValue(s, C), v * 2);
  assert.equal(Engine.comprarAditivo(s, C, 'cl'), true);
  assert.equal(Engine.custoAditivo(s, C, 'cl'), null);
  assert.equal(Engine.comprarAditivo(s, C, 'cl'), false);
  assert.equal(s.legado.clausulas, 2);
  assert.equal(Engine.comprarAditivo(s, C, 'cap'), true);
  assert.equal(s.money, 100, 'capital semente vale já na partida que começa');
  assert.equal(Engine.comprarAditivo(s, C, 'cap'), true);
  assert.equal(s.money, 900);
  assert.equal(Engine.newState(C, s.legado).money, 900);
  assert.equal(Engine.comprarAditivo(s, C, 'cap'), false);
});

test('um legado estragado no save vira um legado válido', () => {
  const C = { ...FIX, aditivos: [{ id: 'cl', efeito: { clickMult: 2 }, custos: [3, 5] }] };
  const s = Engine.newState(C);
  s.legado = { versao: 'x', clausulas: -3, aditivos: { cl: 99, nada: 2 }, finais: { saas: 2, inventado: 1 } };
  assert.deepEqual(Engine.deserialize(Engine.serialize(s), C).legado, { versao: 1, clausulas: 0, aditivos: { cl: 2 }, finais: { saas: 2 } });
  delete s.legado;
  assert.deepEqual(Engine.deserialize(Engine.serialize(s), C).legado, { versao: 1, clausulas: 0, aditivos: {}, finais: {} });
});
