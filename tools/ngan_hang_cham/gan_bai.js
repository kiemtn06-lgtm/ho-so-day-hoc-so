/* Gán bài cho bản nháp (nhap_chu.js) rồi ghi vào src: node tools/ngan_hang_cham/gan_bai.js <nháp> <src ra> <chương> "<mã câu>=<bài> ..." */
const fs = require('fs');
const [, , vao, ra, dl, ds] = process.argv;
const m = {}; ds.trim().split(/\s+/).forEach(p => { const [k, b] = p.split('='); m[k] = b; });
let s = fs.readFileSync(vao, 'utf8'), thieu = [];
s = s.replace(/^### (\S+) \| \?\? \|/gm, (x, id) => { if (!m[id]) { thieu.push(id); return x; } return '### ' + id + ' | ' + (m[id].includes(':') ? m[id] : dl + ':' + m[id]) + ' |'; });
if (thieu.length) { console.log('Chưa gán bài: ' + thieu.join(' ')); process.exit(1); }
fs.writeFileSync(ra, s); console.log('Đã ghi ' + ra);
