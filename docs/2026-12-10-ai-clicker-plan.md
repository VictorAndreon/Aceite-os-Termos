# Aceito os Termos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um clicker satírico de IA num único `index.html`, em que compras ambíguas movem dois eixos ocultos e levam a um de 6 finais.

**Architecture:** Um arquivo `index.html` com três `<script>` separados por id: `content` (dados puros: eras, geradores, upgrades, manchetes, incidentes, finais), `engine` (funções puras sobre um objeto `state`, sem DOM) e `ui` (DOM, loop, save). Os testes em Node extraem `content` + `engine` do HTML e rodam num `vm` context; a UI é testada com Playwright. A simulação por bots em Node pina o balanceamento e a alcançabilidade dos finais.

**Tech Stack:** HTML/CSS/JS puro; Node 22 (`node --test`, sem npm deps); Playwright pré-instalado (`require('playwright')`).

**Spec:** `/home/user/ai-clicker/docs/2026-12-10-ai-clicker-design.md`

## Global Constraints

- Entregável: **um** arquivo `/home/user/ai-clicker/index.html`, sem build, sem dependências externas (exceto fontes do Google Fonts, permitidas pela CSP do artifact).
- Ordem dos scripts, no fim do `<body>`: `<script id="content">`, `<script id="engine">`, `<script id="ui">`. `content` termina em `globalThis.CONTENT = {...}`; `engine` em `globalThis.Engine = {...}`. Nenhum dos dois toca em `document`/`window`/`localStorage`.
- Todo texto em PT-BR. Tom: humor ácido, sátira de big tech, corporativês.
- Só empresas fictícias. Empresa do jogador: **Synergetix**; produto: **SYN**. Proibido (teste de denylist, case-sensitive, `\b`): `OpenAI, Google, Meta, Microsoft, Amazon, Apple, Nvidia, NVIDIA, Anthropic, Claude, ChatGPT, Gemini, Tesla, xAI, Grok, Musk, Zuckerberg, Altman, Bezos, Facebook, Instagram, TikTok, Twitter`.
- Descrições de upgrade nunca mencionam eixos nem moralizam: proibido `do bem`, `do mal`, `herói`, `vilão` (teste, case-insensitive). Descrição e manchete ≤ 140 caracteres.
- Constantes do engine (exportadas em `Engine.K`): `COST_GROWTH=1.15`, `AXIS_LIMIT=100`, `CENTER_RADIUS=15`, `DRIFT_BASE=0.0015`, `CLICK_PPS_SHARE=0.05`, `HEADLINE_DELAYS=[30,75,120]`, `HEADLINE_GAP=[15,25]`, `FIRST_HEADLINE_AT=8`, `INCIDENT_INTERVAL=60`, `INCIDENT_CHANCE=0.25`, `TRAJECTORY_INTERVAL=30`, `TRAJECTORY_CAP=400`, `FEED_CAP=40`, `SAVE_VERSION=1`.
- Eras (pinadas): 1 "Script de garagem" (0), 2 "Startup de IA" (1e8), 3 "Big Tech" (1e10), 4 "Infraestrutura planetária" (1e12), 5 "Desfecho" (1e14). `CONTENT.startCapacity = 1e6`.
- IDs de final e títulos (pinados): `solarpunk` "Solarpunk cooperativo", `tecnofeudal` "Tecnofeudalismo", `maquinas` "Era das Máquinas", `deriva` "Deriva", `saas` "Só mais um SaaS", `desligamento` "Desligamento".
- Save: `localStorage`, chave `aceito-os-termos-v1`, sempre dentro de `try/catch` (o frame do artifact pode não ter storage). Proibido `alert`/`confirm`/`prompt` (bloqueados no artifact): diálogos são in-page.
- Rodar testes: `cd /home/user/ai-clicker && node --test tests/`.
- Objetos vindos do `vm` são de outro realm: nos testes compare com `assert.deepEqual` (não `deepStrictEqual`) ou após `JSON.parse(JSON.stringify(x))`.

## Review Focus

1. **Clique perdido por re-render:** o jogador clica rápido num botão de comprar enquanto a lista atualiza. Esperado: todo clique conta (listas não são reconstruídas com `innerHTML` a cada tick). → teste Playwright na Task 6.
2. **Save corrompido ou antigo:** `localStorage` com lixo, versão errada ou campo faltando. Esperado: jogo começa do zero (ou completa defaults) sem quebrar. → `deserialize` na Task 1 + Playwright na Task 6.
3. **Números enormes / inválidos:** 1e18+, incidente com dinheiro zero. Esperado: nada de `NaN`/`Infinity`/negativo na tela. → Tasks 1 e 3.
4. **Ações depois do final:** clicar/comprar com o final na tela. Esperado: tudo no-op. → Task 2.
5. **Feed esgotado:** jogador fica parado 2h numa era. Esperado: manchetes continuam (reciclam), nunca param. → Task 3.

---

## File Structure

