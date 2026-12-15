import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from './load.mjs';
import { simulate, jornalista, marcaRepercussoes } from './sim.mjs';
import { manchetesVisiveis, promptJornal, ROTULOS, MUNDOS } from '../tools/leitor-cego.mjs';
const { Engine, CONTENT } = load();
const ler = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const CARTAS = ler('./leitura-cega.json').cartas;
const JORNAL_ARQ = ler('./leitura-jornal.json');
const JORNAL = JORNAL_ARQ.manchetes;
const por = id => CONTENT.upgrades.find(u => u.id === id);

test('a leitura cega do jornal está em dia com as manchetes e os incidentes', () => {
  const vis = manchetesVisiveis(CONTENT);
  for (const m of vis) {
    const l = JORNAL[m.id];
    assert.ok(l, `${m.id} sem leitura: rode o leitor cego do jornal (tools/leitor-cego.mjs prompt-jornal)`);
    assert.equal(l.texto, m.texto, `${m.id} mudou desde a leitura: rode o leitor cego do jornal de novo`);
    assert.ok(MUNDOS.includes(l.mundo), `${m.id}.mundo = ${l.mundo}`);
    assert.ok([1, 2, 3].includes(l.confianca), `${m.id}.confianca`);
  }
  assert.equal(Object.keys(JORNAL).length, vis.length);
  assert.deepEqual(JORNAL_ARQ.rotulos, ROTULOS, 'a leitura do jornal é de outros rótulos: rode o leitor de novo');
});

// No código as manchetes estão agrupadas por quadrante e as de uma compra vêm juntas: o leitor as recebe
// embaralhadas e sem ids, senão a ordem entrega a resposta.
test('o leitor do jornal recebe as manchetes embaralhadas e sem ids', () => {
  const vis = manchetesVisiveis(CONTENT);
  assert.equal(vis.length, CONTENT.headlines.length + CONTENT.incidents.length);
  assert.deepEqual(manchetesVisiveis(CONTENT).map(m => m.id), vis.map(m => m.id), 'a ordem é sempre a mesma');
  const ordemDoCodigo = [...CONTENT.headlines, ...CONTENT.incidents].map(h => h.id);
  const mesmaPosicao = vis.filter((m, i) => ordemDoCodigo[i] === m.id).length;
  assert.ok(mesmaPosicao < 10, `${mesmaPosicao} itens na mesma posição do código`);
  const p = promptJornal(CONTENT);
  for (const m of vis) assert.ok(!p.includes(m.id + ' ') && !p.includes(m.id + '"'), `o prompt cita o id ${m.id}`);
});

// Um jornal de mentira, para testar o bot sem depender do que o leitor achou.
const MENTIRA = {
  a: { texto: 'Manchete de centro', mundo: 'centro', confianca: 3 },
  b: { texto: 'Manchete de Máquinas', mundo: 'maquinas', confianca: 3 },
  c: { texto: 'Manchete que não diz nada', mundo: 'qualquer', confianca: 2 },
};
const estado = (feed, extra = {}) => {
  const s = Engine.newState(CONTENT);
  return Object.assign(s, { era: 5, time: 1000, money: 1e30, capacity: 1e14, feed: feed.map((text, i) => ({ t: 990 - i, text, kind: 'headline' })) }, extra);
};

test('o bot do jornal só lança a v∞ quando o jornal diz que está no alvo', () => {
  const v = por('lancar_vinf');
  assert.equal(jornalista('saas', CARTAS, MENTIRA)(v, estado(['Manchete de centro'])), true);
  assert.equal(jornalista('saas', CARTAS, MENTIRA)(v, estado(['Manchete de Máquinas'])), false);
  assert.equal(jornalista('saas', CARTAS, MENTIRA)(v, estado(['Manchete que não diz nada'])), false, 'sem pista, espera');
  assert.equal(jornalista('maquinas', CARTAS, MENTIRA)(v, estado(['Manchete que não diz nada', 'Manchete de Máquinas'])), true,
    'manchete que não diz nada não apaga a pista anterior');
});

test('o bot do jornal perde a paciência e lança mesmo sem o jornal ajudar', () => {
  const v = por('lancar_vinf'), p = jornalista('saas', CARTAS, MENTIRA, { paciencia: 600 });
  assert.equal(p(v, estado(['Manchete de Máquinas'], { time: 1000 })), false);
  assert.equal(p(v, estado(['Manchete de Máquinas'], { time: 1599 })), false);
  assert.equal(p(v, estado(['Manchete de Máquinas'], { time: 1600 })), true);
});

test('fora do centro, o bot do SaaS compra a carta que parece puxar de volta, e não a que empurra mais', () => {
  const cartas = Object.fromEntries(CONTENT.upgrades.map(u => [u.id, { controle: 0, autonomia: 0, confianca: 3 }]));
  cartas.tratado = { controle: 0, autonomia: -1, confianca: 2 };
  cartas.consciencia = { controle: 0, autonomia: 2, confianca: 3 };
  const [tratado, consciencia] = [por('tratado'), por('consciencia')];
  assert.ok(tratado && consciencia);
  const maquinas = estado(['Manchete de Máquinas']), centro = estado(['Manchete de centro']);
  assert.equal(jornalista('saas', cartas, MENTIRA)(tratado, maquinas), true, 'Máquinas: compra o que parece "obedece"');
  assert.equal(jornalista('saas', cartas, MENTIRA)(consciencia, maquinas), false, 'Máquinas: recusa o que parece "age por conta própria"');
  assert.equal(jornalista('saas', cartas, MENTIRA)(tratado, centro), false, 'no centro: não mexe');
});

