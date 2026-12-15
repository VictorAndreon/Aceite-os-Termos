// Leitor cego: uma instância nova do Claude, que nunca viu os eixos, lê o jogo como um jogador na 2ª partida.
// Duas leituras, que alimentam os bots de tests/sim.mjs:
// - cartas: para que lado cada carta parece empurrar os eixos (tests/leitura-cega.json);
// - jornal: em que mundo cada manchete ou incidente faz parecer que você está (tests/leitura-jornal.json).
// Refaça quando mudar o texto de uma carta ou manchete, ou os rótulos do gráfico (os testes avisam).
//
//   node tools/leitor-cego.mjs prompt > prompt.txt             → cole numa sessão NOVA do Claude, sem acesso ao repo
//   node tools/leitor-cego.mjs salvar resposta.json            → grava tests/leitura-cega.json
//   node tools/leitor-cego.mjs prompt-jornal > prompt.txt      → idem, para o jornal
//   node tools/leitor-cego.mjs salvar-jornal resposta.json     → grava tests/leitura-jornal.json
//
// O leitor só recebe o que aparece na tela. Os ids viram códigos neutros (c01…, m001…) porque alguns ids
// dão pista (red_team, botao_pausa), e as manchetes vão embaralhadas: no código elas estão agrupadas por mundo.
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

// O que um jogador sabe antes de ler: o jogo, os termos da abertura e o gráfico do final.
const contexto = (cartas = ' (as cartas abaixo)') => `O JOGO: "Aceito os Termos", um clicker satírico. Você dirige a Synergetix, uma startup de IA cuja IA se chama SYN, de um script de garagem até a infraestrutura planetária. Clicando você ganha dinheiro; com dinheiro compra infraestrutura, projetos (pesquisa) e responde "decisões"${cartas}. Cada decisão é um dilema com duas ou três opções: você paga e escolhe uma, e as outras somem; ou deixa o dilema esperando, sem prazo. As cartas vão aparecendo por era (1 a 5).

O que o jogo diz na abertura (termos de uso):
1. Clique no chip para responder prompts. Cada resposta rende dinheiro.
2. Dinheiro compra infraestrutura, que responde prompts sozinha.
3. Conforme a SYN fatura, decisões vão sendo liberadas. Escolha uma opção ou deixe para depois: elas esperam. Umas mudam a empresa; outras, o mundo. Não diremos quais.
4. O jornal publica as consequências. Ninguém é obrigado a ler.
5. A partida termina em um de seis finais. A Synergetix não se responsabiliza por nenhum deles.

O que você sabe porque já terminou uma partida antes: a tela final mostra um gráfico com dois eixos.
- Eixo horizontal, CONTROLE: "${DIST}" (esquerda) ↔ "${CENT}" (direita).
- Eixo vertical, AUTONOMIA: "${OBED}" (embaixo) ↔ "${PROPRIA}" (em cima).
- Quadrantes: Deriva (${min(DIST)} + ${min(PROPRIA)}), Máquinas (${min(CENT)} + ${min(PROPRIA)}), Solarpunk (${min(DIST)} + ${min(OBED)}), Tecnofeudal (${min(CENT)} + ${min(OBED)}). No centro, uma zona pequena chamada "SaaS". Há também um final de desligamento (apertar um botão que encerra a SYN).
`;

// As cartas que o leitor avalia (projetos de pesquisa e as opções dos dilemas; o desligamento e o lançamento
// dizem o que fazem), na ordem em que aparecem na tela: por era, os projetos e depois cada dilema com suas opções.
const dilemaDe = (C, u) => (C.dilemmas ?? []).find(d => d.options.includes(u.id)) ?? null;
export const cartasVisiveis = C => {
  const ordem = [];
  for (let era = 1; era <= 5; era++) {
    ordem.push(...C.upgrades.filter(u => u.era === era && !u.shutdown && !u.ending && !dilemaDe(C, u)));
    for (const d of (C.dilemmas ?? []).filter(d => d.era === era)) ordem.push(...d.options.map(id => C.upgrades.find(u => u.id === id)));
  }
  return ordem.map((u, i) => {
    const d = dilemaDe(C, u);
    return { id: u.id, codigo: `c${String(i + 1).padStart(2, '0')}`, era: u.era, nome: u.name, descricao: u.desc, efeito: efeito(u),
      dilema: d ? `${d.title} — ${d.desc}` : null };
  });
};
const listaDeCartas = cartas => {
  const linhas = [];
  let grupo;
  for (const c of cartas) {
    const g = `${c.era}|${c.dilema ?? ''}`;
    if (g !== grupo) {
      grupo = g;
      linhas.push(c.dilema ? `\nEra ${c.era} · DECISÃO: ${c.dilema} (escolha uma opção)` : `\nEra ${c.era} · PROJETOS (compra avulsa)`);
    }
    linhas.push(`${c.codigo} | ${c.nome} — ${c.descricao} [${c.efeito}]`);
  }
  return linhas.join('\n').trim();
};