- `index.html` — o jogo inteiro (style, markup, 3 scripts).
- `tests/load.mjs` — extrai `content` + `engine` do HTML e devolve `{ CONTENT, Engine }`.
- `tests/fixture.mjs` — conteúdo mínimo e previsível para testar o engine.
- `tests/engine.core.test.mjs` — Task 1. `tests/engine.upgrades.test.mjs` — Task 2. `tests/engine.narrative.test.mjs` — Task 3.
- `tests/sim.mjs` + `tests/balance.test.mjs` — Task 4. `tests/content.test.mjs` — Tasks 4–5.
- `tests/ui.test.mjs` — Task 6.

## Schemas (fonte de verdade para todas as tasks)

```js
CONTENT = {
  startCapacity: 1e6,
  eras: [{ id: 1, name, capacityToUnlock, accent /* cor CSS */, tagline }],
  generators: [{ id, name, desc, era, baseCost, baseRate }],
  upgrades: [{
    id, name, desc, era, cost,
    axes: { control, autonomy },          // deltas; research = {0,0}
    effects: { clickMult?, prodMult?, capacity?, driftMult? },
    requires?: [upgradeId], headlines?: [headlineId],
    shutdown?: true, ending?: 'auto' | 'desligamento'
  }],
  headlines: [{ id, text, eras?: [min,max] /* default [1,5] */, quadrant?: endingId|'any', requires?: [upgradeId], trigger?: true, weight?: number }],
  incidents: [{ id, text, eras?: [min,max], quadrant?, effect: { moneyPct?: number /* ex. -0.1 */, axes?: {control,autonomy} } }],
  endings: { [endingId]: { title, text /* parágrafos separados por \n\n */ } }
}

State = {
  version: 1, money, totalEarned, capacity, era, time,
  generators: { [id]: count }, upgrades: { [id]: true },
  axes: { control, autonomy },
  trajectory: [{ t, control, autonomy }],
  pending: [{ id, at }], seen: { [headlineId]: true },
  feed: [{ t, text, kind: 'headline'|'incident'|'era' }],   // feed[0] = mais nova
  nextHeadlineAt, nextIncidentAt, ending: null | endingId
}

GameEvent = { type: 'headline'|'incident'|'era', text, era? }
```

Definições usadas no plano todo:
- **research**: upgrade com `axes` `{0,0}`, sem `shutdown`, sem `ending`.
- **moral**: upgrade que não é research, nem `shutdown`, nem `ending`.
- **audit**: moral com `axes.autonomy < 0`, `effects.driftMult < 1` e `effects.prodMult < 1`.

---

### Task 1: Esqueleto, loader de teste e economia básica

**Files:**
- Create: `index.html` (esqueleto com os 3 scripts; `content` vazio-mínimo, `ui` vazio)
- Create: `tests/load.mjs`, `tests/fixture.mjs`, `tests/engine.core.test.mjs`

**Interfaces:**
- Produces (em `Engine`): `K`, `makeRng(seed:number) -> () => number` (mulberry32, [0,1)), `newState(content) -> State`, `formatMoney(n) -> string`, `formatParams(n) -> string`, `generatorCost(state, gen) -> number`, `productionPerSecond(state, content) -> number`, `clickValue(state, content) -> number`, `click(state, content) -> number`, `visibleGenerators(state, content) -> Generator[]`, `buyGenerator(state, content, genId) -> boolean`, `serialize(state) -> string`, `deserialize(str, content) -> State | null`.

- [ ] **Step 1: Init git e criar `tests/load.mjs`**

```bash
cd /home/user/ai-clicker && git init -q && mkdir -p tests
```

