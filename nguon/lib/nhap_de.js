/* Giao diện "Nhập đề từ Word / PDF" trong Tạo đề kiểm tra. Phần đọc tệp, tách câu, lọc trùng ở nhap_loi.js.
   Vòng 1 (tự động, ngay trong trình duyệt): đọc tệp, đếm đối chiếu công thức/ảnh, thử dựng từng công thức, lọc trùng; câu còn lỗi không cho vào ngân hàng.
   Vòng 2 (Niu đọc): bấm "Tải gói cho Niu soát", gửi tệp đó cho Niu (node tools/nhap_de/soat.js). Câu chưa qua vòng 2 bị đánh dấu "cần xem lại" khi ra đề.
   Câu đã nhập lưu trong trình duyệt này (IndexedDB hsdh_nhap), gộp vào ngân hàng của Tạo đề qua window.HSDH_NHAP. */
(function () {
  "use strict";
  var L = window.NhapLoi, TD = null; /* { cfg, data, kho(), cau(k), anhCua(q), T(s), omml(tex), lamMoi() } do tao_de.js truyền vào */
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  var KHO = { cau: [] };  /* câu đã đưa vào ngân hàng: [{ khoi, chuong, bai, baiTen, q, anh:{k:dataURL}, vet:[] }] */
  var N = null;           /* lượt nhập đang duyệt: { tep:[], khoi, chuong, cau:[], trung:[], dem, ngoai:[], loc, trang } */
  var MO = false, bao_ = "", dangDoc = false;

  /* ---------- lưu ---------- */
  var db = null;
  function moDb() {
    if (db) return db;
    db = new Promise(function (ok, loi) { var r = indexedDB.open("hsdh_nhap", 1); r.onupgradeneeded = function () { r.result.createObjectStore("d"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { loi(r.error); }; });
    return db;
  }
  function doc(k) { return moDb().then(function (d) { return new Promise(function (ok, loi) { var r = d.transaction("d").objectStore("d").get(k); r.onsuccess = function () { ok(r.result); }; r.onerror = function () { loi(r.error); }; }); }); }
  function ghi(k, v) { return moDb().then(function (d) { return new Promise(function (ok, loi) { var t = d.transaction("d", "readwrite"); if (v == null) t.objectStore("d").delete(k); else t.objectStore("d").put(v, k); t.oncomplete = function () { ok(); }; t.onerror = function () { loi(t.error); }; }); }).catch(function (e) { bao("⚠ Trình duyệt không lưu được (" + (e && e.message) + "). Cô tải gói soát để giữ lại."); }); }
  var hen = 0; function luuNhap() { clearTimeout(hen); hen = setTimeout(function () { ghi("nhap", N); }, 600); }

  /* câu đã nhập → dạng ngân hàng của tao_de: HSDH_NHAP = { chuong: { "ten": {khoi, chuong(tên), bai:[...]} }, anh } */
  function xuatKho() {
    var ch = {}, anh = {};
    KHO.cau.forEach(function (x) {
      var kc = x.khoi + "|" + x.chuong, c = ch[kc] || (ch[kc] = { khoi: x.khoi, chuong: x.chuong, bai: [] });
      var b = c.bai.filter(function (b) { return b.ma === x.bai; })[0];
      if (!b) c.bai.push(b = { ma: x.bai, ten: x.baiTen, cau_hoi: [] });
      var q = JSON.parse(JSON.stringify(x.q)); if (!x.vong2) q.phan_van = "câu cô nhập từ tệp, chưa qua vòng 2 (Niu soát)" + (x.q.phan_van ? "; " + x.q.phan_van : "");
      b.cau_hoi.push(q);
      for (var k in x.anh) anh[k] = x.anh[k];
    });
    window.HSDH_NHAP = { chuong: ch, anh: anh };
  }
  var daNap = doc("kho").then(function (k) { if (k && k.cau) KHO = k; return doc("nhap"); }).then(function (n) { if (n && n.cau) N = n; xuatKho(); if (KHO.cau.length && TD) TD.lamMoi(); }).catch(function () {});
  function luuKho() { xuatKho(); ghi("kho", KHO); TD.lamMoi(); }

  /* ---------- tiện ích ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(i) { return document.getElementById(i); }
  function bao(s) { bao_ = s; var e = $("ndMsg"); if (e) e.textContent = s; }
  function bam(b) { return crypto.subtle.digest("SHA-1", b).then(function (h) { return Array.from(new Uint8Array(h)).map(function (x) { return (256 + x).toString(16).slice(1); }).join(""); }); }
  function bamChu(s) { return bam(new TextEncoder().encode(s)); }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); return c; }
  function raUrl(c) { var u = c.toDataURL("image/png"); if (u.length > 250000) { var j = c.toDataURL("image/jpeg", 0.92); if (j.length < u.length) u = j; } return u; }
  function napAnh(u) { return new Promise(function (ok, loi) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { loi(new Error("không mở được ảnh")); }; i.src = u; }); }
  /* cắt (theo tỉ lệ) + thu nhỏ ảnh quá rộng, nền trắng */
  function veAnh(img, crop) {
    var w = img.naturalWidth || img.width || 600, h = img.naturalHeight || img.height || 400, c = crop || { l: 0, t: 0, r: 0, b: 0 };
    var sx = Math.max(0, c.l) * w, sy = Math.max(0, c.t) * h, sw = w * (1 - Math.max(0, c.l) - Math.max(0, c.r)), sh = h * (1 - Math.max(0, c.t) - Math.max(0, c.b));
    var k = Math.min(1, 1400 / sw), cv = canvas(sw * k, sh * k);
    cv.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    return cv;
  }
  var MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", webp: "image/webp", svg: "image/svg+xml" };

  /* ---------- đọc Word ---------- */
  function nhapWord(f) {
    return f.arrayBuffer().then(function (buf) { return L.docWord(buf); }).then(function (W) {
      var R = L.tachCau(W.doan), xong = {};
      function anhThu(i) {
        if (xong[i]) return xong[i];
        var a = W.anh[i];
        return (xong[i] = W.layAnh(a.duong).then(function (b) {
          if (!b) return { hong: "không thấy tệp ảnh " + a.duong };
          if (!a.doc) return { hong: "ảnh dạng " + a.duoi.toUpperCase() + " trình duyệt không hiện được" };
          return bam(b).then(function (h) {
            var url = URL.createObjectURL(new Blob([b], { type: MIME[a.duoi] }));
            return napAnh(url).then(function (img) { var u = raUrl(veAnh(img, a.crop)); URL.revokeObjectURL(url); return { u: u, vet: h + (a.crop ? JSON.stringify(a.crop) : ""), cat: !!a.crop }; });
          });
        }).catch(function (e) { return { hong: e.message }; }));
      }
      var chuoi = Promise.resolve(), ra = [];
      R.cau.forEach(function (q, thu) {
        chuoi = chuoi.then(function () {
          bao("Đang lấy ảnh: câu " + (thu + 1) + "/" + R.cau.length + "…");
          return Promise.all(q.anh.map(function (x) { return anhThu(x.i).then(function (r) { return { o: x.o, r: r }; }); })).then(function (ds) {
            var c = cauNhap(q, f.name);
            ds.forEach(function (d) { if (d.r.hong) c.thieu.push({ o: d.o, ghi: d.r.hong }); else c.hinh.push({ u: d.r.u, vet: d.r.vet, o: d.o, dung: d.o !== "lời giải" }); });
            q.thieu.forEach(function (x) { var t = W.thieu[x.i]; c.thieu.push({ o: x.o, ghi: t.ghi, loai: t.loai }); });
            ra.push(c);
          });
        });
      });
      return chuoi.then(function () {
        var tr = { ten: f.name, kieu: "Word", cau: R.cau.length, doiChieu: [], ngoai: [] };
        var trong = function (loai) { var s = {}; R.cau.forEach(function (q) { q[loai].forEach(function (x) { s[x.i] = 1; }); }); return Object.keys(s).length; };
        tr.doiChieu.push({ ten: "Công thức Equation", tep: W.tho.cong_thuc, doc: W.dem.cong_thuc });
        tr.doiChieu.push({ ten: "Ảnh", tep: W.tho.anh, doc: W.dem.anh, trongCau: trong("anh") });
        tr.doiChieu.push({ ten: "Công thức MathType (phải gõ lại)", tep: W.tho.mathtype, doc: W.dem.mathtype });
        if (W.dem.hinh_ve) tr.doiChieu.push({ ten: "Hình vẽ Shapes (không lấy tự động được)", tep: W.dem.hinh_ve, doc: W.dem.hinh_ve });
        if (R.dapAnCuoi) tr.ghiChu = R.dapAnCuoi.phan + " phần đáp án riêng: " + R.dapAnCuoi.so + " câu, ghép được đáp án " + R.dapAnCuoi.ghep + (R.dapAnCuoi.khop ? "" : " (số câu hai phần lệch nhau, cô kiểm lại)");
        return Promise.all(R.ngoai.anh.map(function (x) { return anhThu(x.i).then(function (r) { return { gan: x.gan, u: r.u || "", ghi: r.hong || "ảnh nằm ngoài các câu" }; }); })).then(function (ds) {
          tr.ngoai = ds.concat(R.ngoai.thieu.map(function (x) { return { gan: x.gan, u: "", ghi: W.thieu[x.i].ghi }; }));
          return { tep: tr, cau: ra };
        });
      });
    });
  }
  function cauNhap(q, tep) {
    return { so: q.so, baiSo: q.bai || 0, dang: q.dang, de: q.de, pa: q.pa, y: q.y, dap: q.dap || "", giai: q.giai, canh: q.canh.slice(), cachNhan: q.cachNhan, hinh: [], thieu: [], goc: "", tep: tep, nghi: [], daXem: false, bo: false, daVao: false };
  }

  /* ---------- đọc PDF ---------- */
  function napPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise(function (ok, loi) {
      var s = document.createElement("script"); s.src = PDFJS + "pdf.min.js";
      s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js"; ok(window.pdfjsLib); };
      s.onerror = function () { loi(new Error("Không tải được thư viện đọc PDF (cần mạng).")); };
      document.head.appendChild(s);
    });
  }
  var TL = 2; /* vẽ trang PDF ở 144 dpi */
  function nhan(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
  function docTrang(pdfjs, pdf, so) {
    return pdf.getPage(so).then(function (pg) {
      var vp = pg.getViewport({ scale: TL }), cv = canvas(vp.width, vp.height);
      return pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise.then(function () { return Promise.all([pg.getTextContent(), pg.getOperatorList()]); }).then(function (r) {
        var it = r[0].items.filter(function (x) { return x.str !== ""; }).map(function (x) { var m = pdfjs.Util.transform(vp.transform, x.transform), cao = Math.hypot(m[2], m[3]) || 12; return { s: x.str, x: m[4], y: m[5], w: x.width * TL, h: cao }; });
        it.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
        var dong = [];
        it.forEach(function (x) { var d = dong[dong.length - 1]; if (d && Math.abs(x.y - d.y) < Math.max(d.h, x.h) * 0.55) { d.it.push(x); if (x.h > d.h) { d.h = x.h; d.y = x.y; } } else dong.push({ y: x.y, h: x.h, it: [x] }); });
        var lines = dong.map(function (d) {
          d.it.sort(function (a, b) { return a.x - b.x; });
          var s = "", het = null;
          d.it.forEach(function (x) { if (het != null) { var h = x.x - het; if (h > d.h * 1.2) s += "  "; else if (h > d.h * 0.18 && !/\s$/.test(s) && !/^\s/.test(x.s)) s += " "; } s += x.s; het = x.x + x.w; });
          return { s: s.replace(/\$/g, "＄").normalize("NFC"), m: [], trang: so, y0: d.y - d.h, y1: d.y + d.h * 0.35 };
        }).filter(function (d) { return d.s.trim() && !(d.y0 > vp.height * 0.94 && /^\s*(Trang\s*)?\d+(\s*\/\s*\d+)?\s*$/i.test(d.s)); });
        /* vị trí các ảnh trên trang */
        var O = pdfjs.OPS, ctm = [1, 0, 0, 1, 0, 0], chong = [], hop = [], f = r[1].fnArray, a = r[1].argsArray;
        for (var i = 0; i < f.length; i++) {
          if (f[i] === O.save) chong.push(ctm.slice());
          else if (f[i] === O.restore) ctm = chong.pop() || ctm;
          else if (f[i] === O.transform) ctm = nhan(ctm, a[i]);
          else if (f[i] === O.paintFormXObjectBegin) { chong.push(ctm.slice()); if (a[i] && a[i][0]) ctm = nhan(ctm, a[i][0]); }
          else if (f[i] === O.paintFormXObjectEnd) ctm = chong.pop() || ctm;
          else if (f[i] === O.paintImageXObject || f[i] === O.paintInlineImageXObject || f[i] === O.paintJpegXObject) {
            var m = pdfjs.Util.transform(vp.transform, ctm), xs = [m[4], m[0] + m[4], m[2] + m[4], m[0] + m[2] + m[4]], ys = [m[5], m[1] + m[5], m[3] + m[5], m[1] + m[3] + m[5]];
            var b = { x0: Math.max(0, Math.min.apply(null, xs)), x1: Math.min(vp.width, Math.max.apply(null, xs)), y0: Math.max(0, Math.min.apply(null, ys)), y1: Math.min(vp.height, Math.max.apply(null, ys)) };
            if (b.x1 - b.x0 > 40 && b.y1 - b.y0 > 30 && !((b.x1 - b.x0) > vp.width * 0.92 && (b.y1 - b.y0) > vp.height * 0.92)) hop.push(b);
          }
        }
        return { cv: cv, dong: lines, anh: hop };
      });
    });
  }
  function catVung(cv, x0, y0, x1, y1) { var c = canvas(x1 - x0, y1 - y0); c.getContext("2d").drawImage(cv, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height); return c; }
  function ghepDoc(ds, nhanDs) {
    var W = Math.max.apply(null, ds.map(function (c) { return c.width; })), cao = nhanDs ? 34 : 8, H = ds.reduce(function (t, c) { return t + c.height + cao; }, 0), ra = canvas(W, H), g = ra.getContext("2d"), y = 0;
    ds.forEach(function (c, i) { if (nhanDs) { g.fillStyle = "#000"; g.font = "bold 24px 'Times New Roman', serif"; g.fillText(nhanDs[i], 8, y + 26); } y += cao; g.drawImage(c, (W - c.width) / 2, y); y += c.height; });
    return ra;
  }
  function nhapPdf(f, chiGoc) {
    var P = { trang: [] }, pdfjsLib;
    return napPdfJs().then(function (pj) { pdfjsLib = pj; return f.arrayBuffer(); }).then(function (b) { return pdfjsLib.getDocument({ data: b }).promise; }).then(function (pdf) {
      if (pdf.numPages > 80) throw new Error("PDF dài " + pdf.numPages + " trang. Cô tách ra, mỗi lần không quá 80 trang.");
      var chuoi = Promise.resolve();
      for (var i = 1; i <= pdf.numPages; i++) (function (so) { chuoi = chuoi.then(function () { bao("Đang đọc trang PDF " + so + "/" + pdf.numPages + "…"); return docTrang(pdfjsLib, pdf, so).then(function (t) { P.trang.push(t); }); }); })(i);
      return chuoi;
    }).then(function () {
      var dong = []; P.trang.forEach(function (t) { dong = dong.concat(t.dong); });
      if (!dong.length) throw new Error("PDF này là bản scan (chỉ có ảnh chụp trang, không có chữ) nên không tách câu tự động được. Cô gửi tệp cho Niu đọc.");
      var R = L.tachCau(dong), daDung = {};
      var dau = R.cau.map(function (q) { return q.tu; });
      var cau = R.cau.map(function (q, i) {
        var c = cauNhap(q, f.name), manh = [], tr0 = dong[q.tu].trang, tr1 = dong[q.den].trang, sauCung = dong[q.den + 1];
        for (var s = tr0; s <= tr1; s++) {
          var t = P.trang[s - 1], H = t.cv.height;
          var y0 = s === tr0 ? Math.max(0, dong[q.tu].y0 - 8) : H * 0.03;
          var y1 = s < tr1 ? H * 0.96 : sauCung && sauCung.trang === s ? Math.max(sauCung.y0 - 4, dong[q.den].y1 + 4) : H * 0.96;
          if (y1 - y0 > 12) manh.push({ s: s, y0: y0, y1: y1 });
        }
        c.goc = raUrl(ghepDoc(manh.map(function (m) { return catVung(P.trang[m.s - 1].cv, 0, m.y0, P.trang[m.s - 1].cv.width, m.y1); })));
        if (!chiGoc) {
          manh.forEach(function (m) { P.trang[m.s - 1].anh.forEach(function (b, j) { var giua = (b.y0 + b.y1) / 2; if (giua >= m.y0 && giua <= m.y1) { daDung[m.s + ":" + j] = 1; c.hinh.push({ u: raUrl(catVung(P.trang[m.s - 1].cv, b.x0, b.y0, b.x1, b.y1)), vet: "", o: "đề", dung: true }); } }); });
          c.canh.push("lấy từ PDF: chữ trong công thức (phân số, căn, chỉ số) thường vỡ, cô so với ảnh gốc và gõ lại trong $...$");
        }
        return c;
      });
      var tr = { ten: f.name, kieu: "PDF", cau: cau.length, doiChieu: [], ngoai: [] };
      var tong = 0; P.trang.forEach(function (t, i) { tong += t.anh.length; t.anh.forEach(function (b, j) { if (!daDung[(i + 1) + ":" + j] && !chiGoc) tr.ngoai.push({ gan: "trang " + (i + 1), u: raUrl(catVung(t.cv, b.x0, b.y0, b.x1, b.y1)), ghi: "ảnh nằm ngoài các câu" }); }); });
      if (!chiGoc) { tr.doiChieu.push({ ten: "Ảnh (hình vẽ bằng nét trong PDF không đếm được: cô cắt từ ảnh gốc)", tep: tong, doc: tong, trongCau: Object.keys(daDung).length }); tr.ghiChu = "PDF không có cấu trúc công thức. Mọi câu đều phải so với ảnh gốc."; }
      return { tep: tr, cau: cau, dau: dau };
    });
  }
  /* có cả Word lẫn PDF: gắn ảnh vùng câu trong PDF vào câu Word tương ứng để đối chiếu */
  function ganGoc(word, pdf) {
    var dung = {}, n = 0;
    function khoaNgan(c) { return L.chuanHoa(String(c.de).replace(/\$[^$]*\$/g, "").replace(/⟦thiếu⟧/g, "")).replace(/[^a-zà-ỹđ]/g, "").slice(0, 40); }
    word.forEach(function (c) {
      var k = khoaNgan(c), tot = -1, diem = 0;
      pdf.forEach(function (p, i) { if (dung[i] || p.so !== c.so) return; var kp = khoaNgan(p), j = 0; while (j < k.length && k[j] === kp[j]) j++; var d = 1 + j; if (d > diem) { diem = d; tot = i; } });
      if (tot >= 0 && diem > Math.min(12, k.length)) { dung[tot] = 1; c.goc = pdf[tot].goc; n++; }
    });
    return n;
  }

  /* ---------- lọc trùng ---------- */
  function dangKho(q, ten, vet) {
    return { dang: q.dang, de: q.dang === "ds" ? (q.ds.dan || q.de) : q.de, pa: q.tn ? q.tn.phuong_an : null, y: q.ds ? q.ds.y.map(function (y) { return y.noi_dung; }) : null,
      dap: q.tn ? q.tn.dap_an : q.ds ? q.ds.y.map(function (y) { return y.dung ? "D" : "S"; }).join("") : q.tln ? String(q.tln.dap_so) : "", hinh: vet || (q.anh ? ["kho:" + q.anh] : []), ten: ten };
  }
  function dsCu() {
    var ra = [];
    TD.kho().forEach(function (c) { c.bai.forEach(function (b) { b.cau_hoi.forEach(function (q) { if (/^NH-/.test(q.id)) return; if (q.dang === "tn" ? q.tn : q.dang === "ds" ? q.ds : q.tln) ra.push(dangKho(q, "ngân hàng: " + q.id)); }); }); });
    KHO.cau.forEach(function (x) { ra.push(dangKho(x.q, "đã nhập: " + x.q.id, x.vet)); });
    return ra;
  }
  function locTrung(cau) {
    var moi = cau.map(function (c) { return { dang: c.dang, de: c.de, pa: c.pa, y: c.y, dap: c.dap, hinh: c.hinh.filter(function (h) { return h.dung; }).map(function (h) { return h.vet || h.u; }), coThieu: c.thieu.some(function (t) { return t.o !== "lời giải"; }), ten: "câu " + c.so + " của " + c.tep }; });
    var kq = L.locTrung(moi, dsCu()), giu = [], bo = [];
    cau.forEach(function (c, i) {
      if (c.dang !== "tl" && kq[i].trung) { bo.push({ cau: c, voi: kq[i].trung.ten }); return; }
      c.nghi = kq[i].nghi; giu.push(c);
    });
    return { giu: giu, bo: bo };
  }

  /* ---------- tự kiểm (vòng 1) ---------- */
  function loiCongThuc(s) {
    var ra = [], phan = String(s || "");
    if ((phan.match(/\$/g) || []).length % 2) ra.push("thừa hoặc thiếu một dấu $");
    (phan.match(/\$[^$]+\$/g) || []).forEach(function (t) {
      var tex = t.slice(1, -1);
      try { window.katex.renderToString(tex, { throwOnError: true, strict: false }); if (!/^<m:oMath>./.test(TD.omml(tex))) throw 0; } catch (e) { ra.push("công thức không dựng được: " + tex); }
    });
    return ra;
  }
  function kiem(c) {
    var loi = [], canh = c.canh.slice();
    var chu = [c.de].concat(c.pa || [], c.y || []);
    if (c.dang === "tl") loi.push("câu tự luận: ngân hàng ra đề chỉ nhận 3 dạng trắc nghiệm (cô đổi dạng nếu nhận nhầm)");
    if (!String(c.de).trim()) loi.push("đề trống");
    if (chu.some(function (s) { return /⟦thiếu⟧/.test(s); })) loi.push("còn chỗ ⟦thiếu⟧: cô gõ lại vào đúng chỗ đó");
    chu.concat([c.giai]).forEach(function (s) { loiCongThuc(String(s || "").replace(/⟦thiếu⟧/g, "")).forEach(function (x) { loi.push(x); }); });
    if (c.dang === "tn") { if (!c.pa || c.pa.some(function (p) { return !String(p).trim(); })) loi.push("chưa đủ 4 phương án có nội dung"); if (!/^[ABCD]$/.test(c.dap)) loi.push("chưa có đáp án"); }
    if (c.dang === "ds") { if (!c.y || c.y.some(function (p) { return !String(p).trim(); })) loi.push("chưa đủ 4 ý"); if (!/^[DS]{4}$/.test(c.dap)) loi.push("chưa chọn đủ Đúng/Sai cho 4 ý"); }
    if (c.dang === "tln") { var d = String(c.dap).trim().replace(".", ","); if (!/^-?\d+(,\d+)?$/.test(d)) loi.push("đáp số phải là một số"); else if (d.length > 4) loi.push("đáp số dài quá 4 ô của phiếu"); }
    var coHinh = c.hinh.some(function (h) { return h.dung; });
    if (!coHinh && /hình (vẽ|bên|dưới|sau|trên)|đồ thị|như hình|sơ đồ/i.test(chu.join(" "))) canh.push("đề nhắc tới hình/đồ thị nhưng câu không có ảnh nào");
    c.thieu.forEach(function (t) { canh.push("KHÔNG ĐỌC ĐƯỢC ở " + t.o + ": " + t.ghi); });
    if (c.hinh.some(function (h) { return h.dung && /^(phương án|ý)/.test(h.o); })) canh.push("có ảnh nằm ở phương án/ý: ảnh sẽ được ghép chung dưới đề, mỗi ảnh ghi nhãn; cô kiểm thứ tự");
    c.nghi.forEach(function (x) { canh.push("nghi trùng với " + x.ten + " (" + x.ly + ")"); });
    return { loi: loi, canh: canh, dat: !loi.length && (!canh.length || c.daXem) };
  }
  function nhomCua(c) { if (c.bo) return "bo"; if (c.daVao) return "vao"; var k = kiem(c); return k.loi.length ? "loi" : k.dat ? "dat" : "canh"; }

  /* ---------- nhập ---------- */
  function nhapTep(files) {
    var ds = Array.from(files), w = ds.filter(function (f) { return /\.docx$/i.test(f.name); }), p = ds.filter(function (f) { return /\.pdf$/i.test(f.name); }), khac = ds.length - w.length - p.length;
    if (!w.length && !p.length) { bao("Cô chọn tệp .docx hoặc .pdf (tệp .doc cũ: mở bằng Word rồi Lưu thành .docx)."); return; }
    if (w.length > 1 && p.length) { bao("Khi gửi kèm PDF để đối chiếu, cô chọn mỗi lần một tệp Word và một tệp PDF của nó."); return; }
    if (N && N.cau.some(function (c) { return !c.daVao && !c.bo; }) && !confirm("Lượt nhập trước còn câu chưa đưa vào ngân hàng. Bỏ lượt đó và nhập tệp mới?")) return;
    dangDoc = true; bao("Đang đọc tệp…");
    var kq = [], goc = null;
    var chuoi = Promise.resolve();
    (w.length ? w : p).forEach(function (f) { chuoi = chuoi.then(function () { return (w.length ? nhapWord(f) : nhapPdf(f)).then(function (r) { kq.push(r); }); }); });
    if (w.length && p.length) chuoi = chuoi.then(function () { return nhapPdf(p[0], true).then(function (r) { goc = r; }); });
    chuoi.then(function () {
      var cau = [], tep = kq.map(function (r) { cau = cau.concat(r.cau); return r.tep; });
      if (goc) { var n = ganGoc(cau, goc.cau); tep.push({ ten: goc.tep.ten, kieu: "PDF đối chiếu", cau: goc.cau.length, doiChieu: [], ngoai: [], ghiChu: "Gắn được ảnh gốc cho " + n + "/" + cau.length + " câu." + (goc.cau.length !== cau.length ? " SỐ CÂU LỆCH (Word " + cau.length + ", PDF " + goc.cau.length + "): cô kiểm xem có sót câu không." : " Số câu hai tệp khớp nhau.") }); }
      if (!cau.length) throw new Error("Không thấy câu nào. Mỗi câu phải bắt đầu bằng chữ \"Câu 1\", \"Câu 2\"…");
      var lt = locTrung(cau);
      var cu = N || {};
      N = { tep: tep, khoi: cu.khoi || Object.keys(TD.cfg.khoi)[0], chuong: cu.chuong || 0, bai: cu.bai || 1, cau: lt.giu, trung: lt.bo.map(function (x) { return { voi: x.voi, cau: x.cau }; }), tong: cau.length, loc: "loi", trang: 0, luc: new Date().toLocaleString("vi-VN"), soThieu: khac };
      N.loc = ["loi", "canh", "dat"].filter(function (k) { return N.cau.some(function (c) { return nhomCua(c) === k; }); })[0] || "loi";
      dangDoc = false; ghi("nhap", N);
      bao("Đã đọc " + cau.length + " câu, tự bỏ " + lt.bo.length + " câu trùng." + (khac ? " Bỏ qua " + khac + " tệp không phải .docx/.pdf." : "") + " Cô duyệt bên dưới.");
      ve();
    }).catch(function (e) { dangDoc = false; bao("Chưa đọc được: " + e.message); });
  }

  /* ---------- đưa vào ngân hàng ---------- */
  function chuongCua(khoi) { return (TD.cfg.khoi[khoi] || { chuong: [] }).chuong; }
  function tenBai(khoi, tenChuong, ma) {
    var t = "";
    TD.kho().forEach(function (c) { if (c.ten.indexOf("Khối " + khoi + " ") === 0 && c.ten.slice(-tenChuong.length) === tenChuong) c.bai.forEach(function (b) { if (b.ma === ma) t = b.ten; }); });
    return t || "Bài " + ma.slice(1);
  }
  function anhChung(c) {
    var h = c.hinh.filter(function (x) { return x.dung; });
    if (!h.length) return Promise.resolve("");
    if (h.length === 1) return Promise.resolve(h[0].u);
    return Promise.all(h.map(function (x) { return napAnh(x.u); })).then(function (imgs) {
      var coNhan = h.some(function (x) { return x.o !== "đề"; });
      return raUrl(ghepDoc(imgs.map(function (i) { return veAnh(i); }), coNhan ? h.map(function (x) { return x.o === "đề" ? "" : x.o.replace("phương án ", "Hình ").replace("ý ", "Hình ý "); }) : null));
    });
  }
  function vaoKho(ds) {
    var chuong = chuongCua(N.khoi)[N.chuong]; if (!chuong) { bao("Cô chọn khối và chương trước."); return; }
    var chuoi = Promise.resolve(), n = 0, trungId = 0;
    ds.forEach(function (c) {
      chuoi = chuoi.then(function () {
        return Promise.all([anhChung(c), bamChu(L.khoa(c) + c.hinh.filter(function (h) { return h.dung; }).map(function (h) { return h.vet || h.u; }).join())]).then(function (r) {
          var id = "NH-" + r[1].slice(0, 10), ma = "B" + (c.baiSo || N.bai);
          if (KHO.cau.some(function (x) { return x.q.id === id; })) { c.daVao = true; trungId++; return; }
          var q = { id: id, dang: c.dang, muc: "", nguon: "Cô nhập từ " + c.tep + ", câu " + c.so, de: c.de.trim(), hinh: [], dau: "", sinh: null }, anh = {};
          if (r[0]) { q.anh = "nhap/" + id; anh[q.anh] = r[0]; }
          if (c.dang === "tn") q.tn = { phuong_an: c.pa.map(function (p) { return p.trim(); }), dap_an: c.dap, giai_thich: c.giai || "" };
          else if (c.dang === "ds") q.ds = { dan: q.de, y: c.y.map(function (t, j) { return { nhan: "abcd"[j], noi_dung: t.trim(), dung: c.dap[j] === "D", giai_thich: "" }; }), loi_giai: c.giai || "" };
          else q.tln = { dap_so: parseFloat(c.dap.replace(",", ".")), don_vi: "", dung_sai: 0, cach_giai: c.giai || "" };
          KHO.cau.push({ khoi: N.khoi, chuong: chuong.ten, bai: ma, baiTen: tenBai(N.khoi, chuong.ten, ma), q: q, anh: anh, vet: c.hinh.filter(function (h) { return h.dung; }).map(function (h) { return h.vet || h.u; }), goc: c.goc || "", vong2: false });
          c.daVao = true; n++;
        });
      });
    });
    chuoi.then(function () { ghi("nhap", N); bao("Đã đưa " + n + " câu vào ngân hàng" + (trungId ? ", " + trungId + " câu đã có sẵn" : "") + ". Cô chọn bài ở phần trên để ra đề. Nhớ bấm \"Tải gói cho Niu soát\" để làm vòng 2."); luuKho(); });
  }

  /* ---------- gói soát vòng 2 ---------- */
  function taiGoi() {
    var goi = { loai: "hsdh-goi-nhap-de", luc: new Date().toISOString(), kho: KHO.cau, nhap: N };
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(goi)], { type: "application/json" }));
    a.download = "goi-soat-de-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove();
    bao("Đã tải gói. Cô mở phiên làm việc với Niu, gửi tệp này và nhắn: \"Niu ơi soát vòng 2 gói đề này\".");
  }
  function napGoi(f) {
    f.text().then(function (t) {
      var g = JSON.parse(t); if (g.loai !== "hsdh-goi-nhap-de" || !Array.isArray(g.kho)) throw new Error("không phải gói nhập đề");
      var theo = {}; KHO.cau.forEach(function (x, i) { theo[x.q.id] = i; });
      var them = 0, sua = 0;
      g.kho.forEach(function (x) { if (!x.q || !x.q.id) return; if (theo[x.q.id] == null) { KHO.cau.push(x); them++; } else if (x.vong2) { KHO.cau[theo[x.q.id]] = x; sua++; } });
      (g.xoa || []).forEach(function (id) { KHO.cau = KHO.cau.filter(function (x) { return x.q.id !== id; }); });
      bao("Đã nạp gói: thêm " + them + " câu, cập nhật " + sua + " câu đã qua vòng 2" + ((g.xoa || []).length ? ", bỏ " + g.xoa.length + " câu" : "") + "."); luuKho();
    }).catch(function (e) { bao("Không nạp được gói: " + e.message); });
  }

  /* ---------- giao diện ---------- */
  var TEN_DANG = { tn: "Nhiều lựa chọn", ds: "Đúng/Sai", tln: "Trả lời ngắn", tl: "Tự luận" };
  function opt(v, t, chon) { return '<option value="' + esc(v) + '"' + (String(v) === String(chon) ? " selected" : "") + ">" + esc(t) + "</option>"; }
  function xemTruoc(c) {
    var h = '<div>' + TD.T(c.de).replace(/\n/g, "<br>") + "</div>";
    c.hinh.forEach(function (x) { if (x.dung) h += '<img alt="Hình trong đề" src="' + x.u + '">'; });
    if (c.dang === "tn" && c.pa) h += '<div class="opts">' + c.pa.map(function (p, i) { return "<div" + (c.dap === "ABCD"[i] ? ' class="tdDung"' : "") + "><b>" + "ABCD"[i] + ".</b> " + TD.T(p) + "</div>"; }).join("") + "</div>";
    if (c.dang === "ds" && c.y) h += '<ol class="ys" type="a">' + c.y.map(function (p, j) { var d = (c.dap || "")[j]; return "<li>" + TD.T(p) + (d === "D" ? ' <b class="tdD">Đúng</b>' : d === "S" ? ' <b class="tdS">Sai</b>' : " <b>?</b>") + "</li>"; }).join("") + "</ol>";
    if (c.dang === "tln") h += '<div class="tdDung">Đáp số: <b>' + esc(c.dap || "?") + "</b></div>";
    if (c.giai) h += '<details><summary class="muted">Lời giải</summary>' + TD.T(c.giai).replace(/\n/g, "<br>") + "</details>";
    return h;
  }
  function baoLoi(c) {
    var k = kiem(c);
    return (k.loi.length ? '<div class="ndLoi">✖ ' + k.loi.map(esc).join("<br>✖ ") + "</div>" : "") +
      (k.canh.length ? '<div class="warn">⚠ ' + k.canh.map(esc).join("<br>⚠ ") + "</div>" + '<label class="tdChk"><input type="checkbox" data-ndf="daXem"' + (c.daXem ? " checked" : "") + "> <b>Cô đã đối chiếu với bản gốc, các cảnh báo trên không còn vấn đề</b></label>" : "") +
      (k.dat ? '<div class="ndOk">✔ Đạt vòng 1' + (c.cachNhan ? " · đáp án nhận từ " + esc(c.cachNhan) : "") + "</div>" : "");
  }
  function theCau(c, i) {
    var o = function (f, v, rows) { return '<textarea data-ndf="' + f + '" rows="' + rows + '">' + esc(v) + "</textarea>"; };
    var h = '<div class="card ndCau" data-ndi="' + i + '"><div class="row" style="margin:0 0 6px"><b>Câu ' + c.so + '</b><span class="tag m">' + esc(c.tep) + "</span>" +
      '<select data-ndf="dang" aria-label="Dạng câu">' + Object.keys(TEN_DANG).map(function (d) { return opt(d, TEN_DANG[d], c.dang); }).join("") + "</select>" +
      '<label class="muted">Bài <input type="number" min="1" max="60" data-ndf="baiSo" value="' + (c.baiSo || "") + '" placeholder="' + N.bai + '" style="width:62px"></label><span class="sp"></span>' +
      (c.daVao ? '<span class="tag">✔ đã vào ngân hàng</span>' : '<button class="link" data-nd="' + (c.bo ? "lay" : "boCau") + '">' + (c.bo ? "Lấy lại" : "Bỏ câu này") + "</button>") + "</div>";
    h += '<div class="ndHai"><div class="ndSua"><label>Đề (công thức đặt trong $…$)' + o("de", c.de, Math.min(8, 2 + Math.floor(c.de.length / 70))) + "</label>";
    if (c.dang === "tn") h += [0, 1, 2, 3].map(function (j) { return '<label class="ndMuc"><input type="radio" name="ndr' + i + '" data-ndf="dapTn" value="' + "ABCD"[j] + '"' + (c.dap === "ABCD"[j] ? " checked" : "") + ' title="Chọn làm đáp án đúng"> <b>' + "ABCD"[j] + '</b><input data-ndf="pa' + j + '" value="' + esc((c.pa || [])[j] || "") + '"></label>'; }).join("");
    if (c.dang === "ds") h += [0, 1, 2, 3].map(function (j) { var d = (c.dap || "")[j]; return '<label class="ndMuc"><b>' + "abcd"[j] + ')</b><input data-ndf="y' + j + '" value="' + esc((c.y || [])[j] || "") + '"><select data-ndf="ds' + j + '">' + opt("?", "?", d || "?") + opt("D", "Đúng", d) + opt("S", "Sai", d) + "</select></label>"; }).join("");
    if (c.dang === "tln") h += '<label>Đáp số<input data-ndf="dapTln" value="' + esc(c.dap) + '"></label>';
    h += "<label>Lời giải" + o("giai", c.giai, 2) + "</label>";
    h += '<div class="ndAnh">' + c.hinh.map(function (x, j) { return '<figure><img alt="Ảnh ' + (j + 1) + '" src="' + x.u + '"><figcaption><label><input type="checkbox" data-ndf="hinh' + j + '"' + (x.dung ? " checked" : "") + "> in trong đề</label> <span class=\"muted\">" + esc(x.o) + "</span></figcaption></figure>"; }).join("") +
      '<label class="link">+ Thêm ảnh từ máy<input type="file" accept="image/*" data-ndf="themAnh" hidden></label></div></div>';
    h += '<div class="ndXem"><div class="muted">Xem trước (như khi ra đề)</div><div class="ndTruoc">' + xemTruoc(c) + "</div>" +
      (c.goc ? '<div class="muted">Bản gốc trong PDF. <b>Kéo chuột trên ảnh để cắt hình minh họa</b> còn thiếu.</div><div class="ndGocAnh"><img alt="Bản gốc câu ' + c.so + '" src="' + c.goc + '" draggable="false"><i></i></div>' : "") + "</div></div>";
    return h + '<div class="ndKq">' + baoLoi(c) + "</div></div>";
  }
  var MOI = 10;
  function htmlDuyet() {
    var h = "";
    h += '<div class="card"><b>Đối chiếu để không sót</b> <span class="muted">(lượt nhập ' + esc(N.luc) + ")</span>";
    N.tep.forEach(function (t) {
      h += '<div style="margin-top:6px"><b>' + esc(t.ten) + "</b> · " + t.kieu + " · " + t.cau + " câu";
      if (t.doiChieu.length) h += '<div class="tdBang"><table><tr><th>Nội dung</th><th>Đếm trong tệp</th><th>Đọc được</th><th>Nằm trong câu</th></tr>' + t.doiChieu.map(function (d) { var lech = d.tep !== d.doc; return "<tr><td>" + esc(d.ten) + "</td><td>" + d.tep + "</td><td" + (lech ? ' class="tdThieu"' : "") + ">" + d.doc + (lech ? " ⚠ lệch" : "") + "</td><td>" + (d.trongCau != null ? d.trongCau : "—") + "</td></tr>"; }).join("") + "</table></div>";
      if (t.ghiChu) h += '<div class="muted">' + esc(t.ghiChu) + "</div>";
      if (t.ngoai.length) h += "<details><summary class=\"warn\">⚠ " + t.ngoai.length + " ảnh/hình KHÔNG thuộc câu nào, cô xem có ảnh minh họa nào bị bỏ ra không</summary>" + t.ngoai.map(function (x) { return '<div class="ndNgoai">' + (x.u ? '<img alt="" src="' + x.u + '">' : "") + '<span class="muted">' + esc(x.ghi) + " · gần chỗ: " + esc(x.gan || "(dòng trống)") + "</span></div>"; }).join("") + "</details>";
      h += "</div>";
    });
    if (N.trung.length) h += "<details><summary><b>Đã tự bỏ " + N.trung.length + " câu trùng</b> (giống hệt chữ, hình và đáp án)</summary><ul>" + N.trung.map(function (x, i) { return "<li>Câu " + x.cau.so + ": " + TD.T(x.cau.de.slice(0, 140)) + ' <span class="muted">trùng với ' + esc(x.voi) + '</span> <button class="link" data-nd="khoiPhuc" data-i="' + i + '">Giữ lại</button></li>'; }).join("") + "</ul></details>";
    h += "</div>";
    var dem = { loi: 0, canh: 0, dat: 0, vao: 0, bo: 0 }; N.cau.forEach(function (c) { dem[nhomCua(c)]++; });
    h += '<div class="card"><div class="tdLuoi"><label>Đưa vào khối<select id="ndKhoi">' + Object.keys(TD.cfg.khoi).map(function (k) { return opt(k, "Khối " + k, N.khoi); }).join("") + "</select></label>" +
      '<label>Chương<select id="ndChuong">' + chuongCua(N.khoi).map(function (c, i) { return opt(i, (i + 1) + ". " + c.ten, N.chuong); }).join("") + "</select></label>" +
      '<label>Bài số (cho câu không ghi bài)<input id="ndBai" type="number" min="1" max="60" value="' + N.bai + '"></label></div>' +
      '<div class="row" style="margin:0"><button class="go" data-nd="vaoHet"' + (dem.dat ? "" : " disabled") + ">Đưa " + dem.dat + ' câu đạt vào ngân hàng</button><span class="sp"></span><button data-nd="xoaLuot">🗑 Xóa lượt nhập này, nạp tệp khác</button></div></div>';
    h += '<div class="row">' + [["loi", "Cần sửa"], ["canh", "Cần đối chiếu"], ["dat", "Đạt"], ["vao", "Đã vào ngân hàng"], ["bo", "Đã bỏ"]].map(function (x) { return '<button data-nd="loc" data-k="' + x[0] + '"' + (N.loc === x[0] ? ' class="go"' : "") + ">" + x[1] + " (" + dem[x[0]] + ")</button>"; }).join("") + "</div>";
    var ds = []; N.cau.forEach(function (c, i) { if (nhomCua(c) === N.loc || N.giu === i) ds.push(i); });
    var soTrang = Math.max(1, Math.ceil(ds.length / MOI)); if (N.trang >= soTrang) N.trang = soTrang - 1;
    var nut = soTrang > 1 ? '<div class="row"><button data-nd="trang" data-k="-1"' + (N.trang ? "" : " disabled") + ">‹ Trước</button><span>Trang " + (N.trang + 1) + "/" + soTrang + '</span><button data-nd="trang" data-k="1"' + (N.trang < soTrang - 1 ? "" : " disabled") + ">Sau ›</button></div>" : "";
    h += nut + ds.slice(N.trang * MOI, (N.trang + 1) * MOI).map(function (i) { return theCau(N.cau[i], i); }).join("") + (ds.length ? "" : '<p class="muted">Không có câu nào trong mục này.</p>') + nut;
    return h;
  }
  function htmlTrong() {
    var daV2 = KHO.cau.filter(function (x) { return x.vong2; }).length;
    var h = '<div class="card ndKhung"><div class="row" style="margin:0 0 6px"><b>📄 Nhập đề từ Word / PDF</b><span class="sp"></span><button class="link" data-nd="dong">Đóng</button></div>' +
      '<p class="muted">Chọn tệp <b>Word (.docx)</b> hoặc <b>PDF</b>. Tốt nhất chọn cùng lúc tệp Word và bản PDF xuất từ chính nó: Word cho công thức và ảnh gốc, PDF để đối chiếu từng câu. Tệp được đọc ngay trên máy cô, không gửi đi đâu.</p>' +
      '<div class="row" style="margin:0"><label class="ndChon">Chọn tệp đề<input type="file" id="ndTep" accept=".docx,.pdf" multiple></label><button data-nd="goi"' + (KHO.cau.length || N ? "" : " disabled") + '>⬇ Tải gói cho Niu soát (vòng 2)</button><label class="ndChon">Nạp gói<input type="file" id="ndGoiTep" accept=".json"></label></div>' +
      '<div id="ndMsg" class="muted" role="status">' + esc(bao_) + "</div>" +
      '<div class="muted"><b>' + KHO.cau.length + " câu</b> cô đã nhập đang nằm trong ngân hàng của trình duyệt này (" + daV2 + " đã qua vòng 2). Câu nhập chưa có trên máy khác và mất khi xóa dữ liệu trình duyệt: tải gói để giữ.</div>";
    if (KHO.cau.length) h += "<details><summary>Xem hoặc xóa câu đã nhập</summary><ul>" + KHO.cau.map(function (x, i) { return "<li><span class=\"tag m\">" + x.q.id + "</span> Khối " + x.khoi + " · " + esc(x.baiTen) + " · " + TEN_DANG[x.q.dang] + (x.vong2 ? " · ✔ vòng 2" : " · chờ vòng 2") + ": " + TD.T(x.q.de.slice(0, 120)) + ' <button class="link" data-nd="xoaKho" data-i="' + i + '">Xóa</button></li>'; }).join("") + "</ul></details>";
    return h + "</div>";
  }
  function noiDung() { return MO ? htmlTrong() + (N ? htmlDuyet() : "") : ""; }
  function html() { return '<div class="row noprint"><button data-nd="mo">📄 Nhập đề từ Word / PDF' + (KHO.cau.length ? " (đã nhập " + KHO.cau.length + " câu)" : "") + '</button></div><div id="ndGoc">' + noiDung() + "</div>"; }
  function ve() { var e = $("ndGoc"); if (!e) return; var y = window.scrollY; e.innerHTML = noiDung(); window.scrollTo(0, y); }
  function veCau(the, c) { the.querySelector(".ndTruoc").innerHTML = xemTruoc(c); the.querySelector(".ndKq").innerHTML = baoLoi(c); }

  /* ---------- sự kiện ---------- */
  function cauCua(t) { var the = t.closest(".ndCau"); if (!the || !N) return null; var i = +the.getAttribute("data-ndi"); return { the: the, c: N.cau[i], i: i }; }
  function sua(t, f, x) {
    var c = x.c;
    if (f === "de" || f === "giai") c[f] = t.value;
    else if (/^pa\d$/.test(f)) { c.pa = c.pa || ["", "", "", ""]; c.pa[+f[2]] = t.value; }
    else if (/^y\d$/.test(f)) { c.y = c.y || ["", "", "", ""]; c.y[+f[1]] = t.value; }
    else if (f === "dapTn") c.dap = t.value;
    else if (f === "dapTln") c.dap = t.value.trim();
    else if (/^ds\d$/.test(f)) { var d = (c.dap && c.dap.length === 4 ? c.dap : "????").split(""); d[+f[2]] = t.value; c.dap = d.join(""); }
    else if (f === "daXem") c.daXem = t.checked;
    else if (f === "baiSo") c.baiSo = parseInt(t.value, 10) || 0;
    else if (/^hinh\d+$/.test(f)) c.hinh[+f.slice(4)].dung = t.checked;
    else return false;
    if (c.daVao) { c.daVao = false; bao("Câu " + c.so + " đã sửa: cô bấm đưa vào ngân hàng lại. Bản cũ vẫn còn trong ngân hàng, cô xóa ở mục \"Xem hoặc xóa câu đã nhập\"."); }
    if (f !== "daXem") c.daXem = false;
    N.giu = x.i; /* đang sửa thì không cho câu nhảy khỏi trang */
    luuNhap(); return true;
  }
  document.addEventListener("input", function (e) {
    var t = e.target, f = t.getAttribute && t.getAttribute("data-ndf"); if (!f || (t.type !== "text" && t.tagName !== "TEXTAREA" && t.type !== "number")) return;
    var x = cauCua(t); if (x && sua(t, f, x)) veCau(x.the, x.c);
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t.closest || !t.closest("#ndGoc")) return;
    if (t.id === "ndTep") { if (!dangDoc && t.files.length) nhapTep(t.files); t.value = ""; return; }
    if (t.id === "ndGoiTep") { if (t.files[0]) napGoi(t.files[0]); t.value = ""; return; }
    if (t.id === "ndKhoi") { N.khoi = t.value; N.chuong = 0; luuNhap(); ve(); return; }
    if (t.id === "ndChuong") { N.chuong = +t.value; luuNhap(); return; }
    if (t.id === "ndBai") { N.bai = Math.max(1, parseInt(t.value, 10) || 1); luuNhap(); return; }
    var f = t.getAttribute("data-ndf"), x = f && cauCua(t); if (!x) return;
    if (f === "themAnh") {
      if (!t.files[0]) return; var u = URL.createObjectURL(t.files[0]);
      napAnh(u).then(function (img) { x.c.hinh.push({ u: raUrl(veAnh(img)), vet: "", o: "đề", dung: true }); URL.revokeObjectURL(u); x.c.daXem = false; N.giu = x.i; luuNhap(); ve(); }).catch(function (er) { bao(er.message); });
      return;
    }
    if (f === "dang") { var c = x.c; c.dang = t.value; c.dap = ""; if (c.dang === "tn") c.pa = c.pa || c.y || ["", "", "", ""]; if (c.dang === "ds") c.y = c.y || c.pa || ["", "", "", ""]; N.giu = x.i; luuNhap(); ve(); return; }
    if (sua(t, f, x)) { if (/^hinh/.test(f)) veCau(x.the, x.c); else if (t.type === "radio" || t.type === "checkbox" || t.tagName === "SELECT") veCau(x.the, x.c); }
  });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-nd]"); if (!t) return;
    var a = t.getAttribute("data-nd"), x;
    if (a === "mo") { MO = !MO; daNap.then(ve); }
    else if (a === "dong") { MO = false; ve(); }
    else if (a === "goi") taiGoi();
    else if (a === "xoaLuot") {
      if (!confirm("Xóa lượt nhập đang duyệt, kể cả những chỗ cô đã sửa mà chưa đưa vào ngân hàng? Câu đã vào ngân hàng vẫn còn.")) return;
      clearTimeout(hen); N = null; ghi("nhap", null); bao_ = "Đã xóa lượt nhập. Cô bấm \"Chọn tệp đề\" để nạp tệp khác."; ve(); var k = $("ndGoc"); if (k) k.scrollIntoView();
    }
    else if (a === "loc") { N.loc = t.getAttribute("data-k"); N.trang = 0; N.giu = null; ve(); }
    else if (a === "trang") { N.trang += +t.getAttribute("data-k"); N.giu = null; ve(); var el = document.querySelector("#ndGoc .ndCau"); if (el) el.scrollIntoView(); }
    else if (a === "boCau" || a === "lay") { x = cauCua(t); x.c.bo = a === "boCau"; N.giu = null; luuNhap(); ve(); }
    else if (a === "khoiPhuc") { var m = N.trung.splice(+t.getAttribute("data-i"), 1)[0]; m.cau.nghi = [{ ten: m.voi, ly: "cô chọn giữ lại câu trùng" }]; N.cau.push(m.cau); luuNhap(); ve(); }
    else if (a === "vaoHet") { N.giu = null; vaoKho(N.cau.filter(function (c) { return nhomCua(c) === "dat"; })); }
    else if (a === "xoaKho") { var i = +t.getAttribute("data-i"); if (confirm("Xóa câu " + KHO.cau[i].q.id + " khỏi ngân hàng đã nhập?")) { KHO.cau.splice(i, 1); luuKho(); } }
  });
  /* kéo chuột trên ảnh gốc để cắt hình */
  var keo = null;
  function diem(e, r) { return { x: Math.max(0, Math.min(r.width, e.clientX - r.left)), y: Math.max(0, Math.min(r.height, e.clientY - r.top)) }; }
  document.addEventListener("pointerdown", function (e) {
    var k = e.target.closest && e.target.closest(".ndGocAnh"); if (!k || e.button) return;
    var img = k.querySelector("img"), r = img.getBoundingClientRect(); e.preventDefault();
    keo = { k: k, img: img, o: k.querySelector("i"), a: diem(e, r), b: null };
  });
  document.addEventListener("pointermove", function (e) {
    if (!keo) return; var b = keo.b = diem(e, keo.img.getBoundingClientRect()), a = keo.a, s = keo.o.style;
    s.display = "block"; s.left = Math.min(a.x, b.x) + "px"; s.top = Math.min(a.y, b.y) + "px"; s.width = Math.abs(b.x - a.x) + "px"; s.height = Math.abs(b.y - a.y) + "px";
  });
  document.addEventListener("pointerup", function () {
    if (!keo) return; var K = keo; keo = null; K.o.style.display = "none";
    if (!K.b || Math.abs(K.b.x - K.a.x) < 20 || Math.abs(K.b.y - K.a.y) < 20) return;
    var x = cauCua(K.k), r = K.img.getBoundingClientRect(), ty = K.img.naturalWidth / r.width;
    var cv = catVung(K.img, Math.min(K.a.x, K.b.x) * ty, Math.min(K.a.y, K.b.y) * ty, Math.max(K.a.x, K.b.x) * ty, Math.max(K.a.y, K.b.y) * ty);
    x.c.hinh.push({ u: raUrl(cv), vet: "", o: "đề", dung: true }); x.c.daXem = false; N.giu = x.i; luuNhap(); ve();
  });

  window.NhapDe = {
    init: function (api) { TD = api; daNap.then(function () { if (KHO.cau.length) TD.lamMoi(); }); }, html: html,
    /* cho tools/kiem_nhap_de.js */
    _: { kiem: kiem, cauNhap: cauNhap, locTrung: locTrung, datKho: function (ds) { KHO = { cau: ds }; xuatKho(); } }
  };
})();
