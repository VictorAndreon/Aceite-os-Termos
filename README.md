# Aceito os Termos

Clicker satírico de IA: você dirige a Synergetix de um script de garagem até a infraestrutura planetária. Compras ambíguas movem dois eixos ocultos (controle × autonomia), um jornal comenta as consequências e a partida termina em um de 6 finais.

- **Jogar:** https://victorandreon.github.io/Aceite-os-Termos/ — ou abra `index.html` direto no navegador (sem build e sem dependências).
- **Instalar e jogar offline:** é um PWA. No Chrome/Edge, use o ícone de instalar na barra de endereço; no Android, "Instalar app"; no iPhone, Compartilhar → "Adicionar à Tela de Início". Depois da primeira visita o jogo abre sem internet (`sw.js` guarda a página, as fontes de `fonts/` e os ícones de `icons/`). O save fica no `localStorage` do navegador.
- **Deploy:** todo push no `main` publica no GitHub Pages (`.github/workflows/pages.yml`), que roda os testes sem navegador e carimba o commit no cache do service worker.
- **Ícones:** gerados a partir do chip SYN do `index.html` com `node tools/icons.mjs`.
- **Testes:** `node --test` (Node 22+). Os testes de interface usam Playwright com Chromium.
- **Bots:** `node tools/bots.mjs` mostra onde cada estilo de jogador termina (só lucro, compra tudo, leitores que miram um final pelo texto das cartas e do jornal). Detalhes em `docs/bots.md`.
- **Modo debug:** abra o jogo com `?debug` no fim do endereço (ex.: `…/Aceite-os-Termos/?debug`). Cada clique vale 1 milhão de vezes mais (`?debug=50` multiplica por 50), e uma régua no canto mostra os dois eixos escondidos e em que final a partida terminaria se você lançasse agora. O debug usa um save separado, então não estraga a partida de verdade.
- **Telas e estilos:** `docs/telas.md` lista todas as telas e estados, o que o JavaScript espera do HTML e do CSS, e traz screenshots de referência. Para regenerar as imagens: `node tools/screenshots.mjs`.
- **Design e plano:** pasta `docs/`.