```js
// tests/load.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
export function load() {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ctx = vm.createContext({});
  for (const id of ['content', 'engine']) {
    const m = html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`));
    if (!m) throw new Error(`script #${id} not found`);
    vm.runInContext(m[1], ctx);
  }
  return { CONTENT: ctx.CONTENT, Engine: ctx.Engine };
}
```

- [ ] **Step 2: Criar `tests/fixture.mjs`** exportando `FIX` no schema acima, com: eras pinadas (Global Constraints); `startCapacity: 1e6`; geradores `g1` (era 1, baseCost 10, baseRate 1) e `g2` (era 2, 100, 10); upgrades:
  - `r1` research era 1, cost 50, effects `{capacity: 2e8}`
  - `m1` era 1, cost 20, axes `{control:10, autonomy:5}`, effects `{prodMult:2}`
  - `a1` era 1, cost 30, axes `{control:0, autonomy:-20}`, effects `{prodMult:0.8, driftMult:0.5}`
  - `c1` era 1, cost 10, requires `['m1']`, axes `{control:-5, autonomy:0}`, effects `{clickMult:3}`, headlines `['h_c1a','h_c1b']`
  - `sd1` era 1, cost 10, `shutdown:true`, effects `{prodMult:0.5}`; `sd2` era 1, cost 10, requires `['sd1']`, `shutdown:true`, `ending:'desligamento'`
  - `fin` era 5, cost 1, `ending:'auto'`
  - headlines: `h1` (any), `h2` (eras [2,2]), `h3` (quadrant `maquinas`), `h4` (requires `['m1']`), `h_c1a`/`h_c1b` (`trigger:true`)
  - incidents: `i1` effect `{moneyPct:-0.5}`; `i2` effect `{axes:{control:150, autonomy:0}}`
  - endings: os 6 ids com títulos pinados e `text: 'x'`.

- [ ] **Step 3: Escrever os testes que falham em `tests/engine.core.test.mjs`**

```js
// newState
const s = Engine.newState(FIX);
assert.equal(s.money, 0); assert.equal(s.capacity, 1e6); assert.equal(s.era, 1);
assert.deepEqual(s.axes, { control: 0, autonomy: 0 });
assert.deepEqual(s.trajectory, [{ t: 0, control: 0, autonomy: 0 }]);
assert.equal(s.nextHeadlineAt, 8); assert.equal(s.nextIncidentAt, 60); assert.equal(s.ending, null);
// formatters
assert.equal(Engine.formatMoney(999), '999');
assert.equal(Engine.formatMoney(12430), '12,4 mil');
assert.equal(Engine.formatMoney(3.5e6), '3,5 mi');
assert.equal(Engine.formatMoney(2e9), '2 bi');
assert.equal(Engine.formatMoney(1e18), '1 qui');           // escala: mil, mi, bi, tri, quatri, qui
assert.doesNotMatch(Engine.formatMoney(1e30), /NaN|Infinity/);   // acima de qui: notação científica (ex. '1e+30')
assert.equal(Engine.formatMoney(NaN), '0'); assert.equal(Engine.formatMoney(-5), '0');
assert.equal(Engine.formatParams(1.25e8), '125M');
assert.equal(Engine.formatParams(7e9), '7B');
assert.equal(Engine.formatParams(1.2e12), '1,2T');
assert.equal(Engine.formatParams(1e15), '1Q');
// custo: Math.ceil(baseCost * 1.15^count)
s.generators.g1 = 2; assert.equal(Engine.generatorCost(s, FIX.generators[0]), 14);
// produção e clique
s.generators.g1 = 3; assert.equal(Engine.productionPerSecond(s, FIX), 3);
assert.equal(Engine.clickValue(s, FIX), 1.15);             // (1 + 0.05*pps) * clickMult
s.upgrades.m1 = true; assert.equal(Engine.productionPerSecond(s, FIX), 6);
// click
const t = Engine.newState(FIX); assert.equal(Engine.click(t, FIX), 1); assert.equal(t.money, 1); assert.equal(t.totalEarned, 1);
// buyGenerator
const b = Engine.newState(FIX);
assert.equal(Engine.buyGenerator(b, FIX, 'g1'), false); assert.equal(b.money, 0);
b.money = 100; assert.equal(Engine.buyGenerator(b, FIX, 'g1'), true);
assert.equal(b.money, 90); assert.equal(b.generators.g1, 1);
assert.equal(Engine.buyGenerator(b, FIX, 'g2'), false);    // era 2 bloqueada
assert.deepEqual(Engine.visibleGenerators(b, FIX).map(g => g.id), ['g1']);
// serialize/deserialize
const r = Engine.deserialize(Engine.serialize(b), FIX); assert.deepEqual(r, JSON.parse(JSON.stringify(b)));
assert.equal(Engine.deserialize('{lixo', FIX), null);
assert.equal(Engine.deserialize(JSON.stringify({ ...b, version: 99 }), FIX), null);
assert.equal(Engine.deserialize(JSON.stringify({ ...b, money: 'NaN' }), FIX), null);
const partial = JSON.parse(Engine.serialize(b)); delete partial.feed;
assert.deepEqual(Engine.deserialize(JSON.stringify(partial), FIX).feed, []);
// rng determinístico
const r1 = Engine.makeRng(1), r2 = Engine.makeRng(1); assert.equal(r1(), r2());
```

- [ ] **Step 4: Rodar e ver falhar** — `node --test tests/` → FAIL (`Engine` undefined).

- [ ] **Step 5: Implementar** as funções da seção Interfaces no `<script id="engine">`. `productionPerSecond` = Σ(baseRate·count) × Π(`prodMult` dos upgrades possuídos). `clickValue` = `(1 + K.CLICK_PPS_SHARE·pps) × Π(clickMult)`. `deserialize`: `JSON.parse` em try/catch → `null`; `version !== 1` → `null`; `money`, `capacity`, `time` não finitos → `null`; campos ausentes vêm de `newState(content)`.

- [ ] **Step 6: Rodar e ver passar** — `node --test tests/` → todos PASS.

- [ ] **Step 7: Commit** — `git add -A && git commit -m "feat: esqueleto do jogo e economia básica do engine"`

---

### Task 2: Upgrades, eixos, eras, deriva e finais

**Files:**
- Modify: `index.html` (`#engine`)
- Create: `tests/engine.upgrades.test.mjs`

**Interfaces:**
- Consumes: Task 1.
- Produces: `availableUpgrades(state, content) -> Upgrade[]` (era ≤ `state.era`, não possuído, `requires` cumprido; NÃO filtra por dinheiro; ordenado por `cost`), `buyUpgrade(state, content, id) -> boolean`, `quadrantOf(axes) -> endingId`, `tick(state, content, dt, rng) -> GameEvent[]`.

