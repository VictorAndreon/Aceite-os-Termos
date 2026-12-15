// Relatório dos bots: cada um joga a partida inteira no motor do jogo (sem interface), em 5 seeds e
// 2 velocidades de clique, e a tabela mostra onde cada estilo de jogador termina.
//   node tools/bots.mjs            → tabela dos bots
//   node tools/bots.mjs --cartas   → como o leitor cego leu cada carta, comparado com os eixos de verdade
//   node tools/bots.mjs --jornal   → como o leitor cego leu o jornal, comparado com o mundo em que cada manchete sai
import { readFileSync, existsSync } from 'node:fs';
import { load } from '../tests/load.mjs';
import { simulate, POLICIES, leitor, jornalista, marcaRepercussoes, ALVOS } from '../tests/sim.mjs';

const { Engine, CONTENT: C } = load();
const ler = f => JSON.parse(readFileSync(new URL(`../tests/${f}`, import.meta.url), 'utf8'));
const LEITURA = ler('leitura-cega.json').cartas;
const JORNAL = existsSync(new URL('../tests/leitura-jornal.json', import.meta.url)) ? ler('leitura-jornal.json').manchetes : null;
const NOME = { solarpunk: 'Solarpunk', tecnofeudal: 'Tecnofeudal', maquinas: 'Máquinas', deriva: 'Deriva', saas: 'SaaS', desligamento: 'Desligamento' };

// Cada bot é uma fábrica: o do jornal tem memória e precisa nascer de novo a cada partida. O terceiro item,
// quando há, troca o motor: marcaRepercussoes simula um jornal que rotula as manchetes de compra.
const CAUTELA = { esperaAposCompra: 0, minConf: 2, concordam: 2 };
const BOTS = [
  ['Só lucro', () => POLICIES.greedy],
  ['Sempre a 1ª opção', () => POLICIES.tudo],
  ['Sempre a mais barata', () => POLICIES.barato],
  ['Deixa tudo esperando', () => POLICIES.neutral],
  ...Object.keys(ALVOS).map(a => [`Lê cartas → ${NOME[a]}`, () => leitor(a, LEITURA)]),
  ...(JORNAL ? [
    ...Object.keys(ALVOS).map(a => [`Lê cartas e jornal → ${NOME[a]}`, () => jornalista(a, LEITURA, JORNAL)]),
    ['Lê o jornal sem esperar → SaaS', () => jornalista('saas', LEITURA, JORNAL, { esperaAposCompra: 0 })],
    ...Object.keys(ALVOS).map(a => [`Repercussão marcada → ${NOME[a]}`, () => jornalista(a, LEITURA, JORNAL, CAUTELA), marcaRepercussoes]),
  ] : []),
  ...['solarpunk', 'tecnofeudal', 'deriva', 'saas', 'desligamento'].map(a => [`Cola os eixos → ${NOME[a]}`, () => POLICIES[a]]),
];

function joga(fabrica, envolve) {
  const M = envolve ? envolve(Engine, C) : Engine;
  const runs = [];
  for (const cps of [1, 3]) for (let seed = 1; seed <= 5; seed++) {
    const vistas = new Set(); let manchetes = 0, reprises = 0;
    const E = { ...M, tick: (...a) => {
      const ev = M.tick(...a);
      for (const e of ev) if (e.type === 'headline') { manchetes++; if (vistas.has(e.text)) reprises++; vistas.add(e.text); }
      return ev;
    } };
    const r = simulate({ Engine: E, CONTENT: C, policy: fabrica(), clicksPerSecond: cps, seed, maxSeconds: 10800 });
    runs.push({ ...r, tally: Engine.decisionTally(r.state, C), manchetes, reprises });
  }
  return runs;
}

function tabela() {
  const linhas = [['Bot', 'Onde terminou (10 partidas)', 'Tempo', 'Decisões', 'Reprises']];
  for (const [nome, fabrica, envolve] of BOTS) {
    const runs = joga(fabrica, envolve);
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
  console.log('\n5 seeds × 1 e 3 cliques/s. Tempo, decisões respondidas/que apareceram e reprises do jornal são médias.');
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

// Onde cada manchete sai de verdade: as sorteadas têm mundo marcado no código ('any' sai em qualquer um,
// 'saas' é o centro); as de compra saem 30 a 120 s depois de uma carta; incidentes saem em qualquer mundo.
function jornal() {
  if (!JORNAL) return console.log('Sem tests/leitura-jornal.json: rode o leitor cego do jornal (tools/leitor-cego.mjs).');
  const real = id => {
    const h = C.headlines.find(x => x.id === id);
    if (!h) return 'incidente';
    if (h.trigger) return 'compra';
    return { any: 'qualquer', saas: 'centro' }[h.quadrant] ?? h.quadrant;
  };
  const linhas = ['deriva', 'maquinas', 'solarpunk', 'tecnofeudal', 'centro', 'qualquer', 'compra', 'incidente'];
  const colunas = ['deriva', 'maquinas', 'solarpunk', 'tecnofeudal', 'centro', 'qualquer'];
  const m = Object.fromEntries(linhas.map(l => [l, Object.fromEntries(colunas.map(c => [c, 0]))]));
  for (const [id, l] of Object.entries(JORNAL)) m[real(id)][l.mundo]++;
  console.log(`${'sai em \\ lido como'.padEnd(20)}${colunas.map(c => c.padStart(12)).join('')}${'acerto'.padStart(9)}`);
  for (const l of linhas) {
    const tot = colunas.reduce((t, c) => t + m[l][c], 0);
    const certo = colunas.includes(l) ? `${Math.round(100 * m[l][l] / tot)}%` : '';
    console.log(`${l.padEnd(20)}${colunas.map(c => String(m[l][c] || '·').padStart(12)).join('')}${certo.padStart(9)}`);
  }
  console.log('\nManchetes de um mundo lidas como de outro mundo:');
  for (const [id, l] of Object.entries(JORNAL)) {
    const r = real(id);
    if (colunas.includes(r) && r !== 'qualquer' && l.mundo !== r && l.mundo !== 'qualquer')
      console.log(`- sai em ${r}, lida como ${l.mundo} (${l.confianca}): ${l.texto}`);
  }
}

if (process.argv.includes('--cartas')) cartas(); else if (process.argv.includes('--jornal')) jornal(); else tabela();
