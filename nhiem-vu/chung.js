/* Trang nhiệm vụ của học sinh: hàm chung và cách gọi máy chủ (địa chỉ ở dia-chi.js). */
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
var $ = function (id) { return document.getElementById(id); };
var TT_TEN = {xong: 'Hoàn thành', chua: 'Chưa hoàn thành', tre: 'Trễ', khac: 'Khác', '': 'Chưa trả lời'};
var THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
function congNgay(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function thuCua(iso) { return THU[new Date(iso + 'T00:00:00Z').getUTCDay()]; }
function ngayVN(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
/* Tên lớp và năm học theo Cài đặt của sổ; nhớ lại trên máy để màn hình đăng nhập và lúc mất mạng cũng hiện đúng. */
function datLop(lop, nam) {
  var K = 'nv_hs_lop', x = {lop: '10A5', nam: '2026 – 2027'};
  try { var cu = JSON.parse(localStorage.getItem(K)); if (cu) x = cu; } catch (e) {}
  if (lop) x.lop = lop; if (nam) x.nam = nam;
  if (lop || nam) try { localStorage.setItem(K, JSON.stringify(x)); } catch (e) {}
  document.querySelectorAll('.cLop').forEach(function (e) { e.textContent = x.lop; }); document.querySelectorAll('.cNam').forEach(function (e) { e.textContent = x.nam; });
  document.title = 'Sổ học tập lớp ' + x.lop;
}
/* Hai nút Tuần này / Tuần sau nằm trên các tab: em chọn tuần trước rồi vào từng mục. Số tuần lấy từ sổ chủ nhiệm. */
var tuanXem = 0, tuanSo = null;
function veTuan(w, dau, dem) {
  if (w) tuanSo = {w: w, dau: dau, dem: dem === undefined && tuanSo && tuanSo.w === w ? tuanSo.dem : dem};
  $('oTuan').hidden = !tuanSo; if (!tuanSo) return;
  $('oTuan').innerHTML = '<div class="nnC">' + ['Tuần này', 'Tuần sau'].map(function (t, i) { var d = congNgay(tuanSo.dau, 7 * i);
    return '<button type="button" data-tuan="' + i + '" aria-pressed="' + (i === tuanXem) + '"><b>Tuần ' + (tuanSo.w + i) + '</b> · ' + t + '<small>' + ngayVN(d) + ' – ' + ngayVN(congNgay(d, 6)) + (i && tuanSo.dem ? ' · ' + tuanSo.dem + ' việc' : '') + '</small></button>'; }).join('') + '</div>';
}
function hanVN(han) { var g = han.slice(11, 16); return (g === '23:59' ? 'hết ngày ' : g.replace(':', ' giờ ').replace(' giờ 00', ' giờ') + ' ngày ') + ngayVN(han); }
function goiMayChu(x) {
  return fetch(self.NV_DIA_CHI, {method: 'POST', body: JSON.stringify(x), redirect: 'follow', cache: 'no-store'}).then(function (r) { return r.json(); })
    .catch(function () { return {ok: false, matMang: true, loi: 'Chưa nối được máy chủ. Kiểm tra mạng rồi thử lại.'}; });
}
/* Ngăn nhớ dùng chung giữa trang và sw.js: phiên đăng nhập và các việc đã báo trên máy này. */
function nganNho(lam, khoa, gt) {
  return new Promise(function (ok) {
    if (!self.indexedDB) return ok(null);
    var m = indexedDB.open('nv_hs', 1); m.onupgradeneeded = function () { m.result.createObjectStore('n'); }; m.onerror = function () { ok(null); };
    m.onsuccess = function () { var db = m.result, t = db.transaction('n', lam === 'doc' ? 'readonly' : 'readwrite'), s = t.objectStore('n'), y = lam === 'doc' ? s.get(khoa) : s.put(gt, khoa);
      t.oncomplete = function () { db.close(); ok(y.result); }; t.onerror = t.onabort = function () { db.close(); ok(null); }; };
  });
}
/* Lời thông báo từ dữ liệu mới nhất: có việc chưa từng báo thì báo việc mới, không thì nhắc việc chưa xong. */
function loiThongBao(r, daBao) {
  if (!r || !r.ok) return {tua: 'Sổ học tập', chu: 'Cô có tin mới. Em mở ứng dụng để xem.', the: 'nv-chung'};
  var con = r.ds.filter(function (v) { return ['xong', 'tre'].indexOf(v.gv ? v.gv.tt : v.tt) < 0; }), moi = con.filter(function (v) { return v.han >= r.bay && (daBao || []).indexOf(v.id) < 0; });
  var ds = moi.length ? moi : con; if (!ds.length) return {tua: 'Sổ học tập' + (r.lop ? ' lớp ' + r.lop : ''), chu: 'Em mở ứng dụng để xem tin của cô.', the: 'nv-chung'};
  return {tua: moi.length ? (moi.length > 1 ? 'Em có ' + moi.length + ' nhiệm vụ mới' : 'Nhiệm vụ mới') : 'Cô nhắc: còn ' + con.length + ' việc chưa xong',
    chu: ds.slice(0, 3).map(function (v) { return v.tieuDe + ' (hạn ' + hanVN(v.han) + ')'; }).join('\n') + (ds.length > 3 ? '\nvà ' + (ds.length - 3) + ' việc nữa' : ''), the: 'nv-' + ds[0].id};
}
