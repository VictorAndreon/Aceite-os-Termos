import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { FIX } from './fixture.mjs';
const { Engine } = load();
const seq = (...vals) => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };

test('buying an upgrade schedules its delayed headlines', () => {
  const s = Engine.newState(FIX); s.time = 100; s.money = 100; s.upgrades.m1 = true;
  Engine.buyUpgrade(s, FIX, 'c1');
  assert.deepEqual(s.pending, [{ id: 'h_c1a', at: 130 }, { id: 'h_c1b', at: 175 }]);
  s.time = 131;
  assert.equal(Engine.pickHeadline(s, FIX, Engine.makeRng(1)).id, 'h_c1a');
  assert.equal(s.pending.length, 1);
});

test('random pool respects era, quadrant, requires and never returns triggers', () => {
  const p = Engine.newState(FIX); const rng = Engine.makeRng(7); const ids = new Set();
  for (let i = 0; i < 50; i++) { p.time += 900; ids.add(Engine.pickHeadline(p, FIX, rng).id); }
  assert.deepEqual([...ids], ['h1']);
  const q = Engine.newState(FIX); q.era = 2; q.upgrades.m1 = true; q.axes = { control: 50, autonomy: 50 };
  const seen = new Set(); for (let i = 0; i < 50; i++) { q.time += 900; seen.add(Engine.pickHeadline(q, FIX, rng).id); }
  assert.deepEqual([...seen].sort(), ['h1', 'h2', 'h3', 'h4']);
});

test('a random headline only comes back after 15 minutes; until then the paper stays quiet', () => {
  const p = Engine.newState(FIX); const rng = Engine.makeRng(7); p.time = 100;
  assert.equal(Engine.pickHeadline(p, FIX, rng).id, 'h1');
  p.time = 100 + 899; assert.equal(Engine.pickHeadline(p, FIX, rng), null);
  p.time = 100 + 900; assert.equal(Engine.pickHeadline(p, FIX, rng).id, 'h1');
});

test('headlines never run before come first', () => {
  const q = Engine.newState(FIX); q.era = 2; q.upgrades.m1 = true; q.axes = { control: 50, autonomy: 50 };
  q.seen = { h1: 0 }; q.time = 5000; const rng = Engine.makeRng(3);
  const picks = [0, 1, 2, 3].map(() => Engine.pickHeadline(q, FIX, rng).id);
  assert.deepEqual(picks.slice(0, 3).sort(), ['h2', 'h3', 'h4']);
  assert.equal(picks[3], 'h1');
});


test('tick emits headlines every 15-25s and caps the feed', () => {
  const BIG = { ...FIX, headlines: [...FIX.headlines, ...Array.from({ length: 100 }, (_, i) => ({ id: `x${i}`, text: `x${i}` }))] };
  const c = Engine.newState(BIG); const r = Engine.makeRng(3); let n = 0;
  for (let i = 0; i < 600; i++) n += Engine.tick(c, BIG, 1, r).filter(e => e.type === 'headline').length;
  assert.ok(n >= 24 && n <= 41, `headlines: ${n}`);
  assert.ok(c.feed.length <= 40);
  assert.ok(c.feed[0].t >= c.feed[1].t);
});

test('incidents fire on the 60s check and never make money negative', () => {
  const zero = () => 0;
  const i = Engine.newState(FIX); i.money = 100; i.time = 59.5;
  const ev = Engine.tick(i, FIX, 1, zero).filter(e => e.type === 'incident');
  assert.equal(ev.length, 1); assert.equal(i.money, 50); assert.equal(i.nextIncidentAt, 120);
  assert.equal(i.feed.some(f => f.kind === 'incident'), true);
  const z = Engine.newState(FIX); z.time = 59.5; Engine.tick(z, FIX, 1, zero); assert.equal(z.money, 0);
  const x = Engine.newState(FIX); x.time = 59.5; x.nextHeadlineAt = 1e9;
  Engine.tick(x, FIX, 1, seq(0.1, 0.9)); assert.equal(x.axes.control, 100);
  const none = Engine.newState(FIX); none.time = 59.5; none.money = 100;
  assert.equal(Engine.tick(none, FIX, 1, () => 0.99).filter(e => e.type === 'incident').length, 0);
});

test('idle for 2 hours still produces headlines at the end', () => {
  const idle = Engine.newState(FIX); const ri = Engine.makeRng(9); let late = 0;
  for (let t = 0; t < 7200; t++) {
    const e = Engine.tick(idle, FIX, 1, ri);
    if (t > 7200 - 1000) late += e.filter(x => x.type === 'headline').length;
  }
  assert.ok(late > 0);
});

test('topInfluences ranks by projection onto the final position', () => {
  const f = Engine.newState(FIX); f.upgrades.m1 = true; f.upgrades.a1 = true; f.upgrades.r1 = true;
  f.axes = { control: 30, autonomy: 30 };
  assert.deepEqual(Engine.topInfluences(f, FIX, 5).map(x => x.upgrade.id), ['m1']);   // a1 empurrou para o lado oposto
  f.axes = { control: 0, autonomy: 0 };
  assert.deepEqual(Engine.topInfluences(f, FIX, 1).map(x => x.upgrade.id), ['a1']);
  // (14, 14) ainda é SaaS no final, então a tela final explica como centro, não como quadrante.
  f.axes = { control: 14, autonomy: 14 };
  assert.equal(Engine.quadrantOf(f.axes), 'saas');
  assert.deepEqual(Engine.topInfluences(f, FIX, 5).map(x => x.upgrade.id), Engine.topInfluences({ ...f, axes: { control: 0, autonomy: 0 } }, FIX, 5).map(x => x.upgrade.id));
});

