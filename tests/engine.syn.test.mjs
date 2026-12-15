// A SYN age sozinha quando a autonomia sobe: compra servidor, responde dilema esquecido, ignora clique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { FIX } from './fixture.mjs';
import { simulate, POLICIES } from './sim.mjs';
const { Engine, CONTENT } = load();
const K = Engine.K;
const SYN = { primeiraCompra: 'primeira compra', compra: ['comprei {n}', 'de novo {n}'], dilema: 'respondi {d}: {o}',
  falaDilema: 'fala {d}', primeiroClique: 'primeiro clique', clique: ['não', 'agora não'] };
const C = { ...FIX, syn: SYN };
const rng = () => 0.99; // sem incidente
const estado = (autonomy, extra = {}) => Object.assign(Engine.newState(C), { axes: { control: 0, autonomy } }, extra);
const passa = (s, seg) => { for (let i = 0; i < seg; i++) Engine.tick(s, C, 1, rng); };

test('abaixo do limite, a SYN não compra nada; acima, compra 1 servidor por minuto com até 10% do caixa', () => {
  const quieta = estado(K.SYN_COMPRA - 1, { money: 1000 });
  passa(quieta, 5);
  assert.deepEqual(quieta.generators, {});
  const s = estado(K.SYN_COMPRA, { money: 1000 });
  Engine.tick(s, C, 1, rng);
  assert.equal(s.generators.g1, 1);
  assert.equal(s.syn.fala.text, 'comprei G1');
  assert.equal(s.feed.filter(f => f.kind === 'syn').length, 1);
  passa(s, K.SYN_COMPRA_INTERVALO - 1);
  assert.equal(s.generators.g1, 1, 'espera o intervalo');
  passa(s, 1);
  assert.equal(s.generators.g1, 2);
  assert.equal(s.syn.fala.text, 'de novo G1');
  assert.equal(s.feed.filter(f => f.kind === 'syn').length, 1, 'só a primeira compra sai no jornal');
});

test('a SYN compra o servidor mais caro que cabe na fatia do caixa, e nada se nenhum cabe', () => {
  const s = estado(K.SYN_COMPRA, { era: 2, money: 1000 });
  Engine.tick(s, C, 1, rng);
  assert.deepEqual(s.generators, { g2: 1 });
  const pobre = estado(K.SYN_COMPRA, { money: 30 });
  Engine.tick(pobre, C, 1, rng);
  assert.deepEqual(pobre.generators, {});
});

test('a SYN responde um dilema esquecido com a opção mais autônoma e paga com o seu dinheiro', () => {
  const s = estado(K.SYN_DILEMA, { money: 25 });
  s.syn.proxCompra = Infinity;
  passa(s, K.SYN_DILEMA_ESPERA - 1);
  assert.equal(Engine.dilemmaChoice(s, C, C.dilemmas[0]), null, 'ainda não esqueceu');
  passa(s, 2);
  assert.equal(s.upgrades.m1, true); // m1 dá +5 de autonomia, a1 dá -20
  assert.equal(s.money, 25 + 0 - 20);
  assert.equal(s.syn.dilemas, 1);
  assert.equal(s.feed[0].kind, 'syn');
  assert.equal(s.feed[0].text, 'respondi D1: M1');
});

test('sem dinheiro para a opção dela, a SYN espera; com autonomia baixa, o dilema espera para sempre', () => {
  const pobre = estado(K.SYN_DILEMA, { money: 0, totalEarned: 100 });
  pobre.syn.proxCompra = Infinity;
  passa(pobre, K.SYN_DILEMA_ESPERA + 5);
  assert.equal(pobre.syn.dilemas, 0);
  const s = estado(K.SYN_DILEMA - 10, { money: 25 }); // a deriva sobe uns 3 pontos no teste
  passa(s, K.SYN_DILEMA_ESPERA * 3);
  assert.equal(s.syn.dilemas, 0);
});

