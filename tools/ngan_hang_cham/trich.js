/* Trích các bài mẫu của Chấm điểm tự động (Cham tu dong/Code_moi.gs, chỉ có trên máy) ra tools/ngan_hang_cham/nguon.json:
   mỗi câu: { ma (bài-phần-mã-câu), bo (tên bài), phan (mc|tf|sa), key, chu (nội dung chữ nếu có), lg (lời giải), anh: [ảnh de/...] }.
   Chạy: node tools/ngan_hang_cham/trich.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..');
const L = fs.readFileSync(path.join(R, 'Cham tu dong', 'Code_moi.gs'), 'utf8').split('\n');
const a = L.findIndex(l => l.startsWith('const DEFAULT_CAPS = [')), b = L.findIndex(l => l.startsWith('function k12txBuild_'));
const src = L.slice(a, b).join('\n').replace(/^const /gm, 'var ');
eval(src);
function cau(sol) { const out = []; let cur = null; String(sol || '').split('\n').forEach(l => { const m = l.match(/^Câu\s*(\d+):\s?(.*)$/); if (m) { cur = { n: +m[1], t: m[2] }; out.push(cur); } else if (cur) cur.t += '\n' + l; }); return out; }
function keys(p, key, n) {
  const ln = String(key || '').split(/\n/).map(s => s.trim()).filter(Boolean);
  if (p === 'mc') { const s = ln.join('').replace(/[^ABCD]/g, ''); return s.split(''); }
  if (p === 'tf') return (ln.length === 1 ? ln[0].split(/\s+/) : ln).map(x => x.replace(/Đ/g, 'D'));
  return ln.length === 1 && n > 1 ? ln[0].split('|') : ln;
}
const out = [];
function them(bo, ten, ma, p, part) {
  const cs = cau(part.sol), ks = keys(p, part.key, part.n);
  for (let i = 0; i < (part.n || cs.length); i++) {
    const c = cs.find(x => x.n === i + 1) || { t: '' };
    const anh = (c.t.match(/\[img:([^\]]+)\]/g) || []).map(x => x.slice(5, -1));
    const t = c.t.replace(/\[img:[^\]]+\]\n?/g, '');
    const [chu, lg] = t.includes('@@LG') ? t.split('@@LG') : ['', t];
    out.push({ ma: bo + '|' + p + '|' + ma + '|' + (i + 1), bo, ten, phan: p, key: ks[i], chu: chu.trim(), lg: (lg || '').trim(), anh });
  }
}
const don = { sa: [DEFAULT_CAPS, DEFAULT_CAPS_2, DEFAULT_BT_K12], tf: [DEFAULT_CAPS_TF, DEFAULT_CAPS_K10] };
for (const p in don) don[p].forEach(ds => ds.forEach(e => them(e.id, e.title, '', p, e)));
for (const c in DEFAULT_K10_TN.codes) them(DEFAULT_K10_TN.id, DEFAULT_K10_TN.title, c, 'mc', Object.assign({ n: DEFAULT_K10_TN.n }, DEFAULT_K10_TN.codes[c]));
[].concat(DEFAULT_K11, DEFAULT_K11_2, DEFAULT_K10_GK, DEFAULT_K12GK, DEFAULT_K12_GKI20).forEach(e => { for (const p in e.parts) them(e.id, e.title, '', p, e.parts[p]); });
for (const c in DEFAULT_K12GK_MORE) for (const p in DEFAULT_K12GK_MORE[c]) them('k12-gk1-1', 'K12 - ĐỀ ÔN GIỮA KÌ I', c, p, DEFAULT_K12GK_MORE[c][p]);
fs.writeFileSync(path.join(__dirname, 'nguon.json'), JSON.stringify(out, null, 1));
const tk = {}; out.forEach(x => { const k = x.bo.replace(/-\d+$/, '') + ' ' + x.phan; tk[k] = (tk[k] || 0) + 1; });
console.log(out.length + ' câu'); console.log(tk);
