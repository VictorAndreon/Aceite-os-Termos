// Joga partidas com um bot usando a engine real do jogo, para tirar números, feed e trajetórias plausíveis.
import fs from 'node:fs'; import vm from 'node:vm';
// Uso: node sim.mjs caminho/para/aceite-os-termos/index.html  → grava sim.json ao lado
const html = fs.readFileSync(process.argv[2] ?? 'index.html', 'utf8');
const ctx = {}; ctx.globalThis = ctx; vm.createContext(ctx);
for (const id of ['content', 'engine']) vm.runInContext(html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))[1], ctx);
const E = ctx.Engine, C = ctx.CONTENT;
const T = { solarpunk: [-1, -1], tecnofeudal: [1, -1], maquinas: [1, 1], deriva: [-1, 1], saas: [0, 0], desligamento: [0, 0] };

function play(target, seed, snaps, cps = 4) {
  const eraAt = {}; const s = E.newState(C), rng = E.makeRng(seed), [tc, ta] = T[target], out = {};
  const wanted = u => {
    if (u.ending === 'auto') return target !== 'desligamento' && s.era === 5 && E.availableUpgrades(s, C).filter(x => x.era === 5 && x.id !== u.id && want0(x)).length === 0;
    if (u.shutdown) return target === 'desligamento' && s.time > 900;
    return want0(u);
  };
  const want0 = u => {
    if (u.shutdown || u.ending) return false;
    const { control: c, autonomy: a } = u.axes;
    if (!c && !a) return true;
    if (target === 'saas' || target === 'desligamento') {
      const nc = s.axes.control + c, na = s.axes.autonomy + a;
      return Math.max(Math.abs(nc), Math.abs(na)) < 11;
    }
    return c * tc >= 0 && a * ta >= 0 && c * tc + a * ta > 0;
  };
  for (let step = 0; step < 20000 && !s.ending; step++) {
    for (let k = 0; k < cps; k++) E.click(s, C);
    E.tick(s, C, 1, rng);
    eraAt[s.era] ??= s.time;
    for (const sn of snaps) if (!out[sn.name] && sn.when(s, s.time - eraAt[s.era])) out[sn.name] = JSON.parse(JSON.stringify(s));
    const ups = E.availableUpgrades(s, C).filter(wanted);
    if (ups.length && s.money >= ups[0].cost) { E.buyUpgrade(s, C, ups[0].id); continue; }
    const reserve = ups.length ? ups[0].cost * 0.6 : 0;
    for (let n = 0; n < 50; n++) {
      const gs = E.visibleGenerators(s, C).map(g => ({ g, cost: E.generatorCost(s, g) })).filter(x => x.cost <= s.money - reserve);
      if (!gs.length) break;
      gs.sort((a, b) => b.g.baseRate / b.cost - a.g.baseRate / a.cost);
      E.buyGenerator(s, C, gs[0].g.id);
    }
  }
  out.final = JSON.parse(JSON.stringify(s));
  return out;
}

