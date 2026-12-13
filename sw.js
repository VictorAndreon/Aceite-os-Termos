// Service worker: guarda o jogo no aparelho para abrir sem internet.
// O deploy (.github/workflows/pages.yml) troca VERSION pelo commit, então cada deploy
// gera um cache novo e o antigo é apagado na ativação.
const VERSION = 'dev';
const CACHE = `aceito-os-termos-${VERSION}`;
const ASSETS = [
  './',
  'manifest.webmanifest',
  'fonts/archivo-latin.woff2',
  'fonts/newsreader-latin.woff2',
  'fonts/vt323-latin.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
];
const NETWORK_TIMEOUT = 3000;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('aceito-os-termos-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// A página: rede primeiro (pega atualização quando há internet), cache se a rede falhar ou demorar.
// Se a rede só demorou, ela continua baixando e atualiza o cache para a próxima abertura.
async function page(event) {
  const cache = await caches.open(CACHE);
  const network = fetch(event.request).then(async response => {
    if (response.ok) await cache.put('./', response.clone());
    return response;
  });
  event.waitUntil(network.catch(() => {}));
  try {
    return await Promise.race([
      network,
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT)),
    ]);
  } catch {
    // Sem cópia guardada (primeira visita), o jeito é esperar a rede.
    return (await cache.match('./')) || network;
  }
}

// O resto (fontes, ícones, manifest): cache primeiro.
async function asset(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? page(event) : asset(request));
});
