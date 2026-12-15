# Telas do Aceito os Termos

Inventário de todas as telas e estados do jogo, o contrato que o JavaScript espera do HTML e do CSS, e screenshots de referência. Serve para levar a outra sessão e testar estilos diferentes sem quebrar o jogo.

O jogo inteiro é um arquivo, `index.html`, com três scripts: `content` (textos e números), `engine` (regras, sem DOM) e `ui` (DOM, loop e save). **Um redesign mexe no `<style>` e no markup estático. Os scripts `content` e `engine` não mudam.** O `ui` só muda se você trocar a estrutura interna dos cards (veja [Contrato](#contrato-com-o-javascript)).

O visual atual é a direção C, "desktop pixel": cada parte do jogo é uma janela numa área de trabalho em pixel art. A spec completa, com tokens, componentes e as pranchas de referência, está em `design/c-desktop-pixel/README.md`.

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

O jogo tem uma tela principal e três janelas modais.

| Tela | O que é | Elemento raiz |
|---|---|---|
| Principal | Onde o jogo acontece. Cabeçalho mais três colunas | `header.top` + `main.game` |
| Abertura | Os "termos de uso" do primeiro acesso: explica o jogo em cinco cláusulas | `#intro` |
| Recomeçar | Confirma apagar o progresso | `#reset-dialog` |
| Final | Desfecho da partida: texto, gráfico da trajetória e o que mais pesou | `#ending` |

### Principal

**Barra de tarefas (`header.top`)**
- Fica presa embaixo da tela a partir de 600px e em cima, rolando com a página, no celular.
- Título fixo "Aceito os Termos", com cara de botão Iniciar.
- Era atual: `#era-name` ("Era 3 de 5: Big Tech", num chip cheio na cor da era) e `#era-tag` (o slogan da era).
- Botão `#reset-btn` "Recomeçar" (`.bevel`, botão chanfrado).

O núcleo, a loja e o jornal são janelas (`.win`) com barra de título decorativa (`syn.exe`, `loja.app`, `jornal.html`). Atrás de tudo fica o papel de parede da era e, a partir de 1000px, uma coluna de ícones decorativos (`.desk`).

**Núcleo (`section.core`)**
- `#money`: o dinheiro, o número grande da tela.
- Linha de apoio: `#rate` (receita por segundo) e `#capacity` (parâmetros e quanto falta para a próxima era).
- `#click-btn`: o botão de clicar. É o chip "SYN" com um olho. O olho abre um pouco mais a cada era (o JS troca a forma de `#lid-path` e `#lid-shape`); a íris usa `--accent`. Ganha a classe `pulse` por 80 ms a cada clique.
- `#click-hint`: "Cada resposta rende $ X".

**Loja (`section.shop`)**
- Título "Decisões" (`#upgrades-h`, recebe foco depois de uma compra).
- `#upgrades`: decisões da era atual numa `.list`, mais o aviso `#up-next` (veja "Liberação aos poucos"). As de eras anteriores ainda não compradas ficam num `<details>` fechado, "Decisões de eras anteriores (N)". Se a era não tem decisão nova: `<p class="empty">Nenhuma decisão nova nesta era. Por enquanto.</p>`.
- Título "Infraestrutura" e `#generators`: os geradores (notebook, porão, rack…). A lista só cresce, nunca é recriada. Logo abaixo, o aviso `#gen-next`.

**Jornal (`section.paper`)**
- "O Diário do Amanhã": cabeçalho de jornal em serifa (`.masthead`), linha de edição (`#dateline`) e o feed `#feed`.
- Três tipos de item no feed, pela classe do `<li>`:
  - `k-headline`: manchete comum.
  - `k-incident`: incidente. O rótulo vira um selo com fundo na cor da era.
  - `k-era`: virada de era. O texto vai grande e na cor da era.
- O item mais novo fica em cima e entra com uma animação curta.

### Abertura (`#intro`)

Janela `termos_de_uso_v47.pdf`, no primeiro acesso, antes de qualquer coisa. Rótulo "termos de uso · versão 47", título "Bem-vindo à Synergetix", um parágrafo curto e cinco cláusulas numeradas (`ol.terms`): clicar, comprar infraestrutura, decisões que aparecem com o faturamento (sem dizer quais pesam), o jornal e os seis finais. Fecha só pelo botão `#intro-ok` "Aceito os termos" (ou Esc); a letra miúda embaixo diz "Ninguém leu."

- Aparece quando não há a chave `aceito-os-termos-intro` no `localStorage`, o save nunca faturou nada (`totalEarned` zero) e não há final. Quem já tem partida salva não vê.
- Aceitar grava a chave e põe o foco no chip. Enquanto ela está aberta, o tempo do jogo fica parado e o resto da tela recebe `inert`.

### Recomeçar (`#reset-dialog`)

Pergunta "Apagar todo o progresso e começar de novo no porão?", com "Cancelar" (`#reset-no`) e "Apagar e recomeçar" (`#reset-yes`, botão cheio na cor da era). Esc fecha.

### Final (`#ending`)

- Rótulo "Final · um de seis" (`.kicker`) e título `#ending-title`.
- `#ending-text`: dois ou três parágrafos.
- `#ending-tally`: quantas decisões que mexem nos eixos o jogador aceitou, das que apareceram até a era em que a partida terminou (pesquisa, desligamento e o lançamento não contam). Três versões: "Você aceitou todas as N decisões que apareceram. Ninguém leu.", "Você aceitou X das N decisões que apareceram." e "Você recusou todas as N decisões que apareceram. Também é uma decisão."
- `#ending-plot`: SVG desenhado pelo JS. Quadrado com os quatro quadrantes (Deriva, Máquinas, Solarpunk, Tecnofeudal), o quadradinho tracejado "SaaS" no centro (`rect.saas`), os eixos rotulados e a trajetória da partida na cor da era, com um ponto no fim.
- "O que mais pesou" (`#ending-influences`): até 5 compras, cada uma com a direção entre parênteses (`.dir`). Pode ter uma linha extra, "A deriva natural…". Vazio: "Nenhuma compra pesou de verdade."
- `#restart-btn` "Jogar de novo".

O final vira uma área de trabalho própria, com três janelas (`final.txt`, `trajetoria.svg`, `o_que_mais_pesou.log`). Os seis finais usam o mesmo layout, mas cada um tem papel de parede, paleta, ícones, legenda e barra de tarefas falsa próprios, escolhidos pelo atributo `data-ending` no `<html>`. A tela final ignora o tema claro/escuro.

| id | Título |
|---|---|
| `solarpunk` | Solarpunk cooperativo |
| `tecnofeudal` | Tecnofeudalismo |
| `maquinas` | Era das Máquinas |
| `deriva` | Deriva |
| `saas` | Só mais um SaaS |
| `desligamento` | Desligamento |

## Estados e variações

**Eras.** O que muda de uma era para outra: `--accent`, o nome e o slogan no cabeçalho, a abertura do olho, as decisões disponíveis e os geradores novos. Pelo atributo `data-era` no `<html>`, mudam também o papel de parede, os ícones da mesa e a cor do texto sobre a cor da era (escuro nas eras 1 e 4, por contraste).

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
| normal | borda de 2px e sombra dura; no hover as duas ficam na cor da era | dá para comprar |
| `:disabled` | apagado, sem sombra | sem dinheiro |
| `.grave` | borda tracejada e ícone de aviso antes do nome | as decisões do caminho de desligamento |
| `.final` | fundo cheio na cor da era, texto `--on-accent` | "Lançar v∞", a compra que encerra a partida |

**Tamanhos de tela.**
- 1600px ou mais: quatro colunas, com a do meio vazia para o papel de parede aparecer (núcleo, loja, vão, jornal).
- De 1000 a 1599px: três colunas (núcleo, loja, jornal). Com altura de 640px ou mais, a página não rola: quem rola é a loja e o feed, cada um dentro da sua janela.
- De 600 a 999px: núcleo e jornal lado a lado, loja embaixo ocupando a largura. A página rola.
- Abaixo de 600px: uma coluna (núcleo, jornal, loja). O feed fica limitado a 45% da altura, a barra de tarefas vai para o topo e a era desce para uma segunda linha.

**Tema.** Claro e escuro pelo `prefers-color-scheme`. Se o `<html>` tiver `data-theme="light"` ou `data-theme="dark"`, isso manda (o visualizador de artefatos do Claude define esse atributo).

**Movimento.** Com `prefers-reduced-motion`, o olho e o feed não animam.

**Liberação aos poucos.** A loja não mostra tudo de uma vez. Um card aparece quando o faturamento acumulado da partida (`totalEarned`, ou o dinheiro em caixa, o que for maior) chega ao preço dele, e não some mais, mesmo que o dinheiro caia depois de uma compra.
- Geradores: o primeiro (notebook) aparece sempre; os outros, pela regra acima ou quando você já tem pelo menos um.
- Decisões: só as da era atual seguem a regra. As de eras anteriores, no `<details>`, aparecem todas.
- Os cards ainda escondidos ficam no DOM com o atributo `hidden` (a regra `.item[hidden]{display:none}` precisa ficar no CSS).
- Abaixo de cada lista, um aviso tracejado com cadeado (`p.next`, ids `#up-next` e `#gen-next`) diz "Liberando próxima decisão… N%" ou "Liberando infraestrutura… N%", com uma barra. N é o faturamento sobre o preço do próximo card escondido, travado em 99. Some quando não há mais nada escondido.
- Da era 3 em diante, o faturamento já passou do preço de tudo, então a loja da era aparece inteira de uma vez.

**Estado vazio.** No começo do jogo o feed está vazio, nenhuma decisão aparece (só o aviso em 0%) e a infraestrutura mostra só o notebook, com o aviso embaixo (veja `principal-inicio.jpg`).

## Contrato com o JavaScript

Pode mudar à vontade: todo o CSS, fontes, cores, espaçamentos, a ordem e o aninhamento do markup estático, textos fixos do markup ("Decisões", "Infraestrutura", "O Diário do Amanhã", o título).

Precisa continuar existindo:

**Ids que o JS lê ou escreve**

`capacity`, `click-btn`, `click-hint`, `dateline`, `ending`, `ending-influences`, `ending-plot`, `ending-text`, `ending-title`, `era-name`, `era-tag`, `feed`, `gen-next`, `generators`, `intro`, `intro-ok`, `lid-path`, `lid-shape`, `money`, `rate`, `reset-btn`, `reset-dialog`, `reset-no`, `reset-yes`, `restart-btn`, `up-next`, `upgrades`, `upgrades-h`.

Também: `#pin` e `#lid` (usados dentro do próprio SVG do olho) e os três `<script id="content|engine|ui">` (os testes extraem os dois primeiros pelo id).

**Seletores e atributos**

- `header.top` e `main`: recebem `inert` enquanto um modal está aberto.
- `.modal` com o atributo `hidden`: é assim que o JS abre e fecha as janelas. Como `.modal` tem `display:grid`, a regra `.modal[hidden]{display:none}` precisa continuar no CSS, senão o modal nunca some.
- `.card` dentro de `#ending`: o JS zera o `scrollTop` dele ao abrir o final. Quem rola no celular tem que ser esse elemento.
- `#click-btn.pulse`: classe do clique.
- `#upgrades details`: o JS lembra se estava aberto.
- `.item[hidden]` e `.next[hidden]`: cards e avisos escondidos pela liberação aos poucos. O JS escreve o texto no primeiro filho de `.next` e a porcentagem em `--p`, que a barra (`.next i b`) usa como largura. `#up-next` é recriado com o resto de `#upgrades`; `#gen-next` é estático.
- `data-era` e `data-ending` no `<html>`: o JS escreve a era atual a cada render e o id do final ao mostrar o final (e apaga ao recomeçar). O CSS usa os dois para escolher papel de parede, ícones e paletas.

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
- `--bg`, `--ink`, `--muted`, `--line`, `--panel`: usadas direto nos SVGs (pinos, fundo e eixos do gráfico, quadradinho SaaS).
- `--chip` e `--chip-edge`: corpo e contorno do chip no SVG estático.
- `text.q`: rótulos dos quadrantes no gráfico.

Pode renomear as outras variáveis à vontade. Essas oito não (as do SVG estático podem, desde que o SVG mude junto).

## Estilo atual

Direção C, "desktop pixel". Valores exatos em `design/c-desktop-pixel/README.md`; o resumo:

```css
--bg:     light-dark(#FFF8EC, #1C1830)   /* corpo das janelas */
--ink:    light-dark(#1E1A2E, #EFE8FA)
--muted:  light-dark(#5E5870, #A9A2C0)
--line:   light-dark(#2A2440, #0B0916)   /* bordas de 2px e sombras duras */
--panel:  light-dark(#F3E9D6, #2A2444)
--paper:  light-dark(#FFFDF6, #221D38)   /* jornal */
--accent: cor da era (tabela acima)
--accent-tint, --accent-ink, --accent-solid, --on-accent: derivadas de --accent (barra de título, texto na cor da era, fundos cheios)
```

- Fontes (servidas de `fonts/`, subset latin, para o jogo abrir offline): VT323 para números, títulos de janela e preços; Archivo para a interface; Newsreader para o jornal. Uma face reserva com `size-adjust` segura a largura da VT323 enquanto ela não carrega.
- Sem cantos arredondados. Janelas com borda de 2px e sombra pontilhada deslocada 6px; botões chanfrados.
- Papel de parede em pixel art (640×400, ampliado por um inteiro), inline como data URI no fim do `<style>`. Gerado por `design/c-desktop-pixel/generator/`.
- Fundo do modal: pontilhado escuro.

## Galeria

As imagens estão em `docs/telas/`, em 2x. São estados montados pelo script (dinheiro, compras e feed plausíveis), não de uma partida jogada.

| Arquivo | Tela | Viewport |
|---|---|---|
| `abertura.jpg` | Abertura (termos de uso) no primeiro acesso | 1280×800 |
| `abertura-celular.jpg` | Abertura no celular | 390×844 |
| `principal-inicio.jpg` | Logo depois de aceitar: loja só com o notebook e os avisos | 1280×800 |
| `principal-era1.jpg` … `principal-era5.jpg` | Meio de cada era | 1280×800 |
| `principal-era3-escuro.jpg` | Era 3 no tema escuro | 1280×800 |
| `principal-tablet.jpg` | Era 3, layout de duas colunas | 820×1180 |
| `principal-celular.jpg` | Era 3, uma coluna (primeira dobra) | 390×844 |
| `principal-celular-pagina-inteira.jpg` | Era 3, página inteira no celular | 390 de largura |
| `decisoes-anteriores-abertas.jpg` | Coluna da loja inteira, era 4, com as decisões antigas abertas. Mostra `.grave`, cards desabilitados e geradores | recorte |
| `modal-recomecar.jpg` | Janela de recomeçar | 1280×800 |
| `final-solarpunk.jpg` … `final-desligamento.jpg` | Os seis finais | 1280×800 |
| `final-maquinas-escuro.jpg` | Final com o sistema no tema escuro (sai igual ao claro: a tela final ignora o tema) | 1280×800 |
| `final-celular.jpg` | Final no celular, aberto no topo | 390×844 |

### Principal

![Abertura](telas/abertura.jpg)
![Primeiro acesso](telas/principal-inicio.jpg)
![Era 1](telas/principal-era1.jpg)
![Era 2](telas/principal-era2.jpg)
![Era 3](telas/principal-era3.jpg)
![Era 4](telas/principal-era4.jpg)
![Era 5](telas/principal-era5.jpg)
![Era 3, tema escuro](telas/principal-era3-escuro.jpg)
![Tablet](telas/principal-tablet.jpg)

<img src="telas/abertura-celular.jpg" alt="Abertura no celular" width="320"> <img src="telas/principal-celular.jpg" alt="Celular" width="320"> <img src="telas/decisoes-anteriores-abertas.jpg" alt="Loja com decisões anteriores abertas" width="320">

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

O primeiro reescreve todas as imagens de `docs/telas/` a partir do `index.html` atual (precisa do Playwright com Chromium). O segundo roda os 67 testes; os 17 de interface (`tests/ui.test.mjs`) pegam a maior parte do que um redesign quebra: abertura, liberação aos poucos, clique, compra, modais, foco, final no celular e rolagem horizontal em 360px.
