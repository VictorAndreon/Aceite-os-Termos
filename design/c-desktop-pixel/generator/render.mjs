// Regera os papéis de parede (640×400) e os ícones (24×24) em ../wallpapers e ../icons.
// Uso: node design/c-desktop-pixel/generator/render.mjs [era1 solarpunk ...]   (Node 22+, sem dependências)
import { fileURLToPath } from 'node:url'; import path from 'node:path';
import * as S from './scenes.mjs'; import * as E from './eras.mjs'; import { icons } from './icons.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), out = (...p) => path.join(here, '..', ...p);
const W = 640, H = 400, o = { floor: H - 26 }; // as 22 linhas de baixo ficam atrás da barra de tarefas em 2×
const walls = {
  era1: () => E.era1(W, H, o), era2: () => E.era2(W, H, o), era3: () => E.era3(W, H, o), era4: () => E.era4(W, H, o), era5: () => E.era5(W, H, o),
  'final-solarpunk': () => S.solarpunk(W, H, o), 'final-tecnofeudal': () => S.tecnofeudal(W, H, o), 'final-maquinas': () => S.maquinas(W, H, o),
  'final-deriva': () => S.deriva(W, H, o), 'final-saas': () => E.saasWide(W, H), 'final-desligamento': () => E.desligamento(W, H, o),
};
const only = process.argv.slice(2);
for (const [k, f] of Object.entries(walls)) if (!only.length || only.includes(k)) f().png(out('wallpapers', k + '.png'));
if (!only.length) for (const [k, p] of Object.entries(icons())) p.png(out('icons', k + '.png'));
console.log('ok');
