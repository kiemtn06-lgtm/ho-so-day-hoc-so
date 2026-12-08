/* Tải Word (.docx) cho các trang ôn tập có bản in: on-tap/k*-the-ly-thuyet-*.html và on-tap/k*-so-sanh-khai-niem.html.
   Các trang nạp tệp này bằng <script src="../nguon/lib/tai_word.js" defer></script> (sửa xong KHÔNG cần dựng lại hồ sơ).
   Tệp tự thêm hai nút "Word không đáp án" / "Word có đáp án" cạnh nút In (#inKhongNut, #inCoNut), và đổi đúng bản in dựng sẵn
   (#banKhong, #banCo trong #inbody) sang Word: bảng giữ nguyên, công thức KaTeX thành Equation (annotation LaTeX → MathML → OMML),
   đồ thị SVG thành ảnh PNG, ảnh trong thư mục hinh-k*-the tải kèm (trên mạng tải lại tệp ảnh; mở thẳng từ ổ đĩa
   thì lấy ảnh nhúng sẵn ở hinh-k*-the/anh.js, tạo bằng tools/tao_anh_the.js: chạy lại khi đổi ảnh). Phần công thức (omml) và gói zip chép từ nguon/lib/tao_de.js; sửa ở một nơi thì xem nơi kia.
   Bốn nút In và Tải Word CHỈ hiện trên máy của cô (máy thấy nút ✎ Sửa: localStorage hsdh_sua, bật bằng ?sua); học sinh không thấy.
   Kiểm thử: tools/kiem_tai_word.js (cần Chrome/Edge trên máy). */