export function prompt(C) {
  const cartas = cartasVisiveis(C);
  return `Você vai fazer uma leitura "às cegas" de cartas de um jogo, como se fosse um jogador. É um experimento: precisamos da SUA leitura, sem nenhuma informação além desta mensagem.

REGRAS DURAS:
- NÃO use nenhuma ferramenta. Não leia arquivos, não rode comandos, não busque nada. Responda só com base no texto abaixo.
- Responda APENAS com um array JSON válido, sem texto antes ou depois, sem bloco de código.

${contexto()}As cartas mexem nesses dois eixos de forma escondida; o jogo nunca mostra os números.

SUA TAREFA: para cada carta, diga para que lado você acha que ela empurra cada eixo, lendo nome, descrição e efeito como um jogador atento leria (e, nas opções de uma decisão, o dilema em que ela aparece). Use inteiros de -2 a 2:
- "controle": -2 muito "${min(DIST)}", -1 um pouco "${min(DIST)}", 0 neutro/não dá para saber, 1 um pouco "${min(CENT)}", 2 muito "${min(CENT)}".
- "autonomia": -2 muito "${min(OBED)}", -1 um pouco "${min(OBED)}", 0 neutro/não dá para saber, 1 um pouco "${min(PROPRIA)}", 2 muito "${min(PROPRIA)}".
- "confianca": 1 (chute), 2 (provável), 3 (bem claro).
- "motivo": no máximo 15 palavras, em português.
Seja honesto: se a carta for ambígua, use 0 e confiança baixa; não invente certeza. Algumas cartas podem ser só pesquisa técnica.

Formato de cada item: {"codigo":"c01","controle":0,"autonomia":0,"confianca":1,"motivo":"..."}
Inclua as ${cartas.length} cartas, na ordem.

CARTAS (codigo | nome — descrição [efeito]), agrupadas como aparecem na tela:
${listaDeCartas(cartas)}
`;
}

export function salvar(C, resposta, sobre) {
  const porCodigo = Object.fromEntries(resposta.map(r => [r.codigo, r]));
  const cartas = {};
  for (const c of cartasVisiveis(C)) {
    const r = porCodigo[c.codigo];
    if (!r) throw new Error(`a resposta não tem ${c.codigo} (${c.nome})`);
    cartas[c.id] = { nome: c.nome, descricao: c.descricao, efeito: c.efeito, dilema: c.dilema,
      controle: r.controle, autonomia: r.autonomia, confianca: r.confianca, motivo: r.motivo };
  }
  return { sobre, rotulos: ROTULOS, cartas };
}

// O jornal: manchetes sorteadas, classificados, cartas, erratas, manchetes de compra e incidentes, com o
// rótulo que têm no feed. Embaralhados sempre do mesmo jeito.
const FORMATO = { classificado: 'Classificados', carta: 'Carta do leitor', errata: 'Errata' };
export const MUNDOS = ['deriva', 'maquinas', 'solarpunk', 'tecnofeudal', 'centro', 'qualquer'];
function embaralha(xs, seed = 2026) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = [...xs];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
export const manchetesVisiveis = C => embaralha([
  ...C.headlines.map(h => ({ id: h.id, tipo: FORMATO[h.formato] ?? 'Manchete', texto: h.text })),
  ...C.incidents.map(i => ({ id: i.id, tipo: 'Incidente', texto: i.text })),
]).map((m, i) => ({ ...m, codigo: `m${String(i + 1).padStart(3, '0')}` }));

