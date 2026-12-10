import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { simulate, POLICIES } from './sim.mjs';
const { Engine, CONTENT } = load();
const run = p => simulate({ Engine, CONTENT, policy: POLICIES[p] });

test('greedy player reaches Era das Máquinas in 40-70 min', () => {
  const g = run('greedy');
  assert.equal(g.ending, 'maquinas');
  assert.ok(g.seconds >= 2400 && g.seconds <= 4200, `greedy: ${g.seconds}s`);
});

test('doing nothing moral still drifts to a sinister ending', () => {
  assert.ok(['maquinas', 'deriva'].includes(run('neutral').ending));
});

test('solarpunk is reachable but slower than greedy', () => {
  const g = run('greedy'); const sp = run('solarpunk');
  assert.equal(sp.ending, 'solarpunk');
  assert.ok(sp.seconds > g.seconds && sp.seconds <= 6000, `solarpunk: ${sp.seconds}s vs greedy ${g.seconds}s`);
});

for (const p of ['tecnofeudal', 'deriva', 'saas', 'desligamento']) {
  test(`${p} ending is reachable within 100 min`, () => {
    const r = run(p);
    assert.equal(r.ending, p); assert.ok(r.seconds <= 6000, `${p}: ${r.seconds}s`);
  });
}
