// Ícones 24x24 (exibidos a 48px) e mascote. Fundo transparente, contorno escuro, sombra pontilhada.
import { Px, bayer } from './px.mjs';

const INK = '#2A2440', PAPER = '#FFFDF6', PAPER2 = '#EDE6D6', FOLD = '#D6CCB8';

function shadow(p, c = INK, t = .5) {
  const src = new Uint8ClampedArray(p.d);
  for (let y = p.h - 1; y > 0; y--) for (let x = p.w - 1; x > 0; x--) {
    const i = (y * p.w + x) * 4, j = ((y - 1) * p.w + (x - 1)) * 4;
    if (!src[i + 3] && src[j + 3] && bayer(x, y) < t) p.set(x, y, c);
  }
}
function paper(p, x, y, w, h, fold = 5) {
  p.rect(x, y, w - fold, 1, INK); p.rect(x, y, 1, h, INK); p.rect(x, y + h - 1, w, 1, INK); p.rect(x + w - 1, y + fold, 1, h - fold, INK);
  for (let i = 0; i < fold; i++) p.set(x + w - fold + i, y + i, INK);
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { if (j < fold && i >= w - fold + j - 1) continue; p.set(x + i, y + j, i > w - 4 ? PAPER2 : PAPER); }
  for (let i = 0; i < fold; i++) { p.rect(x + w - fold, y + i, i + 1, 1, FOLD); }
  p.rect(x + w - fold, y + fold - 1, fold, 1, INK); p.rect(x + w - fold - 1 + 1, y, 1, fold, INK);
}
function lines(p, x, y, w, n, c = '#9C94B0', gap = 2) { for (let k = 0; k < n; k++) p.rect(x, y + k * gap, k % 3 === 2 ? Math.round(w * .6) : w, 1, c); }

