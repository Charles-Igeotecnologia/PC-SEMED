/**
 * Service Worker - SIGRural PWA (sw.js)
 * 
 * Garante que todos os assets estáticos do aplicativo e dependências externas 
 * (Leaflet, fontes) sejam armazenados em cache local no navegador, permitindo
 * que o aplicativo funcione sem conexão de rede (Offline-First).
 */

const CACHE_NAME = 'sigrural-cache-v18';
const MAP_CACHE_NAME = 'sigrural-map-tiles';
let autoCacheActive = true;

// Escuta mensagens da thread principal para ajustar as configurações
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SET_AUTO_CACHE') {
    autoCacheActive = event.data.value;
    console.log('[Service Worker] Auto Cache de Mapas definido para:', autoCacheActive);
  }
});

// Recursos locais e externos essenciais para o funcionamento do app
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './styles.css',
  './openlocationcode.js',
  './storage.js',
  './app.js',
  './manifest.json',
  
  // Dependências Externas (Leaflet Map)
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  
  // Biblioteca de Geração de Shapefile no Cliente (Mapbox)
  'https://unpkg.com/@mapbox/shp-write@latest/shpwrite.js',
  
  // Fontes do Google
  'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600&display=swap'
];


// Instalação do Service Worker e caching de recursos
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Fazendo cache dos assets essenciais...');
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Ativação e limpeza de caches antigos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== MAP_CACHE_NAME) {
            console.log('[Service Worker] Limpando cache antigo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Intercepção de requisições de rede (Estratégia Cache First com Network Fallback)
self.addEventListener('fetch', (event) => {
  // Verifica se a requisição é um tile de mapa
  const isMapTile = event.request.url.includes('tile.openstreetmap.org') || 
                    event.request.url.includes('mt1.google.com') || 
                    event.request.url.includes('mt0.google.com') ||
                    event.request.url.includes('google.com/vt') || 
                    event.request.url.includes('server.arcgisonline.com') || 
                    event.request.url.includes('basemaps.cartocdn.com');

  if (isMapTile) {
    event.respondWith(
      caches.open(MAP_CACHE_NAME).then((cache) => {
        return cache.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }

          // Se não estiver no cache de mapas, busca na rede
          return fetch(event.request).then((response) => {
            if (response && response.status === 200) {
              // Se o cache automático de navegação estiver ativo, salva no cache de mapas
              if (autoCacheActive) {
                const responseToCache = response.clone();
                cache.put(event.request, responseToCache);
              }
            }
            return response;
          }).catch(() => {
            // Em caso de erro na rede (offline) e sem cache, retorna nulo para o Leaflet tratar graciosamente
            return null;
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      // Se não estiver no cache, busca na rede e guarda no cache para próximas vezes (caso seja um asset estático)
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return response;
      }).catch(() => {
        // Fallback caso a rede falhe e o recurso não esteja no cache
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
