# Aceito os Termos

Clicker satírico sobre uma startup de IA. Você leva a Synergetix de um script de garagem até a infraestrutura do planeta. No caminho, responde dilemas que parecem só escolha de produto, e um jornal conta o que eles fizeram com o mundo.

**[▶ Jogar no navegador](https://victorandreon.github.io/Aceite-os-Termos/)**. Funciona offline depois da primeira visita.

![A área de trabalho do jogo na era 3: a SYN, a loja de decisões e o jornal](docs/telas/principal-era3.jpg)

## Como se joga

1. **Clique** em "Responder um prompt" para ganhar dinheiro. **Compre** servidores, que rendem sozinhos, de um em um ou em lotes de 10, 100 ou o máximo que o dinheiro paga.
2. **Os projetos de pesquisa** (n-gramas, transformers, leis de escala…) aumentam os parâmetros do modelo e liberam a próxima era. São 5 eras: *Script de garagem*, *Startup de IA*, *Big Tech*, *Infraestrutura planetária* e *Desfecho*.
3. **As decisões** chegam como dilemas: "Decisão liberada", duas ou três opções, e você paga e escolhe uma (as outras somem). Ou deixa para depois: o dilema espera para sempre. Cada escolha empurra o mundo para algum lado, e o jogo não mostra para onde: quem conta é o texto das opções e as manchetes do *Diário do Amanhã*.
4. **Pode sair.** Fechou o jogo, trocou de aba ou o computador dormiu: a infraestrutura continua rendendo, pela metade e por até 8 h. Na volta, um relatório mostra quanto tempo você ficou fora e o que cada servidor faturou. O relógio da partida não anda enquanto você está fora: o mundo só muda com você olhando.
5. **Na última era você lança a v∞**, e o mundo que você construiu vira um dos **6 finais**. Se preferir, dá para desligar tudo antes.
6. **Depois do final, publique os Termos v2.** A Synergetix volta para a garagem e você ganha **Cláusulas**: mais quanto mais a partida faturou, e um bônus grande por final que você nunca tinha visto. Elas compram aditivos que valem para todas as versões seguintes (clique, infraestrutura, caixa inicial, mais horas de ausência). Nenhum aditivo mexe no rumo do mundo: os finais você ainda tem que achar lendo. A janela dos termos guarda a galeria dos 6 finais.

No computador, é uma área de trabalho de verdade: as janelas arrastam pela barra de título e minimizam para a barra de baixo, e os arquivos da mesa abrem (comece pela Lixeira, que guarda as opções que você descartou). O post-it "Decisões" mostra quantos dilemas estão esperando.

> Primeira partida clicando na primeira opção de tudo? Normal. A graça está na segunda, quando você lê os termos.

<details>
<summary><b>Como funciona por dentro (spoiler)</b></summary>

Cada opção de dilema mexe em dois eixos escondidos:

- **Controle:** de distribuído (−100) a centralizado (+100).
- **Autonomia:** de obedece (−100) a age por conta própria (+100). Ela também sobe sozinha, devagar, conforme o modelo cresce.

Ao lançar a v∞, o quadrante em que você está decide o final:

|                      | Distribuído | Centralizado |
|----------------------|-------------|--------------|
| **Age por conta**    | Deriva      | Era das Máquinas |
| **Obedece**          | Solarpunk cooperativo | Tecnofeudalismo |

Perto do centro (os dois eixos entre −15 e +15), o final é **Só mais um SaaS**. O sexto final, **Desligamento**, vem de uma trilha própria na era 4.

**A SYN age sozinha** quando a autonomia passa de certos pontos. Acima de 30, compra um servidor por minuto com o seu dinheiro (até 10% do caixa). Acima de 50, responde por você um dilema que está esperando há 3 min, sempre com a opção mais autônoma. Acima de 70, ignora 1 em cada 7 cliques. Ela avisa embaixo do botão e no jornal. Fora do jogo, ela não faz nada disso.

As manchetes são sorteadas de acordo com o quadrante atual, e cada decisão gera repercussões no jornal até 2 minutos depois. Por isso o jornal funciona como bússola, mas com atraso.

</details>

## Instalar e jogar offline

É um PWA:

- **Chrome/Edge no computador:** clique no ícone de instalar na barra de endereço.
- **Android:** menu → "Instalar app".
- **iPhone:** Compartilhar → "Adicionar à Tela de Início".

Depois da primeira visita, o jogo abre sem internet. O `sw.js` guarda a página, as fontes e os ícones. O save fica no `localStorage` do navegador. O botão **Recomeçar** zera a partida.

## Desenvolvimento

O jogo inteiro é o `index.html`: sem build, sem dependências, abre direto no navegador. Dentro dele há quatro scripts:

| Script    | O que tem |
|-----------|-----------|
| `content` | Textos e números: eras, servidores, cartas, manchetes, incidentes e finais. |
| `engine`  | As regras, sem DOM. Exporta `globalThis.Engine` para os testes e os bots. |
| `ui`      | Interface, loop, save e modo debug. |
| `pwa`     | Registro do service worker. |

### Modo debug

Abra o jogo com `?debug` no fim do endereço, por exemplo `…/Aceite-os-Termos/?debug`:

- Cada clique vale 1 milhão de vezes mais. Com `?debug=50`, vale 50 vezes mais.
- Uma régua no canto mostra os dois eixos escondidos e o final que você teria se lançasse a v∞ agora.
- O save do debug é separado, então não estraga a partida de verdade.

### Testes

```bash
node --test
```

- **Versão do Node:** 22 ou mais nova.
- **Testes de interface:** usam Playwright com Chromium e servem o jogo com `tools/serve.mjs`.
- **No deploy:** o CI roda só os testes que não precisam de navegador.

### Bots

```bash
node tools/bots.mjs
```

Jogam a partida inteira no motor, sem interface: duas horas de jogo rodam em segundos. A tabela mostra onde termina cada estilo de jogador:

- só lucro;
- responde tudo sem ler (sempre a primeira opção, ou sempre a mais barata);
- deixa todos os dilemas esperando;
- leitores que tentam mirar um final só pelo texto das cartas e do jornal;
- bots que colam nos eixos, usados como referência.

O leitor cego (`tools/leitor-cego.mjs`) gera a "leitura de jogador" das cartas e manchetes, e os testes avisam quando um texto muda e a leitura fica velha. Detalhes e achados em [`docs/bots.md`](docs/bots.md).

### Outras ferramentas

- **`node tools/screenshots.mjs`:** regenera as imagens de [`docs/telas/`](docs/telas). O inventário de telas e o que o JavaScript espera do HTML/CSS ficam em [`docs/telas.md`](docs/telas.md).
- **`node tools/icons.mjs`:** gera os ícones do PWA a partir do chip SYN.
- **[`design/c-desktop-pixel/`](design/c-desktop-pixel):** a direção visual "desktop pixel", com a spec, as pranchas, os wallpapers e o gerador da arte.
- **[`docs/`](docs):** documento de design e plano original.

### Deploy

Todo push na `main` publica no GitHub Pages pelo workflow `.github/workflows/pages.yml`. O workflow roda os testes e carimba o commit no cache do service worker, para que quem já instalou receba a versão nova.

## Estrutura

```
index.html             o jogo inteiro
sw.js                  service worker (offline)
manifest.webmanifest   manifesto do PWA
fonts/  icons/         fontes e ícones servidos com o jogo
tests/                 testes (node --test), simulador dos bots e leituras cegas
tools/                 bots, leitor cego, screenshots, ícones, servidor local
docs/                  design, plano, bots e inventário de telas
design/                direção visual e geradores de arte
```
