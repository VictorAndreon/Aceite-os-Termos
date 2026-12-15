const ax = (control, autonomy) => ({ control, autonomy });
export const FIX = {
  startCapacity: 1e6,
  eras: [
    { id: 1, name: 'Script de garagem', capacityToUnlock: 0, accent: '#111', tagline: '' },
    { id: 2, name: 'Startup de IA', capacityToUnlock: 1e8, accent: '#222', tagline: '' },
    { id: 3, name: 'Big Tech', capacityToUnlock: 1e10, accent: '#333', tagline: '' },
    { id: 4, name: 'Infraestrutura planetária', capacityToUnlock: 1e12, accent: '#444', tagline: '' },
    { id: 5, name: 'Desfecho', capacityToUnlock: 1e14, accent: '#555', tagline: '' },
  ],
  generators: [
    { id: 'g1', name: 'G1', desc: '', era: 1, baseCost: 10, baseRate: 1 },
    { id: 'g2', name: 'G2', desc: '', era: 2, baseCost: 100, baseRate: 10 },
  ],
  upgrades: [
    { id: 'r1', name: 'R1', desc: '', era: 1, cost: 50, axes: ax(0, 0), effects: { capacity: 2e8 } },
    { id: 'm1', name: 'M1', desc: '', era: 1, cost: 20, axes: ax(10, 5), effects: { prodMult: 2 } },
    { id: 'a1', name: 'A1', desc: '', era: 1, cost: 30, axes: ax(0, -20), effects: { prodMult: 0.8, driftMult: 0.5 } },
    { id: 'c1', name: 'C1', desc: '', era: 1, cost: 10, requires: ['m1'], axes: ax(-5, 0), effects: { clickMult: 3 }, headlines: ['h_c1a', 'h_c1b'] },
    { id: 'sd1', name: 'SD1', desc: '', era: 1, cost: 10, shutdown: true, axes: ax(0, 0), effects: { prodMult: 0.5 } },
    { id: 'sd2', name: 'SD2', desc: '', era: 1, cost: 10, requires: ['sd1'], shutdown: true, ending: 'desligamento', axes: ax(0, 0), effects: {} },
    { id: 'fin', name: 'FIN', desc: '', era: 5, cost: 1, ending: 'auto', axes: ax(0, 0), effects: {} },
    { id: 'x2a', name: 'X2A', desc: '', era: 2, cost: 40, axes: ax(0, 8), effects: {} },
    { id: 'x2b', name: 'X2B', desc: '', era: 2, cost: 5, axes: ax(0, -8), effects: {} },
  ],
  dilemmas: [
    { id: 'd1', era: 1, title: 'D1', desc: '', options: ['a1', 'm1'] },
    { id: 'd2', era: 2, title: 'D2', desc: '', options: ['x2a', 'x2b'] },
  ],
  headlines: [
    { id: 'h1', text: 'h1' },
    { id: 'h2', text: 'h2', eras: [2, 2] },
    { id: 'h3', text: 'h3', quadrant: 'maquinas' },
    { id: 'h4', text: 'h4', requires: ['m1'] },
    { id: 'h_c1a', text: 'h_c1a', trigger: true },
    { id: 'h_c1b', text: 'h_c1b', trigger: true },
  ],
  incidents: [
    { id: 'i1', text: 'i1', effect: { moneyPct: -0.5 } },
    { id: 'i2', text: 'i2', effect: { axes: ax(150, 0) } },
  ],
  endings: Object.fromEntries([
    ['solarpunk', 'Solarpunk cooperativo'], ['tecnofeudal', 'Tecnofeudalismo'], ['maquinas', 'Era das Máquinas'],
    ['deriva', 'Deriva'], ['saas', 'Só mais um SaaS'], ['desligamento', 'Desligamento'],
  ].map(([id, title]) => [id, { title, text: 'x' }])),
};