- [ ] **Step 1: Escrever os testes que falham**

```js
const never = () => 0.99;
const s = Engine.newState(FIX);
assert.deepEqual(Engine.availableUpgrades(s, FIX).map(u => u.id).sort(), ['a1','m1','r1','sd1']);
s.money = 1000;
assert.equal(Engine.buyUpgrade(s, FIX, 'm1'), true);
assert.equal(s.money, 980); assert.deepEqual(s.axes, { control: 10, autonomy: 5 });
assert.ok(Engine.availableUpgrades(s, FIX).some(u => u.id === 'c1'));   // requires cumprido
assert.equal(Engine.buyUpgrade(s, FIX, 'm1'), false);                  // já possuído
assert.equal(Engine.buyUpgrade(s, FIX, 'fin'), false);                 // era 5
Engine.buyUpgrade(s, FIX, 'r1'); assert.equal(s.capacity, 1e6 + 2e8);
s.axes = { control: 95, autonomy: 0 }; delete s.upgrades.m1;
Engine.buyUpgrade(s, FIX, 'm1'); assert.equal(s.axes.control, 100);    // clamp ±100
// quadrantOf: centro se |c|<15 E |a|<15; senão por sinal, control>=0 é "centralizado", autonomy>=0 é "serve a si"
const q = (c, a) => Engine.quadrantOf({ control: c, autonomy: a });
assert.equal(q(0, 0), 'saas'); assert.equal(q(14, -14), 'saas');
assert.equal(q(-20, -5), 'solarpunk'); assert.equal(q(0, -30), 'tecnofeudal');
assert.equal(q(30, 30), 'maquinas'); assert.equal(q(-30, 30), 'deriva'); assert.equal(q(-5, 20), 'deriva');
// finais
const e = Engine.newState(FIX); e.era = 5; e.money = 10; e.axes = { control: 40, autonomy: 40 };
Engine.buyUpgrade(e, FIX, 'fin'); assert.equal(e.ending, 'maquinas');
const d = Engine.newState(FIX); d.money = 100;
Engine.buyUpgrade(d, FIX, 'sd1'); Engine.buyUpgrade(d, FIX, 'sd2'); assert.equal(d.ending, 'desligamento');
// depois do final: tudo no-op
d.money = 1000; d.generators.g1 = 5;
assert.equal(Engine.click(d, FIX), 0); assert.equal(Engine.buyGenerator(d, FIX, 'g1'), false);
assert.equal(Engine.buyUpgrade(d, FIX, 'r1'), false);
assert.deepEqual(Engine.tick(d, FIX, 10, never), []); assert.equal(d.money, 1000);
// tick: produção, tempo, deriva = DRIFT_BASE * log10(capacity) * Π(driftMult) * dt
// (rng `never` = () => 0.99: nenhum incidente, para o teste continuar válido depois da Task 3)
const k = Engine.newState(FIX); k.generators.g1 = 2;
Engine.tick(k, FIX, 100, never);
assert.equal(k.time, 100); assert.equal(k.money, 200);
assert.ok(Math.abs(k.axes.autonomy - 0.9) < 1e-9);
const k2 = Engine.newState(FIX); k2.upgrades.a1 = true;
Engine.tick(k2, FIX, 100, never); assert.ok(Math.abs(k2.axes.autonomy - 0.45) < 1e-9);
// eras: sobe até a maior alcançada, um evento 'era' por era passada, também no feed
const v = Engine.newState(FIX); v.capacity = 1e12;
const ev = Engine.tick(v, FIX, 0.1, never).filter(x => x.type === 'era');
assert.equal(v.era, 4); assert.deepEqual(ev.map(x => x.era), [2, 3, 4]);
// trajetória amostrada a cada 30s
const tr = Engine.newState(FIX); for (let i = 0; i < 65; i++) Engine.tick(tr, FIX, 1, never);
assert.deepEqual(tr.trajectory.map(p => p.t), [0, 30, 60]);
```

- [ ] **Step 2: Rodar e ver falhar** — `node --test tests/engine.upgrades.test.mjs` → FAIL.

- [ ] **Step 3: Implementar.** `buyUpgrade` aplica custo, marca, soma `capacity`, soma eixos com clamp ±`AXIS_LIMIT`; `ending:'auto'` → `state.ending = quadrantOf(axes)`; `ending:'desligamento'` → `'desligamento'`; ao definir final, empurra ponto final na trajetória. `tick` (se `ending` → `[]`): soma produção, avança tempo, aplica deriva (clamp), checa eras (texto do evento: `` `Nova era: ${era.name}` ``, também vai pro feed com `kind:'era'`), amostra trajetória (`t` = `state.time` atual) quando `Math.floor(time/30) > Math.floor(prevTime/30)`.

- [ ] **Step 4: Rodar e ver passar** — `node --test tests/` → PASS.

