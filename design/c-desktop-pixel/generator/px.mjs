// Motor mínimo de pixel art: buffer RGBA, pontilhado Bayer 4x4, primitivas e PNG.
// Sem dependências: o mesmo código de desenho roda no navegador trocando png() por putImageData.
import zlib from 'node:zlib';
import fs from 'node:fs';

const cache = new Map();
export function col(c) {
  if (Array.isArray(c)) return c;
  let v = cache.get(c);
  if (!v) {
    const h = c.replace('#', '');
    v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    cache.set(c, v);
  }
  return v;
}
export const mix = (a, b, t) => { a = col(a); b = col(b); return [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t)); };
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
export function rng(s) {
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Fonte 5x7 (larguras variáveis), só maiúsculas; acentos desenhados por cima.
const G = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'], D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'], H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'], J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'], N: ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'], X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'], Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'], 1: ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'], 3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'], 5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'], 7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'], 9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '.': ['..', '..', '..', '..', '..', '##', '##'], ',': ['..', '..', '..', '..', '##', '.#', '#.'], ':': ['..', '##', '##', '..', '##', '##', '..'],
  '!': ['#', '#', '#', '#', '#', '.', '#'], '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '%': ['##...', '##..#', '...#.', '..#..', '.#...', '#..##', '...##'], '$': ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'], '-': ['....', '....', '....', '####', '....', '....', '....'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'], '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '#': ['.#.#.', '#####', '.#.#.', '.#.#.', '.#.#.', '#####', '.#.#.'], '(': ['.#', '#.', '#.', '#.', '#.', '#.', '.#'], ')': ['#.', '.#', '.#', '.#', '.#', '.#', '#.'],
  '_': ['.....', '.....', '.....', '.....', '.....', '.....', '#####'], ' ': ['...', '...', '...', '...', '...', '...', '...'], "'": ['#', '#', '.', '.', '.', '.', '.'],
  '>': ['#...', '.#..', '..#.', '...#', '..#.', '.#..', '#...'], '=': ['....', '....', '####', '....', '####', '....', '....'],
};
const ACC = { 'Á': ['A', 'acute'], 'À': ['A', 'grave'], 'Â': ['A', 'circ'], 'Ã': ['A', 'tilde'], 'É': ['E', 'acute'], 'Ê': ['E', 'circ'], 'Í': ['I', 'acute'], 'Ó': ['O', 'acute'], 'Ô': ['O', 'circ'], 'Õ': ['O', 'tilde'], 'Ú': ['U', 'acute'], 'Ç': ['C', 'ced'] };
const MARK = { acute: [[3, -2], [2, -1]], grave: [[1, -2], [2, -1]], circ: [[2, -2], [1, -1], [3, -1]], tilde: [[1, -2], [2, -2], [4, -2], [0, -1], [3, -1]], ced: [[2, 7], [1, 8]] };

