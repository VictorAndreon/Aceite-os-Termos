# Bots

Bots que jogam a partida inteira no motor do jogo, sem interface (duas horas de jogo rodam em milissegundos). Servem para ver onde cada estilo de jogador termina e se dá para mirar num final lendo o texto.

- `node tools/bots.mjs`: tabela com onde cada bot terminou (5 seeds × 1 e 3 cliques/s), tempo, dilemas respondidos e reprises do jornal.
- `node tools/bots.mjs --cartas`: como o leitor cego leu cada carta, comparado com os eixos de verdade.
- `node tools/bots.mjs --jornal`: como o leitor cego leu cada manchete, comparado com o mundo em que ela sai de verdade.

## Os bots (`tests/sim.mjs`)

Desde os dilemas, cada decisão é uma opção de um dilema: o bot compra a opção, e o motor descarta as outras. Quem aceita mais de uma opção do mesmo dilema leva a primeira que conseguir pagar.

- **Só lucro** (`greedy`): no dilema, a opção que mais rende; no empate, a que dá parâmetros, depois a mais barata.
- **Sempre a 1ª opção** (`tudo`) e **Sempre a mais barata** (`barato`): quem não lê e responde tudo. Um teste garante que nenhum dos dois cai por acaso em Solarpunk ou SaaS, para a ordem e o preço das opções não entregarem o jogo.
- **Deixa tudo esperando** (`neutral`): nunca responde um dilema.
- **Lê cartas → final** (`leitor(alvo, leitura)`): decide só pelo que o jogador vê. Compra o que a leitura cega diz que não atrapalha o alvo; no SaaS, só o que pareceu neutro. Carta que só dá parâmetros é o mal menor: compra se a leitura for no máximo um pouco contra o alvo, ou se for chute, porque sem pesquisa não se sobe de era (a era 3 pede 10B e "Leis de escala" só dá 7B). Um teste garante que ele decide igual com os eixos zerados.
- **Lê cartas e jornal → final** (`jornalista(alvo, cartas, jornal)`): o leitor de cartas, mais o jornal como bússola. Lê só as manchetes que estão no feed, pela leitura cega delas. Só lança a v∞ quando as últimas três manchetes que dizem algo apontam para o alvo, ou depois de 30 min esperando. Mirando o SaaS, quando o jornal diz que o mundo saiu do centro, compra a carta que parece puxar de volta, e espera uma manchete nova antes de corrigir outra vez. Depois de qualquer compra, espera 2 min antes de acreditar no jornal (ver abaixo por quê). Um teste joga a partida inteira entregando ao bot cartas e estado que explodem se alguém olhar os eixos.
- **Lê o jornal sem esperar → SaaS**: o mesmo bot, sem a espera de 2 min. Mostra a armadilha.
- **Repercussão marcada → final**: simulação de um jornal que rotula as manchetes de compra (`marcaRepercussoes`, só nos bots; o jogo não muda). O bot ignora as repercussões, não espera depois de comprar e é cauteloso: só conta manchete lida com confiança 2 ou 3 e só acredita num mundo que aparece em duas das três últimas.
- **Cola os eixos → final** (`solarpunk`, `tecnofeudal`, `deriva`, `saas`, `desligamento`): referência, vê os eixos escondidos. São os bots dos testes de balanceamento.

## Leitor cego (`tools/leitor-cego.mjs`)

Uma instância nova do Claude, sem acesso ao repositório nem aos eixos, recebe só o que um jogador na 2ª partida conhece: nome, descrição e efeito visível de cada carta (agrupadas como na tela: projetos e, em cada dilema, o título, a frase e as opções), os termos da abertura e os rótulos do gráfico da tela final. Ela diz para que lado cada carta parece empurrar cada eixo (-2 a 2) e com que confiança. A leitura fica em `tests/leitura-cega.json`.

