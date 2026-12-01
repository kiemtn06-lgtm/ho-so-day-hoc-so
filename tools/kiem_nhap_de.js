/* Kiểm thử "Nhập đề từ Word / PDF" (nguon/lib/nhap_loi.js, nhap_de.js) không cần trình duyệt:
   - khứ hồi: Tạo đề xuất Word → phần nhập đọc lại → đủ câu, đủ công thức và ảnh, phương án khớp, lọc trùng nhận ra đúng câu cũ
   - công thức OMML → LaTeX, tách phương án, nhận đáp án (không đoán), phần đáp án cuối tệp, lọc trùng không xóa nhầm
   - tự kiểm vòng 1 chặn câu lỗi; câu đã nhập vào được ngân hàng của Tạo đề.
   Chạy: node tools/kiem_nhap_de.js [tệp .docx cần xem thử ...]
   Phần đọc PDF, cắt ảnh và thao tác trên trang KHÔNG kiểm được ở đây (phải thử trong trình duyệt). */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
global.window = global; global.self = global;
global.localStorage = { getItem: () => null, setItem: () => {} };
global.document = { addEventListener: () => {}, getElementById: () => null };
global.atob = global.atob || (s => Buffer.from(s, 'base64').toString('binary'));
window.katex = require(path.join(R, 'nguon/lib/katex.js'));
for (const f of ['k12-2.js', 'k10-3.js', 'ngan_hang.js', '../config.js']) eval(fs.readFileSync(path.join(R, 'nguon/data', f), 'utf8'));
const L = require(path.join(R, 'nguon/lib/nhap_loi.js'));
eval(fs.readFileSync(path.join(R, 'nguon/lib/nhap_de.js'), 'utf8'));
eval(fs.readFileSync(path.join(R, 'nguon/lib/tao_de.js'), 'utf8'));
TaoDe.init({ cfg: window.HO_SO, data: window.HSDH_DATA, ve: () => {} });
const X = TaoDe._, N = NhapDe._;
let loi = 0, so = 0; const dung = (d, m) => { so++; if (!d) { loi++; console.log('  ✗ ' + m); } };

/* đoạn văn giả: «u:chữ» = có dấu gạch chân */
const D = s => { const m = []; let ra = '', i = 0; s.replace(/«(\w+):([^»]*)»/g, (x, k, t, o) => { ra += s.slice(i, o); m.push({ a: ra.length, b: ra.length + t.length, k: { [k]: 1 } }); ra += t; i = o + x.length; return x; }); return { s: ra + s.slice(i), m }; };
const mot = (...d) => L.tachCau(d.map(D)).cau;

/* 1. tách câu, nhận đáp án */
let q = mot('Câu 1. Đơn vị của lực là', 'A. kg.\tB. «u:N».\tC. m/s.\tD. J.')[0];
dung(q.dang === 'tn' && q.dap === 'B' && q.pa.join('|') === 'kg.|N.|m/s.|J.', 'đáp án gạch chân: ' + JSON.stringify(q));
q = mot('Câu 2. Chọn câu đúng.', 'A. một', 'B. hai', 'C. ba', 'D. bốn')[0];
dung(q.dap === '' && q.pa[3] === 'bốn', 'không có dấu thì để trống đáp án, không đoán: ' + JSON.stringify(q));
q = mot('Câu 3. Hỏi', '«u:A». một', 'B. hai', 'C. ba', 'D. bốn', 'Lời giải', 'Chọn C')[0];
dung(q.dap === '' && q.canh.some(c => /MÂU THUẪN/.test(c)), 'gạch chân A nhưng "Chọn C" phải báo mâu thuẫn: ' + JSON.stringify(q));
q = mot('PHẦN II. Câu trắc nghiệm đúng sai', 'Câu 1. Một vật rơi.', 'a) Ý một. Đúng', 'b) Ý hai. Sai', 'c) Ý ba. Sai', 'd) Ý bốn. Đúng')[0];
dung(q.dang === 'ds' && q.dap === 'DSSD' && q.y[0] === 'Ý một.', 'đúng/sai ghi cuối ý: ' + JSON.stringify(q));
q = mot('Câu 1. Xét các phát biểu đúng sai', 'a) một', 'b) hai', 'c) ba', 'd) bốn')[0];
dung(q.dap === '????', 'đúng/sai không có dấu thì để ????: ' + q.dap);
q = mot('PHẦN III. Câu trả lời ngắn', 'Câu 1. Tính v.', 'Đáp án: -2,5')[0];
dung(q.dang === 'tln' && q.dap === '-2,5', 'trả lời ngắn: ' + JSON.stringify(q));
const hai = mot('Câu 1. A', 'A. 1\tB. 2\tC. 3\tD. 4', 'Câu 2. B', 'A. 5\tB. 6\tC. 7\tD. 8', 'ĐÁP ÁN VÀ HƯỚNG DẪN', 'Câu 1', 'Đáp án: C', 'Câu 2', 'Đáp án: A');
dung(hai.length === 2 && hai[0].dap === 'C' && hai[1].dap === 'A', 'phần đáp án cuối tệp: ' + JSON.stringify(hai.map(x => x.dap)));
const bon = mot('Câu 1. A', 'A. 1\tB. 2\tC. 3\tD. 4', 'Câu 2. B', 'A. 5\tB. 6\tC. 7\tD. 8', 'LỜI GIẢI', 'Câu 1. Phần mới', 'A. 9\tB. 2\tC. 3\tD. 4');
dung(bon.length === 3, 'tiêu đề giữa tệp, sau đó vẫn là đề thì không được cắt: ' + bon.length);

