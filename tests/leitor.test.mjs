import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from './load.mjs';
import { simulate, POLICIES, leitor } from './sim.mjs';
import { cartasVisiveis, ROTULOS } from '../tools/leitor-cego.mjs';
const { Engine, CONTENT } = load();
const ARQUIVO = JSON.parse(readFileSync(new URL('./leitura-cega.json', import.meta.url), 'utf8'));
const LEITURA = ARQUIVO.cartas;

test('a leitura cega está em dia com o texto das cartas', () => {
  for (const c of cartasVisiveis(CONTENT)) {
    const l = LEITURA[c.id];
    assert.ok(l, `${c.id} sem leitura: rode o leitor cego (tools/leitor-cego.mjs)`);
    for (const k of ['nome', 'descricao', 'efeito', 'dilema'])
      assert.equal(l[k], c[k], `${c.id}.${k} mudou desde a leitura: rode o leitor cego de novo`);
    for (const k of ['controle', 'autonomia']) assert.ok(Number.isInteger(l[k]) && Math.abs(l[k]) <= 2, `${c.id}.${k}`);
    assert.ok([1, 2, 3].includes(l.confianca), `${c.id}.confianca`);
  }
  assert.equal(Object.keys(LEITURA).length, cartasVisiveis(CONTENT).length);
});

// O rótulo do gráfico muda a leitura (com "Serve às pessoas ↔ Serve a si" o leitor inverteu 3 cartas):
// se o gráfico mudar, a leitura caducou.
test('a leitura cega foi feita com os rótulos que o gráfico do final mostra', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const plot = html.slice(html.indexOf('function drawPlot'), html.indexOf('function showEnding'));
  for (const r of [...ROTULOS.controle, ...ROTULOS.autonomia]) assert.ok(plot.includes(`'${r}'`), `o gráfico não mostra "${r}"`);
  assert.deepEqual(ARQUIVO.rotulos, ROTULOS, 'a leitura é de outros rótulos: rode o leitor cego de novo');
});

// O jogo nunca mostra os eixos; quem mira lê o texto. Carta lida ao contrário do que faz engana o jogador:
// conserte o texto ou o número. Mudou só o número? Este teste já pega, sem refazer a leitura.
test('nenhuma carta é lida ao contrário do que faz', () => {
  const invertidas = [];
  for (const u of CONTENT.upgrades.filter(u => LEITURA[u.id]))
    for (const [eixo, k] of [['control', 'controle'], ['autonomy', 'autonomia']]) {
      const real = u.axes[eixo] || 0, lido = LEITURA[u.id][k];
      if (real * lido < 0) invertidas.push(`${u.name} (${k}): lida ${lido > 0 ? '+' : ''}${lido}, empurra ${real > 0 ? '+' : ''}${real}. "${LEITURA[u.id].motivo}"`);
    }
  assert.deepEqual(invertidas, []);
});

// Quem não lê responde todo dilema sem pensar: com a primeira opção da janela ou com a mais barata.
// Nenhum dos dois pode cair por acaso num final bom (a ordem e o preço das opções não podem entregar o jogo).
for (const p of ['tudo', 'barato']) {
  test(`quem não lê e escolhe ${p === 'tudo' ? 'sempre a primeira opção' : 'sempre a mais barata'} responde tudo e não cai num final bom`, () => {
    for (let seed = 1; seed <= 5; seed++) {
      const r = simulate({ Engine, CONTENT, policy: POLICIES[p], clicksPerSecond: 1, seed });
      const t = Engine.decisionTally(r.state, CONTENT);
      assert.equal(t.accepted, t.offered, `seed ${seed}`);
      assert.ok(!['solarpunk', 'saas'].includes(r.ending), `seed ${seed}: ${r.ending}`);
    }
  });
}

