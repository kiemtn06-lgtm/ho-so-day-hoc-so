/* Tab của tổ trưởng (cô chỉ định trong sổ): tình trạng nhiệm vụ, điểm cộng, trừ của tổ theo tuần và lối tắt sang sổ nề nếp. Không lưu trên máy. */
var To = (function () {
  var D = null, lui = 0;
  function so(x) { return String(x).replace('.', ','); }
  function mo() {
    if (!D) $('to').innerHTML = '<div class="trong">Đang tải…</div>';
    var luc = phien, l = lui;
    return goiMayChu({viec: 'nvTo', phien: phien, lui: l}).then(function (r) {
      if (luc !== phien || l !== lui) return;
      if (r.hetPhien) return raNgoai(r.loi);
      if (r.khongTo) { hien(''); bao(r.loi); return; }
      if (r.ok) { D = r; ve(); } else if (D) { bao('Chưa cập nhật được. ' + r.loi); lui = D.lui; ve(); } else $('to').innerHTML = '<div class="trong">' + esc(r.loi) + '</div>';
    });
  }
  /* Mở sổ nề nếp ngay trong ứng dụng, không gửi kèm tài khoản Google của máy: máy có nhiều tài khoản thì Google hay báo "Rất tiếc, không thể mở…". */
  function moSo(m) {
    var o = $('oSoNn'), f = o.querySelector('iframe');
    if (f) try { for (var i = 0; i < f.contentWindow.length; i++) { var w = f.contentWindow[i]; w.postMessage({soMuc: m}, '*'); for (var j = 0; j < w.length; j++) w[j].postMessage({soMuc: m}, '*'); } } catch (e) {}
    else {
      f = document.createElement('iframe'); f.title = 'Sổ nề nếp'; f.setAttribute('credentialless', ''); f.credentialless = true; f.allow = 'clipboard-write';
      f.onload = function () { $('soCho').hidden = true; }; $('soCho').hidden = false; f.src = NV_DIA_CHI + '?khung=1#' + m; o.appendChild(f);
    }
    if (o.hidden) { o.hidden = false; document.body.style.overflow = 'hidden'; history.pushState({so: 1}, ''); $('bSoDong').focus(); }
  }
  function dongSo() { if ($('oSoNn').hidden) return; $('oSoNn').hidden = true; document.body.style.overflow = ''; }
  function boSo() { dongSo(); var f = $('oSoNn').querySelector('iframe'); if (f) f.remove(); }
  $('bSoDong').onclick = function () { if (history.state && history.state.so) history.back(); else dongSo(); };
  addEventListener('popstate', dongSo);   // nút lùi của điện thoại cũng đóng sổ
  $('aSoNgoai').href = NV_DIA_CHI;
  /* Bảng nhiệm vụ của tổ: hàng là bạn, cột là việc; ✓ đã xong, ✗ hết hạn mà chưa xong, trống là còn hạn. */
  function veNv() {
    if (!D.nhom) return '';
    var DAU = {v: ['✓', 'đã xong'], x: ['✗', 'chưa xong'], '': ['', 'còn hạn'], '-': ['–', 'không giao']};
    return '<section class="nnO"><h3>Nhiệm vụ của tổ</h3>' + (D.viec.length ? '<div class="toC2"><table class="toN"><thead><tr><th>Thành viên</th>' + D.viec.map(function (v) { return '<th>' + esc(v.tieuDe) + '<small>hạn ' + ngayVN(v.han) + '</small></th>'; }).join('') + '</tr></thead><tbody>' +
      D.nhom.map(function (t, i) { return '<tr><th scope="row">' + esc(t) + '</th>' + D.viec.map(function (v) { var d = v.dau[i]; return '<td class="d' + (d === '-' ? '0' : d) + '" aria-label="' + DAU[d][1] + '">' + DAU[d][0] + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div><p>✓ đã xong, ✗ hết hạn mà chưa xong, trống là còn hạn, – là không giao.</p>' : '<p>Tuần này tổ chưa có nhiệm vụ nào.</p>') + '</section>';
  }
  function ve() {
    $('to').innerHTML = '<h2>Tổ ' + esc(D.to) + '</h2><div class="toLk"><button type="button" class="nut" data-so="ghi">Ghi vi phạm</button><button type="button" class="phu" data-so="vipham">Xem vi phạm</button></div>' +
      (String(D.to) === '5' ? '<div class="toLk"><button type="button" class="phu" data-so="noidung">Nội dung tuần: thêm, sửa công việc</button></div>' : '') +   // cô dặn 28/12/2026
      '<p class="gc">Mở sổ nề nếp. Em vào bằng mã tổ trưởng cô đã cấp.</p>' +
      '<div class="toT toTu"><button type="button" class="phu" data-lui="1" aria-label="Tuần trước">‹</button><h3>' + (D.lui ? 'Tuần ' + D.tuan : 'Tuần này') + '<small>' + ngayVN(D.tu) + ' – ' + ngayVN(D.den) + '</small></h3><button type="button" class="phu" data-lui="-1" aria-label="Tuần sau"' + (D.lui ? '' : ' disabled') + '>›</button></div>' + veNv() +
      '<section class="nnO"><h3>Điểm thi đua của tổ</h3><table class="toB"><thead><tr><th>STT</th><th>Thành viên</th><th>Điểm cộng</th><th>Điểm trừ</th></tr></thead><tbody>' + D.ds.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(x.ten) + '</td><td class="c">' + (x.cong ? '+' + so(x.cong) : '0') + '</td><td class="t">' + (x.tru ? '−' + so(x.tru) : '0') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="2">Tổng của tổ</td><td class="c">' + (D.cong ? '+' + so(D.cong) : '0') + '</td><td class="t">' + (D.tru ? '−' + so(D.tru) : '0') + '</td></tr><tr class="toC"><td colspan="2">Điểm tổng của tổ</td><td colspan="2">' + so(D.tong) + '</td></tr></tfoot></table>' +
      (D.nen ? '<p>Gồm điểm nền ' + so(D.nen) + ' × ' + D.ds.length + ' em, cộng điểm cộng, trừ điểm trừ.</p>' : '') + (D.cho ? '<p>Còn ' + D.cho + ' mục chờ cô duyệt nên chưa tính.</p>' : '') + '</section>' +
      '<p class="gc">Cập nhật lúc ' + esc(D.bay.slice(11)) + '.</p><button type="button" class="phu" id="bTo">Cập nhật lại</button>';
    $('to').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.so) return moSo(b.dataset.so); b.disabled = true; if (b.dataset.lui) lui = Math.max(0, lui + Number(b.dataset.lui)); mo().then(function () { b.disabled = false; }); };
  }
  /* to = số tổ nếu em là tổ trưởng, rỗng nếu không */
  function hien(to) { var b = document.querySelector('[data-muc="to"]'); b.hidden = !to; b.textContent = to ? 'Tổ ' + to : ''; document.querySelector('nav').classList.toggle('bon', !!to); if (!to) { D = null; $('to').innerHTML = ''; if (muc === 'to') moMuc('viec'); } }
  /* Lớp trưởng, lớp phó học tập sửa công việc trong sổ được như cô nên có thêm nút vào thẳng Nội dung tuần. */
  /* Lối tắt mở sổ ở mục Nhiệm vụ cho lớp trưởng, hai lớp phó, ĐTN; vai = tên các vai của em, rỗng thì ẩn. Vào sổ vẫn phải có mã cô cấp. */
  function lopTat(vai) {
    var o = $('oCs'); o.hidden = !(vai && vai.length); if (o.hidden) { o.innerHTML = ''; return; }
    o.innerHTML = '<h3>' + esc(vai.join(', ')) + '</h3><div class="toLk"><button type="button" class="nut" data-so="ghi">Ghi vi phạm</button><button type="button" class="phu" data-so="vipham">Xem vi phạm</button>' + (vai.some(function (v) { return v === 'Lớp trưởng' || v === 'Lớp phó học tập'; }) ? '</div><div class="toLk"><button type="button" class="phu" data-so="noidung">Nội dung tuần: thêm, sửa công việc</button>' : '') + '</div><p>Mở sổ chủ nhiệm. Em vào bằng mã ' + esc(vai.map(function (v) { return v === 'Đoàn thanh niên' ? 'ĐTN' : v.toLowerCase(); }).join(' hoặc ')) + ' cô đã cấp.</p>';
    o.onclick = function (e) { var b = e.target.closest('[data-so]'); if (b) moSo(b.dataset.so); };
  }
  return {mo: mo, hien: hien, lopTat: lopTat, dangMo: function () { return !$('oSoNn').hidden; }, quen: function () { boSo(); D = null; lui = 0; $('to').innerHTML = ''; hien(''); lopTat(null); }};
})();
