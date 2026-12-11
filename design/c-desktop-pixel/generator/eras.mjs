// Cidade base por era (1-5), o final Desligamento e o SaaS em tela cheia.
// Mesma geografia de scenes.mjs: os prédios de BLD ficam onde estão; muda a hora do dia e o que a SYN construiu.
import { Px, rng, mix, bayer } from './px.mjs';
import * as S from './scenes.mjs';
const { BLD } = S;
const TOWER_X = [223, 257]; // faixa da torre em coordenadas 480

function stars(p, n, yMax, r, cols = ['#FFFFFF', '#AFC0FF', '#8A93C8']) { for (let i = 0; i < n; i++) p.set(Math.floor(r() * p.w), Math.floor(r() * yMax), cols[Math.floor(r() * cols.length)]); }
function city(p, g, P, r, o = {}) {
  for (const [x, w, h] of BLD) {
    const X = Math.round(x * g.sx), Wd = Math.round(w * g.sx), Hh = Math.round(h * g.k * (o.hScale ?? 1));
    const b = S.building(p, X, g.base, Wd, Hh, P, r, o.lean ? { lean: (r() - .5) * o.lean } : {});
    if (o.roof) o.roof(X, b.top, Wd, Hh); else S.roofStuff(p, X, b.top, Wd, P, r);
  }
}
function waterfront(p, g, P, r, sunX, streak) {
  S.quay(p, g, P); p.reflect(g.base + 2, g.riverB, P.water, P.waterAmt ?? .42, 2);
  if (streak) S.waterStreaks(p, g, sunX, 26, streak, r);
  S.ground(p, g, P); S.railing(p, { riverB: g.riverB + 4 }, P.groundHi);
}
function house(p, cx, base, P) { // a garagem do começo
  const w = 46, h = 22, x = cx - w / 2;
  p.poly([[x - 4, base - h], [cx, base - h - 16], [x + w + 4, base - h]], P.roof); p.rect(x - 4, base - h, w + 8, 2, P.roofShade);
  p.rect(x, base - h + 2, w, h - 2, P.wall); p.rect(x + w - 3, base - h + 2, 3, h - 2, P.wallShade);
  p.rect(x + 5, base - 16, 22, 16, '#14102A'); // porta da garagem aberta pela metade
  p.rect(x + 5, base - 16, 22, 7, P.door); for (let i = 0; i < 7; i += 2) p.rect(x + 5, base - 16 + i, 22, 1, P.doorShade);
  p.glow(x + 16, base - 4, 4, 16, P.glowIn, .5, .5);
  p.rect(x + 11, base - 6, 9, 1, '#2A2440'); p.rect(x + 12, base - 9, 7, 3, '#9FE7FF'); p.rect(x + 13, base - 8, 5, 1, '#FFFFFF');
  p.sprite(x + 21, base - 9, ['.h.', '.h.', 'ttt', 'ttt', '.l.'], { h: '#C68B59', t: '#E8590C', l: '#14102A' });
  p.rect(x + 32, base - h + 6, 8, 6, P.winLit); p.rect(x + 35, base - h + 6, 1, 6, P.wallShade); p.rect(x + 32, base - h + 9, 8, 1, P.wallShade);
  p.rect(x + 31, base - 3, 10, 3, P.winLit); p.rect(x + 31, base - 3, 10, 1, P.wallShade); // janela do porão
  p.rect(x + 6, base - h - 1, 20, 7, '#C9A27A'); p.rect(x + 7, base - h, 18, 5, '#E8D2AE'); p.text(x + 8, base - h - 1, 'SYN', '#E8590C');
  p.rect(cx + 8, base - h - 12, 4, 8, P.roofShade);
}
function crane(p, x, base, top, P) {
  for (let y = top; y < base; y++) { p.set(x, y, P.crane); p.set(x + 4, y, P.crane); if ((y - top) % 4 === 0) p.line(x, y, x + 4, y + 4 < base ? y + 4 : y, P.crane); }
  p.rect(x - 30, top, 60, 2, P.crane); for (let i = -30; i < 30; i += 4) p.line(x + i, top, x + i + 4, top - 3, P.crane); p.rect(x - 30, top - 3, 60, 1, P.crane);
  p.rect(x - 28, top + 2, 6, 5, P.craneDark); p.line(x + 22, top + 2, x + 22, top + 30, P.cable); p.rect(x + 19, top + 30, 7, 4, P.craneDark);
  p.rect(x - 1, top - 10, 7, 8, P.crane); p.rect(x, top - 9, 5, 4, '#BFE3FF');
}
function infinity(p, x, y, c) { p.sprite(x, y, ['.##...##.', '#..#.#..#', '#...#...#', '#..#.#..#', '.##...##.'], { '#': c }); return 10; }

