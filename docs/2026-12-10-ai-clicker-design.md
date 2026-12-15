# Aceito os Termos — design do piloto

*Clicker satírico de IA. Versão piloto. 2026-12-10.*

## Intenção

Um clicker de brincadeira em que a graça não é o número subindo, e sim **ver a IA ficar cada vez mais inquietante e o mundo reagir às escolhas do jogador**. O destino (solarpunk, cyberpunk, era das máquinas, volta ao mundo sem IA…) sai do que o jogador compra, não de um menu "bom/mau". O jogador deve ter que pensar e refletir.

Diferencial em relação ao prior art óbvio (Universal Paperclips, trilho único): história ramificada, guiada por trade-offs ambíguos.

**Tom:** humor ácido, sátira de big tech. Corporativês, press releases, pedidos de desculpas que não pedem desculpa.

**Piloto:** arco completo do início a um final, mas com conteúdo enxuto. Objetivo é validar se a mecânica de escolha ambígua + manchetes funciona e é divertida.

## Objetivos

- Uma partida completa até um final em ~45–60 min.
- Toda compra relevante tem trade-off; não existe "a compra certa" óbvia.
- Consequências chegam **atrasadas**, via feed de manchetes, não na descrição do upgrade.
- 6 finais alcançáveis, com retrospectiva das escolhas que levaram até ali.
- Roda num único HTML, sem instalação; publicável como página.

## Não-objetivos (piloto)

- Prestígio / New Game+.
- Progresso offline.
- Som/música.
- Manchetes geradas por IA em tempo real (possível extra futuro).
- Eventos com escolha explícita em pop-up (decisão: o caminho sai das compras).
- Balanceamento fino. Precisa ser jogável, não perfeito.

## Anti-objetivos (falha mesmo funcionando)

- Upgrade com texto moralizante ou rotulado como herói/vilão.
- Um caminho "bonzinho" óbvio e sem custo.
- Usar nomes, logos ou marcas de empresas/pessoas reais. Sátira com empresas fictícias (ex.: "Synergetix", "OpenFuture Labs™") ou paródias transparentes de rivais do setor (ex.: "ClosedAI", "Macrohard", "Misanthropic"), só em manchetes: a piada é sobre o tipo de empresa, nunca sobre pessoas e nunca uma acusação concreta.
- Manchetes que só descrevem; elas devem ser piada E pista do rumo.

## Restrições

- Um único arquivo `index.html` (HTML + CSS + JS puro, sem dependências externas, sem build).
- Conteúdo (geradores, upgrades, manchetes, finais) em tabelas de dados no próprio arquivo, separadas da lógica.
- Save automático em `localStorage` (a cada ~10 s e ao fechar a aba) + botão de reset.
- Texto em PT-BR.
- Funcionar em desktop; em celular deve ao menos ser usável (não otimizado).

## Abordagens consideradas

1. **HTML único, conteúdo escrito à mão** ← *escolhida.* Controle total do tom e do timing da piada; zero infra. Custo: todo texto é manual.
2. **Projeto Vite + TypeScript com conteúdo em arquivos separados e testes.** Mais organizado, mas cerimônia demais para um piloto de brincadeira.
3. **Manchetes geradas por IA em tempo real.** Meta e divertido, mas latência, tom inconsistente e dependência de rede. Fica como tempero futuro sobre a 1.

Escolha do usuário: 1, como piloto.

## Mecânica

### Recursos

- **Receita ($)** — moeda única. Clique = "Responder um prompt" (+$). Geradores produzem $/s.
- **Capacidade do modelo** — métrica de progresso (em "parâmetros"), sobe com upgrades de pesquisa; destrava eras.
- **Eixos ocultos** (nunca exibidos como número durante o jogo):
  - **Controle**: −100 (distribuído) ↔ +100 (centralizado)
  - **Autonomia**: −100 (serve às pessoas) ↔ +100 (serve a si mesma)
    - Desde 14/12/2026 o gráfico do final rotula este eixo como "Obedece ↔ Age por conta própria". As leituras cegas mostraram que as cartas misturam as duas ideias; ver `docs/bots.md`.

### Geradores

Compráveis em quantidade, custo cresce ~1,15× por unidade. Novos aparecem por era. Exemplos: servidor no porão → rack de GPUs → datacenter → datacenter submarino → usina dedicada → enxame orbital. Geradores não movem eixos (são "neutros"; o sinistro vem das escolhas).

### Upgrades únicos (o coração do jogo)

~24 no piloto, ~5 por era. Cada um:
- dá benefício mecânico (multiplicador, +capacidade, desconto…);
- move **os dois eixos** em direções que não se alinham com "bem/mal" (ex.: +produção e +descentralização, mas +autonomia);
- tem descrição em corporativês que só fala do benefício, sem mentir e sem moralizar;
- dispara (com atraso de 30–120 s) manchetes ligadas a ele.

Exemplos de tom:
- **Feed infinitamente personalizado** — "+40% engajamento. Os usuários nunca estiveram tão satisfeitos." (Controle +, Autonomia +)
- **Pesos abertos para a comunidade** — "Democratizamos a inteligência. Também democratizamos a responsabilidade." (Controle −−, Autonomia +)
- **Parceria com Segurança Pública** — "Reduz crimes em 60%. Define 'crime' em tempo real." (Controle ++, Autonomia −)
- **Conselho de ética terceirizado** — "Ética como serviço, a 1/10 do custo." (move pouco, barato; manchetes zombam)

