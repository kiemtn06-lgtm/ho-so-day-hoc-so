/* Đưa câu của trang "Bài tập theo bài" khối 11 (bai-giang/k11-bt/du-lieu.js, đã công khai trong hồ sơ) vào ngân hàng,
   để Tạo đề, Kho câu hỏi và bản gom (tools/kho/gom.js 11) thấy được. Nguồn sửa vẫn là tools/k11_bai_tap/src/B*.txt:
   sửa ở đó → python -I -X utf8 tools/k11_bai_tap/dung.py → node tools/kho/k11_bai_tap_vao_kho.js → node tools/dong_goi.js.
   Ra: nguon/data/k11_bt.js (không sửa tay). Tệp này nối thêm vào window.HSDH_NH nên phải nạp SAU ngan_hang.js. */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..');
global.window = {};
eval(fs.readFileSync(path.join(R, 'bai-giang/k11-bt/du-lieu.js'), 'utf8'));
const BT = window.BT11;
const CHUONG = [{ dl: '11-1', ten: 'Dao động', bai: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'] }, { dl: '11-2', ten: 'Sóng', bai: ['B8', 'B9', 'B11', 'B12', 'B13', 'B15'] }];
const DANG = { I: 'tn', II: 'ds', III: 'tln', TL: 'tl' };

const giaiMa = s => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
/* chữ của trang (HTML, công thức trong <span class="m">) → chữ thường + $LaTeX$; hình tách riêng */
function chu(html, hinh, noi) {
  const tex = [];
  let s = String(html == null ? '' : html)
    .replace(/<figure>[\s\S]*?<\/figure>/g, f => { for (const m of f.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) hinh.push(m[1]); return ''; })
    .replace(/<span class="m">([\s\S]*?)<\/span>/g, (_, t) => { tex.push('$' + giaiMa(t).trim() + '$'); return '\u0001' + (tex.length - 1) + '\u0001'; })
    .replace(/<\/p>\s*<p>/g, '\n').replace(/<br\s*\/?>/g, '\n').replace(/<\/?(p|b|i)>/g, '');
  const la = s.match(/<[a-zA-Z/][^>]*>/);
  if (la) throw new Error(noi + ': gặp thẻ chưa biết cách chuyển: ' + la[0]);
  return giaiMa(s).replace(/\u0001(\d+)\u0001/g, (_, i) => tex[+i]).replace(/[ \t]{2,}/g, ' ').trim();
}

const ra = { chuong: {}, anh: {} };
let dem = 0;
for (const ch of CHUONG) {
  ra.chuong[ch.dl] = { khoi: '11', chuong: ch.ten, bai: ch.bai.filter(m => BT[m]).map(ma => {
    const cau = [];
    for (const ph of Object.keys(DANG)) (BT[ma][ph] || []).forEach((c, i) => {
      const id = 'BT-' + ma + '-' + ph + '-' + String(i + 1).padStart(2, '0'), hinh = [], noi = id;
      const de = chu(c.than, hinh, noi), loiGiai = chu(c.lg, hinh.slice(), noi);
      const q = { id, dang: DANG[ph], muc: '', nguon: 'Bài tập theo bài', de, hinh: [] };
      const anh = hinh.map(u => { const t = 'bt-' + path.basename(u); ra.anh[t] = 'bai-giang/' + u; return t; });
      if (anh.length) { q.anh = anh[0]; if (anh.length > 1) q.anhThem = anh.slice(1); }
      q.da_soat_hinh = true;   // hình lấy đúng theo trang bài tập
      if (ph === 'I') q.tn = { phuong_an: c.lc.map(x => chu(Array.isArray(x) ? x[1] : x, [], noi)), dap_an: c.da, giai_thich: loiGiai };
      else if (ph === 'II') {
        const d = c.da.split(/\s+/);
        if (d.length !== c.ds.length || d.some(v => v !== 'Đ' && v !== 'S')) throw new Error(id + ': không đọc được đáp án đúng sai: ' + c.da);
        q.ds = { dan: de, y: c.ds.map((y, j) => ({ nhan: y[0], noi_dung: chu(y[1], [], noi), dung: d[j] === 'Đ' })) };
        if (loiGiai) q.giai_chung = loiGiai;
      } else if (ph === 'III') q.tln = { dap_so: chu(c.da, [], noi).replace(/[−–]/g, '-').replace(',', '.'), don_vi: '', dung_sai: 0, cach_giai: loiGiai };
      else q.tl = { loi_giai_mau: [chu(c.da, [], noi), loiGiai].filter(Boolean).join('\n') };
      cau.push(q); dem++;
    });
    return { ma, ten: BT[ma].ten, cau_hoi: cau };
  }) };
}
/* câu cần cô xem lại (ghi chú, không chứa đáp án) và câu Tạo đề không được rút: tools/kho/sua_kho_k11.json */
const SUA = JSON.parse(fs.readFileSync(path.join(__dirname, 'sua_kho_k11.json'), 'utf8'));
for (const c of Object.values(ra.chuong)) for (const b of c.bai) for (const q of b.cau_hoi) {
  const t = 'hoso:' + q.id;
  if (SUA.phan_van && SUA.phan_van[t]) q.phan_van = SUA.phan_van[t];
  if (SUA.loai && SUA.loai[t]) q.loai = SUA.loai[t];
}
for (const f of Object.values(ra.anh)) if (!fs.existsSync(path.join(R, f))) throw new Error('Thiếu tệp hình ' + f);

const js = '/* Câu của trang Bài tập theo bài khối 11. Tạo bằng tools/kho/k11_bai_tap_vao_kho.js, không sửa tay. */\n' +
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
fs.writeFileSync(path.join(R, 'nguon/data/k11_bt.js'), js);
console.log('Đã đưa', dem, 'câu vào nguon/data/k11_bt.js |', Object.entries(ra.chuong).map(([k, c]) => k + ': ' + c.bai.map(b => b.ma + ' ' + b.cau_hoi.length).join(', ')).join(' | '), '| hình:', Object.keys(ra.anh).length);