// ---------- era 1: script de garagem (madrugada) ----------
export function era1(W, H, o = {}) {
  const g = S.geo(W, H, o), r = rng(101), p = new Px(W, H);
  const P = { sky: ['#0B0E24', '#10153A', '#161D4A', '#1E2758', '#283366', '#353F72'], hill: '#151B3C', hillLight: '#202852', hillDark: '#10142E', bldg: ['#1A2046', '#1E254E', '#171C40'], bldgShade: '#10142E', rim: '#2A3366', win: ['#FFD98A', '#FFE7B0', '#F7C5AA'], winOff: '#232B58', lit: .1, blink: '#FF6B6B', water: '#121838', waterAmt: .5, quay: '#10142E', ground: '#0E1230', groundHi: '#1E2552', tree: '#1C2E40', treeShade: '#14222F', treeHi: '#2A4256', trunk: '#120E20', pole: '#0A0C1E', lamp: '#FFD9A0' };
  p.vgrad(0, 0, W, g.base, P.sky); stars(p, 140, g.base * .7, r);
  p.glow(Math.round(W * .18), 52, 10, 34, '#2A3A78', .55); p.disc(Math.round(W * .18), 52, 10, '#F4EFD8'); p.disc(Math.round(W * .18) + 5, 49, 9, P.sky[0]);
  S.hills(p, g, P, 11);
  for (const [x, w, h] of BLD) { const X = Math.round(x * g.sx), Wd = Math.round(w * g.sx), Hh = Math.round(h * g.k); const b = S.building(p, X, g.base, Wd, Hh, P, r); S.roofStuff(p, X, b.top, Wd, P, r); }
  const cx = Math.round(240 * g.sx), lx = Math.round(TOWER_X[0] * g.sx) - 10, lw = Math.round((TOWER_X[1] - TOWER_X[0]) * g.sx) + 20;
  p.rect(lx, g.base - 1, lw, 1, '#2A3366'); for (let x = lx; x < lx + lw; x += 4) p.rect(x, g.base - 7, 1, 7, '#2A3366'); p.rect(lx, g.base - 6, lw, 1, '#2A3366');
  house(p, cx, g.base, { roof: '#3A2A4E', roofShade: '#2A1E3A', wall: '#C9B8A0', wallShade: '#A8967E', door: '#8A7A66', doorShade: '#76685A', glowIn: '#E8590C', winLit: '#FFD98A' });
  const bx = Math.round(396 * g.sx), by = g.base - Math.round(52 * g.k) - 24;
  p.rect(bx + 8, by + 13, 2, 12, P.bldgShade); p.rect(bx + 60, by + 13, 2, 12, P.bldgShade); p.rect(bx, by, 72, 14, '#10142E'); p.rect(bx + 1, by + 1, 70, 12, '#3A4272'); p.ctext(bx + 36, by + 4, 'ALUGA-SE', '#8A93C8');
  waterfront(p, g, P, r, cx, '#E8590C');
  for (let x = 40; x < W; x += Math.round(110 * g.sx)) S.lamp(p, x, g.floor, P, true);
  for (const x of [0.1, 0.32, 0.66, 0.9]) S.tree(p, Math.round(W * x), g.floor, P, 1.4);
  const cat = Math.round(W * .55); p.sprite(cat, g.floor - 5, ['#...#', '#####', '#.#.#', '#####', '.#.#.'], { '#': '#0A0C1E' }); p.set(cat + 1, g.floor - 3, '#FFD98A'); p.set(cat + 3, g.floor - 3, '#FFD98A');
  return p;
}