const ICONS = {
  txt(p) { paper(p, 4, 1, 16, 21); lines(p, 7, 7, 9, 6); },
  receita(p) { paper(p, 4, 1, 16, 21); lines(p, 7, 6, 9, 4); p.sprite(8, 14, ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], { '#': '#E8735A' }); p.set(9, 15, '#FFB3A6'); },
  pdf(p) { paper(p, 4, 1, 16, 21); lines(p, 7, 6, 9, 4); p.rect(5, 15, 14, 5, '#D9453F'); p.rect(5, 15, 14, 1, '#F07A6E'); p.rect(7, 17, 6, 1, '#FFFDF6'); p.rect(14, 17, 3, 1, '#FFFDF6'); },
  contrato(p) { paper(p, 4, 1, 16, 21); lines(p, 7, 5, 9, 5); p.disc(14, 17, 3, '#C9901E'); p.disc(14, 17, 2, '#FFC94D'); p.set(13, 16, '#FFF1B8'); p.rect(12, 20, 1, 3, '#D9453F'); p.rect(15, 20, 1, 3, '#D9453F'); p.line(6, 18, 10, 17, INK); },
  fatura(p) { paper(p, 4, 1, 16, 21); p.text(7, 4, '$', '#2A6E4E'); lines(p, 7, 13, 9, 3); p.rect(5, 18, 14, 3, '#D9453F'); },
  sheet(p, hc = '#3FAF84') {
    paper(p, 3, 1, 18, 21, 4); p.rect(4, 5, 16, 3, hc); p.rect(4, 5, 16, 1, '#FFFFFF');
    for (let y = 10; y < 21; y += 3) p.rect(4, y, 16, 1, '#C9C1D6'); for (const x of [9, 14]) p.rect(x, 8, 1, 13, '#C9C1D6');
    p.rect(10, 11, 4, 2, hc); p.rect(15, 14, 4, 2, hc);
  },
  vendido(p) { ICONS.sheet(p, '#6E6890'); p.rect(2, 12, 20, 7, '#D9453F'); p.rect(3, 13, 18, 5, '#FFFDF6'); p.rect(4, 14, 16, 3, '#D9453F'); for (let i = 5; i < 19; i += 2) p.set(i, 15, '#FFFDF6'); },
  pptx(p) { paper(p, 3, 1, 18, 21, 4); p.rect(4, 5, 16, 3, '#E8733A'); p.rect(4, 5, 16, 1, '#FFB27A'); for (const [x, h] of [[6, 4], [9, 7], [12, 5], [15, 9]]) { p.rect(x, 19 - h, 2, h, '#E8733A'); p.rect(x, 19 - h, 1, h, '#FFB27A'); } p.rect(5, 19, 14, 1, INK); },
  lixeira(p) {
    p.rect(5, 4, 14, 3, INK); p.rect(6, 5, 12, 1, '#C9C1D6'); p.rect(9, 2, 6, 2, INK); p.rect(10, 3, 4, 1, '#C9C1D6');
    p.rect(6, 7, 12, 15, INK); p.rect(7, 7, 10, 14, '#B9B2CC'); p.rect(7, 7, 2, 14, '#D9D3E8'); p.rect(15, 7, 2, 14, '#8E86A8');
    for (const x of [9, 12]) p.rect(x, 9, 1, 10, '#6E6890'); p.rect(4, 16, 4, 3, '#FFFDF6'); p.set(5, 17, '#9C94B0');
  },
  halter(p) {
    p.rect(3, 9, 3, 7, INK); p.rect(18, 9, 3, 7, INK); p.rect(6, 7, 3, 11, INK); p.rect(15, 7, 3, 11, INK);
    p.rect(4, 10, 1, 5, '#8E86A8'); p.rect(19, 10, 1, 5, '#8E86A8'); p.rect(7, 8, 1, 9, '#B9B2CC'); p.rect(16, 8, 1, 9, '#B9B2CC');
    p.rect(9, 11, 6, 3, INK); p.rect(9, 12, 6, 1, '#D9D3E8');
    
  },
  cadeado(p) {
    p.rect(7, 2, 10, 2, INK); p.rect(6, 3, 2, 8, INK); p.rect(16, 3, 2, 8, INK); p.rect(8, 3, 8, 1, '#C9C0DE');
    p.rect(4, 10, 16, 12, INK); p.rect(5, 11, 14, 10, '#FFB82E'); p.rect(5, 11, 14, 2, '#FFE08A'); p.rect(17, 11, 2, 10, '#C9901E');
    p.rect(11, 14, 2, 4, INK); p.rect(10, 13, 4, 2, INK);
  },
  torradeira(p) {
    p.rect(9, 1, 2, 5, '#C98A3A'); p.rect(14, 2, 2, 4, '#C98A3A'); p.rect(9, 1, 2, 1, '#E8B45A'); p.rect(14, 2, 2, 1, '#E8B45A');
    p.rect(3, 6, 19, 15, INK); p.rect(4, 7, 17, 13, '#E8E6DF'); p.rect(4, 7, 17, 2, '#FFFFFF'); p.rect(18, 9, 3, 11, '#B9B2CC');
    p.rect(8, 6, 4, 1, '#120A1C'); p.rect(13, 6, 4, 1, '#120A1C');
    p.disc(11, 14, 3, '#FFFFFF'); p.rect(10, 13, 3, 3, '#FF4FA3'); p.set(11, 14, '#120A1C'); p.set(10, 13, '#FFFFFF');
    p.rect(19, 12, 2, 3, '#8A8FA0'); p.rect(4, 21, 3, 2, INK); p.rect(18, 21, 3, 2, INK);
  },
  nota(p) {
    p.rect(3, 3, 18, 18, INK); p.rect(4, 4, 16, 16, '#FFE58A'); p.rect(4, 4, 16, 3, '#F2C94C');
    for (const y of [9, 12, 15]) p.rect(6, y, 11, 1, '#B8A040'); p.rect(6, 18, 6, 1, '#B8A040');
    p.rect(17, 17, 3, 3, '#F2C94C'); p.set(19, 19, INK);
  },
  pasta(p) {
    p.rect(2, 4, 9, 3, INK); p.rect(3, 5, 7, 2, '#E0A93A');
    p.rect(2, 6, 20, 16, INK); p.rect(3, 7, 18, 14, '#E0A93A');
    p.rect(6, 4, 13, 8, INK); p.rect(7, 5, 11, 7, PAPER); lines(p, 8, 6, 8, 3);
    p.rect(2, 10, 20, 12, INK); p.rect(3, 11, 18, 10, '#F2C14E'); p.rect(3, 11, 18, 1, '#FFE08A'); p.rect(3, 20, 18, 1, '#C9901E');
    p.rect(9, 14, 6, 3, INK); p.rect(10, 15, 4, 1, PAPER);
  },
  aviso(p) {
    for (let y = 0; y < 18; y++) { const half = Math.floor(y / 2) + 1; p.rect(12 - half, 3 + y, half * 2, 1, INK); if (y > 1 && y < 17) p.rect(13 - half, 3 + y, half * 2 - 2, 1, '#FFD23F'); }
    p.rect(11, 8, 2, 6, INK); p.rect(11, 16, 2, 2, INK); p.rect(9, 12, 1, 1, '#FFF1B8');
  },
  chip(p) {
    for (const y of [7, 11, 15]) { p.rect(1, y, 3, 2, '#9C94B0'); p.rect(20, y, 3, 2, '#9C94B0'); }
    p.rect(4, 3, 16, 18, INK); p.rect(5, 4, 14, 1, '#4A4466');
    p.rect(7, 10, 10, 1, '#FFFFFF'); p.rect(6, 11, 12, 2, '#FFFFFF'); p.rect(7, 13, 10, 1, '#FFFFFF'); p.rect(10, 10, 4, 4, '#E8590C'); p.rect(11, 11, 2, 2, '#000000');
    p.rect(8, 17, 8, 1, '#9C94B0');
  },
};

export function icons() {
  const out = {};
  for (const [k, f] of Object.entries(ICONS)) { const p = new Px(24, 24); f(p); shadow(p); out[k] = p; }
  return out;
}

export function mascot() {
  const p = new Px(30, 27);
  const L = '#C9A8F2', D = '#9C7BD6', H = '#EEDCFF';
  p.ellipse(15, 15, 13, 11, INK); p.ellipse(15, 15, 12, 10, L);
  for (let y = 5; y < 26; y++) for (let x = 3; x < 28; x++) { const d = ((x - 15) / 12) ** 2 + ((y - 15) / 10) ** 2; if (d <= 1 && (x - 15) + (y - 15) > 7 && bayer(x, y) < .6) p.set(x, y, D); }
  p.glow(10, 9, 0, 4, H, .9, .8);
  p.rect(15, 1, 1, 4, INK); p.rect(14, 0, 3, 2, '#FF9F43'); p.set(14, 0, '#FFD2A8');
  p.rect(10, 12, 2, 5, INK); p.rect(18, 12, 2, 5, INK); p.set(10, 12, '#FFFFFF'); p.set(18, 12, '#FFFFFF');
  p.rect(13, 19, 4, 1, INK); p.set(12, 18, INK); p.set(17, 18, INK);
  p.drect(6, 17, 3, 2, '#FF8FB0', .7); p.drect(21, 17, 3, 2, '#FF8FB0', .7);
  shadow(p);
  return p;
}
