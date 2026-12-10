import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { FIX } from './fixture.mjs';
const { Engine } = load();
const never = () => 0.99;

test('availableUpgrades gates by era, requires and ownership', () => {
  const s = Engine.newState(FIX);
  assert.deepEqual(Engine.availableUpgrades(s, FIX).map(u => u.id).sort(), ['a1', 'm1', 'r1', 'sd1']);
  const costs = Engine.availableUpgrades(s, FIX).map(u => u.cost);
  assert.deepEqual(costs, [...costs].sort((a, b) => a - b));
});

test('buyUpgrade applies cost, axes, capacity and clamp', () => {
  const s = Engine.newState(FIX); s.money = 1000;
  assert.equal(Engine.buyUpgrade(s, FIX, 'm1'), true);
  assert.equal(s.money, 980); assert.deepEqual(s.axes, { control: 10, autonomy: 5 });
  assert.ok(Engine.availableUpgrades(s, FIX).some(u => u.id === 'c1'));
  assert.equal(Engine.buyUpgrade(s, FIX, 'm1'), false);
  assert.equal(Engine.buyUpgrade(s, FIX, 'fin'), false);
  Engine.buyUpgrade(s, FIX, 'r1'); assert.equal(s.capacity, 1e6 + 2e8);
  s.axes = { control: 95, autonomy: 0 }; delete s.upgrades.m1;
  Engine.buyUpgrade(s, FIX, 'm1'); assert.equal(s.axes.control, 100);
  const poor = Engine.newState(FIX);
  assert.equal(Engine.buyUpgrade(poor, FIX, 'm1'), false); assert.equal(poor.money, 0);
});

test('quadrantOf maps axes to endings', () => {
  const q = (c, a) => Engine.quadrantOf({ control: c, autonomy: a });
  assert.equal(q(0, 0), 'saas'); assert.equal(q(14, -14), 'saas');
  assert.equal(q(-20, -5), 'solarpunk'); assert.equal(q(0, -30), 'tecnofeudal');
  assert.equal(q(30, 30), 'maquinas'); assert.equal(q(-30, 30), 'deriva'); assert.equal(q(-5, 20), 'deriva');
});

test('ending upgrades set the ending', () => {
  const e = Engine.newState(FIX); e.era = 5; e.money = 10; e.axes = { control: 40, autonomy: 40 };
  Engine.buyUpgrade(e, FIX, 'fin'); assert.equal(e.ending, 'maquinas');
  assert.deepEqual(e.trajectory.at(-1), { t: 0, control: 40, autonomy: 40 });
  const d = Engine.newState(FIX); d.money = 100;
  Engine.buyUpgrade(d, FIX, 'sd1'); Engine.buyUpgrade(d, FIX, 'sd2'); assert.equal(d.ending, 'desligamento');
});

test('everything is a no-op after the ending', () => {
  const d = Engine.newState(FIX); d.ending = 'desligamento'; d.money = 1000; d.generators.g1 = 5;
  assert.equal(Engine.click(d, FIX), 0); assert.equal(Engine.buyGenerator(d, FIX, 'g1'), false);
  assert.equal(Engine.buyUpgrade(d, FIX, 'r1'), false);
  assert.deepEqual(Engine.tick(d, FIX, 10, never), []); assert.equal(d.money, 1000);
});

test('tick adds production, time and autonomy drift', () => {
  const k = Engine.newState(FIX); k.generators.g1 = 2;
  Engine.tick(k, FIX, 100, never);
  assert.equal(k.time, 100); assert.equal(k.money, 200); assert.equal(k.totalEarned, 200);
  const drift100 = Engine.K.DRIFT_BASE * 6 * 100;   // log10(1e6) = 6
  assert.ok(Math.abs(k.axes.autonomy - drift100) < 1e-9, String(k.axes.autonomy));
  const k2 = Engine.newState(FIX); k2.upgrades.a1 = true;
  Engine.tick(k2, FIX, 100, never); assert.ok(Math.abs(k2.axes.autonomy - drift100 / 2) < 1e-9);
});

test('tick advances eras with one event each', () => {
  const v = Engine.newState(FIX); v.capacity = 1e12;
  const ev = Engine.tick(v, FIX, 0.1, never).filter(x => x.type === 'era');
  assert.equal(v.era, 4); assert.deepEqual(ev.map(x => x.era), [2, 3, 4]);
  assert.equal(v.feed[0].kind, 'era');
});

test('trajectory sampled every 30s', () => {
  const tr = Engine.newState(FIX);
  for (let i = 0; i < 65; i++) Engine.tick(tr, FIX, 1, never);
  assert.deepEqual(tr.trajectory.map(p => p.t), [0, 30, 60]);
});