Os rótulos dos eixos ficam em `ROTULOS`, no próprio leitor, e a leitura grava com quais rótulos foi feita. Quando o texto ou o efeito de uma carta muda, o dilema em que ela aparece muda, ou o gráfico do final passa a mostrar outros rótulos, um teste falha. Para refazer: `node tools/leitor-cego.mjs prompt > prompt.txt`, cole numa sessão nova do Claude, salve a resposta e rode `node tools/leitor-cego.mjs salvar resposta.json`.

O jornal tem leitura própria, em `tests/leitura-jornal.json`. Outra instância nova recebe o mesmo contexto e todas as manchetes e incidentes, embaralhados e sem ids, porque no código eles estão agrupados por mundo. Para cada item, ela diz em que mundo você parece estar quando ele sai: deriva, máquinas, solarpunk, tecnofeudal, centro ou "qualquer". Refaça com `prompt-jornal` e `salvar-jornal`; o teste avisa quando uma manchete muda.

## Depois dos dilemas (15/12/2026)

As 28 decisões soltas viraram 15 dilemas, com 4 cartas novas para os lados que faltavam: "falar com um humano", Feed cronológico, Recusar o contrato de vigilância e Auditoria pública. As duas leituras foram refeitas do zero, por instâncias novas.

**Quem não lê.** Antes, comprar tudo dava Máquinas 10 de 10. Agora quem responde sem ler cai num final que depende do jeito de responder, e nunca em Solarpunk ou SaaS:

| Bot | Final (de 10) | Tempo |
|---|---|---|
| Só lucro | Máquinas 10 | 53 min |
| Sempre a 1ª opção | Deriva 9, Máquinas 1 | 64 min |
| Sempre a mais barata | Tecnofeudal 10 | 70 min |
| Deixa tudo esperando | Máquinas 8, Deriva 2 | 59 min |

**Cartas.** Das 40 cartas, nenhuma foi lida ao contrário. Controle: 22 certas, 7 não vistas, 4 vistas demais. Autonomia: 23 certas, 9 não vistas, 3 vistas demais. As 4 cartas novas foram lidas do lado certo nos dois eixos. O leitor que mira um quadrante chega lá 10 de 10 nos quatro. Mirando o SaaS, continua sem sair: responde 1 dos 15 dilemas e a deriva leva a Máquinas.

**Jornal.** São 244 itens: 56 manchetes de quadrante, 15 de centro, 97 de qualquer mundo, 64 de compra e 12 incidentes.

| Sai em | Lida no mundo certo |
|---|---|
| Um quadrante (56) | 55; "Modelos da ClosedAI, da Goggle e a SYN fundam um sindicato" (Máquinas) foi lida como Deriva |
| Centro (15) | 13; uma lida como Tecnofeudal, uma como "qualquer" |
| Qualquer mundo (97) | 66 como "qualquer"; 18 como Máquinas, 11 como Tecnofeudal, 2 como centro |
| Depois de uma compra (64) | 51 lidas como pista de um mundo |

Das 30 manchetes novas, 7 que saem em qualquer mundo foram lidas como Máquinas (5) ou Tecnofeudal (2). O carro sem volante, a previsão do tempo que acerta 100% e o campus com fuso próprio têm confiança 2.

**SaaS pelo jornal:**

| Bot | Antes | Depois |
|---|---|---|
| Lê cartas e jornal | 5 de 10 | 7 de 10 |
| Lê o jornal sem esperar | 0 de 10 | 1 de 10 |
| Repercussão marcada | 10 de 10 | 7 de 10 |

- A explicação mais provável para a queda da repercussão marcada é o próprio dilema. Responder um dilema apaga as outras opções, então quem precisa corrigir o rumo tem menos cartas para isso.
- As manchetes novas lidas como Máquinas não explicam a queda. Com a leitura delas trocada para "qualquer", o bot sai em 8 de 10.

