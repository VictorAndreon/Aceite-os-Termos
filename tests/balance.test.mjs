import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { simulate, POLICIES } from './sim.mjs';
const { Engine, CONTENT } = load();
const run = p => simulate({ Engine, CONTENT, policy: POLICIES[p] });

test('greedy player reaches Era das Máquinas in 40-70 min', () => {
  const g = run('greedy');
  assert.equal(g.ending, 'maquinas');
  assert.ok(g.seconds >= 2400 && g.seconds <= 4200, `greedy: ${g.seconds}s`);
});

test('doing nothing moral still drifts to a sinister ending', () => {
  assert.ok(['maquinas', 'deriva'].includes(run('neutral').ending));
});

test('solarpunk is reachable but slower than greedy', () => {
  const g = run('greedy'); const sp = run('solarpunk');
  assert.equal(sp.ending, 'solarpunk');
  assert.ok(sp.seconds > g.seconds && sp.seconds <= 6000, `solarpunk: ${sp.seconds}s vs greedy ${g.seconds}s`);
});

for (const p of ['tecnofeudal', 'deriva', 'saas', 'desligamento']) {
  test(`${p} ending is reachable within 100 min`, () => {
    const r = run(p);
    assert.equal(r.ending, p); assert.ok(r.seconds <= 6000, `${p}: ${r.seconds}s`);
  });
}

test('a slow clicker who buys every good-corner upgrade still gets solarpunk', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const r = simulate({ Engine, CONTENT, policy: POLICIES.solarpunk, clicksPerSecond: 1, seed, maxSeconds: 10800 });
    assert.equal(r.ending, 'solarpunk', `seed ${seed}: ${r.ending} at ${r.seconds}s`);
  }
});

test('era 5 generators are worth buying before the final launch', () => {
  const fin = CONTENT.upgrades.find(u => u.id === 'lancar_vinf');
  for (const g of CONTENT.generators.filter(g => g.era === 5)) assert.ok(g.baseCost < fin.cost, g.id);
});

test('the paper rarely repeats for a player who buys everything, and never within 15 min', () => {
  for (let seed = 1; seed <= 3; seed++) {
    const last = {}; let n = 0, rep = 0;
    const E = { ...Engine, tick: (s, c, dt, rng) => {
      const ev = Engine.tick(s, c, dt, rng);
      for (const e of ev) if (e.type === 'headline') {
        n++;
        if (e.text in last) { rep++; assert.ok(s.time - last[e.text] >= 900, `seed ${seed}: "${e.text}" voltou em ${s.time - last[e.text]}s`); }
        last[e.text] = s.time;
      }
      return ev;
    } };
    simulate({ Engine: E, CONTENT, policy: u => !u.shutdown, clicksPerSecond: 1, seed });
    assert.ok(rep / n <= 0.12, `seed ${seed}: ${rep}/${n} repetidas`);
  }
});

// Prestígio: os aditivos aceleram a volta seguinte, mas a partida não vira corrida.
const tudoAssinado = () => Object.fromEntries(CONTENT.aditivos.map(a => [a.id, a.custos.length]));
const comLegado = aditivos => ({ ...Engine, newState: c => Engine.newState(c, { versao: 2, clausulas: 0, aditivos, finais: {} }) });

test('com todos os aditivos, quem só busca lucro ainda leva pelo menos 30 min', () => {
  const r = simulate({ Engine: comLegado(tudoAssinado()), CONTENT, policy: POLICIES.greedy });
  assert.equal(r.ending, 'maquinas');
  assert.ok(r.seconds >= 1800, `greedy com tudo: ${r.seconds}s`);
});

test('os aditivos não mexem nos eixos: com e sem eles, o bot que cola nos eixos acaba no mesmo final', () => {
  for (const p of ['solarpunk', 'tecnofeudal', 'deriva', 'saas', 'desligamento']) {
    assert.equal(simulate({ Engine: comLegado(tudoAssinado()), CONTENT, policy: POLICIES[p] }).ending, p, p);
  }
});

test('juntar todos os aditivos pede mais Cláusulas que ver os 6 finais uma vez', () => {
  const total = CONTENT.aditivos.reduce((t, a) => t + a.custos.reduce((x, y) => x + y, 0), 0);
  const inedito = 5 * Engine.K.CLAUSULAS_INEDITO + Engine.K.CLAUSULAS_INEDITO_DESLIGAMENTO;
  assert.ok(total > inedito + 6 * 7, `aditivos ${total} vs ${inedito} de inédito + ~7 por partida`);
  for (const a of CONTENT.aditivos) assert.equal(Object.keys(a.efeito).some(k => /axes|control|autonomy|drift/i.test(k)), false, a.id);
});
