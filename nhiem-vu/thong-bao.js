/* Bật, tắt thông báo nhiệm vụ trên máy này. */
var ThongBao = (function () {
  var K = 'nv_hs_tb', iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var daCai = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function duoc() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function khoaByte(s) { s = atob(s.replace(/-/g, '+').replace(/_/g, '/')); var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  /* Nút nhỏ cạnh Đăng xuất. Máy chưa bật được thì bấm vào mới hiện hướng dẫn. */
  var vuong = null;
  function hien(t, chu) { vuong = t ? {t: t, chu: chu} : null; $('bTb').hidden = false; if (!vuong) $('oTb').hidden = true; else if (!$('oTb').hidden) huongDan(); }
  function huongDan() { $('tbTua').textContent = vuong.t; $('tbChu').textContent = vuong.chu; $('oTb').hidden = false; }
  function ve() {
    $('bTat').hidden = !(D && D.tb);
    if (!D || D.tb) { $('oTb').hidden = $('bTb').hidden = true; return; }
    if (!duoc()) return iphone && !daCai ? hien('Nhận thông báo trên iPhone', 'Mở trang này bằng Safari, bấm Chia sẻ, chọn “Thêm vào MH chính”. Sau đó mở ứng dụng từ màn hình chính để bật thông báo.')
      : hien('Máy này chưa nhận được thông báo', 'Em mở trang bằng Chrome, hoặc cập nhật điện thoại rồi thử lại. Nhiệm vụ vẫn xem được bình thường.');
    if (Notification.permission === 'denied') return hien('Thông báo đang bị chặn', 'Vào phần cài đặt của trình duyệt hoặc ứng dụng, cho phép thông báo cho trang này rồi mở lại.');
    hien();
  }
  function gui(ep) { return goiMayChu({viec: 'nvBatTb', phien: phien, ep: ep}).then(function (r) { if (r.hetPhien) { raNgoai(r.loi); return r; } if (r.ok) { if (ep) localStorage.setItem(K, ep); else localStorage.removeItem(K); if (D) D.tb = !!ep; ve(); } return r; }); }
  function dangKi() {
    var cu;
    return navigator.serviceWorker.ready.then(function (sw) { return Promise.all([sw, sw.pushManager.getSubscription(), goiMayChu({viec: 'nvKhoaTb', phien: phien})]); }).then(function (a) {
      if (!a[2].ok) throw new Error(a[2].loi);
      var kh = khoaByte(a[2].khoa); cu = a[1];
      var khac = cu && cu.options && cu.options.applicationServerKey && String(new Uint8Array(cu.options.applicationServerKey)) !== String(kh);
      return (khac ? cu.unsubscribe() : Promise.resolve()).then(function () { return a[0].pushManager.subscribe({userVisibleOnly: true, applicationServerKey: kh}); });
    }).then(function (s) { return gui(s.endpoint); });
  }
  $('bTb').onclick = function () {
    if (vuong) { if ($('oTb').hidden) huongDan(); else $('oTb').hidden = true; return; }
    $('bTb').disabled = true;
    Notification.requestPermission().then(function (q) { if (q !== 'granted') return null; return dangKi(); })
      .then(function (r) { if (r) bao(r.ok ? 'Đã bật thông báo' : r.loi); }, function (e) { bao('Chưa bật được thông báo. ' + (e && /[ạ-ỹ]/i.test(e.message) ? e.message : 'Em kiểm tra mạng rồi thử lại.')); })
      .then(function () { $('bTb').disabled = false; ve(); if (vuong && !$('bTb').hidden) huongDan(); });
  };
  function tat() { return duoc() ? navigator.serviceWorker.getRegistration().then(function (sw) { return sw && sw.pushManager.getSubscription(); }).then(function (s) { return s && s.unsubscribe(); }).catch(function () {}) : Promise.resolve(); }
  $('bTat').onclick = function () { gui('').then(function (r) { if (r.ok) { tat(); bao('Đã tắt thông báo trên máy này'); } else bao(r.loi); }); };
  var daXem = false;
  return {
    ve: ve,
    /* Mỗi lần trang có dữ liệu mới: việc em đã thấy trong trang thì không báo lại; địa chỉ nhận đổi thì gửi lại. */
    capNhat: function () {
      nganNho('ghi', 'phien', phien); nganNho('ghi', 'daBao', D.ds.map(function (v) { return v.id; })); ve();
      if (daXem || !duoc() || Notification.permission !== 'granted' || !localStorage.getItem(K)) return; daXem = true;
      navigator.serviceWorker.ready.then(function (sw) { return sw.pushManager.getSubscription(); }).then(function (s) { if (!s) return dangKi(); if (s.endpoint !== localStorage.getItem(K) || !D.tb) return gui(s.endpoint); }).catch(function () {});
    },
    quen: function () { daXem = false; localStorage.removeItem(K); nganNho('ghi', 'phien', ''); nganNho('ghi', 'daBao', []); tat(); }
  };
})();
