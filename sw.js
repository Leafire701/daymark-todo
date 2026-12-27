/*
 * 日迹 DayMark · Service Worker
 * 离线应用壳。发布日期/资源更新时请同步修改 VERSION。
 */
const VERSION = '1.0.0';
const CACHE_NAME = `daymark-${VERSION}`;
const SCOPE = self.location.href.replace(/sw\.js(?:\?.*)?$/, '');
const absolute = (path) => new URL(path, SCOPE).href;

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/app.css',
  './assets/js/app.js',
  './assets/js/core.js',
  './assets/icons/icon.svg',
  './assets/icons/icon-64.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png',
].map(absolute);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('daymark-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 页面导航：在线时取最新页面；离线时回退到缓存的 index.html。
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(absolute('./index.html'), copy));
          }
          return response;
        })
        .catch(async () => {
          const fallback = (await caches.match(absolute('./index.html'))) || (await caches.match(absolute('./')));
          if (fallback) return fallback;
          return new Response('日迹暂时无法打开。请联网打开一次页面以完成离线缓存。', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }),
    );
    return;
  }

  // 静态资源：缓存优先，同时后台更新，保证下一次打开时既是离线可用又是新的。
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const fresh = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      return fresh.then((response) => response || new Response('此资源尚未缓存，请联网后再试。', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      }));
    }),
  );
});
