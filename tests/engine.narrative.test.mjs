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
  for (let i = 0; i < 50; i++) ids.add(Engine.pickHeadline(p, FIX, rng).id);
  assert.deepEqual([...ids], ['h1']);
  const q = Engine.newState(FIX); q.era = 2; q.upgrades.m1 = true; q.axes = { control: 50, autonomy: 50 };
  const seen = new Set(); for (let i = 0; i < 50; i++) seen.add(Engine.pickHeadline(q, FIX, rng).id);
  assert.deepEqual([...seen].sort(), ['h1', 'h2', 'h3', 'h4']);
});

test('pool recycles when exhausted', () => {
  const p = Engine.newState(FIX); const rng = Engine.makeRng(7);
  for (let i = 0; i < 5; i++) assert.ok(Engine.pickHeadline(p, FIX, rng));
});

test('tick emits headlines every 15-25s and caps the feed', () => {
  const c = Engine.newState(FIX); const r = Engine.makeRng(3); let n = 0;
  for (let i = 0; i < 600; i++) n += Engine.tick(c, FIX, 1, r).filter(e => e.type === 'headline').length;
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
    if (t > 6600) late += e.filter(x => x.type === 'headline').length;
  }
  assert.ok(late > 0);
});

test('topInfluences ranks by projection onto the final position', () => {
  const f = Engine.newState(FIX); f.upgrades.m1 = true; f.upgrades.a1 = true; f.upgrades.r1 = true;
  f.axes = { control: 30, autonomy: 30 };
  assert.deepEqual(Engine.topInfluences(f, FIX, 5).map(x => x.upgrade.id), ['m1']);   // a1 empurrou para o lado oposto
  f.axes = { control: 0, autonomy: 0 };
  assert.deepEqual(Engine.topInfluences(f, FIX, 1).map(x => x.upgrade.id), ['a1']);
});

test('trajectory is thinned above 400 points', () => {
  const tc = Engine.newState(FIX);
  tc.trajectory = Array.from({ length: 400 }, (_, t) => ({ t, control: 0, autonomy: 0 }));
  tc.time = 29; Engine.tick(tc, FIX, 1, () => 0.99);
  assert.ok(tc.trajectory.length <= 202); assert.equal(tc.trajectory.at(-1).t, 30);
});

test('a recycled pool never repeats one of the last two headlines', () => {
  const q = Engine.newState(FIX); q.era = 2; q.upgrades.m1 = true; q.axes = { control: 50, autonomy: 50 };
  const rng = Engine.makeRng(11); const picks = [];
  for (let i = 0; i < 60; i++) picks.push(Engine.pickHeadline(q, FIX, rng).id);
  for (let i = 2; i < picks.length; i++)
    assert.ok(picks[i] !== picks[i - 1] && picks[i] !== picks[i - 2], `repeat at ${i}: ${picks.slice(i - 2, i + 1)}`);
});

test('old saves with boolean seen flags still pick headlines', () => {
  const q = Engine.newState(FIX); q.seen = { h1: true };
  assert.equal(Engine.pickHeadline(q, FIX, Engine.makeRng(1)).id, 'h1');
});

test('decisionTally counts only decisions that move the axes, up to the current era', () => {
  const s = Engine.newState(FIX);
  assert.deepEqual(Engine.decisionTally(s, FIX), { accepted: 0, offered: 3 });
  Object.assign(s.upgrades, { m1: true, r1: true, sd1: true });
  assert.deepEqual(Engine.decisionTally(s, FIX), { accepted: 1, offered: 3 });
});
