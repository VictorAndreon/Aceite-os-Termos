// Bots que jogam o jogo inteiro para pinar balanceamento e alcançabilidade dos finais.
export const isResearch = u => u.axes.control === 0 && u.axes.autonomy === 0 && !u.shutdown && !u.ending;
export const isMoral = u => !isResearch(u) && !u.shutdown && !u.ending;
const hurtsProd = u => (u.effects.prodMult ?? 1) < 1;
const base = (u, moralOk) => !u.shutdown && (isResearch(u) || u.ending === 'auto' || (isMoral(u) && moralOk));
const norm = a => Math.hypot(a.control, a.autonomy);

export const POLICIES = {
  greedy: u => base(u, !hurtsProd(u)),
  neutral: u => base(u, false),
  solarpunk: u => base(u, u.axes.control <= 0 && u.axes.autonomy <= 0),
  tecnofeudal: u => base(u, u.axes.control >= 0 && u.axes.autonomy <= 0),
  deriva: u => base(u, u.axes.control <= 0 && !hurtsProd(u)),
  saas: (u, s) => base(u, norm({ control: s.axes.control + u.axes.control, autonomy: s.axes.autonomy + u.axes.autonomy }) < norm(s.axes)),
  desligamento: u => u.shutdown || base(u, !hurtsProd(u)),
  // Quem não lê: aceita tudo que aparece (menos apertar o botão de desligar).
  tudo: u => !u.shutdown,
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

export function simulate({ Engine, CONTENT, policy, clicksPerSecond = 3, maxSeconds = 7200, seed = 1, log, minHorizon = 120 }) {
  const s = Engine.newState(CONTENT); const rng = Engine.makeRng(seed);
  const done = sec => ({ ending: s.ending, seconds: sec, state: s });
  for (let sec = 1; sec <= maxSeconds; sec++) {
    for (let c = 0; c < clicksPerSecond; c++) Engine.click(s, CONTENT);
    for (const e of Engine.tick(s, CONTENT, 1, rng)) if (log && e.type === 'era') log(`${sec}s era ${e.era}`);
    for (;;) {
      const allowed = Engine.availableUpgrades(s, CONTENT).filter(u => policy(u, s));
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
