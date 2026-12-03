/* Lấy dữ liệu bài học (kiến thức, công thức, dạng bài, câu hỏi) và bộ hiển thị công thức KaTeX
   từ file ôn tập gốc của giáo viên, ghi vào nguon/data và nguon/lib.
   Chạy: node tools/build_du_lieu.js "<file nguồn .html>" <mã chương, ví dụ 12-2> "<tên chương>" */
const fs = require('fs'), path = require('path');
const [src, ma, ten] = process.argv.slice(2);
if (!src || !ma) { console.error('Thiếu tham số: <nguồn> <mã chương> [tên chương]'); process.exit(1); }
const root = path.join(__dirname, '..', 'nguon');
const t = fs.readFileSync(src, 'utf8');

const nd = JSON.parse(/<script type="application\/json" id="nd">([\s\S]*?)<\/script>/.exec(t)[1]);
/* Sửa câu hỏi theo phiếu (SUA_TREN_MANG.md): trang gốc của giáo viên chưa sửa nên phải áp lại mỗi lần dựng, nếu không sẽ bị xóa.
   Mỗi mục: [mã chương, mã câu, đoạn cuối câu cũ, đoạn cuối câu mới, ghi chú] */
const SUA_CAU = [
  ['12-2', 'B8-TN2', 'các hạt khói chuyển động', 'các hạt khói chuyển động như thế nào?', 'phiếu #2 (18/11/2026): câu hỏi thiếu "như thế nào?"'],
];
for (const [mc, id, cu, moi, gc] of SUA_CAU) {
  if (mc !== ma) continue;
  let thay = 0;
  for (const b of nd.bai) for (const c of b.cau_hoi) if (c.id === id && typeof c.de === 'string' && c.de.endsWith(cu)) { c.de = c.de.slice(0, c.de.length - cu.length) + moi; thay++; }
  console.log(thay ? '  sửa câu ' + id + ': ' + gc : '  KHÔNG thấy câu cần sửa ' + id + ' (đã sửa hoặc trang gốc đổi): ' + gc);
}
let moDau = {};
const md = /var MO_DAU = (\{[\s\S]*?\});/.exec(t);
if (md) moDau = Function('return ' + md[1])();
/* hình và bảng trong SGK (ảnh nhúng sẵn trong file nguồn): {mã: {cap, tr, src}} */
let sgk = {};
const sg = /<script type="application\/json" id="sg">([\s\S]*?)<\/script>/.exec(t);
if (sg) sgk = JSON.parse(sg[1]);
const out = { ten: ten || nd.meta.pham_vi, sach: nd.meta.bo_sach, moDau, bai: nd.bai, sgk };
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', 'k' + ma + '.js'),
  'window.HSDH_DATA=window.HSDH_DATA||{};window.HSDH_DATA[' + JSON.stringify(ma) + ']=' + JSON.stringify(out) + ';\n');
console.log('Dữ liệu:', nd.bai.map(b => b.ma + ' (' + b.cau_hoi.length + ' câu)').join(', '));

/* KaTeX: mã và CSS (kèm phông) đã nhúng sẵn trong file nguồn */
const scripts = [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const kx = scripts.find(s => s.includes('renderToString') && s.includes('katex') && s.length > 100000);
if (!kx) { console.error('Không tìm thấy KaTeX trong file nguồn'); process.exit(1); }
fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
fs.writeFileSync(path.join(root, 'lib', 'katex.js'), kx);
const css = [...t.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
const keep = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => {
  const sel = m[1].trim();
  return (sel.startsWith('@font-face') && m[2].includes('KaTeX')) || sel.includes('.katex');
}).map(m => m[1].trim() + '{' + m[2] + '}');
fs.writeFileSync(path.join(root, 'lib', 'katex.css'), keep.join('\n'));
console.log('KaTeX:', (kx.length / 1024).toFixed(0) + ' KB mã,', keep.length, 'luật CSS');
