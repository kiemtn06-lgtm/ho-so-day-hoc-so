/* Trang đã dời sang https://ho-so-day-hoc-so.pages.dev : bỏ phần chạy ngầm và bản lưu của trang cũ. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return /^hsdh-/.test(x); }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.registration.unregister(); }));
});
