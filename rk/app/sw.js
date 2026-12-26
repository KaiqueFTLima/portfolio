// Gerado na publicação. Guarda o app inteiro no aparelho; uma versão nova entra na próxima abertura.
const PREFIXO = 'rk-';
const CACHE = PREFIXO + 'bfaaf50a7020';
const ARQUIVOS = ["./","assets/AssetManifest.bin","assets/AssetManifest.bin.json","assets/FontManifest.json","assets/fontes/roboto-400.ttf","assets/fontes/roboto-500.ttf","assets/fontes/roboto-600.ttf","assets/fontes/roboto-700.ttf","assets/fonts/MaterialIcons-Regular.otf","assets/fonts/fallback/Roboto-Regular.ttf","assets/packages/flutter_local_notifications_web/web/notifications_service_worker.js","assets/shaders/ink_sparkle.frag","assets/shaders/stretch_effect.frag","canvaskit/canvaskit.js","canvaskit/canvaskit.wasm","drift_worker.js","flutter.js","flutter_bootstrap.js","icone-180.png","icone-192.png","icone-512.png","instalar.css","instalar.js","main.dart.js","manifest.webmanifest","sqlite3.wasm"];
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
