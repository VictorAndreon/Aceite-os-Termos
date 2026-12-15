# Telas do Aceito os Termos

Inventário de todas as telas e estados do jogo, o contrato que o JavaScript espera do HTML e do CSS, e screenshots de referência. Serve para levar a outra sessão e testar estilos diferentes sem quebrar o jogo.

O jogo inteiro é um arquivo, `index.html`, com três scripts: `content` (textos e números), `engine` (regras, sem DOM) e `ui` (DOM, loop e save). **Um redesign mexe no `<style>` e no markup estático. Os scripts `content` e `engine` não mudam.** O `ui` só muda se você trocar a estrutura interna dos cards (veja [Contrato](#contrato-com-o-javascript)).

O visual atual é a direção C, "desktop pixel": cada parte do jogo é uma janela numa área de trabalho em pixel art. A spec completa, com tokens, componentes e as pranchas de referência, está em `design/c-desktop-pixel/README.md`.

## Como usar em outra sessão

**Com o repositório na sessão:** cole o prompt abaixo. A sessão lê este arquivo, olha as imagens em `docs/telas/` e gera as screenshots novas para comparar.

**Sem o repositório:** cole este arquivo inteiro e anexe as imagens de `docs/telas/` que importam (no mínimo `principal-era3.jpg`, `principal-celular.jpg`, `dilema.jpg`, `final-solarpunk.jpg` e `decisoes-anteriores-abertas.jpg`).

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

O jogo tem uma tela principal e sete janelas modais.

| Tela | O que é | Elemento raiz |
|---|---|---|
| Principal | Onde o jogo acontece. Cabeçalho mais três colunas | `header.top` + `main.game` |
| Abertura | Os "termos de uso" do primeiro acesso: explica o jogo em cinco cláusulas | `#intro` |
| Dilema | Uma decisão liberada: duas ou três opções, escolher uma ou decidir depois | `#dilema` |
| Arquivo | Um arquivo da área de trabalho aberto (só no desktop) | `#arquivo` |
| Volta | Relatório do que a SYN rendeu enquanto você esteve fora | `#volta` |
| Termos v2 | Prestígio: depois de um final, a versão nova dos termos, com os aditivos, a galeria de finais e as cláusulas novas | `#prestigio` |
| Recomeçar | Confirma apagar o progresso | `#reset-dialog` |
| Final | Desfecho da partida: texto, gráfico da trajetória e o que mais pesou | `#ending` |

### Principal

**Barra de tarefas (`header.top`)**
- Fica presa embaixo da tela a partir de 600px e em cima, rolando com a página, no celular.
- Título fixo "Aceito os Termos", com cara de botão Iniciar.
- Era atual: `#era-name` ("Era 3 de 5: Big Tech", num chip cheio na cor da era) e `#era-tag` (o slogan da era).
- No desktop: `#tarefas`, um botão por janela minimizada (ícone e nome; o do jornal conta as manchetes que chegaram enquanto ele estava minimizado, "jornal.html (3)"), e `#organizar` "Organizar", que só aparece quando alguma janela saiu do lugar ou foi minimizada.
- Botão `#reset-btn` "Recomeçar" (`.bevel`, botão chanfrado).

O núcleo, a loja e o jornal são janelas (`.win`, com `data-win="core|shop|paper"`) com barra de título (`syn.exe`, `loja.app`, `jornal.html`). Atrás de tudo fica o papel de parede da era e, a partir de 1000px, a área de trabalho (`.desk`), com os arquivos da era.

**Área de trabalho e janelas (desktop: 1000px de largura e 640px de altura ou mais)**
- **Arrastar:** pela barra de título. Clicar em qualquer parte de uma janela, ou focar algo dentro dela pelo teclado, a traz para a frente. A barra de título nunca sai da tela: fica inteira acima da barra de tarefas e com pelo menos 80px visíveis na horizontal. O que passa da borda é cortado (`.game{overflow:clip}`), sem rolagem.
- **Arrastar pelo teclado:** no desktop, o nome na barra de título (`.tb span`) vira uma alça focável (`role="button"`, `aria-label` "Mover loja.app"). Com o foco nela, as setas movem a janela 16px (com Shift, 80px), com o mesmo limite do mouse, e a posição fica salva. Abaixo de 1000px a alça some (sem `tabindex`, de volta a `aria-hidden`).
- **Minimizar:** o primeiro quadradinho da barra de título vira o botão `.tb-min`. A janela some e vira um botão em `#tarefas`, que recebe o foco; clicar nele restaura a janela e devolve o foco ao `.tb-min` dela.
- **Organizar:** `#organizar` devolve todas as janelas à grade e restaura as minimizadas.
- **Salvo:** posição, ordem e quem está minimizado ficam no `localStorage` (`aceito-os-termos-janelas`), à parte do save da partida: "Recomeçar" não mexe neles. Ao abrir e ao redimensionar, as posições são presas de novo à tela.
- **Abaixo desse tamanho** nada disso existe: os quadradinhos voltam a ser enfeite, as janelas ficam na grade (deslocamento e minimizado salvos são ignorados) e a área de trabalho some.
- **Arquivos:** três por era, gerados de `CONTENT.arquivos` (a Lixeira em todas e mais dois). Da era 2 em diante aparece também a pasta `arquivo_morto`, logo abaixo da Lixeira, com os arquivos das eras que já passaram: nada some quando a era muda. Cada ícone é um botão que abre a janela `#arquivo`. São piada, não pista: nenhum diz para que lado o mundo vai.
- **Post-it "Decisões" (`#desk-dil`):** aparece embaixo dos arquivos quando há dilema liberado esperando resposta (desta era ou de antes), com o número num selo. Clicar abre o primeiro deles na janela `#dilema`. Serve para decidir com a loja minimizada.

**Núcleo (`section.core`)**
- `#money`: o dinheiro, o número grande da tela.
- Linha de apoio: `#rate` (receita por segundo) e `#capacity` (parâmetros e quanto falta para a próxima era).
- `#click-btn`: o botão de clicar. É o chip "SYN" com um olho. O olho abre um pouco mais a cada era (o JS troca a forma de `#lid-path` e `#lid-shape`); a íris usa `--accent`. Ganha a classe `pulse` por 80 ms a cada clique.
- `#click-hint`: "Cada resposta rende $ X".
- `#syn-fala` (`aria-live="polite"`): a última fala da SYN quando ela age sozinha ("SYN: Comprei 1 Rack…", "SYN: Agora não."), por 20 s de partida; vazia no resto do tempo, mas guarda a altura de uma linha para o botão não pular.

**Loja (`section.shop`)**
- Título "Decisões" (`#dilemas-h`, recebe foco depois de uma escolha).
- `#dilemas`: os dilemas liberados da era atual, um card `.item.dilema` cada, compacto ("Decisão liberada", o título e "N opções · a partir de $ X"; a frase do dilema fica na janela). Clicar abre a janela `#dilema`. Depois da lista: `<p class="empty">Nenhuma decisão nova nesta era. Por enquanto.</p>` (quando não há card visível da era) e o aviso `#dil-next`. Dois `<details>` fechados: "Esperando desde eras anteriores (N)", com os dilemas sem resposta de eras passadas (o selo vira "Esperando desde a era N"), e "Já decididas (N)", uma `ul.decididas` com o título de cada dilema e a opção escolhida.
- Título "Projetos" (`#upgrades-h`, recebe foco depois de uma compra) e `#upgrades`: pesquisa, o caminho de desligamento e o lançamento da v∞, numa `.list`, mais o aviso `#up-next`. Os de eras anteriores ainda não comprados ficam num `<details>` fechado, "Projetos de eras anteriores (N)". Se a era não tem projeto novo: `<p class="empty">Nenhum projeto novo nesta era. Por enquanto.</p>`.
- Título "Infraestrutura" (dentro de `.gen-h`, ao lado do seletor de lote `#lote`: botões 1x, 10x, 100x e Máx, com `aria-pressed`) e `#generators`: os geradores (notebook, porão, rack…). A lista só cresce, nunca é recriada. Logo abaixo, o aviso `#gen-next`. Com lote maior que 1, cada card mostra `×N` em `.qty` e o preço do lote inteiro; o lote é tudo ou nada, e "Máx" compra o que o dinheiro paga. A escolha fica salva no `localStorage` (`aceito-os-termos-lote`).

**Jornal (`section.paper`)**
- "O Diário do Amanhã": cabeçalho de jornal em serifa (`.masthead`), linha de edição (`#dateline`) e o feed `#feed`.
- Quatro tipos de item no feed, pela classe do `<li>`:
  - `k-headline`: manchete comum. Classificados, cartas de leitor e erratas também são `k-headline`, com uma classe a mais e outro rótulo:
    - `f-classificado` ("Classificados"): texto em VT323, numa caixa com borda tracejada.
    - `f-carta` ("Carta do leitor"): texto em itálico.
    - `f-errata` ("Errata"): rótulo sublinhado. Sai de 1 a 2 min depois da manchete que corrige.
  - `k-incident`: incidente. O rótulo vira um selo com fundo na cor da era.
  - `k-syn`: "A SYN agiu", quando ela comprou o primeiro servidor, ignorou o primeiro clique ou respondeu um dilema sozinha. O rótulo sai na cor da era.
  - `k-era`: virada de era. O texto vai grande e na cor da era.
- O item mais novo fica em cima e entra com uma animação curta.

### Abertura (`#intro`)

Janela `termos_de_uso_v47.pdf`, no primeiro acesso, antes de qualquer coisa. Rótulo "termos de uso · versão 47", título "Bem-vindo à Synergetix", um parágrafo curto e cinco cláusulas numeradas (`ol.terms`): clicar, comprar infraestrutura, decisões que aparecem com o faturamento (sem dizer quais pesam), o jornal e os seis finais. Fecha só pelo botão `#intro-ok` "Aceito os termos" (ou Esc); a letra miúda embaixo diz "Ninguém leu."

- Aparece quando não há a chave `aceito-os-termos-intro` no `localStorage`, o save nunca faturou nada (`totalEarned` zero) e não há final. Quem já tem partida salva não vê.
- Aceitar grava a chave e põe o foco no chip. Enquanto ela está aberta, o tempo do jogo fica parado e o resto da tela recebe `inert`.

### Dilema (`#dilema`)

Janela `decisao_liberada.exe`. Rótulo "Decisão liberada · era N" (`#dilema-kicker`), título do dilema (`#dilema-title`), a frase (`#dilema-desc`) e as opções em `#dilema-opcoes`, com o mesmo card das compras (`upCard`), na ordem em que o dilema lista. Opção sem dinheiro fica `:disabled`, e o render atualiza isso com a janela aberta. Embaixo, a letra miúda "Escolha uma opção. As outras somem." e o botão `#dilema-depois` "Decidir depois".

- Abre com o foco em "Decidir depois", para Enter nunca escolher sem querer. Fecha por esse botão, por Esc ou clicando fora; o dilema continua esperando, sem prazo.
- Escolher uma opção compra a carta, descarta as outras do mesmo dilema, fecha a janela e põe o foco em "Decisões". Se ela foi aberta pelo post-it da área de trabalho, o foco volta para o post-it. Com a loja minimizada, o foco vai para o primeiro destino que estiver na tela. Duplo clique escolhe uma vez só.
- O jogo continua rodando atrás dela (o resto da tela recebe `inert`). O final, se acontecer, fecha a janela.

### Arquivo (`#arquivo`)

Janela com o nome do arquivo na barra de título (`#arquivo-nome`, que também rotula o diálogo) e o ícone dele (`#arquivo-ic`). O corpo, `#arquivo-corpo`, recebe `data-icone` e `data-arquivo` e é montado pelo tipo do arquivo:

| Tipo | Como aparece | Arquivos |
|---|---|---|
| `texto` | parágrafos; `~assim~` vira texto riscado. `.txt` e o cadeado em VT323, `.pdf` numa folha branca com serifa | `ideias.txt`, `termos_v47.pdf`, `contrato_energia.pdf`, `acesso_root` |
| `slides` | grade de slides numerados (`ol.slides`) | `pitch_deck_v3.pptx`, `rodada_A.pptx` |
| `planilha` | tabela (`table.planilha`); `{infra}` vira o total de infraestrutura comprada | `contratações.xlsx`, `demissões.xlsx` |
| `hex` | dump hexadecimal de uma mensagem (`pre.hex`) | `v∞.bin` |
| `lixeira` | as opções que perderam em cada dilema respondido (`ul.lixo`), da mais recente para a mais antiga. "Esvaziar lixeira" (`#esvaziar`) não esvazia: só escreve a recusa em `#esvaziar-msg` | Lixeira |
| `pasta` | os arquivos das eras passadas (`eras[1]` menor que a era atual), agrupados por era (`.pasta h3` + `ul` de ícones `.di`). Clicar num deles abre o arquivo na mesma janela, com o botão `#arquivo-voltar` ("← arquivo_morto") à esquerda de Fechar; Voltar reabre a pasta com o foco no arquivo de onde veio | `arquivo_morto` |
| `naoclique` | aviso com contador de cliques, salvo no `localStorage` (`aceito-os-termos-nao-clique`) e mantido entre partidas | `não_clique.exe` |

Abre com o foco em "Fechar" (`#arquivo-fechar`). Fecha por esse botão, por Esc ou clicando fora, e o foco volta ao ícone da mesa que a abriu (mesmo se o arquivo veio de dentro da pasta).

### Volta (`#volta`)

Abre quando você volta depois de mais de 1 min fora: jogo fechado, aba escondida ou computador dormindo. Ausência mais curta não abre nada: o jogo só alcança o relógio. Fora, o relógio da partida não anda (sem deriva, jornal ou incidentes), e a infraestrutura rende `K.OFFLINE_RATE` (50%) do ritmo, até `K.OFFLINE_CAP` (8 h).

Os textos vêm de `CONTENT.ausencia`. Dois quadros (`.volta-tot`: tempo fora em `#volta-fora`, faturamento em `#volta-ganho`), a lista do que cada infraestrutura rendeu (`#volta-infra`), as notas (`#volta-notas`: o ritmo de 50%, o teto quando passou dele, as decisões esperando e as novidades que a loja liberou) e uma linha da era (`#volta-era`). Abre com o foco em "Voltar ao trabalho" (`#volta-ok`), e Esc também fecha.

### Termos v2 (`#prestigio`)

O prestígio. Só abre depois de um final: o botão do final (`#restart-btn`) vira "Publicar Termos v{N}" e `#ending-ganho` diz quantas Cláusulas a versão rende e quantas são pelo final inédito. Clicar começa a partida nova na garagem e abre esta janela por cima. O relógio só anda depois do aceite, e recarregar antes do aceite reabre a janela.

Textos em `CONTENT.prestigio`, aditivos em `CONTENT.aditivos`. A barra de título é `termos_de_uso_v{46+versão}.pdf` (`#pr-arq`), o título "Termos de Uso v{versão}" (`#pr-title`). Depois vêm o saldo (`#pr-saldo`), os aditivos como cartas `.item[data-aditivo-id]` (nome, preço do próximo nível, descrição e nível; desabilitadas sem saldo ou no máximo), a galeria dos 6 finais (`#pr-galeria`: vistos com o título e quantas vezes, os outros tracejados com "???" e uma dica do mundo, nunca do caminho) e as cláusulas novas (`#pr-clausulas`, uma por final visto, numeradas a partir de 6, como se continuassem os termos da abertura). Fecha por "Aceito os termos (de novo)" (`#pr-ok`) ou Esc.

Recomeçar no meio da partida guarda o legado, e a pergunta de `#reset-q` passa a dizer isso quando já há Cláusulas ou versão nova.

### Recomeçar (`#reset-dialog`)

Pergunta "Apagar todo o progresso e começar de novo no porão?", com "Cancelar" (`#reset-no`) e "Apagar e recomeçar" (`#reset-yes`, botão cheio na cor da era). Esc fecha.

### Final (`#ending`)

- Rótulo "Final · um de seis" (`.kicker`) e título `#ending-title`.
- `#ending-text`: dois ou três parágrafos.
- `#ending-tally`: quantos dilemas o jogador respondeu, dos que apareceram até a era em que a partida terminou. Quatro versões: "Você respondeu todas as N decisões que apareceram.", "Você respondeu X das N decisões. As outras Y ficaram esperando. A SYN não esperou.", a mesma com "A outra ficou esperando" quando falta uma, e "Você deixou as N decisões esperando. A SYN não esperou."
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

**Cards (`button.item`).** A mesma classe vale para dilemas, projetos, opções e geradores.

| Variante | Como aparece | Quando |
|---|---|---|
| normal | borda de 2px e sombra dura; no hover as duas ficam na cor da era | dá para comprar |
| `:disabled` | apagado, sem sombra | sem dinheiro |
| `.dilema` | borda e sombra na cor da era, selo "Decisão liberada" com ícone de contrato | um dilema esperando resposta, na loja |
| `.grave` | borda tracejada e ícone de aviso antes do nome | os projetos do caminho de desligamento |
| `.final` | fundo cheio na cor da era, texto `--on-accent` | "Lançar v∞", a compra que encerra a partida |

**Tamanhos de tela.**
- 1600px ou mais: quatro colunas, com a do meio vazia para o papel de parede aparecer (núcleo, loja, vão, jornal).
- De 1000 a 1599px: três colunas (núcleo, loja, jornal). Com altura de 640px ou mais, a página não rola: quem rola é a loja e o feed, cada um dentro da sua janela. É nesse tamanho que as janelas arrastam e minimizam.
- De 600 a 999px: núcleo e jornal lado a lado, loja embaixo ocupando a largura. A página rola.
- Abaixo de 600px: uma coluna (núcleo, jornal, loja). O feed fica limitado a 45% da altura, a barra de tarefas vai para o topo e a era desce para uma segunda linha.

**Tema.** Claro e escuro pelo `prefers-color-scheme`. Se o `<html>` tiver `data-theme="light"` ou `data-theme="dark"`, isso manda (o visualizador de artefatos do Claude define esse atributo).

**Movimento.** Com `prefers-reduced-motion`, o olho e o feed não animam.

**Liberação aos poucos.** A loja não mostra tudo de uma vez. Um card aparece quando o faturamento acumulado da partida (`totalEarned`, ou o dinheiro em caixa, o que for maior) chega ao preço dele, e não some mais, mesmo que o dinheiro caia depois de uma compra.
- Geradores: o primeiro (notebook) aparece sempre; os outros, pela regra acima ou quando você já tem pelo menos um.
- Dilemas: o card aparece quando o faturamento chega ao preço da opção mais barata. Os de eras anteriores, no `<details>`, seguem a mesma regra (na prática, já passaram).
- Projetos: só os da era atual seguem a regra. Os de eras anteriores, no `<details>`, aparecem todos.
- Os cards ainda escondidos ficam no DOM com o atributo `hidden` (a regra `.item[hidden]{display:none}` precisa ficar no CSS).
- Abaixo de cada lista, um aviso tracejado com cadeado (`p.next`, ids `#dil-next`, `#up-next` e `#gen-next`) diz "Liberando próxima decisão… N%", "Liberando próximo projeto… N%" ou "Liberando infraestrutura… N%", com uma barra. N é o faturamento sobre o preço do próximo card escondido, travado em 99. Some quando não há mais nada escondido.
- Da era 3 em diante, o faturamento já passou do preço de tudo, então a loja da era aparece inteira de uma vez.

**Estado vazio.** No começo do jogo o feed está vazio, nenhum dilema nem projeto aparece (só os avisos em 0%) e a infraestrutura mostra só o notebook, com o aviso embaixo (veja `principal-inicio.jpg`).

## Contrato com o JavaScript

Pode mudar à vontade: todo o CSS, fontes, cores, espaçamentos, a ordem e o aninhamento do markup estático, textos fixos do markup ("Decisões", "Projetos", "Infraestrutura", "O Diário do Amanhã", o título).

Precisa continuar existindo:

**Ids que o JS lê ou escreve**

`arquivo`, `arquivo-corpo`, `arquivo-fechar`, `arquivo-ic`, `arquivo-nome`, `arquivo-voltar`, `capacity`, `click-btn`, `click-hint`, `syn-fala`, `dateline`, `desk-dil`, `dil-next`, `dilema`, `dilema-depois`, `dilema-desc`, `dilema-kicker`, `dilema-opcoes`, `dilema-title`, `dilemas`, `dilemas-h`, `ending`, `ending-influences`, `ending-plot`, `ending-text`, `ending-title`, `era-name`, `era-tag`, `esvaziar`, `esvaziar-msg`, `feed`, `gen-next`, `generators`, `intro`, `intro-ok`, `lid-path`, `lid-shape`, `lote`, `money`, `organizar`, `rate`, `reset-btn`, `reset-dialog`, `reset-no`, `reset-yes`, `restart-btn`, `tarefas`, `up-next`, `upgrades`, `upgrades-h`, `volta`, `volta-arq`, `volta-era`, `volta-fora`, `volta-fora-l`, `volta-ganho`, `volta-ganho-l`, `volta-infra`, `volta-kicker`, `volta-notas`, `volta-ok`, `volta-title`, `prestigio`, `pr-arq`, `pr-kicker`, `pr-title`, `pr-intro`, `pr-saldo`, `pr-aditivos`, `pr-galeria`, `pr-galeria-h`, `pr-clausulas`, `pr-clausulas-h`, `pr-ok`, `pr-fine`, `ending-ganho`, `reset-q`.

Também: `#pin` e `#lid` (usados dentro do próprio SVG do olho) e os três `<script id="content|engine|ui">` (os testes extraem os dois primeiros pelo id).

**Seletores e atributos**

- `header.top`, `main` e `.desk`: recebem `inert` enquanto um modal está aberto.
- `.game > [data-win]`: as três janelas. O JS escreve nelas `--dx`, `--dy` (deslocamento) e `--z` (ordem), e o atributo `data-min`; o CSS só usa esses valores dentro da media query do desktop. O JS lê o nome da janela em `.tb span` e o ícone no `--ic` do `.tb-ic`, e procura o botão `.tb-min` na `.tb`.
- `.desk`: o JS preenche com um `<div data-for="N">` por era e o post-it `#desk-dil` no fim. O CSS mostra só o grupo da era atual.
- `.modal` com o atributo `hidden`: é assim que o JS abre e fecha as janelas. Como `.modal` tem `display:grid`, a regra `.modal[hidden]{display:none}` precisa continuar no CSS, senão o modal nunca some.
- `.card` dentro de `#ending`: o JS zera o `scrollTop` dele ao abrir o final. Quem rola no celular tem que ser esse elemento.
- `#click-btn.pulse`: classe do clique.
- `#upgrades details` e `#dilemas details[data-k="old|done"]`: o JS lembra se estavam abertos.
- `#lote [data-lote]` com `aria-pressed`: o seletor de lote.
- `.item[hidden]` e `.next[hidden]`: cards e avisos escondidos pela liberação aos poucos. O JS escreve o texto no primeiro filho de `.next` e a porcentagem em `--p`, que a barra (`.next i b`) usa como largura. `#up-next` e `#dil-next` são recriados com o resto de `#upgrades` e `#dilemas`; `#gen-next` é estático.
- `data-era` e `data-ending` no `<html>`: o JS escreve a era atual a cada render e o id do final ao mostrar o final (e apaga ao recomeçar). O CSS usa os dois para escolher papel de parede, ícones e paletas.

**HTML gerado pelo JS** (templates `genCard`, `upCard` e `dilCard` no script `ui`)

```html
<!-- gerador (.qty mostra ×N com lote maior que 1) -->
<button class="item" data-gen-id="…">
  <span class="name">… <span class="qty"></span></span><span class="count">0</span>
  <span class="desc">… <span class="rate">+0,5/s cada.</span></span>
  <span class="cost">$ 15</span>
</button>

<!-- dilema na loja -->
<button class="item dilema" data-dilema-id="…">
  <span class="tag">Decisão liberada</span><span class="name">…</span>
  <span class="effect">2 opções · a partir de $ 300</span>
</button>

<!-- projeto ou opção de dilema (projeto pode ter .grave ou .final) -->
<button class="item" data-upgrade-id="…">
  <span class="name">…</span><span class="desc">…</span>
  <span class="effect">+5% receita</span><span class="cost">$ 50 mil</span>
</button>

<!-- ícone da área de trabalho (a etiqueta ganha <wbr> depois de "_" e antes da extensão) -->
<button class="di" data-arquivo="lixeira"><i style="--ic:var(--ic-lixeira)" aria-hidden="true"></i><span>Lixeira</span></button>

<!-- janela minimizada na barra de tarefas -->
<button class="bevel tarefa" data-restaura="paper" title="Restaurar"><i style="--ic:…" aria-hidden="true"></i><span>jornal.html</span><span class="n"> (3)</span></button>

<!-- feed -->
<li class="k-headline|k-incident|k-era"><span class="when">Manchete · 6 min</span><p>…</p></li>
```

O render atualiza `.count`, `.qty`, `.cost` e `.rate` pelo seletor de classe, e os testes procuram `.effect`, `.tag`, `[data-gen-id]`, `[data-upgrade-id]` e `[data-dilema-id]`. Se o redesign precisar de outra estrutura nos cards, edite os templates no script `ui` mantendo essas classes e atributos.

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
| `decisoes-anteriores-abertas.jpg` | Coluna da loja inteira, era 4, com os grupos recolhidos abertos (dilemas esperando, já decididas, projetos antigos). Mostra `.dilema`, `.grave`, cards desabilitados, o seletor de lote e geradores | recorte |
| `dilema.jpg` | Janela de um dilema de três opções, era 2 | 1280×800 |
| `dilema-celular.jpg` | Janela de um dilema no celular, era 3 | 390×844 |
| `syn-age.jpg` | Era 4 com autonomia alta: a SYN respondeu um dilema esquecido, comprou um servidor e ignorou um clique (fala embaixo do botão, "A SYN agiu" no jornal) | 1280×800 |
| `janelas.jpg` | Era 3 com a loja arrastada e o jornal minimizado na barra de tarefas; o post-it "Decisões" na área de trabalho | 1280×800 |
| `arquivo-lixeira.jpg` | A Lixeira aberta, com as opções descartadas nos dilemas | 1280×800 |
| `arquivo-termos.jpg` | O `termos_v47.pdf` aberto | 1280×800 |
| `arquivo-morto.jpg` | A pasta `arquivo_morto` aberta na era 3, com os arquivos das eras 1 e 2 | 1280×800 |
| `volta.jpg` | Relatório de ausência depois de 11 h fora (passou do teto), era 3 | 1280×800 |
| `volta-celular.jpg` | Relatório de ausência no celular, 3 h 25 min fora | 390×844 |
| `termos-v2.jpg` | Termos v2 depois do Desligamento, com Máquinas e Deriva já vistos e um aditivo assinado | 1280×800 |
| `termos-v2-celular.jpg` | Termos v2 no celular, depois do Solarpunk | 390×844 |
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
![Janelas fora da grade](telas/janelas.jpg)
![A SYN agindo sozinha](telas/syn-age.jpg)

<img src="telas/abertura-celular.jpg" alt="Abertura no celular" width="320"> <img src="telas/principal-celular.jpg" alt="Celular" width="320"> <img src="telas/decisoes-anteriores-abertas.jpg" alt="Loja com decisões anteriores abertas" width="320">

### Modais

![Dilema](telas/dilema.jpg)
![Lixeira](telas/arquivo-lixeira.jpg)
![Termos de uso](telas/arquivo-termos.jpg)
![Arquivo morto](telas/arquivo-morto.jpg)
![Relatório de ausência](telas/volta.jpg)
![Termos v2](telas/termos-v2.jpg)
![Recomeçar](telas/modal-recomecar.jpg)
![Final Solarpunk](telas/final-solarpunk.jpg)
![Final Tecnofeudal](telas/final-tecnofeudal.jpg)
![Final Máquinas](telas/final-maquinas.jpg)
![Final Deriva](telas/final-deriva.jpg)
![Final SaaS](telas/final-saas.jpg)
![Final Desligamento](telas/final-desligamento.jpg)
![Final, tema escuro](telas/final-maquinas-escuro.jpg)

<img src="telas/dilema-celular.jpg" alt="Dilema no celular" width="320"> <img src="telas/volta-celular.jpg" alt="Relatório de ausência no celular" width="320"> <img src="telas/final-celular.jpg" alt="Final no celular" width="320"> <img src="telas/termos-v2-celular.jpg" alt="Termos v2 no celular" width="320">

## Regenerar e validar

```bash
node tools/screenshots.mjs
```

```bash
node --test
```

O primeiro reescreve todas as imagens de `docs/telas/` a partir do `index.html` atual (precisa do Playwright com Chromium). O segundo roda a suíte inteira; os testes de interface (`tests/ui.test.mjs`) pegam a maior parte do que um redesign quebra: abertura, liberação aos poucos, clique, compra em lote, dilemas, janelas (arrastar com mouse e teclado, minimizar, organizar), arquivos da área de trabalho (e a pasta das eras passadas), modais, foco, final no celular e rolagem horizontal em 360px.
