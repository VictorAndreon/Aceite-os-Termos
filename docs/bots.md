# Bots

Bots que jogam a partida inteira no motor do jogo, sem interface (duas horas de jogo rodam em milissegundos). Servem para ver onde cada estilo de jogador termina e se dá para mirar num final lendo o texto.

- `node tools/bots.mjs`: tabela com onde cada bot terminou (5 seeds × 1 e 3 cliques/s), tempo, decisões aceitas e reprises do jornal.
- `node tools/bots.mjs --cartas`: como o leitor cego leu cada carta, comparado com os eixos de verdade.

## Os bots (`tests/sim.mjs`)

- **Só lucro** (`greedy`), **Compra tudo** (`tudo`) e **Não compra decisões** (`neutral`).
- **Leitor → final** (`leitor(alvo, leitura)`): decide só pelo que o jogador vê. Compra o que a leitura cega diz que não atrapalha o alvo; no SaaS, só o que pareceu neutro. Carta que só dá parâmetros e cuja leitura é chute, compra, porque sem ela não se sobe de era. Um teste garante que ele decide igual com os eixos zerados.
- **Cola os eixos → final** (`solarpunk`, `tecnofeudal`, `deriva`, `saas`, `desligamento`): referência, vê os eixos escondidos. São os bots dos testes de balanceamento.

## Leitor cego (`tools/leitor-cego.mjs`)

Uma instância nova do Claude, sem acesso ao repositório nem aos eixos, recebe só o que um jogador na 2ª partida conhece: nome, descrição e efeito visível de cada carta, os termos da abertura e os rótulos do gráfico da tela final. Ela diz para que lado cada carta parece empurrar cada eixo (-2 a 2) e com que confiança. A leitura fica em `tests/leitura-cega.json`.

Quando o texto ou o efeito de uma carta muda, o teste "a leitura cega está em dia" falha. Para refazer: `node tools/leitor-cego.mjs prompt > prompt.txt`, cole numa sessão nova do Claude, salve a resposta e rode `node tools/leitor-cego.mjs salvar resposta.json`.

## O que a leitura de 14/12/2026 mostrou

- **Controle se lê bem**: 20 certas, 4 não vistas, 1 invertida (Renda básica paga em tokens). Quem mira um quadrante termina sempre do lado certo.
- **Autonomia é nebulosa**: 18 certas, 7 não vistas, 3 invertidas (Parceria com Segurança Pública, Conselho de ética terceirizado, Modelos locais no celular). O leitor lê "serve a si" como "contra as pessoas"; o jogo usa como "age por conta própria". Polícia obediente é autonomia baixa no jogo e alta na leitura.
- **Mirando pelo texto**: Máquinas 10/10, Deriva 10/10, Solarpunk 9/10, Tecnofeudal 7/10, SaaS 0/10. A autonomia termina perto de zero e um incidente decide. O SaaS pede ficar no centro contra a deriva natural, e o texto das cartas não diz onde você está.
