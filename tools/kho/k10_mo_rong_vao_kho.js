/* Đưa câu của trang "Mở rộng cuối bài" Chương II khối 10 (bai-giang/k10-c2-mr/du-lieu.js, đã công khai trong hồ sơ) vào ngân hàng,
   để Tạo đề, Kho câu hỏi và bản gom (tools/kho/gom.js 10) thấy được. Nguồn sửa vẫn là tools/k10_chuong2_mo_rong/src/p*.txt:
   sửa ở đó → python -I -X utf8 tools/k10_chuong2_mo_rong/dung.py "<PDF>" → node tools/kho/k10_mo_rong_vao_kho.js → node tools/dong_goi.js.
   Ra: nguon/data/k10_mr.js (không sửa tay). Tệp này nối thêm vào window.HSDH_NH nên phải nạp SAU ngan_hang.js.
   Mã câu = "MR-" + mã câu của phòng Mở rộng Chương II (B8-I-01, B9-D1-I-15...), để gom.js nhận ra hai bản của một câu. */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..');
global.window = {};
eval(fs.readFileSync(path.join(R, 'bai-giang/k10-c2-mr/du-lieu.js'), 'utf8'));
const MR = window.MR;
const DANG = { I: 'tn', II: 'ds', III: 'tln', TL: 'tl' };

