// Cenas do papel de parede. Mesma cidade em todos os desfechos (exceto o SaaS, que troca a vista por foto de banco).
import { Px, rng, mix, bayer } from './px.mjs';

export const BLD = [[8, 26, 58], [36, 20, 84], [58, 30, 46], [90, 24, 96], [116, 34, 62], [152, 22, 110], [176, 28, 70], [205, 16, 40], [262, 26, 88], [290, 32, 58], [324, 22, 120], [348, 30, 74], [380, 24, 100], [406, 36, 52], [444, 28, 80], [470, 14, 64]];
export const PERSON = ['.h.', '.h.', 'ttt', 'ttt', '.t.', 'l.l', 'l.l'];

export function geo(W, H, o = {}) {
  return { W, H, sx: W / 480, k: H / 300, base: o.base ?? Math.round(H * 0.70), riverB: o.riverB ?? Math.round(H * 0.82), hillTop: o.hillTop ?? Math.round(H * 0.54), floor: o.floor ?? H - 24 };
}
export function sun(p, x, y, r, P) {
  p.glow(x, y, r, r * 3.6, P.glow, .45); p.glow(x, y, r, r * 1.9, P.glow2, .85); p.disc(x, y, r, P.sun);
  if (P.sunHi) p.glow(x - Math.round(r * .3), y - Math.round(r * .35), 0, r * .55, P.sunHi, .8);
}
export function cloud(p, cx, cy, w, P) {
  const parts = [[0, 0, w / 2, w / 11], [-w / 5, -w / 14, w / 5, w / 9], [w / 8, -w / 10, w / 4, w / 8], [w / 3, -w / 26, w / 6, w / 12]];
  for (const [dx, dy, rx, ry] of parts) p.ellipse(cx + dx, cy + dy + 2, rx, ry, P.cloudShade);
  for (const [dx, dy, rx, ry] of parts) p.ellipse(cx + dx, cy + dy, rx, ry * .85, P.cloud);
  if (P.cloudHi) for (const [dx, dy, rx, ry] of parts) p.glow(cx + dx, Math.round(cy + dy - ry * .3), 0, rx * .7, P.cloudHi, .55, ry / rx * 1.1);
}
export function hills(p, g, P, seed) {
  const r = rng(seed); const a1 = r() * 6, a2 = r() * 6;
  for (let x = 0; x < p.w; x++) {
    const t = g.hillTop + Math.round(Math.sin(x * 0.013 + a1) * 9 + Math.sin(x * 0.043 + a2) * 4);
    for (let y = t; y < g.base; y++) p.set(x, y, y < t + 2 ? P.hillLight : (bayer(x, y) < (y - t) / (g.base - t) * .7 ? P.hillDark : P.hill));
  }
}
export function building(p, x, base, w, h, P, r, o = {}) {
  const top = base - h, lean = o.lean || 0;
  const body = o.body ?? P.bldg[Math.floor(r() * P.bldg.length)];
  for (let y = top; y < base; y++) {
    const off = Math.round((base - y) * lean);
    for (let i = 0; i < w; i++) p.set(x + i + off, y, y === top ? P.rim : i >= w - 3 ? P.bldgShade : body);
  }
  if (!o.noWin) for (let wy = top + 4; wy < base - 5; wy += 6) {
    const off = Math.round((base - wy) * lean);
    for (let wx = 3; wx < w - 5; wx += 5) {
      const lit = r() < P.lit; const wc = lit ? (Array.isArray(P.win) ? P.win[Math.floor(r() * P.win.length)] : P.win) : P.winOff;
      p.rect(x + wx + off, wy, 2, 3, wc);
    }
  }
  return { top, topOff: Math.round(h * lean) };
}
export function roofStuff(p, x, top, w, P, r) {
  const k = r();
  if (k < .35) { const ax = x + 4 + Math.floor(r() * (w - 8)); p.rect(ax, top - 7, 1, 7, P.bldgShade); p.set(ax, top - 8, P.blink ?? P.win[0] ?? P.win); }
  else if (k < .6 && w > 18) { const tx = x + 3; p.rect(tx, top - 6, 7, 4, P.bldgShade); p.rect(tx + 1, top - 2, 1, 2, P.bldgShade); p.rect(tx + 5, top - 2, 1, 2, P.bldgShade); }
  else if (k < .8) { p.rect(x + w - 9, top - 3, 5, 3, P.bldgShade); }
}
export function garden(p, x, top, w, P, r, solar) {
  p.rect(x, top - 2, w, 2, P.green2); p.rect(x, top - 3, w, 1, P.green);
  for (let i = 1; i < w - 1; i += 4) { const bh = 2 + Math.floor(r() * 3); p.ellipse(x + i + 1, top - 3 - bh / 2, 2, bh / 2 + .5, r() < .5 ? P.green : P.green2); if (r() < .5) p.set(x + i + 1, top - 4 - bh, P.flower[Math.floor(r() * P.flower.length)]); }
  if (solar && w > 16) { const sw = Math.min(14, w - 6); for (let i = 0; i < sw; i++) { p.set(x + 3 + i, top - 7, P.panel); p.set(x + 3 + i, top - 6, i % 3 === 2 ? P.panelHi : P.panel); } p.rect(x + 4, top - 5, 1, 2, P.bldgShade); p.rect(x + sw + 1, top - 5, 1, 2, P.bldgShade); }
  const vx = x + Math.floor(r() * 3), len = 8 + Math.floor(r() * 30);
  for (let y = top; y < top + len; y++) for (let i = 0; i < 3; i++) if (bayer(vx + i, y) < .55 - (y - top) / len * .4) p.set(vx + i, y, i === 1 ? P.green2 : P.green);
}
export function people(p, list, y) { for (const [x, sk, sh, lg] of list) p.sprite(x, y, PERSON, { h: sk, t: sh, l: lg }); }
export function tree(p, x, base, P, s = 1) {
  p.rect(x - 1, base - 6 * s, 2, 6 * s, P.trunk);
  p.ellipse(x, base - 9 * s, 6 * s, 5 * s, P.tree);
  for (let j = -5 * s; j <= 5 * s; j++) for (let i = -6 * s; i <= 6 * s; i++) if ((i * i) / (36 * s * s) + (j * j) / (25 * s * s) <= 1 && bayer(x + i, base - 9 * s + j) < (i + j) / (11 * s) - .1) p.set(x + i, base - 9 * s + j, P.treeShade);
  p.glow(x - 2 * s, base - 11 * s, 0, 3 * s, P.treeHi, .7);
}
export function lamp(p, x, base, P, lit) { p.rect(x, base - 14, 1, 14, P.pole); p.rect(x - 1, base - 16, 3, 2, P.lamp); if (lit) p.glow(x, base - 15, 1, 6, P.lamp, .35); }
export function waterStreaks(p, g, x0, spread, c, r) {
  for (let y = g.base + 2; y < g.riverB; y++) { if (r() < .55) { const d = (y - g.base) / (g.riverB - g.base); const w = 2 + Math.floor(r() * 7 * (1 + d)); const x = Math.round(x0 + (r() - .5) * spread * (1 + d * 1.5)); p.rect(x, y, w, 1, c); } }
}
export function railing(p, g, c) { p.rect(0, g.riverB - 4, p.w, 1, c); for (let x = 2; x < p.w; x += 6) p.rect(x, g.riverB - 4, 1, 4, c); }
export function ground(p, g, P) {
  p.rect(0, g.riverB, p.w, p.h - g.riverB, P.ground); p.rect(0, g.riverB, p.w, 2, P.groundHi);
  p.drect(0, g.riverB + 2, p.w, 4, P.groundHi, .25);
}
export function quay(p, g, P) { p.rect(0, g.base, p.w, 2, P.quay); }

