// Gerado na publicação. Guarda o app inteiro no aparelho; uma versão nova entra na próxima abertura.
const PREFIXO = 'pomocity-';
const CACHE = PREFIXO + '1a4fce3fb749';
const ARQUIVOS = ["./","app.js","city-atlas-pixel.webp","cloud-config.js","cozy-meadow.png","foco.js","fonts.css","fonts/OFL-DM-Sans.txt","fonts/OFL-VT323.txt","fonts/dm-sans-latin-400-normal.woff2","fonts/dm-sans-latin-500-normal.woff2","fonts/dm-sans-latin-600-normal.woff2","fonts/dm-sans-latin-700-normal.woff2","fonts/vt323-latin-400-normal.woff2","garden-atlas.png","icone-180.png","icone-192.png","icone-512.png","instalar.css","instalar.js","manifest.webmanifest","meadow.js","neighborhood-atlas.png","pixel.css","store-config.js","streets.svg","style.css","tab-cidade.svg","tab-colecao.svg","tab-foco.svg","web.css"];
const INICIO = new URL('./', self.registration.scope).href;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' }))))));
// O endereço é dividido com outros apps: só apaga versões antigas deste.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const alvo = e.request.mode === 'navigate' ? INICIO : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(alvo, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
