# Telas do Aceito os Termos

Inventário de todas as telas e estados do jogo, o contrato que o JavaScript espera do HTML e do CSS, e screenshots de referência. Serve para levar a outra sessão e testar estilos diferentes sem quebrar o jogo.

O jogo inteiro é um arquivo, `index.html`, com três scripts: `content` (textos e números), `engine` (regras, sem DOM) e `ui` (DOM, loop e save). **Um redesign mexe no `<style>` e no markup estático. Os scripts `content` e `engine` não mudam.** O `ui` só muda se você trocar a estrutura interna dos cards (veja [Contrato](#contrato-com-o-javascript)).

## Como usar em outra sessão

**Com o repositório na sessão:** cole o prompt abaixo. A sessão lê este arquivo, olha as imagens em `docs/telas/` e gera as screenshots novas para comparar.

**Sem o repositório:** cole este arquivo inteiro e anexe as imagens de `docs/telas/` que importam (no mínimo `principal-era3.jpg`, `principal-celular.jpg`, `final-solarpunk.jpg` e `decisoes-anteriores-abertas.jpg`).

Prompt pronto:

```text
Repositório: VictorAndreon/aceite-os-termos. É um clicker satírico de IA num único index.html.
Leia docs/telas.md inteiro antes de começar e olhe as screenshots em docs/telas/.

Quero testar uma direção visual nova: [DESCREVA AQUI: ex. "terminal dos anos 80",
"revista de negócios dos anos 90", "brutalista", "interface de banco corporativo"].

Regras:
- Mude só o <style> e o markup estático do <body>. Não toque nos scripts content e engine.
- Respeite o contrato da seção "Contrato com o JavaScript": ids, classes, atributos e
  variáveis CSS que o JS usa continuam existindo.
- A cor da era chega por --accent, que o JS troca a cada era. Use a variável, não fixe a cor.
- Claro e escuro precisam funcionar (prefers-color-scheme e data-theme).
- Nada de rolagem horizontal em 360px de largura.
- No fim, rode `node --test` (tudo verde) e `node tools/screenshots.mjs`, e me mostre
  principal-era3, principal-celular, final-solarpunk e principal-era3-escuro lado a lado
  com as originais.
Trabalhe numa branch nova, não na main.
```

## Mapa de telas

O jogo tem uma tela principal e duas janelas modais.

| Tela | O que é | Elemento raiz |
|---|---|---|
| Principal | Onde o jogo acontece. Cabeçalho mais três colunas | `header.top` + `main.game` |
| Recomeçar | Confirma apagar o progresso | `#reset-dialog` |
| Final | Desfecho da partida: texto, gráfico da trajetória e o que mais pesou | `#ending` |

### Principal

**Cabeçalho (`header.top`)**
- Título fixo "Aceito os Termos".
- Era atual: `#era-name` ("Era 3 de 5: Big Tech", na cor da era) e `#era-tag` (o slogan da era).
- Botão `#reset-btn` "Recomeçar", estilo discreto (`.ghost`).
- Uma faixa na cor da era embaixo do cabeçalho.

**Núcleo (`section.core`)**
- `#money`: o dinheiro, o número grande da tela.
- Linha de apoio: `#rate` (receita por segundo) e `#capacity` (parâmetros e quanto falta para a próxima era).
- `#click-btn`: o botão de clicar. É o chip "SYN" com um olho. O olho abre um pouco mais a cada era (o JS troca a forma de `#lid-path` e `#lid-shape`); a íris usa `--accent`. Ganha a classe `pulse` por 80 ms a cada clique.
- `#click-hint`: "Cada resposta rende $ X".

**Loja (`section.shop`)**
- Título "Decisões" (`#upgrades-h`, recebe foco depois de uma compra).
- `#upgrades`: decisões da era atual numa `.list`. As de eras anteriores ainda não compradas ficam num `<details>` fechado, "Decisões de eras anteriores (N)". Se a era não tem decisão nova: `<p class="empty">Nenhuma decisão nova nesta era. Por enquanto.</p>`.
- Título "Infraestrutura" e `#generators`: os geradores (notebook, porão, rack…). A lista só cresce, nunca é recriada.

**Jornal (`section.paper`)**
- "O Diário do Amanhã": cabeçalho de jornal em serifa (`.masthead`), linha de edição (`#dateline`) e o feed `#feed`.
- Três tipos de item no feed, pela classe do `<li>`:
  - `k-headline`: manchete comum.
  - `k-incident`: incidente. O rótulo vai na cor da era e em negrito.
  - `k-era`: virada de era. O texto vai grande e na cor da era.
- O item mais novo fica em cima e entra com uma animação curta.

### Recomeçar (`#reset-dialog`)

Pergunta "Apagar todo o progresso e começar de novo no porão?", com "Cancelar" (`#reset-no`) e "Apagar e recomeçar" (`#reset-yes`, botão cheio na cor da era). Esc fecha.

### Final (`#ending`)

- Rótulo "Final" (`.kicker`) e título `#ending-title`.
- `#ending-text`: dois ou três parágrafos.
- `#ending-plot`: SVG desenhado pelo JS. Quadrado com os quatro quadrantes (Deriva, Máquinas, Solarpunk, Tecnofeudal), o quadradinho tracejado "SaaS" no centro (`rect.saas`), os eixos rotulados e a trajetória da partida na cor da era, com um ponto no fim.
- "O que mais pesou" (`#ending-influences`): até 5 compras, cada uma com a direção entre parênteses (`.dir`). Pode ter uma linha extra, "A deriva natural…". Vazio: "Nenhuma compra pesou de verdade."
- `#restart-btn` "Jogar de novo".

Os seis finais usam o mesmo layout. Muda o texto, a trajetória e a cor: os cinco finais de "Lançar v∞" saem na cor da era 5 (vermelho); o Desligamento costuma sair na era 4 (verde), onde fica a cadeia de compras dele.

| id | Título |
|---|---|
| `solarpunk` | Solarpunk cooperativo |
| `tecnofeudal` | Tecnofeudalismo |
| `maquinas` | Era das Máquinas |
| `deriva` | Deriva |
| `saas` | Só mais um SaaS |
| `desligamento` | Desligamento |

## Estados e variações

**Eras.** O que muda de uma era para outra: `--accent`, o nome e o slogan no cabeçalho, a abertura do olho, as decisões disponíveis e os geradores novos.

| Era | Nome | Slogan | `--accent` |
|---|---|---|---|
| 1 | Script de garagem | Três amigos, um notebook e um pitch deck. | `#e8590c` |
| 2 | Startup de IA | Estamos contratando. Ninguém sabe para quê. | `#7048e8` |
| 3 | Big Tech | Grande demais para quebrar. Grande demais para explicar. | `#1c7ed6` |
| 4 | Infraestrutura planetária | Se tem tomada, tem SYN. | `#0ca678` |
| 5 | Desfecho | Obrigado por fazer parte da nossa jornada. | `#e03131` |

**Cards (`button.item`).** A mesma classe vale para decisões e geradores.

| Variante | Como aparece | Quando |
|---|---|---|
| normal | borda fina | dá para comprar |
| `:disabled` | apagado | sem dinheiro |
| `.grave` | borda tracejada na cor do texto | as decisões do caminho de desligamento |
| `.final` | fundo cheio na cor da era, texto `--on-accent` | "Lançar v∞", a compra que encerra a partida |

**Tamanhos de tela.**
- Acima de 1000px: três colunas (núcleo, loja, jornal).
- De 600 a 1000px: núcleo e jornal lado a lado, loja embaixo ocupando a largura.
- Abaixo de 600px: uma coluna (núcleo, jornal, loja). O feed fica limitado a 45% da altura e o cabeçalho quebra a era para uma segunda linha.

**Tema.** Claro e escuro pelo `prefers-color-scheme`. Se o `<html>` tiver `data-theme="light"` ou `data-theme="dark"`, isso manda (o visualizador de artefatos do Claude define esse atributo).

**Movimento.** Com `prefers-reduced-motion`, o olho e o feed não animam.

**Estado vazio.** No começo do jogo o feed está vazio e só há o notebook na infraestrutura (veja `principal-inicio.jpg`).

## Contrato com o JavaScript

Pode mudar à vontade: todo o CSS, fontes, cores, espaçamentos, a ordem e o aninhamento do markup estático, textos fixos do markup ("Decisões", "Infraestrutura", "O Diário do Amanhã", o título).

Precisa continuar existindo:

**Ids que o JS lê ou escreve**

`capacity`, `click-btn`, `click-hint`, `dateline`, `ending`, `ending-influences`, `ending-plot`, `ending-text`, `ending-title`, `era-name`, `era-tag`, `feed`, `generators`, `lid-path`, `lid-shape`, `money`, `rate`, `reset-btn`, `reset-dialog`, `reset-no`, `reset-yes`, `restart-btn`, `upgrades`, `upgrades-h`.

Também: `#pin` e `#lid` (usados dentro do próprio SVG do olho) e os três `<script id="content|engine|ui">` (os testes extraem os dois primeiros pelo id).

**Seletores e atributos**

- `header.top` e `main`: recebem `inert` enquanto um modal está aberto.
- `.modal` com o atributo `hidden`: é assim que o JS abre e fecha as janelas. Como `.modal` tem `display:grid`, a regra `.modal[hidden]{display:none}` precisa continuar no CSS, senão o modal nunca some.
- `.card` dentro de `#ending`: o JS zera o `scrollTop` dele ao abrir o final. Quem rola no celular tem que ser esse elemento.
- `#click-btn.pulse`: classe do clique.
- `#upgrades details`: o JS lembra se estava aberto.

**HTML gerado pelo JS** (templates `genCard` e `upCard` no script `ui`)

```html
<!-- gerador -->
<button class="item" data-gen-id="…">
  <span class="name">…</span><span class="count">0</span>
  <span class="desc">… <span class="rate">+0,5/s cada.</span></span>
  <span class="cost">$ 15</span>
</button>

<!-- decisão (pode ter .grave ou .final) -->
<button class="item" data-upgrade-id="…">
  <span class="name">…</span><span class="desc">…</span>
  <span class="effect">+5% receita</span><span class="cost">$ 50 mil</span>
</button>

<!-- feed -->
<li class="k-headline|k-incident|k-era"><span class="when">Manchete · 6 min</span><p>…</p></li>
```

O render atualiza `.count`, `.cost` e `.rate` pelo seletor de classe, e os testes procuram `.effect`, `[data-gen-id]` e `[data-upgrade-id]`. Se o redesign precisar de outra estrutura nos cards, edite os templates no script `ui` mantendo essas classes e atributos.

**Variáveis CSS que o JS e o SVG usam**

- `--accent`: o JS define no `<html>` a cada era. Íris do olho, trajetória e ponto final do gráfico.
- `--bg`, `--ink`, `--muted`, `--line`, `--panel`: usadas direto nos SVGs (chip, pinos, fundo e eixos do gráfico, quadradinho SaaS).
- `text.q`: rótulos dos quadrantes no gráfico.

Pode renomear as outras variáveis à vontade. Essas seis não.

## Estilo atual

```css
--bg:     light-dark(#ffffff, #0f1013)
--ink:    light-dark(#121212, #f0f0f0)
--muted:  light-dark(#5d5d5d, #a4a6ab)
--line:   light-dark(#e2e2e2, #2a2c32)
--panel:  light-dark(#f3f4f6, #17191e)
--paper:  light-dark(#ffffff, #141518)
--accent: cor da era (tabela acima)
--on-accent: #fff
```

- Fontes (Google Fonts): Archivo para a interface e Newsreader para o jornal.
- Cantos arredondados (4 a 20px), bordas de 1px em `--line` e uma única sombra, a dos modais.
- Fundo do modal: `light-dark(#0008, #000a)`.

## Galeria

As imagens estão em `docs/telas/`, em 2x. São estados montados pelo script (dinheiro, compras e feed plausíveis), não de uma partida jogada.

| Arquivo | Tela | Viewport |
|---|---|---|
| `principal-inicio.jpg` | Primeiro acesso, feed vazio | 1280×800 |
| `principal-era1.jpg` … `principal-era5.jpg` | Meio de cada era | 1280×800 |
| `principal-era3-escuro.jpg` | Era 3 no tema escuro | 1280×800 |
| `principal-tablet.jpg` | Era 3, layout de duas colunas | 820×1180 |
| `principal-celular.jpg` | Era 3, uma coluna (primeira dobra) | 390×844 |
| `principal-celular-pagina-inteira.jpg` | Era 3, página inteira no celular | 390 de largura |
| `decisoes-anteriores-abertas.jpg` | Coluna da loja inteira, era 4, com as decisões antigas abertas. Mostra `.grave`, cards desabilitados e geradores | recorte |
| `modal-recomecar.jpg` | Janela de recomeçar | 1280×800 |
| `final-solarpunk.jpg` … `final-desligamento.jpg` | Os seis finais | 1280×800 |
| `final-maquinas-escuro.jpg` | Final no tema escuro | 1280×800 |
| `final-celular.jpg` | Final no celular, aberto no topo | 390×844 |

### Principal

![Primeiro acesso](telas/principal-inicio.jpg)
![Era 1](telas/principal-era1.jpg)
![Era 2](telas/principal-era2.jpg)
![Era 3](telas/principal-era3.jpg)
![Era 4](telas/principal-era4.jpg)
![Era 5](telas/principal-era5.jpg)
![Era 3, tema escuro](telas/principal-era3-escuro.jpg)
![Tablet](telas/principal-tablet.jpg)

<img src="telas/principal-celular.jpg" alt="Celular" width="320"> <img src="telas/decisoes-anteriores-abertas.jpg" alt="Loja com decisões anteriores abertas" width="320">

### Modais

![Recomeçar](telas/modal-recomecar.jpg)
![Final Solarpunk](telas/final-solarpunk.jpg)
![Final Tecnofeudal](telas/final-tecnofeudal.jpg)
![Final Máquinas](telas/final-maquinas.jpg)
![Final Deriva](telas/final-deriva.jpg)
![Final SaaS](telas/final-saas.jpg)
![Final Desligamento](telas/final-desligamento.jpg)
![Final, tema escuro](telas/final-maquinas-escuro.jpg)

<img src="telas/final-celular.jpg" alt="Final no celular" width="320">

## Regenerar e validar

```bash
node tools/screenshots.mjs
```

```bash
node --test
```

O primeiro reescreve todas as imagens de `docs/telas/` a partir do `index.html` atual (precisa do Playwright com Chromium). O segundo roda os 65 testes; os 15 de interface (`tests/ui.test.mjs`) pegam a maior parte do que um redesign quebra: clique, compra, modais, foco, final no celular e rolagem horizontal em 360px.
