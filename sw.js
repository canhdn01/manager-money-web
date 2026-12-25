// Tệp sw.js được tạo bởi `node tools/build-sw.mjs`; chỉ sửa tools/sw.template.js.
const CACHE = 'manager-money-500bcf72314e';
const FILES = [
  "fonts/lexend.ttf",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "images/baby.webp",
  "images/baby_bottle.webp",
  "images/bag.webp",
  "images/bank.webp",
  "images/beer.webp",
  "images/bike.webp",
  "images/books.webp",
  "images/bread.webp",
  "images/bulb.webp",
  "images/bus.webp",
  "images/cake.webp",
  "images/car.webp",
  "images/card.webp",
  "images/cart.webp",
  "images/cat.webp",
  "images/coffee.webp",
  "images/cosmetics.webp",
  "images/dog.webp",
  "images/family.webp",
  "images/food.webp",
  "images/fruit.webp",
  "images/fuel.webp",
  "images/game.webp",
  "images/gas.webp",
  "images/gift.webp",
  "images/haircut.webp",
  "images/home.webp",
  "images/hospital.webp",
  "images/internet.webp",
  "images/jewelry.webp",
  "images/karaoke.webp",
  "images/laptop.webp",
  "images/love.webp",
  "images/meat.webp",
  "images/moped.webp",
  "images/movie.webp",
  "images/music.webp",
  "images/package.webp",
  "images/party.webp",
  "images/phone.webp",
  "images/pill.webp",
  "images/plane.webp",
  "images/plant.webp",
  "images/receipt.webp",
  "images/repair.webp",
  "images/rice.webp",
  "images/run.webp",
  "images/school.webp",
  "images/shirt.webp",
  "images/shoe.webp",
  "images/sofa.webp",
  "images/sport.webp",
  "images/star.webp",
  "images/stationery.webp",
  "images/taxi.webp",
  "images/train.webp",
  "images/travel.webp",
  "images/tv.webp",
  "images/vegetable.webp",
  "images/water.webp",
  "images/work.webp",
  "./",
  "js/data/database.js",
  "js/data/repository.js",
  "js/data/settings.js",
  "js/domain/backup.js",
  "js/domain/category.js",
  "js/domain/format.js",
  "js/domain/jar.js",
  "js/domain/period.js",
  "js/domain/stats.js",
  "js/main.js",
  "js/ui/app.js",
  "js/ui/appearance-screen.js",
  "js/ui/backup-screen.js",
  "js/ui/categories-screen.js",
  "js/ui/charts.js",
  "js/ui/components.js",
  "js/ui/edit-category-screen.js",
  "js/ui/edit-expense-screen.js",
  "js/ui/edit-jar-screen.js",
  "js/ui/expenses-screen.js",
  "js/ui/install-hint.js",
  "js/ui/intro.js",
  "js/ui/jars-screen.js",
  "js/ui/look.js",
  "js/ui/motion.js",
  "js/ui/pouch.js",
  "js/ui/root.js",
  "js/ui/settings-screen.js",
  "js/ui/stats-screen.js",
  "js/ui/top-edge.js",
  "js/updates.js",
  "js/version.js",
  "js/viewmodels/backup.js",
  "js/viewmodels/edit-category.js",
  "js/viewmodels/edit-expense.js",
  "js/viewmodels/edit-jar.js",
  "js/viewmodels/tabs.js",
  "js/viewmodels/view-model.js",
  "manifest.webmanifest",
  "styles.css",
  "vendor/preact-htm.js"
];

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
