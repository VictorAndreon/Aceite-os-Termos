# Bots

Bots que jogam a partida inteira no motor do jogo, sem interface (duas horas de jogo rodam em milissegundos). Servem para ver onde cada estilo de jogador termina e se dá para mirar num final lendo o texto.

- `node tools/bots.mjs`: tabela com onde cada bot terminou (5 seeds × 1 e 3 cliques/s), tempo, decisões aceitas e reprises do jornal.
- `node tools/bots.mjs --cartas`: como o leitor cego leu cada carta, comparado com os eixos de verdade.

## Os bots (`tests/sim.mjs`)

- **Só lucro** (`greedy`), **Compra tudo** (`tudo`) e **Não compra decisões** (`neutral`).
- **Leitor → final** (`leitor(alvo, leitura)`): decide só pelo que o jogador vê. Compra o que a leitura cega diz que não atrapalha o alvo; no SaaS, só o que pareceu neutro. Carta que só dá parâmetros é o mal menor: compra se a leitura for no máximo um pouco contra o alvo, ou se for chute, porque sem pesquisa não se sobe de era (a era 3 pede 10B e "Leis de escala" só dá 7B). Um teste garante que ele decide igual com os eixos zerados.
- **Cola os eixos → final** (`solarpunk`, `tecnofeudal`, `deriva`, `saas`, `desligamento`): referência, vê os eixos escondidos. São os bots dos testes de balanceamento.

## Leitor cego (`tools/leitor-cego.mjs`)

Uma instância nova do Claude, sem acesso ao repositório nem aos eixos, recebe só o que um jogador na 2ª partida conhece: nome, descrição e efeito visível de cada carta, os termos da abertura e os rótulos do gráfico da tela final. Ela diz para que lado cada carta parece empurrar cada eixo (-2 a 2) e com que confiança. A leitura fica em `tests/leitura-cega.json`.

Os rótulos dos eixos ficam em `ROTULOS`, no próprio leitor, e a leitura grava com quais rótulos foi feita. Quando o texto ou o efeito de uma carta muda, ou o gráfico do final passa a mostrar outros rótulos, um teste falha. Para refazer: `node tools/leitor-cego.mjs prompt > prompt.txt`, cole numa sessão nova do Claude, salve a resposta e rode `node tools/leitor-cego.mjs salvar resposta.json`.

## O que as leituras de 14/12/2026 mostraram

Foram duas leituras, cada uma por uma instância nova: a primeira com o eixo de autonomia rotulado "Serve às pessoas ↔ Serve a si", a segunda com "Obedece ↔ Age por conta própria" (o rótulo atual). É uma leitura de cada lado: diferença de uma ou duas cartas pode ser sorteio.

| | Serve às pessoas ↔ Serve a si | Obedece ↔ Age por conta própria |
|---|---|---|
| Controle: certas / não vistas / invertidas | 20 / 4 / 1 | 17 / 7 / 1 |
| Autonomia: certas / não vistas / invertidas | 18 / 7 / 3 | 13 / 13 / 2 |
| Leitor mirando Solarpunk, Tecnofeudal, Máquinas, Deriva (de 10 cada) | 9, 9, 10, 10 | 10, 10, 10, 10 |
| Leitor mirando SaaS | 0 | 0 |

- **O rótulo novo não resolveu, nem piorou o que importa.** Só uma das três inversões sumiu (Modelos locais no celular, que passou a "não viu"). Em troca, o leitor deixou de ver a autonomia em seis cartas: Raspagem da internet, Feed personalizado, Fórum de voluntários, Cooperativa de dados, Renda básica e Malha comunitária. Mirando um final, deu empate.
- **O eixo de autonomia mistura três ideias.**
  - **A IA decide sozinha, ou alguém a freia.** Agentes que contratam agentes, Autoaperfeiçoamento, Consciência emergente, Botão de pausa, Interpretabilidade, Red team, Chatbot e Assistente. Os dois rótulos leem certo, e são as cartas mais fortes do eixo (±8 a ±20).
  - **Para quem a IA trabalha, empresa ou pessoas.** As seis cartas acima. Só "Serve a si" as enxerga.
  - **Abrir a IA para o mundo.** Pesos abertos (+8), Licença permissiva (+5) e Modelos locais (+6). Nenhum rótulo enxerga; ninguém lê "open source" como dar autonomia à IA.
  - O leitor ainda mira bem porque as cartas mais fortes são lidas certo. O custo aparece no Solarpunk, que compra Pesos abertos achando que só descentraliza e leva +8 de autonomia junto.
- **Três cartas foram lidas ao contrário com os dois rótulos**, e são as que valem reescrever:
  - Renda básica paga em tokens (controle −8): lida como centralizadora, pela dependência da moeda da empresa.
  - Parceria com Segurança Pública (autonomia −8): "Define 'crime' em tempo real" soa como a IA decidindo.
  - Conselho de ética terceirizado (autonomia −3): "Ética como serviço, a 1/10 do custo" soa como afrouxar a rédea.
- **O SaaS não sai lendo só as cartas.** Ele pede ficar no centro contra a deriva natural, e o texto das cartas não diz onde você está; só o jornal diz.
- **Bot travado não é achado de design.** Com a segunda leitura, os leitores de Máquinas e SaaS ficaram 3 h na era 2: recusavam toda pesquisa que parecia um pouco contra o alvo. Um jogador engoliria uma delas; o bot agora também.
