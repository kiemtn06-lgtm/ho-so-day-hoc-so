/* Lượt phát biểu và vi phạm hôm nay, tuần này của chính em, lấy từ sổ chủ nhiệm; em tự ghi được lượt phát biểu, xung phong và điểm kiểm tra (chờ cô duyệt). Không lưu trên máy. */
var NeNep = (function () {
  var D = null, moO = false, dang = false, c = {loai: '', tiet: '', sl: 1}, xem = 'ngay', moD = false, q = {mon: '', cot: '', so: ''};
  function gui(yc, xong) {
    if (dang) return; dang = true; var luc = phien; yc.phien = phien; ve();
    goiMayChu(yc).then(function (r) {
      dang = false; if (luc !== phien) return;
      if (r.hetPhien) return raNgoai(r.loi);
      if (r.ok) { D = r; if (yc.viec === 'nvTuGhi') { moO = false; c.tiet = ''; c.sl = 1; } if (yc.viec === 'nvTuDiem') { moD = false; q = {mon: '', cot: '', so: ''}; } }
      ve(); bao(r.ok ? xong : r.loi);
    });
  }
  function oGhi() {
    if (!moO) return '<button type="button" class="nut" id="bGhi">+ Tự ghi lượt của em</button>';
    var kh = dang ? ' disabled' : '';
    return '<form id="fGhi" class="fNn"><fieldset' + kh + '><legend>Em đã</legend><div class="nnC">' + D.loai.map(function (x) { return '<button type="button" data-loai="' + esc(x.ma) + '" aria-pressed="' + (x.ma === c.loai) + '">' + esc(x.ten) + '</button>'; }).join('') + '</div>' +
      '<label for="gTiet">Tiết học</label><select id="gTiet"><option value="">Chọn tiết</option>' + D.tiet.map(function (x) { return '<option value="' + esc(x.v) + '"' + (x.v === c.tiet ? ' selected' : '') + '>' + esc(x.v + (x.mon ? ' · ' + x.mon : '')) + '</option>'; }).join('') + '</select>' +
      '<div class="nnS"><span>Số lượt</span><button type="button" data-sl="-1" aria-label="Bớt một lượt">−</button><b aria-live="polite">' + c.sl + '</b><button type="button" data-sl="1" aria-label="Thêm một lượt">+</button></div>' +
      '<p>Ghi đúng số lượt em đã làm. Cô duyệt rồi mới được tính.</p><div class="hang"><button class="nut">' + (dang ? 'Đang gửi…' : 'Gửi cô duyệt') + '</button><button type="button" class="phu" id="bThoi">Thôi</button></div></fieldset></form>';
  }
  function chon(id, nhan, dau, ds, gt) {
    return '<label for="' + id + '">' + nhan + '</label><select id="' + id + '"><option value="">' + dau + '</option>' + ds.map(function (x) { return '<option value="' + esc(x.v) + '"' + (x.v === gt ? ' selected' : '') + (x.co ? ' disabled' : '') + '>' + esc(x.ten + (x.co ? ' · đã có điểm' : '')) + '</option>'; }).join('') + '</select>';
  }
  function oDiem() {
    var TT = {cho: 'Chờ cô duyệt', hl: 'Cô đã duyệt', huy: 'Cô không nhận điểm này', kn: 'Cô đang xem lại'};
    var h = '<section class="nnO"><h3>Điểm của em</h3>' + (D.diem.length ? '<ul>' + D.diem.map(function (x) { return '<li><span>' + esc(x.mon) + ' · ' + esc(x.tenCot) + ' · <strong>' + esc(String(x.so).replace('.', ',')) + ' điểm</strong><small>' + esc(TT[x.tt] || '') + (x.ngay === D.nay ? '' : ' · nhập ngày ' + ngayVN(x.ngay)) + '</small></span>' + (x.tt === 'cho' ? '<button type="button" class="phu" data-rut="' + esc(x.id) + '"' + (dang ? ' disabled' : '') + '>Rút lại</button>' : '') + '</li>'; }).join('') + '</ul>' : '');
    if (!D.mon.length) return h + '<p>Cô chưa tạo môn học trong sổ nên em chưa nhập điểm được.</p></section>';
    if (!moD) return h + (D.diem.length ? '' : '<p>Có điểm kiểm tra mới thì em nhập ở đây để cô duyệt.</p>') + '<button type="button" class="nut" id="bDiem">+ Tự nhập điểm</button></section>';
    var m = D.mon.filter(function (x) { return x.id === q.mon; })[0];
    return h + '<form id="fDiem" class="fNn"><fieldset' + (dang ? ' disabled' : '') + '>' + chon('gMon', 'Môn học', 'Chọn môn', D.mon.map(function (x) { return {v: x.id, ten: x.ten}; }), q.mon) + chon('gCot', 'Cột điểm', m ? 'Chọn cột' : 'Chọn môn trước', m ? m.cot : [], q.cot) +
      '<label for="gSo">Số điểm</label><input id="gSo" inputmode="decimal" autocomplete="off" maxlength="5" placeholder="Ví dụ 8,5" value="' + esc(q.so) + '"><p>Nhập đúng điểm thầy cô đã trả. Cô duyệt rồi điểm mới vào sổ.</p><div class="hang"><button class="nut">' + (dang ? 'Đang gửi…' : 'Gửi cô duyệt') + '</button><button type="button" class="phu" id="bThoiD">Thôi</button></div></fieldset></form></section>';
  }
  function guiDiem(e) {
    e.preventDefault(); var s = q.so.trim().replace(',', '.'), loi = !q.mon ? ['gMon', 'Em chọn môn học nhé.'] : !q.cot ? ['gCot', 'Em chọn cột điểm nhé.'] : !/^\d{1,2}(\.\d{1,2})?$/.test(s) || Number(s) > 10 ? ['gSo', 'Điểm phải từ 0 đến 10, ví dụ 8 hoặc 8,5.'] : null;
    if (loi) { bao(loi[1]); $(loi[0]).focus(); return; }
    gui({viec: 'nvTuDiem', mon: q.mon, cot: q.cot, so: s}, 'Đã gửi điểm, chờ cô duyệt.');
  }
  function bam(e) {
    var b = e.target.closest('button'); if (!b || dang) return;
    if (b.dataset.xem) { xem = b.dataset.xem; ve(); document.querySelector('[data-xem="' + xem + '"]').focus(); }
    else if (b.id === 'bGhi') { moO = true; c.loai = c.loai || (D.loai[0] || {}).ma || ''; ve(); }
    else if (b.id === 'bDiem') { moD = true; ve(); $('gMon').focus(); }
    else if (b.id === 'bThoiD') { moD = false; ve(); }
    else if (b.id === 'bThoi') { moO = false; ve(); }
    else if (b.dataset.loai) { c.loai = b.dataset.loai; ve(); var x = document.querySelector('[data-loai="' + c.loai + '"]'); if (x) x.focus(); }
    else if (b.dataset.sl) { c.sl = Math.max(1, Math.min(D.slMax, c.sl + Number(b.dataset.sl))); ve(); document.querySelector('[data-sl="' + b.dataset.sl + '"]').focus(); }
    else if (b.dataset.rut) gui({viec: 'nvTuXoa', id: b.dataset.rut}, 'Đã rút lại.');
  }
  function mo() {
    if (!D) $('nn').innerHTML = '<div class="trong">Đang tải…</div>';
    var luc = phien;
    return goiMayChu({viec: 'nvHomNay', phien: phien}).then(function (r) {
      if (luc !== phien) return;
      if (r.hetPhien) return raNgoai(r.loi);
      if (r.ok) { if (dang) return; D = r; ve(); } else if (D) bao('Chưa cập nhật được. ' + r.loi); else $('nn').innerHTML = '<div class="trong">' + esc(r.loi) + '</div>';
    });
  }
  function dong(x, vp) {
    return '<li><span>' + esc(x.ten) + (x.tiet ? '<small>' + esc(x.tiet) + '</small>' : '') + (x.xemLai ? '<small>Cô đang xem lại</small>' : '') + '</span>' + (vp && x.sl < 2 ? '' : '<b>' + x.sl + (vp ? ' lần' : ' lượt') + '</b>') + '</li>';
  }
  function chonXem() {
    return '<div class="nnC nnX">' + [['ngay', 'Hôm nay'], ['tuan', 'Tuần này']].map(function (x) { return '<button type="button" data-xem="' + x[0] + '" aria-pressed="' + (x[0] === xem) + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function cong(ds) { return ds.reduce(function (n, x) { return n + x.sl; }, 0); }
  function caTuan() {
    var ds = D.tuan || [], pb = 0, vp = 0;
    ds.forEach(function (o) { pb += cong(o.phatBieu); vp += o.viPham.length; });
    return '<h2>' + (D.soTuan ? 'Tuần ' + D.soTuan + ', ' : '') + ngayVN(D.dauTuan || D.nay) + ' – ' + ngayVN(D.nay) + '</h2>' +
      '<section class="nnO nnT"><h3>Phát biểu cả tuần <b>' + pb + ' lượt</b></h3></section>' +
      '<section class="nnO nnT' + (vp ? ' loi' : '') + '"><h3>Vi phạm cả tuần <b>' + (vp ? vp + ' lỗi' : 'Không có') + '</b></h3></section>' +
      (ds.length ? ds.map(function (o) {
        return '<section class="nnO"><h3>' + thuCua(o.ngay) + ', ' + ngayVN(o.ngay) + '</h3>' +
          (o.phatBieu.length ? '<ul>' + o.phatBieu.map(function (x) { return dong(x); }).join('') + '</ul>' : '') +
          (o.viPham.length ? '<ul class="nnL">' + o.viPham.map(function (x) { return dong(x, true); }).join('') + '</ul>' : '') +
          (o.cho ? '<p>Còn ' + o.cho + ' lượt chờ cô duyệt.</p>' : '') + '</section>';
      }).join('') : '<div class="trong">Tuần này sổ chưa ghi gì của em.</div>');
  }
  function ve() {
    var pb = D.phatBieu.reduce(function (n, x) { return n + x.sl; }, 0), vp = D.viPham;
    var cuoi = '<p class="gc">Cập nhật lúc ' + esc(D.bay.slice(11)) + '. Chỉ em xem được phần của mình.</p><button type="button" class="phu" id="bNn">Cập nhật lại</button>';
    $('nn').innerHTML = chonXem() + (xem === 'tuan' ? caTuan() : '<h2>' + thuCua(D.nay) + ', ' + ngayVN(D.nay) + '</h2>' +
      '<section class="nnO tot"><h3>Phát biểu hôm nay <b>' + pb + ' lượt</b></h3>' + (pb ? '<ul>' + D.phatBieu.map(function (x) { return dong(x); }).join('') + '</ul>' : '<p>Chưa có lượt phát biểu nào.</p>') +
      (D.tuGhi.length ? '<h4>Em tự ghi</h4><ul>' + D.tuGhi.map(function (x) { return '<li><span>' + esc(x.ten) + '<small>' + esc(x.tiet) + ' · ' + x.sl + ' lượt</small><small>' + (x.huy ? 'Cô không nhận lượt này' : 'Chờ cô duyệt') + '</small></span>' + (x.huy ? '' : '<button type="button" class="phu" data-rut="' + esc(x.id) + '"' + (dang ? ' disabled' : '') + '>Rút lại</button>') + '</li>'; }).join('') + '</ul>' : '') +
      (D.cho ? '<p>Còn ' + D.cho + ' lượt do lớp ghi, chờ cô duyệt.</p>' : '') + (D.loai.length ? oGhi() : '') + '</section>' +
      oDiem() + '<section class="nnO' + (vp.length ? ' loi' : '') + '"><h3>Vi phạm hôm nay <b>' + (vp.length ? vp.length + ' lỗi' : 'Không có') + '</b></h3>' + (vp.length ? '<ul>' + vp.map(function (x) { return dong(x, true); }).join('') + '</ul><p>Nếu thấy chưa đúng, em gặp cô để trao đổi.</p>' : '<p>Sổ chưa ghi vi phạm nào của em.</p>') + '</section>' +
      '') + cuoi;
    $('nn').onclick = bam;
    if ($('fDiem')) { $('gMon').onchange = function () { q.mon = this.value; q.cot = ''; ve(); $('gMon').focus(); }; $('gCot').onchange = function () { q.cot = this.value; }; $('gSo').oninput = function () { q.so = this.value; }; $('fDiem').onsubmit = guiDiem; }
    if ($('fGhi')) { $('gTiet').onchange = function () { c.tiet = this.value; }; $('fGhi').onsubmit = function (e) { e.preventDefault(); if (!c.tiet) { bao('Em chọn tiết học nhé.'); $('gTiet').focus(); return; } gui({viec: 'nvTuGhi', loai: c.loai, tiet: c.tiet, sl: c.sl}, 'Đã gửi, chờ cô duyệt.'); }; }
    $('bNn').onclick = function () { this.disabled = true; mo().then(function () { if ($('bNn')) $('bNn').disabled = false; }); };
  }
  return {mo: mo, dangMo: function () { return moO || moD || dang; }, lamMoi: function () { if (!moO && !moD) mo(); }, quen: function () { D = null; xem = 'ngay'; moO = moD = false; q = {mon: '', cot: '', so: ''}; dang = false; c = {loai: '', tiet: '', sl: 1}; $('nn').innerHTML = ''; }};
})();