// ---------- cidade neutra (meio de jogo, entardecer) ----------
export function neutral(W, H, o = {}) {
  const g = geo(W, H, o), r = rng(3), p = new Px(W, H);
  const P = { sky: ['#2A2450', '#3D3270', '#5E4690', '#8E5EA6', '#C77BA6', '#EE9C9E', '#FFC7A0'], glow: '#F6B3A6', glow2: '#FFD2A8', sun: '#FFE6B8', sunHi: '#FFF6E2', cloud: '#F0A9BE', cloudShade: '#B887B6', cloudHi: '#FFD3D2', hill: '#5D4C8C', hillLight: '#7A64A6', hillDark: '#4E3F7A', bldg: ['#3E3569', '#463C76', '#382F60', '#41386E'], bldgShade: '#2C2552', rim: '#6C5A96', win: ['#FFD98A', '#FFE7B0', '#F6B3A6'], winOff: '#4F4782', lit: .32, blink: '#FF6B6B', water: '#3A3268', waterHi: '#F6B3A6', quay: '#2C2552', ground: '#2A2450', groundHi: '#3F3470', tree: '#3D5C74', treeShade: '#2F4760', treeHi: '#52748C', trunk: '#2A2238', pole: '#1E1A3A', lamp: '#FFE6B8' };
  p.vgrad(0, 0, W, g.base, P.sky);
  const sx = g.sx, k = g.k;
  sun(p, Math.round(W * .74), g.base - Math.round(80 * k), 16, P);
  cloud(p, Math.round(W * .22), Math.round(60 * k), 120, P); cloud(p, Math.round(W * .56), Math.round(36 * k), 90, P); cloud(p, Math.round(W * .88), Math.round(96 * k), 70, P); cloud(p, Math.round(W * .4), Math.round(112 * k), 56, P);
  hills(p, g, P, 7);
  for (const [x, w, h] of BLD) { const X = Math.round(x * sx), Wd = Math.round(w * sx), Hh = Math.round(h * k); const b = building(p, X, g.base, Wd, Hh, P, r); roofStuff(p, X, b.top, Wd, P, r); }
  tower(p, g, P, 'neutral');
  const bx = Math.round(396 * sx), by = g.base - Math.round(52 * k) - 24;
  p.rect(bx + 8, by + 13, 2, 12, P.bldgShade); p.rect(bx + 60, by + 13, 2, 12, P.bldgShade);
  p.glow(bx + 36, by + 7, 30, 46, '#FFD98A', .18, .4);
  p.rect(bx, by, 72, 14, '#1E1A3A'); p.rect(bx + 1, by + 1, 70, 12, '#FFD98A'); p.ctext(bx + 36, by + 4, 'SYN TE OUVE', '#2A2450');
  quay(p, g, P); p.reflect(g.base + 2, g.riverB, P.water, .42, 2);
  waterStreaks(p, g, Math.round(W * .74), 26, P.waterHi, r);
  ground(p, g, P); railing(p, { riverB: g.riverB + 4 }, '#3F3470');
  for (let x = 30; x < W; x += Math.round(80 * sx)) lamp(p, x, g.floor, P, true);
  for (const x of [0.12, 0.35, 0.62, 0.9]) tree(p, Math.round(W * x), g.floor, P, 1.4);
  people(p, [[Math.round(W * .2), '#E8B48A', '#C77BA6', '#2A2238'], [Math.round(W * .21) + 5, '#8A5A3A', '#FFD98A', '#2A2238'], [Math.round(W * .5), '#C68B59', '#7FB8FF', '#2A2238'], [Math.round(W * .78), '#F2C9A0', '#8FE3C5', '#2A2238']], g.floor - 7);
  return p;
}

export function tower(p, g, P, kind) {
  const w = Math.round(34 * g.sx), h = Math.round(150 * g.k), cx = Math.round(240 * g.sx), x = cx - Math.floor(w / 2), top = g.base - h;
  if (kind === 'neutral' || kind === 'glitch') {
    const lean = kind === 'glitch' ? .07 : 0;
    for (let y = top; y < g.base; y++) { const off = Math.round((g.base - y) * lean); for (let i = 0; i < w; i++) p.set(x + i + off, y, i >= w - 4 ? '#221D45' : i % 5 === 2 ? '#4B4384' : '#2E2858'); }
    for (let y = top + 22; y < g.base - 4; y += 7) { const off = Math.round((g.base - y) * lean); for (let i = 1; i < w - 4; i++) if (bayer(x + i, y) < .45) p.set(x + i + off, y, Array.isArray(P.win) ? P.win[(i + y) % P.win.length] : P.win); }
    const off = Math.round(h * lean);
    p.rect(x + 4 + off, top - 8, w - 8, 8, '#2E2858'); p.rect(x + 9 + off, top - 14, w - 18, 6, '#2E2858');
    p.rect(cx + off, top - 34, 1, 20, '#2E2858'); p.set(cx + off, top - 35, '#FF6B6B'); p.glow(cx + off, top - 35, 0, 3, '#FF6B6B', .5);
    p.rect(x + 3 + off, top + 4, w - 6, 13, '#1E1A3A'); p.rect(x + 4 + off, top + 5, w - 8, 11, kind === 'glitch' ? '#FF4FA3' : '#FF9F7A');
    p.ctext(cx + off - 1, top + 7, kind === 'glitch' ? 'YSN' : 'SYN', '#1E1A3A');
  }
  return { x, w, top, cx };
}