(function () {
  "use strict";
  var SZ = 22, W = 10600;

  /* ---------- XML, chữ ---------- */
  function xe(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function cp(c, o) { var r = {}, k; for (k in c) r[k] = c[k]; for (k in o) r[k] = o[k]; return r; }
  function base(c) { return { b: c.b, i: c.i, sz: c.sz, col: c.col }; }
  function rpr(c) {
    var s = c.sz || SZ;
    return '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (c.b ? "<w:b/>" : "") + (c.i ? "<w:i/>" : "") + (c.col ? '<w:color w:val="' + c.col + '"/>' : "") +
      '<w:sz w:val="' + s + '"/><w:szCs w:val="' + s + '"/>' + (c.box ? '<w:bdr w:val="single" w:sz="6" w:space="0" w:color="000000"/>' : "") + (c.va ? '<w:vertAlign w:val="' + c.va + '"/>' : "") + "</w:rPr>";
  }
  function run(s, c) { return s ? "<w:r>" + rpr(c || {}) + '<w:t xml:space="preserve">' + xe(s) + "</w:t></w:r>" : ""; }
  var BR = "<w:r><w:br/></w:r>";
  function ppr(c) {
    return "<w:pPr>" + (c.keep ? "<w:keepNext/>" : "") + (c.bdrL ? '<w:pBdr><w:left w:val="single" w:sz="18" w:space="6" w:color="000000"/></w:pBdr>' : "") +
      '<w:spacing w:before="' + (c.tr || 0) + '" w:after="' + (c.sau == null ? 40 : c.sau) + '" w:line="259" w:lineRule="auto"/>' + (c.thut ? '<w:ind w:left="' + c.thut + '"/>' : "") + (c.jc ? '<w:jc w:val="' + c.jc + '"/>' : "") + "</w:pPr>";
  }
  var KE = '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="1" w:color="000000"/></w:pBdr><w:spacing w:before="0" w:after="100" w:line="60" w:lineRule="exact"/></w:pPr></w:p>';
  var CACH = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/></w:pPr></w:p>';

  /* ---------- LaTeX → OMML (chép từ tao_de.js) ---------- */
  function xmlParse(s) {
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
  function mrChu(s) { return s ? '<m:r><m:rPr><m:nor/></m:rPr><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="' + SZ + '"/><w:szCs w:val="' + SZ + '"/></w:rPr><m:t xml:space="preserve">' + xe(s) + "</m:t></m:r>" : ""; }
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
  var CHU_VIET = [];
  function om(n) {
    if (typeof n === "string") return mr(n, "p");
    var c = con(n), f = function (k) { return "<m:e>" + (c[k] ? om(c[k]) : "") + "</m:e>"; }, g = function (tag, k) { return "<m:" + tag + ">" + (c[k] ? om(c[k]) : "") + "</m:" + tag + ">"; };
    switch (n.t) {
      case "math": case "semantics": case "mrow": case "mstyle": case "mpadded": case "menclose": case "#": return c.map(om).join("");
      case "annotation": case "mphantom": return "";
      case "mi": { var s = chuCua(n), v = n.a.mathvariant; return mr(s, v === "bold" ? "b" : v === "bold-italic" ? "bi" : v === "normal" || s.length > 1 ? "p" : ""); }
      case "mn": return mr(chuCua(n), "p");
      case "mo": return mr(chuCua(n), "p");
      case "mtext": { if (/^ZZQ\d+$/.test(chuCua(n))) return mrChu(CHU_VIET[+chuCua(n).slice(3)]); var tx = chuCua(n).replace(/ /g, " "); return /[^\x00-\x7f]/.test(tx.replace(/\s/g, "")) ? mrChu(tx) : mr(tx, "p"); }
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
  function omml(tex, c) {
    var mml;
    CHU_VIET = [];
    tex = String(tex).replace(/\\(text|mathrm)\{([^{}]*[^\x00-\x7f][^{}]*)\}/g, function (m, l, s) { CHU_VIET.push(s.normalize("NFC")); return "\\text{ZZQ" + (CHU_VIET.length - 1) + "}"; });
    try { mml = window.katex.renderToString(tex.replace(/\^\\circ/g, "^{\\circ}"), { output: "mathml", throwOnError: true, strict: false }); }
    catch (e) { return run(tex, c); }
    var goc = xmlParse(mml.replace(/^<span[^>]*>|<\/span>$/g, "")), math = null;
    (function tim(n) { if (math || typeof n === "string") return; if (n.t === "math") { math = n; return; } n.c.forEach(tim); })(goc);
    return "<m:oMath>" + (math ? om(math) : "") + "</m:oMath>";
  }

  /* ---------- zip không nén (đủ cho docx) ---------- */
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

  /* ---------- ảnh ---------- */
  function coAnh(b) { /* [rộng, cao] theo điểm ảnh, từ tiêu đề PNG hoặc JPEG */
    if (b[0] === 0x89 && b[1] === 0x50) return [(b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0];
    var i = 2; while (i < b.length) { if (b[i] !== 0xFF) { i++; continue; } var mk = b[i + 1], L = b[i + 2] << 8 | b[i + 3]; if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) return [b[i + 7] << 8 | b[i + 8], b[i + 5] << 8 | b[i + 6]]; i += 2 + L; }
    return [400, 300];
  }
  function Doc() { this.anh = []; this.id = 1; }
  Doc.prototype.hinh = function (x, hienPx) { /* x = {b, ext}; hienPx = rộng hiển thị (px, 96 dpi) */
    var wh = coAnh(x.b), k = hienPx / wh[0], EMU = 9525, cx = Math.round(hienPx * EMU), cy = Math.round(wh[1] * k * EMU);
    var n = this.anh.length + 1, rid = "rIdA" + n, id = this.id++;
    this.anh.push({ ten: "media/hinh" + n + "." + x.ext, b: x.b, rid: rid });
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="Hinh ' + n + '"/>' +
      '<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="hinh' + n + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };
  Doc.prototype.zip = function (body) {
    var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="680" w:right="624" w:bottom="680" w:left="624" w:header="425" w:footer="425" w:gutter="0"/></w:sectPr></w:body></w:document>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="' + SZ + '"/><w:szCs w:val="' + SZ + '"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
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

  /* lấy byte ảnh: ưu tiên tải lại tệp (cần http/https), không được thì vẽ lên canvas (không được nếu mở từ ổ đĩa) */
  function laSvg(e) { return String(e.tagName).toLowerCase() === "svg"; }
  function canvasPng(cv) { return new Promise(function (ok) { try { cv.toBlob(function (bl) { if (!bl) return ok(null); bl.arrayBuffer().then(function (a) { ok({ b: new Uint8Array(a), ext: "png" }); }, function () { ok(null); }); }, "image/png"); } catch (x) { ok(null); } }); }
  function veSvg(s) { /* phần tử <svg> (trong trang, hoặc đọc từ tệp .svg) → PNG gấp đôi để nét */
    return new Promise(function (ok) {
      try {
        var vb = (s.getAttribute("viewBox") || "").trim().split(/\s+/).map(Number), w = (vb[2] || parseFloat(s.getAttribute("width")) || 460) * 2, h = (vb[3] || parseFloat(s.getAttribute("height")) || 290) * 2;
        var cl = s.cloneNode(true); cl.setAttribute("xmlns", "http://www.w3.org/2000/svg"); cl.setAttribute("width", w); cl.setAttribute("height", h);
        if (!cl.getAttribute("viewBox")) cl.setAttribute("viewBox", "0 0 " + w / 2 + " " + h / 2);
        var im = new Image();
        im.onload = function () {
          try {
            var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
            var cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h);
            canvasPng(cv).then(ok);
          } catch (x) { ok(null); }
        };
        im.onerror = function () { ok(null); };
        im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(cl));
      } catch (x) { ok(null); }
    });
  }
  /* mở trang thẳng từ ổ đĩa (file://): trình duyệt không cho đọc ảnh, nên lấy ảnh nhúng sẵn trong anh.js cùng thư mục (tools/tao_anh_the.js) */
  var DA_NAP = {};
  function daNhung(e) {
    var u = e.currentSrc || e.src, i = u.lastIndexOf("/");
    if (i < 0) return Promise.resolve(null);
    var dir = u.slice(0, i + 1), ten = decodeURIComponent(u.slice(i + 1).split(/[?#]/)[0]);
    function tra() {
      var d = window.HINH_THE && window.HINH_THE[ten], m = d && d.match(/^data:[^;]+;base64,(.*)$/);
      if (!m) return null;
      var s = atob(m[1]), b = new Uint8Array(s.length); for (var k = 0; k < s.length; k++) b[k] = s.charCodeAt(k);
      if (b[0] === 0x89 && b[1] === 0x50) return { b: b, ext: "png" };
      if (b[0] === 0xFF && b[1] === 0xD8) return { b: b, ext: "jpeg" };
      var r = new DOMParser().parseFromString(new TextDecoder().decode(b), "image/svg+xml").documentElement;
      return r && String(r.tagName).toLowerCase() === "svg" ? veSvg(r) : null;
    }
    if ((window.HINH_THE && window.HINH_THE[ten]) || DA_NAP[dir]) return Promise.resolve(tra());
    return new Promise(function (ok) {
      var s = document.createElement("script"); s.src = dir + "anh.js";
      s.onload = function () { DA_NAP[dir] = 1; ok(tra()); }; s.onerror = function () { DA_NAP[dir] = 1; ok(null); };
      document.head.appendChild(s);
    });
  }
  function byteImg(e) { /* tải lại tệp ảnh (cần http/https); .svg thì vẽ ra PNG; không tải được thì vẽ phần tử <img> lên canvas */
    var u = e.currentSrc || e.src;
    return fetch(u).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.arrayBuffer(); }).then(function (a) {
      var b = new Uint8Array(a);
      if (b[0] === 0x89 && b[1] === 0x50) return { b: b, ext: "png" };
      if (b[0] === 0xFF && b[1] === 0xD8) return { b: b, ext: "jpeg" };
      var d = new DOMParser().parseFromString(new TextDecoder().decode(b), "image/svg+xml"), r = d.documentElement;
      return r && String(r.tagName).toLowerCase() === "svg" ? veSvg(r) : null;
    }).catch(function () { return null; }).then(function (r) {
      return r || daNhung(e);
    }).then(function (r) {
      if (r) return r;
      try {
        if (!e.naturalWidth) return null;
        var cv = document.createElement("canvas"); cv.width = e.naturalWidth; cv.height = e.naturalHeight;
        var cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(e, 0, 0);
        return canvasPng(cv);
      } catch (x) { return null; }
    });
  }
  function chuanBiAnh(ban, X) {
    var ds = [].slice.call(ban.querySelectorAll("img,svg")).filter(function (e) { return !e.closest(".nguonh,.katex"); });
    return Promise.all(ds.map(function (e) { return (laSvg(e) ? veSvg(e) : byteImg(e)).then(function (r) { if (r) X.anh.set(e, r); }, function () {}); }));
  }
  function hinhXml(e, X, c) {
    var r = X.anh.get(e);
    if (!r) { X.thieu++; return run("[Hình: " + (e.getAttribute("alt") || "xem trên trang") + "]", cp(c, { i: true })); }
    var px = laSvg(e) ? (parseFloat(e.getAttribute("data-w")) || 240) : Math.min(parseFloat(e.style && e.style.width) || e.naturalWidth || 300, 300);
    return X.D.hinh(r, px);
  }

  /* ---------- HTML → đoạn văn ---------- */
  var BLOCK = { DIV: 1, SECTION: 1, P: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, TABLE: 1, UL: 1, OL: 1, LI: 1, HEADER: 1, FOOTER: 1, ARTICLE: 1 };
  function boQua(n) { return n.nodeType === 1 && (/^(SCRIPT|STYLE)$/.test(n.tagName) || (n.classList && n.classList.contains("nguonh"))); }
  function inl(n, c, buf, X) {
    if (n.nodeType === 3) { buf.push({ txt: n.nodeValue, c: c }); return; }
    if (n.nodeType !== 1 || boQua(n)) return;
    var t = n.tagName.toUpperCase(), k = n.classList;
    if (t === "BR") { buf.push({ xml: BR, br: 1 }); return; }
    if (k.contains("katex")) { var a = n.querySelector("annotation"); buf.push({ xml: a ? omml(a.textContent, c) : run(n.textContent, c) }); return; }
    if (t === "IMG" || t === "SVG") { buf.push({ xml: hinhXml(n, X, c) }); return; }
    if (t === "SPAN" && n.parentNode.classList && n.parentNode.classList.contains("ib-pool")) { /* nhóm từ: có khung, cách nhau */
      buf.push({ txt: " " + n.textContent.trim() + " ", c: cp(c, { box: true }) }, { txt: "  ", c: c }); return;
    }
    if (t === "SPAN" && k.contains("o")) { buf.push({ txt: "   ☐ ", c: c }); return; } /* ô vuông chọn A / B */
    var c2 = c;
    if (t === "B" || t === "STRONG") c2 = cp(c, { b: true });
    else if (t === "I" || t === "EM") c2 = cp(c, { i: true });
    else if (t === "SUB") c2 = cp(c, { va: "subscript" });
    else if (t === "SUP") c2 = cp(c, { va: "superscript" });
    [].forEach.call(n.childNodes, function (x) { inl(x, c2, buf, X); });
  }
  function gom(buf) { /* gộp khoảng trắng như trình duyệt, bỏ khoảng trắng đầu dòng / trước chỗ xuống dòng / cuối đoạn */
    var parts = [], truoc = true;
    buf.forEach(function (p) {
      if (p.xml != null) { parts.push(p); truoc = !!p.br; return; }
      var t = p.txt.replace(/[ \t\r\n\f]+/g, " ");
      if (truoc && t[0] === " ") t = t.slice(1);
      if (!t) return;
      parts.push({ t: t, c: p.c }); truoc = t[t.length - 1] === " ";
    });
    parts.forEach(function (p, i) { var s = parts[i + 1]; if (p.t != null && (!s || s.br)) p.t = p.t.replace(/ +$/, ""); });
    parts = parts.filter(function (p) { return p.xml != null || p.t; });
    return parts.length ? parts.map(function (p) { return p.xml != null ? p.xml : run(p.t, p.c); }).join("") : null;
  }
  function kieu(n, c) {
    var k = n.classList, t = n.tagName.toUpperCase(), o = {};
    if (k.contains("ib-dau")) o.sau = 40;
    if (k.contains("ib-td")) { o.b = true; o.sz = 30; o.keep = true; o.sau = 20; }
    if (k.contains("ib-ld")) { o.sz = 21; }
    if (k.contains("ib-hd")) { o.i = true; o.sz = 20; o.tr = 80; }
    if (/^H[1-6]$/.test(t)) { o.b = true; o.sz = 24; o.keep = true; o.tr = 200; o.sau = 20; }
    if (k.contains("sub")) { o.i = true; o.keep = true; o.sz = 21; }
    if (k.contains("giong") || k.contains("sam")) { o.bdrL = true; o.thut = 140; o.tr = 60; o.sau = 20; o.sz = 21; }
    if (k.contains("ref")) { o.sz = 19; o.col = "555555"; }
    if (k.contains("ib-nhom")) { o.tr = 100; o.sz = 21; }
    return cp(base(c), o);
  }
  function blocks(el, c, out, X) {
    var buf = [];
    function flush() { var x = gom(buf); buf = []; if (x != null) out.push("<w:p>" + ppr(c) + x + "</w:p>"); }
    [].forEach.call(el.childNodes, function (n) {
      if (n.nodeType === 3) { buf.push({ txt: n.nodeValue, c: c }); return; }
      if (n.nodeType !== 1 || boQua(n)) return;
      if (BLOCK[n.tagName.toUpperCase()]) { flush(); khoi(n, c, out, X); } else inl(n, c, buf, X);
    });
    flush();
  }
  function khoi(n, c, out, X) {
    var t = n.tagName.toUpperCase(), k = n.classList;
    if (t === "TABLE") { out.push(bang(n, c, X), CACH); return; }
    if (k.contains("ib-ten")) { /* "Họ tên: ........  Lớp: ........" */
      out.push("<w:p>" + ppr({ tr: 100, sau: 60 }) + run("Họ tên: " + "…".repeat(26) + "     Lớp: " + "…".repeat(9), { sz: 24 }) + "</w:p>"); return;
    }
    var c2 = kieu(n, c);
    blocks(n, c2, out, X);
    if (k.contains("ib-dau")) out.push(KE);
  }

  /* ---------- bảng ---------- */
  function bang(t, c, X) {
    var rows = [].slice.call(t.rows), ncot = 0, w = [], i, tong = 0, cs = 21;
    rows.forEach(function (r) { var s = 0; [].forEach.call(r.cells, function (x) { s += x.colSpan || 1; }); ncot = Math.max(ncot, s); });
    if (!ncot) return "";
    var col = 0;
    [].forEach.call(rows[0].cells, function (x) { /* rộng ghi sẵn ở dòng đầu: px hoặc % */
      var s = (x.style && x.style.width) || "";
      if ((x.colSpan || 1) === 1) { if (/px$/.test(s)) w[col] = Math.max(560, parseFloat(s) * 15); else if (/%$/.test(s)) w[col] = W * parseFloat(s) / 100; }
      col += x.colSpan || 1;
    });
    if (!w.some(function (x) { return x; }) && t.querySelector("td.k")) w[0] = W * 0.24; /* bảng so sánh: cột tiêu chí hẹp hơn */
    var dung = 0, chua = 0;
    for (i = 0; i < ncot; i++) { if (w[i]) dung += w[i]; else chua++; }
    for (i = 0; i < ncot; i++) if (!w[i]) w[i] = Math.max(900, Math.floor((W - dung) / chua));
    w = w.map(Math.round); w.forEach(function (x) { tong += x; });
    var vien = ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (k) { return "<w:" + k + ' w:val="single" w:sz="4" w:space="0" w:color="555555"/>'; }).join("");
    var x = '<w:tbl><w:tblPr><w:tblW w:w="' + tong + '" w:type="dxa"/><w:tblBorders>' + vien + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + w.map(function (v) { return '<w:gridCol w:w="' + v + '"/>'; }).join("") + "</w:tblGrid>";
    rows.forEach(function (r) {
      var dau = r.parentNode.tagName.toUpperCase() === "THEAD", cao = r.querySelector("td.o") ? '<w:trHeight w:val="620" w:hRule="atLeast"/>' : "";
      x += "<w:tr><w:trPr><w:cantSplit/>" + cao + (dau ? "<w:tblHeader/>" : "") + "</w:trPr>";
      var j = 0;
      [].forEach.call(r.cells, function (td) {
        var sp = td.colSpan || 1, wd = 0, k = td.classList, th = td.tagName.toUpperCase() === "TH", cc = { sz: cs };
        for (var q = 0; q < sp; q++) wd += w[j + q] || 0; j += sp;
        if (th || k.contains("k")) cc.b = true;
        if (k.contains("u")) { cc.b = true; cc.keep = true; cc.sz = cs + 1; }
        if (k.contains("tl") || k.contains("rong")) cc.jc = "center";
        var o = []; blocks(td, cc, o, X);
        if (!o.length) o.push("<w:p>" + ppr(cc) + "</w:p>");
        x += '<w:tc><w:tcPr><w:tcW w:w="' + wd + '" w:type="dxa"/>' + (sp > 1 ? '<w:gridSpan w:val="' + sp + '"/>' : "") + (th || k.contains("u") ? '<w:shd w:val="clear" w:color="auto" w:fill="EDEDED"/>' : "") + (k.contains("tl") ? '<w:vAlign w:val="center"/>' : "") + "</w:tcPr>" + o.join("") + "</w:tc>";
      });
      x += "</w:tr>";
    });
    return x + "</w:tbl>";
  }

  /* ---------- chính ---------- */
  function tao(idBan) { /* → Promise {b: Uint8Array, thieu: số hình không lấy được} */
    var ban = document.getElementById(idBan);
    if (!ban) return Promise.reject(new Error("Trang chưa có bản in " + idBan));
    var X = { anh: new Map(), D: new Doc(), thieu: 0 };
    return chuanBiAnh(ban, X).then(function () {
      var out = []; blocks(ban, { sz: SZ }, out, X);
      return { b: X.D.zip(out.join("")), thieu: X.thieu };
    });
  }
  function tenTep(co) { var f = (location.pathname.split("/").pop() || "on-tap").replace(/\.html?$/i, "").replace(/[^A-Za-z0-9-]+/g, "-"); return f + (co ? "-co-dap-an" : "-khong-dap-an") + ".docx"; }
  function tin(s) {
    var d = document.getElementById("twTin");
    if (!d) { d = document.createElement("div"); d.id = "twTin"; d.setAttribute("role", "status"); d.style.cssText = "position:fixed;left:50%;bottom:14px;transform:translateX(-50%);max-width:min(560px,92vw);background:#1e293b;color:#fff;font:600 13px/1.45 'Be Vietnam Pro',Arial,sans-serif;padding:10px 16px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.25);z-index:99999;pointer-events:none"; document.body.appendChild(d); }
    d.textContent = s; d.style.display = "block"; clearTimeout(d._t); d._t = setTimeout(function () { d.style.display = "none"; }, 9000);
  }
  function tai(co, nut) {
    var chu = nut.textContent; nut.disabled = true; nut.textContent = "Đang tạo Word…";
    tao(co ? "banCo" : "banKhong").then(function (r) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([r.b], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
      a.download = tenTep(co); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
      tin("Đã tải " + a.download + (r.thieu ? ". Có " + r.thieu + " hình chưa lấy được (ghi \"[Hình: …]\" trong Word): mở trang trên mạng (kiemtn06-lgtm.github.io) rồi tải lại để có đủ hình." : ". Công thức là Equation, bảng và hình như bản in."));
    }).catch(function (e) { tin("Chưa tạo được tệp Word: " + e.message); })
      .then(function () { nut.disabled = false; nut.textContent = chu; });
  }
  function mayCo() {
    var m = /[?&]sua(=([^&#]*))?/.exec(location.search); /* tệp này chạy trước nut_sua.js nên tự đọc ?sua */
    if (m) return m[2] !== "0";
    try { return localStorage.getItem("hsdh_sua") === "1"; } catch (e) { return false; }
  }
  function gan() {
    var kh = document.getElementById("inKhongNut"), co = document.getElementById("inCoNut");
    if (!kh || !co || !document.getElementById("banKhong") || document.getElementById("twKhongNut")) return;
    if (!mayCo()) { kh.style.display = co.style.display = "none"; return; }
    function nut(id, nhan, laCo) { var b = document.createElement("button"); b.id = id; b.type = "button"; b.className = co.className; b.textContent = nhan; b.onclick = function () { tai(laCo, b); }; return b; }
    var b1 = nut("twKhongNut", "⬇ Tải Word không đáp án", false), b2 = nut("twCoNut", "⬇ Tải Word có đáp án", true);
    var g = document.createElement("span"); g.id = "twNhom"; /* hai nút đi cùng nhau; hết chỗ thì xuống dòng và dồn phải, thẳng hàng với nút In */
    g.style.cssText = "display:inline-flex;flex-wrap:wrap;gap:8px;margin-left:auto;max-width:100%";
    g.append(b1, b2); co.after(document.createTextNode(" "), g);
  }
  window.TaiWord = { tao: tao, gan: gan, tenTep: tenTep };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", gan); else gan();
})();
