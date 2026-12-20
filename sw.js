/* Guarda o aplicativo no aparelho para ele abrir mesmo sem internet.
   Os dados da ficha ficam no próprio aparelho (não passam por aqui). */
const VERSAO = 'mesa-jogador-v0.7.0';
const ARQUIVOS = ['./', './index.html', './app.css', './app.js', './config.js', './icons.js', './morph.js', './banco_core.js', './banco_teste.js', './banco_online.js', './banco_app.js', './manifest.webmanifest', './icone-192.png', './icone-180.png', './icone-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// primeiro tenta a internet (para pegar a versão nova); sem internet, usa o que está guardado
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSAO).then(ch => ch.put(e.request, c)).catch(() => { }); return r; }).catch(() => caches.match(e.request).then(m => m || caches.match('./index.html'))));
});