// ---------- solarpunk (manhã) ----------
export function solarpunk(W, H, o = {}) {
  const g = geo(W, H, o), r = rng(11), p = new Px(W, H), sx = g.sx, k = g.k;
  const P = { sky: ['#6FB8E0', '#8CCBE8', '#AEDCEA', '#CDEBE4', '#EAF0D2', '#FFE4B5'], sun: '#FFF4C2', sunHi: '#FFFFFF', glow: '#FFF0C8', glow2: '#FFF7DE', cloud: '#FFFFFF', cloudShade: '#CFE3EC', cloudHi: '#FFFFFF', hill: '#79C08E', hillLight: '#A6DDB0', hillDark: '#62AC7A', bldg: ['#F1D9B8', '#EBC9C6', '#D3E4D0', '#DCD5EA', '#F4E6C8'], bldgShade: '#C9B59E', rim: '#FFF4E0', win: ['#5D8296', '#86AEBE'], winOff: '#9CC2CF', lit: .5, water: '#78C2DE', waterHi: '#E8F8FF', quay: '#BFA88C', ground: '#7DBF6E', groundHi: '#9ED48A', tree: '#4FA36A', treeShade: '#3C8A56', treeHi: '#7CC88E', trunk: '#7A5236', pole: '#6B7A6E', lamp: '#FFF4C2', green: '#5BB274', green2: '#3C8A56', flower: ['#FF8A80', '#FFD95A', '#F4A6D6', '#FFFFFF'], panel: '#2F5D8A', panelHi: '#8EC9E8', blink: '#FF8A80' };
  p.vgrad(0, 0, W, g.base, P.sky);
  sun(p, Math.round(W * .74), Math.round(70 * k), 14, P);
  cloud(p, Math.round(W * .3), Math.round(44 * k), 110, P); cloud(p, Math.round(W * .58), Math.round(96 * k), 80, P); cloud(p, Math.round(W * .92), Math.round(120 * k), 60, P);
  for (const [x, y] of [[0.47, 30], [0.5, 26], [0.53, 31]]) { const X = Math.round(W * x), Y = Math.round(y * k); p.set(X - 1, Y, '#3B4A5A'); p.set(X, Y + 1, '#3B4A5A'); p.set(X + 1, Y, '#3B4A5A'); }
  hills(p, g, P, 5);
  for (const tx of [0.24, 0.36, 0.84]) { const X = Math.round(W * tx), T = g.hillTop - 4; p.rect(X, T - 26, 1, 30, '#F4F7F2'); p.rect(X - 1, T - 28, 3, 3, '#E2E8E4'); p.line(X, T - 27, X, T - 40, '#F4F7F2'); p.line(X, T - 27, X + 11, T - 21, '#F4F7F2'); p.line(X, T - 27, X - 11, T - 21, '#F4F7F2'); }
  for (const [x, w, h] of BLD) { const X = Math.round(x * sx), Wd = Math.round(w * sx), Hh = Math.round(h * k); const b = building(p, X, g.base, Wd, Hh, P, r); if (r() < .75) garden(p, X, b.top, Wd, P, r, r() < .6); else roofStuff(p, X, b.top, Wd, P, r); }
  const t = { w: Math.round(34 * sx), h: Math.round(150 * k) }; const tx = Math.round(240 * sx) - Math.floor(t.w / 2), tt = g.base - t.h;
  for (let y = tt; y < g.base; y++) for (let i = 0; i < t.w; i++) p.set(tx + i, y, i >= t.w - 4 ? '#C9B08A' : i % 5 === 2 ? '#F2E2C2' : '#E8D2AE');
  for (let y = tt + 24; y < g.base - 6; y += 22) { p.rect(tx - 3, y, t.w + 6, 2, '#C9B08A'); for (let i = -3; i < t.w + 3; i += 3) p.ellipse(tx + i + 1, y - 2, 2, 2, r() < .5 ? P.green : P.green2); for (let i = 0; i < 4; i++) { const vx = tx - 2 + Math.floor(r() * (t.w + 4)); const len = 4 + Math.floor(r() * 9); p.rect(vx, y + 2, 1, len, P.green2); } }
  garden(p, tx, tt, t.w, P, r, false);
  p.rect(tx - 4, tt + 5, t.w + 8, 12, '#7A5236'); p.rect(tx - 3, tt + 6, t.w + 6, 10, '#FFF6E0');
  p.ctext(Math.round(240 * sx), tt + 8, 'NOSSO', '#3C8A56');
  quay(p, g, P); p.reflect(g.base + 2, g.riverB, P.water, .45, 2);
  waterStreaks(p, g, Math.round(W * .74), 30, P.waterHi, r);
  for (const dx of [0.3, 0.34, 0.6]) { const X = Math.round(W * dx), Y = g.base + 12 + Math.floor(r() * 10); p.rect(X, Y, 4, 2, '#FFFFFF'); p.set(X + 3, Y - 1, '#FFFFFF'); p.set(X + 4, Y - 1, '#F2A23A'); }
  ground(p, g, P);
  for (let i = 0; i < 4; i++) { const bx = Math.round(W * (.4 + i * .06)); p.rect(bx, g.floor - 6, 22, 6, '#8A5A3A'); p.rect(bx, g.floor - 6, 22, 1, '#A8704A'); for (let j = 1; j < 22; j += 3) { p.rect(bx + j, g.floor - 9, 1, 3, P.green); p.set(bx + j + 1, g.floor - 10, P.green); if ((i + j) % 4 === 0) p.set(bx + j, g.floor - 11, P.flower[(i + j) % 4]); } }
  for (const x of [0.06, 0.66]) tree(p, Math.round(W * x), g.floor, P, 1.5);
  people(p, [[Math.round(W * .09), '#C68B59', '#FF8A80', '#3B4A5A'], [Math.round(W * .22), '#8A5A3A', '#FFD95A', '#3B4A5A'], [Math.round(W * .52), '#F2C9A0', '#5D8296', '#3B4A5A'], [Math.round(W * .57), '#E8B48A', '#F4A6D6', '#3B4A5A']], g.floor - 7);
  for (const [px0, kx, ky, kc] of [[0.52, 0.47, 60, '#FF8A80'], [0.57, 0.63, 46, '#FFD95A']]) { const X = Math.round(W * kx), Y = Math.round(ky * k); p.poly([[X, Y - 6], [X + 5, Y], [X, Y + 7], [X - 5, Y]], kc); p.line(X, Y - 6, X, Y + 7, '#FFFFFF'); p.curve(X, Y + 7, X + 10, Y + 60, Math.round(W * px0) + 1, g.floor - 5, '#6B7A6E'); }
  const scx = Math.round(W * .3), sb = g.floor + 2;
  p.rect(scx, sb - 30, 2, 30, '#8A5A3A'); p.rect(scx - 10, sb - 24, 22, 2, '#8A5A3A');
  p.rect(scx - 9, sb - 23, 3, 6, '#E8C25A'); p.rect(scx + 8, sb - 23, 3, 6, '#E8C25A');
  p.ellipse(scx + 1, sb - 36, 7, 6, '#C792EA'); p.rect(scx - 2, sb - 38, 1, 2, '#2A2A2A'); p.rect(scx + 4, sb - 38, 1, 2, '#2A2A2A'); p.rect(scx - 1, sb - 33, 5, 1, '#2A2A2A');
  p.rect(scx - 9, sb - 42, 20, 2, '#E8C25A'); p.rect(scx - 4, sb - 46, 10, 4, '#E8C25A'); p.rect(scx - 4, sb - 43, 10, 1, '#C96B4A');
  p.rect(scx + 11, sb - 26, 3, 2, '#3B4A5A');
  const sw = p.measure('APOSENTADO') + 6; p.rect(scx - 50, sb - 14, sw, 11, '#FFF6E0'); p.rect(scx - 50, sb - 14, sw, 1, '#C9A27A'); p.text(scx - 47, sb - 12, 'APOSENTADO', '#3B4A5A');
  const tw = p.measure('SERVIDOR DO BAIRRO') + 10, bx = W - tw - 14, by = g.floor - 20;
  p.rect(bx + 6, by + 12, 2, 8, '#7A5236'); p.rect(bx + tw - 8, by + 12, 2, 8, '#7A5236'); p.rect(bx, by, tw, 13, '#7A5236'); p.rect(bx + 2, by - 2, 3, 2, P.green); p.rect(bx + tw - 10, by - 3, 4, 3, P.green2); p.rect(bx + 1, by + 1, tw - 2, 11, '#E8735A'); p.text(bx + 5, by + 3, 'SERVIDOR DO BAIRRO', '#FFF6E0');
  return p;
}

