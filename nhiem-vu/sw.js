/* Lưu khung trang để mở nhanh (nhiệm vụ luôn lấy từ mạng) và hiện thông báo. Đổi tệp thì tăng VER ở đây VÀ số ?v= ở index.html (kiem_thu.js bắt lỗi nếu lệch):
   địa chỉ có số phiên bản nên máy không thể chạy khung trang mới với tệp cũ còn lưu trong máy. */
importScripts('./dia-chi.js?v=18', './chung.js?v=18');
var VER = 'nv-v18', KHUNG = ['./', './dia-chi.js?v=18', './chung.js?v=18', './tkb.js?v=18', './ne-nep.js?v=18', './to.js?v=18', './thong-bao.js?v=18', './manifest.webmanifest', './icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VER).then(function (c) { return c.addAll(KHUNG.map(function (u) { return new Request(u, {cache: 'reload'}); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf('nv-') === 0 && x !== VER; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(function (r) { if (r.ok) { var b = r.clone(); caches.open(VER).then(function (c) { c.put(e.request, b); }); } return r; }).catch(function () { return caches.match(e.request, {ignoreSearch: true}).then(function (m) { return m || Response.error(); }); }));
});
/* Tin đẩy không có nội dung: máy tự hỏi sổ bằng phiên của em. Lỗi hay chậm quá 15 giây vẫn hiện lời chung (iPhone bắt buộc phải hiện). */
self.addEventListener('push', function (e) {
  e.waitUntil(nganNho('doc', 'phien').then(function (ph) {
    var hoi = ph ? goiMayChu({viec: 'nvTai', phien: ph}) : Promise.resolve(null), het = new Promise(function (ok) { setTimeout(ok, 15000, null); });
    return Promise.all([Promise.race([hoi, het]), nganNho('doc', 'daBao')]);
  }).catch(function () { return [null, []]; }).then(function (a) {
    var t = loiThongBao(a[0], a[1]);
    var viec = [self.registration.showNotification(t.tua, {body: t.chu, tag: t.the, renotify: true, icon: './icon-192.png', badge: './icon-192.png', lang: 'vi'})];
    if (a[0] && a[0].ok) viec.push(nganNho('ghi', 'daBao', a[0].ds.map(function (v) { return v.id; })));
    viec.push(self.clients.matchAll({type: 'window'}).then(function (ds) { ds.forEach(function (c) { c.postMessage('nvMoi'); }); }));
    return Promise.all(viec);
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(function (ds) { var c = ds.find(function (x) { return x.url.indexOf(self.registration.scope) === 0; }); return c ? c.focus() : self.clients.openWindow('./'); }));
});
