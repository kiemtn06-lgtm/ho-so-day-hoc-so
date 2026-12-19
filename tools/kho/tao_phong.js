/* Kho câu hỏi dùng chung, BƯỚC 3: dựng PHÒNG LÀM BÀI từ kho (khối 10, 11 hoặc 12).
   Chọn câu bằng một trong hai cách:
     --de <tệp.json>     tệp "Danh sách câu cho phòng" tải từ Tạo đề kiểm tra của hồ sơ
     --bai B9,B10        mọi câu dùng được của các bài (khối 12; khối 10, 11 thì thêm --khoi 10 hoặc --khoi 11)
   Chạy: node tools/kho/gom.js <khối>
         node tools/kho/tao_phong.js <thư mục phòng MỚI> --de de.json [--ten "Tên phòng"] [--mau D:/phong-chuong-2-chat-khi]
   Phần chạy máy chủ (server.js, public/, qua_trinh.js) chép từ phòng mẫu; câu hỏi, đáp án, hình lấy từ kho.
   Chỉ ghi vào thư mục chưa có hoặc đã do công cụ này tạo (có tệp tao_tu_kho.json): không bao giờ đè phòng đang dùng.
   Phòng giữ một BẢN CHỤP của câu lúc tạo: sửa kho thì chạy lại lệnh rồi triển khai lại phòng.
   Đáp án nằm ở data/key.json của phòng: kho GitHub của phòng phải để riêng tư. */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), RA = path.join(R, 'kho-cau-hoi');
const a = process.argv.slice(2);
const co = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : ''; };
const RAP = a[0] && !a[0].startsWith('--') ? path.resolve(a[0]) : '';
/* khối: đọc từ mã câu của tệp --de ("11-2:..."), hoặc --khoi */
const KHOI = co('--de') ? String((JSON.parse(fs.readFileSync(co('--de'), 'utf8')).cau || [''])[0]).slice(0, 2) : (co('--khoi') || '12');
if (!['10', '11', '12'].includes(KHOI)) { console.error('Chỉ dựng được phòng khối 10, 11 hoặc 12.'); process.exit(1); }
const MAU = path.resolve(co('--mau') || { 10: 'D:/phong-k10-chuong2-mo-rong', 11: 'D:/phong-tuong-tac-k11-chuong-2', 12: 'D:/phong-chuong-2-chat-khi' }[KHOI]);
if (!RAP || (!co('--de') && !co('--bai'))) { console.error('Cách dùng: node tools/kho/tao_phong.js <thư mục phòng mới> (--de tệp.json | --bai B9,B10) [--ten "Tên"]'); process.exit(1); }
if (fs.existsSync(RAP) && fs.readdirSync(RAP).length && !fs.existsSync(path.join(RAP, 'tao_tu_kho.json'))) { console.error('Thư mục này đã có nội dung không phải do công cụ tạo. Chọn thư mục mới.'); process.exit(1); }

const KHO = JSON.parse(fs.readFileSync(path.join(RA, 'kho-' + KHOI + '.json'), 'utf8')).cau;
const theoTen = new Map(); KHO.forEach(r => r.noi.forEach(n => theoTen.set(n, r)));
const TIEN = { CK: 'p-chatkhi', KLT: 'p-khilituong', OT: 'p-ontap', VLN: 'p-nhiet', S11: 'p-song', G11: 'p-gk1', MR10: 'p-mr10', G10: 'p-gk10', ON10: 'p-de-on-hk1-k10' };
function timMa(k) { /* mã trong Tạo đề "12-2:CK-B9-TH-I-04" -> câu trong kho */
  const id = k.slice(k.indexOf(':') + 1), m = /^(CK|KLT|OT|VLN|S11|G11|MR10|G10|ON10)-(.+)$/.exec(id);
  return theoTen.get(m ? TIEN[m[1]] + ':' + m[2] : (/^CD-/.test(id) ? 'chamdiem:' : 'hoso:') + id);
}
let chon = [], ten = co('--ten');
if (co('--de')) {
  const d = JSON.parse(fs.readFileSync(co('--de'), 'utf8'));
  ten = ten || d.ten;
  const thieu = [];
  d.cau.forEach(k => { const r = timMa(k); if (r) chon.push(r); else thieu.push(k); });
  if (thieu.length) { console.error('Không thấy trong kho khối ' + KHOI + ' (' + thieu.length + ' câu): ' + thieu.slice(0, 10).join(', ') + '\nChưa dựng phòng.'); process.exit(1); }
} else {
  const bai = co('--bai').split(',').map(x => +x.replace(/\D/g, ''));
  chon = KHO.filter(r => bai.includes(r.bai));
}
/* câu bị chặn trong sua_kho (nghi sai đáp án, hình lộ đáp án...) cũng không đưa vào phòng mới */
const CHAN = JSON.parse(fs.readFileSync(path.join(__dirname, 'sua_kho_k' + KHOI + '.json'), 'utf8')).loai || {};
const biChan = chon.filter(r => r.noi.some(n => CHAN[n]));
if (biChan.length) { console.log('Không đưa vào phòng ' + biChan.length + ' câu đang bị chặn:'); biChan.forEach(r => console.log('  ' + r.noi[0] + ': ' + CHAN[r.noi.find(n => CHAN[n])])); chon = chon.filter(r => !biChan.includes(r)); }
const boQua = chon.filter(r => r.loi.length);
chon = [...new Set(chon.filter(r => !r.loi.length))];
if (!chon.length) { console.error('Không có câu nào.'); process.exit(1); }
ten = ten || 'Luyện tập Vật lí ' + KHOI;