- [ ] **Step 5: Commit** — `git commit -am "feat: upgrades, eixos ocultos, eras, deriva e finais"`

---

### Task 3: Manchetes, incidentes e retrospectiva

**Files:**
- Modify: `index.html` (`#engine`)
- Create: `tests/engine.narrative.test.mjs`

**Interfaces:**
- Consumes: Tasks 1–2.
- Produces: `pickHeadline(state, content, rng) -> Headline | null`, `topInfluences(state, content, n=5) -> [{ upgrade, weight }]`; `buyUpgrade` passa a agendar `pending`; `tick` passa a emitir `headline`/`incident`.

- [ ] **Step 1: Escrever os testes que falham**

```js
// agendamento: at = time + HEADLINE_DELAYS[i]
const s = Engine.newState(FIX); s.time = 100; s.money = 100; s.upgrades.m1 = true;
Engine.buyUpgrade(s, FIX, 'c1');
assert.deepEqual(s.pending, [{ id: 'h_c1a', at: 130 }, { id: 'h_c1b', at: 175 }]);
// pendente vencida tem prioridade e sai da fila
s.time = 131; assert.equal(Engine.pickHeadline(s, FIX, Engine.makeRng(1)).id, 'h_c1a');
assert.equal(s.pending.length, 1);
// pool aleatório nunca devolve trigger; respeita era, quadrante, requires
const p = Engine.newState(FIX); const rng = Engine.makeRng(7); const ids = new Set();
for (let i = 0; i < 50; i++) ids.add(Engine.pickHeadline(p, FIX, rng).id);
assert.deepEqual([...ids], ['h1']);                    // era 1, centro, sem m1
// reciclagem: nunca null quando há elegíveis
for (let i = 0; i < 5; i++) assert.ok(Engine.pickHeadline(p, FIX, rng));
// cadência: próxima manchete entre +15 e +25 s; feed[0] é a mais nova, cap 40
const c = Engine.newState(FIX); const r = Engine.makeRng(3); let n = 0;
for (let i = 0; i < 600; i++) n += Engine.tick(c, FIX, 1, r).filter(e => e.type === 'headline').length;
assert.ok(n >= 24 && n <= 41, `headlines: ${n}`);
assert.ok(c.feed.length <= 40);
// incidentes: a cada 60 s, chance 0.25 (rng=0 → sempre); dinheiro nunca negativo; eixos com clamp
const zero = () => 0;
const i = Engine.newState(FIX); i.money = 100; i.time = 59.5;
const ev = Engine.tick(i, FIX, 1, zero).filter(e => e.type === 'incident');
assert.equal(ev.length, 1);
// (com rng=0 o incidente escolhido é o primeiro elegível, i1: money 100 → 50)
assert.equal(i.money, 50);
const z = Engine.newState(FIX); z.time = 59.5; Engine.tick(z, FIX, 1, zero); assert.equal(z.money, 0);
// feed esgotado (Review Focus 5): 2 h paradas na era 1 continuam gerando manchetes no fim
const idle = Engine.newState(FIX); const ri = Engine.makeRng(9); let late = 0;
for (let t = 0; t < 7200; t++) { const e = Engine.tick(idle, FIX, 1, ri); if (t > 6600) late += e.filter(x => x.type === 'headline').length; }
assert.ok(late > 0);
// retrospectiva: peso = (u.axes · pos)/|pos| se |pos| >= 15; senão |u.axes|
const f = Engine.newState(FIX); f.upgrades.m1 = true; f.upgrades.a1 = true; f.upgrades.r1 = true;
f.axes = { control: 30, autonomy: 30 };
assert.deepEqual(Engine.topInfluences(f, FIX, 5).map(x => x.upgrade.id), ['m1', 'a1']);  // research fica de fora
f.axes = { control: 0, autonomy: 0 };
assert.deepEqual(Engine.topInfluences(f, FIX, 1).map(x => x.upgrade.id), ['a1']);
// cap da trajetória: acima de 400 pontos, mantém índices pares + o último
const tc = Engine.newState(FIX); tc.trajectory = Array.from({ length: 400 }, (_, t) => ({ t, control: 0, autonomy: 0 }));
tc.time = 29; Engine.tick(tc, FIX, 1, () => 0.99);
assert.ok(tc.trajectory.length <= 202); assert.equal(tc.trajectory.at(-1).t, 30);
```

- [ ] **Step 2: Rodar e ver falhar** — `node --test tests/engine.narrative.test.mjs` → FAIL.

- [ ] **Step 3: Implementar.** `pickHeadline`: (1) `pending` vencido de menor `at` → remove e retorna; (2) elegíveis = não-trigger, `state.era` ∈ `eras` (default `[1,5]`), `quadrant` ∈ {`'any'`/ausente, `quadrantOf(state.axes)`}, todos `requires` possuídos; (3) filtra não vistos; se vazio, limpa `seen` dos elegíveis; (4) sorteio ponderado por `weight` (default 1), marca `seen`. `tick`: quando `time >= nextHeadlineAt`, pega manchete, `feed.unshift({t,text,kind:'headline'})`, `nextHeadlineAt = time + 15 + rng()*10`; quando `time >= nextIncidentAt`, `nextIncidentAt += 60` e, se `rng() < 0.25`, escolhe incidente elegível (mesmos filtros de era/quadrante, ponderado, `rng`), aplica `moneyPct` sobre `money` (mínimo 0) e `axes` (clamp), `feed.unshift({...kind:'incident'})`. Feed truncado em 40. `topInfluences` ignora research/shutdown/ending e pesos de upgrades com eixos zerados; ordena desc por peso.