**Reprises.** Com menos manchetes de compra e partidas mais longas, o jornal repetia 12 a 16% numa partida de quem compra tudo; o limite do teste é 12%. Em vez de afrouxar o teste, entraram 22 manchetes das eras 3 e 4, e caiu para 9%. Quem mira Solarpunk continua sendo quem mais vê reprise, 20 a 23% (antes, 24 a 27%). As partidas são as mais longas e há poucas manchetes do mundo dele.

## Dilemas com custo dos dois lados (15/12/2026)

Três dilemas tinham um lado com custo fofo e o outro com custo distópico. O tom entregava a resposta, e a opção "boa" ainda saía mais barata. Mudou o texto de quatro cartas e o preço de duas:

| Carta | Antes | Agora |
|---|---|---|
| Botão "falar com um humano" | "Existe. Fica no fim de um menu de 14 opções…" | Doze atendentes com meta de 300 chamados por dia: "resolvem de verdade, enquanto aguentam". Preço igual (400). |
| Feed cronológico | "…seus amigos são chatos." · 20 mil | "Quem posta 200 vezes por dia agora manda no seu feed." · 32 mil (o personalizado custa 28 mil) |
| Orçamento participativo | "As reuniões duram anos." · 15 mi | "Quem tem tempo para ir decide por quem não tem." · 24 mi (o planejamento custa 20 mi) |
| Planejamento central | "…a SYN decide o que é precisar." | Ganhou o lado bom: "Fome zero em seis meses." |

- **O humano não ficou mais caro que o chatbot.** Com 900, quem compra sempre o mais barato pegava o chatbot, terminava em Máquinas e via 13 a 16% de manchete repetida, acima do limite de 12% do teste.
- **A leitura cega foi refeita por uma instância nova.** As quatro cartas mudadas foram lidas do lado certo. Nove das 40 cartas mudaram de nota, quase todas por um ponto em um eixo, e nenhuma ficou invertida. Os desvios das outras cartas são ruído do leitor.
- **Os preços pesaram pouco.** Com o texto novo e os preços antigos, o bot que cola nos eixos do Solarpunk leva 84 min. Com os preços novos, leva 88. O leitor de cartas vai de 82 para 83 min.
- **"Sempre a mais barata" deixou de ser previsível.** Antes dava Tecnofeudal 10 de 10, agora dá Máquinas 7 e Tecnofeudal 3, porque o planejamento central ficou mais barato que o orçamento.
- **SaaS pelo jornal:** quem lê cartas e jornal acerta 5 de 10 (antes 7), e com a repercussão marcada acerta 10 de 10 (antes 7). Com os preços antigos e a leitura nova, os números ficam parecidos (6 e 9). A diferença vem mais da leitura refeita que dos dilemas.

## Prestígio e ausência (15/12/2026)

**Ausência.** O tempo fora não passa pelos bots: o relógio da partida fica parado e só o dinheiro entra (50% do ritmo, até 8 h). Com o bot "Só lucro" saindo uma noite inteira no meio da partida, ele termina 10 a 17 min antes dos 57 min, conforme a hora em que sai. As tabelas acima não mudam.

**Aditivos.** Calibrados para a volta seguinte não virar corrida. Média de 2 seeds × 1 e 3 cliques/s (a linha sem aditivo é a tabela de cima, com 5 seeds):

| Aditivos | Só lucro | Cola os eixos → Solarpunk | Deixa tudo esperando |
|---|---|---|---|
| Nenhum | 53 min | 88 min | 59 min |
| 1 nível de clique, infraestrutura e caixa (o que a 1ª volta paga) | 50 min | 84 min | 57 min |
| Metade (clique 3, infraestrutura 3, caixa 2) | 41 min | 73 min | 49 min |
| Todos | 35 min | 69 min | 43 min |

A primeira versão, com +25% no clique e +10% na infraestrutura por nível, levava o Só lucro a 18 min com tudo assinado. Por isso ficou +15% e +3%. Os testes travam três coisas: com tudo assinado, o Só lucro leva pelo menos 30 min; os bots que colam nos eixos chegam no mesmo final com e sem aditivos; e juntar todos os aditivos custa mais Cláusulas que ver os 6 finais uma vez.

