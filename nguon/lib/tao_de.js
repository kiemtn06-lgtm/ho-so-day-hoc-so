/* Tạo đề kiểm tra từ ngân hàng câu hỏi của hồ sơ (nguon/data), theo số câu của các mẫu phiếu Chấm điểm tự động.
   Một đề gốc → nhiều mã đề (đảo câu, đảo phương án) → tải Word (đề, đáp án) và gửi đáp án sang Chấm điểm tự động
   (web app Apps Script ở cham-diem/config.js, việc adminSave như trang cham-diem tự lưu bài, cần mật khẩu giáo viên).
   Word: Times New Roman 11,5; công thức là Equation (LaTeX → MathML của KaTeX → OMML); hình lấy nguyên ảnh trong ngân hàng.
   Kiểm thử: node tools/kiem_tao_de.js */
(function () {
  "use strict";
  var A = null; /* { cfg, data, ve } do app.js truyền vào */
  var KEY = "hsdh_td";

  /* ---------- mẫu phiếu (đúng các phiếu trong cham-diem/mau) ---------- */
  var MAU = [
    { id: "923", ten: "Phiếu A4 9 · 2 · 3 (đề thường xuyên)", n: [9, 2, 3] },
    { id: "3686", ten: "Phiếu A4 36 · 8 · 6", n: [36, 8, 6] },
    { id: "401010", ten: "Phiếu A4 40 · 10 · 10", n: [40, 10, 10] },
    { id: "truong", ten: "Phiếu giấy của trường lớp 10 & 11 (40 · 8 · 8, 2 trang)", n: [40, 8, 8] }
  ];
  var DANG = ["tn", "ds", "tln"], TEN_PHAN = { tn: "PHẦN I", ds: "PHẦN II", tln: "PHẦN III" };
  var LOI_PHAN = {
    tn: "Câu trắc nghiệm nhiều phương án lựa chọn. Thí sinh trả lời từ câu 1 đến câu {n}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.",
    ds: "Câu trắc nghiệm đúng sai. Thí sinh trả lời từ câu 1 đến câu {n}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.",
    tln: "Câu trắc nghiệm trả lời ngắn. Thí sinh trả lời từ câu 1 đến câu {n}."
  };

  /* ---------- kết quả dò đáp án ngân hàng (26/11, 30/11/2026): mọi đáp án đã tính lại, đối chiếu hình, khớp; các câu dưới đây cần cô xem.
     Mã câu đổi (gộp câu trùng, thêm câu Word) thì sửa theo; tools/kiem_tao_de.js báo lỗi khi có mã không còn trong dữ liệu. ---------- */
  var LOAI = { /* không rút tự động */
    "10-3:B14-TN10": "chỉ có 2 phương án A, B: không hợp phiếu 4 phương án",
    "10-3:B15-W-DS2": "ý a) và ý d) dễ gây tranh luận (tiến trình thực nghiệm có đúng không khi số liệu chưa đủ kết luận): không dùng ra đề",
    "10-3:B17-TLN5": "Hình 17.6 ghi sẵn T₁ = T₁' = T₂ = T₂' nên gần như lộ đáp án: không dùng ra đề",
    "12-1:CD-tf-cap-2-4": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B1-DS-020-2; dùng bản đó (09/12/2026)",
    "12-1:CD-k12-gk1-1-tf-4": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B6-DS-020-4; dùng bản đó (09/12/2026)",
    "12-2:B9-B10-DS2": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B9-DS-020-7; dùng bản đó (09/12/2026)",
    "12-1:CD-gki13-tf1": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B2-DS-018-2; dùng bản đó (09/12/2026)",
    "12-1:CD-k12-gk1-1-tf-104-4": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B4-DS-016-3; dùng bản đó (09/12/2026)",
    "12-1:CD-gki18-tf4": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B5-DS-017-3; dùng bản đó (09/12/2026)",
    "12-2:CD-gki17-tf3": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B9-DS-017-6; dùng bản đó (09/12/2026)",
    "12-2:CD-gki19-tf3": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B9-DS-016-6; dùng bản đó (09/12/2026)",
    "12-2:CD-gki14-tf3": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B9-DS-015-6; dùng bản đó (09/12/2026)",
    "12-1:CD-k12-gk1-1-tf-103-2": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B1-DS-018-1; dùng bản đó (09/12/2026)",
    "12-2:CD-gki20-tf3": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B9-DS-019-7; dùng bản đó (09/12/2026)",
    "12-2:CD-gki16-tf3": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B9-DS-018-7; dùng bản đó (09/12/2026)",
    "12-1:CD-k12-gk1-1-tf-102-4": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B5-DS-016-4; dùng bản đó (09/12/2026)",
    "12-1:CD-gki11-tf3": "đã có bản làm lại (định tính, hình có sẵn) trong kho khóa: CK-B4-DS-015-3; dùng bản đó (09/12/2026)"
  };
  var PHAN_VAN = {};
  var DI_KEM = {}; /* câu con → câu mẹ phải in ngay trước: { "10-3:B1-TLN2": "B1-TLN1" } */

  /* ---------- tiện ích ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function km(tex) { try { return window.katex.renderToString(tex, { throwOnError: false }); } catch (e) { return esc(tex); } }
  function T(s) { return String(s == null ? "" : s).split(/(\$[^$]+\$)/).map(function (p) { return p.length > 2 && p[0] === "$" && p[p.length - 1] === "$" ? km(p.slice(1, -1)) : esc(p); }).join(""); }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function tron(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function so(x) { return String(x).replace(".", ","); }
  function boDau(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D"); }

  /* ---------- ngân hàng ---------- */
  /* kho = dữ liệu bài học của hồ sơ (nguon/data/k*.js) + ngân hàng lấy từ Chấm điểm (nguon/data/ngan_hang.js, HSDH_NH),
     gộp theo khối → chương → bài. Dựng một lần: KHO = [{ dl, ten, bai:[{ma,ten,cau_hoi}] }], IDX["dl:id"] = câu */
  var KHO = null, IDX = {};
  function NH() { return window.HSDH_NH || { chuong: {}, anh: {} }; }
  function dungKho() {
    KHO = []; IDX = {};
    var cfg = A.cfg, nh = NH().chuong, tep = (window.HSDH_NHAP || { chuong: {} }).chuong, mo = window.HSDH_MO || { chuong: {}, nhomThem: {} };
    Object.keys(cfg.khoi).forEach(function (k) {
      cfg.khoi[k].chuong.forEach(function (ch, i) {
        var d = ch.duLieu && A.data[ch.duLieu], dl = ch.duLieu, them = null, nhap = null;
        for (var x in nh) if (nh[x].khoi === k && nh[x].chuong === ch.ten) { them = nh[x]; if (!dl) dl = x; }
        nhap = tep[k + "|" + ch.ten] || null; /* câu cô nhập từ Word/PDF (nhap_de.js) */
        var kin = null; for (var y in mo.chuong) if (mo.chuong[y].khoi === k && mo.chuong[y].chuong === ch.ten) { kin = mo.chuong[y]; if (!dl) dl = y; } /* câu của phòng làm bài, đã mở khóa */
        if (!d && !them && !nhap && !kin) return;
        if (!dl) dl = k + "-" + (i + 1);
        var bai = [], theo = {};
        function gop(b) { var o = theo[b.ma]; if (!o) { o = theo[b.ma] = { ma: b.ma, ten: b.ten, cau_hoi: [] }; bai.push(o); } o.cau_hoi = o.cau_hoi.concat(b.cau_hoi || []); }
        if (d) d.bai.forEach(gop);
        if (them) them.bai.forEach(gop);
        if (nhap) nhap.bai.forEach(gop);
        if (kin) kin.bai.forEach(gop);
        bai.sort(function (a, b) { return (parseInt(a.ma.slice(1), 10) || 0) - (parseInt(b.ma.slice(1), 10) || 0); });
        bai.forEach(function (b) { b.cau_hoi.forEach(function (q) { IDX[dl + ":" + q.id] = q; }); });
        KHO.push({ dl: dl, khoi: k, ten: "Khối " + k + " · Chương " + (i + 1) + ". " + ch.ten, bai: bai });
      });
    });
    /* câu công khai gần giống câu trong kho khóa: cùng nhóm, để một đề không rút cả hai (nhóm cũ của câu công khai đổi theo) */
    var doiTen = {};
    Object.keys(mo.nhomThem || {}).forEach(function (k) { var q = IDX[k]; if (!q) return; if (q.nhom && q.nhom !== mo.nhomThem[k]) doiTen[q.nhom] = mo.nhomThem[k]; q.nhom = mo.nhomThem[k]; });
    Object.keys(IDX).forEach(function (k) { var q = IDX[k]; if (q.nhom && doiTen[q.nhom]) q.nhom = doiTen[q.nhom]; });
  }
  function diKem(k) { var q = IDX[k]; return DI_KEM[k] || (q && q.di_kem) || ""; } /* câu con -> mã câu mẹ phải in ngay trước */
  function nguon() { if (!KHO) dungKho(); return KHO; }
  function khoCua(dl) { var ds = nguon(); for (var i = 0; i < ds.length; i++) if (ds[i].dl === dl) return ds[i]; return null; }
  function cau(k) { if (!KHO) dungKho(); return IDX[k] || null; } /* k = "10-3:B13-TN1" */
  /* hình: dữ liệu bài học nhúng sẵn (data:), ngân hàng Chấm điểm là tệp riêng ngan-hang/hinh/... */
  function anhCua(q) { if (!q || !q.anh) return ""; for (var m in A.data) if (A.data[m].anh && A.data[m].anh[q.anh]) return A.data[m].anh[q.anh]; return NH().anh[q.anh] || ((window.HSDH_NHAP || {}).anh || {})[q.anh] || anhMo(q); }
  function hinhCua(q) { /* mọi hình của câu, theo thứ tự */
    var ds = []; if (anhCua(q)) ds.push(anhCua(q));
    ((q && q.anhThem) || []).forEach(function (m) { var u = anhCua({ anh: m }); if (u) ds.push(u); });
    return ds;
  }
  function anhMo(q) { return ((window.HSDH_MO || {}).anh || {})[q.anh] || ""; }
  function dapSo(q) { return so(q.tln.dap_so); }
  function pvCua(k) { return PHAN_VAN[k] || (cau(k) || {}).phan_van || ""; }
  /* câu có in được lên phiếu không */
  function hopLe(dl, q) {
    var k = dl + ":" + q.id;
    if (DANG.indexOf(q.dang) < 0) return "tự luận";
    if (LOAI[k]) return LOAI[k];
    if (q.loai) return q.loai;
    if (!q.da_soat_hinh && /hình|đồ thị/i.test(q.de + " " + (q.ds ? q.ds.dan : "")) && !anhCua(q) && !/\(SGK tr\. \d+, Hình/i.test(q.de)) return "nói tới hình nhưng ngân hàng không có hình";
    if ((q.hinh || []).length && !anhCua(q)) return "thiếu hình " + q.hinh.join(", ");
    if (q.dang === "tn" && (!q.tn || q.tn.phuong_an.length !== 4 || "ABCD".indexOf(q.tn.dap_an) < 0)) return "không đủ 4 phương án";
    if (q.dang === "ds" && (!q.ds || q.ds.y.length !== 4)) return "không đủ 4 ý";
    if (q.dang === "tln" && dapSo(q).length > 4) return "đáp số dài quá 4 ô của phiếu";
    return "";
  }
  /* các nhóm câu rút được, theo bài: [{ bai, dang, ks:[k...] }] (câu kèm câu mẹ thành một nhóm 2 câu) */
  function nhomCau(chon) {
    var out = [];
    nguon().forEach(function (c) {
      c.bai.forEach(function (b) {
        if (!chon[c.dl + ":" + b.ma]) return;
        var me = {};
        b.cau_hoi.forEach(function (q) { var k = c.dl + ":" + q.id, m = diKem(k); if (m) me[c.dl + ":" + m] = k; });
        b.cau_hoi.forEach(function (q) {
          var k = c.dl + ":" + q.id;
          if (hopLe(c.dl, q) || me[k]) return;
          if (diKem(k)) { var km_ = c.dl + ":" + diKem(k), qm = cau(km_); if (!qm || hopLe(c.dl, qm)) return; out.push({ bai: c.dl + ":" + b.ma, dang: q.dang, ks: [km_, k] }); return; }
          out.push({ bai: c.dl + ":" + b.ma, dang: q.dang, ks: [k] });
        });
      });
    });
    return out;
  }
  /* số câu rút được tối đa: câu gần giống nhau (cùng q.nhom) chỉ tính một */
  function demCo(chon) {
    var n = { tn: 0, ds: 0, tln: 0 }, da = {};
    nhomCau(chon).forEach(function (g) {
      var nh = g.ks.map(function (k) { return (cau(k) || {}).nhom; }).filter(Boolean);
      if (nh.some(function (x) { return da[x]; })) return;
      nh.forEach(function (x) { da[x] = 1; }); n[g.dang] += g.ks.length;
    });
    return n;
  }

  /* rút câu: chia đều cho các bài đã chọn (lần lượt từng bài), mỗi bài xáo ngẫu nhiên */
  function rut(dang, can, chon, r, bo, daNhom) {
    var theoBai = {}, thuTu = [];
    nhomCau(chon).forEach(function (g) { if (g.dang !== dang || g.ks.some(function (k) { return bo[k]; })) return; if (!theoBai[g.bai]) { theoBai[g.bai] = []; thuTu.push(g.bai); } theoBai[g.bai].push(g); });
    thuTu.forEach(function (b) { theoBai[b] = tron(theoBai[b], r); });
    var lay = [], n = 0, conLai = true; daNhom = daNhom || {};
    /* câu gần giống nhau (cùng q.nhom): mỗi đề chỉ một câu */
    function nhomCua(g) { return g.ks.map(function (k) { return (cau(k) || {}).nhom; }).filter(Boolean); }
    while (n < can && conLai) {
      conLai = false;
      for (var i = 0; i < thuTu.length && n < can; i++) {
        var ds = theoBai[thuTu[i]]; if (!ds.length) continue; conLai = true;
        var j = 0; while (j < ds.length && (n + ds[j].ks.length > can || nhomCua(ds[j]).some(function (x) { return daNhom[x]; }))) j++;
        if (j === ds.length) { ds.length = 0; continue; }
        var g = ds.splice(j, 1)[0]; lay.push(g); n += g.ks.length; nhomCua(g).forEach(function (x) { daNhom[x] = 1; });
      }
    }
    /* giữ thứ tự theo bài trong đề gốc */
    lay.sort(function (a, b) { return thuTu.indexOf(a.bai) - thuTu.indexOf(b.bai); });
    return lay.map(function (g) { return g.ks; });
  }

  /* phương án có nhắc tới phương án khác thì không đảo */
  function daoPA(q) { return !q.tn.phuong_an.some(function (p) { return /(^|\s)(cả|tất cả|không có)\b|phương án|đáp án|\b[A-D]\s*(và|,|hoặc)\s*[A-D]\b|^\s*[A-D]\s*$|^\s*hình\s+[A-D1-4]\s*\.?\s*$/i.test(p); }); }

  /* các mã đề: đảo thứ tự nhóm câu trong mỗi phần, đảo phương án trắc nghiệm */
  function lamMa(de) {
    var ma = {}, goc = +de.maDau || 101;
    for (var m = 0; m < de.soMa; m++) {
      var r = rng(de.hat * 131 + m * 7919 + 17), code = String(goc + m), x = {};
      DANG.forEach(function (d) {
        var nh = de.cau[d] || [], giu = m === 0 && de.giuMa1, th = giu ? nh.slice() : tron(nh, r), ds = [];
        th.forEach(function (ks) { ks.forEach(function (k) { ds.push({ k: k }); }); });
        if (d === "tn") {
          /* đáp án đúng rải đều A, B, C, D: mỗi câu đảo được nhận một chữ đích từ dãy ABCD lặp lại đã xáo */
          var dao = ds.filter(function (it) { return de.daoPA && !giu && daoPA(cau(it.k)); }), dich = [];
          for (var i = 0; i < dao.length; i++) dich.push(i % 4);
          dich = tron(dich, r);
          ds.forEach(function (it) {
            var q = cau(it.k), j = dao.indexOf(it);
            if (j < 0) { it.pa = [0, 1, 2, 3]; return; }
            var dung = "ABCD".indexOf(q.tn.dap_an), khac = tron([0, 1, 2, 3].filter(function (v) { return v !== dung; }), r), pa = [];
            for (var p = 0; p < 4; p++) pa.push(p === dich[j] ? dung : khac.shift());
            it.pa = pa;
          });
        }
        x[d] = ds;
      });
      ma[code] = x;
    }
    return ma;
  }
  function dapAnMa(x) { /* { tn:"ABCD..", ds:[["D","S",..]], tln:["2,5",..] } */
    return {
      tn: x.tn.map(function (it) { var q = cau(it.k); return "ABCD"[it.pa.indexOf("ABCD".indexOf(q.tn.dap_an))]; }),
      ds: x.ds.map(function (it) { return cau(it.k).ds.y.map(function (y) { return y.dung ? "D" : "S"; }); }),
      tln: x.tln.map(function (it) { return dapSo(cau(it.k)); })
    };
  }

  /* ---------- trạng thái ---------- */
  var S = { ten: "", mau: "923", n: { tn: 9, ds: 2, tln: 3 }, chon: {}, soMa: 4, maDau: 101, daoPA: true, giuMa1: false, de: null };
  try { var o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o) for (var kk in S) if (o[kk] != null) S[kk] = o[kk]; } catch (e) {}
  function luu() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var thongBao = "";

  function taoDe() {
    var hat = Math.floor(Math.random() * 1e9), r = rng(hat), cauDe = {}, bo = {}, thieu = [];
    var co = demCo(S.chon), daNhom = {};
    DANG.forEach(function (d) {
      cauDe[d] = rut(d, S.n[d], S.chon, r, bo, daNhom);
      var n = cauDe[d].reduce(function (t, ks) { return t + ks.length; }, 0);
      if (n < S.n[d]) thieu.push(TEN_PHAN[d] + ": cần " + S.n[d] + " câu, ngân hàng của các bài đã chọn chỉ có " + co[d]);
    });
    S.de = { ten: S.ten, hat: hat, cau: cauDe, soMa: S.soMa, maDau: S.maDau, daoPA: S.daoPA, giuMa1: S.giuMa1, luc: new Date().toLocaleString("vi-VN") };
    luu();
    thongBao = thieu.length ? "Chưa đủ câu: " + thieu.join("; ") + ". Cô chọn thêm bài hoặc giảm số câu." : "Đã tạo đề. Cô xem lại từng câu bên dưới, bấm \"Đổi câu\" nếu muốn thay.";
  }
  function doiCau(d, i) {
    var de = S.de, cu = de.cau[d][i], dung = {}, nhom = {};
    DANG.forEach(function (x) { de.cau[x].forEach(function (ks, j) { ks.forEach(function (k) { dung[k] = 1; if (!(x === d && j === i) && (cau(k) || {}).nhom) nhom[cau(k).nhom] = 1; }); }); });
    var bai = cu[0].replace(/-[A-Z]+\d+$/, ""), cung = [], khac = [];
    nhomCau(S.chon).forEach(function (g) {
      if (g.dang !== d || g.ks.length !== cu.length || g.ks.some(function (k) { return dung[k] || nhom[(cau(k) || {}).nhom]; })) return;
      (g.ks[0].replace(/-[A-Z]+\d+$/, "") === bai ? cung : khac).push(g.ks);
    });
    var ds = cung.length ? cung : khac;
    if (!ds.length) { thongBao = "Không còn câu nào khác cùng dạng để đổi."; return; }
    de.cau[d][i] = ds[Math.floor(Math.random() * ds.length)]; luu();
    thongBao = "Đã đổi câu.";
  }

  /* ---------- giao diện ---------- */
  function html() {
    var ng = nguon(), co = demCo(S.chon);
    var h = '<div class="head"><h2>Tạo đề kiểm tra</h2></div>' +
      '<p class="muted noprint">Rút câu từ ngân hàng của hồ sơ theo số câu của mẫu phiếu, trộn nhiều mã đề, tải Word (đề và đáp án) để in, gửi đáp án sang <b>Chấm điểm tự động</b> để học sinh tô phiếu rồi chụp chấm. Câu tự luận và câu thiếu hình không được rút.</p>';
    h += theKhoa();
    if (window.NhapDe) h += NhapDe.html();
    h += '<div class="card"><div class="tdLuoi">' +
      '<label>Tên bài kiểm tra<input id="tdTen" value="' + esc(S.ten) + '" placeholder="VD: KT thường xuyên Chương 3 - 10A5"></label>' +
      '<label>Mẫu phiếu<select id="tdMau">' + MAU.map(function (m) { return '<option value="' + m.id + '"' + (m.id === S.mau ? " selected" : "") + ">" + esc(m.ten) + "</option>"; }).join("") + "</select></label>" +
      DANG.map(function (d, i) { var cap = mau().n[i]; return '<label>' + TEN_PHAN[d] + " (" + ["Nhiều lựa chọn", "Đúng/Sai", "Trả lời ngắn"][i] + ')<span class="tdSo"><input type="number" min="0" max="' + cap + '" data-tdn="' + d + '" value="' + S.n[d] + '"> / ' + cap + ' câu · ngân hàng có <b' + (co[d] < S.n[d] ? ' class="tdThieu"' : "") + ">" + co[d] + "</b></span></label>"; }).join("") +
      '<label>Số mã đề<input id="tdSoMa" type="number" min="1" max="24" value="' + S.soMa + '"></label>' +
      '<label>Mã đề đầu tiên<input id="tdMaDau" type="number" min="100" max="9990" value="' + S.maDau + '"></label>' +
      "</div>" +
      '<label class="tdChk"><input type="checkbox" id="tdDaoPA"' + (S.daoPA ? " checked" : "") + "> Đảo thứ tự phương án A, B, C, D (câu có phương án nhắc tới phương án khác thì giữ nguyên)</label>" +
      '<label class="tdChk"><input type="checkbox" id="tdGiu"' + (S.giuMa1 ? " checked" : "") + "> Mã đề đầu giữ đúng thứ tự đề gốc</label></div>";
    h += '<div class="card"><b>Lấy câu từ các bài</b> <span class="muted">(chia đều câu cho các bài đã chọn)</span>';
    ng.forEach(function (c) {
      var tat = c.bai.every(function (b) { return S.chon[c.dl + ":" + b.ma]; });
      h += '<div class="tdCh"><label class="tdChk"><input type="checkbox" data-tdch="' + c.dl + '"' + (tat ? " checked" : "") + "> <b>" + esc(c.ten) + "</b></label><div class=\"tdBai\">" +
        c.bai.map(function (b) {
          var k = c.dl + ":" + b.ma, n = { tn: 0, ds: 0, tln: 0 };
          b.cau_hoi.forEach(function (q) { if (!hopLe(c.dl, q)) n[q.dang]++; });
          return '<label class="tdChk"><input type="checkbox" data-tdbai="' + k + '"' + (S.chon[k] ? " checked" : "") + "> <span>" + esc(b.ten) + ' <span class="muted">(' + n.tn + " · " + n.ds + " · " + n.tln + ")</span></span></label>";
        }).join("") + "</div></div>";
    });
    h += '<div class="muted">Số trong ngoặc: số câu nhiều lựa chọn · đúng/sai · trả lời ngắn dùng được của bài. Gồm câu hỏi bài học của hồ sơ và câu lấy từ các bài của Chấm điểm tự động (gõ lại, xếp theo bài).</div></div>';
    h += '<div class="row"><button class="go" data-td="tao">' + (S.de ? "Tạo lại đề (rút câu mới)" : "Tạo đề") + '</button><span id="tdMsg" class="muted" role="status">' + esc(thongBao) + "</span></div>";
    /* đề đang lưu có câu không còn trong ngân hàng (câu cô nhập đã xóa, hoặc chưa nạp xong) thì chưa hiện */
    if (S.de && DANG.every(function (d) { return S.de.cau[d].every(function (g) { return g.every(cau); }); })) h += xemDe();
    else if (S.de) h += '<p class="warn">Đề đã lưu có câu chưa nạp được. Nếu đề có câu của phòng làm bài, cô bấm "Mở khóa" ở trên; nếu không, cô bấm "Tạo lại đề".</p>';
    return h;
  }
  function mau() { for (var i = 0; i < MAU.length; i++) if (MAU[i].id === S.mau) return MAU[i]; return MAU[0]; }
  function xemDe() {
    var de = S.de, ma = lamMa(de), codes = Object.keys(ma), pv = [];
    var h = '<div class="card"><div class="row" style="margin:0 0 6px"><b>' + esc(de.ten || "(chưa đặt tên)") + "</b><span class=\"muted\">tạo lúc " + esc(de.luc) + " · " + codes.length + " mã đề: " + codes.join(", ") + "</span></div>" +
      '<div class="row" style="margin:0"><button class="go" data-td="word">⬇ Tải đề Word</button><button data-td="wordDA">⬇ Tải đáp án Word</button><button data-td="gui">Gửi đáp án sang Chấm điểm tự động</button><button data-td="phong" title="Tệp mã câu (không có đáp án) để dựng phòng làm bài trên máy">⬇ Danh sách câu cho phòng làm bài</button><span id="tdMsg2" class="muted" role="status"></span></div></div>';
    DANG.forEach(function (d) {
      var ks = []; de.cau[d].forEach(function (g) { ks = ks.concat(g); });
      if (!ks.length) return;
      h += "<h3>" + TEN_PHAN[d] + " · " + ks.length + " câu (đề gốc)</h3>";
      var n = 0;
      de.cau[d].forEach(function (g, gi) {
        g.forEach(function (k, j) {
          n++; var q = cau(k), dl = k.split(":")[0], note = pvCua(k);
          if (note) pv.push({ k: k, n: n, d: d, note: note });
          h += '<div class="card tdCau' + (note ? " tdPV" : "") + '"><div class="row" style="margin:0 0 4px"><b>Câu ' + n + ".</b><span class=\"tag m\">" + esc(q.id) + "</span>" + (/^CD-/.test(q.id) ? '<span class="tag m">Chấm điểm</span>' : "") + (note ? '<span class="tag tdTagPV">⚠ cần xem lại</span>' : "") + '<span class="sp"></span>' + (j === 0 ? '<button class="link noprint" data-td="doi" data-d="' + d + '" data-i="' + gi + '">Đổi câu</button>' : "") + "</div>";
          h += T(q.dang === "ds" ? (q.ds.dan || q.de) : q.de).replace(/\n/g, "<br>");
          (q.bang || []).forEach(function (b) { h += '<div class="tdBang"><table>' + b.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + T(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>"; });
          hinhCua(q).forEach(function (u) { h += '<div class="qimg"><img alt="Hình câu ' + n + '" src="' + u + '"></div>'; });
          if (d === "tn") h += '<div class="opts">' + q.tn.phuong_an.map(function (p, i) { var dung = "ABCD"[i] === q.tn.dap_an; return '<div' + (dung ? ' class="tdDung"' : "") + "><b>" + "ABCD"[i] + ".</b> " + T(p) + "</div>"; }).join("") + "</div>";
          if (d === "ds") h += '<ol class="ys" type="a">' + q.ds.y.map(function (y) { return "<li>" + T(y.noi_dung) + ' <b class="' + (y.dung ? "tdD" : "tdS") + '">' + (y.dung ? "Đúng" : "Sai") + "</b></li>"; }).join("") + "</ol>";
          if (d === "tln") h += '<div class="tdDung">Đáp số: <b>' + esc(dapSo(q)) + "</b> " + esc(q.tln.don_vi || "") + "</div>";
          var gt = d === "tn" ? q.tn.giai_thich : d === "tln" ? q.tln.cach_giai : "";
          if (!gt) gt = q.giai_chung || "";
          if (gt) h += '<div class="muted">' + T(gt).replace(/\n/g, "<br>") + "</div>";
          if (note) h += '<div class="warn">⚠ ' + esc(note) + "</div>";
          h += "</div>";
        });
      });
    });
    var bang = '<h3>Đáp án các mã đề</h3><div class="tdBang"><table><tr><th>Mã</th><th>Phần I</th><th>Phần II</th><th>Phần III</th></tr>' + codes.map(function (c) {
      var a = dapAnMa(ma[c]);
      return "<tr><td><b>" + c + "</b></td><td>" + a.tn.join("") + "</td><td>" + a.ds.map(function (x) { return x.join("").replace(/D/g, "Đ"); }).join(" ") + "</td><td>" + a.tln.join("; ") + "</td></tr>";
    }).join("") + "</table></div>";
    var hpv = '<div class="card"><b>Câu em phân vân, cô xem lại giúp:</b> ' + (pv.length ? "<ul>" + pv.map(function (x) { return "<li>" + TEN_PHAN[x.d] + " câu " + x.n + " (" + esc(x.k.split(":")[1]) + "): " + esc(x.note) + "</li>"; }).join("") + "</ul>" : '<span class="muted">không có câu nào trong đề này.</span>') +
      '<div class="muted">' + ghiChuDapAn(de) + "</div></div>";
    return hpv + h + bang;
  }

  function ghiChuDapAn(de) {
    /* khối 11: đã giải lại toàn bộ (01/12/2026). Còn câu phòng làm bài khối 12 là chưa */
    var chua = DANG.some(function (d) { return de.cau[d].some(function (g) { return g.some(function (k) { return /^12-/.test(k) && (cau(k) || {}).nguon === "Phòng làm bài"; }); }); });
    return chua ? "Đề có câu lấy từ phòng làm bài khối 12: đáp án giữ theo phòng, đã so giữa các bản nhưng <b>chưa giải lại từng câu</b>. Cô xem lại trước khi in."
      : "Đáp án các câu trong đề đã được dò lại (tính lại các câu tính toán, đối chiếu hình).";
  }

  /* ---------- kho khóa: câu của phòng làm bài (đề, hình, đáp án đã mã hóa AES-GCM, tạo bằng tools/kho/xuat_ho_so.js) ---------- */
  /* mỗi khối một tệp, chung một mật khẩu: mở một lần là mở hết */
  var KHO_KHOA = [{ khoi: "10", tep: "ngan-hang/kho-khoa-10.js", bien: "HSDH_KHOA_10" }, { khoi: "11", tep: "ngan-hang/kho-khoa-11.js", bien: "HSDH_KHOA_11" }, { khoi: "12", tep: "ngan-hang/kho-khoa-12.js", bien: "HSDH_KHOA" }], KHOA_NHO = "hsdh_kho_mk";
  function b2u(s) { var t = atob(s), b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; }
  function giaiKho(mk, k) { /* trả về { chuong, anh, nhomThem }; sai mật khẩu thì lỗi */
    var cr = window.crypto || (typeof crypto !== "undefined" ? crypto : null);
    if (!cr || !cr.subtle) return Promise.reject(new Error("Trình duyệt này không mở được kho khóa (cần mở trang bằng https hoặc tệp trên máy, dùng Chrome hoặc Edge)."));
    return cr.subtle.importKey("raw", new TextEncoder().encode(String(mk).trim().normalize("NFC")), "PBKDF2", false, ["deriveKey"])
      .then(function (g) { return cr.subtle.deriveKey({ name: "PBKDF2", salt: b2u(k.salt), iterations: k.vong, hash: "SHA-256" }, g, { name: "AES-GCM", length: 256 }, false, ["decrypt"]); })
      .then(function (key) { return cr.subtle.decrypt({ name: "AES-GCM", iv: b2u(k.iv) }, key, b2u(k.du)); })
      .then(function (r) { return JSON.parse(new TextDecoder().decode(r)); }, function () { throw new Error("Mật khẩu không đúng."); });
  }
  function napTepKhoa(t) {
    if (window[t.bien]) return Promise.resolve(window[t.bien]);
    return new Promise(function (ok, loi) {
      var s = document.createElement("script"); s.src = t.tep;
      s.onload = function () { if (window[t.bien]) ok(window[t.bien]); else loi(new Error("Tệp kho khóa " + t.tep + " bị hỏng.")); };
      s.onerror = function () { s.remove(); loi(new Error("Không tải được " + t.tep + ".")); };
      document.head.appendChild(s);
    });
  }
  function moHet(mk) { /* giải lần lượt từng tệp rồi gộp: { chuong, anh, nhomThem } */
    var gop = { chuong: {}, anh: {}, nhomThem: {} };
    return KHO_KHOA.reduce(function (p, t) {
      return p.then(function () { return napTepKhoa(t); }).then(function (k) { return giaiKho(mk, k); }).then(function (d) {
        ["chuong", "anh", "nhomThem"].forEach(function (x) { for (var y in d[x]) gop[x][y] = d[x][y]; });
      });
    }, Promise.resolve()).then(function () { return gop; });
  }
  var dangMo = false, loiMo = "";
  function moKho(mk, hoiNho) {
    dangMo = true; loiMo = ""; A.ve();
    moHet(mk).then(function (d) {
      window.HSDH_MO = d; KHO = null; dangMo = false;
      if (hoiNho && confirm("Nhớ mật khẩu kho trên máy này để lần sau tự mở?\n(Chỉ bấm OK nếu đây là máy riêng của cô.)")) { try { localStorage.setItem(KHOA_NHO, String(mk).trim()); } catch (e) {} }
      A.ve();
    }).catch(function (x) { dangMo = false; loiMo = x.message; try { if (/không đúng/.test(x.message)) localStorage.removeItem(KHOA_NHO); } catch (e) {} A.ve(); });
  }
  function theKhoa() {
    var mo = window.HSDH_MO, n = {};
    if (mo) for (var c in mo.chuong) mo.chuong[c].bai.forEach(function (b) { n[mo.chuong[c].khoi] = (n[mo.chuong[c].khoi] || 0) + b.cau_hoi.length; });
    return '<div class="card noprint"><div class="row" style="margin:0">' + (mo
      ? "<span>🔓 Đã mở câu của phòng làm bài: " + Object.keys(n).sort().map(function (k) { return "khối " + k + " <b>" + n[k] + "</b> câu"; }).join(", ") + ".</span><button data-td=\"khoalai\">Khóa lại và quên mật khẩu</button>"
      : "<span>🔒 Câu khối 10, 11, 12 của phòng làm bài đang khóa.</span><button data-td=\"mokhoa\"" + (dangMo ? " disabled" : "") + ">" + (dangMo ? "Đang mở…" : "Mở khóa") + "</button>") +
      (loiMo ? ' <span class="warn" role="status">' + esc(loiMo) + "</span>" : "") + "</div></div>";
  }

  /* ---------- sự kiện ---------- */
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t.closest || !t.closest("#tdGoc")) return;
    if (t.id === "tdMau") { S.mau = t.value; var m = mau(); DANG.forEach(function (d, i) { S.n[d] = m.n[i]; }); }
    else if (t.getAttribute("data-tdn")) { var d = t.getAttribute("data-tdn"), cap = mau().n[DANG.indexOf(d)]; S.n[d] = Math.max(0, Math.min(cap, parseInt(t.value, 10) || 0)); }
    else if (t.id === "tdSoMa") S.soMa = Math.max(1, Math.min(24, parseInt(t.value, 10) || 1));
    else if (t.id === "tdMaDau") S.maDau = Math.max(100, Math.min(9990, parseInt(t.value, 10) || 101));
    else if (t.id === "tdDaoPA") S.daoPA = t.checked;
    else if (t.id === "tdGiu") S.giuMa1 = t.checked;
    else if (t.getAttribute("data-tdch")) { var dl = t.getAttribute("data-tdch"); nguon().forEach(function (c) { if (c.dl === dl) c.bai.forEach(function (b) { if (t.checked) S.chon[dl + ":" + b.ma] = 1; else delete S.chon[dl + ":" + b.ma]; }); }); }
    else if (t.getAttribute("data-tdbai")) { var kb = t.getAttribute("data-tdbai"); if (t.checked) S.chon[kb] = 1; else delete S.chon[kb]; }
    else return;
    if (S.de && (t.id === "tdSoMa" || t.id === "tdMaDau" || t.id === "tdDaoPA" || t.id === "tdGiu")) { S.de.soMa = S.soMa; S.de.maDau = S.maDau; S.de.daoPA = S.daoPA; S.de.giuMa1 = S.giuMa1; }
    luu(); A.ve();
  });
  document.addEventListener("input", function (e) { if (e.target.id === "tdTen") { S.ten = e.target.value; if (S.de) S.de.ten = S.ten; luu(); } });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-td]"); if (!t) return;
    var a = t.getAttribute("data-td");
    if (a === "tao") { if (!Object.keys(S.chon).length) { thongBao = "Cô chọn ít nhất một bài để lấy câu."; A.ve(); return; } if (S.de && !confirm("Tạo lại sẽ rút bộ câu mới, bỏ đề đang có. Tiếp tục?")) return; taoDe(); A.ve(); }
    else if (a === "doi") { doiCau(t.getAttribute("data-d"), +t.getAttribute("data-i")); A.ve(); }
    else if (a === "mokhoa") { var mk = prompt("Mật khẩu kho câu hỏi (khối 10, 11, 12):"); if (mk) moKho(mk, true); }
    else if (a === "khoalai") { try { localStorage.removeItem(KHOA_NHO); } catch (x) {} location.reload(); }
    else if (a === "word") taiWord(false);
    else if (a === "wordDA") taiWord(true);
    else if (a === "gui") guiCham();
    else if (a === "phong") taiDsPhong();
  });
  function bao(s) { var e = $("tdMsg2"); if (e) e.textContent = s; }
  function dsPhong(de) { var cau_ = []; DANG.forEach(function (d) { de.cau[d].forEach(function (g) { cau_ = cau_.concat(g); }); }); return { ten: de.ten || "Luyện tập Vật lí " + String(cau_[0] || "12").slice(0, 2), cau: cau_ }; } /* chỉ mã câu, không có đáp án */
  function taiDsPhong() { /* cho tools/kho/tao_phong.js (đã có kho khối 10, 11, 12) */
    if (!S.de) return;
    var d = dsPhong(S.de);
    var khoi = String(d.cau[0] || "").slice(0, 2);
    if (!/^1[012]$/.test(khoi) || d.cau.some(function (k) { return k.indexOf(khoi + "-") !== 0 || /:N/.test(k); })) { bao("Phòng lấy câu từ kho hiện mới làm được với đề thuần một khối (10, 11 hoặc 12); đề này có câu khối khác hoặc câu cô tự nhập."); return; }
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: "application/json" }));
    a.download = tenTep(d.ten) + "-cau-cho-phong.json"; document.body.appendChild(a); a.click(); a.remove();
    bao("Đã tải danh sách " + d.cau.length + " câu. Dựng phòng trên máy bằng tools/kho/tao_phong.js (nhờ Niu).");
  }

  /* ---------- Word ---------- */
  function tenTep(s) { return boDau(s || "De-kiem-tra").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "De-kiem-tra"; }
  function canAnh(de) { var ma = lamMa(de), u = {}; Object.keys(ma).forEach(function (c) { DANG.forEach(function (d) { ma[c][d].forEach(function (it) { hinhCua(cau(it.k)).forEach(function (x) { if (!/^data:/.test(x) && !BYTES[x]) u[x] = 1; }); }); }); }); return Object.keys(u); }
  function taiAnh(ds) { return Promise.all(ds.map(function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error("không tải được hình " + u); return r.arrayBuffer(); }).then(function (b) { BYTES[u] = new Uint8Array(b); }); })); }
  function taiWord(laDA) {
    if (!S.de) return;
    var ds = laDA ? [] : canAnh(S.de);
    if (ds.length) { bao("Đang tải " + ds.length + " hình…"); taiAnh(ds).then(function () { taiWord(laDA); }, function (x) { bao("Chưa tạo được tệp Word: " + x.message); }); return; }
    try {
      var b = laDA ? docxDapAn(S.de) : docxDe(S.de);
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([b], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
      a.download = tenTep(S.de.ten) + (laDA ? "-DAP-AN" : "") + ".docx"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      bao(laDA ? "Đã tải đáp án." : "Đã tải đề: mỗi mã đề bắt đầu ở trang mới.");
    } catch (x) { bao("Không tạo được tệp Word: " + x.message); }
  }

  /* --- Word: đoạn văn, chữ, công thức --- */
  var SZ = 23; /* 11,5 pt */
  function xe(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function run(s, o) {
    o = o || {}; if (s === "") return "";
    var pr = '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (o.b ? "<w:b/>" : "") + (o.i ? "<w:i/>" : "") + (o.u ? '<w:u w:val="single"/>' : "") + '<w:sz w:val="' + (o.sz || SZ) + '"/><w:szCs w:val="' + (o.sz || SZ) + '"/></w:rPr>';
    return String(s).split("\n").map(function (p, i) { return (i ? "<w:r>" + pr + "<w:br/></w:r>" : "") + (p ? "<w:r>" + pr + '<w:t xml:space="preserve">' + xe(p) + "</w:t></w:r>" : ""); }).join("");
  }
  function chu(s, o) { /* chữ có $...$ */
    return String(s == null ? "" : s).split(/(\$[^$]+\$)/).map(function (p) { return p.length > 2 && p[0] === "$" && p[p.length - 1] === "$" ? omml(p.slice(1, -1)) : run(p, o); }).join("");
  }
  function para(noi, o) {
    o = o || {};
    var pr = "<w:pPr>" + (o.keep ? "<w:keepNext/>" : "") + (o.tabs ? "<w:tabs>" + o.tabs.map(function (x) { return '<w:tab w:val="left" w:pos="' + x + '"/>'; }).join("") + "</w:tabs>" : "") +
      '<w:spacing w:before="' + (o.tr || 0) + '" w:after="' + (o.sau || 0) + '" w:line="264" w:lineRule="auto"/>' + (o.thut ? '<w:ind w:left="' + o.thut + '"/>' : "") + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : "") + (o.ngat ? "<w:pageBreakBefore/>" : "") + "</w:pPr>";
    return "<w:p>" + pr + noi + "</w:p>";
  }
  var TAB = "<w:r><w:tab/></w:r>";

  /* --- LaTeX → OMML: KaTeX dựng MathML, đổi từng thẻ sang OMML --- */
  function xmlParse(s) { /* bộ đọc XML nhỏ cho MathML của KaTeX: trả về {t, a, c:[...]} hoặc chuỗi */
    var i = 0, root = { t: "#", a: {}, c: [] }, st = [root];
    function ent(x) { return x.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, function (m, g) { g = g.toLowerCase(); return g[0] === "#" ? String.fromCodePoint(g[1] === "x" ? parseInt(g.slice(2), 16) : +g.slice(1)) : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[g]; }); }
    while (i < s.length) {
      var lt = s.indexOf("<", i);
      if (lt < 0) lt = s.length;
      if (lt > i) { var tx = ent(s.slice(i, lt)); if (tx) st[st.length - 1].c.push(tx); }
      if (lt >= s.length) break;
      var gt = s.indexOf(">", lt), tag = s.slice(lt + 1, gt); i = gt + 1;
      if (tag[0] === "/") { st.pop(); continue; }
      if (tag[0] === "!" || tag[0] === "?") continue;
      var tu = tag[tag.length - 1] === "/"; if (tu) tag = tag.slice(0, -1);
      var m = tag.match(/^([\w:-]+)/), el = { t: m[1], a: {}, c: [] }, re = /([\w:-]+)="([^"]*)"/g, x;
      while ((x = re.exec(tag))) el.a[x[1]] = ent(x[2]);
      st[st.length - 1].c.push(el); if (!tu) st.push(el);
    }
    return root;
  }
  function chuCua(n) { return (typeof n === "string" ? n : n.c.map(chuCua).join("")).normalize("NFC"); }
  function mrPr(sty) { return "<m:rPr>" + (sty ? '<m:sty m:val="' + sty + '"/>' : "") + "</m:rPr>"; }
  var WR = '<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/><w:sz w:val="' + SZ + '"/><w:szCs w:val="' + SZ + '"/></w:rPr>';
  function mr(s, sty) { return s ? "<m:r>" + mrPr(sty) + WR + '<m:t xml:space="preserve">' + xe(s) + "</m:t></m:r>" : ""; }
  /* chữ thường trong công thức (\text{hằng số}): chữ Times New Roman đứng, không phải chữ toán */
  function mrChu(s) { return s ? '<m:r><m:rPr><m:nor/></m:rPr><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="' + SZ + '"/><w:szCs w:val="' + SZ + '"/></w:rPr><m:t xml:space="preserve">' + xe(s) + "</m:t></m:r>" : ""; }
  /* gộp số thập phân 1{,}5: <mn>1</mn><mrow><mo>,</mo></mrow><mn>5</mn> → <mn>1,5</mn> */
  function gopSo(c) {
    var out = [];
    for (var i = 0; i < c.length; i++) {
      var x = c[i], p = out[out.length - 1], y = c[i + 1];
      var phay = x && typeof x !== "string" && ((x.t === "mo" && chuCua(x) === ",") || (x.t === "mrow" && x.c.length === 1 && x.c[0].t === "mo" && chuCua(x.c[0]) === ","));
      if (phay && p && p.t === "mn" && y && y.t === "mn") { p.c = [chuCua(p) + "," + chuCua(y)]; i++; continue; }
      out.push(x);
    }
    return out;
  }
  function con(n) { return gopSo(n.c.filter(function (x) { return typeof x !== "string" || x.trim(); })); }
  function om(n) {
    if (typeof n === "string") return mr(n, "p");
    var c = con(n), f = function (k) { return "<m:e>" + (c[k] ? om(c[k]) : "") + "</m:e>"; }, g = function (tag, k) { return "<m:" + tag + ">" + (c[k] ? om(c[k]) : "") + "</m:" + tag + ">"; };
    switch (n.t) {
      case "math": case "semantics": case "mrow": case "mstyle": case "mpadded": case "menclose": case "#": return c.map(om).join("");
      case "annotation": case "mphantom": return "";
      case "mi": { var s = chuCua(n), v = n.a.mathvariant; return mr(s, v === "bold" ? "b" : v === "bold-italic" ? "bi" : v === "normal" || s.length > 1 ? "p" : ""); }
      case "mn": return mr(chuCua(n), "p");
      case "mo": return mr(chuCua(n), "p");
      case "mtext": { if (/^ZZQ\d+$/.test(chuCua(n))) return mrChu(CHU_VIET[+chuCua(n).slice(3)]); var tx = chuCua(n).replace(/ /g, " "); return /[^\x00-\x7f]/.test(tx.replace(/\s/g, "")) ? mrChu(tx) : mr(tx, "p"); }
      case "ms": return mr(chuCua(n), "p");
      case "mspace": { var w = parseFloat(n.a.width || "0"); return w > 0.2 ? mr(" ", "p") : ""; }
      case "mfrac": return "<m:f>" + (n.a.linethickness === "0px" ? '<m:fPr><m:type m:val="noBar"/></m:fPr>' : "") + g("num", 0) + g("den", 1) + "</m:f>";
      case "msqrt": return '<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>' + c.map(om).join("") + "</m:e></m:rad>";
      case "mroot": return "<m:rad>" + g("deg", 1) + f(0) + "</m:rad>";
      case "msub": return "<m:sSub>" + f(0) + g("sub", 1) + "</m:sSub>";
      case "msup": return "<m:sSup>" + f(0) + g("sup", 1) + "</m:sSup>";
      case "msubsup": return "<m:sSubSup>" + f(0) + g("sub", 1) + g("sup", 2) + "</m:sSubSup>";
      case "mover": {
        var dau = c[1] ? chuCua(c[1]) : "";
        if (/^[⃗→]$/.test(dau)) return '<m:acc><m:accPr><m:chr m:val="⃗"/></m:accPr>' + f(0) + "</m:acc>";
        if (/^[‾¯_]$/.test(dau)) return '<m:bar><m:barPr><m:pos m:val="top"/></m:barPr>' + f(0) + "</m:bar>";
        var ACC = { "^": "̂", "ˆ": "̂", "~": "̃", "˜": "̃", "˙": "̇", ".": "̇" };
        if (ACC[dau]) return '<m:acc><m:accPr><m:chr m:val="' + ACC[dau] + '"/></m:accPr>' + f(0) + "</m:acc>";
        return "<m:limUpp>" + f(0) + g("lim", 1) + "</m:limUpp>";
      }
      case "munder": return "<m:limLow>" + f(0) + g("lim", 1) + "</m:limLow>";
      case "munderover": return "<m:limUpp><m:e><m:limLow>" + f(0) + g("lim", 1) + "</m:limLow></m:e>" + g("lim", 2) + "</m:limUpp>";
      case "mtable": return "<m:m>" + c.map(function (tr) { return "<m:mr>" + con(tr).map(function (td) { return "<m:e>" + om(td) + "</m:e>"; }).join("") + "</m:mr>"; }).join("") + "</m:m>";
      case "mtd": case "mtr": return c.map(om).join("");
      default: return c.map(om).join("");
    }
  }
  /* chữ tiếng Việt trong \text{...}, \mathrm{...}: KaTeX tách dấu thành chữ + dấu ghép, nên thay bằng mã ZZQn rồi trả lại nguyên chữ */
  var CHU_VIET = [];
  function omml(tex) {
    var mml;
    CHU_VIET = [];
    tex = String(tex).replace(/\\(text|mathrm)\{([^{}]*[^\x00-\x7f][^{}]*)\}/g, function (m, l, s) { CHU_VIET.push(s.normalize("NFC")); return "\\text{ZZQ" + (CHU_VIET.length - 1) + "}"; });
    try { mml = window.katex.renderToString(tex.replace(/\^\\circ/g, "^{\\circ}"), { output: "mathml", throwOnError: true, strict: false }); }
    catch (e) { return run(tex); }
    var goc = xmlParse(mml.replace(/^<span[^>]*>|<\/span>$/g, "")), math = null;
    (function tim(n) { if (math || typeof n === "string") return; if (n.t === "math") { math = n; return; } n.c.forEach(tim); })(goc);
    return "<m:oMath>" + (math ? om(math) : "") + "</m:oMath>";
  }

  /* --- ảnh --- */
  var BYTES = {}; /* hình dạng tệp (ngan-hang/hinh/...) đã tải về trước khi dựng Word */
  function b64(u) { if (BYTES[u]) return { ext: /\.png$/i.test(u) ? "png" : "jpeg", b: BYTES[u] }; var m = String(u).match(/^data:image\/(png|jpe?g);base64,(.*)$/); if (!m) return null; var s = atob(m[2]), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return { ext: m[1] === "png" ? "png" : "jpeg", b: b }; }
  function coAnh(b) { /* [rộng, cao] theo điểm ảnh */
    if (b[0] === 0x89 && b[1] === 0x50) return [(b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0];
    var i = 2; while (i < b.length) { if (b[i] !== 0xFF) { i++; continue; } var mk = b[i + 1], L = b[i + 2] << 8 | b[i + 3]; if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) return [b[i + 7] << 8 | b[i + 8], b[i + 5] << 8 | b[i + 6]]; i += 2 + L; }
    return [400, 300];
  }
  function Doc() { this.anh = []; this.id = 1; }
  /* hình: giữ nguyên cả ảnh (không cắt), cỡ thật ở 96 dpi, chỉ thu nhỏ khi rộng quá 10 cm hoặc cao quá 6 cm */
  Doc.prototype.hinh = function (u) {
    var x = b64(u); if (!x) return "";
    var wh = coAnh(x.b), EMU = 9525, cx = wh[0] * EMU, cy = wh[1] * EMU, maxX = 10 * 360000, maxY = 6 * 360000, k = Math.min(1, maxX / cx, maxY / cy);
    cx = Math.round(cx * k); cy = Math.round(cy * k);
    var n = this.anh.length + 1, rid = "rIdA" + n, id = this.id++;
    this.anh.push({ ten: "media/hinh" + n + "." + (x.ext === "png" ? "png" : "jpeg"), b: x.b, rid: rid });
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="Hinh ' + n + '"/>' +
      '<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="hinh' + n + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };
  Doc.prototype.zip = function (body) {
    var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="851" w:right="851" w:bottom="851" w:left="1134" w:header="425" w:footer="425" w:gutter="0"/></w:sectPr></w:body></w:document>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="' + SZ + '"/><w:szCs w:val="' + SZ + '"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
    var settings = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><m:mathPr><m:mathFont m:val="Cambria Math"/><m:dispDef/><m:defJc m:val="left"/></m:mathPr><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
      this.anh.map(function (x) { return '<Relationship Id="' + x.rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + x.ten + '"/>'; }).join("") + "</Relationships>";
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>';
    var root = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
    var f = [["[Content_Types].xml", ct], ["_rels/.rels", root], ["word/document.xml", doc], ["word/styles.xml", styles], ["word/settings.xml", settings], ["word/_rels/document.xml.rels", rels]];
    this.anh.forEach(function (x) { f.push(["word/" + x.ten, x.b]); });
    return zip(f);
  };
  /* tệp zip không nén (đủ cho docx) */
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function zip(files) {
    var parts = [], central = [], off = 0;
    function u16(v) { return [v & 255, v >>> 8 & 255]; }
    function u32(v) { return [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255]; }
    files.forEach(function (f) {
      var name = utf8(f[0]), data = typeof f[1] === "string" ? utf8(f[1]) : f[1], crc = crc32(data);
      var h = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      parts.push(new Uint8Array(h), name, data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), name);
      off += h.length + name.length + data.length;
    });
    var cs = central.reduce(function (t, x) { return t + x.length; }, 0);
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cs), u32(off), u16(0)));
    var all = parts.concat(central, [end]), n = all.reduce(function (t, x) { return t + x.length; }, 0), out = new Uint8Array(n), p = 0;
    all.forEach(function (x) { out.set(x, p); p += x.length; });
    return out;
  }

  /* --- đề --- */
  function dai(s) { return String(s).replace(/\$([^$]+)\$/g, function (m, t) { return t.replace(/\\[a-zA-Z]+|[{}_^]/g, ""); }).length; }
  function phuongAn(q, pa) { /* 4 phương án: cùng dòng nếu ngắn, 2 dòng nếu vừa, mỗi dòng một phương án nếu dài */
    var ds = pa.map(function (i) { return q.tn.phuong_an[i]; }), m = Math.max.apply(null, ds.map(dai)), W = 9921, nh = function (i) { return run("ABCD"[i] + ". ", { b: true }) + chu(ds[i]); };
    if (m <= 20) return para(TAB + nh(0) + TAB + nh(1) + TAB + nh(2) + TAB + nh(3), { tabs: [284, 284 + W / 4, 284 + W / 2, 284 + 3 * W / 4] });
    if (m <= 44) return para(TAB + nh(0) + TAB + nh(1), { tabs: [284, 284 + W / 2], keep: true }) + para(TAB + nh(2) + TAB + nh(3), { tabs: [284, 284 + W / 2] });
    return ds.map(function (x, i) { return para(nh(i), { thut: 284, keep: i < 3 }); }).join("");
  }
  /* đề in không ghi nguồn "(SGK tr. 66)", "(SGK tr. 58, Hình 13.7)" ở đầu câu */
  function boNguon(s) { return String(s).replace(/^\s*\(SGK[^)]*\)\s*/, "").replace(/^\s*Sử dụng (thông tin|dữ kiện)[^:\n]*?(câu|Câu) 1 và (câu |Câu )?2\s*:?\s*/, ""); } /* số câu trong lời dẫn sai khi trộn đề */
  /* bảng số liệu trong đề: kẻ khung, chữ giữa ô, rộng đều theo số cột */
  function bangDe(rows) {
    var cot = Math.max.apply(null, rows.map(function (r) { return r.length; })), tong = Math.min(9600, Math.max(4000, cot * 1700)), w = Math.floor(tong / cot), cacCot = [];
    for (var i = 0; i < cot; i++) cacCot.push('<w:gridCol w:w="' + w + '"/>');
    return '<w:tbl><w:tblPr><w:jc w:val="center"/><w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (k) { return "<w:" + k + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>'; }).join("") + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + cacCot.join("") + "</w:tblGrid>" +
      rows.map(function (r) { var o = ""; for (var j = 0; j < cot; j++) o += '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' + para(chu(r[j] || ""), { jc: "center", keep: true }) + "</w:tc>"; return "<w:tr>" + o + "</w:tr>"; }).join("") + "</w:tbl>" + para("", {});
  }
  function docxDe(de) {
    var D = new Doc(), ma = lamMa(de), body = "", dau = true;
    Object.keys(ma).forEach(function (code) {
      var x = ma[code];
      body += para(run("Trường: ……………………………", { b: true }) + TAB + run("Lớp: ………", { b: true }) + TAB + run("Môn Vật lí. KT …………………", { b: true }), { tabs: [4300, 6200], ngat: !dau });
      body += para(run("Họ và tên: ……………………………………………………………", {}) + TAB + run("Mã đề " + code, { b: true }), { tabs: [8000], sau: 120, tr: 60 });
      dau = false;
      DANG.forEach(function (d) {
        var ds = x[d]; if (!ds.length) return;
        body += para(run(TEN_PHAN[d] + ". ", { b: true }) + run(LOI_PHAN[d].replace("{n}", ds.length)), { tr: 120, sau: 40, keep: true, jc: "both" });
        ds.forEach(function (it, i) {
          var q = cau(it.k), de0 = boNguon(d === "ds" ? (q.ds.dan || q.de) : q.de);
          /* mỗi dòng của đề là một đoạn: xuống dòng mềm trong đoạn căn đều hai lề sẽ bị giãn chữ */
          String(de0).split(/\n+/).filter(function (l) { return l.trim(); }).forEach(function (l, j) {
            body += para((j ? "" : run("Câu " + (i + 1) + ". ", { b: true })) + chu(l), { tr: j ? 0 : 40, keep: true, jc: "both" });
          });
          (q.bang || []).forEach(function (b) { body += bangDe(b); });
          hinhCua(q).forEach(function (u) { body += para(D.hinh(u), { jc: "center", keep: true }); });
          if (d === "tn") body += phuongAn(q, it.pa);
          if (d === "ds") body += q.ds.y.map(function (y, j) { return para(run("abcd"[j] + ") ", { b: true }) + chu(y.noi_dung), { thut: 284, keep: j < 3, jc: "both" }); }).join("");
        });
      });
      body += para(run("------------ HẾT ------------", { b: true }), { jc: "center", tr: 160 });
    });
    return D.zip(body);
  }
  function oBang(s, w, b) { return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/></w:tcPr>' + para(run(s, { b: b }), { jc: "center" }) + "</w:tc>"; }
  function bangW(rows, ws) {
    return '<w:tbl><w:tblPr><w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (k) { return "<w:" + k + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>'; }).join("") + "</w:tblBorders><w:tblLayout w:type=\"fixed\"/></w:tblPr><w:tblGrid>" + ws.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join("") + "</w:tblGrid>" +
      rows.map(function (r, i) { return "<w:tr>" + r.map(function (c, j) { return oBang(c, ws[j], i === 0 || j === 0); }).join("") + "</w:tr>"; }).join("") + "</w:tbl>";
  }
  function docxDapAn(de) {
    var D = new Doc(), ma = lamMa(de), body = "", codes = Object.keys(ma);
    body += para(run("ĐÁP ÁN " + (de.ten || "BÀI KIỂM TRA").toUpperCase(), { b: true, sz: 26 }), { jc: "center", sau: 120 });
    codes.forEach(function (code) {
      var a = dapAnMa(ma[code]);
      body += para(run("Mã đề " + code, { b: true }), { tr: 160, sau: 60, keep: true });
      if (a.tn.length) { body += para(run("Phần I", { b: true }), { keep: true }); for (var s = 0; s < a.tn.length; s += 10) { var c1 = a.tn.slice(s, s + 10); body += bangW([["Câu"].concat(c1.map(function (x, i) { return String(s + i + 1); })), ["Đáp án"].concat(c1)], [1100].concat(c1.map(function () { return 800; }))); } }
      if (a.ds.length) { body += para(run("Phần II", { b: true }), { tr: 80, keep: true }); body += bangW([["Câu", "a)", "b)", "c)", "d)"]].concat(a.ds.map(function (x, i) { return [String(i + 1)].concat(x.map(function (v) { return v === "D" ? "Đúng" : "Sai"; })); })), [1100, 1100, 1100, 1100, 1100]); }
      if (a.tln.length) { body += para(run("Phần III", { b: true }), { tr: 80, keep: true }); body += bangW([["Câu"].concat(a.tln.map(function (x, i) { return String(i + 1); })), ["Đáp số"].concat(a.tln)], [1100].concat(a.tln.map(function () { return 900; }))); }
    });
    /* lời giải theo đề gốc (mã đầu) và nguồn câu */
    var x0 = ma[codes[0]];
    body += para(run("Lời giải (theo thứ tự câu của mã đề " + codes[0] + ")", { b: true }), { tr: 240, sau: 60, ngat: true });
    DANG.forEach(function (d) {
      if (!x0[d].length) return;
      body += para(run(TEN_PHAN[d], { b: true }), { tr: 80 });
      x0[d].forEach(function (it, i) {
        var q = cau(it.k), a = dapAnMa(x0), dap = d === "tn" ? a.tn[i] : d === "ds" ? a.ds[i].map(function (v, j) { return "abcd"[j] + ") " + (v === "D" ? "Đ" : "S"); }).join("; ") : a.tln[i] + " " + (q.tln.don_vi || "");
        body += para(run("Câu " + (i + 1) + " (" + q.id + "): ", { b: true }) + run(dap, { b: true }) + run(" "), { tr: 40, jc: "both" });
        var gt = (d === "tn" ? q.tn.giai_thich : d === "tln" ? q.tln.cach_giai : "") || q.giai_chung || "";
        if (gt) String(gt).split(/\n+/).forEach(function (l) { if (l.trim()) body += para(chu(l), { thut: 284, jc: "both" }); });
        if (d === "ds") q.ds.y.forEach(function (y, j) { if (y.giai_thich) body += para(run("abcd"[j] + ") ") + chu(y.giai_thich), { thut: 284, jc: "both" }); });
        if (pvCua(it.k)) body += para(run("⚠ Cần cô xem lại: " + pvCua(it.k), { i: true }), { thut: 284 });
      });
    });
    return D.zip(body);
  }

  /* ---------- gửi sang Chấm điểm tự động ---------- */
  var API = "";
  function layApi() {
    if (API) return Promise.resolve(API);
    if (window.CP_API) return Promise.resolve(API = window.CP_API);
    return new Promise(function (ok, loi) {
      var s = document.createElement("script"); s.src = (A.cfg.chamDiem && A.cfg.chamDiem.trang ? A.cfg.chamDiem.trang.replace(/[^/]*$/, "") : "cham-diem/") + "config.js?" + Date.now();
      s.onload = function () { if (window.CP_API) ok(API = window.CP_API); else loi(new Error("Chưa có địa chỉ web app Chấm điểm (cham-diem/config.js).")); };
      s.onerror = function () { loi(new Error("Không đọc được cham-diem/config.js.")); };
      document.head.appendChild(s);
    });
  }
  function goi(p) {
    return layApi().then(function (u) { return fetch(u, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(p) }); })
      .then(function (r) { if (!r.ok) throw new Error("Máy chủ trả lỗi " + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error("Máy chủ Chấm điểm đang bận, cô thử lại sau ít giây."); } });
  }
  function baiCham(de) { /* đúng dạng bài mà cham-diem/index.html lưu (adminSave) */
    var ma = lamMa(de), codes = {}, n = { tn: de.cau.tn, ds: de.cau.ds, tln: de.cau.tln };
    var dem = function (d) { return n[d].reduce(function (t, ks) { return t + ks.length; }, 0); };
    var nmc = dem("tn"), ntf = dem("ds"), nsa = dem("tln");
    Object.keys(ma).forEach(function (code) {
      var a = dapAnMa(ma[code]), x = ma[code], c = {}, loi = function (ds, f) { var s = [], sol = {}; ds.forEach(function (it, i) { var t = f(cau(it.k)); if (t) { s.push("Câu " + (i + 1) + ": " + t); sol[String(i + 1)] = t; } }); return { text: s.join("\n"), sol: sol }; };
      if (nmc) { var l1 = loi(x.tn, function (q) { return q.tn.giai_thich || ""; }); c.mc = { keyText: a.tn.join(""), solText: l1.text, key: a.tn, sol: l1.sol }; }
      if (ntf) { var l2 = loi(x.ds, function (q) { return q.ds.y.map(function (y, j) { return y.giai_thich ? "abcd"[j] + ") " + y.giai_thich : ""; }).filter(Boolean).join(" "); }); c.tf = { keyText: a.ds.map(function (k) { return k.join("").replace(/D/g, "Đ"); }).join(" "), solText: l2.text, key: a.ds, sol: l2.sol }; }
      if (nsa) { var l3 = loi(x.tln, function (q) { return q.tln.cach_giai || ""; }); c.sa = { keyText: a.tln.join("\n"), solText: l3.text, key: a.tln.map(function (v) { return [v]; }), sol: l3.sol }; }
      codes[code] = c;
    });
    var id = tenTep(de.ten).toLowerCase().slice(0, 30).replace(/-+$/, "") || "de";
    return {
      id: id, title: de.ten || "Bài kiểm tra", active: false, maxAttempts: 1, showSolutions: true, normalize: true,
      parts: { mc: { enabled: nmc > 0, n: nmc || 12, pt: 0.25 }, tf: { enabled: ntf > 0, n: ntf || 4, scale: [0, 0.1, 0.25, 0.5, 1] }, sa: { enabled: nsa > 0, n: nsa || 6, pt: 0.25 } },
      codes: codes
    };
  }
  function guiCham() {
    if (!S.de) return;
    if (!S.de.ten || !S.de.ten.trim()) { bao("Cô đặt tên bài kiểm tra trước khi gửi."); var e = $("tdTen"); if (e) e.focus(); return; }
    var pass = prompt("Mật khẩu giáo viên của Chấm điểm tự động:"); if (!pass) return;
    var ex = baiCham(S.de);
    bao("Đang gửi…");
    goi({ action: "adminList", pass: pass }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "Không vào được Chấm điểm.");
      var co = {}; (r.exams || []).forEach(function (x) { co[x.id] = 1; });
      var goc = ex.id, i = 2; while (co[ex.id]) ex.id = goc.slice(0, 26) + "-" + i++;
      return goi({ action: "adminSave", pass: pass, exam: ex });
    }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "Không lưu được.");
      bao("Đã gửi sang Chấm điểm tự động: bài \"" + ex.title + "\" (mã bài " + ex.id + "), " + Object.keys(ex.codes).length + " mã đề. Bài đang ĐÓNG: cô vào Chấm điểm bấm mở khi cho học sinh làm.");
    }).catch(function (x) { bao("Chưa gửi được: " + x.message); });
  }

  var daThuMo = false;
  function tuMo() { /* máy đã nhớ mật khẩu kho thì tự mở, mỗi lần vào trang chỉ thử một lần */
    if (daThuMo || window.HSDH_MO) return; daThuMo = true;
    var mk = ""; try { mk = localStorage.getItem(KHOA_NHO) || ""; } catch (e) {}
    if (mk) setTimeout(function () { moKho(mk, false); }, 0);
  }
  window.TaoDe = {
    init: function (api) {
      A = api; KHO = null;
      if (window.NhapDe) NhapDe.init({ cfg: A.cfg, kho: nguon, T: T, omml: omml, lamMoi: function () { KHO = null; if (document.getElementById("tdGoc")) A.ve(); } });
    },
    html: function () { tuMo(); return '<div id="tdGoc">' + html() + "</div>"; },
    /* nơi khác trong hồ sơ (lib/kho_xem.js) lấy câu qua đây: cùng một kho với Tạo đề */
    api: { kho: nguon, T: T, hinhCua: hinhCua, theKhoa: theKhoa, tuMo: tuMo, daMo: function () { return !!window.HSDH_MO; }, ve: function () { A.ve(); } },
    /* cho tools/kiem_tao_de.js */
    _: { dsPhong: dsPhong, giaiKho: giaiKho, moHet: moHet, KHO_KHOA: KHO_KHOA, hinhCua: hinhCua, diKem: diKem, datLaiKho: function () { KHO = null; }, nguon: nguon, LOAI: LOAI, PHAN_VAN: PHAN_VAN, DI_KEM: DI_KEM, boNguon: boNguon, BYTES: BYTES, canAnh: canAnh, khoCua: khoCua, omml: omml, docxDe: docxDe, docxDapAn: docxDapAn, lamMa: lamMa, dapAnMa: dapAnMa, nhomCau: nhomCau, demCo: demCo, rut: rut, rng: rng, baiCham: baiCham, hopLe: hopLe, cau: cau, S: S, taoDe: taoDe }
  };
})();