test('o leitor nunca olha os eixos: decide igual com os eixos zerados', () => {
  const zerado = CONTENT.upgrades.map(u => ({ ...u, axes: { control: 0, autonomy: 0 } }));
  for (const alvo of ['solarpunk', 'tecnofeudal', 'maquinas', 'deriva', 'saas']) {
    const p = leitor(alvo, LEITURA);
    CONTENT.upgrades.forEach((u, i) => assert.equal(p(u), p(zerado[i]), `${alvo}: ${u.id}`));
  }
});

// Estes testes medem se as cartas se leem, então a SYN não responde dilema por ninguém aqui. Com ela, o leitor
// que deixa "Quem decide pela humanidade?" esperando às vezes ganha um Planejamento central e vai da Deriva
// para Máquinas (1 em 10 nos bots, ver docs/bots.md). Isso é a mecânica funcionando, não carta mal lida.
const joga = (alvo, seed, clicksPerSecond = 3) => {
  const antes = Engine.K.SYN_DILEMA;
  Engine.K.SYN_DILEMA = Infinity;
  try { return simulate({ Engine, CONTENT, policy: leitor(alvo, LEITURA), clicksPerSecond, seed, maxSeconds: 10800 }); }
  finally { Engine.K.SYN_DILEMA = antes; }
};

// O controle se lê bem: quem mira um quadrante termina sempre do lado certo do eixo horizontal.
test('lendo só as cartas, o jogador acerta o lado do controle', () => {
  for (const [alvo, lado] of [['solarpunk', -1], ['deriva', -1], ['tecnofeudal', 1], ['maquinas', 1]])
    for (let seed = 1; seed <= 5; seed++) {
      const r = joga(alvo, seed);
      assert.equal(Math.sign(r.state.axes.control), lado, `${alvo} seed ${seed}: controle ${Math.round(r.state.axes.control)}`);
    }
});

// Sem pesquisa não se sobe de era: a era 3 pede 10B de parâmetros e "Leis de escala" só dá 7B. Quem recusa
// toda carta de parâmetros que parece um pouco contra o alvo fica 3 h parado na era 2.
test('o leitor engole a pesquisa que parece só um pouco contra o alvo, e recusa a que parece muito contra', () => {
  const por = id => CONTENT.upgrades.find(u => u.id === id);
  const leitura = Object.fromEntries(CONTENT.upgrades.map(u => [u.id, { controle: 0, autonomia: 0, confianca: 3 }]));
  const pesquisa = CONTENT.upgrades.filter(u => u.era === 2 && u.effects.capacity && !u.effects.prodMult && !u.effects.clickMult);
  assert.ok(pesquisa.length >= 2, 'a era 2 tem cartas que só dão parâmetros');
  const [a, b] = pesquisa;
  leitura[a.id] = { controle: 0, autonomia: -1, confianca: 2 };
  leitura[b.id] = { controle: -2, autonomia: 0, confianca: 3 };
  for (const alvo of ['maquinas', 'saas']) {
    assert.equal(leitor(alvo, leitura)(por(a.id)), true, `${alvo} compra ${a.id}`);
    assert.equal(leitor(alvo, leitura)(por(b.id)), false, `${alvo} recusa ${b.id}`);
  }
});

// Os quatro quadrantes saem lendo só as cartas (Solarpunk e Tecnofeudal terminam perto da fronteira da
// autonomia e um incidente pode virar). SaaS (0 em 10) fica no relatório (node tools/bots.mjs): é achado de
// design, não regra.
for (const [alvo, minimo] of [['maquinas', 5], ['deriva', 5], ['solarpunk', 4], ['tecnofeudal', 4]]) {
  test(`lendo só as cartas, quem mira ${alvo} chega lá em pelo menos ${minimo} de 5 partidas`, () => {
    const finais = [1, 2, 3, 4, 5].map(seed => joga(alvo, seed).ending);
    assert.ok(finais.filter(f => f === alvo).length >= minimo, finais.join(', '));
  });
}