const buoi = mot('Đáp án và hướng dẫn – Buổi 1\t10', 'Buổi 1 – Bài 8. Mô hình', 'Câu 1. [M1] A', 'A. 1\tB. 2\tC. 3\tD. 4', 'Câu 2. [M2] B', 'A. 5\tB. 6\tC. 7\tD. 8', 'Đáp án và hướng dẫn – Buổi 1', 'PHẦN I', 'Câu 1 [M1]', 'Đáp án: C', 'Câu 2 [M2]', 'Đáp án: A',
  'Buổi 2 – Bài 9. Boyle', 'Câu 1. C', 'A. 1\tB. 2\tC. 3\tD. 4', 'Câu 2. D', 'A. 5\tB. 6\tC. 7\tD. 8', 'Đáp án và hướng dẫn – Buổi 2', 'Câu 1', 'Đáp án: D', 'Câu 2', 'Đáp án: B');
dung(buoi.length === 4 && buoi.map(x => x.dap).join('') === 'CADB' && buoi.map(x => x.bai).join() === '8,8,9,9', 'đáp án theo từng buổi: ' + JSON.stringify(buoi.map(x => [x.so, x.dap, x.bai])));

const giua = mot('PHẦN III. Câu trả lời ngắn', 'Câu 1. Tính n.', 'Câu 2. Tính N.', 'Đáp án và hướng dẫn', 'PHẦN III', 'Câu 1', 'n = 15/44 = 0,34 mol. Đáp số: 0,34.', 'Câu 2', 'Đáp số: 3,0.10²³ ... Đáp số: 3');
dung(giua.length === 2 && giua[0].dap === '0,34', 'đáp số giữa dòng: ' + JSON.stringify(giua.map(x => x.dap)));
const rieng = mot('Câu 1. A', 'a) x', 'Câu 2. Một người đi', 'Đáp án:', 'a) 425 m.', 'Câu 1. Một người bơi', 'a) y');
dung(rieng.length === 3, 'dòng "Đáp án:" của một câu không được nuốt câu sau: ' + rieng.length);

/* 2. lọc trùng */
const c = (de, pa, dap, hinh) => ({ dang: 'tn', de, pa, dap, hinh: hinh || [], ten: de });
const cu = [c('Quãng đường vật đi được trong 2 s là', ['4 m', '8 m', '2 m', '6 m'], 'A')];
let k = L.locTrung([c('Quãng đường vật đi được trong 2 s là:', ['8 m', '4 m', '6 m', '2 m'], 'B')], cu)[0];
dung(k.trung, 'đảo phương án, cùng đáp án → trùng');
k = L.locTrung([c('Quãng đường vật đi được trong 3 s là', ['4 m', '8 m', '2 m', '6 m'], 'A')], cu)[0];
dung(!k.trung && /khác số liệu/.test((k.nghi[0] || {}).ly), 'khác số liệu → giữ, cảnh báo: ' + JSON.stringify(k));
k = L.locTrung([c('Quãng đường vật đi được trong 2 s là', ['4 m', '8 m', '2 m', '6 m'], 'B')], cu)[0];
dung(!k.trung && /ĐÁP ÁN KHÁC/.test((k.nghi[0] || {}).ly), 'đáp án khác → giữ, cảnh báo');
k = L.locTrung([c('Quãng đường vật đi được trong 2 s là', ['4 m', '8 m', '2 m', '6 m'], 'A', ['h1'])], cu)[0];
dung(!k.trung && /HÌNH/.test((k.nghi[0] || {}).ly), 'khác hình → giữ, cảnh báo');
const lo = L.locTrung([c('Câu lặp', ['1', '2', '3', '4'], 'A', ['x']), c('Câu lặp', ['1', '2', '3', '4'], 'A', ['x'])], []);
dung(!lo[0].trung && lo[1].trung, 'hai câu giống nhau trong cùng tệp → bỏ câu sau');
k = L.locTrung([c('Hệ số là $1,5$', ['$-2$', '2', '3', '4'], 'A')], [c('Hệ số là $1,5$', ['2', '$2$', '3', '4'], 'A')])[0];
dung(!k.trung, 'dấu âm khác nhau không được coi là trùng');

