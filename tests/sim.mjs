// Bots que jogam o jogo inteiro para pinar balanceamento e alcançabilidade dos finais.
export const isResearch = u => u.axes.control === 0 && u.axes.autonomy === 0 && !u.shutdown && !u.ending;
export const isMoral = u => !isResearch(u) && !u.shutdown && !u.ending;
const hurtsProd = u => (u.effects.prodMult ?? 1) < 1;
const base = (u, moralOk) => !u.shutdown && (isResearch(u) || u.ending === 'auto' || (isMoral(u) && moralOk));
const norm = a => Math.hypot(a.control, a.autonomy);
// Dilemas: cada decisão é uma opção de um dilema; escolher uma descarta as outras (o motor cuida disso).
const dilemaDe = (C, u) => (C?.dilemmas ?? []).find(d => d.options.includes(u.id));
const lucro = u => (u.effects.prodMult ?? 1) * (u.effects.clickMult ?? 1);
// Só lucro: no dilema, a opção que mais rende; no empate, a que dá parâmetros, depois a mais barata.
const maisLucrativa = (C, u) => {
  const d = dilemaDe(C, u);
  if (!d) return true;
  const [melhor] = d.options.map(id => C.upgrades.find(x => x.id === id))
    .sort((a, b) => lucro(b) - lucro(a) || (b.effects.capacity ?? 0) - (a.effects.capacity ?? 0) || a.cost - b.cost);
  return melhor.id === u.id;
};

export const POLICIES = {
  greedy: (u, s, C) => base(u, !hurtsProd(u) && maisLucrativa(C, u)),
  neutral: u => base(u, false),
  solarpunk: u => base(u, u.axes.control <= 0 && u.axes.autonomy <= 0),
  tecnofeudal: u => base(u, u.axes.control >= 0 && u.axes.autonomy <= 0),
  deriva: u => base(u, u.axes.control <= 0 && !hurtsProd(u)),
  saas: (u, s) => base(u, norm({ control: s.axes.control + u.axes.control, autonomy: s.axes.autonomy + u.axes.autonomy }) < norm(s.axes)),
  desligamento: (u, s, C) => u.shutdown || base(u, !hurtsProd(u) && maisLucrativa(C, u)),
  // Quem não lê: responde todo dilema com a primeira opção da janela (e não aperta o botão de desligar).
  tudo: (u, s, C) => !u.shutdown && (dilemaDe(C, u)?.options[0] ?? u.id) === u.id,
  // Quem não lê e vai no preço: responde todo dilema com a opção mais barata.
  barato: u => !u.shutdown,
};

// Bots leitores: decidem só pelo que o jogador vê, pela leitura cega das cartas (tests/leitura-cega.json),
// nunca pelos eixos. Compram o que a leitura diz que não atrapalha o alvo; no SaaS, só o que pareceu neutro.
// Carta que só dá parâmetros é o mal menor: sem ela não se sobe de era. Compram se a leitura for no máximo
// um pouco contra o alvo, ou se for chute; quem recusa toda pesquisa "um pouco contra" trava na era 2.
export const ALVOS = { solarpunk: [-1, -1], tecnofeudal: [1, -1], maquinas: [1, 1], deriva: [-1, 1], saas: [0, 0] };
const coerente = (l, [tc, ta]) => (tc === 0 && ta === 0
  ? l.controle === 0 && l.autonomia === 0
  : l.controle * tc >= 0 && l.autonomia * ta >= 0);
const contra = (l, [tc, ta]) => (tc === 0 && ta === 0
  ? Math.abs(l.controle) + Math.abs(l.autonomia)
  : Math.max(0, -l.controle * tc) + Math.max(0, -l.autonomia * ta));
const soParametros = u => !u.effects.prodMult && !u.effects.clickMult && !!u.effects.capacity;
export const leitor = (alvo, leitura) => u => !u.shutdown && (u.ending === 'auto'
  || coerente(leitura[u.id], ALVOS[alvo])
  || (soParametros(u) && (contra(leitura[u.id], ALVOS[alvo]) <= 1 || leitura[u.id].confianca === 1)));

