/* Xem kho câu hỏi dùng chung khi dạy: trong tab Bài tập của bài và ở trang "Kho câu hỏi" (cột trái).
   Câu lấy ĐÚNG từ kho của Tạo đề (TaoDe.api), nên câu nào Tạo đề thấy thì ở đây cũng thấy, kể cả câu của phòng làm bài sau khi mở khóa.
   Đáp án ẩn sẵn để chiếu cho lớp. "Trình chiếu": mỗi câu một màn hình; phím ← → (hoặc bút trình chiếu) chuyển câu, Enter hiện/ẩn đáp án, Esc đóng.
   Kiểm thử cùng tools/kiem_tao_de.js. */
(function () {
  "use strict";
  var MOI_TRANG = 15;
  var DANG = { tn: "Trắc nghiệm", ds: "Đúng sai", tln: "Trả lời ngắn", tl: "Tự luận" };
  var MUC = { nb: "Nhận biết", th: "Thông hiểu", vd: "Vận dụng", vdc: "Vận dụng cao" };
  var NGUON = { bai: "Bài học của hồ sơ", cd: "Chấm điểm", phong: "Phòng làm bài", nhap: "Cô nhập từ Word/PDF" };
  var K = { dang: "", muc: "", ng: "", trang: 0, an: false, lo: {}, o: "", chon: {} };
  var C = null; /* đang trình chiếu: { ds, i, hien, co } */

  function api() { return window.TaoDe && TaoDe.api; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function T(s) { return api().T(s).replace(/\n/g, "<br>"); }
  function loaiNguon(q) { return q.nguon === "Phòng làm bài" ? "phong" : /^CD-/.test(q.id) ? "cd" : /^N/.test(q.id) ? "nhap" : "bai"; }

  function chuongCua(khoi) { return api().kho().filter(function (c) { return c.khoi === String(khoi); }); }
  function baiCua(dl, ma) {
    var ds = api().kho();
    for (var i = 0; i < ds.length; i++) if (ds[i].dl === dl) for (var j = 0; j < ds[i].bai.length; j++) if (ds[i].bai[j].ma === ma) return ds[i].bai[j];
    return null;
  }
  function dem(dl, ma) { if (!api()) return 0; var b = baiCua(dl, ma); return b ? b.cau_hoi.length : 0; }
  function loc(ds) { return ds.filter(function (q) { return (!K.dang || q.dang === K.dang) && (!K.muc || q.muc === K.muc) && (!K.ng || loaiNguon(q) === K.ng); }); }

  /* ---------- một câu ---------- */
  function dapAn(q) {
    var g = "";
    if (q.dang === "tn") { g = "<b>Đáp án " + esc(q.tn.dap_an) + ".</b> " + T(q.tn.giai_thich || ""); }
    else if (q.dang === "ds") g = q.ds.y.map(function (y, j) { return "<b>" + "abcd"[j] + ") " + (y.dung ? "Đúng" : "Sai") + ".</b> " + T(String(y.giai_thich || "").replace(/^(Đúng|Sai)\s*[:.]\s*/, "")); }).join("<br>");
    else if (q.dang === "tln") g = "<b>Đáp số: " + esc(String(q.tln.dap_so).replace(".", ",")) + (q.tln.don_vi ? " " + T(q.tln.don_vi) : "") + ".</b> " + T(q.tln.cach_giai || "");
    else g = T((q.tl && q.tl.loi_giai_mau) || "Câu tự luận: chưa có lời giải mẫu.");
    if (q.giai_chung) g += "<br>" + T(q.giai_chung);
    if (q.phan_van) g += '<div class="warn">⚠ ' + esc(q.phan_van) + "</div>";
    return '<div class="ans">' + g + "</div>";
  }
  function than(q, so, hien) {
    var h = "<b>Câu " + so + ".</b> " + T(q.dang === "ds" ? ((q.ds && q.ds.dan) || q.de) : q.de);
    if ((q.hinh || []).length && !q.anh) h += ' <span class="muted">(có đồ thị ' + esc(q.hinh.join(", ")) + ": xem trong bài giảng)</span>";
    (q.bang || []).forEach(function (b) { h += '<div class="tdBang"><table>' + b.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + T(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>"; });
    api().hinhCua(q).forEach(function (u) { h += '<div class="qimg"><img loading="lazy" alt="Hình của câu ' + so + '" src="' + u + '"></div>'; });
    if (q.dang === "tn") h += '<div class="opts">' + q.tn.phuong_an.map(function (p, i) { return "<div" + (hien && "ABCD"[i] === q.tn.dap_an ? ' class="tdDung"' : "") + "><b>" + "ABCD"[i] + ".</b> " + T(p) + "</div>"; }).join("") + "</div>";
    if (q.dang === "ds") h += '<ol class="ys" type="a">' + q.ds.y.map(function (y) { return "<li>" + T(y.noi_dung) + (hien ? ' <b class="' + (y.dung ? "tdD" : "tdS") + '">' + (y.dung ? "Đúng" : "Sai") + "</b>" : "") + "</li>"; }).join("") + "</ol>";
    if (hien) h += dapAn(q);
    return h;
  }

  /* ---------- bảng câu của một bài ---------- */
  function sel(ten, val, opts) { return '<select data-kxc="' + ten + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>"; }
  function bang(dl, ma, khoi) {
    if (!api()) return '<p class="muted">Chưa nạp được kho câu hỏi.</p>';
    api().tuMo();
    if (K.o !== dl + ":" + ma) { K.o = dl + ":" + ma; K.trang = 0; K.lo = {}; K.chon = {}; K.dang = K.muc = K.ng = ""; }
    var coKhoa = /^1[012]$/.test(String(khoi)); /* khối có câu của phòng làm bài nằm trong kho khóa */
    var b = baiCua(dl, ma), h = coKhoa ? api().theKhoa() : "";
    if (!b) return h + '<p class="muted">Bài này chưa có câu trong kho' + (coKhoa && !api().daMo() ? " (câu của phòng làm bài đang khóa)" : "") + ".</p>";
    var qs = loc(b.cau_hoi), coNg = {};
    b.cau_hoi.forEach(function (q) { coNg[loaiNguon(q)] = (coNg[loaiNguon(q)] || 0) + 1; });
    var soTrang = Math.max(1, Math.ceil(qs.length / MOI_TRANG)); if (K.trang >= soTrang) K.trang = soTrang - 1;
    var daChon = Object.keys(K.chon).length;
    h += '<div class="row noprint">' + sel("dang", K.dang, [["", "Mọi dạng"]].concat(Object.keys(DANG).map(function (k) { return [k, DANG[k]]; }))) +
      sel("muc", K.muc, [["", "Mọi mức độ"]].concat(Object.keys(MUC).map(function (k) { return [k, MUC[k]]; }))) +
      sel("ng", K.ng, [["", "Mọi nguồn"]].concat(Object.keys(NGUON).filter(function (k) { return coNg[k]; }).map(function (k) { return [k, NGUON[k] + " (" + coNg[k] + ")"]; }))) +
      '<label><input type="checkbox" data-kxc="an"' + (K.an ? " checked" : "") + '> Hiện đáp án cả trang</label><span class="sp"></span>' +
      '<button class="go" data-kx="chieu"' + (qs.length ? "" : " disabled") + ">▶ Trình chiếu " + (daChon ? daChon + " câu đã chọn" : qs.length + " câu") + "</button>" +
      (daChon ? '<button data-kx="bochon">Bỏ chọn</button>' : "") + "</div>";
    h += '<p class="muted">' + qs.length + " / " + b.cau_hoi.length + " câu của bài trong kho. Tích ô bên phải để chỉ trình chiếu các câu cô chọn.</p>";
    var tu = K.trang * MOI_TRANG;
    qs.slice(tu, tu + MOI_TRANG).forEach(function (q, i) {
      var so = tu + i + 1, hien = K.an || !!K.lo[q.id];
      h += '<div class="card kxCau"><div class="row" style="margin:0 0 4px"><span class="tag">' + DANG[q.dang] + "</span>" + (q.muc ? '<span class="tag m">' + (MUC[q.muc] || esc(q.muc)) + "</span>" : "") + '<span class="tag m">' + NGUON[loaiNguon(q)] + '</span><span class="sp"></span>' +
        '<label class="noprint muted"><input type="checkbox" data-kxchon="' + esc(q.id) + '"' + (K.chon[q.id] ? " checked" : "") + "> Chọn</label></div>" + than(q, so, hien) +
        (K.an ? "" : '<div class="row noprint" style="margin:8px 0 0"><button data-kx="lo" data-id="' + esc(q.id) + '">' + (hien ? "Ẩn đáp án" : "Hiện đáp án") + "</button></div>") + "</div>";
    });
    if (soTrang > 1) h += '<div class="row noprint kxTrang"><button data-kx="trang" data-d="-1"' + (K.trang ? "" : " disabled") + ">← Trang trước</button><span>Trang " + (K.trang + 1) + " / " + soTrang + '</span><button data-kx="trang" data-d="1"' + (K.trang < soTrang - 1 ? "" : " disabled") + ">Trang sau →</button></div>";
    return h;
  }

  /* ---------- trang "Kho câu hỏi": chọn chương, bài của khối đang xem ---------- */
  var CH = { khoi: "", dl: "", ma: "" };
  function trang(khoi) {
    if (!api()) return "";
    api().tuMo();
    var ds = chuongCua(khoi), h = '<div class="head"><h2>Kho câu hỏi · Khối ' + esc(khoi) + '</h2></div><p class="muted noprint">Cùng một kho với Tạo đề kiểm tra. Chọn bài để xem và trình chiếu khi dạy; đáp án ẩn sẵn.</p>';
    if (!ds.length) return h + '<p class="muted">Khối này chưa có câu trong kho.</p>';
    var c = ds.filter(function (x) { return x.dl === CH.dl; })[0] || ds[0];
    var b = c.bai.filter(function (x) { return x.ma === CH.ma; })[0] || c.bai[0];
    CH.khoi = String(khoi); CH.dl = c.dl; CH.ma = b.ma;
    h += '<div class="row noprint">' + sel("chuong", c.dl, ds.map(function (x) { return [x.dl, x.ten.replace(/^Khối \d+ · /, "") + " (" + x.bai.reduce(function (t, y) { return t + y.cau_hoi.length; }, 0) + " câu)"]; })) +
      sel("bai", b.ma, c.bai.map(function (x) { return [x.ma, x.ten + " (" + x.cau_hoi.length + ")"]; })) + "</div>";
    return h + bang(c.dl, b.ma, khoi);
  }

  /* ---------- trình chiếu ---------- */
  function moChieu(ds) {
    if (!ds.length) return;
    C = { ds: ds, i: 0, hien: false, co: 100 };
    var o = document.getElementById("kxChieu");
    if (!o) { o = document.createElement("div"); o.id = "kxChieu"; o.className = "kxChieu"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Trình chiếu câu hỏi"); o.setAttribute("translate", "no"); document.body.appendChild(o); }
    veChieu();
    if (o.requestFullscreen) { try { var p = o.requestFullscreen(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  }
  function veChieu() {
    var o = document.getElementById("kxChieu"); if (!o || !C) return;
    var q = C.ds[C.i];
    o.innerHTML = '<div class="kxThanh"><button data-kx="lui"' + (C.i ? "" : " disabled") + ">← Câu trước</button><b>" + (C.i + 1) + " / " + C.ds.length + '</b><button data-kx="toi"' + (C.i < C.ds.length - 1 ? "" : " disabled") + ">Câu sau →</button>" +
      '<button class="go" data-kx="hien">' + (C.hien ? "Ẩn đáp án" : "Hiện đáp án") + '</button><span class="sp"></span><span class="tag m">' + DANG[q.dang] + '</span><button data-kx="nho" aria-label="Chữ nhỏ hơn">A−</button><button data-kx="to" aria-label="Chữ to hơn">A+</button><button data-kx="dong">✕ Đóng</button></div>' +
      '<div class="kxNoi" style="font-size:' + (26 * C.co / 100) + 'px">' + than(q, C.i + 1, C.hien) + "</div>";
  }
  function dong() {
    C = null;
    var o = document.getElementById("kxChieu"); if (o) o.remove();
    if (document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen(); } catch (e) {} }
  }
  function buoc(d) { var i = C.i + d; if (i >= 0 && i < C.ds.length) { C.i = i; C.hien = false; veChieu(); } }

  /* ---------- sự kiện ---------- */
  function veLai() { var y = window.scrollY; if (api()) api().ve(); window.scrollTo(0, y); }
  function dsDangXem() { var p = K.o.split(":"), b = baiCua(p[0], p[1]); return b ? b.cau_hoi : []; }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-kx]"); if (!t) return;
    var a = t.getAttribute("data-kx");
    if (a === "lo") { var id = t.getAttribute("data-id"); K.lo[id] = !K.lo[id]; veLai(); }
    else if (a === "trang") { K.trang += +t.getAttribute("data-d"); api().ve(); window.scrollTo(0, 0); }
    else if (a === "bochon") { K.chon = {}; veLai(); }
    else if (a === "chieu") { var ds = dsDangXem(), chon = ds.filter(function (q) { return K.chon[q.id]; }); moChieu(chon.length ? chon : loc(ds)); }
    else if (!C) return;
    else if (a === "toi") buoc(1);
    else if (a === "lui") buoc(-1);
    else if (a === "hien") { C.hien = !C.hien; veChieu(); }
    else if (a === "to" || a === "nho") { C.co = Math.max(60, Math.min(180, C.co + (a === "to" ? 10 : -10))); veChieu(); }
    else if (a === "dong") dong();
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t.getAttribute) return;
    var ten = t.getAttribute("data-kxc"), id = t.getAttribute("data-kxchon");
    if (id) { if (t.checked) K.chon[id] = 1; else delete K.chon[id]; veLai(); return; }
    if (!ten) return;
    if (ten === "an") K.an = t.checked;
    else if (ten === "chuong") { CH.dl = t.value; CH.ma = ""; }
    else if (ten === "bai") CH.ma = t.value;
    else { K[ten] = t.value; K.trang = 0; }
    veLai();
  });
  /* bắt ở pha capture để phím không lọt xuống trang bên dưới khi đang chiếu */
  document.addEventListener("keydown", function (e) {
    if (!C) return;
    var k = e.key;
    if (k === "Escape") dong();
    else if (k === "ArrowRight" || k === "PageDown" || k === "ArrowDown") buoc(1);
    else if (k === "ArrowLeft" || k === "PageUp" || k === "ArrowUp") buoc(-1);
    else if (k === "Enter") { C.hien = !C.hien; veChieu(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  document.addEventListener("fullscreenchange", function () { if (C && !document.fullscreenElement && C.toanManHinh) dong(); else if (C && document.fullscreenElement) C.toanManHinh = true; });

  window.KhoXem = { bang: bang, trang: trang, dem: dem, _: { than: than, loc: loc, loaiNguon: loaiNguon, K: K, chuongCua: chuongCua, baiCua: baiCua } };
})();
