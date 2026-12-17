/* Kho câu hỏi khối 12: ÁP các câu Đúng/Sai Chương I-II làm lại (có hình có sẵn, định tính) vào kho chung. Làm 09/12/2026.
   Nguồn (chỉ trên máy): K12/On_tap_HK1/đề TN/Đề Đ-S chương I-II (mã 015-020)/du_lieu/ma0NN.json và
   Đề Đ-S Chương II làm lại (mã 007-010)/du_lieu/ma0NN.json (đặt lại mã 021-024 khi lên Chấm điểm, cùng nội dung).
   Chạy:  node tools/kho/gom.js 12   (làm mới kho-cau-hoi/kho-12.json)
          node tools/kho/ap_ds_k12.js
          node tools/kho/gom.js 12  &&  node tools/kho/xuat_ho_so.js 12
   Ra: kho-cau-hoi/ap-ds-k12.json (CÓ ĐÁP ÁN, .gitignore, chỉ trên máy; gom.js đọc ở mục 6) và tools/kho/ap_ds_k12_gan.json
   (chỉ tên câu, KHÔNG có đáp án: câu nào thay tại chỗ câu kho nào, câu nào là câu mới). Có tệp gán rồi thì giữ nguyên gán (chạy lại không đổi). */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..', '..'), RA = path.join(R, 'kho-cau-hoi');
const D = path.join(R, 'K12', 'On_tap_HK1', 'đề TN');
const NGUON = [
  { dir: 'Đề Đ-S chương I-II (mã 015-020)', ma: ['015', '016', '017', '018', '019', '020'], doi: {} },
  { dir: 'Đề Đ-S Chương II làm lại (mã 007-010)', ma: ['007', '008', '009', '010'], doi: { '007': '021', '008': '022', '009': '023', '010': '024' } }
];
const GAN = path.join(__dirname, 'ap_ds_k12_gan.json');
const kho = JSON.parse(fs.readFileSync(path.join(RA, 'kho-12.json'), 'utf8')).cau;

const norm = s => String(s || '').normalize('NFC').toLowerCase().replace(/<[^>]+>/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const tok = s => new Set(norm(s).split(' ').filter(x => x.length > 1));
const jac = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };
const md5 = b => crypto.createHash('md5').update(b).digest('hex');
const sach = t => String(t).replace(/\*{1,3}/g, '');

/* ---------- đọc 100 câu ---------- */
const MUC = m => /Vận dụng$/.test(m) ? 'vd' : /Hiểu/.test(m) ? 'th' : 'nb';
const cau = [];
for (const ng of NGUON) for (const ma of ng.ma) {
  const f = path.join(D, ng.dir, 'du_lieu', 'ma' + ma + '.json');
  JSON.parse(fs.readFileSync(f, 'utf8')).forEach(q => {
    const dan = (q.dan || []).map(x => sach(Array.isArray(x) ? x[1] : x));
    const nho = (q.bai.match(/B(\d+)/) || [])[1];
    const maMoi = ng.doi[ma] || ma;
    const hinh = q.hinh ? path.join(D, ng.dir, 'du_lieu', 'cong_cu', 'hinh_nguon', q.hinh[0]) : null;
    if (hinh && !fs.existsSync(hinh)) throw new Error('thiếu hình ' + hinh);
    const dap = q.dap_an.replace(/Đ/g, 'D');
    const giai = '<b><i>Hướng dẫn giải:</i></b>\n' + q.y.map(y => '<b>' + y.nhan + ')</b> ' + sach(y.giai_thich)).join('\n') +
      (q.loai === 'Tiến trình' ? '\nCâu tiến trình: dạng vấn đề ' + sach(q.dang) + '; kết cục ' + sach(q.kc) + '.' : '');
    cau.push({ tu: maMoi + '-' + q.cau, ma_goc: ma, bai: +nho, bai_ghi: q.bai, muc: MUC(q.muc || q.mucdo), de: dan.join('\n'), muc4: q.y.map(y => sach(y.noi_dung)), dap, giai, hinh, cu: q.cu || '', tt: q.loai === 'Tiến trình' });
  });
}
if (cau.length !== 100) throw new Error('đọc được ' + cau.length + ' câu, cần 100');
for (const c of cau) { c.tk = tok(c.de + ' ' + c.muc4.join(' ')); if (c.muc4.length !== 4 || c.dap.length !== 4) throw new Error('không đủ 4 ý ' + c.tu); }

