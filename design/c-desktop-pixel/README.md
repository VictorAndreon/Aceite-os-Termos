# Aceito os Termos · Redesign C (desktop pixel): spec de implementação

Este documento leva a direção visual **C (desktop retrô em pixel art)** do canvas de design para o jogo real (`VictorAndreon/aceite-os-termos`, um `index.html` único). Ele complementa o `docs/telas.md` do jogo: lá está o inventário de telas e o contrato com o JavaScript, e aqui está **como cada tela fica** na direção C, com valores exatos.

- **Canvas (fonte da verdade visual):** https://claude.ai/artifact/BU7UWru3KZ24ybMKeCmU5K#page-telas, página "Telas do jogo (C)".
- **Nesta pasta:** `screens/` (PNG de cada prancha), `mockups/` (as mesmas pranchas em HTML com estilos inline, para abrir no navegador e inspecionar valores), `wallpapers/` e `icons/` (arte final), `generator/` (o código que desenha a arte) e `dist/arte.css` (a arte pronta para colar no `<style>`).

> Os mockups são desenhos, não o jogo. Eles usam posicionamento absoluto e estilos inline. A implementação usa o markup e o CSS reais do jogo, e as pranchas dizem como o resultado deve ficar.

---

## 1. Como usar em outra sessão

Prompt pronto (com os dois repositórios ou esta pasta na sessão):

```text
Repositório do jogo: VictorAndreon/aceite-os-termos (index.html único).
Leia docs/telas.md do jogo e depois design/c-desktop-pixel/README.md inteiro.
Olhe as imagens em design/c-desktop-pixel/screens/ antes de escrever CSS.

Implemente a direção C seguindo o README:
- Mude o <style> e o markup estático. Os scripts content e engine não mudam.
- No script ui, faça só as 3 linhas da seção "Mudanças no JavaScript".
- A arte entra por dist/arte.css (data URI), colado no fim do <style>.
- Rode `node --test` (tudo verde) e `node tools/screenshots.mjs`, e me mostre lado a lado
  com design/c-desktop-pixel/screens/: principal-era3 × T01, principal-celular × T06,
  final-solarpunk × T10, principal-era3-escuro × T04, modal-recomecar × T09.
Trabalhe numa branch nova, não na main.
```

## 2. Regras duras