export class Px {
  constructor(w, h, bg) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); if (bg) this.rect(0, 0, w, h, bg); }
  set(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b] = col(c); const i = (y * this.w + x) * 4;
    this.d[i] = r; this.d[i + 1] = g; this.d[i + 2] = b; this.d[i + 3] = 255;
  }
  get(x, y) {
    x = Math.max(0, Math.min(this.w - 1, Math.round(x))); y = Math.max(0, Math.min(this.h - 1, Math.round(y)));
    const i = (y * this.w + x) * 4; return [this.d[i], this.d[i + 1], this.d[i + 2]];
  }
  rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); }
  drect(x, y, w, h, c, t) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (bayer(i, j) < t) this.set(i, j, c); }
  vgrad(x, y, w, h, stops) {
    const n = stops.length - 1;
    for (let j = 0; j < h; j++) {
      const p = h > 1 ? j / (h - 1) * n : 0; const k = Math.min(n - 1, Math.floor(p)); const f = p - k;
      for (let i = 0; i < w; i++) this.set(x + i, y + j, bayer(x + i, y + j) < f ? stops[k + 1] : stops[k]);
    }
  }
  glow(cx, cy, r0, r1, c, max = 1, sy = 1) {
    const R = Math.ceil(r1);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const d = Math.hypot(i, j / sy); if (d > r1) continue;
      const t = (d <= r0 ? 1 : 1 - (d - r0) / (r1 - r0)) * max;
      if (bayer(cx + i, cy + j) < t) this.set(cx + i, cy + j, c);
    }
  }
  ellipse(cx, cy, rx, ry, c) {
    for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++)
      if ((i * i) / (rx * rx + .01) + (j * j) / (ry * ry + .01) <= 1) this.set(cx + i, cy + j, c);
  }
  disc(cx, cy, r, c) { this.ellipse(cx, cy, r, r, c); }
  poly(pts, c) {
    let a = Infinity, b = -Infinity; for (const [, y] of pts) { a = Math.min(a, y); b = Math.max(b, y); }
    for (let y = Math.floor(a); y <= b; y++) {
      const xs = [];
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k], q = pts[(k + 1) % pts.length];
        if ((p[1] <= y + .5 && q[1] > y + .5) || (q[1] <= y + .5 && p[1] > y + .5)) xs.push(p[0] + (y + .5 - p[1]) / (q[1] - p[1]) * (q[0] - p[0]));
      }
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, c);
    }
  }
  dpoly(pts, c, t) { const tmp = new Px(this.w, this.h); tmp.poly(pts, '#FFFFFF'); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (tmp.d[(y * this.w + x) * 4 + 3] && bayer(x, y) < t) this.set(x, y, c); }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (; ;) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  curve(x0, y0, cx, cy, x1, y1, c) {
    let px = x0, py = y0;
    for (let t = 0.04; t <= 1.0001; t += 0.04) { const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1; this.line(px, py, x, y, c); px = x; py = y; }
  }
  sprite(x, y, rows, pal, s = 1) { rows.forEach((r, j) => [...r].forEach((ch, i) => { const c = pal[ch]; if (c) this.rect(x + i * s, y + j * s, s, s, c); })); }
  measure(str, s = 1) { let w = 0; for (const ch of str.toUpperCase()) { const g = G[ACC[ch] ? ACC[ch][0] : ch] || G['?']; w += (g[0].length + 1) * s; } return w - s; }
  text(x, y, str, c, s = 1, t = 1) {
    const dot = (a, b) => t < 1 ? this.drect(a, b, s, s, c, t) : this.rect(a, b, s, s, c);
    for (const ch0 of str.toUpperCase()) {
      const acc = ACC[ch0]; const g = G[acc ? acc[0] : ch0] || G['?'];
      g.forEach((r, j) => [...r].forEach((p, i) => { if (p === '#') dot(x + i * s, y + j * s); }));
      if (acc) for (const [i, j] of MARK[acc[1]]) dot(x + i * s, y + j * s);
      x += (g[0].length + 1) * s;
    }
    return x;
  }
  ctext(cx, y, str, c, s = 1, t = 1) { return this.text(Math.round(cx - this.measure(str, s) / 2), y, str, c, s, t); }
  shiftRows(y0, h, dx) {
    for (let y = y0; y < y0 + h && y < this.h; y++) {
      const row = this.d.slice(y * this.w * 4, (y + 1) * this.w * 4);
      for (let x = 0; x < this.w; x++) { const s = ((x - dx) % this.w + this.w) % this.w; this.d.set(row.subarray(s * 4, s * 4 + 4), (y * this.w + x) * 4); }
    }
  }
  reflect(yTop, yBot, water, amt = .45, ripple = 2, stretch = 1.15) {
    for (let y = yTop; y < yBot; y++) {
      const depth = (y - yTop) / Math.max(1, yBot - yTop);
      const sy = yTop - 1 - (y - yTop) * stretch;
      const off = Math.round(Math.sin(y * 1.9) * ripple * (0.4 + depth));
      for (let x = 0; x < this.w; x++) {
        const src = this.get(x + off, sy);
        this.set(x, y, bayer(x, y) < amt + depth * .25 ? water : mix(src, water, .3));
      }
    }
  }
  png(path) {
    const { w, h, d } = this; const raw = Buffer.alloc((w * 4 + 1) * h);
    for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(d.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
    const crcT = [...Array(256)].map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const chunk = (t, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(t), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
    const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
    fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
  }
}