// ---------- era 2: startup de IA (manhã) ----------
export function era2(W, H, o = {}) {
  const g = S.geo(W, H, o), r = rng(202), p = new Px(W, H);
  const P = { sky: ['#7FB6E6', '#98C6EC', '#B4D6EF', '#D2E4EE', '#ECEBE2', '#FFE2C4'], glow: '#FFE9C8', glow2: '#FFF4DE', sun: '#FFF6D8', sunHi: '#FFFFFF', cloud: '#FFFFFF', cloudShade: '#C9DCEC', cloudHi: '#FFFFFF', hill: '#8FB7C8', hillLight: '#AFD0DA', hillDark: '#7DA6B8', bldg: ['#E6D8EE', '#D8E2F0', '#F0E2D4', '#DCD2E8'], bldgShade: '#B8AFCB', rim: '#FFFFFF', win: ['#9CC8E8', '#C2E0F4'], winOff: '#7FA9C9', lit: .45, water: '#86BCE0', waterAmt: .45, quay: '#B8AFCB', ground: '#9AA6C0', groundHi: '#B6C0D6', tree: '#6FAE84', treeShade: '#58966E', treeHi: '#92CCA2', trunk: '#6E5A4A', pole: '#7A7E96', lamp: '#FFFFFF', crane: '#F2A23A', craneDark: '#C9801E', cable: '#5A5E78', blink: '#FF8A80' };
  p.vgrad(0, 0, W, g.base, P.sky);
  S.sun(p, Math.round(W * .16), Math.round(70 * g.k), 15, P);
  S.cloud(p, Math.round(W * .45), Math.round(40 * g.k), 100, P); S.cloud(p, Math.round(W * .8), Math.round(70 * g.k), 80, P); S.cloud(p, Math.round(W * .3), Math.round(120 * g.k), 56, P);
  S.hills(p, g, P, 5);
  for (const [x, w, h] of BLD) { const X = Math.round(x * g.sx), Wd = Math.round(w * g.sx), Hh = Math.round(h * g.k); const b = S.building(p, X, g.base, Wd, Hh, P, r); S.roofStuff(p, X, b.top, Wd, P, r); }
  const cx = Math.round(240 * g.sx), tw = Math.round(34 * g.sx), th = Math.round(78 * g.k), tx = cx - tw / 2, tt = g.base - th;
  for (let y = tt; y < g.base; y++) for (let i = 0; i < tw; i++) p.set(tx + i, y, i >= tw - 4 ? '#7FA9C9' : (y - tt) % 6 === 0 ? '#E8F4FC' : bayer(tx + i, y) < .25 ? '#C2E0F4' : '#9CC8E8');
  p.glow(tx + 8, tt + 18, 0, 10, '#FFFFFF', .6);
  p.rect(tx + 6, tt - 9, tw - 12, 10, '#2A2440'); p.rect(tx + 7, tt - 8, tw - 14, 8, '#7048E8'); p.ctext(cx, tt - 8, 'SYN', '#FFFFFF');
  for (let y = tt - 30; y < tt; y += 3) for (let i = 0; i < tw; i += 6) p.rect(tx + i, y, 1, 3, '#B8AFCB'); for (let y = tt - 30; y < tt; y += 10) p.rect(tx, y, tw, 1, '#B8AFCB');
  crane(p, tx + tw + 10, g.base, tt - 46, P);
  const ban = 'ESTAMOS CONTRATANDO', bw = p.measure(ban) + 8, bxb = cx - bw / 2, byb = tt + 30;
  p.rect(bxb, byb, bw, 11, '#FFFFFF'); p.rect(bxb, byb, bw, 1, '#7048E8'); p.rect(bxb, byb + 10, bw, 1, '#7048E8'); p.text(bxb + 4, byb + 2, ban, '#4A2FB8');
  const bx = Math.round(396 * g.sx), by = g.base - Math.round(52 * g.k) - 24;
  p.rect(bx + 8, by + 13, 2, 12, P.bldgShade); p.rect(bx + 60, by + 13, 2, 12, P.bldgShade); p.rect(bx - 6, by, 84, 14, '#2A2440'); p.rect(bx - 5, by + 1, 82, 12, '#FFF6E0'); p.ctext(bx + 36, by + 4, 'PRO MAX ULTRA', '#7048E8');
  waterfront(p, g, P, r, Math.round(W * .16), '#FFFFFF');
  for (let x = 40; x < W; x += Math.round(110 * g.sx)) S.lamp(p, x, g.floor, P, false);
  for (const x of [0.08, 0.36, 0.64, 0.92]) S.tree(p, Math.round(W * x), g.floor, P, 1.4);
  const ppl = []; for (const x of [.14, .19, .27, .45, .5, .53, .72, .77, .84]) ppl.push([Math.round(W * x), ['#C68B59', '#F2C9A0', '#8A5A3A', '#E8B48A'][Math.floor(r() * 4)], ['#7048E8', '#FF8A80', '#5D8296', '#FFD95A', '#2A2440'][Math.floor(r() * 5)], '#3B3A5A']);
  S.people(p, ppl, g.floor - 7);
  return p;
}