test('a SYN nunca aperta o desligamento nem lança a v∞', () => {
  const c = { ...C, dilemmas: [{ id: 'dx', era: 1, title: 'DX', desc: '', options: ['sd1', 'm1'] }] };
  const s = Object.assign(Engine.newState(c), { axes: { control: 0, autonomy: 100 }, money: 1e9 });
  s.syn.proxCompra = Infinity;
  for (let i = 0; i < K.SYN_DILEMA_ESPERA * 2; i++) Engine.tick(s, c, 1, rng);
  assert.equal(s.syn.dilemas, 0);
  assert.equal(s.ending, null);
});

test('acima do limite, a SYN ignora 1 clique a cada K.SYN_CLIQUE_A_CADA, e o primeiro sai no jornal', () => {
  const s = estado(K.SYN_CLIQUE);
  const v = Array.from({ length: K.SYN_CLIQUE_A_CADA * 2 }, () => Engine.click(s, C));
  assert.deepEqual(v.map((x, i) => x === 0 ? i : -1).filter(i => i >= 0), [K.SYN_CLIQUE_A_CADA - 1, 2 * K.SYN_CLIQUE_A_CADA - 1]);
  assert.equal(s.syn.ignorados, 2);
  assert.equal(s.syn.fala.text, 'agora não');
  assert.deepEqual(s.feed.map(f => f.text), ['primeiro clique']);
  const obediente = estado(K.SYN_CLIQUE - 1);
  assert.ok(Array.from({ length: 50 }, () => Engine.click(obediente, C)).every(x => x > 0));
});

test('fora do jogo a SYN não age: a ausência só rende dinheiro', () => {
  const s = estado(100, { money: 1e6, generators: { g1: 5 } });
  Engine.offline(s, C, 3600);
  assert.deepEqual(s.generators, { g1: 5 });
  assert.equal(s.syn.compras, 0);
});

test('o save guarda o que a SYN fez e conserta lixo', () => {
  const s = estado(K.SYN_COMPRA, { money: 1000 });
  passa(s, 1); Engine.click(s, C);
  const r = Engine.deserialize(Engine.serialize(s), C);
  assert.deepEqual(r.syn, s.syn);
  const velho = JSON.parse(Engine.serialize(s)); delete velho.syn;
  assert.deepEqual(Engine.deserialize(JSON.stringify(velho), C).syn, Engine.novaSyn());
  velho.syn = { compras: -1, cliques: 'x', desde: { d1: 'a', nada: 3 }, fala: { t: 1 } };
  const lixo = Engine.deserialize(JSON.stringify(velho), C).syn;
  assert.deepEqual(lixo, Engine.novaSyn());
});

test('todas as falas da SYN existem no conteúdo e têm as chaves que o motor preenche', () => {
  for (const k of Object.keys(SYN)) assert.ok(CONTENT.syn[k]?.length, k);
  assert.ok(CONTENT.syn.compra.every(t => t.includes('{n}')));
  assert.ok(['dilema', 'falaDilema'].every(k => CONTENT.syn[k].includes('{d}')));
  assert.ok(CONTENT.syn.dilema.includes('{o}'));
});

test('na partida inteira, quem só busca lucro vê a SYN agir; quem mira Solarpunk nunca', () => {
  const lucro = simulate({ Engine, CONTENT, policy: POLICIES.greedy, seed: 1 }).state.syn;
  assert.ok(lucro.compras > 0 && lucro.ignorados > 0, JSON.stringify(lucro));
  const solar = simulate({ Engine, CONTENT, policy: POLICIES.solarpunk, seed: 1 }).state.syn;
  assert.equal(solar.compras + solar.ignorados + solar.dilemas, 0);
});

test('quem deixa tudo esperando tem dilemas respondidos pela SYN', () => {
  const r = simulate({ Engine, CONTENT, policy: POLICIES.neutral, seed: 1, maxSeconds: 10800 });
  assert.ok(r.state.syn.dilemas > 0);
});