/* 3. công thức OMML → LaTeX: đi vòng qua bộ đổi LaTeX → Equation của Tạo đề */
for (const tex of ['\\dfrac{p_1V_1}{T_1}', '\\vec{F}=m\\vec{a}', '\\sqrt{2gh}', 'v^{2}-v_{0}^{2}=2as', '\\overline{v}', '1,5\\cdot 10^{-3}\\ \\mathrm{m/s^2}', '\\alpha+\\beta=90^{\\circ}', '\\text{hằng số}']) {
  const n = L.docXml(X.omml(tex)).c[0], r = L.ommlLatex(n);
  let ok = !r.la; try { window.katex.renderToString(r.tex, { throwOnError: true, strict: false }); } catch (e) { ok = false; }
  dung(ok && /<m:oMath>./.test(X.omml(r.tex)), 'công thức ' + tex + ' → ' + r.tex);
}

/* 4. tự kiểm vòng 1 */
const cn = o => Object.assign(N.cauNhap({ so: 1, bai: 1, dang: 'tn', de: 'Đề', pa: ['1', '2', '3', '4'], y: null, dap: 'A', giai: '', canh: [], cachNhan: '' }, 't.docx'), o);
dung(N.kiem(cn({})).dat, 'câu đủ phải đạt');
dung(N.kiem(cn({ dap: '' })).loi.length, 'thiếu đáp án phải chặn');
dung(N.kiem(cn({ de: 'Cho ⟦thiếu⟧' })).loi.length, 'còn chỗ thiếu phải chặn');
dung(N.kiem(cn({ de: 'Cho $\\dfrac{1}{$' })).loi.length, 'công thức hỏng phải chặn');
dung(!N.kiem(cn({ de: 'Cho đồ thị như hình vẽ' })).dat, 'nhắc tới hình mà không có ảnh thì phải đối chiếu');
dung(N.kiem(cn({ de: 'Cho đồ thị như hình vẽ', daXem: true })).dat, 'đã đối chiếu thì đạt');
dung(N.kiem(cn({ dang: 'tln', pa: null, dap: '12345' })).loi.length, 'đáp số quá 4 ô phải chặn');

