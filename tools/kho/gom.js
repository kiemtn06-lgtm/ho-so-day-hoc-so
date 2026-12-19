/* Kho câu hỏi dùng chung, BƯỚC 1: gom câu của một khối (10, 11 hoặc 12) từ mọi nơi đang giữ câu, đưa về một mẫu, lọc trùng.
   Chỉ ĐỌC các nguồn. Ghi vào kho-cau-hoi/ (có đáp án của phòng thi nên đã .gitignore, KHÔNG đưa lên kho công khai).
   Chỉ tự gộp: (1) chữ, phương án, hình, bảng giống hệt và đáp án không mâu thuẫn (luật của nguon/lib/nhap_loi.js);
   (2) phòng Khí lí tưởng (bản cũ của phòng Chất khí): cùng mã câu, cùng đáp án (đã soi 01/12/2026: khác chữ chỉ do cách gõ,
   trừ các câu chùm bị lệch đề ở phòng cũ, bản đúng là phòng Chất khí);
   (3) cặp đã xem tận mắt ghi trong tools/kho/quyet_dinh_k<khối>.json;
   (4) khối 11, 10: câu phòng chép từ trang bài tập của hồ sơ (phòng Sóng, phòng Mở rộng Chương II: cùng mã, đề và phương án gần như y hệt, cùng đáp án).
   Mọi trường hợp còn lại giữ cả hai và ghi vào kho-cau-hoi/nghi-trung-<khối>.json.
   Chạy: node tools/kho/gom.js 12   |   node tools/kho/gom.js 11   |   node tools/kho/gom.js 10
   (khối 11 chạy trước: node tools/kho/k11_bai_tap_vao_kho.js ; node tools/kho/chup_hinh_gk11.js. Khối 10 chạy trước: node tools/kho/k10_mo_rong_vao_kho.js.
    Mọi khối: thẻ ôn lí thuyết vào bằng node tools/kho/the_on_vao_kho.js → nguon/data/the_on.js, mã TO-, nguồn "hoso";
    bản chép thẻ trong phòng làm bài (mã TL-) không gom lại) */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..', '..'), RA = path.join(R, 'kho-cau-hoi');
/* GOM_RA=<thư mục>: ghi kho-<khối>.json, nghi-trung, tcm-chua-dua-vao ra thư mục nháp để so trước (hình vẫn chép vào kho-cau-hoi/hinh) */
const RA_JSON = process.env.GOM_RA || RA;
const NL = require(path.join(R, 'nguon/lib/nhap_loi.js'));
const KHOI = process.argv[2];
if (!['10', '11', '12'].includes(KHOI)) { console.error('Cách dùng: node tools/kho/gom.js 10|11|12'); process.exit(1); }
global.window = {};
const TEP_DL = { 10: ['k10-3.js', 'ngan_hang.js', 'k10_mr.js', 'the_on.js'], 11: ['ngan_hang.js', 'k11_bt.js', 'the_on.js'], 12: ['k12-2.js', 'ngan_hang.js', 'the_on.js'] };
for (const f of TEP_DL[KHOI]) eval(fs.readFileSync(path.join(R, 'nguon/data', f), 'utf8'));
const NH = window.HSDH_NH;
const bam = b => crypto.createHash('md5').update(b).digest('hex').slice(0, 10);
const docJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));

/* ---------- hình: chép ra kho-cau-hoi/hinh, tên theo nội dung ---------- */
fs.mkdirSync(path.join(RA, 'hinh'), { recursive: true });
const TEP = {};
function giuHinh(buf, duoi) {
  const h = bam(buf), t = h + '.' + String(duoi || 'png').toLowerCase().replace('jpeg', 'jpg'), f = path.join(RA, 'hinh', t);
  if (!fs.existsSync(f)) fs.writeFileSync(f, buf);
  TEP[h] = t; return h;
}
const tuUri = u => giuHinh(Buffer.from(String(u).slice(String(u).indexOf(',') + 1), 'base64'), (/^data:image\/(\w+)/.exec(u) || [])[1]);
const tuTep = f => giuHinh(fs.readFileSync(f), path.extname(f).slice(1));