// ---------- era 3: big tech (entardecer) = a cidade neutra ----------
export function era3(W, H, o = {}) { return S.neutral(W, H, o); }

// ---------- era 4: infraestrutura planetária (noite verde) ----------
export function era4(W, H, o = {}) {
  const g = S.geo(W, H, o), r = rng(404), p = new Px(W, H);
  const P = { sky: ['#04121A', '#071C26', '#0B2833', '#0F3540', '#14434B', '#1B5452'], hill: '#0A2A30', hillLight: '#12403F', hillDark: '#072026', bldg: ['#0E2A32', '#12313A', '#0B242B'], bldgShade: '#071A20', rim: '#1F5A58', win: ['#2FE0A8', '#0CA678', '#9FF5D6'], winOff: '#103038', lit: .55, blink: '#2FE0A8', water: '#082028', waterAmt: .45, quay: '#071A20', ground: '#061418', groundHi: '#0F3038', tree: '#0E3A34', treeShade: '#0A2A26', treeHi: '#17524A', trunk: '#061014', pole: '#041014', lamp: '#9FF5D6' };
  p.vgrad(0, 0, W, g.base, P.sky); stars(p, 90, g.base * .5, r, ['#DFFFF3', '#7FD8C0']);
  const sx0 = Math.round(W * .22 - p.measure('SYN', 4) / 2); { const t = new Px(W, 60); t.text(sx0, 16, 'SYN', '#FFFFFF', 4); for (let y = 0; y < 60; y++) for (let x = 0; x < W; x++) if (t.d[(y * W + x) * 4 + 3] && (x + y) % 4 === 0) { p.set(x, y + 4, '#DFFFF3'); } }
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI; p.set(Math.round(W * .5 + Math.cos(a) * W * .46), Math.round(70 - Math.sin(a) * 50), '#7FD8C0'); }
  S.hills(p, g, P, 4);
  for (const hx of [.08, .2, .82, .93]) { const X = Math.round(W * hx), Y = g.hillTop - 2; p.rect(X, Y - 8, 14, 8, '#163E44'); p.rect(X, Y - 8, 14, 1, '#2A6A66'); for (let i = 2; i < 13; i += 3) p.set(X + i, Y - 5, '#2FE0A8'); }
  const cx = Math.round(240 * g.sx), tw = Math.round(36 * g.sx), th = Math.round(176 * g.k), tx = cx - Math.floor(tw / 2), tt = g.base - th;
  const roofs = [];
  city(p, g, P, r, { roof: (X, top, Wd) => { roofs.push([X + Wd / 2, top]); p.rect(X + 3, top - 4, 7, 4, '#0B242B'); p.rect(X + 4, top - 3, 5, 2, '#0CA678'); p.set(X + 6, top - 3, '#DFFFF3'); } });
  for (let y = tt; y < g.base; y++) for (let i = 0; i < tw; i++) p.set(tx + i, y, i >= tw - 4 ? '#0A2228' : i % 6 === 2 ? '#1A4A4E' : '#123A40');
  for (let y = tt + 20; y < g.base - 4; y += 5) for (let i = 2; i < tw - 5; i += 3) if (bayer(i, y) < .6) p.set(tx + i, y, '#2FE0A8');
  p.ellipse(cx, tt - 14, 22, 5, '#0F3540'); p.ellipse(cx, tt - 14, 20, 3, '#04121A'); p.rect(cx - 1, tt - 40, 3, 40, '#123A40'); p.disc(cx, tt - 42, 3, '#2FE0A8'); p.glow(cx, tt - 42, 3, 12, '#2FE0A8', .4);
  p.rect(tx + 3, tt + 4, tw - 6, 13, '#041014'); p.rect(tx + 4, tt + 5, tw - 8, 11, '#0CA678'); p.ctext(cx, tt + 7, 'SYN', '#041014');
  for (const [rx, ry] of roofs) { if (Math.abs(rx - cx) < 20) continue; p.curve(cx + (rx < cx ? -tw / 2 : tw / 2), tt + 24, (cx + rx) / 2, Math.max(tt + 24, ry) + 18, rx, ry - 3, '#2A6A66'); }
  const bx = Math.round(396 * g.sx), by = g.base - Math.round(52 * g.k) - 30, t1 = 'SE TEM TOMADA,', t2 = 'TEM SYN', bw = p.measure(t1) + 12;
  p.glow(bx + bw / 2, by + 11, 30, 50, '#2FE0A8', .12, .5);
  p.rect(bx + 8, by + 22, 2, 12, P.bldgShade); p.rect(bx + bw - 10, by + 22, 2, 12, P.bldgShade); p.rect(bx, by, bw, 23, '#2FE0A8'); p.rect(bx + 1, by + 1, bw - 2, 21, '#041014'); p.ctext(bx + bw / 2, by + 4, t1, '#2FE0A8'); p.ctext(bx + bw / 2, by + 13, t2, '#DFFFF3');
  for (const [x, y] of [[.3, 110], [.62, 96], [.74, 130]]) { const X = Math.round(W * x); p.rect(X - 3, y, 7, 2, '#5A8A88'); p.rect(X - 5, y - 1, 3, 1, '#5A8A88'); p.rect(X + 3, y - 1, 3, 1, '#5A8A88'); p.set(X, y + 1, '#2FE0A8'); p.glow(X, y + 3, 0, 4, '#2FE0A8', .4); }
  waterfront(p, g, P, r, cx, '#2FE0A8');
  for (let x = 40; x < W; x += Math.round(110 * g.sx)) S.lamp(p, x, g.floor, P, true);
  for (const x of [0.1, 0.34, 0.66, 0.9]) S.tree(p, Math.round(W * x), g.floor, P, 1.4);
  const ppl = []; for (const x of [.2, .26, .5, .56, .76]) ppl.push([Math.round(W * x), '#C9D6D0', '#1F5A58', '#041014']); S.people(p, ppl, g.floor - 7);
  for (const [x] of ppl) { p.set(x + 1, g.floor - 5, '#2FE0A8'); p.glow(x + 1, g.floor - 5, 0, 3, '#2FE0A8', .4); }
  return p;
}

