/* ============================================================
   PhysiQ BF — Service Worker v1.0
   Cache-first pour offline, network-first pour l'API Anthropic
   ============================================================ */

const CACHE_NAME = 'physiq-bf-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/app.js',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800&display=swap'
];

/* -------- INSTALL : mise en cache des assets statiques -------- */
self.addEventListener('install', event => {
  console.log('[SW] Install — PhysiQ BF v1');
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(STATIC_ASSETS).catch(err => {
        console.warn('[SW] Certains assets n\'ont pas pu être mis en cache:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

/* -------- ACTIVATE : nettoyage des anciens caches -------- */
self.addEventListener('activate', event => {
  console.log('[SW] Activate — nettoyage anciens caches');
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => {
          console.log('[SW] Suppression cache obsolète:', k);
          return caches.delete(k);
        })
      )
    ).then(() => self.clients.claim())
  );
});

/* -------- FETCH : stratégie par type de requête -------- */
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  /* API Anthropic → network only (jamais en cache) */
  if (url.hostname === 'api.anthropic.com') {
    event.respondWith(fetch(request));
    return;
  }

  /* Google Fonts → cache first avec fallback network */
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(response => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          return response;
        }).catch(() => new Response('', { status: 503 }));
      })
    );
    return;
  }

  /* YouTube thumbnails → cache first */
  if (url.hostname === 'img.youtube.com') {
    event.respondWith(
      caches.match(request).then(cached => cached || fetch(request).then(response => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
        return response;
      }).catch(() => new Response('', { status: 503 })))
    );
    return;
  }

  /* Assets statiques locaux → cache first, mise à jour en arrière-plan */
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then(cached => {
        const networkFetch = fetch(request).then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          }
          return response;
        }).catch(() => null);

        return cached || networkFetch || new Response(
          '<h1>PhysiQ BF — Mode hors ligne</h1><p>Reconnecte-toi à internet pour accéder au contenu.</p>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      })
    );
    return;
  }

  /* Toute autre requête → réseau direct */
  event.respondWith(fetch(request).catch(() => new Response('', { status: 503 })));
});

/* -------- MESSAGE : forcer la mise à jour -------- */
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
