// Relatório dos bots: cada um joga a partida inteira no motor do jogo (sem interface), em 5 seeds e
// 2 velocidades de clique, e a tabela mostra onde cada estilo de jogador termina.
//   node tools/bots.mjs            → tabela dos bots
//   node tools/bots.mjs --cartas   → como o leitor cego leu cada carta, comparado com os eixos de verdade
import { readFileSync } from 'node:fs';
import { load } from '../tests/load.mjs';
import { simulate, POLICIES, leitor, ALVOS } from '../tests/sim.mjs';

const { Engine, CONTENT: C } = load();
const LEITURA = JSON.parse(readFileSync(new URL('../tests/leitura-cega.json', import.meta.url), 'utf8')).cartas;
const NOME = { solarpunk: 'Solarpunk', tecnofeudal: 'Tecnofeudal', maquinas: 'Máquinas', deriva: 'Deriva', saas: 'SaaS', desligamento: 'Desligamento' };

const BOTS = [
  ['Só lucro', POLICIES.greedy, 'compra o que dá mais dinheiro, pula o que corta receita'],
  ['Compra tudo', POLICIES.tudo, 'aceita tudo que aparece, sem ler'],
  ['Não compra decisões', POLICIES.neutral, 'só pesquisa e infraestrutura'],
  ...Object.keys(ALVOS).map(a => [`Leitor → ${NOME[a]}`, leitor(a, LEITURA), 'decide só pela leitura cega do texto']),
  ...['solarpunk', 'tecnofeudal', 'deriva', 'saas', 'desligamento'].map(a => [`Cola os eixos → ${NOME[a]}`, POLICIES[a], 'referência: vê os eixos escondidos']),
];

function joga(policy) {
  const runs = [];
  for (const cps of [1, 3]) for (let seed = 1; seed <= 5; seed++) {
    const vistas = new Set(); let manchetes = 0, reprises = 0;
    const E = { ...Engine, tick: (...a) => {
      const ev = Engine.tick(...a);
      for (const e of ev) if (e.type === 'headline') { manchetes++; if (vistas.has(e.text)) reprises++; vistas.add(e.text); }
      return ev;
    } };
    const r = simulate({ Engine: E, CONTENT: C, policy, clicksPerSecond: cps, seed, maxSeconds: 10800 });
    runs.push({ ...r, tally: Engine.decisionTally(r.state, C), manchetes, reprises });
  }
  return runs;
}

function tabela() {
  const linhas = [['Bot', 'Onde terminou (10 partidas)', 'Tempo', 'Decisões', 'Reprises']];
  for (const [nome, policy] of BOTS) {
    const runs = joga(policy);
    const finais = {};
    for (const r of runs) { const k = NOME[r.ending] ?? 'sem final em 3 h'; finais[k] = (finais[k] ?? 0) + 1; }
    const media = f => runs.reduce((t, r) => t + f(r), 0) / runs.length;
    linhas.push([
      nome,
      Object.entries(finais).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '),
      `${Math.round(media(r => r.seconds) / 60)} min`,
      `${Math.round(media(r => r.tally.accepted))}/${Math.round(media(r => r.tally.offered))}`,
      `${Math.round(100 * media(r => r.reprises / Math.max(1, r.manchetes)))}%`,
    ]);
  }
  const larg = linhas[0].map((_, i) => Math.max(...linhas.map(l => l[i].length)));
  for (const [i, l] of linhas.entries()) {
    console.log(l.map((c, j) => c.padEnd(larg[j])).join('  '));
    if (i === 0) console.log(larg.map(w => '─'.repeat(w)).join('  '));
  }
  console.log('\n5 seeds × 1 e 3 cliques/s. Tempo, decisões aceitas/que apareceram e reprises do jornal são médias.');
}

function cartas() {
  const sg = Math.sign; const conta = { controle: {}, autonomia: {} };
  console.log('Carta                                     real (ctrl, auto)  leitura  conf  controle      autonomia');
  for (const u of C.upgrades.filter(x => LEITURA[x.id])) {
    const l = LEITURA[u.id]; const res = {};
    for (const [k, ax] of [['controle', 'control'], ['autonomia', 'autonomy']]) {
      const e = sg(l[k]), r = sg(u.axes[ax]);
      res[k] = e === r ? (r ? 'certo' : '—') : e && r ? 'INVERTIDO' : e ? 'viu demais' : 'não viu';
      conta[k][res[k]] = (conta[k][res[k]] ?? 0) + 1;
    }
    console.log(`${u.name.slice(0, 40).padEnd(42)}(${String(u.axes.control).padStart(3)}, ${String(u.axes.autonomy).padStart(3)})        (${String(l.controle).padStart(2)}, ${String(l.autonomia).padStart(2)})    ${l.confianca}    ${res.controle.padEnd(12)}  ${res.autonomia}`);
  }
  for (const k of ['controle', 'autonomia'])
    console.log(`\n${k}: ${Object.entries(conta[k]).map(([r, n]) => `${n} ${r}`).join(', ')}`);
  console.log('\nInvertidas (o leitor apostou no lado errado):');
  for (const u of C.upgrades.filter(x => LEITURA[x.id])) {
    const l = LEITURA[u.id];
    const inv = [['controle', 'control'], ['autonomia', 'autonomy']].filter(([k, ax]) => sg(l[k]) && sg(u.axes[ax]) && sg(l[k]) !== sg(u.axes[ax]));
    if (inv.length) console.log(`- ${u.name} (${inv.map(([k]) => k).join(' e ')}): "${l.motivo}"`);
  }
}

if (process.argv.includes('--cartas')) cartas(); else tabela();
