/* Kho câu hỏi dùng chung, BƯỚC 2: đưa những câu CHỈ CÓ Ở PHÒNG LÀM BÀI vào Tạo đề của hồ sơ, ở dạng MÃ HÓA.
   Câu đã công khai sẵn trong hồ sơ (nguon/data) giữ nguyên, không xuất lại.
   Đề, hình, đáp án, lời giải mã hóa AES-256-GCM, khóa suy từ mật khẩu (PBKDF2-SHA256). Trên trang công khai không đọc được gì
   nếu không có mật khẩu. Mật khẩu ở kho-cau-hoi/MAT_KHAU_KHO.txt (chỉ trên máy; chưa có thì tự tạo; sửa tệp rồi chạy lại để đổi).
   Chạy: node tools/kho/gom.js <khối>  &&  node tools/kho/xuat_ho_so.js <khối>      (khối = 10, 11 hoặc 12; ba khối chung mật khẩu)
   Ra: ngan-hang/kho-khoa-<khối>.js (đưa lên mạng được) và kho-cau-hoi/xuat-<khối>.json (bản chưa mã hóa, chỉ trên máy, để kiểm thử). */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..', '..'), RA = path.join(R, 'kho-cau-hoi');
const KHOI = process.argv[2];
if (!['10', '11', '12'].includes(KHOI)) { console.error('Cách dùng: node tools/kho/xuat_ho_so.js 10|11|12'); process.exit(1); }
const KHO = JSON.parse(fs.readFileSync(path.join(RA, 'kho-' + KHOI + '.json'), 'utf8')).cau;
const NGHI = JSON.parse(fs.readFileSync(path.join(RA, 'nghi-trung-' + KHOI + '.json'), 'utf8'));
global.window = {};
const TEP_DL = { 10: ['k10-3.js', 'ngan_hang.js', 'k10_mr.js'], 11: ['ngan_hang.js', 'k11_bt.js'], 12: ['k12-2.js', 'ngan_hang.js'] };
for (const f of TEP_DL[KHOI]) eval(fs.readFileSync(path.join(R, 'nguon/data', f), 'utf8'));
eval(fs.readFileSync(path.join(R, 'nguon/data/../config.js'), 'utf8'));
const SUA = JSON.parse(fs.readFileSync(path.join(__dirname, 'sua_kho_k' + KHOI + '.json'), 'utf8'));
const katex = require(path.join(R, 'nguon/lib/katex.js'));
const NH = window.HSDH_NH;

const CAC_CHUONG = [KHOI + '-1', KHOI + '-2'];
const CHUONG = {}; CAC_CHUONG.forEach(k => { CHUONG[k] = NH.chuong[k].chuong; });
if (KHOI === '10') CHUONG['10-3'] = window.HO_SO.khoi[10].chuong[2].ten;   // chương III nằm ở dữ liệu bài học, không ở ngân hàng
const TEN_BAI = {};
const DL_BAI_HOC = { 10: '10-3', 12: '12-2' }[KHOI];
if (DL_BAI_HOC) window.HSDH_DATA[DL_BAI_HOC].bai.forEach(b => { TEN_BAI[b.ma] = b.ten; });
for (const k of CAC_CHUONG) NH.chuong[k].bai.forEach(b => { if (!TEN_BAI[b.ma]) TEN_BAI[b.ma] = b.ten; });
const TIEN = { 'p-chatkhi': 'CK', 'p-khilituong': 'KLT', 'p-ontap': 'OT', 'p-nhiet': 'VLN', 'p-song': 'S11', 'p-gk1': 'G11', 'p-mr10': 'MR10', 'p-gk10': 'G10', 'p-de-on-hk1-k10': 'ON10' };
const laRieng = r => /^p-/.test(r.noi[0]);
const idMoi = r => { const [n, id] = r.noi[0].split(':'); return TIEN[n] + '-' + id; };

