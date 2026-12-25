// Tệp sw.js được tạo bởi `node tools/build-sw.mjs`; chỉ sửa tools/sw.template.js.
const CACHE = 'manager-money-__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', (event) => {
  // Bỏ qua bộ nhớ đệm HTTP để không trộn tệp cũ với tệp mới.
  const requests = FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith('manager-money-') && name !== CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'activate') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = event.request.mode === 'navigate' ? './' : event.request;
    return (await cache.match(key)) ?? fetch(event.request);
  })());
});
