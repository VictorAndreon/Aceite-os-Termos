// Gera dist/arte.css (papéis de parede e ícones como data URI, por data-era / data-ending) e dist/icones.json.
// Uso: node design/c-desktop-pixel/generator/inline.mjs   → cole dist/arte.css no fim do <style> do index.html.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const uri = f => 'data:image/png;base64,' + fs.readFileSync(path.join(root, f)).toString('base64');
const SKY = { era1: '#0B0E24', era2: '#7FB6E6', era3: '#2A2450', era4: '#04121A', era5: '#14040C',
  solarpunk: '#6FB8E0', tecnofeudal: '#090718', maquinas: '#EDF1F6', deriva: '#24103A', saas: '#E2D9CA', desligamento: '#6F83AE' };
let css = '/* ===== arte (gerado por generator/inline.mjs, não edite à mão) ===== */\n';
for (let n = 1; n <= 5; n++) css += `:root[data-era="${n}"]{--wall:url("${uri(`wallpapers/era${n}.png`)}");--wall-sky:${SKY['era' + n]}}\n`;
for (const k of ['solarpunk', 'tecnofeudal', 'maquinas', 'deriva', 'saas', 'desligamento'])
  css += `:root[data-ending="${k}"] #ending{--end-wall:url("${uri(`wallpapers/final-${k}.png`)}");--end-sky:${SKY[k]}}\n`;
const icons = Object.fromEntries(fs.readdirSync(path.join(root, 'icons')).filter(f => f.endsWith('.png')).map(f => [f.slice(0, -4), uri('icons/' + f)]));
css += ':root{' + Object.entries(icons).map(([k, v]) => `--ic-${k}:url("${v}")`).join(';') + '}\n';
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/arte.css'), css);
fs.writeFileSync(path.join(root, 'dist/icones.json'), JSON.stringify(icons, null, 1));
console.log('dist/arte.css', css.length, 'bytes ·', Object.keys(icons).length, 'ícones');