/* ---------- chữ thuần để so trùng (HTML của phòng và LaTeX của hồ sơ về cùng một dạng) ---------- */
const HY = { alpha: 'α', beta: 'β', gamma: 'γ', Delta: 'Δ', delta: 'δ', lambda: 'λ', mu: 'μ', rho: 'ρ', pi: 'π', theta: 'θ', omega: 'ω', Omega: 'Ω', tau: 'τ', varphi: 'φ', approx: '≈', times: '×', cdot: '·', circ: '°', le: '≤', leq: '≤', ge: '≥', geq: '≥', to: '→', rightarrow: '→', Rightarrow: '⇒', sim: '∼', pm: '±', neq: '≠', infty: '∞' };
const TREN = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
function thuan(s) {
  return String(s == null ? '' : s)
    .replace(/\[\[img:([^\]|]+)(\|[^\]]*)?\]\]/g, (_, t) => ' ảnhct' + t.replace(/^[a-z]+-|\.\w+$/g, '') + ' ')
    .replace(/<sup>([\s\S]*?)<\/sup>/g, '^$1').replace(/<br\s*\/?>/g, ' ').replace(/<\/?[a-zA-Z][^<>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, m => '^' + [...m].map(c => TREN[c]).join('')).normalize('NFKC')
    .replace(/[⋅∙•]/g, '·').replace(/⋯/g, '…').replace(/\{,\}/g, ',')
    .replace(/\\(dfrac|tfrac|frac)/g, ' frac ').replace(/\\(mathrm|text|mathit|textit|mathbf|operatorname|left|right|quad|qquad|displaystyle)(?![a-zA-Z])/g, '')
    .replace(/\\([a-zA-Z]+)/g, (m, c) => HY[c] || c).replace(/\\[ ,;:!%]/g, m => m === '\\%' ? '%' : '')
    .replace(/\^\{?°\}?/g, '°').replace(/\}\s*\{/g, '|').replace(/\^\{([^{}]*)\}/g, '^$1').replace(/[{}_$\\]/g, '');
}