## A SYN age sozinha (15/12/2026)

Com autonomia alta, a SYN age por conta própria (`K.SYN_*` e `synAge` no motor). Acima de 30, compra 1 servidor por minuto, o mais caro que caiba em 10% do caixa. Acima de 50, responde um dilema que está à vista há 3 min, com a opção mais autônoma, no máximo um a cada 2 min, pagando com o seu dinheiro, e nunca aperta o desligamento nem lança a v∞. Acima de 70, ignora 1 clique em 7. Os bots passam por tudo isso, porque é o motor que age.

Quem tem a autonomia negativa (Solarpunk, Tecnofeudal, SaaS, "Sempre a mais barata") nunca vê a SYN agir, e a tabela deles não mudou. O que mudou (antes → depois):

| Bot | Antes | Depois |
|---|---|---|
| Só lucro | Máquinas 10, 53 min | Máquinas 10, 54 min |
| Sempre a 1ª opção | Deriva 10, 64 min | Máquinas 8, Deriva 2, 62 min |
| Deixa tudo esperando | Máquinas 8, Deriva 2 · 0/15 decisões | Máquinas 8, Deriva 2 · 2/15 (as duas da SYN) |
| Lê cartas → Deriva | Deriva 10 | Deriva 9, Máquinas 1 |
| Lê cartas e jornal → SaaS | Deriva 5, SaaS 5 | SaaS 6, Deriva 3, Máquinas 1 |
| Lê o jornal sem esperar → SaaS | SaaS 4, Máquinas 4, Deriva 2 | Máquinas 5, SaaS 4, Deriva 1 |
| Cola os eixos → Desligamento | 76 min, 10/13 decisões | 84 min, 13/13 |

- **Quem responde sem ler foi de Deriva para Máquinas.** A 1ª opção dá autonomia, a SYN passa de 50 e responde sozinha os dilemas que o bot ainda não pagou, sempre com a opção que mais solta a rédea. Várias delas centralizam.
- **O leitor que mira Deriva perde 1 em 10.** Ele deixa "Quem decide pela humanidade?" esperando, porque as duas opções parecem contra o alvo, e a SYN escolhe o Planejamento central. Um jogador de verdade vê "A SYN agiu" no jornal e pode responder antes. Os testes de leitura das cartas (`tests/leitor.test.mjs`) desligam só essa parte da SYN, porque medem se as cartas se leem, não a mecânica.
- **O desligamento ficou 8 min mais lento.** Quem tenta desligar está com autonomia 100, e a SYN gasta o caixa em servidores enquanto o bot junta para o botão. Com 25% do caixa por compra, ficava 95 min, perto do limite de 100 min do teste. Por isso ficou 10%. Que a SYN atrapalhe quem tenta desligá-la é a piada, mas a conta precisa fechar.
- **Os limites (30, 50, 70) são chute calibrado nos bots.** Na seed 1 a 3 cliques/s, o Só lucro passa de 30 aos 13 min, de 50 aos 24 e de 70 aos 30. Quem deixa tudo esperando passa de 50 aos 50 min.

## Jornal com outros formatos (15/12/2026)

O jornal deixou de ser só manchete de duas frases. Saíram 55 das 168 manchetes sorteadas (33%), as fracas ou repetidas, quase todas de "qualquer mundo" das eras 3 a 5. Entraram 26 classificados e 22 cartas de leitor, que vão no mesmo sorteio com outro rótulo, e 15 erratas. A errata corrige uma manchete do sorteio, sai uma vez só, de 1 a 2 min depois da primeira vez que a manchete saiu, e nunca é sorteada sozinha.

A leitura cega do jornal foi refeita por uma instância nova, sobre os 252 itens. Na primeira leitura, 5 itens novos de quadrante ou de centro foram lidos errado ou como "qualquer"; os textos foram reescritos e a leitura foi refeita do zero.