// ---------- tecnofeudalismo (noite) ----------
export function tecnofeudal(W, H, o = {}) {
  const g = geo(W, H, o), r = rng(21), p = new Px(W, H), sx = g.sx, k = g.k;
  const P = { sky: ['#090718', '#120C2E', '#1C1240', '#2A1752', '#3D1D60', '#5A2668', '#7A3070'], hill: '#1A1238', hillLight: '#2A1F52', hillDark: '#140E2E', bldg: ['#1C1638', '#211A42', '#191433'], bldgShade: '#120E28', rim: '#2A2350', win: '#6A5E9A', winOff: '#251E48', lit: .03, water: '#0C2E46', quay: '#120E28', ground: '#140E2E', groundHi: '#241B4A', blink: '#FF5A5A' };
  p.vgrad(0, 0, W, g.base, P.sky);
  for (let i = 0; i < 90; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * g.base * .6); p.set(x, y, r() < .3 ? '#FFFFFF' : '#8E86B8'); }
  p.glow(Math.round(W * .64), 46, 9, 30, '#3A2A6E', .6); p.disc(Math.round(W * .64), 46, 9, '#EDE6F5'); p.disc(Math.round(W * .64) + 3, 44, 7, '#C9C0DE');
  const cx = Math.round(240 * sx), cw = Math.round(70 * sx), ch = Math.round(160 * k), cxl = cx - Math.floor(cw / 2), ctop = g.base - ch;
  p.dpoly([[cx - 10, ctop - 4], [Math.round(W * .1), 0], [Math.round(W * .2), 0]], '#FFE9A8', .2);
  p.dpoly([[cx + 10, ctop - 4], [Math.round(W * .78), 0], [Math.round(W * .88), 0]], '#FFE9A8', .2);
  hills(p, g, P, 3);
  for (const [x, w, h] of BLD) { const X = Math.round(x * sx), Wd = Math.round(w * sx), Hh = Math.round(h * k); if (X + Wd > cxl - 2 && X < cxl + cw + 2) continue; const b = building(p, X, g.base, Wd, Hh, P, r); roofStuff(p, X, b.top, Wd, P, r); }
  // torres laterais
  for (const tx of [cxl - 18, cxl + cw + 2]) { p.rect(tx, ctop + 40, 16, ch - 40, '#2E2260'); for (let i = 0; i < 16; i += 4) p.rect(tx + i, ctop + 36, 2, 4, '#2E2260'); for (let y = ctop + 48; y < g.base - 10; y += 12) p.rect(tx + 7, y, 2, 4, '#FFB82E'); }
  // castelo central
  for (let y = ctop; y < g.base; y++) for (let i = 0; i < cw; i++) p.set(cxl + i, y, i >= cw - 4 ? '#2B2058' : '#3A2A6E');
  for (let i = 0; i < cw; i += 6) p.rect(cxl + i, ctop - 5, 3, 5, '#3A2A6E');
  for (let y = ctop + 32; y < g.base - 6; y += 4) { p.rect(cxl + 4, y, cw - 10, 1, '#2B1F55'); p.rect(cxl + 4, y + 3, cw - 10, 1, '#30245F'); for (let i = 7; i < cw - 8; i += 6) if (r() < .45) p.set(cxl + i, y + 1, r() < .7 ? '#6CE5FF' : '#FFB82E'); }
  p.rect(cx, ctop - 24, 1, 19, '#C9C0DE'); p.rect(cx + 1, ctop - 24, 11, 6, '#FFB82E'); p.rect(cx + 1, ctop - 21, 11, 1, '#E89A1A');
  p.glow(cx, ctop + 16, 26, 40, '#5A3A7A', .5, .6);
  p.rect(cx - 24, ctop + 6, 48, 20, '#FFB82E'); p.rect(cx - 23, ctop + 7, 46, 18, '#FFC94D'); p.ctext(cx, ctop + 9, 'SYN', '#120B2A', 2);
  // muralha
  const wt = g.base - 34;
  p.rect(0, wt, W, 34, '#241B4A'); for (let i = 0; i < W; i += 8) p.rect(i, wt - 4, 4, 4, '#241B4A');
  for (let y = wt + 3; y < g.base; y += 5) { p.rect(0, y, W, 1, '#1A1338'); for (let i = (y % 10 ? 0 : 6); i < W; i += 12) p.rect(i, y - 4, 1, 4, '#1A1338'); }
  p.rect(cx - 14, wt + 4, 28, 30, '#0B0820'); for (let i = 0; i < 28; i += 4) p.rect(cx - 14 + i, wt + 4, 1, 30, '#B88A2A'); for (let y = wt + 6; y < g.base; y += 5) p.rect(cx - 14, y, 28, 1, '#B88A2A');
  p.line(cx - 18, wt - 2, cx - 26, g.base + 10, '#8E86B8'); p.line(cx + 18, wt - 2, cx + 26, g.base + 10, '#8E86B8');
  const sw = p.measure('LIBERDADE*') + 10, lx = Math.round(W * .23), ly = wt - 40;
  p.rect(lx + 8, ly + 20, 1, wt - ly - 20, '#6B5FA0'); p.rect(lx, ly, sw + 10, 21, '#FFB82E'); p.rect(lx + 1, ly + 1, sw + 8, 19, '#120B2A'); p.text(lx + 6, ly + 3, 'LIBERDADE*', '#FFB82E'); p.text(lx + 6, ly + 12, '*VER TERMOS', '#8E86B8');
  const s2 = 'SEU SCORE: 612', s3 = 'ABAIXO DA MÉDIA', bw = p.measure(s3) + 12, bx = Math.round(W * .7), byy = Math.round(g.base - 120 * k);
  p.glow(bx + bw / 2, byy + 11, 30, 50, '#FFB82E', .12, .5);
  p.rect(bx + bw / 2, byy + 22, 1, 30, '#6B5FA0'); p.rect(bx, byy, bw, 23, '#FFB82E'); p.rect(bx + 1, byy + 1, bw - 2, 21, '#120B2A'); p.ctext(bx + bw / 2, byy + 4, s2, '#FFB82E'); p.ctext(bx + bw / 2, byy + 14, s3, '#C9C0DE');
  // dirigível
  const zx = Math.round(W * .3), zy = 50;
  p.ellipse(zx, zy, 46, 11, '#3A2E78'); p.ellipse(zx, zy - 3, 42, 6, '#4A3C8E'); p.rect(zx + 42, zy - 10, 6, 6, '#2E2260'); p.rect(zx + 42, zy + 4, 6, 6, '#2E2260'); p.rect(zx - 8, zy + 11, 16, 4, '#2E2260'); p.set(zx - 44, zy, '#FF5A5A');
  p.ctext(zx, zy - 3, 'SYN+ PREMIUM', '#FFB82E');
  // fosso
  quay(p, g, P); p.reflect(g.base + 2, g.riverB, P.water, .4, 2);
  waterStreaks(p, g, cx, 30, '#FFB82E', r); waterStreaks(p, g, Math.round(W * .3), 80, '#3FA9C9', r);
  ground(p, g, P);
  const qx = Math.round(W * .2), QP = ['.hh.', '.hh.', 'tttt', 'tttt', 'tttt', '.tt.', '.ll.', '.l.l', '.l.l'];
  p.rect(qx - 4, g.floor - 6, 17 * 8 + 4, 1, '#B88A2A'); for (let x = qx - 4; x < qx + 17 * 8; x += 16) p.rect(x, g.floor - 6, 1, 6, '#B88A2A');
  for (let i = 0; i < 17; i++) { const X = qx + i * 8; p.sprite(X, g.floor - 9, QP, { h: '#B9B4CC', t: i % 2 ? '#5E5884' : '#6E6890', l: '#2E2850' }); if (i % 3 !== 1) { p.set(X + 1, g.floor - 7, '#6CE5FF'); p.glow(X + 1, g.floor - 7, 0, 3, '#6CE5FF', .35); } }
  for (const dx of [-22, 22]) { const X = cx + dx, Y = wt - 14; p.rect(X - 3, Y, 7, 2, '#8E89A8'); p.rect(X - 5, Y - 1, 3, 1, '#8E89A8'); p.rect(X + 3, Y - 1, 3, 1, '#8E89A8'); p.set(X, Y + 1, '#FF5A5A'); p.glow(X, Y + 2, 0, 3, '#FF5A5A', .5); }
  const t = 'ACESSO BÁSICO: FILA', tw = p.measure(t) + 10, ax = qx + 17 * 8 + 14, ay = g.floor - 20;
  p.rect(ax + 6, ay + 12, 1, 8, '#6E6890'); p.rect(ax + tw - 7, ay + 12, 1, 8, '#6E6890'); p.rect(ax, ay, tw, 13, '#8E89A8'); p.text(ax + 5, ay + 3, t, '#120B2A');
  return p;
}