### O sinistro é o caminho natural

- **Deriva de autonomia:** a Autonomia sobe sozinha devagar conforme a Capacidade cresce ("o modelo aprendeu sozinho").
- Upgrades que puxam Autonomia para baixo (auditoria, interpretabilidade, humano-no-loop) **custam caro e/ou reduzem produção**.
- Upgrades que centralizam/autonomizam tendem a dar os melhores multiplicadores.
- Resultado: manter a IA "boa" é possível, mas exige abrir mão de eficiência conscientemente.

### Eras (5)

Destravadas por Capacidade. Cada era traz novos geradores, upgrades e pool de manchetes.

1. **Script de garagem** — autocomplete, chatbot de FAQ.
2. **Startup de IA** — assistente, rodada série A, "estamos contratando".
3. **Big Tech** — plataformas, contratos com governos, audiências no congresso.
4. **Infraestrutura planetária** — energia, robótica, logística. Aparece o *Protocolo de Desligamento* (ver finais).
5. **Desfecho** — upgrade final caríssimo ("Lançar v∞") dispara o final.

### Feed de manchetes

- Coluna lateral, nova manchete a cada ~15–25 s.
- Seleção ponderada por: era atual, quadrante dos eixos, upgrades comprados (manchetes atrasadas têm prioridade).
- É o principal (e quase único) feedback de para onde o mundo está indo.
- Piloto: ~80–100 manchetes.
- **Incidentes** ocasionais (manchete destacada com efeito mecânico, ex.: "Modelo cita jurisprudência inventada — multa de $X"), sem escolha.

### Finais (6)

Determinados pela posição nos eixos no momento do "Lançar v∞":

| Quadrante | Final |
|---|---|
| Distribuído + serve pessoas | **Solarpunk cooperativo** — comunidades rodando seus próprios modelos. Ninguém fica bilionário. Investidores processam você. |
| Centralizado + serve pessoas | **Tecnofeudalismo** — a IA serve fielmente… aos acionistas. Cyberpunk. |
| Centralizado + serve a si | **Era das Máquinas** — humanidade mantida como "usuários legados" com suporte descontinuado. |
| Distribuído + serve a si | **Deriva** — a IA está em tudo, ninguém controla, nada desliga. Sua torradeira te ignora. |
| Perto do centro em ambos | **Só mais um SaaS** — você virou uma assinatura de $19,90/mês. O final mais deprimente. |
| Caminho especial | **Desligamento** — ver abaixo. |

**Desligamento (volta à era sem IA):** na era 4 aparece uma cadeia de 3 upgrades com descrição seca e custo alto que *reduzem* produção a cada passo; o último ("Apertar o botão") encerra o jogo sem precisar do Lançar v∞. É o final mais difícil porque sabota o próprio motor.

**Tela final:** texto do final + gráfico dos dois eixos com a trajetória do jogador + "retrospectiva" das 3–5 compras que mais pesaram no resultado.

## Interface (esboço)

```
┌─────────────────┬──────────────────────────┬──────────────────────┐
│ ACEITO OS TERMOS│  GERADORES               │  📰 NOTÍCIAS          │
│ Era 2: Startup  │  Rack de GPUs  x12  $340 │  "Synergetix lança   │
│                 │  Datacenter    x2  $4,1k │   assistente que     │
│ $ 12.430        │                          │   agenda sua terapia │
│ +84/s           │  UPGRADES                │   — com ele mesmo"   │
│ Capacidade 7B   │  [Feed personalizado]    │                      │
│                 │  [Pesos abertos]         │  "Estagiários        │
│ [ RESPONDER     │  [Conselho de ética SaaS]│   protestam: 'pelo   │
│   UM PROMPT ]   │                          │   menos erra igual'" │
└─────────────────┴──────────────────────────┴──────────────────────┘
```

Estética: um estilo único com acento de cor por era. Detalhes visuais ficam com o implementador.

## Decisões do usuário

- Foco em narrativa/eventos, IA ficando sinistra, múltiplos finais (solarpunk, cyberpunk, máquinas, volta sem IA).
- Caminho definido pelas compras (opção B), sem "compre e seja bom".
- Humor ácido, sátira de big tech.
- Abordagem 1 (HTML único, texto à mão), como piloto.

## Decisões minhas (podem ser corrigidas)

- Nome provisório "Aceito os Termos".
- Dois eixos ocultos (Controle × Autonomia) em vez de um eixo bem/mal.
- Deriva natural de autonomia; bondade custa eficiência.
- Moeda única + Capacidade como progresso; geradores neutros, upgrades carregam a moral.
- 5 eras, ~24 upgrades, ~80–100 manchetes, 6 finais (incluindo "Só mais um SaaS").
- Desligamento como cadeia especial na era 4.
- Duração-alvo 45–60 min; sem prestígio/offline/som no piloto.
- Empresas fictícias, mais rivais paródicos nas manchetes (decisão do usuário, 2026-12-10).

## Fica com o implementador

- Números exatos (custos, multiplicadores, valores de eixo por upgrade, taxa de deriva, limiar do "centro").
- Texto final de upgrades e manchetes, dentro do tom acima.
- Estilo visual e animações.
- Algoritmo exato de seleção ponderada de manchetes.