/* ---------- chữ kiểu trang phòng (HTML) -> chữ thường + $LaTeX$ như ngân hàng ---------- */
const HY = { 'Δ': '\\Delta ', 'ρ': '\\rho ', 'μ': '\\mu ', 'λ': '\\lambda ', 'α': '\\alpha ', 'β': '\\beta ', 'π': '\\pi ', 'τ': '\\tau ', 'ω': '\\omega ' };
const giaiMa = s => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
function texChiSo(t) {
  return giaiMa(t.replace(/<[^>]+>/g, '')).trim().replace(/[−–]/g, '-').replace(/∘|°/g, '\\circ ').replace(/%/g, '\\%')
    .replace(/[ΔρμλαβπτωΔ]/g, c => HY[c] || c).replace(/[^\x00-\x7f]+/g, m => '\\text{' + m + '}').replace(/[A-Za-z]{2,}/g, (m, i, s) => /\\[A-Za-z]*$/.test(s.slice(0, i)) || s[i - 1] === '{' ? m : '\\mathrm{' + m + '}');
}
function chuyen(html) {
  const giu = [];
  let s = String(html == null ? '' : html).replace(/\r/g, '');
  s = s.replace(/\$[^$]*\$/g, m => { giu.push(m); return '\u0001' + (giu.length - 1) + '\u0001'; });
  s = s.replace(/<br\s*\/?>/g, '\n').replace(/<\/?(b|i|em|strong|u|span|font)\b[^>]*>/g, '');
  s = s.replace(/<sup>\s*(o|0|∘|°|<sup>∘<\/sup>)\s*<\/sup>\s*(?=C|F)/g, '°');
  s = s.replace(/v̅<sup>2̅?<\/sup>/g, () => '$\\overline{v^{2}}$');   // gạch trung bình gõ bằng dấu ghép
  /* chữ/số đứng ngay trước + một chuỗi chỉ số -> một công thức */
  s = s.replace(/([A-Za-zΔρμλαβπτω0-9]*)((?:<(sub|sup)>(?:(?!<\/?su[bp]>)[\s\S])*<\/\3>)+)/g, (m, goc, chiSo, _x, vi, ca) => {
    const truoc = ca[vi - 1] || '';
    let dau = '';
    if (goc && /[^\x00-\x7f]/.test(truoc) && !/[Δρμλαβπτω]/.test(truoc) && /\p{L}/u.test(truoc)) { dau = goc; goc = ''; }   // đuôi của một chữ tiếng Việt: để nguyên
    let sub = '', sup = '';
    chiSo.replace(/<(sub|sup)>([\s\S]*?)<\/\1>/g, (_, l, t) => { if (l === 'sub') sub += texChiSo(t); else sup += texChiSo(t); return ''; });
    const donVi = goc && /^[A-Za-z]+$/.test(goc) && ca[vi - 1] === '/';   // m/s², N/m²: đơn vị viết đứng
    const g = !goc ? '{}' : /^\d+$/.test(goc) ? goc : donVi ? '\\mathrm{' + goc + '}' : goc.length === 1 ? (HY[goc] || goc) : /^[A-Za-z]+$/.test(goc) ? '\\mathrm{' + goc + '}' : goc.replace(/[ΔρμλαβπτωΔ]/g, c => HY[c]);
    return dau + '$' + g + (sub ? '_{' + sub + '}' : '') + (sup ? '^{' + sup + '}' : '') + '$';
  });
  s = giaiMa(s.replace(/<\/?[a-zA-Z][^<>]*>/g, ''));
  s = s.replace(/\u0001(\d+)\u0001/g, (m, i) => giu[+i]);
  return s.replace(/_x0001_/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').replace(/[ \t]{2,}/g, ' ').trim();
}
/* bảng HTML -> mảng hàng, mỗi hàng mảng ô; bảng chỉ để dàn trang (một ô có chữ) thì trả chữ */
function tachBang(html) {
  const bang = [], chuThem = [];
  for (const t of String(html || '').match(/<table[\s\S]*?<\/table>/g) || []) {
    const hang = (t.match(/<tr[\s\S]*?<\/tr>/g) || []).map(tr => [...tr.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map(x => chuyen(x[1])));
    const coChu = hang.flat().filter(Boolean);
    if (coChu.length === 1) chuThem.push(coChu[0]); else if (coChu.length) bang.push(hang.filter(h => h.some(Boolean)));
  }
  return { bang, chuThem };
}

/* ---------- câu gần giống nhau: cùng một nhóm để một đề không rút cả hai ---------- */
const cha = new Map();
const tim = x => { while (cha.has(x) && cha.get(x) !== x) x = cha.get(x); return x; };
for (const loai of ['ganGiong', 'khacSo']) for (const p of NGHI[loai]) { const a = tim(p.A.ma), b = tim(p.B.ma); if (!cha.has(a)) cha.set(a, a); if (a !== b) cha.set(b, a); }
const nhomCua = new Map(), dem = {};
for (const r of KHO) { if (!cha.has(r.ma)) continue; const g = tim(r.ma); nhomCua.set(r.ma, g); dem[g] = (dem[g] || 0) + 1; }
const tenNhom = ma => { const g = nhomCua.get(ma); return g && dem[g] > 1 ? 'KN-' + g : ''; };

/* ---------- xuất ---------- */
const ra = { chuong: {}, anh: {}, nhomThem: {} }, boQua = [], loiCT = [], noiTiep = [];
function uri(ten) { const b = fs.readFileSync(path.join(RA, 'hinh', ten)), duoi = ten.split('.').pop(); return 'data:image/' + (duoi === 'jpg' ? 'jpeg' : duoi) + ';base64,' + b.toString('base64'); }
const MUC = { nb: 'nb', th: 'th', vd: 'vd', vdc: 'vd' };
for (const r of KHO) {
  /* nhóm cho câu công khai nằm trong cùng cụm câu gần giống */
  if (!laRieng(r)) {
    const n = tenNhom(r.ma);
    if (n) { const [ng, id] = r.noi[0].split(':'); const dl = r.chuong; ra.nhomThem[dl + ':' + id] = n; }
    continue;
  }
  if (r.loi.length) { boQua.push(idMoi(r) + ': ' + r.loi.join(', ')); continue; }
  if (r.dang === 'tl') { boQua.push(idMoi(r) + ': tự luận'); continue; }
  const id = idMoi(r), dl = r.chuong, maBai = 'B' + r.bai;
  let de = r.de.replace(/^\s*<b>\s*Câu\s+\d+\.[\s\S]*?<\/b>\s*\n/, '');
  de = chuyen(de).replace(/^\s*Dữ kiện (dùng )?chung \(câu chùm\):\s*/, '').trim();
  const tb = tachBang(r.rieng.bang);
  if (tb.chuThem.length) de = (de ? de + '\n' : '') + tb.chuThem.join('\n');
  const q = { id, dang: r.dang, muc: MUC[r.rieng.muc] || '', nguon: 'Phòng làm bài', de, hinh: [] };
  const anh = r.hinh.filter(h => !h.startsWith('bang-'));
  if (anh.length) { const ds = anh.map(t => { ra.anh['kk-' + t] = ra.anh['kk-' + t] || uri(t); return 'kk-' + t; }); q.anh = ds[0]; if (ds.length > 1) q.anhThem = ds.slice(1); }
  if (tb.bang.length) q.bang = tb.bang;
  const nhom = tenNhom(r.ma); if (nhom) q.nhom = nhom;
  const chan = r.noi.map(n => (SUA.loai || {})[n]).find(Boolean); if (chan) q.loai = chan;
  q.da_soat_hinh = true;   // câu thiếu hình đã bị loại ở bước gom, Tạo đề không loại thêm chỉ vì có chữ "hình"
  /* câu phòng Vật lí nhiệt nối tiếp câu trước: "Đồ thị như câu trước" (không chép số liệu) thì in kèm câu mẹ;
     "Dữ kiện câu trước: ..." (có chép số liệu, lộ kết quả câu mẹ) thì đứng một mình, mỗi đề chỉ rút một trong hai */
  const mVLN = /^VLN-tl(\d+)_(\d+)$/.exec(id);
  if (mVLN && /câu trước/.test(de)) {
    const me = 'VLN-tl' + mVLN[1] + '_' + (mVLN[2] - 1);
    if (/\(Đồ thị như câu trước/.test(de)) { q.di_kem = me; q.de = q.de.replace(/\(Đồ thị như câu trước(, )?/, '(Dùng đồ thị của câu ngay trên$1'); }
    else { noiTiep.push([me, id]); q.de = q.de.replace(/(Đồ thị và dữ kiện như câu trước|Dữ kiện câu trước):/, 'Dữ kiện:'); }
    if (q.ds) q.ds.dan = q.de;
  }
  const giai = chuyen(String(r.giai || '').replace(/\[\[img:[^\]]*\]\]/g, ''));
  if (r.dang === 'tn') q.tn = { phuong_an: r.muc.map(chuyen), dap_an: r.dap, giai_thich: giai };
  else if (r.dang === 'ds') { q.ds = { dan: de, y: r.muc.map((m, j) => ({ nhan: 'abcd'[j], noi_dung: chuyen(m), dung: r.dap[j] === 'D' })) }; if (giai) q.ds.y[0].giai_thich = ''; q.giai_chung = giai; }
  else q.tln = { dap_so: r.dap.replace(',', '.'), don_vi: r.rieng.don_vi || '', dung_sai: Number(r.rieng.dung_sai) || 0, cach_giai: giai };
  if (r.rieng.dap_do_niu_giai) q.phan_van = 'nguồn không có đáp án, Niu giải và điền: cô xem lại';
  const pv = r.noi.map(n => (SUA.phan_van || {})[n]).find(Boolean); if (pv) q.phan_van = q.phan_van ? q.phan_van + '; ' + pv : pv;
  /* mọi công thức phải dựng được */
  JSON.stringify([q.de, q.bang, q.tn, q.ds, q.tln], (k, v) => {
    if (typeof v === 'string') { if ((v.split('$').length % 2) === 0) loiCT.push(id + ': dấu $ lẻ: ' + v.slice(0, 100)); (v.match(/\$[^$]+\$/g) || []).forEach(t => { try { katex.renderToString(t.slice(1, -1), { throwOnError: true, strict: false }); } catch (e) { if (k !== 'cach_giai' && k !== 'giai_thich') loiCT.push(id + ': ' + t + ' → ' + e.message.slice(0, 80)); } }); }
    return v;
  });
  const c = ra.chuong[dl] = ra.chuong[dl] || { khoi: KHOI, chuong: CHUONG[dl], bai: [] };
  let b = c.bai.find(x => x.ma === maBai); if (!b) c.bai.push(b = { ma: maBai, ten: TEN_BAI[maBai] || maBai, cau_hoi: [] });
  b.cau_hoi.push(q);
}
const theoId = new Map(Object.values(ra.chuong).flatMap(c => c.bai.flatMap(b => b.cau_hoi)).map(q => [q.id, q]));
noiTiep.forEach(([a, b]) => { const x = theoId.get(a), y = theoId.get(b); if (!x || !y) return; const n = x.nhom || y.nhom || 'KN-' + a; x.nhom = n; y.nhom = n; });
for (const c of Object.values(ra.chuong)) c.bai.sort((a, b) => +a.ma.slice(1) - +b.ma.slice(1));
const soCau = Object.values(ra.chuong).flatMap(c => c.bai.flatMap(b => b.cau_hoi)).length;
if (loiCT.length) { console.log('CÔNG THỨC LỖI (' + loiCT.length + '):\n  ' + loiCT.slice(0, 40).join('\n  ')); process.exitCode = 1; }
fs.writeFileSync(path.join(RA, 'xuat-' + KHOI + '.json'), JSON.stringify(ra));

/* ---------- mã hóa ---------- */
const fMK = path.join(RA, 'MAT_KHAU_KHO.txt');
if (!fs.existsSync(fMK)) {
  const bo = 'abcdefghjkmnpqrstuvwxyz23456789';
  const mk = [0, 1, 2, 3].map(() => Array.from({ length: 4 }, () => bo[crypto.randomInt(bo.length)]).join('')).join('-');
  fs.writeFileSync(fMK, mk + '\r\n');
}
const mk = fs.readFileSync(fMK, 'utf8').split(/\r?\n/)[0].trim();
if (mk.length < 12) { console.error('Mật khẩu kho phải dài từ 12 kí tự (tệp công khai nên mật khẩu ngắn dễ bị dò).'); process.exit(1); }
const VONG = 600000, salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
const khoa = crypto.pbkdf2Sync(Buffer.from(mk.normalize('NFC'), 'utf8'), salt, VONG, 32, 'sha256');
const mh = crypto.createCipheriv('aes-256-gcm', khoa, iv);
const du = Buffer.concat([mh.update(JSON.stringify(ra), 'utf8'), mh.final(), mh.getAuthTag()]);
fs.mkdirSync(path.join(R, 'ngan-hang'), { recursive: true });
fs.writeFileSync(path.join(R, 'ngan-hang', 'kho-khoa-' + KHOI + '.js'), '/* Câu hỏi khối ' + KHOI + ' của phòng làm bài, ĐÃ MÃ HÓA. Tạo bằng tools/kho/xuat_ho_so.js, không sửa tay. */\nwindow.HSDH_KHOA' + (KHOI === '12' ? '' : '_' + KHOI) + '=' +
  JSON.stringify({ v: 1, vong: VONG, so_cau: soCau, salt: salt.toString('base64'), iv: iv.toString('base64'), du: du.toString('base64') }) + ';\n');
console.log('Xuất', soCau, 'câu vào ngan-hang/kho-khoa-' + KHOI + '.js', (du.length * 4 / 3 / 1048576).toFixed(1), 'MB |', Object.entries(ra.chuong).map(([k, c]) => k + ': ' + c.bai.map(b => b.ma + ' ' + b.cau_hoi.length).join(', ')).join(' | '));
console.log('Câu công khai được gắn nhóm câu giống nhau:', Object.keys(ra.nhomThem).length, '| bỏ qua:', boQua.length, boQua.join('; '));
console.log('Mật khẩu: xem tệp kho-cau-hoi/MAT_KHAU_KHO.txt (không in ra đây).');