const giaiMa = s => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
/* chữ của trang (HTML, công thức trong <span class="m">) → chữ thường + $LaTeX$; hình và bảng tách riêng */
function chu(html, hinh, noi, bang) {
  const tex = [];
  let s = String(html == null ? '' : html)
    .replace(/<figure>[\s\S]*?<\/figure>/g, f => { for (const m of f.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) hinh.push(m[1]); return ''; })
    .replace(/<table[\s\S]*?<\/table>/g, t => {
      if (!bang) throw new Error(noi + ': bảng nằm ở chỗ không giữ được bảng');
      bang.push((t.match(/<tr[\s\S]*?<\/tr>/g) || []).map(tr => [...tr.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map(x => chu(x[1], hinh, noi))));
      return '';
    })
    .replace(/<\/?div\b[^>]*>/g, '')
    .replace(/<span class="m">([\s\S]*?)<\/span>/g, (_, t) => { tex.push('$' + giaiMa(t).trim() + '$'); return '\u0001' + (tex.length - 1) + '\u0001'; })
    .replace(/<\/p>\s*<p[^>]*>/g, '\n').replace(/<br\s*\/?>/g, '\n').replace(/<\/?(p|b|i)\b[^>]*>/g, '');
  const la = s.match(/<[a-zA-Z/][^>]*>/);
  if (la) throw new Error(noi + ': gặp thẻ chưa biết cách chuyển: ' + la[0]);
  return giaiMa(s).replace(/\u0001(\d+)\u0001/g, (_, i) => tex[+i]).replace(/[ \t]{2,}/g, ' ').replace(/\n{2,}/g, '\n').trim();
}

const bai = [], anhRa = {};
let dem = 0;
for (const ma of Object.keys(MR).sort((a, b) => +a.slice(1) - +b.slice(1))) {
  const cau = [];
  MR[ma].nhom.forEach((nh, k) => {
    const giua = MR[ma].nhom.length > 1 ? 'D' + (k + 1) + '-' : '';
    for (const ph of Object.keys(DANG)) (nh[ph] || []).forEach((c, i) => {
      const id = 'MR-' + ma + '-' + giua + ph + '-' + String(i + 1).padStart(2, '0'), hinh = [], bang = [];
      const de = chu(c.than, hinh, id, bang), loiGiai = [].concat(c.lg || []).map(x => chu(x, [], id, [])).join('\n');
      const q = { id, dang: DANG[ph], muc: '', nguon: 'Mở rộng cuối bài', de, hinh: [] };
      const anh = hinh.map(u => { const t = 'mr-' + path.basename(u); anhRa[t] = 'bai-giang/' + u; return t; });
      if (anh.length) { q.anh = anh[0]; if (anh.length > 1) q.anhThem = anh.slice(1); }
      if (bang.length) q.bang = bang;
      q.da_soat_hinh = true;   // hình lấy đúng theo trang
      if (ph === 'I') q.tn = { phuong_an: c.lc.map(x => chu(Array.isArray(x) ? x[1] : x, [], id)), dap_an: c.da, giai_thich: loiGiai };
      else if (ph === 'II') {
        const d = c.da.split(/\s+/);
        if (d.length !== c.ds.length || d.some(v => v !== 'Đ' && v !== 'S')) throw new Error(id + ': không đọc được đáp án đúng sai: ' + c.da);
        q.ds = { dan: de, y: c.ds.map((y, j) => ({ nhan: y[0], noi_dung: chu(y[1], [], id), dung: d[j] === 'Đ' })) };
        if (loiGiai) q.giai_chung = loiGiai;
      } else if (ph === 'III') {
        const da = chu(c.da, [], id).replace(/\$/g, '').replace(/[−–]/g, '-').replace(/\s*\(.*\)\s*$/, '').replace(',', '.');   // "−1 (độ lớn 1)": phiếu lấy số có dấu
        if (!/^-?\d+(\.\d+)?$/.test(da)) throw new Error(id + ': đáp số không phải một số: ' + c.da);
        q.tln = { dap_so: da, don_vi: '', dung_sai: 0, cach_giai: loiGiai };
      } else q.tl = { loi_giai_mau: [chu(c.da, [], id), loiGiai].filter(Boolean).join('\n') };
      cau.push(q); dem++;
    });
  });
  bai.push({ ma, ten: MR[ma].ten, cau_hoi: cau });
}
const ra = { chuong: { '10-2': { khoi: '10', chuong: 'Động học', bai } }, anh: anhRa };
/* câu cần cô xem lại (ghi chú, không chứa đáp án) và câu Tạo đề không được rút: tools/kho/sua_kho_k10.json */
const fSua = path.join(__dirname, 'sua_kho_k10.json');
const SUA = fs.existsSync(fSua) ? JSON.parse(fs.readFileSync(fSua, 'utf8')) : {};
for (const b of bai) for (const q of b.cau_hoi) {
  const t = 'hoso:' + q.id;
  if (SUA.phan_van && SUA.phan_van[t]) q.phan_van = SUA.phan_van[t];
  if (SUA.loai && SUA.loai[t]) q.loai = SUA.loai[t];
}
for (const f of Object.values(ra.anh)) if (!fs.existsSync(path.join(R, f))) throw new Error('Thiếu tệp hình ' + f);

const js = '/* Câu của trang Mở rộng cuối bài Chương II khối 10. Tạo bằng tools/kho/k10_mo_rong_vao_kho.js, không sửa tay. */\n' +
  '(function () {\n  var them = ' + JSON.stringify(ra) + ';\n' +
  '  var nh = window.HSDH_NH = window.HSDH_NH || { chuong: {}, anh: {} };\n' +
  '  Object.keys(them.anh).forEach(function (k) { nh.anh[k] = them.anh[k]; });\n' +
  '  Object.keys(them.chuong).forEach(function (dl) {\n' +
  '    var moi = them.chuong[dl], cu = nh.chuong[dl];\n' +
  '    if (!cu) { nh.chuong[dl] = moi; return; }\n' +
  '    moi.bai.forEach(function (b) {\n' +
  '      var o = cu.bai.filter(function (x) { return x.ma === b.ma; })[0];\n' +
  '      if (o) o.cau_hoi = o.cau_hoi.concat(b.cau_hoi); else cu.bai.push(b);\n' +
  '    });\n  });\n})();\n';
fs.writeFileSync(path.join(R, 'nguon/data/k10_mr.js'), js);
console.log('Đã đưa', dem, 'câu vào nguon/data/k10_mr.js |', bai.map(b => b.ma + ' ' + b.cau_hoi.length).join(', '), '| hình:', Object.keys(ra.anh).length, '| câu có bảng:', bai.flatMap(b => b.cau_hoi).filter(q => q.bang).length);