| Sai em | Lida no mundo certo |
|---|---|
| Um quadrante (74, com classificados, cartas e erratas) | 74, todos |
| Centro (19) | 18; "Macrohard lança concorrente da SYN por R$ 19,89" foi lida como "qualquer" |
| Qualquer mundo (83) | 65 como "qualquer"; 8 como Tecnofeudal, 6 como Máquinas, 3 como centro, 1 como Solarpunk |
| Depois de uma compra (64) | 48 lidas como pista de um mundo |

Os 19 classificados e cartas de quadrante foram todos lidos no quadrante certo, o Solarpunk incluso. Mesmo padrão de antes: o ruído de "qualquer mundo" puxa para Tecnofeudal e Máquinas.

**Bots** (com a SYN agindo sozinha, main → esta mudança). Os finais não saíram do ruído: o sorteio muda, e com ele a ordem dos números aleatórios. "Lê cartas e jornal → SaaS" segue em SaaS 6 de 10; "Lê o jornal sem esperar", 2 (antes 4); "Repercussão marcada → SaaS", 9 (antes 10); "Sempre a 1ª opção", Máquinas 6 e Deriva 4 (antes 8 e 2); "Deixa tudo esperando", Máquinas 10 (antes 8). Com o sorteio menor, as reprises subiram 2 a 4 pontos em todos os bots. Quem compra tudo fica em 11 a 12%, perto do limite de 12% do teste; por isso entraram mais itens da era 4, a mais longa.

## O que as leituras de 14/12/2026 mostraram (antes dos dilemas)

Foram três leituras, cada uma por uma instância nova:
1. Autonomia rotulada "Serve às pessoas ↔ Serve a si".
2. Autonomia rotulada "Obedece ↔ Age por conta própria", o rótulo atual.
3. Mesmo rótulo, depois de consertar três cartas.

Entre a 2 e a 3 só mudou o texto de uma carta. Das 70 notas das outras 35 cartas, nenhuma mudou: com o mesmo texto, o leitor dá as mesmas direções. As diferenças entre os rótulos, portanto, são efeito do rótulo, não sorteio.

| | 1. Serve a si | 2. Obedece | 3. Obedece + 3 cartas |
|---|---|---|---|
| Controle: certas / não vistas / invertidas | 20 / 4 / 1 | 17 / 7 / 1 | 18 / 7 / 0 |
| Autonomia: certas / não vistas / invertidas | 18 / 7 / 3 | 13 / 13 / 2 | 15 / 13 / 0 |
| Leitor mirando Solarpunk, Tecnofeudal, Máquinas, Deriva (de 10 cada) | 9, 9, 10, 10 | 10, 10, 10, 10 | 10, 10, 10, 10 |
| Leitor mirando SaaS | 0 | 0 | 0 |

- **O rótulo sozinho não resolveu.** "Obedece" desfez uma inversão (Modelos locais no celular, que virou "não viu") e deixou de ver a autonomia em seis cartas. Mirando um final, deu empate.
- **O eixo de autonomia mistura três ideias.**
  - **A IA decide sozinha, ou alguém a freia.** Agentes que contratam agentes, Autoaperfeiçoamento, Consciência emergente, Botão de pausa, Interpretabilidade, Red team, Chatbot e Assistente. Os dois rótulos leem certo, e são as cartas mais fortes do eixo (±8 a ±20).
  - **Para quem a IA trabalha, empresa ou pessoas.** Raspagem da internet, Feed personalizado, Fórum de voluntários, Cooperativa de dados, Renda básica e Malha comunitária. Só "Serve a si" as enxerga.
  - **Abrir a IA para o mundo.** Pesos abertos (+8), Licença permissiva (+5) e Modelos locais (+6). Nenhum rótulo enxerga; ninguém lê "open source" como dar autonomia à IA.
  - O leitor ainda mira bem porque as cartas mais fortes são lidas certo. O custo aparece no Solarpunk, que compra Pesos abertos achando que só descentraliza e leva +8 de autonomia junto.