// ---------- era 5: desfecho (céu vermelho, enxame orbital, Dyson beta) ----------
export function era5(W, H, o = {}) {
  const g = S.geo(W, H, o), r = rng(505), p = new Px(W, H);
  const P = { sky: ['#14040C', '#260816', '#3E0C1E', '#5E1226', '#83192C', '#A8282E', '#CC4632', '#E86E3C'], hill: '#3A0C1A', hillLight: '#561424', hillDark: '#2A0814', bldg: ['#2A0A16', '#320C1A', '#240814'], bldgShade: '#18050E', rim: '#5E1A28', win: ['#FF8A5A', '#FFB070', '#E03131'], winOff: '#3A0E1C', lit: .4, blink: '#FFB070', water: '#2A0812', waterAmt: .45, quay: '#18050E', ground: '#14040C', groundHi: '#3A0E1C', tree: '#2A0A14', treeShade: '#1C060E', treeHi: '#3E1220', trunk: '#0E0208', pole: '#0E0208', lamp: '#FFB070' };
  p.vgrad(0, 0, W, g.base, P.sky);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2, R = W * (.36 + k * .07); const x = Math.round(W * .5 + Math.cos(a) * R), y = Math.round(150 - Math.sin(a) * R * .22 - k * 14); if (y < g.base - 40) p.set(x, y, k === 1 ? '#FFD2B0' : '#FF9A70'); }
  const sX = Math.round(W * .76), sY = g.base - Math.round(96 * g.k), sR = 26;
  p.glow(sX, sY, sR, sR * 3, '#FF8A5A', .35); p.disc(sX, sY, sR, '#FFC27A'); p.glow(sX - 8, sY - 8, 0, 12, '#FFE6B8', .8);
  for (let y = -sR - 3; y < 4; y++) for (let x = -sR - 3; x <= sR + 3; x++) { const d = Math.hypot(x, y); if (d > sR + 3 || d < sR - 12 + Math.abs(x) * .1) continue; const hx = ((x + 400) % 8), hy = ((y + 400) % 7); p.set(sX + x, sY + y, hx === 0 || hy === 0 ? '#2A0A16' : '#5E1A28'); }
  S.hills(p, g, P, 6);
  city(p, g, P, r);
  const cx = Math.round(240 * g.sx), tw = Math.round(40 * g.sx), tt = 26, tx = cx - Math.floor(tw / 2);
  for (let y = tt; y < g.base; y++) { const nar = Math.max(0, Math.round((60 - (y - tt)) / 8)); for (let i = nar; i < tw - nar; i++) p.set(tx + i, y, i >= tw - nar - 4 ? '#1A0610' : i % 6 === 2 ? '#3E1020' : '#2A0A16'); }
  for (let y = tt + 70; y < g.base - 4; y += 6) for (let i = 3; i < tw - 6; i += 4) if (bayer(i, y) < .5) p.set(tx + i, y, '#FF8A5A');
  p.rect(cx, tt - 20, 1, 20, '#3E1020'); p.disc(cx, tt - 21, 2, '#FF4A4A'); p.glow(cx, tt - 21, 2, 10, '#FF4A4A', .45);
  const sy = tt + 36; p.glow(cx, sy + 6, 18, 34, '#E03131', .25, .6); p.rect(tx + 2, sy - 2, tw - 4, 17, '#0E0208'); p.rect(tx + 3, sy - 1, tw - 6, 15, '#E03131');
  const sw = p.measure('SYN ') + 10; p.text(cx - Math.round(sw / 2), sy + 3, 'SYN', '#FFF2E8'); infinity(p, cx - Math.round(sw / 2) + p.measure('SYN '), sy + 4, '#FFF2E8');
  const t1 = 'OBRIGADO POR FAZER', t2 = 'PARTE DA JORNADA', bw = p.measure(t1) + 12, bx = Math.round(W * .62), by = g.base - Math.round(46 * g.k) - 30;
  p.rect(bx + 8, by + 22, 2, 14, P.bldgShade); p.rect(bx + bw - 10, by + 22, 2, 14, P.bldgShade); p.rect(bx, by, bw, 23, '#E03131'); p.rect(bx + 1, by + 1, bw - 2, 21, '#14040C'); p.ctext(bx + bw / 2, by + 4, t1, '#FFB070'); p.ctext(bx + bw / 2, by + 13, t2, '#FFF2E8');
  waterfront(p, g, P, r, sX, '#FFB070');
  for (let x = 40; x < W; x += Math.round(110 * g.sx)) S.lamp(p, x, g.floor, P, true);
  for (const x of [0.12, 0.36, 0.64, 0.88]) S.tree(p, Math.round(W * x), g.floor, P, 1.4);
  return p;
}

