// Entrega só a rotina que a página acabou de guardar neste aparelho.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (!new URL(e.request.url).pathname.endsWith('/calendario/rotina.ics')) return;
  e.respondWith(caches.open('calendario-rk').then(c => c.match('rotina.ics')).then(r => r || new Response('Volte ao RK e tente de novo.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })));
});
