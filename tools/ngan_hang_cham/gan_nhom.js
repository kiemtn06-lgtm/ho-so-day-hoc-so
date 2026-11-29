/* Ghi nhãn nhóm câu giống nhau vào src (mỗi đề chỉ rút một câu của mỗi nhóm):
   node tools/ngan_hang_cham/gan_nhom.js <src.txt> "<tên nhóm>=<mã câu>,<mã câu> ..." */
const fs = require('fs');
const [, , f, ds] = process.argv;
let s = fs.readFileSync(f, 'utf8');
ds.trim().split(/\s+/).forEach(p => {
  const [nh, ids] = p.split('=');
  ids.split(',').forEach(id => {
    const re = new RegExp('^(### ' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\|[^\\n]*\\n)(nhom: [^\\n]*\\n)?', 'm');
    if (!re.test(s)) { console.log('không thấy câu ' + id); process.exitCode = 1; return; }
    s = s.replace(re, (m, h) => h + 'nhom: ' + nh + '\n');
  });
});
fs.writeFileSync(f, s); console.log('Đã ghi nhóm vào ' + f);