test('trajectory is thinned above 400 points', () => {
  const tc = Engine.newState(FIX);
  tc.trajectory = Array.from({ length: 400 }, (_, t) => ({ t, control: 0, autonomy: 0 }));
  tc.time = 29; Engine.tick(tc, FIX, 1, () => 0.99);
  assert.ok(tc.trajectory.length <= 202); assert.equal(tc.trajectory.at(-1).t, 30);
});

test('in two hours of play no random headline repeats within 15 minutes', () => {
  const q = Engine.newState(FIX); q.era = 2; q.upgrades.m1 = true; q.axes = { control: 50, autonomy: 50 };
  const rng = Engine.makeRng(11); const last = {}; let n = 0;
  for (let t = 0; t < 7200; t++) for (const e of Engine.tick(q, FIX, 1, rng)) {
    if (e.type !== 'headline') continue;
    if (e.text in last) assert.ok(q.time - last[e.text] >= 900, `${e.text} voltou em ${q.time - last[e.text]}s`);
    last[e.text] = q.time; n++;
  }
  assert.ok(n >= 24, `headlines: ${n}`);
});

test('old saves with boolean seen flags still pick headlines', () => {
  const q = Engine.newState(FIX); q.seen = { h1: true };
  assert.equal(Engine.pickHeadline(q, FIX, Engine.makeRng(1)).id, 'h1');
});

test('decisionTally counts answered dilemmas, up to the current era', () => {
  const s = Engine.newState(FIX);
  assert.deepEqual(Engine.decisionTally(s, FIX), { accepted: 0, offered: 1 });
  Object.assign(s.upgrades, { m1: true, r1: true, sd1: true });
  assert.deepEqual(Engine.decisionTally(s, FIX), { accepted: 1, offered: 1 });
  s.era = 2;
  assert.deepEqual(Engine.decisionTally(s, FIX), { accepted: 1, offered: 2 });
});

test('when only reprints are left the paper slows down to one every 45-75s', () => {
  const p = Engine.newState(FIX); p.seen = { h1: 0 }; p.time = 1000; p.nextHeadlineAt = 1000.5;
  const ev = Engine.tick(p, FIX, 1, () => 0.5);
  assert.equal(ev.find(e => e.type === 'headline')?.text, 'h1');
  const gap = p.nextHeadlineAt - p.time;
  assert.ok(gap >= 45 && gap <= 75, `gap ${gap}`);
  const fresh = Engine.newState(FIX); fresh.time = 1000; fresh.nextHeadlineAt = 1000.5;
  Engine.tick(fresh, FIX, 1, () => 0.5);
  assert.ok(fresh.nextHeadlineAt - fresh.time <= 25, 'inédita mantém o ritmo normal');
});

test('a purchase headline is not held back by the reprint pace', () => {
  const p = Engine.newState(FIX); p.seen = { h1: 0, h4: 0 }; p.time = 1000; p.nextHeadlineAt = 1000.5;
  p.money = 100; p.upgrades.m1 = true; Engine.buyUpgrade(p, FIX, 'c1'); // h_c1a sai 30 s depois
  const ev = Engine.tick(p, FIX, 1, () => 0.5);
  assert.ok(['h1', 'h4'].includes(ev.find(e => e.type === 'headline')?.text), 'saiu uma reprise');
  assert.ok(p.nextHeadlineAt <= 1030, `próxima em ${p.nextHeadlineAt}`);
});

// Errata: corrige uma manchete do sorteio, sai uma vez só, de 1 a 2 min depois dela, e nunca é sorteada sozinha.
const COM_ERRATA = { ...FIX, headlines: [
  { id: 'h1', text: 'h1', errata: 'e_h1' },
  { id: 'e_h1', text: 'errata de h1', formato: 'errata', errataDe: 'h1' },
  { id: 'cl1', text: 'classificado', formato: 'classificado' },
] };

test('a errata de uma manchete sai de 1 a 2 min depois dela, uma vez só', () => {
  const s = Engine.newState(COM_ERRATA); s.time = 100; s.seen = { cl1: 0 };
  assert.equal(Engine.pickHeadline(s, COM_ERRATA, () => 0.5).id, 'h1');
  assert.deepEqual(s.pending, [{ id: 'e_h1', at: 190 }]);
  s.time = 189; assert.equal(Engine.pickHeadline(s, COM_ERRATA, () => 0.5), null, 'antes da hora o jornal fica quieto');
  s.time = 190; assert.equal(Engine.pickHeadline(s, COM_ERRATA, () => 0.5).id, 'e_h1');
  assert.equal(s.seen.e_h1, 190);
  s.time = 2000; s.seen.cl1 = 2000; assert.equal(Engine.pickHeadline(s, COM_ERRATA, () => 0.5).id, 'h1', 'reprise da manchete');
  assert.deepEqual(s.pending, [], 'a reprise não traz a errata de volta');
});

test('a errata nunca sai no sorteio, e o feed guarda o formato do item', () => {
  const s = Engine.newState(COM_ERRATA); const rng = Engine.makeRng(5); const ids = new Set();
  for (let i = 0; i < 40; i++) { s.time += 900; s.pending = []; ids.add(Engine.pickHeadline(s, COM_ERRATA, rng)?.id); }
  assert.deepEqual([...ids].sort(), ['cl1', 'h1']);
  const t = Engine.newState(COM_ERRATA); t.seen = { h1: 0 }; t.time = 50; t.nextHeadlineAt = 50.5;
  Engine.tick(t, COM_ERRATA, 1, () => 0.5);
  assert.deepEqual(t.feed[0], { t: 51, text: 'classificado', kind: 'headline', formato: 'classificado' });
});
