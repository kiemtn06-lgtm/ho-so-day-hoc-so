/* Ngân hàng câu hỏi lấy từ các bài của Chấm điểm tự động, gõ lại thành chữ, xếp theo bài.
   Nguồn: tools/ngan_hang_cham/src/*.txt (sửa ở đây). Ra: nguon/data/ngan_hang.js (window.HSDH_NH) + hình ở ngan-hang/hinh/ (tệp riêng, trang tải khi cần), Tạo đề kiểm tra dùng.
   Chạy: node tools/ngan_hang_cham/dung.js   rồi   node tools/dong_goi.js

   Mỗi câu một khối:
     ### <mã câu> | <chương>:<bài> | tn|ds|tln | <đáp án: A / DSDS / 2,5>
     nguon: <bài kiểm tra gốc, câu số>
     anh: <tệp hình trong "Cham tu dong/de" hoặc tools/ngan_hang_cham/hinh>[@x0,y0,x1,y1 vùng cắt]   (không bắt buộc)
     <đề, công thức trong $...$, nhiều dòng>
     A. ... B. ... C. ... D. ...        (trắc nghiệm, mỗi phương án một dòng)
     a) ... b) ... c) ... d) ...        (đúng/sai)
     LG: <lời giải>                     (đúng/sai: "a) Đúng: ...  b) Sai: ..." thì tách theo ý)
     pv: <ghi chú cần cô xem lại>       (không bắt buộc)
     nhom: <tên>                        câu gần giống nhau cùng nhóm: mỗi đề chỉ rút một câu (gán bằng gan_nhom.js)
*/
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..', '..');
const CHUONG = {
  '10-1': { khoi: '10', chuong: 'Mở đầu', bai: { B1: 'Bài 1. Làm quen với vật lí', B2: 'Bài 2. Các quy tắc an toàn trong phòng thực hành vật lí', B3: 'Bài 3. Thực hành tính sai số trong phép đo. Ghi kết quả đo' } },
  '10-2': { khoi: '10', chuong: 'Động học', bai: { B4: 'Bài 4. Độ dịch chuyển và quãng đường đi được', B5: 'Bài 5. Tốc độ và vận tốc', B6: 'Bài 6. Thực hành: Đo tốc độ của vật chuyển động', B7: 'Bài 7. Đồ thị độ dịch chuyển – thời gian', B8: 'Bài 8. Chuyển động biến đổi. Gia tốc', B9: 'Bài 9. Chuyển động thẳng biến đổi đều', B10: 'Bài 10. Sự rơi tự do', B11: 'Bài 11. Thực hành: Đo gia tốc rơi tự do', B12: 'Bài 12. Chuyển động ném' } },
  '11-1': { khoi: '11', chuong: 'Dao động', bai: { B1: 'Bài 1. Dao động điều hoà', B2: 'Bài 2. Mô tả dao động điều hoà', B3: 'Bài 3. Vận tốc, gia tốc trong dao động điều hoà', B4: 'Bài 4. Bài tập về dao động điều hoà', B5: 'Bài 5. Động năng. Thế năng. Sự chuyển hoá năng lượng trong dao động điều hoà', B6: 'Bài 6. Dao động tắt dần. Dao động cưỡng bức. Hiện tượng cộng hưởng', B7: 'Bài 7. Bài tập về sự chuyển hoá năng lượng trong dao động điều hoà' } },
  '11-2': { khoi: '11', chuong: 'Sóng', bai: { B8: 'Bài 8. Mô tả sóng', B9: 'Bài 9. Sóng ngang. Sóng dọc. Sự truyền năng lượng của sóng cơ', B10: 'Bài 10. Thực hành: Đo tần số của sóng âm', B11: 'Bài 11. Sóng điện từ', B12: 'Bài 12. Giao thoa sóng', B13: 'Bài 13. Sóng dừng', B14: 'Bài 14. Bài tập về sóng', B15: 'Bài 15. Thực hành: Đo tốc độ truyền âm' } },
  '12-1': { khoi: '12', chuong: 'Vật lí nhiệt', bai: { B1: 'Bài 1. Cấu trúc của chất. Sự chuyển thể', B2: 'Bài 2. Nội năng. Định luật 1 của nhiệt động lực học', B3: 'Bài 3. Nhiệt độ. Thang nhiệt độ – nhiệt kế', B4: 'Bài 4. Nhiệt dung riêng', B5: 'Bài 5. Nhiệt nóng chảy riêng', B6: 'Bài 6. Nhiệt hoá hơi riêng', B7: 'Bài 7. Bài tập về vật lí nhiệt' } },
  '12-2': { khoi: '12', chuong: 'Khí lí tưởng', bai: { B8: 'Bài 8. Mô hình động học phân tử chất khí', B9: 'Bài 9. Định luật Boyle', B10: 'Bài 10. Định luật Charles', B11: 'Bài 11. Phương trình trạng thái của khí lí tưởng', B12: 'Bài 12. Áp suất khí theo mô hình động học phân tử. Quan hệ giữa động năng phân tử và nhiệt độ', B13: 'Bài 13. Bài tập về khí lí tưởng' } }
};
const loi = [], out = {}, anh = {};
/* hình để thành tệp riêng (không nhúng vào hồ sơ cho nhẹ), dựng lại thì xóa hết rồi ghi lại */
const THU_HINH = path.join(R, 'ngan-hang', 'hinh');
fs.rmSync(THU_HINH, { recursive: true, force: true }); fs.mkdirSync(THU_HINH, { recursive: true });
/* hình: cắt (nếu có vùng), thu nhỏ, nén bằng nen_hinh.py; cùng một tệp + vùng thì dùng chung một ảnh */
function hinh(spec, id) {
  const [f, vung] = spec.split('@'), k = 'nh/' + spec.replace(/^de\//, '').replace(/\.(png|jpe?g)/i, '').replace(/[^\w-]+/g, '_');
  if (anh[k]) return k;
  const p = [path.join(R, 'Cham tu dong', f), path.join(__dirname, 'hinh', f), path.join(__dirname, f)].find(x => fs.existsSync(x));
  if (!p) { loi.push(id + ': không thấy hình ' + f); return ''; }
  const tam = path.join(__dirname, '.nen');
  const duoi = execFileSync('python', ['-I', '-X', 'utf8', path.join(__dirname, 'nen_hinh.py'), p, tam, vung || ''], { encoding: 'utf8' }).trim();
  const ten = k.slice(3) .replace(/.(png|jpe?g)/i, '') + '.' + duoi;
  fs.renameSync(tam + '.' + duoi, path.join(THU_HINH, ten));
  anh[k] = 'ngan-hang/hinh/' + ten;
  return k;
}
function so(s) { return parseFloat(String(s).replace(',', '.')); }
for (const f of fs.readdirSync(path.join(__dirname, 'src')).filter(f => f.endsWith('.txt')).sort()) {
  const txt = fs.readFileSync(path.join(__dirname, 'src', f), 'utf8').replace(/\r/g, '');
  txt.split(/^### /m).slice(1).forEach(kh => {
    const L = kh.split('\n'), h = L[0].split('|').map(s => s.trim()), id = h[0], [dl, bai] = h[1].split(':'), dang = h[2], dap = h[3];
    if (!CHUONG[dl] || !CHUONG[dl].bai[bai]) { loi.push(f + ' ' + id + ': chưa gán bài đúng (' + h[1] + ')'); return; }
    let nguon = '', an = '', lg = '', pv = '', nhom = '', de = [], pa = [], y = [];
    L.slice(1).forEach(l => {
      let m;
      if ((m = l.match(/^nguon:\s*(.*)$/))) nguon = m[1];
      else if ((m = l.match(/^anh:\s*(.*)$/))) an = m[1].trim();
      else if ((m = l.match(/^LG:\s*(.*)$/))) lg = m[1];
      else if ((m = l.match(/^pv:\s*(.*)$/))) pv = m[1];
      else if ((m = l.match(/^nhom:\s*(.*)$/))) nhom = m[1].trim();
      else if (dang === 'tn' && (m = l.match(/^([ABCD])\.\s*(.*)$/))) pa.push(m[2].replace(/[.;]\s*$/, function (x) { return x.trim() === '.' ? '.' : ''; }));
      else if (dang === 'ds' && (m = l.match(/^([abcd])\)\s*(.*)$/))) y.push(m[2]);
      else if (l.trim()) de.push(l);
    });
    const q = { id: 'CD-' + id, dang, muc: '', nguon: 'Chấm điểm · ' + nguon, de: de.join('\n'), hinh: [], dau: '', sinh: null };
    if (an) q.anh = hinh(an, id);
    if (pv) q.phan_van = pv;
    if (nhom) q.nhom = dl + ':' + nhom;
    if (dang === 'tn') { if (pa.length !== 4 || !/^[ABCD]$/.test(dap)) loi.push(id + ': trắc nghiệm cần 4 phương án và đáp án A-D'); q.tn = { phuong_an: pa, dap_an: dap, giai_thich: lg }; }
    else if (dang === 'ds') {
      const k = dap.replace(/Đ/g, 'D');
      if (y.length !== 4 || !/^[DS]{4}$/.test(k)) loi.push(id + ': đúng/sai cần 4 ý và đáp án dạng DSDS');
      const gt = {}; String(lg).replace(/^Đáp án:[^.]*?(?=\s[a]\)\s*(Đúng|Sai)\s*[:.])/, '').split(/\s(?=[abcd]\)\s*(?:Đúng|Sai)\s*[:.])/).forEach(p => { const m = p.trim().match(/^([abcd])\)\s*(?:Đúng|Sai)\s*[:.]\s*(.*)$/); if (m) gt[m[1]] = m[2]; });
      q.ds = { dan: q.de, y: y.map((t, i) => ({ nhan: 'abcd'[i], noi_dung: t, dung: k[i] === 'D', giai_thich: gt['abcd'[i]] || '' })) };
      if (!Object.keys(gt).length && lg && !/^Đáp án:[^a-z]*$/i.test(lg.replace(/[abcd]\)\s*(Đúng|Sai)\s*·?/g, ''))) q.ds.loi_giai = lg;
    }
    else if (dang === 'tln') { if (!isFinite(so(dap))) loi.push(id + ': đáp số không phải số: ' + dap); q.tln = { dap_so: so(dap), don_vi: '', dung_sai: 0, cach_giai: lg }; }
    else loi.push(id + ': dạng câu lạ ' + dang);
    const c = out[dl] = out[dl] || { khoi: CHUONG[dl].khoi, chuong: CHUONG[dl].chuong, bai: {} };
    (c.bai[bai] = c.bai[bai] || []).push(q);
  });
}
const NH = {};
Object.keys(out).forEach(dl => {
  const c = out[dl];
  NH[dl] = { khoi: c.khoi, chuong: c.chuong, bai: Object.keys(CHUONG[dl].bai).filter(b => c.bai[b]).map(b => ({ ma: b, ten: CHUONG[dl].bai[b], cau_hoi: c.bai[b] })) };
});
if (loi.length) { console.log('LỖI:\n' + loi.join('\n')); process.exit(1); }
const ra = '/* TỰ TẠO bằng tools/ngan_hang_cham/dung.js từ tools/ngan_hang_cham/src/*.txt (câu của các bài Chấm điểm tự động, xếp theo bài). Không sửa tay. */\nwindow.HSDH_NH = ' + JSON.stringify({ chuong: NH, anh }) + ';\n';
fs.writeFileSync(path.join(R, 'nguon', 'data', 'ngan_hang.js'), ra);
let n = 0; const tk = Object.keys(NH).map(dl => dl + ': ' + NH[dl].bai.map(b => { n += b.cau_hoi.length; return b.ma + ' ' + b.cau_hoi.length; }).join(', '));
console.log('Đã tạo nguon/data/ngan_hang.js: ' + n + ' câu, ' + Object.keys(anh).length + ' hình, ' + (ra.length / 1024).toFixed(0) + ' KB\n' + tk.join('\n'));