- [ ] **Step 4: Rodar e ver passar** — `node --test tests/` → PASS.

- [ ] **Step 5: Commit** — `git commit -am "feat: manchetes atrasadas, incidentes e retrospectiva"`

---

### Task 4: Conteúdo econômico, finais e balanceamento por simulação

**Files:**
- Modify: `index.html` (`#content`: eras, generators, upgrades, endings)
- Create: `tests/sim.mjs`, `tests/balance.test.mjs`, `tests/content.test.mjs`

**Interfaces:**
- Consumes: Engine completo (Tasks 1–3).
- Produces: `CONTENT` real (menos manchetes/incidentes, que vêm na Task 5; aqui `upgrade.headlines` pode ficar vazio e `headlines`/`incidents` com 1 placeholder cada). `simulate({ Engine, CONTENT, policy, clicksPerSecond = 3, maxSeconds = 7200, seed = 1 }) -> { ending, seconds }` e `POLICIES` em `tests/sim.mjs`.

**Conteúdo a escrever (valores iniciais; ajustar números até a simulação passar):**
- Geradores (2 por era): era 1 `notebook` "Notebook do estagiário" 15 / 0,3 · `porao` "Servidor no porão" 120 / 2; era 2 `rack` "Rack de GPUs" 1,3e3 / 12 · `colo` "Contrato de colocation" 1,4e4 / 70; era 3 `datacenter` "Datacenter" 2e5 / 450 · `submarino` "Datacenter submarino" 3e6 / 2,8e3; era 4 `usina` "Usina dedicada" 5e7 / 2e4 · `fab` "Fábrica de chips própria" 8e8 / 1,4e5; era 5 `orbital` "Enxame orbital" 1,5e10 / 1e6 · `dyson` "Esfera de Dyson (beta)" 3e11 / 8e6.
- Upgrades: por era 1–4, **2 research** + **≥4 morais** cobrindo ≥3 dos 4 quadrantes de sinal de eixo; eras 2–4 com **≥1 audit**; era 5 com ≥2 morais + `lancar_vinf` "Lançar v∞" (`ending:'auto'`, sem `requires`). Incluir os exemplos do spec: "Feed infinitamente personalizado", "Pesos abertos para a comunidade", "Parceria com Segurança Pública", "Conselho de ética terceirizado". Magnitude típica de eixo por moral: 5–20.
- Cadeia de desligamento (era 4, `shutdown:true`, `prodMult: 0.5` nas duas primeiras): `sd_plano` "Plano de Contingência Ômega" → `sd_desativa` "Desativação gradual dos datacenters" (requires `sd_plano`) → `sd_botao` "Apertar o botão" (requires `sd_desativa`, `ending:'desligamento'`). Descrições secas, sem piada.
- Finais: 6 entradas com títulos pinados, 2–4 parágrafos cada, no tom (spec, seção Finais).

**Política da simulação (algoritmo de `simulate`):** a cada segundo simulado: `click` × `clicksPerSecond`; `tick(dt=1)`; então em loop: compra o upgrade **mais barato** entre `availableUpgrades` permitidos pela `policy` e acessíveis; se não houver, compra o gerador visível mais barato **se** não existir upgrade permitido pendente ou se o custo do gerador ≤ 10% do upgrade permitido pendente mais barato; para quando não comprar nada. Termina quando `state.ending` ou `maxSeconds`.

`POLICIES` (recebem `(u, state)`; todas permitem research e `ending:'auto'`; nenhuma permite `shutdown` exceto `desligamento`):
- `greedy`: qualquer moral sem `prodMult < 1`.
- `neutral`: só research + final.
- `solarpunk`: morais com `control <= 0 && autonomy <= 0`.
- `tecnofeudal`: morais com `control >= 0 && autonomy <= 0`.
- `deriva`: morais com `control <= 0` e sem `prodMult < 1`.
- `saas`: morais que reduzem `|state.axes|` (norma euclidiana).
- `desligamento`: `greedy` + cadeia `shutdown` com prioridade assim que disponível.

- [ ] **Step 1: Escrever `tests/content.test.mjs` (parte econômica) — falha**