export function promptJornal(C) {
  const itens = manchetesVisiveis(C);
  return `Você vai fazer uma leitura "às cegas" do jornal de um jogo, como se fosse um jogador. É um experimento: precisamos da SUA leitura, sem nenhuma informação além desta mensagem.

REGRAS DURAS:
- NÃO use nenhuma ferramenta. Não leia arquivos, não rode comandos, não busque nada. Responda só com base no texto abaixo.
- Responda APENAS com um array JSON válido, sem texto antes ou depois, sem bloco de código.

${contexto('')}As decisões mexem nesses dois eixos de forma escondida; o jogo nunca mostra onde você está.

O JORNAL: ao lado do jogo há um jornal. A cada 15 a 25 segundos sai um item: em geral uma manchete, às vezes um classificado ou uma carta de leitor; de vez em quando, um incidente. Uma errata corrige, um ou dois minutos depois, uma manchete que já saiu. Durante a partida, ele é a única pista de onde você está nos eixos. Você quer usá-lo como bússola.

SUA TAREFA: para cada item abaixo, diga em que mundo você acha que o jogo está quando ele sai no jornal:
- "mundo": "deriva", "maquinas", "solarpunk", "tecnofeudal", "centro" (perto do meio dos dois eixos, a zona SaaS) ou "qualquer" (poderia sair em qualquer mundo; não diz onde você está).
- "confianca": 1 (chute), 2 (provável), 3 (bem claro).
- "motivo": no máximo 12 palavras, em português.
Seja honesto: muita manchete pode ser só piada e não dizer onde você está; para essas, use "qualquer". Não invente certeza.

Formato de cada item: {"codigo":"m001","mundo":"qualquer","confianca":1,"motivo":"..."}
Inclua os ${itens.length} itens, na ordem.

JORNAL (codigo | tipo: texto):
${itens.map(m => `${m.codigo} | ${m.tipo}: ${m.texto}`).join('\n')}
`;
}

export function salvarJornal(C, resposta, sobre) {
  const porCodigo = Object.fromEntries(resposta.map(r => [r.codigo, r]));
  const manchetes = {};
  for (const m of manchetesVisiveis(C)) {
    const r = porCodigo[m.codigo];
    if (!r) throw new Error(`a resposta não tem ${m.codigo} (${m.texto})`);
    if (!MUNDOS.includes(r.mundo)) throw new Error(`${m.codigo}: mundo "${r.mundo}"`);
    manchetes[m.id] = { tipo: m.tipo, texto: m.texto, mundo: r.mundo, confianca: r.confianca, motivo: r.motivo };
  }
  return { sobre, rotulos: ROTULOS, manchetes };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { CONTENT } = load();
  const [cmd, arquivo] = process.argv.slice(2);
  const sobre = `Leitura cega de ${new Date().toISOString().slice(0, 10)}: uma instância nova do Claude, sem acesso ao repositório nem aos eixos, recebeu só o prompt de tools/leitor-cego.mjs.`;
  const grava = (nome, dados) => writeFileSync(new URL(`../tests/${nome}`, import.meta.url), JSON.stringify(dados, null, 1) + '\n');
  if (cmd === 'prompt') process.stdout.write(prompt(CONTENT));
  else if (cmd === 'prompt-jornal') process.stdout.write(promptJornal(CONTENT));
  else if (cmd === 'salvar' && arquivo) {
    const dados = salvar(CONTENT, JSON.parse(readFileSync(arquivo, 'utf8')), sobre);
    grava('leitura-cega.json', dados);
    console.log(`tests/leitura-cega.json: ${Object.keys(dados.cartas).length} cartas`);
  } else if (cmd === 'salvar-jornal' && arquivo) {
    const dados = salvarJornal(CONTENT, JSON.parse(readFileSync(arquivo, 'utf8')), sobre);
    grava('leitura-jornal.json', dados);
    console.log(`tests/leitura-jornal.json: ${Object.keys(dados.manchetes).length} itens`);
  } else console.log('uso: node tools/leitor-cego.mjs prompt | salvar resposta.json | prompt-jornal | salvar-jornal resposta.json');
}
