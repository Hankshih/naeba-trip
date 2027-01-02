// 離線存檔。VERSION 由 npm run stamp 依內容算出來，不要手動改
const VERSION = 'naeba-345c56bffe';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/app.js',
  'js/data.js',
  'js/gestures.js',
  'js/icons.js',
  'js/logic.js',
  'js/map.js',
  'js/metro-data.js',
  'js/metro.js',
  'js/photos.js',
  'js/store.js',
  'js/ui.js',
  'js/weather.js',
  'js/views/cards.js',
  'js/views/list.js',
  'js/views/map.js',
  'js/views/metro.js',
  'js/views/move.js',
  'js/views/papers.js',
  'js/views/snow.js',
  'js/views/trip.js',
  'assets/base_osm.jpg',
  'assets/hero-list.jpg',
  'assets/hero-move.jpg',
  'assets/hero-snow.jpg',
  'assets/hero-trip.jpg',
  'assets/icon-180.png',
  'assets/icon-512.png',
  'assets/tokyo_osm.jpg',
  'assets/village_osm.jpg',
];

self.addEventListener('install', e => {
  // cache: 'reload' 直接跟伺服器要，避免存到瀏覽器裡的舊檔
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  // 同帳號的其他網頁共用快取空間，只清自己的舊版
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('naeba-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 使用者按下「更新」才換新版
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c =>
    (await c.match(request, { ignoreSearch: true }))
    || (request.mode === 'navigate' && (await c.match('index.html')))
    || fetch(request)));
});