/* ---------- đọc các nguồn về một mẫu ---------- */
const tat = [], daCat = [];
/* khối 12: Chương I B1-7, II B8-13, III B14-20, IV B21-25 */
const chuong = b => b == null ? null : KHOI === '10' ? '10-' + (b <= 3 ? 1 : b <= 12 ? 2 : 3) : KHOI + (b <= 7 ? '-1' : b <= 13 ? '-2' : b <= 20 ? '-3' : '-4');
const so = v => v == null || v === '' ? '' : String(v).trim().replace(/[−–]/g, '-');
const dsDung = a => a.map(x => x === true ? 'D' : x === false ? 'S' : '?').join('');
/* sửa tay: công thức ảnh đã gõ lại thành LaTeX, xếp bài, đề dẫn nằm trong bảng; đáp án bổ sung chỉ để trên máy */
const docNeu = (f, mac) => fs.existsSync(f) ? docJson(f) : mac;
const CT = docNeu(path.join(__dirname, 'cong_thuc_k' + KHOI + '.json'), {});
const SUA = docNeu(path.join(__dirname, 'sua_kho_k' + KHOI + '.json'), { bai: {} });
const DA_BS = docNeu(path.join(RA, 'dap-an-bo-sung.json'), {});
const goCT = t => t == null ? t : String(t).replace(/\[\[img:([^\]|]+)(\|[^\]]*)?\]\]/g, (m, a) => CT[a] || m);
/* r = { nguon, id, bai, dang, de, muc, dap, giai, hinh, thieuHinh, rieng } */
function them(r) {
  const ten = r.nguon + ':' + r.id;
  if ((SUA.cat || {})[ten]) { daCat.push(ten); return; }   // câu chưa hoàn chỉnh, đã cắt khỏi kho
  r.de = goCT(r.de); if (r.muc) r.muc = r.muc.map(goCT);
  if (SUA.bai[ten]) r.bai = SUA.bai[ten];
  /* bảng chỉ để dàn trang (đề rỗng, bảng có đúng một ô có chữ): chữ trong ô đó là đề dẫn */
  if (!String(r.de || '').trim() && r.rieng.bang) {
    const o = [...r.rieng.bang.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map(m => m[1].trim()).filter(Boolean);
    if (o.length === 1) { r.de = o[0]; r.rieng = Object.assign({}, r.rieng, { bang: '' }); }
  }
  if (!r.dap && DA_BS[ten]) { r.dap = DA_BS[ten]; r.rieng = Object.assign({}, r.rieng, { dap_do_niu_giai: true }); }
  const c = { ten: r.nguon + ':' + r.id, nguon: r.nguon, id: r.id, bai: r.bai, dang: r.dang, goc_de: r.de, goc_muc: r.muc || null, dap: r.dap, giai: r.giai || '', hinh: r.hinh.slice(), rieng: r.rieng };
  c.de = thuan(r.de);
  if (r.dang === 'tn') c.pa = (r.muc || []).map(thuan);
  if (r.dang === 'ds') c.y = (r.muc || []).map(thuan);
  if (r.rieng.bang) c.hinh.push('bang-' + bam(thuan(r.rieng.bang).replace(/\s+/g, '')));
  const loi = [];
  /* thẻ ôn lí thuyết (mã TO-) cố ý chỉ có 2 phương án A, B: không phải lỗi */
  if (c.dang === 'tn') { if (!c.pa || (c.pa.length !== 4 && !(r.rieng.hai_pa && c.pa.length === 2))) loi.push('không đủ 4 phương án'); if (!/^[ABCD]$/.test(c.dap)) loi.push('thiếu đáp án'); }
  if (c.dang === 'ds') { if (!c.y || c.y.length !== 4) loi.push('không đủ 4 ý'); if (!c.y || c.dap.length !== c.y.length || /\?/.test(c.dap)) loi.push('thiếu đáp án'); }
  if (c.dang === 'tln' && !c.dap) loi.push('thiếu đáp án');
  if (/📎/.test(c.goc_de)) loi.push('thiếu nội dung đề (nguồn chỉ có lời giải)');
  if (/\[\[img:/.test([c.goc_de].concat(c.goc_muc || []).join(' '))) loi.push('công thức đang là ảnh, cần gõ lại');
  if (r.thieuHinh) loi.push('không tìm thấy tệp hình ' + r.thieuHinh);
  c.loi = loi; c.coThieu = loi.some(l => /nội dung đề/.test(l));
  tat.push(c);
}

/* 1. hồ sơ (K12 Chương II) và 2. kho lấy từ Chấm điểm */
function tuHoSo(nguon, cacBai, anh) {
  cacBai.forEach(b => (b.cau_hoi || []).forEach(q => {
    const hinh = []; let thieuHinh = '';
    const uri = q.anh && anh(q.anh);
    if (q.anh) {
      if (!uri) thieuHinh = q.anh;
      else if (/^data:/.test(uri)) hinh.push(tuUri(uri));
      else { const f = path.join(R, uri); if (fs.existsSync(f)) hinh.push(tuTep(f)); else thieuHinh = uri; }
    }
    /* mã trong q.hinh là đồ thị vẽ riêng của trang ôn tập (trùng mã với hình SGK nhưng là hình khác): không lấy hình SGK */
    if ((q.hinh || []).length && !uri) thieuHinh = 'đồ thị vẽ ' + q.hinh.join(', ');
    const rieng = { muc: q.muc || '', don_vi: (q.tln && q.tln.don_vi) || '', dung_sai: q.tln ? q.tln.dung_sai : undefined, nhom: q.nhom, hai_pa: /^TO-/.test(q.id) || undefined };
    if (q.bang) rieng.bang = q.bang.map(t => '<table class="data">' + t.map(h => '<tr>' + h.map(o => '<td>' + o + '</td>').join('') + '</tr>').join('') + '</table>').join('');
    const chung = { nguon, id: q.id, bai: parseInt(b.ma.slice(1), 10), dang: q.dang, de: q.de, muc: null, dap: '', giai: '', hinh, thieuHinh, rieng };
    if (q.dang === 'tn') Object.assign(chung, { muc: q.tn.phuong_an, dap: q.tn.dap_an, giai: q.tn.giai_thich });
    else if (q.dang === 'ds') Object.assign(chung, { de: q.ds.dan || q.de, muc: q.ds.y.map(y => y.noi_dung), dap: q.ds.y.map(y => y.dung === true ? 'D' : y.dung === false ? 'S' : '?').join(''), giai: q.ds.y.map(y => y.giai_thich || '').join('\n') });
    else if (q.dang === 'tln') Object.assign(chung, { dap: so(q.tln.dap_so), giai: q.tln.cach_giai });
    else Object.assign(chung, { giai: JSON.stringify(q.tl || '') });
    them(chung);
  }));
}
const cuaKhoi = Object.keys(NH.chuong).filter(k => NH.chuong[k].khoi === KHOI);
if (KHOI === '12') {
  const HS = window.HSDH_DATA['12-2'];
  tuHoSo('hoso', HS.bai, m => HS.anh && HS.anh[m]);
  /* thẻ ôn lí thuyết (mã TO-, nguon/data/the_on.js) là câu của hồ sơ; còn lại là câu lấy từ Chấm điểm */
  for (const [nguon, la] of [['hoso', q => /^TO-/.test(q.id)], ['chamdiem', q => !/^TO-/.test(q.id)]])
    for (const k of cuaKhoi) tuHoSo(nguon, NH.chuong[k].bai.map(b => ({ ma: b.ma, cau_hoi: b.cau_hoi.filter(la) })), m => NH.anh[m]);
} else {
  /* khối 11, 10: câu của trang bài tập trong hồ sơ (mã BT- hoặc MR-, được nối vào cùng ngân hàng) đứng trước câu từ Chấm điểm.
     Khối 10 còn có dữ liệu bài học Chương III (k10-3.js) */
  if (KHOI === '10') { const HS = window.HSDH_DATA['10-3']; tuHoSo('hoso', HS.bai, m => HS.anh && HS.anh[m]); }
  const TRANG = KHOI === '10' ? /^(MR|TO)-/ : /^(BT|TO)-/;
  for (const [nguon, la] of [['hoso', q => TRANG.test(q.id)], ['chamdiem', q => !TRANG.test(q.id)]])
    for (const k of cuaKhoi) tuHoSo(nguon, NH.chuong[k].bai.map(b => ({ ma: b.ma, cau_hoi: b.cau_hoi.filter(la) })), m => NH.anh[m]);
}

/* 3. các phòng làm bài */
/* phòng Chương III riêng (phong-k10-chuong3-dong-luc-hoc) là bản bỏ, không gom */
const PHONG = KHOI === '10' ? [['p-mr10', 'phong-k10-chuong2-mo-rong'], ['p-gk10', 'phong-lam-bai-10']] : KHOI === '12'
  ? [['p-chatkhi', 'phong-chuong-2-chat-khi'], ['p-khilituong', 'phong-luyen-khi-li-tuong'], ['p-ontap', 'phong-on-tap-k12-chuong2'], ['p-nhiet', 'phong-luyen-vat-li-nhiet']]
  : [['p-song', 'phong-tuong-tac-k11-chuong-2'], ['p-gk1', 'phong-lam-bai-11/GKI_Li11_phong_lam_bai']];
/* phòng ôn giữa kì I khối 11 tự vẽ hình: dùng ảnh đã chụp bằng tools/kho/chup_hinh_gk11.js */
const HINH_CHUP = path.join(RA, 'hinh-gk11');
const LOAI_PHONG = { mc: 'tn', tf: 'ds', short: 'tln' };
/* bảng số liệu dạng { head: [...], rows: [[...]] } (phòng ôn giữa kì I khối 11): thiếu bảng là câu mất dữ kiện */
const o = v => '<td>' + String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</td>';
const bangSoLieu = t => !t ? '' : '<table class="data">' + [t.head].concat(t.rows).map(h => '<tr>' + h.map(o).join('') + '</tr>').join('') + '</table>';
for (const [nguon, thu] of PHONG) {
  const goc = path.join('d:/', thu);
  if (!fs.existsSync(goc)) { console.log('KHÔNG có phòng', goc); continue; }
  const C = docJson(path.join(goc, 'data/cfg.json')), K = docJson(path.join(goc, 'data/key.json'));
  C.questions.forEach(q => {
    if (/^TL-/.test(q.id)) return;   // thẻ ôn lí thuyết chép vào phòng: kho lấy từ nguon/data/the_on.js (mã TO-)
    const hinh = []; let thieuHinh = '';
    ((q.fig && q.fig.img) || []).forEach(t => { const f = path.join(goc, 'public/img', t); if (fs.existsSync(f)) hinh.push(tuTep(f)); else thieuHinh = t; });
    if (nguon === 'p-gk1' && q.fig) { const f = path.join(HINH_CHUP, q.id + '.png'); if (fs.existsSync(f)) hinh.push(tuTep(f)); else thieuHinh = q.id + '.png (chạy tools/kho/chup_hinh_gk11.js)'; }
    const a = K.answers[q.id], giai = (K.explain || {})[q.id], dang = LOAI_PHONG[q.type] || 'tl';
    const rieng = { muc: String(q.level || '').toLowerCase(), don_vi: q.unit || '', dung_sai: a && typeof a === 'object' && !Array.isArray(a) ? a.tol : undefined, bang: (q.fig && q.fig.html) ? [].concat(q.fig.html).join('') : bangSoLieu(q.table), chum: q.pair || '', bo: q.set };
    let dap = '';
    if (dang === 'tn') dap = typeof a === 'string' ? a : '';
    else if (dang === 'ds') dap = Array.isArray(a) ? dsDung(a) : '';
    else if (dang === 'tln') dap = so(a && typeof a === 'object' ? a.v : a);
    /* phòng ôn giữa kì I: số topic là mạch nội dung chứ không phải bài, xếp bài theo nhóm (nhom_bai) hoặc từng câu (bai) trong sua_kho */
    const laGK = nguon === 'p-gk1' || nguon === 'p-gk10';
    const nb = ((SUA.nhom_bai || {})[nguon] || {})[laGK ? q.group : q.topic];
    them({ nguon, id: q.id, bai: nguon === 'p-nhiet' ? null : nb || (nguon === 'p-gk10' ? null : +q.topic), dang, de: q.text, muc: q.options || null, dap, giai: typeof giai === 'string' ? giai : giai ? JSON.stringify(giai) : '', hinh, thieuHinh, rieng });
  });
}

/* 4. khối 12: câu tổ chuyên môn đã tách theo bài (K12/To-chuyen-mon, chỉ trên máy): đọc SAU mọi nguồn cũ để câu cũ giữ nguyên mã */
const TCM = KHOI === '12' ? require('./doc_to_chuyen_mon.js')(R, them, tuTep, SUA, DA_BS) : { doc: 0, bo: [] };

/* 5. câu soạn MỚI cho đề (kho-cau-hoi/cau-moi-k<khối>.json, chỉ trên máy vì có đáp án): [{ id, bai, dang, de, muc, dap, giai, rieng: { muc } }].
   Xếp vào nguồn "p-chatkhi" (khối 12) để Tạo đề / xuat_ho_so.js / tao_phong.js tra như câu phòng: mã Tạo đề = CK-<id>, mã hóa như câu phòng */
/* 6. (09/12/2026, Niu đưa bài tập lên hồ sơ) câu Đúng/Sai Chương I-II làm lại có hình có sẵn: kho-cau-hoi/ap-ds-k12.json (chỉ trên máy, có đáp án;
   tạo bằng tools/kho/ap_ds_k12.js). kieu "moi" và "cong_khai_chan_va_them" = câu MỚI (nguồn p-chatkhi, mã Tạo đề CK-<id>, mã hóa), kèm hình tuTep(hinh);
   kieu "thay_tai_cho" = thay cả đề, bốn ý, đáp án, lời giải, hình của câu phòng đã có (mã câu giữ nguyên, làm ở mục "sửa sau" bên dưới). */
const fApDS = path.join(RA, 'ap-ds-k' + KHOI + '.json');
const APDS = KHOI === '12' && fs.existsSync(fApDS) ? docJson(fApDS) : [];
APDS.filter(q => q.kieu !== 'thay_tai_cho').forEach(q => them({ nguon: 'p-chatkhi', id: q.id, bai: q.bai, dang: 'ds', de: q.de, muc: q.muc4, dap: q.dap, giai: q.giai, hinh: q.hinh ? [tuTep(q.hinh)] : [], thieuHinh: '', rieng: { muc: q.muc } }));
const fMoi = path.join(RA, 'cau-moi-k' + KHOI + '.json');
if (fs.existsSync(fMoi)) docJson(fMoi).forEach(q => them({ nguon: q.nguon || 'p-chatkhi', id: q.id, bai: q.bai, dang: q.dang, de: q.de, muc: q.muc || null, dap: q.dap, giai: q.giai || '', hinh: (q.hinh || []).map(tuTep), thieuHinh: '', rieng: Object.assign({ muc: '' }, q.rieng) }));

/* đáp án trong cùng một câu đã gộp có khác nhau không (kiểm lại độc lập với locTrung) */
function dapNoiDung(c) {
  if (c.dang === 'tn') return /^[ABCD]$/.test(c.dap) ? NL.chuanHoa(c.pa['ABCD'.indexOf(c.dap)] || '') : '';
  if (c.dang === 'ds') return /\?/.test(c.dap) || !c.dap ? '' : c.y.map((t, j) => NL.chuanHoa(t) + '=' + c.dap[j]).sort().join('|');
  return c.dap ? String(parseFloat(c.dap.replace(',', '.'))) : '';
}
const cap2 = s => { const m = new Set(); for (let i = 0; i < s.length - 1; i++) m.add(s.substr(i, 2)); return m; };
const giong = (a, b) => { const x = cap2(NL.chuanHoa(a)), y = cap2(NL.chuanHoa(b)); let n = 0; x.forEach(k => { if (y.has(k)) n++; }); return x.size + y.size ? 2 * n / (x.size + y.size) : 1; };
const ganNhat = (t, ds) => ds.map((s, j) => [giong(t, s), j]).sort((a, b) => b[0] - a[0])[0];
/* hai câu gần giống mà đáp án có vẻ khác (chỉ để khoanh vùng cần giải lại, không kết luận) */
const sat = t => String(t).replace(/\s+/g, '').replace(/\.$/, '').toLowerCase();
function coVeKhacDap(a, b) {
  if (a.dang === 'tn') {
    if (!a.dap || !b.dap) return false;
    const t = sat(a.pa['ABCD'.indexOf(a.dap)] || ''), khop = b.pa.map((x, j) => [sat(x), j]).filter(x => x[0] === t);
    if (khop.length === 1) return 'ABCD'[khop[0][1]] !== b.dap;
    if (a.dap === b.dap && giong(a.pa['ABCD'.indexOf(a.dap)] || '', b.pa['ABCD'.indexOf(b.dap)] || '') > 0.8) return false;
    return 'ABCD'[ganNhat(a.pa['ABCD'.indexOf(a.dap)] || '', b.pa)[1]] !== b.dap;
  }
  if (a.dang === 'ds') return a.y.some((t, i) => { const [d, j] = ganNhat(t, b.y); return d > 0.93 && a.dap[i] !== b.dap[j]; });
  if (a.dang === 'tln') return dapNoiDung(a) !== dapNoiDung(b);
  return false;
}
/* ---------- lọc trùng ---------- */
const kq = NL.locTrung(tat, []);
const nguonCua = new Map(tat.map(c => [c.ten, c]));
const demGop = { 'giống hệt': kq.filter(k => k.trung).length };
/* gộp câu thứ i vào câu o (hoặc vào câu mà o đã gộp vào) */
function gop(i, o, ly) {
  const cu = tat[i], dich = kq[tat.indexOf(o)].trung || o;
  if (dich === cu || kq[i].trung === dich) return;
  kq.forEach(k => { if (k.trung === cu) k.trung = dich; });
  kq[i].trung = dich; kq[i].nghi = []; demGop[ly] = (demGop[ly] || 0) + 1;
}
tat.forEach((c, i) => {
  if (c.nguon !== 'p-khilituong' || kq[i].trung) return;
  const o = nguonCua.get('p-chatkhi:' + c.id);
  if (o && o.dang === c.dang && o.dap === c.dap) gop(i, o, 'bản cũ cùng mã');
});
tat.forEach((c, i) => {
  const dau = { 'p-song': 'BT-', 'p-mr10': 'MR-' }[c.nguon];
  if (!dau || kq[i].trung || /^HK1-/.test(c.id)) return;
  const o = nguonCua.get('hoso:' + dau + c.id);
  if (o && o.dang === c.dang && giong(o.de, c.de) > 0.9 && !coVeKhacDap(o, c) && !coVeKhacDap(c, o) && (c.dang !== 'tn' || c.pa.every((p, j) => giong(p, o.pa[j]) > 0.85)) && (c.dang !== 'ds' || c.dap === o.dap)) gop(i, o, 'phòng chép từ trang bài tập');
});
const fQD = path.join(__dirname, 'quyet_dinh_k' + KHOI + '.json');
(fs.existsSync(fQD) ? docJson(fQD).gop : []).forEach(d => {
  const o = nguonCua.get(d.giu), i = tat.findIndex(c => c.ten === d.bo);
  if (!o || i < 0) { console.log('Quyết định không còn khớp mã:', d.giu, d.bo); return; }
  gop(i, o, 'đã xem tận mắt');
  if (d.lay_hinh) { const dich = kq[i].trung; dich.hinh = tat[i].hinh.slice(); dich.loi = dich.loi.filter(l => !/tệp hình/.test(l)); }
});

const kho = [], cua = new Map();
tat.forEach((c, i) => {
  if (kq[i].trung) return;
  const r = { ma: 'L' + KHOI + '-' + bam(NL.khoa(c) + '#' + c.hinh.slice().sort().join() + '#' + c.dap), chuong: chuong(c.bai), bai: c.bai, dang: c.dang, de: c.goc_de, muc: c.goc_muc, dap: c.dap, giai: c.giai, hinh: c.hinh, rieng: c.rieng, noi: [c.ten], loi: c.loi, nghi: kq[i].nghi };
  cua.set(c, r); kho.push(r);
});
tat.forEach((c, i) => {
  const t = kq[i].trung; if (!t) return;
  const r = cua.get(t); r.noi.push(c.ten);
  if (c.nguon === 'tcm' && r.noi[0].split(':')[0] !== 'tcm') return;   // câu tổ chuyên môn gộp vào câu cũ: không đổi nội dung câu cũ
  if (!r.bai && c.bai) { r.bai = c.bai; r.chuong = chuong(c.bai); }
  if (!r.giai && c.giai) r.giai = c.giai;
});
const theoTen = new Map(); kho.forEach(r => r.noi.forEach(n => theoTen.set(n, r)));
/* sửa SAU khi đã đặt mã (mã câu không đổi): sua_kho_k<khối>.json mục "sau" = { "<nguồn:mã>": { cat_y_tu: "e)" (cắt phần dính sau ý cuối),
   thay_de: [[cũ, mới]], thay_giai: [[cũ, mới]] (lời giải), bo_hinh: true (bỏ hình gắn nhầm, giữ bảng) } }. Mỗi lần sửa ghi lí do ở "ly". */
const daSuaSau = [];
for (const [ten, s] of Object.entries(SUA.sau || {})) {
  const r = theoTen.get(ten); if (!r) { console.log('Sửa sau: không thấy', ten); continue; }
  r.de = String(r.de).normalize('NFC'); r.giai = String(r.giai || '').normalize('NFC'); if (r.muc) r.muc = r.muc.map(m => String(m).normalize('NFC'));   // chữ nhập từ Word đôi khi ở dạng tổ hợp: đưa về NFC cho khớp chuỗi sửa
  if (s.cat_y_tu && r.muc) r.muc = r.muc.map(m => { const i = m.indexOf(' ' + s.cat_y_tu); return i >= 0 ? m.slice(0, i).trim() : m; });
  for (const [cu, moi] of s.thay_de || []) { if (r.de.split(cu).length !== 2) console.log('Sửa sau: chuỗi không khớp đúng 1 lần', ten, cu); r.de = r.de.split(cu).join(moi); }
  for (const [cu, moi] of s.thay_giai || []) { if (String(r.giai || '').split(cu).length !== 2) console.log('Sửa sau: lời giải không khớp đúng 1 lần', ten, cu); r.giai = String(r.giai || '').split(cu).join(moi); }
  if (s.bo_hinh) r.hinh = r.hinh.filter(h => String(h).startsWith('bang-'));   // hình gắn nhầm, đề không cần hình
  /* thêm 05/12/2026 (cô bảo áp các chỗ đã sửa trong đề Đ/S 007-010, 015-020 vào kho): thay_y = [[cũ, mới]] sửa trong ý a–d (mỗi cặp phải khớp đúng 1 ý),
     thay_bang = [[cũ, mới]] sửa trong bảng số liệu, thay_hinh = [[mã hình cũ (tên tệp không đuôi), tệp mới tính từ gốc kho]] (đổi bài: ghi ở mục "bai"),
     chuan_chu: true = thống nhất xi lanh/xi-lanh → xilanh, pít-tông/piston → pit-tông trong đề, ý, lời giải (làm SAU các thay_*) */
  if (r.muc) r.muc = r.muc.slice();
  for (const [cu, moi] of s.thay_y || []) { const k = (r.muc || []).map((m, j) => m.includes(cu) ? j : -1).filter(j => j >= 0); if (k.length !== 1) console.log('Sửa sau: ý không khớp đúng 1 ý', ten, cu); else r.muc[k[0]] = r.muc[k[0]].split(cu).join(moi); }
  for (const [cu, moi] of s.thay_bang || []) { const b = r.rieng.bang || ''; if (b.split(cu).length !== 2) console.log('Sửa sau: bảng không khớp đúng 1 lần', ten, cu); r.rieng = Object.assign({}, r.rieng, { bang: b.split(cu).join(moi) }); }
  for (const [cu, tep] of s.thay_hinh || []) { const k = r.hinh.indexOf(cu); if (k < 0) console.log('Sửa sau: không thấy hình', ten, cu); else r.hinh[k] = tuTep(path.join(R, tep)); }
  if (s.chuan_chu) {
    const cc = t => t == null ? t : String(t).replace(/([Xx])i[ -]lanh/g, '$1ilanh').replace(/([Pp])(?:í|i)t-tông/g, '$1it-tông').replace(/([Pp])iston/g, '$1it-tông');
    r.de = cc(r.de); if (r.muc) r.muc = r.muc.map(cc); r.giai = cc(r.giai);
  }
  daSuaSau.push(ten);
}
/* mục 6 (xem trên): thay tại chỗ câu phòng bằng bản làm lại, GIỮ MÃ CÂU (thay mọi thứ trừ mã, nguồn, nhóm câu giống nhau) */
let daThayDS = 0;
for (const q of APDS.filter(q => q.kieu === 'thay_tai_cho')) {
  const r = theoTen.get(q.thay); if (!r || !/^p-/.test(r.noi[0])) { console.log('Áp Đ/S: không thấy câu phòng', q.tu, q.thay); continue; }
  r.de = q.de; r.muc = q.muc4.slice(); r.dap = q.dap; r.giai = q.giai; r.hinh = q.hinh ? [tuTep(q.hinh)] : []; r.loi = [];
  r.rieng = Object.assign({}, r.rieng, { bang: '', muc: q.muc, dap_do_niu_giai: undefined });
  daThayDS++;
}
if (APDS.length) console.log('Áp Đ/S 09/12: thay tại chỗ', daThayDS, 'câu, thêm', APDS.filter(q => q.kieu !== 'thay_tai_cho').length, 'câu mới');
/* soát sau khi gộp: bản giữ lại có đủ hình, đủ đề dẫn chưa */
const NOI_HINH = /(hình (bên|vẽ|dưới|sau)|như hình|đồ thị (bên|sau|dưới)|ở hình|trong hình)/i;
kho.forEach(r => {
  const chu = r.de.replace(/<[^>]+>/g, ' ').trim();
  const coHinh = r.hinh.some(h => !h.startsWith('bang-')) || /<img/.test(r.rieng.bang || '') || /\[\[img:|<img/.test(r.de + (r.muc || []).join(' '));
  if (NOI_HINH.test(chu) && !coHinh && !r.loi.some(l => /tệp hình/.test(l))) r.loi.push('đề nói tới hình nhưng không có hình');
  if (!chu && r.rieng.bang) r.loi.push('đề dẫn đang nằm trong bảng, cần chuyển ra');
});
const trungMa = kho.length - new Set(kho.map(r => r.ma)).size;

/* các bản đã gộp: so đáp án theo nội dung; riêng phép gộp theo mã đã bắt buộc cùng đáp án */
const lechTrongNhom = kho.filter(r => { const ds = r.noi.map(n => nguonCua.get(n)); return ds.slice(1).some(c => c.dang === 'tn' ? c.dap && ds[0].dap && coVeKhacDap(ds[0], c) : c.dap && ds[0].dap && coVeKhacDap(ds[0], c)); });

/* cặp nghi trùng: chia nhóm */
const nhom = { dapKhac: [], hinhKhac: [], ganGiong: [], khacSo: [], khac: [] };
kho.forEach(r => (r.nghi || []).forEach(n => {
  const o = theoTen.get(n.ten); if (!o || o === r) return;
  const k = /ĐÁP ÁN KHÁC/.test(n.ly) ? 'dapKhac' : /HÌNH khác/.test(n.ly) ? 'hinhKhac' : /khác số liệu/.test(n.ly) ? 'khacSo' : /gần giống/.test(n.ly) ? 'ganGiong' : 'khac';
  nhom[k].push({ a: o, b: r, tenA: n.ten, tenB: r.noi[0], ly: n.ly });
}));
/* cặp cô bảo xếp chung nhóm câu giống nhau (để một đề không rút cả hai): sua_kho mục "giong" = [[tenA, tenB]] */
(SUA.giong || []).forEach(([x, y]) => { const a = theoTen.get(x), b = theoTen.get(y); if (!a || !b) { console.log('Nhóm giống: không thấy', x, y); return; } nhom.ganGiong.push({ a, b, tenA: a.noi[0], tenB: b.noi[0], ly: 'gần giống: cô xếp chung nhóm' }); });
nhom.soatDap = nhom.ganGiong.filter(p => coVeKhacDap(nguonCua.get(p.tenA), nguonCua.get(p.tenB)));

const tenHinh = ds => ds.map(h => TEP[h] || h);
fs.writeFileSync(path.join(RA_JSON, 'kho-' + KHOI + '.json'), JSON.stringify({ tao: new Date().toISOString(), cau: kho.map(r => Object.assign({}, r, { hinh: tenHinh(r.hinh), nghi: (r.nghi || []).length ? r.nghi : undefined })) }, null, 1));
const mot = (r, ten) => { const c = nguonCua.get(ten); return { ten, ma: r.ma, de: c.goc_de, muc: c.goc_muc, dap: c.dap, hinh: tenHinh(c.hinh), bang: c.rieng.bang || undefined }; };
fs.writeFileSync(path.join(RA_JSON, 'nghi-trung-' + KHOI + '.json'), JSON.stringify(Object.fromEntries(Object.entries(nhom).map(([k, v]) => [k, v.map(p => ({ ly: p.ly, A: mot(p.a, p.tenA), B: mot(p.b, p.tenB) }))])), null, 1));

/* ---------- tóm tắt ---------- */
const bang = (ds, f) => ds.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
console.log('Đã cắt (chưa hoàn chỉnh):', daCat.length, 'bản', '| sửa sau khi đặt mã:', daSuaSau.length);
if (KHOI === '12') { console.log('Tổ chuyên môn: đọc', TCM.doc, 'câu, chưa đưa vào', TCM.bo.length, JSON.stringify(bang(TCM.bo, b => b.ly.replace(/:.*/, '')))); fs.writeFileSync(path.join(RA_JSON, 'tcm-chua-dua-vao.json'), JSON.stringify(TCM.bo, null, 1)); }
console.log('Câu đọc được (kể cả trùng):', tat.length, JSON.stringify(bang(tat, c => c.nguon)));
console.log('Câu sau khi gộp:', kho.length, JSON.stringify(bang(kho, r => r.dang)), '| mã bị đụng:', trungMa);
console.log('Số bản đã gộp theo lí do:', JSON.stringify(demGop));
console.log('Theo bài:', JSON.stringify(bang(kho, r => r.bai ? 'B' + String(r.bai).padStart(2, '0') : 'chưa xếp')));
console.log('Câu đang có ở 2 nơi trở lên:', kho.filter(r => new Set(r.noi.map(n => n.split(':')[0])).size > 1).length);
console.log('Gộp mà đáp án có vẻ lệch:', lechTrongNhom.length, lechTrongNhom.slice(0, 20).map(r => r.noi.join(' = ')).join(' ; '));
console.log('Cặp nghi trùng:', JSON.stringify(Object.fromEntries(Object.entries(nhom).map(([k, v]) => [k, v.length]))));
console.log('Câu có việc phải xử lí:', JSON.stringify(bang(kho.flatMap(r => r.loi.map(l => l.replace(/ tệp hình .*/, ' tệp hình'))), l => l)));