- **Três cartas eram lidas ao contrário com os dois rótulos. Foram consertadas antes da leitura 3:**
  - Renda básica paga em tokens: era lida como centralizadora, pela dependência da moeda da empresa. O texto ganhou: o controle foi de −8 para +8, e ela virou carta de Tecnofeudal.
  - Parceria com Segurança Pública (autonomia −8): "Define 'crime' em tempo real" soava como a IA decidindo. O número ganhou: o texto virou "Quem define o que é crime é quem paga a assinatura", e agora é lida como "obedece".
  - Conselho de ética terceirizado: ética de fachada soava como afrouxar a rédea. O texto ganhou: a autonomia foi de −3 para +3.
- **Um teste trava isso daqui pra frente.** "Nenhuma carta é lida ao contrário do que faz" compara a leitura com os eixos. Quem mudar só o número de uma carta contra o que o texto diz vê o teste falhar na hora, sem refazer a leitura.
- **O SaaS não sai lendo só as cartas.** Ele pede ficar no centro contra a deriva natural, e o texto das cartas não diz onde você está; só o jornal diz.
- **Bot travado não é achado de design.** Na leitura 2, os leitores de Máquinas e SaaS ficaram 3 h na era 2: recusavam toda pesquisa que parecia um pouco contra o alvo. Um jogador engoliria uma delas; o bot agora também.

## O que a leitura do jornal mostrou (14/12/2026, antes dos dilemas)

As manchetes sorteadas têm mundo marcado no código: 13 de cada quadrante, 13 de centro e 81 que saem em qualquer um. Há também 56 manchetes de compra, que saem 30 a 120 s depois de uma carta, e 12 incidentes.

| Sai em | Lida no mundo certo |
|---|---|
| Um quadrante (52 manchetes) | 52, todas |
| Centro (13) | 10; 3 lidas como "qualquer" |
| Qualquer mundo (81) | 57 como "qualquer"; 13 lidas como Máquinas, 9 como Tecnofeudal, 2 outras |
| Depois de uma compra (56) | 46 lidas como pista de um mundo |

- **O jornal é uma bússola boa.** Manchete de quadrante nunca foi lida no quadrante errado. O ruído das manchetes de qualquer mundo puxa para Máquinas e Tecnofeudal (empresa grande demais, tudo por assinatura), mas é minoria.
- **A armadilha são as manchetes de compra.** Elas falam da carta que você acabou de comprar ("Cooperativa de dados paga o primeiro dividendo"), mas soam como notícia de onde o mundo está. Quem lê tudo como bússola corrige a própria compra, lê a repercussão da correção, corrige de novo e aceita 27 das 28 decisões. Lendo o jornal sem esperar, o SaaS não sai nenhuma vez em 10.
- **Esperar 2 min depois de comprar resolve metade.** A repercussão já saiu quase toda, e o que vem depois é notícia do mundo. O SaaS sai em 5 de 10, contra 0 de 10 de quem só lê as cartas. Cautela demais (duas manchetes concordando, confiança 2 ou mais), somada à espera, deixa o bot com pouca manchete para ler e piora: 1 de 10.
- **Com as repercussões marcadas no feed, o SaaS sai em 10 de 10**, com um bot cauteloso. Os outros finais não mudam: Solarpunk 10, Tecnofeudal 9, Máquinas 10, Deriva 10, igual a quem lê o jornal de hoje.
- **Nos quadrantes o jornal não acrescenta nada**: quem lê só as cartas já chega lá. O Tecnofeudal até perde uma partida em 10. Na seed 1 a 1 clique/s, quem só lê as cartas lança aos 64 min com autonomia −6; o bot do jornal espera a confirmação até os 86 min, e a deriva leva a autonomia a +6, que é Máquinas.