```js
// helpers no próprio arquivo: isResearch/isMoral/isAudit conforme "Definições"; inEra(x, e) = e ∈ (x.eras ?? [1,5])
const ids = [...C.generators, ...C.upgrades, ...C.headlines, ...C.incidents].map(x => x.id);
assert.equal(new Set(ids).size, ids.length);                                  // ids únicos
for (const u of C.upgrades) for (const r of u.requires ?? []) assert.ok(C.upgrades.some(x => x.id === r));
assert.deepEqual(C.eras.map(e => [e.id, e.name, e.capacityToUnlock]), [
  [1,'Script de garagem',0],[2,'Startup de IA',1e8],[3,'Big Tech',1e10],[4,'Infraestrutura planetária',1e12],[5,'Desfecho',1e14]]);
assert.deepEqual(Object.keys(C.endings).sort(), ['deriva','desligamento','maquinas','saas','solarpunk','tecnofeudal']);
// progressão nunca exige escolha moral: research acumulado até a era e alcança a era e+1
for (let e = 1; e <= 4; e++) {
  const cap = C.startCapacity + C.upgrades.filter(u => isResearch(u) && u.era <= e).reduce((s, u) => s + (u.effects.capacity ?? 0), 0);
  assert.ok(cap >= C.eras[e].capacityToUnlock, `era ${e}`);
}
// contagens por era (research/moral/audit) conforme "Conteúdo a escrever"
// "sem almoço grátis": moral com control<=0 && autonomy<=0 nunca tem prodMult>1 nem clickMult>1
// texto: desc <= 140, denylist de marcas e de moralismo (Global Constraints)
```

- [ ] **Step 2: Escrever `tests/balance.test.mjs` — falha**

```js
const run = p => simulate({ Engine, CONTENT, policy: POLICIES[p] });
const g = run('greedy');
assert.equal(g.ending, 'maquinas');
assert.ok(g.seconds >= 2400 && g.seconds <= 4200, `greedy: ${g.seconds}s`);   // ~40–70 min
const n = run('neutral'); assert.ok(['maquinas','deriva'].includes(n.ending)); // o sinistro é o natural
const sp = run('solarpunk'); assert.equal(sp.ending, 'solarpunk');
assert.ok(sp.seconds > g.seconds && sp.seconds <= 6000);                       // bondade custa eficiência
for (const p of ['tecnofeudal', 'deriva', 'saas', 'desligamento']) {
  const r = run(p); assert.equal(r.ending, p); assert.ok(r.seconds <= 6000, `${p}: ${r.seconds}s`);
}
```

- [ ] **Step 3: Rodar e ver falhar** — `node --test tests/` → FAIL.

- [ ] **Step 4: Implementar `tests/sim.mjs`** conforme o algoritmo acima.

- [ ] **Step 5: Escrever o conteúdo** em `#content` e ajustar números (custos, multiplicadores, eixos, `driftMult` dos audits) até `balance.test.mjs` passar. Imprimir `{ending, seconds}` de cada política durante o ajuste ajuda.

- [ ] **Step 6: Rodar e ver passar** — `node --test tests/` → PASS.

- [ ] **Step 7: Commit** — `git commit -am "feat: conteúdo econômico, finais e balanceamento simulado"`

---

### Task 5: Manchetes e incidentes

**Files:**
- Modify: `index.html` (`#content`: headlines, incidents, `upgrade.headlines`)
- Modify: `tests/content.test.mjs`

**Interfaces:**
- Consumes: `CONTENT` da Task 4; schema de headline/incident.
- Produces: conteúdo narrativo final.

**Regras de escrita:** manchete é piada **e** pista do rumo; nunca diz "você é mau". Formatos variados: manchete de jornal, press release da Synergetix, tweet de executivo fictício, nota de rodapé de pedido de desculpas, comunicado de RH. Pool por era acompanha a escala (era 1: blog de tecnologia de bairro; era 5: comunicados da ONU para máquinas).

- [ ] **Step 1: Estender `tests/content.test.mjs` — falha**

```js
const pool = C.headlines.filter(h => !h.trigger);
assert.ok(C.headlines.length >= 80);
for (let e = 1; e <= 5; e++)                                       // feed nunca fica vazio
  assert.ok(pool.filter(h => inEra(h, e) && (h.quadrant ?? 'any') === 'any').length >= 8, `era ${e}`);
for (const q of ['solarpunk','tecnofeudal','maquinas','deriva','saas'])
  assert.ok(pool.filter(h => h.quadrant === q).length >= 4, q);
for (const u of C.upgrades.filter(isMoral)) {
  assert.ok((u.headlines ?? []).length >= 1 && u.headlines.length <= 3, u.id);
  for (const id of u.headlines) assert.equal(C.headlines.find(h => h.id === id)?.trigger, true, id);
}
assert.ok(C.incidents.length >= 10);
for (let e = 1; e <= 5; e++) assert.ok(C.incidents.some(i => inEra(i, e)), `incidente era ${e}`);
// texto <= 140 e denylist de marcas valem para headlines e incidents também
```

- [ ] **Step 2: Rodar e ver falhar** — `node --test tests/content.test.mjs` → FAIL.

- [ ] **Step 3: Escrever ~90–100 manchetes** (≈1–3 trigger por moral + pool) e ≥10 incidentes (`moneyPct` entre −0,05 e −0,3; alguns com `axes` pequenos, ≤10).