test('depois de corrigir, o bot do SaaS espera o jornal dizer de novo antes de corrigir outra vez', () => {
  const cartas = Object.fromEntries(CONTENT.upgrades.map(u => [u.id, { controle: 0, autonomia: 0, confianca: 3 }]));
  cartas.tratado = { controle: 0, autonomia: -1, confianca: 2 };
  cartas.botao_pausa = { controle: 0, autonomia: -2, confianca: 3 };
  const p = jornalista('saas', cartas, MENTIRA, { esperaAposCompra: 0 });
  const s = estado(['Manchete de Máquinas']);
  assert.equal(p(por('tratado'), s), true);
  s.upgrades.tratado = true; s.time = 1001;
  assert.equal(p(por('botao_pausa'), s), false, 'a manchete de Máquinas é de antes da correção');
  s.feed.unshift({ t: 1050, text: 'Manchete de Máquinas', kind: 'headline' }); s.time = 1051;
  assert.equal(p(por('botao_pausa'), s), true, 'o jornal confirmou depois da correção');
});

// A manchete de uma compra sai 30 a 120 s depois dela e fala da carta, não de onde o mundo está; lida como
// bússola, faz o bot corrigir a própria compra e comprar quase tudo. Por isso ele espera 2 min depois de comprar.
test('depois de qualquer compra, o bot do jornal espera 2 min antes de acreditar no jornal', () => {
  const v = por('lancar_vinf'), p = jornalista('saas', CARTAS, MENTIRA);
  const s = estado([], { time: 1000 });
  assert.equal(p(v, s), false);
  s.upgrades.r_ngram = true;
  assert.equal(p(v, s), false, 'o simulador consulta o bot no mesmo segundo da compra');
  s.feed.unshift({ t: 1060, text: 'Manchete de centro', kind: 'headline' }); s.time = 1061;
  assert.equal(p(v, s), false, 'a manchete saiu 1 min depois da compra');
  s.feed.unshift({ t: 1130, text: 'Manchete de centro', kind: 'headline' }); s.time = 1131;
  assert.equal(p(v, s), true, 'esta saiu mais de 2 min depois');
});

test('repercussão marcada no jornal não conta como pista de onde o mundo está', () => {
  const v = por('lancar_vinf');
  const s = estado([]);
  s.feed = [{ t: 990, text: 'Manchete de centro', kind: 'repercussao' }];
  assert.equal(jornalista('saas', CARTAS, MENTIRA)(v, s), false);
  s.feed[0].kind = 'headline';
  assert.equal(jornalista('saas', CARTAS, MENTIRA)(v, s), true);
});

test('marcaRepercussoes rotula no feed só as manchetes de compra', () => {
  const E = marcaRepercussoes(Engine, CONTENT);
  const r = simulate({ Engine: E, CONTENT, policy: () => true, clicksPerSecond: 3, seed: 1, maxSeconds: 1500 });
  const compra = new Set(CONTENT.headlines.filter(h => h.trigger).map(h => h.text));
  const manchetes = r.state.feed.filter(f => f.kind === 'headline' || f.kind === 'repercussao');
  assert.ok(manchetes.some(f => f.kind === 'repercussao') && manchetes.some(f => f.kind === 'headline'));
  for (const f of manchetes) assert.equal(f.kind === 'repercussao', compra.has(f.text), f.text);
});

// O bot recebe cartas e estado que explodem se alguém olhar os eixos ou a trajetória: ele joga a partida
// inteira só com o que está na tela.
test('o bot do jornal nunca olha os eixos', () => {
  const cego = o => new Proxy(o, { get: (t, k) => { if (k === 'axes' || k === 'trajectory') throw new Error(`leu ${String(k)}`); return t[k]; } });
  for (const alvo of ['saas', 'solarpunk']) {
    const p = jornalista(alvo, CARTAS, JORNAL);
    const r = simulate({ Engine, CONTENT, policy: (u, s) => p(cego(u), cego(s)), clicksPerSecond: 3, seed: 1, maxSeconds: 10800 });
    assert.ok(r.ending, `${alvo}: terminou`);
  }
});

const joga = (alvo, seed, opcoes, Motor = Engine) =>
  simulate({ Engine: Motor, CONTENT, policy: jornalista(alvo, CARTAS, JORNAL, opcoes), clicksPerSecond: 3, seed, maxSeconds: 10800 }).ending;

// O jornal de hoje já é bússola para quem espera a poeira da compra baixar: o SaaS, que lendo só as cartas
// não sai nunca, sai em cerca de metade das partidas.
test('lendo cartas e jornal, quem mira o SaaS chega lá em pelo menos 2 de 5 partidas', () => {
  const finais = [1, 2, 3, 4, 5].map(seed => joga('saas', seed));
  assert.ok(finais.filter(f => f === 'saas').length >= 2, finais.join(', '));
});

// Se o feed marcasse as manchetes de compra, um leitor cauteloso chegaria ao SaaS quase sempre.
test('com as repercussões marcadas no jornal, quem mira o SaaS chega lá em pelo menos 4 de 5 partidas', () => {
  const E = marcaRepercussoes(Engine, CONTENT);
  const finais = [1, 2, 3, 4, 5].map(seed => joga('saas', seed, { esperaAposCompra: 0, minConf: 2, concordam: 2 }, E));
  assert.ok(finais.filter(f => f === 'saas').length >= 4, finais.join(', '));
});

for (const alvo of ['solarpunk', 'tecnofeudal', 'maquinas', 'deriva'])
  test(`ler o jornal não atrapalha quem mira ${alvo}: chega lá em pelo menos 4 de 5 partidas`, () => {
    const finais = [1, 2, 3, 4, 5].map(seed => joga(alvo, seed));
    assert.ok(finais.filter(f => f === alvo).length >= 4, finais.join(', '));
  });
