/* Vòng 2 của "Nhập đề từ Word / PDF": Niu (Claude) đọc gói cô tải từ Tạo đề, xem từng công thức và từng ảnh.
   1) node tools/nhap_de/soat.js <goi-soat-de-....json> <thư mục ra>
      → <thư mục ra>/soat.txt (mọi câu chờ vòng 2) + ảnh: <mã>.png|jpg (hình sẽ in trong đề), <mã>-goc.* (bản gốc trong PDF).
      Niu đọc soat.txt, MỞ XEM TỪNG ẢNH, tự giải lại để kiểm đáp án, so công thức với ảnh gốc (hoặc tệp nguồn).
   2) Niu ghi quyết định vào một tệp .json:  { "dat": ["NH-..."], "sua": { "NH-...": { ...các trường của q cần thay... } }, "xoa": ["NH-..."], "ghiChu": { "NH-...": "chỗ còn phân vân" } }
      node tools/nhap_de/soat.js <goi.json> <thư mục ra> <quyet-dinh.json>
      → <thư mục ra>/goi-da-soat.json: cô bấm "Nạp gói" trong Tạo đề. Câu không nằm trong "dat"/"sua" vẫn là chờ vòng 2.
   Gói chứa đề và đáp án của cô: để ngoài kho, không đưa lên GitHub. */
const fs = require('fs'), path = require('path');
const [tepGoi, ra, tepQD] = process.argv.slice(2);
if (!tepGoi || !ra) { console.log('Dùng: node tools/nhap_de/soat.js <goi.json> <thư mục ra> [quyet-dinh.json]'); process.exit(1); }
const goi = JSON.parse(fs.readFileSync(tepGoi, 'utf8'));
if (goi.loai !== 'hsdh-goi-nhap-de') { console.log('Không phải gói nhập đề.'); process.exit(1); }
fs.mkdirSync(ra, { recursive: true });

if (tepQD) {
  const qd = JSON.parse(fs.readFileSync(tepQD, 'utf8')), theo = {};
  goi.kho.forEach(x => theo[x.q.id] = x);
  const thieu = [].concat(qd.dat || [], Object.keys(qd.sua || {}), qd.xoa || [], Object.keys(qd.ghiChu || {})).filter(id => !theo[id]);
  if (thieu.length) { console.log('Mã không có trong gói: ' + thieu.join(', ')); process.exit(1); }
  const kho = [];
  new Set([].concat(qd.dat || [], Object.keys(qd.sua || {}))).forEach(id => { const x = theo[id]; Object.assign(x.q, (qd.sua || {})[id] || {}); x.vong2 = true; kho.push(x); });
  Object.keys(qd.ghiChu || {}).forEach(id => { theo[id].q.phan_van = qd.ghiChu[id]; if (!kho.includes(theo[id])) kho.push(theo[id]); });
  const f = path.join(ra, 'goi-da-soat.json');
  fs.writeFileSync(f, JSON.stringify({ loai: goi.loai, luc: new Date().toISOString(), kho, xoa: qd.xoa || [] }));
  console.log('Đã ghi ' + f + ': ' + kho.filter(x => x.vong2).length + ' câu qua vòng 2, ' + (qd.xoa || []).length + ' câu bỏ.');
  process.exit(0);
}

function anh(url, ten) {
  const m = String(url || '').match(/^data:image\/(png|jpe?g);base64,(.*)$/); if (!m) return '';
  const f = ten + (m[1] === 'png' ? '.png' : '.jpg'); fs.writeFileSync(path.join(ra, f), Buffer.from(m[2], 'base64')); return f;
}
const cho = goi.kho.filter(x => !x.vong2);
const txt = cho.map(x => {
  const q = x.q, L = ['### ' + q.id + ' | khối ' + x.khoi + ' · ' + x.chuong + ' · ' + x.bai + ' | ' + q.dang, 'nguồn: ' + q.nguon, q.de];
  if (q.tn) { q.tn.phuong_an.forEach((p, i) => L.push('ABCD'[i] + '. ' + p)); L.push('ĐÁP ÁN: ' + q.tn.dap_an); if (q.tn.giai_thich) L.push('LG: ' + q.tn.giai_thich); }
  if (q.ds) { q.ds.y.forEach(y => L.push(y.nhan + ') ' + y.noi_dung + '  → ' + (y.dung ? 'Đúng' : 'Sai'))); if (q.ds.loi_giai) L.push('LG: ' + q.ds.loi_giai); }
  if (q.tln) { L.push('ĐÁP SỐ: ' + q.tln.dap_so); if (q.tln.cach_giai) L.push('LG: ' + q.tln.cach_giai); }
  const h = q.anh ? anh(x.anh[q.anh], q.id) : '', g = anh(x.goc, q.id + '-goc');
  L.push('HÌNH: ' + (h || '(không có)') + (g ? '   BẢN GỐC: ' + g : ''));
  return L.join('\n');
});
fs.writeFileSync(path.join(ra, 'soat.txt'), txt.join('\n\n') + '\n');
console.log('Câu chờ vòng 2: ' + cho.length + ' / ' + goi.kho.length + '. Đọc ' + path.join(ra, 'soat.txt') + ' và xem từng ảnh.');
const n = goi.nhap;
if (n) {
  const sot = n.cau.filter(c => !c.daVao);
  console.log('Lượt nhập: đọc ' + n.tong + ' câu, tự bỏ ' + n.trung.length + ' câu trùng, ' + sot.length + ' câu chưa vào ngân hàng (' + sot.map(c => c.so).join(', ') + ').');
  n.tep.forEach(t => console.log('  ' + t.ten + ': ' + t.cau + ' câu; ' + t.doiChieu.map(d => d.ten + ' ' + d.doc + '/' + d.tep).join(', ') + (t.ngoai.length ? '; ' + t.ngoai.length + ' hình ngoài câu' : '') + (t.ghiChu ? '; ' + t.ghiChu : '')));
}
