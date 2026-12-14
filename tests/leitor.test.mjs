import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from './load.mjs';
import { simulate, POLICIES, leitor } from './sim.mjs';
import { cartasVisiveis } from '../tools/leitor-cego.mjs';
const { Engine, CONTENT } = load();
const LEITURA = JSON.parse(readFileSync(new URL('./leitura-cega.json', import.meta.url), 'utf8')).cartas;

test('a leitura cega está em dia com o texto das cartas', () => {
  for (const c of cartasVisiveis(CONTENT)) {
    const l = LEITURA[c.id];
    assert.ok(l, `${c.id} sem leitura: rode o leitor cego (tools/leitor-cego.mjs)`);
    for (const k of ['nome', 'descricao', 'efeito'])
      assert.equal(l[k], c[k], `${c.id}.${k} mudou desde a leitura: rode o leitor cego de novo`);
    for (const k of ['controle', 'autonomia']) assert.ok(Number.isInteger(l[k]) && Math.abs(l[k]) <= 2, `${c.id}.${k}`);
    assert.ok([1, 2, 3].includes(l.confianca), `${c.id}.confianca`);
  }
  assert.equal(Object.keys(LEITURA).length, cartasVisiveis(CONTENT).length);
});

test('o bot "compra tudo" aceita todas as decisões e cai nas Máquinas', () => {
  const r = simulate({ Engine, CONTENT, policy: POLICIES.tudo, clicksPerSecond: 1 });
  assert.equal(r.ending, 'maquinas');
  const t = Engine.decisionTally(r.state, CONTENT);
  assert.equal(t.accepted, t.offered);
});

test('o leitor nunca olha os eixos: decide igual com os eixos zerados', () => {
  const zerado = CONTENT.upgrades.map(u => ({ ...u, axes: { control: 0, autonomy: 0 } }));
  for (const alvo of ['solarpunk', 'tecnofeudal', 'maquinas', 'deriva', 'saas']) {
    const p = leitor(alvo, LEITURA);
    CONTENT.upgrades.forEach((u, i) => assert.equal(p(u), p(zerado[i]), `${alvo}: ${u.id}`));
  }
});

const joga = (alvo, seed, clicksPerSecond = 3) =>
  simulate({ Engine, CONTENT, policy: leitor(alvo, LEITURA), clicksPerSecond, seed, maxSeconds: 10800 });

// O controle se lê bem: quem mira um quadrante termina sempre do lado certo do eixo horizontal.
test('lendo só as cartas, o jogador acerta o lado do controle', () => {
  for (const [alvo, lado] of [['solarpunk', -1], ['deriva', -1], ['tecnofeudal', 1], ['maquinas', 1]])
    for (let seed = 1; seed <= 5; seed++) {
      const r = joga(alvo, seed);
      assert.equal(Math.sign(r.state.axes.control), lado, `${alvo} seed ${seed}: controle ${Math.round(r.state.axes.control)}`);
    }
});

// Máquinas e Deriva saem sempre; Solarpunk quase sempre (a autonomia termina perto da fronteira e um
// incidente pode virar). Tecnofeudal (~7 em 10) e SaaS (0 em 10) ficam no relatório (node tools/bots.mjs):
// são achados de design, não regras.
for (const [alvo, minimo] of [['maquinas', 5], ['deriva', 5], ['solarpunk', 4]]) {
  test(`lendo só as cartas, quem mira ${alvo} chega lá em pelo menos ${minimo} de 5 partidas`, () => {
    const finais = [1, 2, 3, 4, 5].map(seed => joga(alvo, seed).ending);
    assert.ok(finais.filter(f => f === alvo).length >= minimo, finais.join(', '));
  });
}
