/* Gửi kết quả luyện thêm về phòng làm bài để cộng vào ĐIỂM QUÁ TRÌNH.
   Chỉ hoạt động khi trang được mở từ nút "Luyện thêm ngoài phòng" trong phòng (địa chỉ có #phong=<địa chỉ phòng>&sid=<mã học sinh>);
   mở trang trực tiếp thì không gửi gì, trang chạy như cũ. Mã học sinh nằm sau dấu # nên không gửi kèm khi tải trang.
   Chỉ gửi tới địa chỉ phòng có trong danh sách OK. Điểm do trang tự chấm trong trình duyệt của em, phòng chỉ nhận và giữ số lớn nhất.
   Dùng:  DiemQT.gui('the', số đúng, tổng)   (mode: the | dothi | bang | keo) */
(function () {
  var OK = ['https://phong-on-tap-chuong-1-2.onrender.com', 'https://phong-lam-bai-li10.onrender.com', 'https://phong-lam-bai-li11.onrender.com', 'http://localhost:3100', 'http://127.0.0.1:3100'];
  var KEY = 'diemqt-phong', room = '', sid = '', ten = '';
  function doc(s) { var o = {}; String(s || '').replace(/^#/, '').split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) o[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); }); return o; }
  var h = doc(location.hash);
  if (h.phong && h.sid) { room = h.phong; sid = h.sid; try { sessionStorage.setItem(KEY, JSON.stringify({ phong: room, sid: sid })); } catch (e) {} }
  else { try { var r = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (r) { room = r.phong; sid = r.sid; } } catch (e) {} }
  var on = !!(room && sid && OK.indexOf(room) >= 0);
  var box = null, last = {}, tries = {};
  function pill(txt, bad) {
    if (!box) {
      box = document.createElement('div');
      box.setAttribute('role', 'status');
      box.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99999;max-width:min(92vw,360px);font:600 13px/1.4 "Be Vietnam Pro","Segoe UI",Arial,sans-serif;padding:8px 12px;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.18);background:#e8f6ec;color:#14532d;border:1px solid #86d5a4';
      var st = document.createElement('style'); st.textContent = '@media print{.diemqt-pill{display:none!important}}'; document.head.appendChild(st);
      box.className = 'diemqt-pill'; document.body.appendChild(box);
    }
    box.style.background = bad ? '#fdecec' : '#e8f6ec'; box.style.color = bad ? '#7f1d1d' : '#14532d'; box.style.borderColor = bad ? '#f2a5a5' : '#86d5a4';
    box.textContent = txt;
  }
  function who() {
    if (!on) return;
    fetch(room + '/api/qt/who?sid=' + encodeURIComponent(sid)).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (j) { ten = j.name || ''; pill('✓ Đang tính điểm quá trình cho: ' + ten); })
      .catch(function (e) { pill(e === 404 || e === 403 ? 'Chưa ghi nhận điểm: em vào lại phòng, rồi mở trang này từ nút trong phòng.' : 'Chưa nối được phòng (máy chủ đang ngủ?). Thử lại sau ít phút.', true); });
  }
  function gui(mode, right, g, nhan) {
    if (!on) return;
    right = Math.max(0, parseInt(right, 10) || 0); g = Math.max(1, parseInt(g, 10) || 1); if (right > g) right = g;
    if (!right) return;                                   // chưa đúng câu nào thì chưa tính
    var k = right + '/' + g; if (last[mode] === k) return; last[mode] = k;
    fetch(room + '/api/qt/lt', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ sid: sid, mode: mode, right: right, g: g }), keepalive: true })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        if (x.s === 200) { pill('✓ Đã ghi điểm quá trình' + (ten ? ' cho ' + ten : '') + ': ' + (nhan || mode) + ' ' + right + '/' + g); tries[mode] = 0; }
        else { delete last[mode]; pill(x.s === 403 ? 'Chưa ghi nhận điểm: em vào lại phòng, rồi mở trang này từ nút trong phòng.' : 'Chưa ghi được điểm: ' + ((x.j && x.j.error) || x.s), true); }
      })
      .catch(function () {
        delete last[mode]; tries[mode] = (tries[mode] || 0) + 1;
        pill('Chưa nối được phòng, sẽ thử lại…', true);
        if (tries[mode] <= 4) setTimeout(function () { gui(mode, right, g, nhan); }, 20000);
      });
  }
  window.DiemQT = { on: on, gui: gui };
  if (on) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', who); else who(); }
})();