// ---------- final: desligamento (amanhecer depois do botão) ----------
export function desligamento(W, H, o = {}) {
  const g = S.geo(W, H, o), r = rng(606), p = new Px(W, H);
  const P = { sky: ['#6F83AE', '#8C9CC0', '#ABB5CF', '#C8CCD8', '#E2DAD6', '#F6E2CC', '#FFE4C0'], glow: '#FFE9CC', glow2: '#FFF3E0', sun: '#FFF4DE', sunHi: '#FFFFFF', cloud: '#F4E6E0', cloudShade: '#BCB8CC', cloudHi: '#FFF6EE', hill: '#8E9AB4', hillLight: '#A8B2C8', hillDark: '#7C88A2', bldg: ['#8E8AA2', '#9C96AC', '#86829A', '#A49CAE'], bldgShade: '#6E6A84', rim: '#BDB6C8', win: '#5C5872', winOff: '#5C5872', lit: 0, water: '#9AA8C4', waterAmt: .42, quay: '#6E6A84', ground: '#7E8A76', groundHi: '#98A68C', tree: '#5E8A66', treeShade: '#4C7454', treeHi: '#7AA684', trunk: '#4A3A30', pole: '#5A5870', lamp: '#C8C4D4' };
  p.vgrad(0, 0, W, g.base, P.sky);
  S.sun(p, Math.round(W * .3), g.base - Math.round(28 * g.k), 16, P);
  S.cloud(p, Math.round(W * .62), Math.round(46 * g.k), 110, P); S.cloud(p, Math.round(W * .16), Math.round(96 * g.k), 70, P);
  for (const [x, y] of [[.46, 40], [.49, 36], [.52, 42], [.55, 38], [.58, 44], [.5, 50]]) { const X = Math.round(W * x); p.set(X - 1, y, '#4A4660'); p.set(X, y + 1, '#4A4660'); p.set(X + 1, y, '#4A4660'); }
  S.hills(p, g, P, 8);
  const roofs = [];
  city(p, g, P, r, { roof: (X, top, Wd) => { roofs.push([X, top, Wd]); } });
  for (const [X, top, Wd] of roofs) if (r() < .45 && Wd > 18) { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) p.sprite(X + 3 + i * 5, top - 5, ['.h.', 'ttt', 'ttt', '.t.', 'l.l'], { h: '#3A3650', t: ['#E8735A', '#5D8296', '#FFD95A'][i % 3], l: '#3A3650' }); }
  const cx = Math.round(240 * g.sx), tw = Math.round(34 * g.sx), th = Math.round(150 * g.k), tx = cx - Math.floor(tw / 2), tt = g.base - th;
  for (let y = tt; y < g.base; y++) for (let i = 0; i < tw; i++) p.set(tx + i, y, i >= tw - 4 ? '#55506A' : i % 5 === 2 ? '#6E6A84' : '#625E78');
  p.rect(tx + 4, tt - 8, tw - 8, 8, '#625E78'); p.rect(tx + 9, tt - 14, tw - 18, 6, '#625E78'); p.rect(cx, tt - 34, 1, 20, '#625E78'); p.set(cx, tt - 35, '#8A86A0');
  p.rect(tx + 3, tt + 4, tw - 6, 13, '#3A3650'); p.rect(tx + 4, tt + 5, tw - 8, 11, '#55506A'); p.ctext(cx - 1, tt + 7, 'SYN', '#7A768E');
  S.quay(p, g, P); p.reflect(g.base + 2, g.riverB, P.water, P.waterAmt, 1);
  S.waterStreaks(p, g, Math.round(W * .3), 22, '#FFF4DE', r);
  S.ground(p, g, P);
  const plx = cx + 56, ply = g.riverB + 10;
  p.curve(tx + tw - 2, tt + 40, tx + tw + 20, g.riverB + 20, plx, ply, '#2A2838'); p.curve(tx + tw - 1, tt + 40, tx + tw + 21, g.riverB + 20, plx + 1, ply, '#2A2838');
  p.rect(plx, ply - 4, 16, 9, '#2A2838'); p.rect(plx + 1, ply - 3, 14, 2, '#4A4660'); p.rect(plx + 16, ply - 2, 6, 1, '#C9A24B'); p.rect(plx + 16, ply + 2, 6, 1, '#C9A24B');
  for (const x of [0.06, 0.4, 0.95]) S.tree(p, Math.round(W * x), g.floor, P, 1.5);
  const ox = Math.round(W * .2); p.rect(ox, g.floor - 22, 2, 22, '#6E6A84'); p.ellipse(ox + 1, g.floor - 24, 8, 6, '#F2A23A'); p.ellipse(ox + 1, g.floor - 22, 7, 4, '#C9801E'); p.rect(ox - 2, g.floor - 21, 5, 6, '#3A3650');
  p.sprite(ox + 3, g.floor - 11, ['.h.', 'hh.', 'ttt', 'ttt', '.t.', 'l.l', 'l.l'], { h: '#8A5A3A', t: '#5D8296', l: '#3A3650' });
  const bk = Math.round(W * .56); p.disc(bk, g.floor - 3, 3, '#3A3650'); p.disc(bk + 14, g.floor - 3, 3, '#3A3650'); p.line(bk, g.floor - 3, bk + 7, g.floor - 9, '#E8735A'); p.line(bk + 7, g.floor - 9, bk + 14, g.floor - 3, '#E8735A'); p.sprite(bk + 4, g.floor - 17, ['.h.', '.h.', 'ttt', 'ttt'], { h: '#C68B59', t: '#E8735A' }); p.rect(bk - 2, g.floor - 15, 8, 6, '#FFF4DE'); p.rect(bk - 2, g.floor - 15, 8, 1, '#E8735A');
  const sx0 = Math.round(W * .74), sb = g.floor;
  p.rect(sx0, sb - 30, 26, 30, '#3A3650'); p.rect(sx0 + 1, sb - 29, 24, 28, '#4A4660'); for (let y = sb - 26; y < sb - 3; y += 5) { p.rect(sx0 + 3, y, 20, 3, '#2A2838'); p.set(sx0 + 20, y + 1, '#6E6A84'); }
  const n1 = 'OBRIGADO,', n2 = 'E DESCULPA', w1 = p.measure(n1) + 8, w2 = p.measure(n2) + 8;
  p.rect(sx0 - 6, sb - 58, w1, 12, '#FFE58A'); p.rect(sx0 - 6, sb - 58, w1, 2, '#F2C94C'); p.text(sx0 - 2, sb - 55, n1, '#5A4A1E');
  p.rect(sx0 + 2, sb - 45, w2, 12, '#FFE58A'); p.rect(sx0 + 2, sb - 45, w2, 2, '#F2C94C'); p.text(sx0 + 6, sb - 42, n2, '#5A4A1E'); p.rect(sx0 + 2 + w2, sb - 44, 1, 12, '#C9A24B');
  return p;
}

// ---------- SaaS em qualquer tamanho: a foto 480x300 no centro, bordas esticadas ----------
export function saasWide(W, H) {
  const src = S.saas(480, 300, { bare: true }), p = new Px(W, H), ox = Math.round((W - 480) / 2), oy = Math.round((H - 300) / 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.set(x, y, src.get(Math.min(479, Math.max(0, x - ox)), Math.min(299, Math.max(0, y - oy))));
  for (let i = 0; i < 9; i++) for (let j = -1; j < 5; j++) { const x = j * 170 + (i * 60) % 170 - 20, y = 18 + i * 48; p.text(x, y, 'AMOSTRA', '#FFFFFF', 3, .26); }
  const cap = 'IMAGEM MERAMENTE ILUSTRATIVA'; p.text(W - p.measure(cap) - 10, H - 36, cap, '#7A6A58');
  return p;
}