(async () => {
  /* 5. khứ hồi qua tệp Word thật do Tạo đề xuất ra */
  const k10 = {}; HSDH_DATA['10-3'].bai.forEach(b => k10['10-3:' + b.ma] = 1);
  Object.assign(X.S, { ten: 'thu', chon: k10, n: { tn: 36, ds: 8, tln: 6 }, soMa: 1, maDau: 101, daoPA: true, giuMa1: false, de: null }); X.taoDe();
  const W = await L.docWord(X.docxDe(X.S.de)), kq = L.tachCau(W.doan), x = X.lamMa(X.S.de)['101'];
  const dem = {}; kq.cau.forEach(q => dem[q.dang] = (dem[q.dang] || 0) + 1);
  dung(dem.tn === 36 && dem.ds === 8 && dem.tln === 6, 'khứ hồi: số câu ' + JSON.stringify(dem));
  dung(W.dem.cong_thuc === W.tho.cong_thuc && W.dem.anh === W.tho.anh && W.dem.cong_thuc > 0 && W.dem.anh > 0, 'khứ hồi: đếm đối chiếu ' + JSON.stringify([W.dem, W.tho]));
  dung(kq.cau.reduce((t, q) => t + q.anh.length, 0) === W.dem.anh, 'khứ hồi: mọi ảnh phải nằm trong câu');
  const goc = [].concat(x.tn, x.ds, x.tln);
  goc.forEach((it, i) => {
    const g = X.cau(it.k), d = kq.cau[i]; if (!d) return;
    dung(!!d.anh.length === !!g.anh, 'khứ hồi: ảnh của câu ' + it.k);
    dung((g.tn ? 'tn' : d.dang) === d.dang, 'khứ hồi: dạng câu ' + it.k);
    [d.de].concat(d.pa || [], d.y || []).forEach(s => (s.match(/\$[^$]+\$/g) || []).forEach(t => { try { window.katex.renderToString(t.slice(1, -1), { throwOnError: true, strict: false }); } catch (e) { dung(false, it.k + ': công thức đọc lại hỏng ' + t); } }));
  });
  /* câu đọc lại từ chính ngân hàng: lọc trùng phải nhận ra (câu không hình → trùng; câu có hình → nghi trùng, không tự xóa) */
  const cu2 = goc.map(it => { const g = X.cau(it.k); return { dang: g.dang, de: X.boNguon(g.dang === 'ds' ? (g.ds.dan || g.de) : g.de), pa: g.tn && g.tn.phuong_an, y: g.ds && g.ds.y.map(y => y.noi_dung), dap: '', hinh: g.anh ? ['kho:' + g.anh] : [], ten: it.k }; });
  const moi = kq.cau.map(d => ({ dang: d.dang, de: d.de, pa: d.pa, y: d.y, dap: '', hinh: d.anh.map(a => 'moi' + a.i), ten: 'moi' }));
  const t = L.locTrung(moi, cu2), thay = t.filter(r => r.trung || r.nghi.length).length;
  dung(thay >= 45, 'khứ hồi: lọc trùng chỉ nhận ra ' + thay + '/50 câu đã có');
  dung(t.every((r, i) => !(r.trung && moi[i].hinh.length)), 'câu có hình không được tự xóa khi không so được hình');
  console.log('Khứ hồi: ' + kq.cau.length + ' câu, ' + W.dem.cong_thuc + ' công thức, ' + W.dem.anh + ' ảnh; lọc trùng nhận ra ' + thay + ' câu (' + t.filter(r => r.trung).length + ' trùng hẳn)');

  /* 6. câu đã nhập vào ngân hàng của Tạo đề */
  N.datKho([{ khoi: '11', chuong: HO_SO.khoi['11'].chuong[0].ten, bai: 'B1', baiTen: 'Bài 1', vong2: false, vet: [], anh: {}, q: { id: 'NH-thu', dang: 'tn', de: 'Câu nhập thử', hinh: [], tn: { phuong_an: ['1', '2', '3', '4'], dap_an: 'A', giai_thich: '' } } }]);
  TaoDe.init({ cfg: HO_SO, data: HSDH_DATA, ve: () => {} });
  const html = TaoDe.html(); /* dựng kho */
  const ch = X.khoCua('11-1');
  dung(ch && ch.bai.some(b => b.cau_hoi.some(q => q.id === 'NH-thu')), 'câu nhập chưa vào ngân hàng');
  const nq = X.cau('11-1:NH-thu');
  dung(nq && !X.hopLe('11-1', nq) && /chưa qua vòng 2/.test(nq.phan_van), 'câu nhập phải rút được và có nhãn chưa qua vòng 2');
  dung(/data-nd="mo"/.test(html), 'Tạo đề chưa có nút Nhập đề');

  /* xem thử tệp thật */
  for (const f of process.argv.slice(2)) {
    const w = await L.docWord(fs.readFileSync(f)), r = L.tachCau(w.doan), d = {}; r.cau.forEach(q => d[q.dang] = (d[q.dang] || 0) + 1);
    console.log(path.basename(f) + ': ' + r.cau.length + ' câu ' + JSON.stringify(d) + ', có đáp án ' + r.cau.filter(q => q.dap && !/\?/.test(q.dap)).length + '\n  đọc được ' + JSON.stringify(w.dem) + '\n  trong tệp ' + JSON.stringify(w.tho) + ', ảnh ngoài câu ' + r.ngoai.anh.length);
  }
  console.log(loi ? '\nCÓ ' + loi + ' LỖI / ' + so + ' phép thử' : '\nĐúng hết (' + so + ' phép thử).');
  process.exit(loi ? 1 : 0);
})();