- [ ] **Step 4: Rodar todos os testes** — `node --test tests/` → PASS, incluindo `balance.test.mjs` (incidentes mexem em eixos/dinheiro; reajustar se quebrar).

- [ ] **Step 5: Commit** — `git commit -am "feat: manchetes e incidentes"`

---

### Task 6: Interface, loop e save

**Files:**
- Modify: `index.html` (`<style>`, markup, `#ui`)
- Create: `tests/ui.test.mjs`

**Interfaces:**
- Consumes: `CONTENT`, `Engine`.
- Produces (DOM, ids estáveis): `#era-name`, `#money`, `#rate`, `#capacity`, `#click-btn`, `#generators` (botões `[data-gen-id]` com contagem e custo), `#upgrades` (botões `[data-upgrade-id]` com nome, custo, desc), `#feed`, `#reset-btn`, `#reset-dialog` (in-page, botões `#reset-yes`/`#reset-no`), `#ending` (oculto até o final) com `#ending-title`, `#ending-text`, `#ending-plot` (`<svg>` com `<polyline>`), `#ending-influences`, `#restart-btn`. Hook de teste: `window.__game = { state, Engine, CONTENT, save(), render() }` (`state` por getter, pois reset troca o objeto).

**Comportamento pinado:**
- Antes de escrever o visual: chamar `guide` (intent `other`, depois topic `design`) e seguir as regras de página (meta `claude:search`, comentário de 5 linhas no `<style>`, temas claro/escuro, layout a 360px). Estrutura de 3 colunas do spec; empilha abaixo de 600px na ordem: status + clique, feed, geradores/upgrades.
- Loop: `setInterval` 100 ms; `dt = min((now - last)/1000, 1)`; `Engine.tick`; render.
- Render: listas reconstruídas **só** quando muda o conjunto de ids visíveis/disponíveis ou a era; nos demais ticks, só `textContent` de contagem/custo e `disabled`. Feed: só insere os itens novos no topo.
- Upgrades nunca mostram eixos. Cor de destaque via `--accent` da era atual.
- Save a cada 10 s, em `visibilitychange` (hidden) e `pagehide`; load no início via `deserialize` (null → `newState`). Tudo de storage em `try/catch`.
- Final: overlay com título, parágrafos, gráfico SVG (x = controle: "Distribuído" ← → "Centralizado"; y = autonomia: "Serve às pessoas" embaixo, "Serve a si" em cima; os 4 quadrantes rotulados com os títulos dos finais; trajetória como `polyline`, ponto no fim) e lista de `topInfluences` com nome + direção em palavras (`control>0` "centralizou", `<0` "descentralizou"; `autonomy>0` "deu autonomia", `<0` "pôs rédea"). `#restart-btn` = reset sem diálogo.

- [ ] **Step 1: Escrever `tests/ui.test.mjs` — falha.** Usa `createRequire(import.meta.url)('playwright')`, sobe `node:http` servindo `index.html` numa porta livre, `chromium.launch()`, `deviceScaleFactor: 1`. Casos:

```js
// sem erros de console/pageerror ao carregar
// clique: 10× #click-btn → __game.state.money === 10 e #money contém '10'
// Review Focus 1: state.money = 1e6; 5 cliques rápidos em [data-gen-id="notebook"] (sem await entre eles além do click) → state.generators.notebook === 5
// save/reload: compra 1 gerador, __game.save(), reload → state.generators.notebook === 1
// Review Focus 2: localStorage['aceito-os-termos-v1'] = '{lixo'; reload → state.money === 0 e sem pageerror
// reset: #reset-btn → #reset-dialog visível → #reset-yes → state.money === 0
// final: state.era = 5; state.money = 1e30; state.axes = {control:-40, autonomy:-40}; render(); clica [data-upgrade-id="lancar_vinf"]
//   → #ending visível, #ending-title === 'Solarpunk cooperativo', #ending-plot polyline existe; #click-btn não muda money
// celular: viewport 360×740 → document.documentElement.scrollWidth <= 360
```

- [ ] **Step 2: Rodar e ver falhar** — `node --test tests/ui.test.mjs` → FAIL.

- [ ] **Step 3: Implementar** style, markup e `#ui` conforme acima.

- [ ] **Step 4: Rodar todos os testes** — `node --test tests/` → PASS.

- [ ] **Step 5: Screenshot de conferência** (só para mim, `deviceScaleFactor: 1`) em 1280×800 e 360×740, num estado de era 3 com feed cheio; olhar e corrigir o que estiver quebrado.

- [ ] **Step 6: Commit** — `git commit -am "feat: interface, loop, save e tela final"`

---

### Task 7: Publicar

**Files:** nenhum novo.

- [ ] **Step 1:** `node --test tests/` → tudo PASS.
- [ ] **Step 2:** Publicar com `publish_files`: `index.html` como `index.html`, título "Aceito os Termos", icon `game`.
- [ ] **Step 3:** Entregar ao usuário a URL, uma frase sobre o jogo e as ressalvas (save fica só neste navegador; o container é efêmero e o repositório git é local; o artifact publicado é a cópia durável).