// Bot que lê cartas e jornal. As cartas, pela leitura cega delas; o jornal, pela leitura cega das manchetes
// (tests/leitura-jornal.json), e só das que estão no feed, como o jogador. O jornal é a bússola:
// - só lança a v∞ quando as últimas manchetes que dizem algo apontam para o alvo, ou quando perde a paciência;
// - mirando o SaaS, quando o jornal diz que o mundo saiu do centro, compra a carta que parece puxar de volta
//   e espera uma manchete nova antes de corrigir outra vez.
// A manchete de uma compra sai 30 a 120 s depois dela e fala da carta, não de onde o mundo está. Sem
// rótulo, ela parece pista; por isso o bot só acredita no que sai `esperaAposCompra` segundos depois da
// última compra, e ignora o que o feed marca como repercussão (ver marcaRepercussoes).
// `minConf` e `concordam` deixam o bot mais cauteloso: só conta manchete lida com essa confiança, e só
// acredita num mundo que aparece em pelo menos `concordam` das últimas `janela` manchetes.
// Tem memória (quando comprou, quando corrigiu, desde quando espera): crie um por partida.
const MUNDO = { deriva: [-1, 1], maquinas: [1, 1], solarpunk: [-1, -1], tecnofeudal: [1, -1], centro: [0, 0] };
export function jornalista(alvo, cartas, jornal,
  { janela = 3, paciencia = 1800, esperaAposCompra = 120, minConf = 1, concordam = 1 } = {}) {
  const porTexto = new Map(Object.values(jornal).map(m => [m.texto, m]));
  const base = leitor(alvo, cartas);
  const meta = alvo === 'saas' ? 'centro' : alvo;
  const correcoes = new Set();
  let corrigiuEm = -Infinity, comprouEm = -Infinity, compras = 0, esperaDesde = null;
  // Vence o mundo com mais confiança somada; no empate, o da manchete mais recente.
  const bussola = s => {
    const desde = Math.max(corrigiuEm, esperaAposCompra ? comprouEm + esperaAposCompra : -Infinity);
    const votos = {}, vezes = {};
    let n = 0;
    for (const f of s.feed) {
      if (f.t <= desde || n === janela) break;
      const m = f.kind === 'repercussao' ? null : porTexto.get(f.text);
      if (m && MUNDO[m.mundo] && m.confianca >= minConf) {
        votos[m.mundo] = (votos[m.mundo] ?? 0) + m.confianca; vezes[m.mundo] = (vezes[m.mundo] ?? 0) + 1; n++;
      }
    }
    const [mundo] = Object.entries(votos).sort((a, b) => b[1] - a[1])[0] ?? [];
    return mundo && vezes[mundo] >= concordam ? { mundo, vetor: MUNDO[mundo] } : null;
  };
  return (u, s) => {
    if (u.shutdown) return false;
    const n = Object.keys(s.upgrades).length;
    if (n !== compras) { compras = n; comprouEm = s.time; }
    for (const id of correcoes) if (s.upgrades[id]) { corrigiuEm = s.time; correcoes.delete(id); }
    if (u.ending === 'auto') {
      esperaDesde ??= s.time;
      return bussola(s)?.mundo === meta || s.time - esperaDesde >= paciencia;
    }
    if (base(u, s)) return true;
    if (alvo !== 'saas') return false;
    const b = bussola(s);
    if (!b || b.mundo === 'centro') return false;
    const l = cartas[u.id];
    const puxa = [l.controle * b.vetor[0], l.autonomia * b.vetor[1]];
    const ok = puxa.every(x => x <= 0) && puxa.some(x => x < 0);
    if (ok) correcoes.add(u.id);
    return ok;
  };
}

// Simula um jornal que marca as manchetes de compra como "repercussão" (no jogo de hoje, saem como
// manchete comum). Só para medir a ideia: o motor do jogo não muda.
export function marcaRepercussoes(Engine, CONTENT) {
  const deCompra = new Set(CONTENT.headlines.filter(h => h.trigger).map(h => h.text));
  return { ...Engine, tick: (s, ...r) => {
    const ev = Engine.tick(s, ...r);
    for (const f of s.feed) if (f.kind === 'headline' && deCompra.has(f.text)) f.kind = 'repercussao';
    return ev;
  } };
}

export function simulate({ Engine, CONTENT, policy, clicksPerSecond = 3, maxSeconds = 7200, seed = 1, log, minHorizon = 120 }) {
  const s = Engine.newState(CONTENT); const rng = Engine.makeRng(seed);
  const done = sec => ({ ending: s.ending, seconds: sec, state: s });
  for (let sec = 1; sec <= maxSeconds; sec++) {
    for (let c = 0; c < clicksPerSecond; c++) Engine.click(s, CONTENT);
    for (const e of Engine.tick(s, CONTENT, 1, rng)) if (log && e.type === 'era') log(`${sec}s era ${e.era}`);
    for (;;) {
      const allowed = Engine.availableUpgrades(s, CONTENT).filter(u => policy(u, s, CONTENT));
      // desligamento: cadeia de shutdown tem prioridade sobre o resto
      const up = allowed.find(u => u.shutdown) ?? allowed[0];
      if (up && s.money >= up.cost) {
        Engine.buyUpgrade(s, CONTENT, up.id);
        if (log) log(`${sec}s buy ${up.id}`);
        if (s.ending) return done(sec);
        continue;
      }
      // compra o gerador de menor payback se ele se paga antes de o upgrade pendente ficar acessível
      const pps = Engine.productionPerSecond(s, CONTENT) + clicksPerSecond * Engine.clickValue(s, CONTENT);
      const mult = Engine.productionPerSecond(s, CONTENT) / Math.max(1e-9, CONTENT.generators.reduce((t, g) => t + g.baseRate * (s.generators[g.id] ?? 0), 0)) || 1;
      const wait = up ? (up.cost - s.money) / Math.max(pps, 1e-9) : Infinity;
      const best = Engine.visibleGenerators(s, CONTENT)
        .map(g => ({ g, cost: Engine.generatorCost(s, g), payback: Engine.generatorCost(s, g) / (g.baseRate * mult) }))
        .filter(x => s.money >= x.cost && x.payback <= Math.max(wait, minHorizon))
        .sort((a, b) => a.payback - b.payback)[0];
      if (best) {
        Engine.buyGenerator(s, CONTENT, best.g.id);
        continue;
      }
      break;
    }
  }
  return done(maxSeconds);
}