1. **`content` e `engine` não mudam.** Nenhum texto, número ou regra.
2. **`ui` muda em 3 linhas**, listadas na [seção 11](#11-mudanças-no-javascript). Só isso.
3. **O contrato do `docs/telas.md` continua valendo:** todos os ids, `data-gen-id`, `data-upgrade-id`, as classes `.item .name .count .desc .rate .cost .effect .grave .final .empty .pulse`, `#upgrades details`, `li.k-headline|k-incident|k-era` com `.when` e `p`, `.modal[hidden]{display:none}`, `#ending .card` como o elemento que rola, e `inert` em `main` e `.top`.
4. **Os testes de UI dependem de estrutura**, então não quebre isto:
   - `#upgrades > .list > [data-upgrade-id]` (decisões da era atual) e `#upgrades details [data-upgrade-id]` (eras anteriores).
   - `#generators` com topo abaixo de 1800 px em 1280×800 na era 3. Com a loja rolando por dentro, ele fica por volta de 1000 px.
   - Nada de rolagem horizontal em 360×740.
   - `#ending .card` com `scrollTop === 0` ao abrir no celular.
5. **Arquivo único.** O README do jogo diz "um arquivo único, sem build e sem dependências", e os servidores de teste e de screenshot devolvem o `index.html` para qualquer caminho. Por isso a arte vai **dentro** do HTML como data URI (+217 KB, o arquivo vai de ~66 KB para ~283 KB). Se um dia isso incomodar, veja a [seção 13](#13-fase-2-a-arte-que-muda-peça-por-peça).
6. **Claro e escuro** (`prefers-color-scheme` e `data-theme`), **movimento reduzido**, **foco visível** e **contraste AA** continuam valendo.

## 3. Mapa das telas (canvas → jogo)

| Prancha | Tela / estado | Dados usados |
|---|---|---|
| T01 · Principal (era 3) | Tela principal, 1280×800 | Partida real simulada: $ 80,2 mil, 39 min, 9 decisões da era, 8 antigas |
| T02 · Início (era 1) | Primeiro acesso: $ 0, decisões todas desabilitadas, jornal vazio | `newState()` |
| T03 · Eras 1 a 5 | Papel de parede, olho do chip e cores de cada era | Tabela da [seção 4](#4-tokens) |
| T04 · Tema escuro (era 3) | Igual a T01 com `prefers-color-scheme: dark` | |
| T05 · Tablet 820×1180 | Faixa 600–999 px | |
| T06 · Celular 390×844 (topo) | Faixa < 600 px, topo da página | |
| T07 · Celular (rolado até a loja) | A mesma página, rolada | |
| T08 · Loja: estados | Todos os estados de cartão, com uma loja de era 4 ao lado | Era 4 com $ 15 mi |
| T09 · Recomeçar | `#reset-dialog` aberto sobre T01 | |
| T10–T15 · Finais | Os 6 desfechos em 1280×800 | Partidas simuladas até cada final: trajetória e "o que mais pesou" reais |
| T16 · Final no celular | Tecnofeudalismo em 390×844 | |
| T17 · Principal 1920×1080 (era 4) | Tela larga: a coluna do meio fica vazia e mostra a cidade | |

Os números, o jornal e as trajetórias das pranchas saíram de partidas jogadas por um bot com a engine real (`generator/sim.mjs`). Nada foi inventado. Se o balanceamento mudar, os números mudam.

## 4. Tokens

### 4.1 Base (claro / escuro)

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--bg` | `#FFF8EC` | `#1C1830` | corpo das janelas |
| `--ink` | `#1E1A2E` | `#EFE8FA` | texto |
| `--muted` | `#5E5870` | `#A9A2C0` | texto de apoio (6,4:1 e 7,0:1 sobre `--bg`) |
| `--line` | `#2A2440` | `#0B0916` | bordas de 2 px e sombras duras |
| `--panel` | `#F3E9D6` | `#2A2444` | fundo do botão-chip e dos cartões desabilitados |
| `--paper` | `#FFFDF6` | `#221D38` | corpo do jornal |
| `--card` | `#FFFDF6` | `#26203F` | cartões da loja |
| `--bar` | `#FFF3DF` | `#15122A` | barra de tarefas |
| `--rule` | `#E6DCC8` | `#3A3358` | divisória entre notícias |
| `--hi` / `--lo` | `rgba(255,255,255,.7)` / `rgba(0,0,0,.16)` | `rgba(255,255,255,.1)` / `rgba(0,0,0,.35)` | luz e sombra do chanfro |
| `--chip` | `#1E1A2E` | `#1E1A2E` | corpo do chip SYN (escuro nos dois temas) |
| `--chip-edge` | `transparent` | `var(--muted)` | contorno do chip no escuro |

**Fontes:** VT323 (números, títulos de janela, barra de tarefas, carimbos de hora, preços), Archivo (texto de interface) e Newsreader (jornal). Basta acrescentar `family=VT323&` ao `<link>` do Google Fonts que já existe.

### 4.2 Cor da era

O JS continua escrevendo `--accent` no `style` do `<html>`. O resto deriva dele:

```css
:root{
  --accent-tint: light-dark(color-mix(in srgb, var(--accent) 35%, #fff), color-mix(in srgb, var(--accent) 45%, #1C1830)); /* barras de título, chips */
  --accent-ink:  light-dark(color-mix(in srgb, var(--accent) 70%, #000), color-mix(in srgb, var(--accent) 60%, #fff)); /* texto e anel de foco na cor da era */
  --accent-solid: var(--accent);  /* fundo de botão sólido, chip da era, cartão .final */
  --on-accent: #fff;              /* texto sobre --accent-solid */
}
:root[data-era="1"], :root[data-era="4"]{ --on-accent: #1E1A2E }
:root[data-era="3"]{ --accent-solid: #1b79cd }  /* o azul da era 3 com branco dava 4,2:1 */
```

Valores resultantes (contraste conferido):

| Era | `--accent` | `--accent-solid` | `--on-accent` | tint claro | `--accent-ink` claro | tint escuro | `--accent-ink` escuro |
|---|---|---|---|---|---|---|---|
| 1 | `#e8590c` | `#e8590c` | `#1E1A2E` (4,7:1) | `#f7c5aa` | `#a23e08` (6,2:1) | `#783520` | `#f19b6d` (7,9:1) |
| 2 | `#7048e8` | `#7048e8` | `#FFFFFF` (5,6:1) | `#cdbff7` | `#4e32a2` (8,6:1) | `#422e83` | `#a991f1` (6,5:1) |
| 3 | `#1c7ed6` | `#1b79cd` | `#FFFFFF` (4,5:1) | `#b0d2f1` | `#145896` (6,9:1) | `#1c467b` | `#77b2e6` (7,6:1) |
| 4 | `#0ca678` | `#0ca678` | `#1E1A2E` (5,4:1) | `#aae0d0` | `#087454` (5,5:1) | `#155850` | `#6dcaae` (8,8:1) |
| 5 | `#e03131` | `#e03131` | `#FFFFFF` (4,5:1) | `#f4b7b7` | `#9d2222` (7,4:1) | `#742330` | `#ec8383` (6,7:1) |

**Regra:** texto na cor da era usa `--accent-ink`, nunca `--accent` puro (o `#0ca678` sobre creme dá 3,0:1). O `--accent` puro fica para áreas sem texto: íris do chip, quadradinho dos títulos e linha da trajetória.

> Hoje o jogo usa `--on-accent:#fff` em todas as eras. O botão "Apagar e recomeçar" da era 4 (branco sobre `#0ca678`) dá 3,1:1 e reprova. A tabela acima corrige isso.

## 5. A metáfora

O jogo vira uma área de trabalho. Cada seção do markup vira uma janela:

| Markup real | Vira | Título da janela (decorativo) | Ícone do título |
|---|---|---|---|
| `header.top` | barra de tarefas (embaixo no desktop, em cima no celular) | — | — |
| `section.core` | janela | `syn.exe` | `chip` |
| `section.shop` | janela | `loja.app` | `receita` |
| `section.paper` | janela | `jornal.html` | `txt` |
| `#reset-dialog .card` | janela de diálogo | `recomeçar.exe` | `aviso` |
| `#ending` | uma área de trabalho própria, com 3 janelas | `final.txt`, `trajetoria.svg`, `o_que_mais_pesou.log` | `nota`, `sheet`, `txt` |

A barra de título é markup estático, com `aria-hidden="true"`. Ela não tem botões de verdade: os dois quadradinhos são enfeite. *(Atualização: no jogo, as três janelas principais arrastam pela barra de título e o primeiro quadradinho vira o botão de minimizar, só no desktop. Ver "Área de trabalho e janelas" em `docs/telas.md`.)*

## 6. Componentes

### 6.1 Janela

```html
<section class="core win" aria-label="Synergetix">
  <div class="tb" aria-hidden="true"><i class="tb-ic" style="--ic: var(--ic-chip)"></i><span>syn.exe</span><b></b><b></b></div>
  <div class="win-body"> …conteúdo que já existe… </div>
</section>
```

- `.win`: `position:relative; display:flex; flex-direction:column; background:var(--bg); border:2px solid var(--line); border-radius:0`. **Sem `overflow:hidden` na `.win`**, porque isso cortaria a sombra. Quem rola é a `.win-body`.
- **Sombra pontilhada** (a assinatura da direção):
  ```css
  .win::after{content:""; position:absolute; inset:-2px; translate:6px 6px; z-index:-1; pointer-events:none;
    background:repeating-conic-gradient(rgba(20,16,40,.72) 0 25%, transparent 0 50%) 0 0/4px 4px}
  ```
  O `z-index:-1` funciona porque `.win` não cria contexto de empilhamento. O papel de parede fica em `z-index:-2` (veja a [seção 8](#8-papel-de-parede)).
- `.tb` (barra de título): 28 px de altura, `display:flex; align-items:center; gap:6px; padding:0 6px 0 8px`, `background:var(--tb-bg, var(--accent-tint)); color:var(--tb-ink, var(--ink))`, `border-bottom:2px solid var(--line)`, `font:var(--tb-font, 400 22px/1 VT323, monospace)`. Os finais sobrescrevem `--tb-bg`, `--tb-ink` e `--tb-font` ([10.3](#103-paleta-e-enfeites-de-cada-final)). O texto vai num `<span>` com `flex:1` e reticências.
- Ícone do título: `.tb-ic{width:16px; height:16px; flex-shrink:0; background:var(--ic) 0 0/16px 16px no-repeat; image-rendering:pixelated}`. Os dois `<b>` são quadrados de 10×10 com borda de 2 px `--line` e fundo `--bg`.
- `.win-body`: padding de 14–16 px. No jornal o fundo é `--paper`.

### 6.2 Botão chanfrado

Vale para `#reset-btn`, `#reset-no`, `#reset-yes`, `#restart-btn` e `#click-btn`:

```css
.bevel{min-height:44px; padding:0 16px; background:var(--bg); color:var(--ink); border:2px solid var(--line); border-radius:0;
  box-shadow: inset -3px -3px 0 var(--lo), inset 3px 3px 0 var(--hi); font:400 22px/1 VT323, monospace; cursor:pointer}
.bevel.solid{background:var(--accent-solid); color:var(--on-accent)}
.bevel:active{box-shadow: inset 3px 3px 0 var(--lo), inset -3px -3px 0 var(--hi)}
:focus-visible{outline:3px solid var(--accent-ink); outline-offset:2px}
```

### 6.3 Núcleo (`syn.exe`)

- `#money`: `font:400 52px/.95 VT323; white-space:nowrap`. A VT323 avança 0,4 em por caractere, então "$ 1,2 quatri" (12 caracteres) ocupa 250 px e cabe em 264 px úteis. No celular, use `clamp(40px, 13vw, 52px)`.
- `.sub`: `13px/1.35 Archivo`, `--muted`.
- `#click-btn`: `display:grid; justify-items:center; gap:6px; width:100%; margin-top:14px; padding:14px 12px 12px`, fundo `--panel`, borda de 2 px `--line`, chanfro de 4 px (`inset -4px -4px 0 var(--lo), inset 4px 4px 0 var(--hi)`). O `<span>` usa `400 26px VT323`. O SVG tem 170 px no desktop e 150 px no celular. O `.pulse` continua com `scale(.94)` (desligado com movimento reduzido).
- `#click-hint`: `13px Archivo`, `--muted`, centralizado.

**Novo SVG do chip** (markup estático; o JS só mexe em `#lid-path` e `#lid-shape`, que continuam iguais):

```html
<svg viewBox="0 0 200 200" aria-hidden="true" shape-rendering="crispEdges">
  <defs>
    <rect id="pin" width="14" height="8"/>
    <clipPath id="lid"><path id="lid-path" d="M38 100 Q100 94 162 100 Q100 106 38 100Z"/></clipPath>
  </defs>
  <g fill="var(--muted)">
    <use href="#pin" x="10" y="56"/><use href="#pin" x="10" y="84"/><use href="#pin" x="10" y="112"/><use href="#pin" x="10" y="140"/>
    <use href="#pin" x="176" y="56"/><use href="#pin" x="176" y="84"/><use href="#pin" x="176" y="112"/><use href="#pin" x="176" y="140"/>
  </g>
  <path d="M48 28H152V36H160V44H168V52H176V148H168V156H160V164H152V172H48V164H40V156H32V148H24V52H32V44H40V36H48Z"
        fill="var(--chip)" stroke="var(--chip-edge)" stroke-width="3"/>
  <rect x="48" y="36" width="104" height="6" fill="#fff" opacity=".14"/>
  <path id="lid-shape" d="M38 100 Q100 94 162 100 Q100 106 38 100Z" fill="#fff"/>
  <g clip-path="url(#lid)">
    <circle cx="100" cy="100" r="30" fill="var(--accent)"/><circle cx="100" cy="100" r="12" fill="#000"/>
    <rect x="104" y="88" width="8" height="8" fill="#fff" opacity=".8"/>
  </g>
  <text x="100" y="160" text-anchor="middle" font-family="VT323, monospace" font-size="30" fill="#FFF8EC" letter-spacing="3">SYN</text>
</svg>
```

O que mudou em relação ao atual: cantos em degrau no lugar de `rx=30`, pinos sem arredondamento (`rx` removido), brilho quadrado, "SYN" em VT323 e `shape-rendering="crispEdges"`.

### 6.4 Loja (`loja.app`)

- `h2` ("Decisões", "Infraestrutura"): `400 28px/1 VT323`, `display:flex; gap:8px`, e um quadrado de 10×10 em `--accent` com borda de 2 px antes (`::before`).
- `.list`: **mantém o `minmax(min(100%,240px),1fr)` do jogo.** Isso dá 1 coluna em 1280 e 3 no tablet. Testei 2 colunas em 1280: os nomes ficam espremidos ("Interpretabilidade" encosta no preço) e a lista nem fica mais curta, porque cada cartão cresce na altura.
- **Cartão `.item`** (os dois tipos):
  ```css
  .item{display:grid; gap:3px 10px; align-content:start; text-align:left; padding:9px 11px 10px; min-height:44px;
    background:var(--card); border:2px solid var(--line); border-radius:0; box-shadow:3px 3px 0 var(--line); font:400 14px/1.35 Archivo}
  .item .name{font-weight:600; line-height:1.25; overflow-wrap:anywhere}
  .item .desc{grid-column:1/-1; font-size:13px; color:var(--muted)}
  .item .cost{font:400 22px/1 VT323; white-space:nowrap}
  /* decisão: nome | preço ; desc ; efeito */
  .item[data-upgrade-id]{grid-template-columns:minmax(0,1fr) auto}
  .item[data-upgrade-id] .name{grid-column:1; grid-row:1}
  .item[data-upgrade-id] .cost{grid-column:2; grid-row:1}
  .item .effect{grid-column:1/-1; font-size:13px; font-weight:700; color:var(--accent-ink)}
  /* infraestrutura: [quantidade] nome | preço ; desc + rate */
  .item[data-gen-id]{grid-template-columns:auto minmax(0,1fr) auto; align-items:center}
  .item[data-gen-id] .count{grid-column:1; grid-row:1; min-width:30px; padding:2px 5px 1px; text-align:center;
    background:var(--accent-tint); border:2px solid var(--line); font:400 20px/1 VT323; color:var(--ink)}
  .item[data-gen-id] .name{grid-column:2; grid-row:1}
  .item[data-gen-id] .cost{grid-column:3; grid-row:1}
  .item .rate{font-weight:700; color:var(--accent-ink)}
  ```
  A ordem no DOM não muda: o leitor de tela continua lendo nome, quantidade, descrição e preço.
- **Estados** (prancha T08):

  | Estado | Regra |
  |---|---|
  | normal | o cartão acima |
  | hover | `border-color` e cor da sombra em `--accent-ink` |
  | pressionado | `translate:3px 3px; box-shadow:none` |
  | foco | `outline:3px solid var(--accent-ink); outline-offset:2px` |
  | disabled | `background:var(--panel); box-shadow:none; opacity:.6; cursor:not-allowed` (controle desabilitado não entra na exigência de contraste) |
  | `.grave` | borda `2px dashed var(--line)` e o ícone `aviso` de 16 px antes do nome (`.item.grave .name::before{content:""; display:inline-block; width:16px; height:16px; margin-right:6px; vertical-align:-3px; background:var(--ic-aviso) 0 0/16px 16px; image-rendering:pixelated}`) |
  | `.final` | `background:var(--accent-solid); color:var(--on-accent)`; `.desc` e `.effect` herdam a cor |

- **`details` (eras anteriores)**: `summary` com `list-style:none`, `min-height:44px`, `400 22px/1 VT323`, `--muted`, e um triângulo de borda CSS (▸ fechado, ▾ aberto, 8 px). Esconda o marcador nativo com `summary::-webkit-details-marker{display:none}`.
- **`.empty`**: `400 20px/1.1 VT323`, `--muted`, `padding:10px 12px; border:2px dashed var(--muted)`.

### 6.5 Jornal (`jornal.html`)

- `.masthead`: `700 28px/1.05 Newsreader`, centralizado, `border-bottom:2px solid var(--ink)`. O cabeçalho do jornal não vira pixel: o jornal é o único lugar "sério" da tela, e o contraste é parte da piada.
- `.dateline`: `400 18px/1 VT323`, `--muted`, `border-bottom:4px double var(--ink)`.
- `.feed li`: `padding:10px 0; border-bottom:2px solid var(--rule)`. `.when`: `400 18px/1 VT323`, `--muted`. `p`: `500 17px/1.3 Newsreader`.
- `.k-incident .when`: vira um selo, com `display:inline-block`, fundo `--accent-tint`, borda de 2 px `--line`, cor `--ink` e `padding:1px 5px 0`.
- `.k-era p`: `400 30px/1 VT323`, `--accent-ink`.
- Jornal vazio (`.feed:empty::before`): mesmo texto de hoje, em `400 20px/1.15 VT323`, `--muted`.

### 6.6 Barra de tarefas (`header.top`)

- ≥ 600 px: `position:fixed; left:0; right:0; bottom:0; height:46px; z-index:5` (abaixo do `.modal`, que tem `z-index:10`), `display:flex; align-items:center; gap:10px; padding:0 8px`, fundo `--bar`, `border-top:2px solid var(--line)`. O `body` ganha `padding-bottom:46px` onde a página rola.
- `h1`: vira o botão Iniciar. Altura de 34 px, fundo `--accent-tint`, borda de 2 px, chanfro, `400 24px VT323`, com o ícone `chip` de 20 px antes (`::before` com `var(--ic-chip)`). Continua sendo o `h1`.
- `#era-name`: chip sólido de 30 px, `background:var(--accent-solid); color:var(--on-accent)`, `400 22px VT323`.
- `#era-tag`: `13px Archivo`, `--muted`, uma linha com reticências.
- `#reset-btn`: `.bevel` de 34 px, encostado à direita (`margin-left:auto` ou `.era{flex:1}`).
- < 600 px: `position:static`, `flex-wrap:wrap`, `border-bottom` no lugar do `border-top`. O `h1` e o Recomeçar ficam na linha 1 (44 px de toque). O `.era` vai para a linha 2 (`flex-basis:100%`). Isso já é o comportamento atual do jogo.

### 6.7 Ícones da mesa (decorativos)

`<div class="desk" aria-hidden="true">` no começo do `<body>`, visível só com ≥ 1000 px. Coluna em `left:12px; top:16px; width:84px`, `gap:16px`. Cada ícone é um PNG de 24×24 desenhado a 48 px (`image-rendering:pixelated`) com um rótulo em `400 17px/1 VT323` numa etiqueta (`--bg`, borda de 2 px `--line`, sombra `2px 2px 0 rgba(20,16,40,.45)`). Um conjunto por era, trocado por `data-era`: *(Atualização: no jogo, a mesa virou `<aside class="desk">` depois do `<main>`, montada a partir de `CONTENT.arquivos`, e cada ícone é um botão que abre o arquivo. Ver `docs/telas.md`.)*

| Era | Ícones (arquivo → rótulo) |
|---|---|
| 1 | `lixeira` Lixeira · `pptx` pitch_deck_v3.pptx · `txt` ideias.txt |
| 2 | `lixeira` Lixeira · `sheet` contratações.xlsx · `pptx` rodada_A.pptx |
| 3 | `lixeira` Lixeira · `pdf` termos_v47.pdf · `sheet` demissões.xlsx |
| 4 | `lixeira` Lixeira · `contrato` contrato_energia.pdf · `cadeado` acesso_root |
| 5 | `lixeira` Lixeira · `chip` v∞.bin · `aviso` não_clique.exe |

Os ícones estão em `dist/icones.json` como data URI (servem para o `src` de um `<img alt="">`) e em `dist/arte.css` como `--ic-<nome>` (servem para `background`).

## 7. Layout responsivo

| Largura | Grade | Rolagem | Barra | Ícones |
|---|---|---|---|---|
| ≥ 1600 | `300px minmax(420px,480px) 1fr 360px`, áreas `"core shop . paper"` | por janela | embaixo, fixa | sim |
| 1000–1599 | `minmax(0,300px) minmax(0,1fr) minmax(0,340px)`, áreas `"core shop paper"` | por janela | embaixo, fixa | sim |
| 600–999 | `1fr 1fr`, áreas `"core paper" "shop shop"` | a página | embaixo, fixa | não |
| < 600 | uma coluna: core, paper, shop | a página | em cima, estática | não |

**≥ 1000 px (e altura ≥ 640 px):** nada rola na página, quem rola é cada janela.

```css
@media (min-width:1000px) and (min-height:640px){
  .game{height:calc(100dvh - 46px); padding:16px 20px 16px 104px; gap:20px; max-width:none;
        grid-template-rows:minmax(0,1fr); align-items:start}
  .shop{align-self:stretch; min-height:0} .shop .win-body{flex:1; min-height:0; overflow-y:auto}
  .paper{height:min(600px,100%)} .paper .win-body{flex:1; display:flex; flex-direction:column; min-height:0}
  .feed{flex:1; max-height:none; overflow-y:auto}
}
```

Com altura menor que 640 px, a página volta a rolar e as janelas ficam com a altura do conteúdo.

**≥ 1600 px:** a coluna do meio fica vazia de propósito, para a arte aparecer (prancha T17). Entre 1000 e 1599 px as janelas cobrem o centro do papel de parede (a torre fica atrás da loja). Escolhi priorizar a loja legível em 1280 em vez de mostrar a torre. A arte aparece nas bordas, embaixo do núcleo e do jornal, nos vãos e inteira na tela final.

**Celular:** `.game{padding:14px 16px 30px 10px; gap:20px}`. A margem direita é maior para caber a sombra de 6 px sem gerar rolagem horizontal. Mantenha o `body{overflow-x:clip}` que já existe.

## 8. Papel de parede

- **Arte:** 640×400, sempre ampliada por um **inteiro** N com `image-rendering:pixelated`. Escala fracionada borra o pixel.
- **N** = o menor inteiro que cobre a tela: `max(ceil(largura/640), ceil(altura/400))`. Em CSS, com media queries:
  ```css
  :root{--wall-n:1}
  @media (min-width:641px),  (min-height:401px) {:root{--wall-n:2}}
  @media (min-width:1281px), (min-height:801px) {:root{--wall-n:3}}
  @media (min-width:1921px), (min-height:1201px){:root{--wall-n:4}}
  @media (min-width:2561px), (min-height:1601px){:root{--wall-n:5}}
  ```
  Exemplos: 1280×800 dá N=2 (encaixe exato), 1920×1080 dá N=3, tablet 820×1180 dá N=3, celular 390×844 dá N=3 e 360×740 dá N=2.
- **Camada fixa**, em vez de `background-attachment:fixed` (que o Safari do iOS ignora):
  ```css
  body::before{content:""; position:fixed; inset:0; z-index:-2; pointer-events:none;
    background:var(--wall-sky) var(--wall) no-repeat;
    background-size:calc(640px * var(--wall-n)) calc(400px * var(--wall-n));
    background-position:center bottom max(calc(-10px * var(--wall-n)), calc(100vh - 400px * var(--wall-n)));
    image-rendering:pixelated}
  ```
- **Recorte:** centralizado na horizontal. Na vertical fica ancorado embaixo, mas até 10 linhas da arte podem ficar abaixo da tela antes de cortar o céu. Motivo: as 26 linhas de baixo de toda arte são chão, sem nada importante. Com a barra de 46 px por cima, em N=2 somem 23 linhas e em N=3 somem 10 + 15. Nos dois casos fica dentro das 26.
- **Seleção:** `dist/arte.css` define `--wall` e `--wall-sky` por `:root[data-era="N"]`, e `--end-wall` e `--end-sky` por `:root[data-ending="…"] #ending`. A cor do céu aparece enquanto a imagem decodifica.
- **Era 3 é a cidade "neutra"**, com a mesma geografia das artes de final. Os prédios ficam nos mesmos lugares em todas as eras e finais, então a cidade de cada final é a mesma cidade transformada.

## 9. Modal Recomeçar (T09)

- `.modal` (fundo): troque o `light-dark(#0008,#000a)` por pontilhado, `background:repeating-conic-gradient(rgba(20,16,40,.5) 0 25%, transparent 0 50%) 0 0/4px 4px`.
- `.card` vira `.win` com 400 px de largura, a barra `recomeçar.exe` (ícone `aviso`) e no corpo (padding 18 px) o ícone `aviso` em 48 px ao lado do `#reset-q` (`600 17px/1.4 Archivo`).
- `.row`: `#reset-no` como `.bevel` e `#reset-yes` como `.bevel.solid`, com 44 px de altura e `gap:12px`.
- O foco abre no Cancelar (já é assim no JS), então o anel de foco aparece nele ao abrir.

## 10. Tela final (T10–T16)

### 10.1 Markup novo do `#ending`

Os ids continuam e a `.card` continua sendo o elemento que rola. Some a `.ending-body`. O botão vai para dentro de `final.txt`, logo depois do texto:

```html
<div id="ending" class="modal ending" hidden>
  <div class="end-decor" aria-hidden="true"> …6 conjuntos, ver 10.3… </div>
  <div class="card wide" role="dialog" aria-modal="true" aria-labelledby="ending-title">
    <section class="win end-final">
      <div class="tb"><i class="tb-ic" style="--ic: var(--ic-nota)"></i><span>final.txt</span><b></b><b></b></div>
      <div class="win-body">
        <p class="kicker">Final</p>
        <h2 id="ending-title"></h2>
        <div id="ending-text"></div>
        <div class="row"><button id="restart-btn" class="solid bevel">Jogar de novo</button></div>
      </div>
    </section>
    <section class="win end-plot">
      <div class="tb"><i class="tb-ic" style="--ic: var(--ic-sheet)"></i><span>trajetoria.svg</span><b></b><b></b></div>
      <div class="win-body"><svg id="ending-plot" viewBox="0 0 320 320" role="img" aria-label="Trajetória da SYN nos dois eixos"></svg></div>
    </section>
    <section class="win end-log">
      <div class="tb"><i class="tb-ic" style="--ic: var(--ic-txt)"></i><span>o_que_mais_pesou.log</span><b></b><b></b></div>
      <div class="win-body"><h3>O que mais pesou</h3><ol id="ending-influences"></ol></div>
    </section>
  </div>
</div>
```

(Cada `.tb` leva `aria-hidden="true"`, igual à [seção 6.1](#61-janela).)

### 10.2 Layout

- `#ending` (`.modal.ending`): `background:var(--end-sky) var(--end-wall) no-repeat`, com o mesmo `background-size` e `background-position` da [seção 8](#8-papel-de-parede).
- `.card.wide`: deixa de ser cartão. `position:fixed; inset:0; max-width:none; max-height:none; background:none; border:0; border-radius:0; box-shadow:none; overflow-y:auto`.
- ≥ 1000 px (o `.end-decor` vem antes da `.card` no DOM e fica por baixo dela; como a `.card` é transparente, ele aparece. O `padding-bottom` de 66 px tira as janelas de cima da barra falsa): `display:grid; padding:20px 20px 66px 112px; column-gap:20px; row-gap:18px; grid-template-columns:minmax(0,480px) minmax(0,1fr) minmax(0,340px); grid-template-areas:"final . plot" "final . log"; grid-template-rows:auto 1fr; align-items:start`. A coluna do meio fica livre para a torre aparecer.
  - O SVG do plot fica com 284 px de largura, centralizado. Com 6 itens em "o que mais pesou", a coluna da direita cabe em 800 px de altura.
  - **Máquinas** é exceção: `final.txt` desce 108 px (`margin-top`) e a legenda vai para o canto superior esquerdo, para não cobrir a piada "OTIMIZANDO HUMANIDADE… 99%".
- < 1000 px: uma coluna (`final`, `plot`, `log`), `gap:18px`, `padding:14px 16px 24px 10px`, `max-width:640px; margin-inline:auto`. Sem ícones e sem legenda.
- `.kicker` = "Final" em `400 20px VT323`, `--muted`. O `h2` usa `400 52px/.95 VT323` (Máquinas e SaaS usam `800 40px/1.05 Archivo`, veja a tabela) com `text-wrap:balance`. O texto usa `400 15px/1.55 Archivo`, `max-width:65ch`.
- Plot: os textos do SVG passam a `VT323` (15 px, `.q` com 17 px e cor `--ink`). O fundo usa `rx="6"`, que o JS escreve, então zere o canto com CSS: `#ending-plot > rect:first-child{rx:0}`. A linha e o ponto continuam como estão. Ponha `shape-rendering:crispEdges` no SVG.

### 10.3 Paleta e enfeites de cada final

As variáveis são escopadas em `:root[data-ending="…"] #ending`. **A tela final ignora o tema claro/escuro**: cada final é um lugar com cor própria.

| Final | `--bg` / `--ink` / `--muted` | `--line` · `--panel` | Barra de título (`--tb-bg` / `--tb-ink`) | `--accent` · `--accent-solid` / `--on-accent` · `--accent-ink` | Moldura |
|---|---|---|---|---|---|
| solarpunk | `#FFF8EC` / `#1E1A2E` / `#5E5870` | `#2A2440` · `#F3E9D6` | `#bbd6c4` / `#1E1A2E` | `#3C8A56` · `#3a8453` / `#FFFFFF` · `#2a613c` | padrão (2 px, pontilhado) |
| tecnofeudal | `#120B2A` / `#F4F1EA` / `#B9AFD6` | `#FFB82E` · `#1E1442` | `#FFB82E` / `#120B2A` | `#FFB82E` · `#FFB82E` / `#120B2A` · `#FFB82E` | padrão, borda dourada |
| máquinas | `#FFFFFF` / `#2A2D38` / `#6B7080` | `#C9CDD8` · `#F4F6FA` | `#F4F6FA` / `#6B7080`, `--tb-font:600 11px/1 Archivo`, caixa-alta, `letter-spacing:.12em`, sem quadradinhos | `#4FC3F7` · `#4FC3F7` / `#0E2A3A` · `#0B6FA4` | borda de 1 px, **sem sombra**, sem chanfro, `h2` em Archivo 800 40 px |
| deriva | `#2B1240` / `#F4F1EA` / `#C9A9D9` | `#FF4FA3` · `#3A1A55` | `#FF4FA3` / `#2B1240`, `text-shadow:2px 0 #3EF0E0, -2px 0 #FFE14F` | `#FF4FA3` · `#FF4FA3` / `#2B1240` · `#FF8CC4` | padrão, borda magenta |
| saas | `#FFFFFF` / `#2A2A2A` / `#6E6A60` | `#D5D0C4` · `#F2F2EF` | `#F2F4F7` / `#4A4A4A`, `600 12px Archivo`, sem quadradinhos | `#2F5D8A` · `#2F5D8A` / `#FFFFFF` · `#2F5D8A` | borda de 1 px, `border-radius:6px`, sombra lisa `0 10px 30px rgba(20,24,40,.18)` no lugar do pontilhado, `h2` em Archivo 800 40 px |
| desligamento | `#F4F1EA` / `#3A3650` / `#6E6A80` | `#5C5872` · `#E8E4DA` | `#E2DED6` / `#3A3650` | `#5C5872` · `#5C5872` / `#FFFFFF` · `#4A4660` | padrão |

Contraste conferido em todos: `--ink`/`--bg` ≥ 10:1, `--muted`/`--bg` ≥ 4,6:1, `--on-accent`/`--accent-solid` ≥ 4,6:1.

**Enfeites** (`.end-decor`, `aria-hidden`, `position:fixed`, um conjunto por final mostrado com `:root[data-ending="x"] [data-for="x"]{display:block}`). Ícones à esquerda (≥ 1000 px), legenda no alto do vão central (≥ 1000 px) e barra de tarefas falsa embaixo (≥ 600 px):

| Final | Ícones (arquivo → rótulo) | Legenda (nome / linha 2) | Barra: Iniciar · janelas · bandeja · relógio |
|---|---|---|---|
| solarpunk | `receita` receitas_da_vó.txt · `sheet` escala_da_horta.xls · `halter` pesos_do_bairro.bin | horta_comunitaria.png / foto: dona Cida, do 3º andar | nós · horta.xls, assembleia_quinta.txt · energia: 100% solar · 06:12 |
| tecnofeudal | `contrato` contrato_vitalício.pdf · `cadeado` SYN+ (obrigatório) · `vendido` meus_dados.csv (vendido) | castelo_syn.png / gerenciado pela sua organização | SYN+ · SYN Mail · patrocinado, renovar_contrato.exe · score 612 (−3) · plano: básico · 23:47 |
| máquinas | `txt` LEIA-ME_humano.txt | usuario_legado.png / escolhido para você, por você* | Iniciar · proc_0x3F2A, proc_0x3F2B · processos: 8.402.117 · indisponível para humanos · --:-- |
| deriva | `torradeira` torradeira.exe · torradeira (2).exe · torradeira - Cópia.exe | sem_título (37).png / alterado por: ? | ??? · geladeira.exe, semáforo.exe, +31 · (vazio) · 25:71 |
| saas | `pptx` Q3_final_FINAL_v2.pptx · `sheet` OKRs_2032.xlsx · `fatura` fatura_R$19,90.pdf | sinergia_stock_04.jpg / licença da imagem: pendente | Iniciar · Reunião (podia ser e-mail), Q3_final_FINAL_v2.pptx · teste grátis: 3 dias · depois R$ 19,90/mês · seg 09:00 |
| desligamento | `nota` bilhete.txt · `pdf` cardápio_pizzaria.pdf · `txt` lista_telefônica.txt | amanhecer.jpg / tirada com uma câmera de verdade | Iniciar · bilhete.txt · sem conexão · e tudo bem · 06:40 |

A moldura vira CSS direto: em máquinas, `#ending .win{border-width:1px} #ending .win::after{display:none}` e `.bevel{box-shadow:none}`; no SaaS, o mesmo mais `border-radius:6px; box-shadow:0 10px 30px rgba(20,24,40,.18)`.

O SaaS usa "R$ 19,90", igual ao texto do final no `content`. As pranchas antigas da página "Exploração" ainda dizem "$ 19,90".

## 11. Mudanças no JavaScript

Três linhas no script `ui`, todas de atributo, sem lógica nova:

```js
// render(), logo depois de document.documentElement.style.setProperty('--accent', era.accent)
// (o render roda a cada 100 ms; o if evita reescrever o atributo à toa):
if (document.documentElement.dataset.era !== String(era.id)) document.documentElement.dataset.era = era.id;

// showEnding(), primeira linha:
document.documentElement.dataset.ending = state.ending;

// restart(), antes de render(true):
delete document.documentElement.dataset.ending;
```

- `data-era` escolhe o papel de parede, os ícones da mesa e o `--on-accent`/`--accent-solid`.
- `data-ending` escolhe a arte, a paleta e os enfeites do final.
- Um save carregado já com final passa por `render` e depois por `showEnding`, então funciona sem nada a mais.
- Sem JS no ar, o `:root` sem `data-era` fica sem papel de parede, só com a cor de `--bg`. Aceitável.

## 12. Verificação

1. `node --test`: as 65 verdes, incluindo as 15 de UI.
2. `node tools/screenshots.mjs` e comparação com `screens/`. A comparação é visual, não pixel a pixel: os mockups têm números de outra partida, então compare estrutura, cor, tipografia e espaçamento.
3. Na mão:
   - Tab percorre a barra, o chip, as decisões, a infraestrutura e o `summary`, com anel de foco visível em tudo.
   - Em 360 px não há rolagem horizontal.
   - Com movimento reduzido, nem o `.pulse` nem a entrada do jornal animam.
   - Nos 6 finais, o botão "Jogar de novo" abre focado e com anel.
   - A torre aparece no vão central em 1280 e em 1920.
4. **Fonte reserva:** antes da VT323 carregar (ou sem rede), o fallback monoespaçado é 50% mais largo e o dinheiro estoura a janela. Use uma face de fallback com `size-adjust`:
   ```css
   @font-face{font-family:"VT323 fallback"; src:local("Courier New"), local("DejaVu Sans Mono"), local("Menlo"); size-adjust:67%}
   /* e use: font-family: VT323, "VT323 fallback", monospace */
   ```

## 13. Fase 2: a arte que muda peça por peça

**Fora do escopo desta implementação, de propósito.** Com PNG estático, o papel de parede muda **por era** e o final tem arte própria. A ideia original (a cidade se transformando aos poucos na direção do quadrante para onde a partida está indo, em vez de pular de uma vez no final) não cabe em PNG sem virar colagem.

O caminho que eu recomendo, quando quiserem:

- Um 4º script, `<script id="art">`, com o gerador portado. O `generator/px.mjs` já foi escrito para isso: é o mesmo código, trocando `png()` por `putImageData` num `<canvas>` fixo atrás de tudo.
- O script lê `window.__game.state` (`era`, `axes`, `ending`). A partir da era 4, liga peças do quadrante dominante conforme a força da inclinação, com uma peça a cada faixa de distância do centro (`hypot(control, autonomy)` ≥ 25, 45, 65).
  - Solarpunk: hortas nos telhados, depois a pipa, depois a placa "NOSSO".
  - Tecnofeudal: placa dourada, depois a fila, depois o grid de satélites.
  - Máquinas: vitrine, depois a barra de progresso, depois a cidade branca.
  - Deriva: um outdoor glitchado, depois os prédios tortos, depois a torradeira voando.
  - SaaS: marca d'água "AMOSTRA" crescendo.
- Custo estimado: ~75 KB de código sem minificar, contra 217 KB de data URI. Ou seja, a fase 2 também resolve o peso da fase 1.
- Isso exige mexer no gerador para desenhar em camadas (hoje cada cena sai inteira), e a cidade compartilhada facilita: as peças caem nos mesmos prédios.

## 14. Pendências e observações

- **Início com 2 geradores, não 1.** O `docs/telas.md` diz que o início mostra só o "Notebook do estagiário", mas `visibleGenerators` filtra por `era <= state.era`, então o "Servidor no porão" (era 1) também aparece. A T02 segue o código. Vale corrigir o `telas.md`.
- **A deriva natural é forte.** Isto é leitura minha, com confiança média. Um bot com 4 cliques/s que comprava **só** decisões solarpunk (descentralizar e pôr rédea) terminou em Deriva aos 216 min. Ele só chegou ao Solarpunk com 8 cliques/s (142 min). O SaaS também precisou de mais cliques. Um humano rápido termina antes e sofre menos deriva, então pode não ser problema. Mas se os playtests mostrarem que "todo mundo cai em Deriva/Máquinas", a causa é o `DRIFT_BASE`.
- **O kicker "Final" não mostra o tempo de partida.** Mostrar "Final · 142 min" exigiria mexer no JS. Ficou só "Final".
- **Tema escuro nos finais:** ignorado de propósito ([10.3](#103-paleta-e-enfeites-de-cada-final)).

## 15. Arquivos desta pasta

| Caminho | O que é |
|---|---|
| `screens/T01…T17.png` | Referência visual de cada prancha (1×) |
| `mockups/T01…T17.html` | As pranchas em HTML. Abra no navegador e inspecione: os estilos inline são os valores exatos |
| `wallpapers/era1…5.png`, `wallpapers/final-*.png` | Arte 640×400 |
| `icons/*.png` | 16 ícones de 24×24 (`aviso cadeado chip contrato fatura halter lixeira nota pasta pdf pptx receita sheet torradeira txt vendido`) |
| `dist/arte.css` | Arte em data URI por `data-era`/`data-ending` mais `--ic-*`. Cole no fim do `<style>` |
| `dist/icones.json` | Ícones em data URI, para `<img src>` no markup estático |
| `generator/render.mjs` | `node generator/render.mjs` regera `wallpapers/` e `icons/` (Node 22, sem dependências) |
| `generator/inline.mjs` | `node generator/inline.mjs` regera `dist/` |
| `generator/sim.mjs` | Bot que joga com a engine real e gera os números das pranchas: `node generator/sim.mjs caminho/index.html` |
| `generator/px.mjs`, `scenes.mjs`, `eras.mjs`, `icons.mjs` | O desenho: motor de pixel (pontilhado Bayer 4×4, fonte 5×7 com acentos), cidade e cenas, eras, ícones |
