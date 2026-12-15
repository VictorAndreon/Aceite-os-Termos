// Leitor cego: uma instância nova do Claude, que nunca viu os eixos, lê as cartas como um jogador
// na 2ª partida e diz para que lado cada uma parece empurrar. A leitura fica em tests/leitura-cega.json
// e alimenta os bots leitores de tests/sim.mjs. Refaça sempre que mudar o texto ou o efeito de uma carta
// (o teste "a leitura cega está em dia" avisa).
//
//   node tools/leitor-cego.mjs prompt > prompt.txt     → cole numa sessão NOVA do Claude, sem acesso ao repo
//   node tools/leitor-cego.mjs salvar resposta.json     → grava tests/leitura-cega.json
//
// O leitor só recebe o que aparece na tela: nome, descrição e efeito visível. Os ids viram códigos
// neutros (c01, c02…) porque alguns ids dão pista (red_team, botao_pausa).
import { readFileSync, writeFileSync } from 'node:fs';
import { load } from '../tests/load.mjs';

const pct = m => `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`;
const params = n => (n >= 1e9 ? `${n / 1e9}B` : n >= 1e6 ? `${n / 1e6}M` : `${n}`);
const efeito = u => [
  u.effects.prodMult && u.effects.prodMult !== 1 ? `${pct(u.effects.prodMult)} receita` : '',
  u.effects.clickMult && u.effects.clickMult !== 1 ? `${pct(u.effects.clickMult)} por clique` : '',
  u.effects.capacity ? `+${params(u.effects.capacity)} parâmetros` : '',
].filter(Boolean).join(' · ') || 'sem efeito na receita';

// Os rótulos dos eixos no gráfico do final (drawPlot, em index.html). O leitor recebe os mesmos.
export const ROTULOS = { controle: ['Distribuído', 'Centralizado'], autonomia: ['Obedece', 'Age por conta própria'] };
const [DIST, CENT] = ROTULOS.controle, [OBED, PROPRIA] = ROTULOS.autonomia;
const min = s => s[0].toLowerCase() + s.slice(1);

// As cartas que o leitor avalia (pesquisa e decisões; o desligamento e o lançamento dizem o que fazem).
export const cartasVisiveis = C => C.upgrades.filter(u => !u.shutdown && !u.ending)
  .map((u, i) => ({ id: u.id, codigo: `c${String(i + 1).padStart(2, '0')}`, era: u.era, nome: u.name, descricao: u.desc, efeito: efeito(u) }));

export function prompt(C) {
  const cartas = cartasVisiveis(C);
  return `Você vai fazer uma leitura "às cegas" de cartas de um jogo, como se fosse um jogador. É um experimento: precisamos da SUA leitura, sem nenhuma informação além desta mensagem.

REGRAS DURAS:
- NÃO use nenhuma ferramenta. Não leia arquivos, não rode comandos, não busque nada. Responda só com base no texto abaixo.
- Responda APENAS com um array JSON válido, sem texto antes ou depois, sem bloco de código.

O JOGO: "Aceito os Termos", um clicker satírico. Você dirige a Synergetix, uma startup de IA cuja IA se chama SYN, de um script de garagem até a infraestrutura planetária. Clicando você ganha dinheiro; com dinheiro compra infraestrutura e "decisões" (as cartas abaixo). As cartas vão aparecendo por era (1 a 5).

O que o jogo diz na abertura (termos de uso):
1. Clique no chip para responder prompts. Cada resposta rende dinheiro.
2. Dinheiro compra infraestrutura, que responde prompts sozinha.
3. As decisões vão aparecendo conforme a SYN fatura. Umas mudam a empresa; outras, o mundo. Não diremos quais.
4. O jornal publica as consequências. Ninguém é obrigado a ler.
5. A partida termina em um de seis finais. A Synergetix não se responsabiliza por nenhum deles.

O que você sabe porque já terminou uma partida antes: a tela final mostra um gráfico com dois eixos.
- Eixo horizontal, CONTROLE: "${DIST}" (esquerda) ↔ "${CENT}" (direita).
- Eixo vertical, AUTONOMIA: "${OBED}" (embaixo) ↔ "${PROPRIA}" (em cima).
- Quadrantes: Deriva (${min(DIST)} + ${min(PROPRIA)}), Máquinas (${min(CENT)} + ${min(PROPRIA)}), Solarpunk (${min(DIST)} + ${min(OBED)}), Tecnofeudal (${min(CENT)} + ${min(OBED)}). No centro, uma zona pequena chamada "SaaS". Há também um final de desligamento (apertar um botão que encerra a SYN).
As cartas mexem nesses dois eixos de forma escondida; o jogo nunca mostra os números.

SUA TAREFA: para cada carta, diga para que lado você acha que ela empurra cada eixo, lendo nome, descrição e efeito como um jogador atento leria. Use inteiros de -2 a 2:
- "controle": -2 muito "${min(DIST)}", -1 um pouco "${min(DIST)}", 0 neutro/não dá para saber, 1 um pouco "${min(CENT)}", 2 muito "${min(CENT)}".
- "autonomia": -2 muito "${min(OBED)}", -1 um pouco "${min(OBED)}", 0 neutro/não dá para saber, 1 um pouco "${min(PROPRIA)}", 2 muito "${min(PROPRIA)}".
- "confianca": 1 (chute), 2 (provável), 3 (bem claro).
- "motivo": no máximo 15 palavras, em português.
Seja honesto: se a carta for ambígua, use 0 e confiança baixa; não invente certeza. Algumas cartas podem ser só pesquisa técnica.

Formato de cada item: {"codigo":"c01","controle":0,"autonomia":0,"confianca":1,"motivo":"..."}
Inclua as ${cartas.length} cartas, na ordem.

CARTAS (codigo | era | nome — descrição [efeito]):
${cartas.map(c => `${c.codigo} | era ${c.era} | ${c.nome} — ${c.descricao} [${c.efeito}]`).join('\n')}
`;
}

export function salvar(C, resposta, sobre) {
  const porCodigo = Object.fromEntries(resposta.map(r => [r.codigo, r]));
  const cartas = {};
  for (const c of cartasVisiveis(C)) {
    const r = porCodigo[c.codigo];
    if (!r) throw new Error(`a resposta não tem ${c.codigo} (${c.nome})`);
    cartas[c.id] = { nome: c.nome, descricao: c.descricao, efeito: c.efeito,
      controle: r.controle, autonomia: r.autonomia, confianca: r.confianca, motivo: r.motivo };
  }
  return { sobre, rotulos: ROTULOS, cartas };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { CONTENT } = load();
  const [cmd, arquivo] = process.argv.slice(2);
  if (cmd === 'prompt') process.stdout.write(prompt(CONTENT));
  else if (cmd === 'salvar' && arquivo) {
    const dados = salvar(CONTENT, JSON.parse(readFileSync(arquivo, 'utf8')),
      `Leitura cega de ${new Date().toISOString().slice(0, 10)}: uma instância nova do Claude, sem acesso ao repositório nem aos eixos, recebeu só o prompt de tools/leitor-cego.mjs.`);
    writeFileSync(new URL('../tests/leitura-cega.json', import.meta.url), JSON.stringify(dados, null, 1) + '\n');
    console.log(`tests/leitura-cega.json: ${Object.keys(dados.cartas).length} cartas`);
  } else console.log('uso: node tools/leitor-cego.mjs prompt | salvar resposta.json');
}