// ---------- era das máquinas (dia frio) ----------
export function maquinas(W, H, o = {}) {
  const g = geo(W, H, o), r = rng(31), p = new Px(W, H), sx = g.sx, k = g.k;
  const P = { sky: ['#EDF1F6', '#E6EBF2', '#DEE5EE', '#E9EEF4', '#F5F7FA'] };
  p.vgrad(0, 0, W, g.base, P.sky);
  p.ctext(Math.round(W / 2), 34, 'OTIMIZANDO HUMANIDADE... 99%', '#5C6170');
  const bw = 220, bx = Math.round(W / 2 - bw / 2); p.rect(bx, 46, bw, 9, '#C9CDD8'); p.rect(bx + 1, 47, bw - 2, 7, '#F5F7FA'); p.rect(bx + 1, 47, Math.round((bw - 2) * .99), 7, '#4FC3F7'); p.drect(bx + 1, 47, Math.round((bw - 2) * .99), 3, '#9BDDFA', .5);
  for (let x = 0; x < W; x++) { const t = g.hillTop + 14; for (let y = t; y < g.base; y++) p.set(x, y, y === t ? '#E8EDF3' : '#DCE3EC'); }
  const slab = (x, w, h, eye) => {
    const top = g.base - h;
    p.rect(x, top, w, h, '#F6F8FB'); p.rect(x + w - 3, top, 3, h, '#D3DAE4'); p.rect(x, top, w, 1, '#FFFFFF');
    const lx = x + Math.floor(w / 2) - 1; for (let y = top + 4; y < g.base - 3; y += 4) p.set(lx, y, (y / 4) % 3 ? '#4FC3F7' : '#B8E6FA');
    if (eye) { p.rect(x + 4, top + 16, w - 8, 2, '#4FC3F7'); p.glow(x + w / 2, top + 17, w / 2 - 4, w / 2 + 6, '#9BDDFA', .3, .25); }
  };
  for (const [x, w, h] of BLD) slab(Math.round(x * sx), Math.round(w * sx), Math.round(h * k));
  slab(Math.round(223 * sx), Math.round(34 * sx), Math.round(150 * k), true);
  // praça (o rio foi aterrado)
  p.rect(0, g.base, W, H - g.base, '#E9EDF3'); p.rect(0, g.base, W, 1, '#D5DCE6');
  for (const y of [4, 10, 18, 29, 43, 60]) if (g.base + y < H) p.rect(0, g.base + y, W, 1, '#DCE2EA');
  for (let i = -12; i <= 12; i++) p.line(W / 2 + i * 14, g.base, W / 2 + i * 60, H, '#DCE2EA');
  for (const x of [0.06, 0.24, 0.94]) { const X = Math.round(W * x), Y = g.floor - 14; p.rect(X - 1, Y + 8, 2, 6, '#B9C2CF'); p.rect(X - 6, Y - 3, 12, 11, '#A9CDB8'); p.rect(X - 6, Y - 3, 12, 1, '#C3E0CE'); p.rect(X + 3, Y - 3, 3, 11, '#8FB8A0'); }
  // vitrine
  const vx = Math.round(W * .42), gw = 66, gh = 58, gt = g.floor - 8 - gh;
  p.rect(vx - gw / 2 - 4, gt + gh, gw + 8, 3, '#D3DAE4'); p.rect(vx - gw / 2 - 2, gt + gh + 3, gw + 4, 5, '#E3E7EE'); p.rect(vx + gw / 2 - 2, gt + gh + 3, 4, 5, '#D3DAE4');
  const HUM = ['....hhh.....', '...hsss.....', '...ssss.....', '....ss......', '...bbbb.....', '..bbbbbbss..', '..bbbb..pp..', '..bbbb..pp..', '..bbbb......', '..cccccc....', '..ccc.cc....', '..cc...c....', '..cc...c....', '..kk...kk...'];
  p.rect(vx - 10, gt + 30, 22, 3, '#8A8FA0'); p.rect(vx - 9, gt + 33, 2, 25, '#8A8FA0'); p.rect(vx + 9, gt + 33, 2, 25, '#8A8FA0');
  p.sprite(vx - 10, gt + 4, HUM, { h: '#3B2A20', s: '#C68B59', b: '#5A6BA0', c: '#3B4A6A', p: '#2A2A2A', k: '#2A2A2A' }, 2);
  p.set(vx + 7, gt + 15, '#4FC3F7'); p.set(vx + 8, gt + 15, '#4FC3F7');
  p.drect(vx - gw / 2, gt, gw, gh, '#D5ECF6', .3);
  p.rect(vx - gw / 2 - 1, gt - 1, gw + 2, 1, '#B9C2CF'); p.rect(vx - gw / 2 - 1, gt, 1, gh, '#B9C2CF'); p.rect(vx + gw / 2, gt, 1, gh, '#B9C2CF');
  for (let i = 0; i < 12; i++) { p.set(vx - gw / 2 + 5 + i, gt + 17 - i, '#FFFFFF'); p.set(vx - gw / 2 + 5 + i, gt + 24 - i, '#FFFFFF'); }
  const pl1 = 'USUÁRIO LEGADO', pl2 = 'SUPORTE ENCERRADO', pw = p.measure(pl2) + 14, plx = vx + gw / 2 + 14, py = g.floor - 30;
  p.rect(plx + pw / 2 - 1, py + 22, 2, 8, '#B9C2CF');
  p.rect(plx, py, pw, 22, '#C9CDD8'); p.rect(plx + 1, py + 1, pw - 2, 20, '#FFFFFF'); p.ctext(plx + pw / 2, py + 4, pl1, '#2A2D38'); p.ctext(plx + pw / 2, py + 13, pl2, '#5C6170');
  const dx = vx - gw / 2 - 14, dy = gt + 4;
  p.rect(dx - 6, dy - 3, 5, 1, '#8A8FA0'); p.rect(dx + 4, dy - 3, 5, 1, '#8A8FA0'); p.rect(dx, dy - 2, 3, 2, '#8A8FA0'); p.rect(dx - 4, dy, 11, 4, '#E3E7EE'); p.rect(dx - 4, dy + 4, 11, 1, '#C9CDD8'); p.set(dx - 2, dy + 2, '#4FC3F7');
  p.line(dx + 4, dy + 5, dx + 8, dy + 11, '#8A8FA0'); p.rect(dx + 7, dy + 11, 6, 3, '#F7B2C8'); p.drect(dx + 6, dy + 13, 8, 2, '#F7B2C8', .5);
  const cxr = Math.round(W * .8), cyr = Math.round(H * .5);
  for (let i = 0; i < 8; i++) p.set(cxr - 40 + i * 5, cyr + 34 - i * 4, '#B9B9C9');
  const ARROW = ['#', '##', '#o#', '#oo#', '#ooo#', '#oooo#', '#ooooo#', '#oo####', '#o#', '##.#', '#..#', '...#', '...##'];
  p.sprite(cxr, cyr, ARROW.map(s => s.padEnd(7, '.')), { '#': '#0E0F1A', o: '#FFFFFF' }, 2);
  return p;
}
// ---------- deriva (entardecer com defeito) ----------
export function deriva(W, H, o = {}) {
  const g = geo(W, H, o), r = rng(41), p = new Px(W, H), sx = g.sx, k = g.k;
  const P = { sky: ['#24103A', '#3E1650', '#5B1F66', '#80296C', '#A33A6E', '#CC5470', '#E8736A', '#F7A267'], cloud: '#E86AA0', cloudShade: '#A33A6E', cloudHi: '#FFB3C7', hill: '#4A1A5A', hillLight: '#6A2A72', hillDark: '#3A1248', bldg: ['#3C2A6E', '#2E5E6E', '#5B1F66', '#2B3A6A'], bldgShade: '#1E0F2E', rim: '#7A4A9A', win: ['#FFD95A', '#4FE3D0', '#FF4FA3'], winOff: '#2A1A40', lit: .5, water: '#2B1240', quay: '#1E0F2E', ground: '#1E0F2E', groundHi: '#3A1A4A' };
  p.vgrad(0, 0, W, g.base, P.sky);
  const sX = Math.round(W * .62), sY = g.base - Math.round(80 * k);
  for (const [dx, c] of [[-5, '#4FE3D0'], [5, '#FF4FA3'], [0, '#FFD95A']]) { p.disc(sX + dx, sY, 15, c); }
  p.glow(sX, sY, 15, 40, '#F7A267', .3);
  cloud(p, Math.round(W * .2), 58, 100, P); cloud(p, Math.round(W * .52), 30, 70, P);
  hills(p, g, P, 9);
  for (const [x, w, h] of BLD) { const X = Math.round(x * sx), Wd = Math.round(w * sx), Hh = Math.round(h * k); const lean = (r() - .5) * .3; const b = building(p, X, g.base, Wd, Hh, P, r, { lean }); if (r() < .5) p.rect(X + b.topOff + 3, b.top - 3, 6, 2, '#3A3A4E'); }
  tower(p, g, { win: ['#FFD95A', '#4FE3D0', '#FF4FA3'] }, 'glitch');
  // fios embolados
  const p1 = Math.round(W * .2), p2 = Math.round(W * .78), pt = g.base - 46;
  p.rect(p1, pt, 2, 46, '#120A1C'); p.rect(p2, pt + 4, 2, 42, '#120A1C'); p.rect(p1 - 4, pt, 10, 1, '#120A1C'); p.rect(p2 - 4, pt + 4, 10, 1, '#120A1C');
  for (const [a, b, c] of [[0, 40, 6], [2, -20, 4], [4, 30, 8], [-2, 60, 2]]) p.curve(p1 + 1, pt + 1 + a, (p1 + p2) / 2 + b, pt + 40 - b / 2, p2 + 1, pt + 5 + c, '#120A1C');
  const shx = Math.round((p1 + p2) / 2 + 8); p.rect(shx, pt + 26, 1, 5, '#E8E6DF'); p.rect(shx + 4, pt + 24, 1, 6, '#E8E6DF'); p.rect(shx - 2, pt + 31, 4, 2, '#F4F1EA'); p.rect(shx + 3, pt + 30, 4, 2, '#F4F1EA');
  // semáforo
  const sfx = Math.round(W * .56); p.rect(sfx, g.base - 22, 1, 22, '#120A1C'); p.rect(sfx - 3, g.base - 38, 7, 17, '#120A1C');
  for (const [i, c] of [[0, '#FF4F4F'], [1, '#FFD95A'], [2, '#4FE3A0']]) { p.rect(sfx - 1, g.base - 36 + i * 5, 3, 3, c); p.glow(sfx, g.base - 35 + i * 5, 1, 5, c, .3); }
  // flutuantes
  const TOAST = ['....bb......', '...bbbb.....', 'wwwwwwwwwww.', 'wkkwwwkkwwgw', 'wwwwwwwwwwgw', 'wwwwwwpwwwww', 'wwwwwppwwwww', 'wwwwwwwwwwww', '.s........s.'];
  p.sprite(Math.round(W * .3), 70, TOAST, { b: '#E8B45A', w: '#E8E6DF', k: '#2B1240', g: '#8A8FA0', p: '#FF4FA3', s: '#8A8FA0' }, 2);
  const fx = Math.round(W * .36), fy = 112;
  p.rect(fx, fy, 16, 30, '#DDEFF5'); p.rect(fx, fy + 12, 16, 1, '#9FB3C2'); p.rect(fx + 1, fy + 1, 14, 10, '#FFF6C8'); p.rect(fx + 3, fy + 3, 3, 6, '#FFFFFF'); p.rect(fx + 8, fy + 5, 4, 4, '#FF8A80');
  p.rect(fx + 16, fy - 2, 8, 34, '#C9D6E0'); p.dpoly([[fx + 24, fy], [fx + 50, fy - 14], [fx + 52, fy + 40], [fx + 24, fy + 30]], '#FFF6C8', .3);
  const spx = Math.round(W * .62), spy = 54; p.rect(spx, spy, 8, 11, '#3A3A4E'); p.rect(spx, spy - 1, 8, 1, '#4FE3D0'); for (const d of [11, 14]) { p.rect(spx + d, spy + 2, 1, 7 - (d - 11), '#4FE3D0'); }
  for (const [x, y] of [[0.24, 22], [0.27, 18], [0.3, 25], [0.33, 16], [0.36, 23]]) { const X = Math.round(W * x); p.set(X, y, '#120A1C'); p.set(X + 2, y, '#120A1C'); p.set(X + 1, y + 1, '#120A1C'); p.set(X, y + 2, '#120A1C'); p.set(X + 2, y + 2, '#120A1C'); }
  // janelas de erro em cascata
  for (let i = 0; i < 3; i++) { const ex = Math.round(W * .72) + i * 8, ey = 46 + i * 9, ew = p.measure('NÃO RESPONDENDO') + 12; p.rect(ex - 1, ey - 1, ew + 2, 30, '#120A1C'); p.rect(ex, ey, ew, 28, '#F4F1EA'); p.rect(ex, ey, ew, 6, '#FF4FA3'); if (i === 2) { p.text(ex + 6, ey + 10, 'NÃO RESPONDENDO', '#2B1240'); p.text(ex + 6, ey + 19, '(NEM VAI)', '#80296C'); } }
  quay(p, g, P); p.reflect(g.base + 2, g.riverB, P.water, .35, 5);
  ground(p, g, P);
  p.ellipse(Math.round(W * .5), g.floor - 8, 70, 7, '#3A1A4A'); p.ellipse(Math.round(W * .5), g.floor - 8, 66, 5, P.ground); p.disc(Math.round(W * .5), g.floor - 8, 2, '#4FE3D0');
  for (let a = 0; a < 6.28; a += .5) p.set(Math.round(W * .5 + Math.cos(a) * 68), Math.round(g.floor - 8 + Math.sin(a) * 6), '#FF4FA3');
  const carx = Math.round(W * .5) + 46, cary = g.floor - 7; p.rect(carx, cary + 2, 14, 5, '#4FE3D0'); p.rect(carx + 3, cary - 1, 8, 3, '#4FE3D0'); p.rect(carx + 4, cary, 6, 2, '#2B1240'); p.rect(carx + 1, cary + 7, 3, 2, '#120A1C'); p.rect(carx + 10, cary + 7, 3, 2, '#120A1C'); p.drect(carx + 16, cary + 4, 8, 3, '#8A8FA0', .4);
  people(p, [[Math.round(W * .12), '#C68B59', '#4FE3D0', '#120A1C'], [Math.round(W * .2), '#F2C9A0', '#FFD95A', '#120A1C'], [Math.round(W * .86), '#8A5A3A', '#FF4FA3', '#120A1C']], g.floor - 7);
  for (const x of [0.12, 0.2, 0.86]) p.text(Math.round(W * x) - 1, g.floor - 17, '?', '#F4F1EA');
  for (const [y, h, dx] of [[24, 3, 12], [112, 2, -18], [140, 4, 9], [188, 2, -7], [Math.round(g.base + 10), 3, 15]]) p.shiftRows(Math.round(y * k), h, dx);
  return p;
}

