/* Thời khóa biểu lớp trên trang học sinh: lấy từ sổ của cô, chỉ xem. Lưu một bản trên máy để mất mạng vẫn xem được. */
var TKB = (function () {
  var D = null, K = 'nv_hs_tkb';
  function mo() {
    if (!D) { try { D = JSON.parse(localStorage.getItem(K)); } catch (e) {} if (D && !D.dau) D = null; }
    // Bản lưu từ tuần trước mà chưa có mạng: tuần sau của lúc đó nay là tuần này.
    if (D && congNgay(D.dau, 7) <= new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10)) D = {tenLop: D.tenLop, lop: D.sau, sau: D.sau, tuan: D.tuan + 1, dau: congNgay(D.dau, 7), sauMoi: false};
    ve(); var luc = phien;
    goiMayChu({viec: 'nvTkb', phien: phien}).then(function (r) {
      if (luc !== phien) return;
      if (r.hetPhien) return raNgoai(r.loi);
      if (!r.ok) { if (D) bao('Đang xem bản đã lưu trên máy. ' + r.loi); else $('tkb').innerHTML = '<div class="trong">' + esc(r.loi) + '</div>'; return; }
      D = {tenLop: r.tenLop, lop: r.lop, sau: r.sau, sauMoi: r.sauMoi, tuan: r.tuan, dau: r.dau}; try { localStorage.setItem(K, JSON.stringify(D)); } catch (e) {} ve();
    });
  }
  function ve() {
    if (!D) { $('tkb').innerHTML = '<div class="trong">Đang tải thời khóa biểu…</div>'; return; }
    veTuan(D.tuan, D.dau);
    var T = tuanXem ? D.sau : D.lop, dau = congNgay(D.dau, 7 * tuanXem), g = new Date(Date.now() + 7 * 36e5).getUTCDay(), hom = tuanXem ? 0 : g ? g + 1 : 8, thu = [2, 3, 4, 5, 6, 7];
    var h = '<h2>Thời khóa biểu lớp ' + esc(D.tenLop) + ', tuần ' + (D.tuan + tuanXem) + '</h2>' + (tuanXem && !D.sauMoi ? '<p class="gc tkbC">Cô chưa nhập bảng mới cho tuần sau, đây là bảng gần nhất.</p>' : '');
    if (!Object.keys(T.cells).length) { $('tkb').innerHTML = h + '<div class="trong">Cô chưa nhập thời khóa biểu lớp.</div>'; return; }
    h += '<div class="cuon" tabindex="0" role="region" aria-label="Bảng thời khóa biểu, kéo ngang để xem đủ các thứ"><table class="tkbB"><thead><tr><th scope="col">Tiết / giờ</th>' +
      thu.map(function (d) { return '<th scope="col"' + (d === hom ? ' class="hom" aria-current="date"' : '') + '>Thứ ' + d + '<small>' + ngayVN(congNgay(dau, d - 2)) + '</small>' + (d === hom ? ' <span>Hôm nay</span>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>';
    T.rows.forEach(function (r, i) {
      h += '<tr class="b-' + r.buoi + (i && T.rows[i - 1].buoi !== r.buoi ? ' ngan' : '') + '"><th scope="row"><b>' + esc(r.ten || '–') + '</b><small>' + esc(r.gio) + '</small></th>' +
        thu.map(function (d) { var x = T.cells[r.id + '|' + d];
          return '<td' + (d === hom ? ' class="hom"' : '') + '>' + (x ? '<b>' + esc(x.mon || x.lop) + '</b>' + (x.mon && x.lop ? '<small>' + esc(x.lop) + '</small>' : '') : '') + '</td>'; }).join('') + '</tr>';
    });
    h += '</tbody></table></div>' + (T.ghiChu ? '<p class="gc" style="white-space:pre-line">' + esc(T.ghiChu) + '</p>' : '');
    var cu = document.querySelector('#tkb .cuon'), x0 = cu ? cu.scrollLeft : -1;
    $('tkb').innerHTML = h;
    var c = document.querySelector('#tkb .cuon'), th = c.querySelector('thead .hom');
    c.scrollLeft = x0 >= 0 ? x0 : th ? Math.max(0, th.offsetLeft - c.querySelector('thead th').offsetWidth - 8) : 0;   // mở ra là thấy cột hôm nay
  }
  return {mo: mo, ve: ve, quen: function () { D = null; localStorage.removeItem(K); $('tkb').innerHTML = ''; }};
})();