/* ---------- gán: câu nào thay tại chỗ câu kho nào ---------- */
let gan = fs.existsSync(GAN) ? JSON.parse(fs.readFileSync(GAN, 'utf8')) : null;
const tenKho = r => r.noi[0];
if (!gan) {
  const dsKho = kho.filter(r => r.dang === 'ds');
  const cuId = c => (c.cu.match(/(CK-B\d+-[A-Z]+-II-\d+|CD-[A-Za-z0-9_-]+|VLN-ds\d+_\d+|B\d+(?:-B\d+)?-DS-?[\w]*)/g) || []);
  const ung = [];
  for (const c of cau) {
    const ids = cuId(c);
    for (const r of dsKho) {
      const s = jac(c.tk, tok(r.de + ' ' + r.muc.join(' ') + ' ' + (r.rieng.bang || '')));
      const th = c.ma_goc >= '015' ? 0.5 : 0.72;   // 007-010 không có mã cũ: chỉ thay tại chỗ khi gần như cùng câu
      const cung = ids.some(i => r.noi.some(n => n.endsWith(':' + i.replace(/^(CK|VLN)-/, ''))));
      if (s >= th || (cung && s >= 0.4)) ung.push({ c, r, s: s + (cung ? 0.05 : 0) });
    }
  }
  ung.sort((a, b) => b.s - a.s);
  const dungC = new Set(), dungR = new Set();
  gan = { ghi_chu: 'Tạo bởi tools/kho/ap_ds_k12.js ngày 09/12/2026 (không chứa đáp án). thay = tên câu kho được thay tại chỗ (nếu câu kho nằm ở phòng, mã hóa) hoặc câu CÔNG KHAI bị chặn rồi thêm câu mới; moi = mã câu mới.', cau: {} };
  for (const u of ung) {
    if (dungC.has(u.c.tu) || dungR.has(u.r.ma)) continue;
    dungC.add(u.c.tu); dungR.add(u.r.ma);
    const rieng = /^p-/.test(u.r.noi[0]);
    gan.cau[u.c.tu] = { thay: tenKho(u.r), ma_kho: u.r.ma, doi_sanh: +u.s.toFixed(2), kieu: rieng ? 'thay_tai_cho' : 'cong_khai_chan_va_them' };
  }
  for (const c of cau) if (!gan.cau[c.tu]) gan.cau[c.tu] = { kieu: 'moi' };
  for (const c of cau) if (gan.cau[c.tu].kieu !== 'thay_tai_cho') gan.cau[c.tu].moi = 'B' + c.bai + '-DS-' + c.tu.replace('-', '-');
  /* câu đã khớp kho (đề, bốn ý, đáp án, hình) hoặc câu công khai chỉ khác chữ nhẹ/hình cắt chú thích thì không đưa vào: ghi giu (tính MỘT lần, vì sau khi áp kho đã đổi) */
  const hinhKho = r => (r.hinh || []).filter(h => !String(h).startsWith('bang-')).map(h => { const f = path.join(RA, 'hinh', h); return fs.existsSync(f) ? md5(fs.readFileSync(f)) : null; });
  for (const c of cau) {
    const g = gan.cau[c.tu]; if (!g.thay) continue;
    const r = kho.find(x => x.ma === g.ma_kho), mh = c.hinh ? md5(fs.readFileSync(c.hinh)) : null;
    const deKho = r.de.replace(/^\s*<b>\s*Câu\s+\d+\.[\s\S]*?<\/b>\s*\n/, '');
    const muc4 = r.muc.length === 4 && r.muc.every((m, i) => norm(m) === norm(c.muc4[i]));
    if (norm(deKho) === norm(c.de) && muc4 && r.dap === c.dap && JSON.stringify(hinhKho(r)) === JSON.stringify(mh ? [mh] : [])) g.giu = 'khop';
    else if (g.kieu === 'cong_khai_chan_va_them' && muc4 && r.dap === c.dap && g.doi_sanh >= 0.95) g.giu = 'cong_khai';
  }
  fs.writeFileSync(GAN, JSON.stringify(gan, null, 1));
}

/* ---------- ghi tệp áp (có đáp án) ---------- */
const ra = [], giuCK = [], tk = { thay_tai_cho: 0, cong_khai_chan_va_them: 0, moi: 0, giu: 0, giuCK: 0 };
const theoMa = new Map(kho.map(r => [r.ma, r]));
for (const c of cau) {
  const g = gan.cau[c.tu];
  if (g.giu) { if (g.giu === 'khop') tk.giu++; else { tk.giuCK++; giuCK.push(c.tu + ' = ' + g.thay); } continue; }
  tk[g.kieu]++;
  ra.push({ tu: c.tu, kieu: g.kieu, thay: g.thay || null, id: g.moi || null, bai: c.bai, muc: c.muc, de: c.de, muc4: c.muc4, dap: c.dap, giai: c.giai, hinh: c.hinh });
}
fs.writeFileSync(path.join(RA, 'ap-ds-k12.json'), JSON.stringify(ra, null, 1));
console.log('Đọc', cau.length, 'câu | giữ nguyên (đã khớp kho):', tk.giu, '| thay tại chỗ:', tk.thay_tai_cho, '| công khai: chặn bản cũ + thêm mới:', tk.cong_khai_chan_va_them, '| câu mới:', tk.moi);
console.log('Giữ bản công khai (chỉ khác chữ nhẹ / hình cắt chú thích):', giuCK.join('; ') || 'không');
console.log('Ghi kho-cau-hoi/ap-ds-k12.json (' + ra.length + ' câu) và', path.relative(R, GAN));
