/* Phần lõi của "Nhập đề từ Word / PDF" (Tạo đề kiểm tra): không đụng tới giao diện, chạy được cả trong Node để kiểm thử
   (node tools/kiem_nhap_de.js).
   - Word: tự giải nén .docx, đọc đoạn văn, bảng, đánh số tự động, Equation (OMML → LaTeX), chỉ số trên/dưới, ảnh (kèm phần Word đã cắt),
     dấu đáp án (gạch chân, chữ đỏ, tô nền, in đậm). MathType, hình vẽ Shapes, biểu đồ, ảnh WMF/EMF không đọc được thì ĐÁNH DẤU tại đúng chỗ.
   - PDF: nhận các dòng chữ do giao diện lấy bằng pdf.js.
   - Tách câu, nhận đáp án (không đoán: không thấy hoặc mâu thuẫn thì để trống), đếm đối chiếu để không sót, lọc câu trùng. */
(function (goc) {
  "use strict";

  /* chỗ đánh dấu trong chữ của một đoạn: \u0001<số>\u0001 = ảnh, \u0002<số>\u0002 = thứ không đọc được */
  var RE_ANH = /\u0001(\d+)\u0001/g, RE_THIEU = /\u0002(\d+)\u0002/g;

  /* ---------- giải nén .docx ---------- */
  function giaiNen(buf) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var dv = new DataView(b.buffer, b.byteOffset, b.byteLength), i = b.length - 22;
    while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) return Promise.reject(new Error("Tệp không phải Word .docx (tệp .doc cũ: cô mở bằng Word rồi Lưu thành .docx)."));
    var n = dv.getUint16(i + 10, true), p = dv.getUint32(i + 16, true), muc = {}, dec = new TextDecoder();
    for (var k = 0; k < n; k++) {
      var cach = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), lx = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      var ten = dec.decode(b.subarray(p + 46, p + 46 + ln));
      var bd = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      muc[ten] = { cach: cach, du: b.subarray(bd, bd + cs) };
      p += 46 + ln + lx + lc;
    }
    function lay(ten) {
      var m = muc[ten]; if (!m) return Promise.resolve(null);
      if (m.cach === 0) return Promise.resolve(m.du);
      var s = new Blob([m.du]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Response(s).arrayBuffer().then(function (x) { return new Uint8Array(x); });
    }
    return Promise.resolve({ co: function (t) { return !!muc[t]; }, lay: lay, chu: function (t) { return lay(t).then(function (x) { return x ? dec.decode(x) : ""; }); } });
  }

  /* ---------- đọc XML (đủ dùng cho Word) ---------- */
  function ent(x) { return x.indexOf("&") < 0 ? x : x.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, function (m, g) { g = g.toLowerCase(); return g[0] === "#" ? String.fromCodePoint(g[1] === "x" ? parseInt(g.slice(2), 16) : +g.slice(1)) : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[g]; }); }
  function docXml(s) {
    var i = 0, root = { t: "#", a: {}, c: [] }, st = [root], re = /([\w:.-]+)="([^"]*)"/g;
    while (i < s.length) {
      var lt = s.indexOf("<", i); if (lt < 0) break;
      if (lt > i) { var cha = st[st.length - 1]; if (/:t$|instrText$/.test(cha.t)) cha.c.push(ent(s.slice(i, lt))); }
      var gt = s.indexOf(">", lt), tag = s.slice(lt + 1, gt); i = gt + 1;
      if (tag[0] === "/") { st.pop(); continue; }
      if (tag[0] === "!" || tag[0] === "?") continue;
      var tu = tag.charCodeAt(tag.length - 1) === 47; if (tu) tag = tag.slice(0, -1);
      var sp = tag.search(/\s/), el = { t: sp < 0 ? tag : tag.slice(0, sp), a: {}, c: [] }, x;
      if (sp >= 0) { re.lastIndex = sp; while ((x = re.exec(tag))) el.a[x[1]] = ent(x[2]); }
      st[st.length - 1].c.push(el); if (!tu) st.push(el);
    }
    return root;
  }
  function con(n, t) { if (!n) return null; for (var i = 0; i < n.c.length; i++) if (n.c[i].t === t) return n.c[i]; return null; }
  function cons(n, t) { return n ? n.c.filter(function (x) { return x.t === t; }) : []; }
  function sau(n, t, ra) { ra = ra || []; if (n && n.c) n.c.forEach(function (x) { if (typeof x === "string") return; if (x.t === t) ra.push(x); sau(x, t, ra); }); return ra; }
  function val(n, t) { var x = con(n, t); return x ? (x.a["m:val"] != null ? x.a["m:val"] : x.a["w:val"]) : undefined; }
  function chuTrong(n) { return n.c.map(function (x) { return typeof x === "string" ? x : chuTrong(x); }).join(""); }

  /* ---------- OMML → LaTeX ---------- */
  var KH = {
    "α": "\\alpha", "β": "\\beta", "γ": "\\gamma", "δ": "\\delta", "ε": "\\varepsilon", "ϵ": "\\epsilon", "η": "\\eta", "θ": "\\theta", "κ": "\\kappa", "λ": "\\lambda", "μ": "\\mu", "µ": "\\mu", "ν": "\\nu", "ξ": "\\xi", "π": "\\pi", "ρ": "\\rho", "σ": "\\sigma", "τ": "\\tau", "φ": "\\varphi", "ϕ": "\\phi", "χ": "\\chi", "ψ": "\\psi", "ω": "\\omega",
    "Δ": "\\Delta", "∆": "\\Delta", "Γ": "\\Gamma", "Θ": "\\Theta", "Λ": "\\Lambda", "Π": "\\Pi", "Σ": "\\Sigma", "Φ": "\\Phi", "Ψ": "\\Psi", "Ω": "\\Omega",
    "×": "\\times", "⋅": "\\cdot", "·": "\\cdot", "∙": "\\cdot", "±": "\\pm", "∓": "\\mp", "÷": "\\div", "≤": "\\le", "≥": "\\ge", "≠": "\\ne", "≈": "\\approx", "≅": "\\cong", "≡": "\\equiv", "∼": "\\sim", "∝": "\\propto", "∞": "\\infty",
    "→": "\\to", "⟶": "\\longrightarrow", "⇒": "\\Rightarrow", "⇔": "\\Leftrightarrow", "↔": "\\leftrightarrow", "⇌": "\\rightleftharpoons", "∈": "\\in", "∠": "\\angle", "⊥": "\\perp", "∥": "\\parallel", "∂": "\\partial", "∇": "\\nabla", "…": "\\dots", "⋯": "\\cdots", "°": "^{\\circ}", "∘": "\\circ", "′": "'", "″": "''", "−": "-", "–": "-", "∗": "*", "≪": "\\ll", "≫": "\\gg", "∑": "\\sum", "∫": "\\int", "√": "\\surd",
    "#": "\\#", "%": "\\%", "&": "\\&", "_": "\\_", "$": "\\$", "{": "\\{", "}": "\\}", "\\": "\\backslash", "~": "\\sim", "^": "\\hat{}"
  };
  function kyTu(s) {
    var ra = "";
    Array.from(s.normalize("NFC")).forEach(function (c) {
      var v = KH[c];
      if (v == null) { var u = c.codePointAt(0); if (u >= 0x1D400 && u <= 0x1D7FF) { c = c.normalize("NFKC"); v = KH[c]; } }
      if (v == null) v = c;
      if (/^\\[a-zA-Z]+$/.test(v)) v += " ";
      ra += v;
    });
    ra = ra.replace(/([^\s{}\\])([\u0304\u0305])/g, "\\overline{$1}").replace(/([^\s{}\\])\u20d7/g, "\\vec{$1}");
    return ra;
  }
  var HAM = /^(sin|cos|tan|cot|log|ln|lim|max|min|exp|arcsin|arccos|arctan)$/;
  var VIET = /[À-ɏḀ-ỿ]/;
  function mChu(r) { /* một m:r */
    var s = ""; r.c.forEach(function (x) { if (x.t === "m:t" || x.t === "w:t") s += chuTrong(x); else if (x.t === "w:sym") s += "?"; });
    var pr = con(r, "m:rPr"), thuong = pr && con(pr, "m:nor"), sty = val(pr, "m:sty");
    if (!s) return "";
    if (HAM.test(s.trim())) return "\\" + s.trim() + " ";
    if (thuong || VIET.test(s)) return "\\text{" + s.replace(/[{}\\$]/g, "").replace(/([%#&_])/g, "\\$1") + "}";
    var t = kyTu(s).replace(/ (?=\s)/g, " ");
    if (/^\s+$/.test(s)) return "\\space ";
    t = t.replace(/(\S) (?=\S)/g, function (m, a) { return /[A-Za-z]/.test(a) ? m : a + "\\space "; });
    if (sty === "p" && /^[A-Za-z][A-Za-z/.]+$/.test(s)) return "\\mathrm{" + s + "}";
    return t;
  }
  function ml(n, co) { /* nội dung một phần tử OMML → LaTeX; co.la = có thẻ lạ */
    if (!n) return "";
    return n.c.map(function (x) { return typeof x === "string" ? "" : mot(x, co); }).join("");
  }
  function boc(s) { return "{" + s.trim() + "}"; }
  var NGOAC = { "(": "(", ")": ")", "[": "[", "]": "]", "{": "\\{", "}": "\\}", "|": "|", "‖": "\\|", "〈": "\\langle ", "〉": "\\rangle ", "⟨": "\\langle ", "⟩": "\\rangle ", "⌊": "\\lfloor ", "⌋": "\\rfloor ", "": "." };
  var DAU = { "⃗": "\\vec", "→": "\\vec", "⃡": "\\overleftrightarrow", "̂": "\\hat", "^": "\\hat", "̃": "\\tilde", "̅": "\\overline", "¯": "\\overline", "‾": "\\overline","̄": "\\bar", "̇": "\\dot", "̈": "\\ddot" };
  var LON = { "∑": "\\sum", "∏": "\\prod", "∫": "\\int", "∬": "\\iint", "∮": "\\oint", "⋃": "\\bigcup", "⋂": "\\bigcap" };
  function mot(x, co) {
    var e = function (k) { return ml(con(x, k || "m:e"), co); };
    switch (x.t) {
      case "m:r": return mChu(x);
      case "m:f": { var kieu = val(con(x, "m:fPr"), "m:type"); if (kieu === "lin") return boc(e("m:num")) + "/" + boc(e("m:den")); return (kieu === "noBar" ? "\\substack{" + e("m:num") + "\\\\" + e("m:den") + "}" : "\\dfrac" + boc(e("m:num")) + boc(e("m:den"))); }
      case "m:sSup": return boc(e()) + "^" + boc(e("m:sup"));
      case "m:sSub": return boc(e()) + "_" + boc(e("m:sub"));
      case "m:sSubSup": return boc(e()) + "_" + boc(e("m:sub")) + "^" + boc(e("m:sup"));
      case "m:sPre": return "{}_" + boc(e("m:sub")) + "^" + boc(e("m:sup")) + boc(e());
      case "m:rad": { var d = e("m:deg").trim(); return "\\sqrt" + (d ? "[" + d + "]" : "") + boc(e()); }
      case "m:d": {
        var pr = con(x, "m:dPr"), mo = val(pr, "m:begChr"), dg = val(pr, "m:endChr"), ngan = val(pr, "m:sepChr") || "|";
        if (mo === undefined) mo = "("; if (dg === undefined) dg = ")";
        var trong = cons(x, "m:e").map(function (y) { return ml(y, co); });
        if (mo === "{" && dg === "" && trong.length === 1 && /^\\begin\{matrix\}[\s\S]*\\end\{matrix\}$/.test(trong[0].trim())) return trong[0].trim().replace(/\{matrix\}/g, "{cases}");
        var L = NGOAC[mo] != null ? NGOAC[mo] : ".", R = NGOAC[dg] != null ? NGOAC[dg] : ".";
        var duL = NGOAC[mo] == null ? kyTu(mo) : "", duR = NGOAC[dg] == null ? kyTu(dg) : "";
        return duL + "\\left" + (L || ".") + trong.join(" " + kyTu(ngan) + " ") + "\\right" + (R || ".") + duR;
      }
      case "m:acc": { var c = val(con(x, "m:accPr"), "m:chr"); if (c === undefined) c = "̂"; var lenh = DAU[c]; if (!lenh) { co.la = 1; lenh = "\\hat"; } var than = e().trim(); if (lenh === "\\vec" && than.replace(/\\[a-zA-Z]+ ?|[{}]|_.*$/g, "x").length > 1) lenh = "\\overrightarrow"; return lenh + "{" + than + "}"; }
      case "m:bar": return (val(con(x, "m:barPr"), "m:pos") === "top" ? "\\overline" : "\\underline") + boc(e());
      case "m:groupChr": { var g = val(con(x, "m:groupChrPr"), "m:chr"); if (g === "→") return "\\xrightarrow{" + e() + "}"; return (val(con(x, "m:groupChrPr"), "m:pos") === "top" ? "\\overbrace" : "\\underbrace") + boc(e()); }
      case "m:limLow": { var than2 = e().trim(); return (/^\\lim$/.test(than2) ? "\\lim_" : "\\underset") + (/^\\lim$/.test(than2) ? boc(e("m:lim")) : boc(e("m:lim")) + boc(than2)); }
      case "m:limUpp": return "\\overset" + boc(e("m:lim")) + boc(e());
      case "m:func": { var f = e("m:fName").trim(); f = f.replace(/^\\mathrm\{(\w+)\}$/, "$1"); if (HAM.test(f)) f = "\\" + f; return f + " " + e(); }
      case "m:nary": { var np = con(x, "m:naryPr"), ch = val(np, "m:chr"); if (ch === undefined) ch = "∫"; var s = e("m:sub").trim(), t = e("m:sup").trim(); return (LON[ch] || kyTu(ch)) + (s ? "_{" + s + "}" : "") + (t ? "^{" + t + "}" : "") + " " + e(); }
      case "m:m": return "\\begin{matrix}" + cons(x, "m:mr").map(function (h) { return cons(h, "m:e").map(function (y) { return ml(y, co); }).join(" & "); }).join(" \\\\ ") + "\\end{matrix}";
      case "m:eqArr": return "\\begin{matrix}" + cons(x, "m:e").map(function (y) { return ml(y, co).replace(/\\&/g, ""); }).join(" \\\\ ") + "\\end{matrix}";
      case "m:box": case "m:borderBox": case "m:e": case "m:oMath": case "m:num": case "m:den": case "m:sub": case "m:sup": case "m:deg": case "m:lim": case "m:fName": case "w:ins": case "w:smartTag": case "w:sdt": case "w:sdtContent": case "w:hyperlink": return ml(x, co);
      case "m:phant": return "\\phantom" + boc(e());
      case "w:r": { var s2 = ""; x.c.forEach(function (y) { if (y.t === "w:t") s2 += chuTrong(y); }); return s2 ? kyTu(s2) : ""; }
      default: if (/Pr$|^w:/.test(x.t)) return ""; co.la = 1; return ml(x, co);
    }
  }
  function ommlLatex(n) { var co = {}; var s = ml(n, co).replace(/\s+/g, " ").trim(); s = s.replace(/(\\[a-zA-Z]+) (?=[}^_)\]])/g, "$1"); return { tex: s, la: !!co.la }; }

  /* ---------- đánh số tự động ---------- */
  function docSo(xml) {
    var truu = {}, num = {};
    if (!xml) return { nhan: function () { return ""; } };
    var r = docXml(xml);
    sau(r, "w:abstractNum").forEach(function (a) {
      var lv = {}; cons(a, "w:lvl").forEach(function (l) { lv[l.a["w:ilvl"]] = { dau: +(val(l, "w:start") || 1), kieu: val(l, "w:numFmt") || "decimal", mau: val(l, "w:lvlText") || "" }; });
      truu[a.a["w:abstractNumId"]] = lv;
    });
    sau(r, "w:num").forEach(function (n) {
      var de = {}; cons(n, "w:lvlOverride").forEach(function (o) { var s = val(o, "w:startOverride"); if (s != null) de[o.a["w:ilvl"]] = +s; });
      num[n.a["w:numId"]] = { a: val(n, "w:abstractNumId"), de: de };
    });
    var dem = {}, moi = {};
    function chuSo(v, k) {
      if (k === "upperLetter") return String.fromCharCode(65 + (v - 1) % 26);
      if (k === "lowerLetter") return String.fromCharCode(97 + (v - 1) % 26);
      if (k === "upperRoman" || k === "lowerRoman") { var s = "", x = v; [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].forEach(function (p) { while (x >= p[0]) { s += p[1]; x -= p[0]; } }); return k === "lowerRoman" ? s.toLowerCase() : s; }
      return String(v);
    }
    return {
      nhan: function (id, ilvl) {
        var n = num[id]; if (!n || !truu[n.a]) return "";
        var lv = truu[n.a], l = lv[ilvl]; if (!l || l.kieu === "bullet" || l.kieu === "none") return "";
        var d = dem[n.a] || (dem[n.a] = {});
        if (n.de[ilvl] != null && !moi[id + ":" + ilvl]) { moi[id + ":" + ilvl] = 1; d[ilvl] = n.de[ilvl]; }
        else d[ilvl] = d[ilvl] == null ? l.dau : d[ilvl] + 1;
        Object.keys(d).forEach(function (k) { if (+k > +ilvl) delete d[k]; });
        return l.mau.replace(/%(\d)/g, function (m, k) { var j = String(+k - 1), x = lv[j]; return x ? chuSo(d[j] != null ? d[j] : x.dau, x.kieu) : ""; });
      }
    };
  }

  /* ---------- đọc Word thành các đoạn ---------- */
  function mauDo(v) { if (!v || !/^[0-9a-f]{6}$/i.test(v)) return false; var r = parseInt(v.slice(0, 2), 16), g = parseInt(v.slice(2, 4), 16), b = parseInt(v.slice(4), 16); return r >= 150 && g <= 90 && b <= 90; }
  function bat(rPr, t) { var x = con(rPr, t); if (!x) return false; var v = x.a["w:val"]; return v !== "0" && v !== "false" && v !== "none"; }
  var SYMBOL = { "F061": "α", "F062": "β", "F067": "γ", "F064": "δ", "F044": "Δ", "F065": "ε", "F071": "θ", "F06C": "λ", "F06D": "μ", "F070": "π", "F072": "ρ", "F073": "σ", "F074": "τ", "F06A": "φ", "F077": "ω", "F057": "Ω", "F046": "Φ", "F0B0": "°", "F0B1": "±", "F0B4": "×", "F0B7": "·", "F0A3": "≤", "F0B3": "≥", "F0B9": "≠", "F0BB": "≈", "F0AE": "→", "F0DE": "⇒", "F0DB": "⇔", "F0A5": "∞", "F0B5": "∝", "F0D7": "⋅", "F02D": "−" };

  function docWord(buf) {
    return giaiNen(buf).then(function (z) {
      if (!z.co("word/document.xml")) throw new Error("Tệp không có nội dung Word.");
      return Promise.all([z.chu("word/document.xml"), z.chu("word/_rels/document.xml.rels"), z.chu("word/numbering.xml")]).then(function (tt) {
        var rels = {}; (tt[1].match(/<Relationship\b[^>]*>/g) || []).forEach(function (m) { var id = /\bId="([^"]+)"/.exec(m), t = /\bTarget="([^"]+)"/.exec(m); if (id && t) rels[id[1]] = ent(t[1]); });
        var so = docSo(tt[2]), goc_ = docXml(tt[0]), body = sau(goc_, "w:body")[0];
        var W = { doan: [], anh: [], thieu: [], dem: { cong_thuc: 0, anh: 0, mathtype: 0, hinh_ve: 0, khac: 0 } };
        function thieu(loai, ghi, D) { var i = W.thieu.push({ loai: loai, ghi: ghi }) - 1; D.them("\u0002" + i + "\u0002"); }
        function themAnh(rid, crop, cx, cy, D) {
          var t = rels[rid]; if (!t) { W.dem.khac++; thieu("khac", "ảnh liên kết ngoài tệp, không lấy được", D); return; }
          var duong = t[0] === "/" ? t.slice(1) : "word/" + t.replace(/^\.\//, ""), duoi = (duong.split(".").pop() || "").toLowerCase();
          W.dem.anh++;
          var i = W.anh.push({ duong: duong, duoi: duoi, crop: crop, w: cx, h: cy, doc: /^(png|jpe?g|gif|bmp|webp|svg)$/.test(duoi) }) - 1;
          D.them("\u0001" + i + "\u0001");
        }
        function doan(p) {
          var D = { s: "", m: [], them: function (t, m) { if (!t) return; if (m) this.m.push({ a: this.s.length, b: this.s.length + t.length, k: m }); this.s += t; } };
          var pPr = con(p, "w:pPr"), np = con(pPr, "w:numPr");
          if (np) { var nh = so.nhan(val(np, "w:numId"), val(np, "w:ilvl") || "0"); if (nh) D.them(nh + " "); }
          var hop = []; /* khung chữ trong hình vẽ: đọc thành đoạn riêng ngay sau */
          function chiSo(t, loai) { /* chỉ số trên/dưới gõ bằng nút x², x₂: gộp với chữ đứng trước thành công thức */
            if (!t.trim()) { D.them(t); return; }
            var cat = /([A-Za-zͰ-Ͽ0-9]+)$/.exec(D.s), nen = cat ? cat[1] : "";
            var truoc = /\$([^$]*)\$$/.exec(D.s);
            var moi = (loai === "superscript" ? "^" : "_") + "{" + kyTu(t.trim()) + "}";
            if (!cat && truoc) { D.s = D.s.slice(0, -1) + moi + "$"; return; }
            D.s = D.s.slice(0, D.s.length - nen.length);
            var than = !nen ? "{}" : /^\d+$/.test(nen) ? nen : /^[A-Za-zͰ-Ͽ]$/.test(nen) ? kyTu(nen).trim() : "\\mathrm{" + kyTu(nen).trim() + "}";
            D.s += "$" + than + moi + "$"; if (/\s$/.test(t)) D.s += " ";
          }
          function chay(r) {
            var rPr = con(r, "w:rPr"), k = {}, va = val(rPr, "w:vertAlign"), co = false;
            if (rPr) {
              if (bat(rPr, "w:u")) { k.u = 1; co = true; }
              if (bat(rPr, "w:b")) { k.b = 1; co = true; }
              if (mauDo(val(rPr, "w:color"))) { k.do = 1; co = true; }
              var hl = val(rPr, "w:highlight"); if (hl && hl !== "none" && hl !== "white") { k.to = 1; co = true; }
              if (bat(rPr, "w:vanish")) return;
            }
            r.c.forEach(function (x) { phanChay(x, co ? k : null, va); });
          }
          function phanChay(x, k, va) {
            if (x.t === "w:t") { var t = chuTrong(x).replace(/\$/g, "＄"); if (va === "superscript" || va === "subscript") chiSo(t, va); else D.them(t, k); }
            else if (x.t === "w:tab") D.them("\t");
            else if (x.t === "w:br" || x.t === "w:cr") { if (x.a["w:type"] !== "page") D.them("\n"); }
            else if (x.t === "w:noBreakHyphen") D.them("-");
            else if (x.t === "w:sym") { var c = String(x.a["w:char"] || "").toUpperCase(); if (SYMBOL[c]) D.them(SYMBOL[c], k); else { W.dem.khac++; thieu("khac", "ký hiệu font " + (x.a["w:font"] || "") + " mã " + c, D); } }
            else if (x.t === "w:drawing") ve(x);
            else if (x.t === "w:object") doiTuong(x);
            else if (x.t === "w:pict") pict(x);
            else if (x.t === "mc:AlternateContent") { var ch = con(x, "mc:Choice") || con(x, "mc:Fallback"); if (ch) ch.c.forEach(function (y) { phanChay(y, k, va); }); }
          }
          function khung(x) { sau(x, "w:txbxContent").forEach(function (t) { cons(t, "w:p").forEach(function (q) { hop.push(q); }); }); }
          function ve(x) {
            var ext = sau(x, "wp:extent")[0], blips = sau(x, "a:blip"), laNhom = sau(x, "wps:wsp").length > 0;
            if (sau(x, "c:chart").length) { W.dem.khac++; thieu("khac", "biểu đồ Word (không phải ảnh)", D); }
            if (sau(x, "dgm:relIds").length) { W.dem.khac++; thieu("khac", "SmartArt (không phải ảnh)", D); }
            if (laNhom) { W.dem.hinh_ve++; thieu("hinh_ve", "hình vẽ bằng Shapes" + (blips.length ? " có kèm ảnh: nét vẽ, chữ chèn đè lên ảnh sẽ không lấy được" : ""), D); khung(x); }
            var cat = sau(x, "pic:blipFill").map(function (f) { return con(f, "a:srcRect"); });
            blips.forEach(function (b, i) {
              var s = cat[i] && cat[i].a, crop = s && (s.l || s.t || s.r || s.b) ? { l: (+s.l || 0) / 1e5, t: (+s.t || 0) / 1e5, r: (+s.r || 0) / 1e5, b: (+s.b || 0) / 1e5 } : null;
              themAnh(b.a["r:embed"] || b.a["r:link"], crop, ext ? +ext.a.cx : 0, ext ? +ext.a.cy : 0, D);
            });
          }
          function doiTuong(x) {
            var ole = sau(x, "o:OLEObject")[0], prog = ole ? ole.a.ProgID || "" : "";
            if (/^Equation/i.test(prog)) { W.dem.mathtype++; thieu("mathtype", "công thức MathType / Equation 3.0 (không đọc tự động được)", D); return; }
            W.dem.khac++; thieu("khac", "đối tượng nhúng " + (prog || "không rõ loại"), D);
          }
          function pict(x) {
            var im = sau(x, "v:imagedata"), ve_ = sau(x, "v:shape").length + sau(x, "v:line").length + sau(x, "v:rect").length + sau(x, "v:oval").length + sau(x, "v:group").length;
            im.forEach(function (i) { var r = i.a["r:id"], cr = null; ["cropleft", "croptop", "cropright", "cropbottom"].forEach(function (c, j) { if (i.a[c]) { cr = cr || { l: 0, t: 0, r: 0, b: 0 }; var v = i.a[c]; cr["ltrb"[j]] = /f$/.test(v) ? parseFloat(v) / 65536 : parseFloat(v); } }); themAnh(r, cr, 0, 0, D); });
            if (!im.length && ve_) { W.dem.hinh_ve++; thieu("hinh_ve", "hình vẽ kiểu cũ (VML)", D); khung(x); }
          }
          function duyet(n) {
            n.c.forEach(function (x) {
              if (x.t === "w:r") chay(x);
              else if (x.t === "m:oMath") toan(x);
              else if (x.t === "m:oMathPara") cons(x, "m:oMath").forEach(toan);
              else if (x.t === "w:hyperlink" || x.t === "w:ins" || x.t === "w:smartTag" || x.t === "w:sdt" || x.t === "w:sdtContent" || x.t === "w:fldSimple" || x.t === "w:customXml") duyet(x);
              else if (x.t === "mc:AlternateContent") { var ch = con(x, "mc:Choice") || con(x, "mc:Fallback"); if (ch) duyet(ch); }
            });
          }
          function toan(x) {
            var r = ommlLatex(x); if (!r.tex) return;
            W.dem.cong_thuc++;
            if (r.la) { W.dem.khac++; thieu("la", "công thức có thành phần lạ, cô đối chiếu: " + r.tex, D); }
            D.them("$" + r.tex.replace(/\$/g, "") + "$");
          }
          duyet(p);
          W.doan.push({ s: D.s, m: D.m });
          hop.forEach(function (q) { doan(q); });
        }
        function khoi(n) {
          n.c.forEach(function (x) {
            if (x.t === "w:p") doan(x);
            else if (x.t === "w:tbl") cons(x, "w:tr").forEach(function (tr) {
              /* bảng: mỗi hàng thành một đoạn nếu ô ngắn (4 phương án xếp bảng), ô nhiều đoạn thì giữ từng đoạn */
              var o = cons(tr, "w:tc");
              var truoc = W.doan.length; o.forEach(function (tc) { khoi(tc); });
              var moi = W.doan.slice(truoc);
              if (o.length > 1 && moi.length <= o.length) { var g = noiDoan(moi, "\t"); g.bang = o.length; W.doan.length = truoc; W.doan.push(g); }
            });
            else if (x.t === "w:sdt" || x.t === "w:sdtContent" || x.t === "w:customXml" || x.t === "w:ins") khoi(x);
            else if (x.t === "mc:AlternateContent") { var ch = con(x, "mc:Choice") || con(x, "mc:Fallback"); if (ch) khoi(ch); }
          });
        }
        khoi(body);
        /* đếm lại thẳng trên XML (không qua bộ đọc ở trên) để đối chiếu: lệch là có chỗ bị bỏ qua */
        var th = tt[0].replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "").replace(/<w:del [^>]*[^\/]>[\s\S]*?<\/w:del>/g, "");
        W.tho = { cong_thuc: (th.match(/<m:oMath>|<m:oMath [^>]*>/g) || []).length, anh: (th.match(/<a:blip[ >\/]|<v:imagedata[ \/]/g) || []).length, mathtype: (th.match(/ProgID="Equation/g) || []).length };
        /* ảnh xem trước của đối tượng nhúng (MathType...) không phải hình minh họa */
        (th.match(/<w:object[ >][\s\S]*?<\/w:object>/g) || []).forEach(function (o) { W.tho.anh -= (o.match(/<v:imagedata[ \/]|<a:blip[ >\/]/g) || []).length; });
        W.layAnh = z.lay;
        return W;
      });
    });
  }
  function noiDoan(ds, ngan) {
    var s = "", m = [];
    ds.forEach(function (d, i) { if (i) s += ngan; var o = s.length; d.m.forEach(function (x) { m.push({ a: x.a + o, b: x.b + o, k: x.k }); }); s += d.s; });
    return { s: s, m: m };
  }

  /* ---------- tách câu ---------- */
  var RE_CAU = /^[\s\u0001\u0002\d]*?(?:Câu|CÂU)\s*(\d+)\s*(?:\([^)]{0,40}\)\s*)?[.:)\]\/-]?\s*/;
  var RE_PHAN = /^\s*(?:[A-Z]\.\s*)?PHẦN\s+(IV|III|II|I|[1-4])\b|^\s*(?:[IVX]+\s*[.\-]\s*)?(TRẮC NGHIỆM|TỰ LUẬN|CÂU (?:HỎI )?TRẮC NGHIỆM|BÀI TẬP TỰ LUẬN)/i;
  var RE_BAI = /^\s*(?:(?:BUỔI|Buổi)\s+\d{1,2}\s*[.:\-–]\s*)?(?:BÀI|Bài|CHỦ ĐỀ)\s+(\d{1,2})\s*[.:\-–]\s*\S/;
  var RE_GIAI = /^\s*(?:[-–•*]\s*)?(?:Hướng dẫn giải|HƯỚNG DẪN GIẢI|Lời giải|LỜI GIẢI|Giải\s*[:.]|Giải\s*$|HD\s*[:.]|HDG|Giải thích\s*:)/;
  var RE_CHON = /(?:^|[\s.;(])(?:Chọn(?:\s+đáp\s+án)?|Đáp án(?:\s+đúng)?(?:\s+là)?|ĐA)\s*[:\-]?\s*\$?([ABCD])(?![A-Za-zÀ-ỹ])/;
  var RE_DAPSO = /(?:^|\n)\s*(?:[-–•*]\s*)?(?:Đáp án|Đáp số|ĐÁP ÁN|ĐS|ĐA|Trả lời|KQ)\s*[:=]\s*\$?\s*([-−]?\d+(?:[.,]\d+)?)/;

  function cheToan(s) { return s.replace(/\$[^$]*\$/g, function (m) { return new Array(m.length + 1).join("§"); }); }
  /* tìm lần lượt nhãn A. B. C. D. (hoặc a) b) c) d)) trong khối chữ nhiều dòng */
  function timNhan(s, nhan, kieu) {
    var che = cheToan(s), ra = [], tu = 0;
    for (var i = 0; i < 4; i++) {
      var re = new RegExp("(^|[\\s\\u0001\\u0002\\d>])(\\*?)(" + nhan[i] + ")\\s?(" + kieu + ")(?=\\s|\\$|§|\\u0001|\\u0002|[^\\s.,)])", "g"), x, thay = null;
      re.lastIndex = tu;
      while ((x = re.exec(che))) {
        var o = x.index + x[1].length, truocDo = che.slice(0, o);
        var dauDong = /(^|\n|\t)[\s\u0001\u0002\d]*$/.test(truocDo), cach = /\s\s$|\t$/.test(truocDo) || /[.?:;,…)\]§\u0001\u0002]\s+$/.test(truocDo) || dauDong;
        if (!cach && !(i && /\s$/.test(truocDo))) continue;
        if (kieu === "[.)]" && /\d/.test(x[1]) && !/[\u0001\u0002]\d*$/.test(che.slice(0, o))) continue;
        thay = { i: o, het: o + x[2].length + x[3].length + x[4].length + (/\s/.test(x[3]) ? 1 : 0), sao: !!x[2] }; break;
      }
      if (!thay) return null;
      ra.push(thay); tu = thay.het;
    }
    return ra;
  }
  function dauCua(m, a, b) { /* các dấu đáp án phủ lên đoạn [a,b) */
    var k = {}; m.forEach(function (x) { if (x.a < b && x.b > a) for (var t in x.k) k[t] = 1; }); return k;
  }
  /* trong các mục, tìm mục được đánh dấu khác hẳn các mục còn lại */
  function theoDau(khoi, vt, het) {
    var loai = ["u", "do", "to", "b"], kq = null;
    for (var j = 0; j < loai.length; j++) {
      var t = loai[j], nh = [], nd = [];
      for (var i = 0; i < 4; i++) {
        var a = vt[i].i, b = i < 3 ? vt[i + 1].i : het;
        if (dauCua(khoi.m, a, vt[i].het)[t]) nh.push(i);
        var than = khoi.s.slice(vt[i].het, b), lui = than.length - than.replace(/[\s.]+$/, "").length;
        if (t !== "b" && dauCua(khoi.m, vt[i].het + (than.length - than.replace(/^\s+/, "").length), b - lui)[t]) nd.push(i);
      }
      var tap = nh.length && nh.length < 4 ? nh : t !== "b" && nd.length && nd.length < 4 ? nd : null;
      if (tap) { if (!kq) kq = { ds: tap, loai: t }; if (t !== "b") break; }
    }
    return kq;
  }
  var TEN_DAU = { u: "gạch chân", do: "chữ đỏ", to: "tô nền", b: "in đậm" };

  function sach(s) { return s.replace(/[\u0001\u0002]\d+[\u0001\u0002]/g, " ").replace(/[ \t ]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{2,}/g, "\n").trim(); }
  function gopCongThuc(s) { return s.replace(/\$\s*\$/g, " "); }
  function maTrong(s, re) { var ra = [], x; re.lastIndex = 0; while ((x = re.exec(s))) ra.push(+x[1]); return ra; }

  /* khoi = { s, m } toàn bộ chữ của một câu (đã bỏ chữ "Câu n.") */
  function phanTich(khoi, phan) {
    var q = { dang: "", de: "", pa: null, y: null, dap: "", giai: "", canh: [], anh: [], thieu: [], cachNhan: "" };
    var s = khoi.s;
    /* tách lời giải */
    var dong = s.split("\n"), vi = 0, giaiTu = -1;
    for (var i = 0; i < dong.length; i++) { if (i && RE_GIAI.test(dong[i].replace(/[\u0001\u0002]\d+[\u0001\u0002]/g, ""))) { giaiTu = vi; break; } vi += dong[i].length + 1; }
    var than = giaiTu < 0 ? s : s.slice(0, giaiTu), giai = giaiTu < 0 ? "" : s.slice(giaiTu);
    /* dòng "Đáp án: ..." nằm cuối thân câu cũng thuộc phần lời giải */
    var dd = /\n[ \t]*(?:[-–•*]\s*)?(?:Đáp án|Đáp số|ĐÁP ÁN|ĐS|ĐA|Chọn(?: đáp án)?)\s*[:=\-]?[^\n]*(?:\n[\s\S]*)?$/.exec(than);
    if (dd) { giai = than.slice(dd.index + 1) + (giai ? "\n" + giai : ""); than = than.slice(0, dd.index); }
    var abcd = phan === 2 || phan === 3 || phan === 4 ? null : timNhan(than, "ABCD", "[.)]");
    var y = !abcd && phan !== 3 && phan !== 4 ? timNhan(than, "abcd", "\\)|\\.") : null;
    if (!abcd && !y && (phan === 2)) abcd = null;
    var k = { s: than, m: khoi.m };
    var cacMuc = function (vt) { return vt.map(function (v, j) { return than.slice(v.het, j < 3 ? vt[j + 1].i : than.length); }); };
    var de = than;
    if (abcd) {
      q.dang = "tn"; de = than.slice(0, abcd[0].i); q.pa = cacMuc(abcd);
      var ung = [], chon = RE_CHON.exec(giai.replace(/[\u0001\u0002]\d+[\u0001\u0002]/g, " "));
      var sao = abcd.map(function (v, j) { return v.sao ? j : -1; }).filter(function (j) { return j >= 0; });
      var dau = theoDau(k, abcd, than.length);
      if (dau && dau.ds.length === 1) ung.push({ v: "ABCD"[dau.ds[0]], tu: TEN_DAU[dau.loai], yeu: dau.loai === "b" });
      if (chon) ung.push({ v: chon[1], tu: "dòng \"Chọn/Đáp án\"" });
      if (sao.length === 1) ung.push({ v: "ABCD"[sao[0]], tu: "dấu *" });
      var chac = ung.filter(function (u) { return !u.yeu; }); if (chac.length) ung = chac;
      var gia = ung.map(function (u) { return u.v; }).filter(function (v, j, a) { return a.indexOf(v) === j; });
      if (gia.length === 1) { q.dap = gia[0]; q.cachNhan = ung.map(function (u) { return u.tu; }).join(" + "); if (ung[0].yeu) q.canh.push("đáp án chỉ nhận từ chữ in đậm, cô kiểm lại"); }
      else if (gia.length > 1) q.canh.push("ĐÁP ÁN MÂU THUẪN: " + ung.map(function (u) { return u.v + " theo " + u.tu; }).join(", "));
    } else if (y) {
      q.dang = "ds"; de = than.slice(0, y[0].i); q.y = cacMuc(y);
      var kq = ["", "", "", ""], tuGiai = ["", "", "", ""];
      var gs = (giai + "\n" + q.y.join("\n")).replace(/[\u0001\u0002]\d+[\u0001\u0002]/g, " ");
      "abcd".split("").forEach(function (n, j) { var x = new RegExp("(?:^|[\\s;,])" + n + "\\s?[).:\\-–]\\s*(Đúng|Sai|ĐÚNG|SAI|Đ|S)(?![A-Za-zÀ-ỹ])").exec(giai.replace(/[\u0001\u0002]\d+[\u0001\u0002]/g, " ")); if (x) tuGiai[j] = /^[Đđ]/.test(x[1]) ? "D" : "S"; });
      q.y = q.y.map(function (t, j) { var x = /[\s\-–:(\[]+(Đúng|Sai|ĐÚNG|SAI|Đ|S)[)\]]?\s*[.]?\s*$/.exec(t); if (x && /[.\])\-–:(\[]\s*(Đúng|Sai|ĐÚNG|SAI|Đ|S)[)\]]?\s*[.]?\s*$/.test(t)) { kq[j] = /^[Đđ]/.test(x[1]) ? "D" : "S"; return t.slice(0, x.index); } return t; });
      var d2 = theoDau(k, y, than.length);
      var tuDau = d2 && d2.loai !== "b" ? [0, 1, 2, 3].map(function (j) { return d2.ds.indexOf(j) >= 0 ? "D" : "S"; }) : null;
      var lech = false;
      q.dap = [0, 1, 2, 3].map(function (j) { var a = tuGiai[j] || kq[j]; if (a && tuDau && tuDau[j] !== a) lech = true; return a || (tuDau ? tuDau[j] : "?"); }).join("");
      if (lech) { q.canh.push("ĐÁP ÁN MÂU THUẪN giữa chữ Đúng/Sai và dấu " + TEN_DAU[d2.loai]); q.dap = "????"; }
      else if (q.dap.indexOf("?") < 0) { q.cachNhan = tuGiai.every(Boolean) || kq.every(Boolean) ? "chữ Đúng/Sai" : "dấu " + TEN_DAU[d2.loai]; if (tuDau && !tuGiai.every(Boolean) && !kq.every(Boolean)) q.canh.push("đáp án suy từ " + TEN_DAU[d2.loai] + " (ý có đánh dấu = Đúng, còn lại = Sai), cô kiểm lại"); }
      if (phan !== 2 && !/đúng|sai/i.test(de + giai)) q.canh.push("có a) b) c) d) nhưng không thấy nói đúng/sai: có thể là câu tự luận nhiều ý");
    } else {
      var m = RE_DAPSO.exec("\n" + giai.replace(/[\u0001\u0002]\d+[\u0001\u0002]/g, " "));
      if (phan === 3 || (m && phan !== 4)) { q.dang = "tln"; if (m) { q.dap = m[1].replace("−", "-").replace(".", ","); q.cachNhan = "dòng đáp số"; } }
      else q.dang = "tl";
      if (phan === 1) { q.dang = "tn"; q.pa = ["", "", "", ""]; q.canh.push("ở phần trắc nghiệm nhưng không tách được đủ 4 phương án A, B, C, D"); }
      if (phan === 2) { q.dang = "ds"; q.y = ["", "", "", ""]; q.dap = "????"; q.canh.push("ở phần đúng/sai nhưng không tách được đủ 4 ý a, b, c, d"); }
    }
    /* ảnh và chỗ không đọc được: ghi rõ nằm ở đâu */
    function cho(txt, ten) { maTrong(txt, RE_ANH).forEach(function (i) { q.anh.push({ i: i, o: ten }); }); maTrong(txt, RE_THIEU).forEach(function (i) { q.thieu.push({ i: i, o: ten }); }); }
    cho(de, "đề"); (q.pa || []).forEach(function (t, j) { cho(t, "phương án " + "ABCD"[j]); }); (q.y || []).forEach(function (t, j) { cho(t, "ý " + "abcd"[j]); }); cho(giai, "lời giải");
    function hien(t) { return gopCongThuc(sach(t.replace(/\u0002(\d+)\u0002/g, " [?$1] "))).replace(/\[\?(\d+)\]/g, "⟦thiếu⟧"); }
    q.de = hien(de.replace(/\t/g, " "));
    if (q.pa) q.pa = q.pa.map(function (t) { return hien(t).replace(/\n/g, " "); });
    if (q.y) q.y = q.y.map(function (t) { return hien(t).replace(/\n/g, " "); });
    q.giai = hien(giai);
    return q;
  }

  /* doan = [{s,m,trang?,y?}] → { cau:[...], boQua:{...} } */
  function tachCau(doan) {
    var ra = [], cur = null, phan = 0, bai = 0, ngoai = { anh: [], thieu: [] };
    var phanDA = cacPhanDapAn(doan), kDA = 0, boDen = 0, dauKhuc = 0, ghep = null;
    function dong() { if (!cur) return; var k = noiDoan(cur.doan, "\n"); var q = phanTich(k, cur.phan); q.so = cur.so; q.phan = cur.phan; q.bai = cur.bai; q.tu = cur.tu; q.den = cur.tu + cur.doan.length - 1; ra.push(q); cur = null; }
    doan.forEach(function (d, i) {
      if (i < boDen) return;
      var P = phanDA[kDA];
      if (P && i === P.tu) { /* ghép đáp án cho các câu của khúc đề ngay trước */
        dong();
        var g = ghepDapAn(ra.slice(dauKhuc), P, ngoai);
        ghep = ghep || { so: 0, ghep: 0, hong: 0, khop: true, phan: 0 };
        ghep.so += g.so; ghep.ghep += g.ghep; ghep.hong += g.hong; ghep.khop = ghep.khop && g.khop; ghep.phan++;
        dauKhuc = ra.length; boDen = P.het; kDA++; phan = 0;
        return;
      }
      if (RE_MUC_LUC.test(d.s) && RE_TIEU_DE_ML.test(d.s)) return;
      var tron = d.s.replace(/[\u0001\u0002]\d+[\u0001\u0002]/g, "");
      var p = RE_PHAN.exec(tron), b = RE_BAI.exec(tron), c = RE_CAU.exec(d.s);
      if (p && tron.length < 250) { dong(); var v = (p[1] || "").toUpperCase(); phan = p[1] ? ({ I: 1, II: 2, III: 3, IV: 4, 1: 1, 2: 2, 3: 3, 4: 4 })[v] : /TỰ LUẬN/i.test(p[2]) ? 4 : 0; if (/đúng\s*(hoặc|\/|,|-)?\s*sai/i.test(tron)) phan = 2; else if (/trả lời ngắn/i.test(tron)) phan = 3; else if (/tự luận/i.test(tron)) phan = 4; else if (/nhiều (phương án|lựa chọn)/i.test(tron)) phan = 1; }
      else if (b && tron.length < 150 && !/[?]/.test(tron)) { dong(); bai = +b[1]; phan = 0; }
      else if (c) {
        dong();
        var truoc = (d.s.slice(0, c[0].length).match(/[\u0001\u0002]\d+[\u0001\u0002]/g) || []).join(""), cat = c[0].length;
        cur = { so: +c[1], phan: phan, bai: bai, tu: i, doan: [{ s: truoc + d.s.slice(cat), m: d.m.filter(function (x) { return x.b > cat; }).map(function (x) { return { a: Math.max(0, x.a - cat) + truoc.length, b: x.b - cat + truoc.length, k: x.k }; }) }] };
        return;
      }
      else if (cur && /^\s*-{3,}\s*HẾT|^\s*(BẢNG ĐÁP ÁN|ĐÁP ÁN CHI TIẾT)\s*$/i.test(tron)) dong();
      else if (cur) { cur.doan.push(d); return; }
      maTrong(d.s, RE_ANH).forEach(function (x) { ngoai.anh.push({ i: x, gan: tron.slice(0, 80) }); });
      maTrong(d.s, RE_THIEU).forEach(function (x) { ngoai.thieu.push({ i: x, gan: tron.slice(0, 80) }); });
    });
    dong();
    return { cau: ra, ngoai: ngoai, dapAnCuoi: ghep };
  }

  /* phần "Đáp án và hướng dẫn" đánh số lại Câu 1, 2...: đặt cuối tệp, hoặc sau đề của từng buổi / từng đề.
     Phần này kéo dài tới tiêu đề buổi/đề mới (hoặc hết tệp). Chỉ nhận khi số câu trong đó là số vừa gặp và không còn câu nào đủ 4 phương án. */
  var RE_PHAN_DA = /^\s*(?:PHẦN\s+)?(?:BẢNG\s+)?(?:ĐÁP ÁN|HƯỚNG DẪN GIẢI|LỜI GIẢI)(?:\s+(?:VÀ|&|-|–)\s+(?:HƯỚNG DẪN(?: GIẢI| CHẤM)?|LỜI GIẢI(?: CHI TIẾT)?))?(?:\s+CHI TIẾT)?(?:\s*[-–—:]\s*(?:BUỔI|Buổi|ĐỀ|Đề|CHỦ ĐỀ|Chủ đề|CHƯƠNG|Chương|BÀI|Bài|MÃ ĐỀ|Mã đề)(?=[\s\d]).{0,80})?\s*$/i;
  var RE_MUC_MOI = /^\s*(?:BUỔI|Buổi|ĐỀ(?:\s+SỐ)?|Đề(?:\s+số)?|MÃ ĐỀ|CHỦ ĐỀ|Chủ đề|CHƯƠNG|Chương|BÀI|Bài)\s+(?:\d+|[IVX]+)(?![\d\wÀ-ỹ])/;
  var RE_MUC_LUC = /\t\s*\d+\s*$/; /* dòng mục lục có số trang ở cuối */
  var RE_TIEU_DE_ML = /^\s*(?:PHẦN|Buổi|BUỔI|Đáp án và|Chủ đề|CHỦ ĐỀ)(?=[\s\d])/;
  function tieuDe(d) { return d.s.replace(/[\u0001\u0002]\d+[\u0001\u0002]/g, ""); }
  function cacPhanDapAn(doan) {
    var ra = [], daCo = {}, n = 0;
    for (var i = 0; i < doan.length; i++) {
      var t = tieuDe(doan[i]), c = RE_CAU.exec(doan[i].s);
      if (c) { daCo[+c[1]] = 1; n++; continue; }
      if (n < 2 || t.length > 150 || RE_MUC_LUC.test(t) || !RE_PHAN_DA.test(t)) continue;
      var het = i + 1;
      while (het < doan.length) { var u = tieuDe(doan[het]); if (u.length < 200 && RE_MUC_MOI.test(u) && !RE_MUC_LUC.test(u)) break; het++; }
      var trong = doan.slice(i + 1, het), dau = null;
      for (var j = 0; j < trong.length && !dau; j++) dau = RE_CAU.exec(trong[j].s);
      if (dau && daCo[+dau[1]] && khongConDe(trong) && laDapAn(trong)) { ra.push({ tu: i, het: het, doan: trong }); daCo = {}; n = 0; i = het - 1; }
    }
    return ra;
  }

  /* phần còn lại phải đúng là đáp án: gần như không còn "câu" nào có đủ 4 phương án A B C D (đề của phần sau thì có) */
  function khongConDe(ds) {
    var khoi = [], cur = null;
    ds.forEach(function (d) { if (RE_CAU.test(d.s)) { cur = []; khoi.push(cur); } if (cur) cur.push(d.s); });
    var coPA = khoi.filter(function (k) { return timNhan(k.join("\n"), "ABCD", "[.)]"); }).length;
    return coPA <= khoi.length * 0.05;
  }
  /* ít nhất một nửa số "câu" trong phần này phải ghi đáp án; không thì giữ nguyên là câu hỏi (thà thừa còn hơn nuốt mất câu) */
  function laDapAn(ds) {
    var khoi = [], cur = null;
    ds.forEach(function (d) { var t = tieuDe(d), c = RE_CAU.exec(d.s); if (c) { cur = [t.replace(RE_CAU, "")]; khoi.push(cur); } else if (cur) cur.push(t); });
    var co = khoi.filter(function (k) { var t = "\n" + k.join("\n"); return RE_CHON.test(t) || RE_DAPSO.test(t) || /(^|[\s;])a\s?[).:\-–]\s*(Đúng|Sai|Đ|S)(?![A-Za-zÀ-ỹ])/.test(t) || /^\n\s*(\[[^\]]*\]\s*)?[ABCD](?![A-Za-zÀ-ỹ])\s*[.\n]?/.test(t); }).length;
    return co * 2 >= khoi.length;
  }
  /* trong phần đáp án riêng: "Đáp số: 0,34." có thể nằm giữa dòng lời giải; ghi nhiều số khác nhau thì để trống */
  function dapSoCuoi(txt) {
    var re = /(?:Đáp án|Đáp số|ĐÁP ÁN|ĐS|Trả lời)\s*[:=]\s*\$?\s*([-−]?\d+(?:[.,]\d+)?)(?![.,]?\d)(?!\s*[.·×]\s*10)/g, x, ra = [];
    while ((x = re.exec(txt))) ra.push(x[1].replace("−", "-").replace(".", ","));
    return ra.length && ra.every(function (v) { return v === ra[0]; }) ? ra[0] : "";
  }
  var PHAN_SO = { I: 1, II: 2, III: 3, IV: 4, 1: 1, 2: 2, 3: 3, 4: 4 };
  function ghepDapAn(ra, cuoi, ngoai) {
    var khoi = [], cur = null, phanDA = 0;
    cuoi.doan.forEach(function (d) {
      var c = RE_CAU.exec(d.s), t = tieuDe(d), p = !c && t.length < 200 && RE_PHAN.exec(t);
      if (p && p[1]) { phanDA = PHAN_SO[p[1].toUpperCase()] || 0; cur = null; return; }
      if (c) { cur = { so: +c[1], phan: phanDA, dong: [d.s.slice(c[0].length).replace(/^\s*\[[^\]]*\]\s*/, "")] }; khoi.push(cur); }
      else if (cur) cur.dong.push(d.s);
      else { maTrong(d.s, RE_ANH).forEach(function (x) { ngoai.anh.push({ i: x, gan: "phần đáp án" }); }); }
    });
    var khop = khoi.length === ra.length && khoi.every(function (k, i) { return k.so === ra[i].so; });
    var duy = {}, theoPhan = {};
    ra.forEach(function (q, i) { duy[q.so] = duy[q.so] == null ? i : -1; var k = q.phan + ":" + q.so; theoPhan[k] = theoPhan[k] == null ? i : -1; });
    var n = 0, hong = 0;
    khoi.forEach(function (k, i) {
      var j = khop ? i : theoPhan[k.phan + ":" + k.so]; if (j == null) j = duy[k.so]; if (j == null || j < 0) { hong++; return; }
      var q = ra[j], tho = k.dong.join("\n"), txt = tho.replace(/[\u0001\u0002]\d+[\u0001\u0002]/g, " "), dap = "", x;
      if (q.dang === "tl" && (x = RE_DAPSO.exec("\n" + txt))) { q.dang = "tln"; }
      if (q.dang === "tn") { x = RE_CHON.exec(txt) || /^\s*([ABCD])(?![A-Za-zÀ-ỹ])/.exec(txt); if (x) dap = x[1]; }
      else if (q.dang === "ds") { var y = "abcd".split("").map(function (m) { var z = new RegExp("(?:^|[\\s;,])" + m + "\\s?[).:\\-–]\\s*(Đúng|Sai|ĐÚNG|SAI|Đ|S)(?![A-Za-zÀ-ỹ])").exec(txt); return z ? (/^[Đđ]/.test(z[1]) ? "D" : "S") : "?"; }).join(""); if (y.indexOf("?") < 0) dap = y; }
      else if (q.dang === "tln") { var ds = dapSoCuoi(txt); if (ds) dap = ds; }
      maTrong(tho, RE_ANH).forEach(function (a) { q.anh.push({ i: a, o: "lời giải" }); });
      maTrong(tho, RE_THIEU).forEach(function (a) { q.thieu.push({ i: a, o: "lời giải" }); });
      var gt = gopCongThuc(sach(tho.replace(RE_THIEU, " … ")));
      q.giai = q.giai ? q.giai + "\n" + gt : gt;
      if (dap) {
        var cu = q.dap && !/\?/.test(q.dap) ? q.dap : "";
        if (cu && cu !== dap) { q.canh.push("ĐÁP ÁN MÂU THUẪN: trong câu là " + cu + ", phần đáp án là " + dap); q.dap = q.dang === "ds" ? "????" : ""; }
        else if (!q.canh.some(function (c) { return /MÂU THUẪN/.test(c); })) { q.dap = dap; q.cachNhan = (cu ? q.cachNhan + " + " : "") + "phần đáp án riêng"; n++; }
      }
    });
    return { so: khoi.length, ghep: n, hong: hong, khop: khop };
  }

  /* ---------- lọc trùng ---------- */
  function chuanHoa(s) {
    return String(s || "").normalize("NFC").toLowerCase().replace(/^\s*\(sgk[^)]*\)/, "")
      .replace(/\\(dfrac|tfrac)/g, "\\frac").replace(/\\(mathrm|text|left|right|,|;|!|quad)(?![a-z])/g, "").replace(/\\[ ,;!]/g, "").replace(/\^\{?\\circ\}?/g, "°")
      .replace(/[\s$ {}~.,;:?!"'“”()\[\]…\-–−]/g, function (c) { return /[.,\-–−]/.test(c) ? c : ""; })
      .replace(/(\D)[.,]+/g, "$1").replace(/[.,]+(?=\D|$)/g, "").replace(/[–−]/g, "-");
  }
  /* khóa trùng hoàn toàn: đề + bộ phương án (không kể thứ tự) + hình */
  function khoa(c) {
    var muc = (c.pa || c.y || []).map(chuanHoa).sort().join("|");
    return c.dang + "#" + chuanHoa(c.de) + "#" + muc;
  }
  function dapChuan(c) { /* đáp án theo nội dung, để so hai câu đảo phương án */
    if (c.dang === "tn") return c.dap && c.pa ? chuanHoa(c.pa["ABCD".indexOf(c.dap)]) : "";
    if (c.dang === "ds") return !c.y || /\?/.test(c.dap || "?") ? "" : c.y.map(function (t, j) { return chuanHoa(t) + "=" + c.dap[j]; }).sort().join("|");
    return c.dap ? String(parseFloat(String(c.dap).replace(",", "."))) : "";
  }
  function capDoi(s) { var m = {}, n = 0; for (var i = 0; i < s.length - 1; i++) { var k = s.substr(i, 2); m[k] = (m[k] || 0) + 1; n++; } return { m: m, n: n }; }
  function giong(a, b) { if (!a.n || !b.n) return 0; var c = 0; for (var k in a.m) if (b.m[k]) c += Math.min(a.m[k], b.m[k]); return 2 * c / (a.n + b.n); }
  function soTrong(c) { return (String(c.de) + " " + (c.pa || c.y || []).slice().sort().join(" ")).replace(/\{,\}/g, ",").match(/\d+(?:[.,]\d+)?/g) || []; }
  /* moi, cu: [{dang,de,pa,y,dap,hinh:[mã băm hình],ten}]  → mỗi câu mới: {trung: câu đã có | null, lydo, nghi: [...]}
     Chỉ coi là TRÙNG (được tự xóa) khi chữ giống hệt, cùng số hình và cùng nội dung hình, đáp án không mâu thuẫn. */
  function locTrung(moi, cu) {
    var theo = {}, ds = [];
    function nap(c) { var k = khoa(c); (theo[k] = theo[k] || []).push(c); var t = chuanHoa(c.de) + (c.pa || c.y || []).map(chuanHoa).sort().join(""); ds.push({ c: c, cap: capDoi(t), t: t }); }
    cu.forEach(nap);
    return moi.map(function (c) {
      var kq = { trung: null, nghi: [] }, k = khoa(c), cung = theo[k] || [];
      for (var i = 0; i < cung.length && !kq.trung; i++) {
        var o = cung[i], h1 = c.hinh || [], h2 = o.hinh || [];
        var cungHinh = h1.length === h2.length && h1.slice().sort().join() === h2.slice().sort().join();
        var a = dapChuan(c), b = dapChuan(o);
        if (!cungHinh) kq.nghi.push({ ten: o.ten, ly: "chữ giống hệt nhưng HÌNH khác (hoặc không so được hình): cô xem hai hình" });
        else if (a && b && a !== b) kq.nghi.push({ ten: o.ten, ly: "trùng đề và phương án nhưng ĐÁP ÁN KHÁC nhau: cô xem câu nào sai" });
        else if (c.coThieu) kq.nghi.push({ ten: o.ten, ly: "phần đọc được giống hệt nhưng câu có chỗ không đọc được, chưa dám xóa" });
        else kq.trung = o;
      }
      if (!kq.trung && !kq.nghi.length) {
        var t = chuanHoa(c.de) + (c.pa || c.y || []).map(chuanHoa).sort().join(""), cap = capDoi(t), tot = null, diem = 0;
        for (var j = 0; j < ds.length; j++) { var x = ds[j]; if (x.c.dang !== c.dang || Math.abs(x.t.length - t.length) > 0.3 * t.length) continue; var g = giong(cap, x.cap); if (g > diem) { diem = g; tot = x.c; } }
        if (tot && diem >= 0.88) kq.nghi.push({ ten: tot.ten, ly: "gần giống (" + Math.round(diem * 100) + "%)" + (soTrong(c).join() !== soTrong(tot).join() ? ", khác số liệu" : "") + ": giữ lại, cô so" });
      }
      if (!kq.trung) nap(c);
      return kq;
    });
  }

  var api = { giaiNen: giaiNen, docXml: docXml, ommlLatex: ommlLatex, docWord: docWord, tachCau: tachCau, phanTich: phanTich, locTrung: locTrung, chuanHoa: chuanHoa, khoa: khoa, noiDoan: noiDoan, RE_CAU: RE_CAU };
  goc.NhapLoi = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