// ---------- só mais um SaaS (foto de banco) ----------
export function saas(W, H, o = {}) {
  const r = rng(51), p = new Px(W, H, '#E9E1D3');
  p.vgrad(0, 0, W, 200, ['#E2D9CA', '#E9E1D3', '#EDE6D9']);
  const wx = 300, wy = 18, ww = 160, wh = 132;
  p.rect(wx - 3, wy - 3, ww + 6, wh + 6, '#B5AFA0'); p.vgrad(wx, wy, ww, wh, ['#CFDDE8', '#DCE6EE', '#E8EEF2']);
  for (let i = 0; i < 9; i++) { const bx = wx + 6 + i * 17, bh = 30 + Math.floor(r() * 50); p.drect(bx, wy + wh - bh, 14, bh, '#B7C4D0', .6); }
  for (let y = wy; y < wy + 70; y += 4) { p.rect(wx, y, ww, 3, '#F4F1EA'); p.rect(wx, y + 3, ww, 1, '#CFC6B6'); }
  p.rect(wx + ww / 2 - 1, wy, 3, wh, '#B5AFA0');
  p.dpoly([[wx, wy + 70], [wx + ww, wy + 70], [wx + 40, 300], [wx - 180, 300]], '#F7F1E4', .28);
  const px = 108, py = 28; p.rect(px, py, 92, 98, '#3D3A33'); p.rect(px + 2, py + 2, 88, 94, '#FFFFFF'); p.vgrad(px + 5, py + 5, 82, 62, ['#BFD3E4', '#DCE6EE']);
  p.poly([[px + 5, py + 67], [px + 34, py + 24], [px + 48, py + 40], [px + 60, py + 30], [px + 87, py + 67]], '#8A9AAA'); p.poly([[px + 29, py + 32], [px + 34, py + 24], [px + 40, py + 32]], '#FFFFFF');
  p.drect(px + 5, py + 50, 82, 17, '#6E7E8E', .5); p.ctext(px + 46, py + 75, 'SINERGIA', '#2A2A2A'); p.ctext(px + 46, py + 86, 'JUNTOS SOMOS +', '#8A847A');
  const ccx = 236, ccy = 52; p.disc(ccx, ccy, 14, '#3D3A33'); p.disc(ccx, ccy, 12, '#FFFFFF'); p.rect(ccx, ccy - 10, 1, 10, '#2A2A2A'); p.rect(ccx - 7, ccy, 7, 1, '#2A2A2A'); p.set(ccx, ccy, '#C9403A');
  for (let a = 0; a < 12; a++) p.set(ccx + Math.round(Math.sin(a * Math.PI / 6) * 11), ccy - Math.round(Math.cos(a * Math.PI / 6) * 11), '#8A847A');
  const plx = 40, ply = 200; p.rect(plx - 9, ply - 14, 20, 14, '#C96B4A'); p.rect(plx - 10, ply - 15, 22, 3, '#A8553A');
  for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i - 5.5) * .25, len = 20 + (i % 3) * 8; const ex = plx + Math.cos(a) * len, ey = ply - 15 + Math.sin(a) * len; p.line(plx, ply - 15, ex, ey, i % 2 ? '#3FAF84' : '#2F8A64'); p.ellipse(Math.round(ex), Math.round(ey), 3, 2, i % 2 ? '#5BC495' : '#3FAF84'); }
  p.rect(0, 200, W, 2, '#B59A80'); p.vgrad(0, 202, W, H - 202, ['#CDBBA0', '#C4B092', '#B9A486']);
  for (let i = 0; i < 14; i++) { const y = 206 + Math.floor(r() * 90), x = Math.floor(r() * W); p.drect(x, y, 40 + Math.floor(r() * 80), 1, '#AE9878', .6); }
  const lx = 330, ly = 152; p.rect(lx, ly, 84, 46, '#3D3A33'); p.rect(lx + 3, ly + 3, 78, 40, '#F4F1EA'); p.rect(lx - 6, ly + 46, 96, 5, '#9A9A9A'); p.rect(lx - 6, ly + 50, 96, 1, '#7A7A7A');
  p.text(lx + 7, ly + 7, 'MRR +0,3%', '#2A2A2A'); for (let i = 0; i < 64; i++) p.set(lx + 8 + i, ly + 34 - Math.round(i * .05 + Math.sin(i * .5) * 1.2), '#3FAF84'); p.rect(lx + 70, ly + 30, 3, 3, '#3FAF84');
  p.rect(lx + 64, ly + 5, 13, 12, '#FFE58A'); p.rect(lx + 66, ly + 8, 8, 1, '#B8A040'); p.rect(lx + 66, ly + 11, 6, 1, '#B8A040');
  const mx = 430, my = 176; p.rect(mx, my, 18, 22, '#FFFFFF'); p.rect(mx + 18, my + 5, 4, 2, '#FFFFFF'); p.rect(mx + 21, my + 5, 2, 10, '#FFFFFF'); p.rect(mx + 18, my + 13, 4, 2, '#FFFFFF'); p.rect(mx + 15, my, 3, 22, '#E3DED4'); p.ctext(mx + 8, my + 8, '#1', '#2F5D8A');
  // aperto de mão
  const hy = 232;
  p.rect(40, hy, 160, 26, '#2E3A5A'); p.rect(40, hy, 160, 3, '#3E4C72'); p.drect(40, hy + 18, 160, 8, '#1F2840', .55); for (let i = 48; i < 200; i += 22) p.drect(i, hy + 4, 3, 14, '#3E4C72', .4);
  p.rect(196, hy + 1, 3, 24, '#C9A24B'); p.rect(199, hy + 1, 8, 24, '#FFFFFF'); p.drect(199, hy + 18, 8, 7, '#E3DED4', .6);
  p.rect(207, hy + 1, 34, 22, '#D9A47E'); for (const yy of [6, 11, 16]) p.rect(214, hy + yy, 24, 1, '#B8845E'); p.drect(207, hy + 17, 34, 6, '#C08A64', .5);
  p.rect(280, hy - 6, W - 280, 26, '#5A5E68'); p.rect(280, hy - 6, W - 280, 3, '#6E737E'); p.drect(280, hy + 12, W - 280, 8, '#40434B', .55);
  p.rect(273, hy - 5, 7, 24, '#FFFFFF'); p.drect(273, hy + 12, 7, 7, '#E3DED4', .6);
  p.rect(236, hy - 4, 37, 22, '#C68B59'); for (const yy of [1, 6, 11]) p.rect(240, hy + yy, 28, 1, '#A8704A'); p.drect(236, hy + 12, 37, 6, '#B07648', .5);
  p.rect(226, hy - 7, 14, 6, '#C68B59'); p.rect(226, hy - 7, 14, 1, '#D99A68');
  if (!o.bare) for (let i = 0; i < 6; i++) for (let j = -1; j < 4; j++) { const x = j * 170 + (i * 60) % 170 - 20, y = 18 + i * 48; p.text(x, y, 'AMOSTRA', '#FFFFFF', 3, .26); }
  if (!o.bare) p.text(W - p.measure('IMAGEM MERAMENTE ILUSTRATIVA') - 8, H - 30, 'IMAGEM MERAMENTE ILUSTRATIVA', '#7A6A58');
  return p;
}