const view = s => {
  const era = C.eras[s.era - 1], next = C.eras[s.era], pps = E.productionPerSecond(s, C);
  const num = n => (n < 100 ? String(Math.round(n * 10) / 10).replace('.', ',') : E.formatMoney(n));
  const ups = E.availableUpgrades(s, C);
  const pct = m => `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`;
  const eff = u => { const f = u.effects ?? {}; return [f.prodMult && f.prodMult !== 1 ? `${pct(f.prodMult)} receita` : '', f.clickMult && f.clickMult !== 1 ? `${pct(f.clickMult)} por clique` : '', f.capacity ? `+${E.formatParams(f.capacity)} parâmetros` : '', u.ending === 'auto' ? 'Encerra a partida' : u.ending ? 'Encerra a SYN' : ''].filter(Boolean).join(' · '); };
  const card = u => ({ id: u.id, name: u.name, desc: u.desc, effect: eff(u), cost: '$ ' + E.formatMoney(u.cost), disabled: s.money < u.cost, grave: !!u.shutdown, final: u.ending === 'auto' });
  const label = { headline: 'Manchete', incident: 'Incidente', era: 'Nova era' };
  return {
    era: s.era, accent: era.accent, eraName: `Era ${era.id} de 5: ${era.name}`, eraTag: era.tagline,
    money: '$ ' + E.formatMoney(s.money), rate: `$ ${num(pps)}/s`,
    capacity: `${E.formatParams(s.capacity)} parâmetros` + (next ? ` · próxima era em ${E.formatParams(next.capacityToUnlock)}` : ''),
    hint: `Cada resposta rende $ ${num(E.clickValue(s, C))}`, dateline: `Edição contínua · ${Math.floor(s.time / 60)} min desde a fundação`,
    now: ups.filter(u => u.era === s.era).map(card), old: ups.filter(u => u.era < s.era).map(card),
    gens: E.visibleGenerators(s, C).map(g => ({ id: g.id, name: g.name, desc: g.desc, count: s.generators[g.id] ?? 0, cost: '$ ' + E.formatMoney(E.generatorCost(s, g)), rate: `+${num(E.generatorRate(s, C, g))}/s cada.`, disabled: s.money < E.generatorCost(s, g) })),
    feed: s.feed.slice(0, 12).map(it => ({ kind: it.kind, when: `${label[it.kind]} · ${Math.floor(it.t / 60)} min`, text: it.text })),
    axes: s.axes, ending: s.ending,
  };
};
const DIRS = u => [u.axes.control > 0 ? 'centralizou' : u.axes.control < 0 ? 'descentralizou' : '', u.axes.autonomy > 0 ? 'deu autonomia' : u.axes.autonomy < 0 ? 'pôs rédea' : ''].filter(Boolean).join(' e ');
const endView = s => {
  const inf = E.topInfluences(s, C, 5);
  const bought = C.upgrades.filter(u => s.upgrades[u.id]).reduce((t, u) => t + u.axes.autonomy, 0);
  const drift = Math.round(s.axes.autonomy - bought);
  const items = inf.map(({ upgrade: u }) => ({ name: u.name, dir: DIRS(u) }));
  if (s.axes.autonomy > 0 && drift >= 10) items.push({ name: 'A deriva natural', dir: 'a SYN ganhou autonomia sozinha enquanto crescia, sem ninguém comprar nada' });
  return { ending: s.ending, title: C.endings[s.ending].title, text: C.endings[s.ending].text, traj: s.trajectory.map(p => [p.control, p.autonomy]), items, axes: s.axes, min: Math.floor(s.time / 60) };
};

const R = {};
const fresh = E.newState(C); R.inicio = view(fresh);
const a = play('solarpunk', 11, [
  { name: 'era3', when: (s, dt) => s.era === 3 && dt >= 150 },
]);
R.era3 = view(a.era3);
for (const [i, e] of [[1, 'era1'], [2, 'era2'], [4, 'era4'], [5, 'era5']]) {
  const r = play('maquinas', 40 + i, [{ name: e, when: (s, dt) => s.era === i && (i === 1 ? s.time > 150 : dt >= 60) }]);
  R[e] = view(r[e]);
}
const d = play('desligamento', 7, [
  { name: 'loja', when: s => s.era === 4 && s.upgrades.sd_plano && !s.upgrades.sd_desativa },
  { name: 'loja5', when: s => s.era === 5 },
]);
R.loja = view(d.loja ?? d.final); R.loja5 = view(d.loja5 ?? d.final);
R.endings = {};
for (const [t, seed] of [['solarpunk', 11], ['tecnofeudal', 12], ['maquinas', 13], ['deriva', 14], ['saas', 15], ['desligamento', 7]]) {
  let r = t === 'desligamento' ? d : play(t, seed, []);
  for (const cps of [8, 15, 30, 60]) if (r.final.ending !== t) r = play(t, seed, [], cps);
  R.endings[t] = endView(r.final);
  console.log(t, '->', r.final.ending, r.final.axes, Math.floor(r.final.time / 60) + 'min', R.endings[t].items.length);
}
fs.writeFileSync(new URL('./sim.json', import.meta.url), JSON.stringify(R, null, 1));
for (const k of ['inicio', 'era3', 'loja', 'loja5']) console.log(k, R[k].money, R[k].rate, R[k].capacity, R[k].hint, R[k].now.length, R[k].old.length, R[k].feed.length);