/* chữ của nguồn công khai là chữ thường + $LaTeX$: dấu < > & ngoài công thức phải thoát vì phòng hiển thị bằng HTML */
const thoat = s => String(s || '').split(/(\$[^$]*\$)/).map((p, i) => i % 2 ? p : p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')).join('');
const chu = (r, s) => /^p-/.test(r.noi[0]) ? s : thoat(s);
const LOAI = { tn: 'mc', ds: 'tf', tln: 'short', tl: 'view' }, THU_TU = ['tn', 'ds', 'tln', 'tl'];
fs.mkdirSync(path.join(RAP, 'data'), { recursive: true });
function chep(tu, den) { if (fs.statSync(tu).isDirectory()) { fs.mkdirSync(den, { recursive: true }); fs.readdirSync(tu).forEach(f => chep(path.join(tu, f), path.join(den, f))); } else fs.copyFileSync(tu, den); }
for (const f of ['server.js', 'qua_trinh.js', 'wordx.js', 'package.json', 'render.yaml', '.gitignore', 'chay-tren-may.bat']) if (fs.existsSync(path.join(MAU, f))) chep(path.join(MAU, f), path.join(RAP, f));
fs.mkdirSync(path.join(RAP, 'public', 'img'), { recursive: true });
chep(path.join(MAU, 'public', 'index.html'), path.join(RAP, 'public', 'index.html'));
chep(path.join(MAU, 'public', 'lib'), path.join(RAP, 'public', 'lib'));
fs.mkdirSync(path.join(RAP, 'tools'), { recursive: true });
chep(path.join(MAU, 'tools', 'kiem_tra.js'), path.join(RAP, 'tools', 'kiem_tra.js'));
const slug = path.basename(RAP).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
for (const f of ['package.json', 'render.yaml']) { const p = path.join(RAP, f); if (fs.existsSync(p)) fs.writeFileSync(p, fs.readFileSync(p, 'utf8').split(path.basename(MAU)).join(slug)); }

const questions = [], answers = {}, explain = {}, groups = {}, sessions = [];
const cacBai = [...new Set(chon.map(r => r.bai))].sort((x, y) => x - y);
cacBai.forEach((b, g) => {
  const ds = chon.filter(r => r.bai === b).sort((x, y) => THU_TU.indexOf(x.dang) - THU_TU.indexOf(y.dang));
  groups[g + 1] = 'Bài ' + b;
  ds.forEach(r => {
    const id = 'K-' + r.ma.slice(4);
    const q = { id, group: g + 1, set: 'g', topic: b, level: r.rieng.muc || '', type: LOAI[r.dang], text: chu(r, r.de) };
    if (r.muc) q.options = r.muc.map(m => chu(r, m));
    const anh = r.hinh.filter(h => !h.startsWith('bang-'));
    anh.forEach(h => fs.copyFileSync(path.join(RA, 'hinh', h), path.join(RAP, 'public', 'img', h)));
    if (anh.length || r.rieng.bang) q.fig = Object.assign({ alt: 'Hình của câu' }, anh.length ? { img: anh } : {}, r.rieng.bang ? { html: r.rieng.bang } : {});
    if (r.dang === 'tln' && r.rieng.don_vi) q.unit = r.rieng.don_vi;
    questions.push(q);
    if (r.dang === 'tn') answers[id] = r.dap;
    else if (r.dang === 'ds') answers[id] = [...r.dap].map(c => c === 'D');
    else if (r.dang === 'tln') answers[id] = { v: r.dap.replace('.', ','), tol: Number(r.rieng.dung_sai) || 0 };
    if (r.giai) explain[id] = chu(r, r.giai);
  });
  sessions.push({ name: 'Bài ' + b, end: questions.length });
});
const co_ = t => questions.some(q => q.type === t);
const tabs = [['mc', 'Trắc nghiệm'], ['tf', 'Đúng sai'], ['short', 'Trả lời ngắn'], ['view', 'Tự luận']].filter(x => co_(x[0])).map(x => ({ id: x[0], ten: x[1], types: [x[0]] }));
fs.writeFileSync(path.join(RAP, 'data', 'cfg.json'), JSON.stringify({ title: ten, released: 0, closed: 0, tabs, groups, sessions, questions }));
fs.writeFileSync(path.join(RAP, 'data', 'key.json'), JSON.stringify({ answers, explain, note: {} }));
fs.writeFileSync(path.join(RAP, 'tao_tu_kho.json'), JSON.stringify({ tao: new Date().toISOString(), phong_mau: MAU, so_cau: questions.length, ma_kho: chon.map(r => r.ma) }, null, 1));
console.log('Đã dựng phòng "' + ten + '": ' + questions.length + ' câu, ' + cacBai.length + ' nhóm bài →', RAP);
if (boQua.length) console.log('Bỏ qua ' + boQua.length + ' câu còn thiếu hình/đề.');
console.log('Kiểm tra: cd "' + RAP + '" && node tools/kiem_tra.js  rồi chạy thử: node server.js');
