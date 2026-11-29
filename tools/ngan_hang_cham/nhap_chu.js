/* Bản nháp src cho các câu đã có chữ trong bài Chấm điểm (k12-gk1 4 mã, k10-gk, k11-gk1): in ra để sửa tay, gán bài */
const a = require('./nguon.json'), fs = require('fs');
const bo = process.argv[2], out = [], gap = {};
a.filter(x => x.bo.startsWith(bo)).forEach(x => {
  const k = (x.chu || '').replace(/\s+/g, ' ') + '|' + x.key; if (x.chu && gap[k]) { gap[k].push(x.ma); return; } if (x.chu) gap[k] = [x.ma];
  const d = { mc: 'tn', tf: 'ds', sa: 'tln' }[x.phan];
  out.push('### ' + x.ma.replace(/\|/g, '-').replace(/--/g, '-') + ' | ?? | ' + d + ' | ' + x.key + '\nnguon: ' + x.ten + ', ' + { mc: 'Phần I', tf: 'Phần II', sa: 'Phần III' }[x.phan] + ' câu ' + x.ma.split('|')[3] + (x.ma.split('|')[2] ? ' (mã ' + x.ma.split('|')[2] + ')' : '') +
    (x.anh.length ? '\nanh: ' + x.anh.join(' ') : '') + '\n' + (x.chu || '(CHƯA CÓ CHỮ)') + (x.lg ? '\nLG: ' + x.lg.replace(/\n/g, ' ') : '') + '\n');
});
fs.writeFileSync(process.argv[3], out.join('\n'));
console.log(out.length + ' khối, trùng: ' + Object.values(gap).filter(v => v.length > 1).length);
