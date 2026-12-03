/* Đưa câu của bộ THẺ ÔN LÍ THUYẾT (on-tap/k1x-the-ly-thuyet-*.html, đã công khai trong hồ sơ) vào ngân hàng,
   để Tạo đề, Kho câu hỏi và bản gom (tools/kho/gom.js <khối>) thấy được.
   - Mỗi thẻ là câu trắc nghiệm HAI phương án (A, B) như trên trang: giữ đúng hai phương án, không thêm phương án.
     Tạo đề không rút các câu này lên phiếu 4 phương án (q.loai), chỉ để xem trong Kho câu hỏi và dùng cho phòng làm bài.
   - Thẻ trùng hoặc gần giống câu đã có trong kho (cùng ý hỏi, cùng đáp án) KHÔNG đưa vào: danh sách ở tools/kho/the_on_trung.json
     (mã thẻ → mã câu đã có, chỉ chứa mã, không chứa đáp án).
   - Hình: ảnh của trang thẻ (on-tap/hinh-k1x-the/); đồ thị trang tự vẽ bằng hàm (thẻ K12) được ghi ra on-tap/hinh-k12-the/ve-<tên>.svg.
   Nguồn sửa vẫn là trang thẻ. Sửa trang → node tools/kho/the_on_vao_kho.js → node tools/kho/gom.js <khối> → node tools/dong_goi.js.
   Ra: nguon/data/the_on.js (không sửa tay). Tệp này nối thêm vào window.HSDH_NH nên phải nạp SAU ngan_hang.js.
   Mã câu: TO-<số thứ tự thẻ trong mảng C của trang, 3 chữ số>; trang chỉ thêm thẻ mới vào CUỐI mảng nên mã không đổi. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..', '..');

const TEN = {
  10: ['', 'Bài 1. Làm quen với vật lí', 'Bài 2. Các quy tắc an toàn trong phòng thực hành vật lí', 'Bài 3. Thực hành tính sai số trong phép đo. Ghi kết quả đo',
    'Bài 4. Độ dịch chuyển và quãng đường đi được', 'Bài 5. Tốc độ và vận tốc', 'Bài 6. Thực hành: Đo tốc độ của vật chuyển động', 'Bài 7. Đồ thị độ dịch chuyển – thời gian',
    'Bài 8. Chuyển động biến đổi. Gia tốc', 'Bài 9. Chuyển động thẳng biến đổi đều', 'Bài 10. Sự rơi tự do', 'Bài 11. Thực hành: Đo gia tốc rơi tự do', 'Bài 12. Chuyển động ném',
    'Bài 13. Tổng hợp và phân tích lực. Cân bằng lực', 'Bài 14. Định luật 1 Newton', 'Bài 15. Định luật 2 Newton', 'Bài 16. Định luật 3 Newton', 'Bài 17. Trọng lực và lực căng',
    'Bài 18. Lực ma sát', 'Bài 19. Lực cản và lực nâng', 'Bài 20. Một số ví dụ về cách giải các bài toán thuộc phần động lực học', 'Bài 21. Moment lực. Cân bằng của vật rắn',
    'Bài 22. Thực hành: Tổng hợp lực'],
  11: ['', 'Bài 1. Dao động điều hoà', 'Bài 2. Mô tả dao động điều hoà', 'Bài 3. Vận tốc, gia tốc trong dao động điều hoà', 'Bài 4. Bài tập về dao động điều hoà',
    'Bài 5. Động năng. Thế năng. Sự chuyển hoá năng lượng trong dao động điều hoà', 'Bài 6. Dao động tắt dần. Dao động cưỡng bức. Hiện tượng cộng hưởng', 'Bài 7. Bài tập về sự chuyển hoá năng lượng trong dao động điều hoà',
    'Bài 8. Mô tả sóng', 'Bài 9. Sóng ngang. Sóng dọc. Sự truyền năng lượng của sóng cơ', 'Bài 10. Thực hành: Đo tần số của sóng âm', 'Bài 11. Sóng điện từ',
    'Bài 12. Giao thoa sóng', 'Bài 13. Sóng dừng', 'Bài 14. Bài tập về sóng', 'Bài 15. Thực hành: Đo tốc độ truyền âm'],
  12: ['', 'Bài 1. Cấu trúc của chất. Sự chuyển thể', 'Bài 2. Nội năng. Định luật 1 của nhiệt động lực học', 'Bài 3. Nhiệt độ. Thang nhiệt độ – nhiệt kế', 'Bài 4. Nhiệt dung riêng',
    'Bài 5. Nhiệt nóng chảy riêng', 'Bài 6. Nhiệt hoá hơi riêng', 'Bài 7. Bài tập về vật lí nhiệt', 'Bài 8. Mô hình động học phân tử chất khí', 'Bài 9. Định luật Boyle',
    'Bài 10. Định luật Charles', 'Bài 11. Phương trình trạng thái của khí lí tưởng', 'Bài 12. Áp suất khí theo mô hình động học phân tử', 'Bài 13. Bài tập về khí lí tưởng']
};
/* chương của hồ sơ (tên phải trùng tên chương trong nguon/config.js) theo bài */
const CHUONG = {
  10: b => b <= 3 ? ['10-1', 'Mở đầu'] : b <= 12 ? ['10-2', 'Động học'] : ['10-3', 'Động lực học'],
  11: b => b <= 7 ? ['11-1', 'Dao động'] : ['11-2', 'Sóng'],
  12: b => b <= 7 ? ['12-1', 'Vật lí nhiệt'] : ['12-2', 'Khí lí tưởng']
};
const TRANG = { 10: 'k10-the-ly-thuyet-c1-c3.html', 11: 'k11-the-ly-thuyet-c1-c2.html', 12: 'k12-the-ly-thuyet-c1-c2.html' };
/* bài của thẻ: lấy "Bài N" (hoặc "Hình N.x") đầu tiên trong cột nguồn; thẻ dưới đây xếp tay (số = vị trí trong mảng C, đếm từ 0)
   vì nguồn không ghi bài hoặc bài đầu tiên không phải bài chính của câu */
const BAI_TAY = {
  10: { 103: 22 },                                   // thí nghiệm tổng hợp hai lực đồng quy: Bài 22
  11: {},
  12: { 39: 8, 62: 1, 63: 1, 64: 1, 65: 1, 66: 1, 69: 5, 73: 10, 74: 9, 75: 9 }   // 39: tốc độ phân tử theo nhiệt độ (mô hình động học, Bài 8); 62–66, 69, 73–75: thẻ đọc đồ thị lấy từ bộ 02
};
const MUC = { NB: 'nb', TH: 'th', VD: 'vd', VDC: 'vdc' };
const LOAI = 'thẻ ôn 2 phương án A, B: không hợp phiếu 4 phương án';
const TRUNG = JSON.parse(fs.readFileSync(path.join(__dirname, 'the_on_trung.json'), 'utf8'));

function docTrang(f) {
  const h = fs.readFileSync(path.join(R, 'on-tap', f), 'utf8'), i = h.indexOf('var UNITS='), j = h.indexOf('var KEY=', i);
  if (i < 0 || j < 0) throw new Error(f + ': không thấy mảng dữ liệu thẻ (var UNITS= … var KEY=)');
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(h.slice(i, j) + '\nthis.UNITS=UNITS;this.C=C;this.FIG=FIG;this.ANH=typeof ANH==="undefined"?{}:ANH;', ctx);
  return ctx;
}

const ra = { chuong: {}, anh: {} }, tom = [];
for (const khoi of [10, 11, 12]) {
  if (!fs.existsSync(path.join(R, 'on-tap', TRANG[khoi]))) continue;
  const { UNITS, C, FIG, ANH } = docTrang(TRANG[khoi]), bo = TRUNG[khoi] || {};
  let dem = 0, boDi = 0;
  C.forEach((c, i) => {
    const id = 'TO-' + String(i + 1).padStart(3, '0');
    if (bo[id]) { boDi++; return; }
    const m = /Bài (\d+)|Hình (\d+)\./.exec(c[6] || '');
    const b = BAI_TAY[khoi][i] || (m ? +(m[1] || m[2]) : 0);
    if (!b || !TEN[khoi][b]) throw new Error('Khối ' + khoi + ' thẻ ' + i + ': chưa xếp được bài (' + c[6] + '), thêm vào BAI_TAY');
    if (!MUC[c[1]]) throw new Error('Khối ' + khoi + ' thẻ ' + i + ': mức lạ ' + c[1]);
    /* đáp án đúng đặt ở A hoặc B xen kẽ theo mã (trang thẻ tự xáo khi hiện) */
    const dungA = ((i * 7 + 3) % 5) % 2 === 0;
    const q = { id, dang: 'tn', muc: MUC[c[1]], nguon: 'Thẻ ôn lí thuyết', chu_de: UNITS[c[0]].n, de: c[2], hinh: [], da_soat_hinh: true,
      tn: { phuong_an: dungA ? [c[3], c[4]] : [c[4], c[3]], dap_an: dungA ? 'A' : 'B', giai_thich: c[5] + (c[6] ? ' (' + c[6] + ')' : '') }, loai: LOAI };
    if (c[7]) {
      let tep;
      if (ANH[c[7]]) tep = 'on-tap/hinh-k' + khoi + '-the/' + ANH[c[7]][0];
      else if (FIG[c[7]]) {   // đồ thị trang tự vẽ bằng hàm: ghi ra tệp SVG cạnh ảnh của trang
        tep = 'on-tap/hinh-k' + khoi + '-the/ve-' + c[7] + '.svg';
        const svg = FIG[c[7]]();
        const f = path.join(R, tep);
        if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== svg) fs.writeFileSync(f, svg);
      } else throw new Error('Khối ' + khoi + ' thẻ ' + i + ': không có hình ' + c[7]);
      if (!fs.existsSync(path.join(R, tep))) throw new Error('Thiếu tệp hình ' + tep);
      const k = 'the' + khoi + '-' + path.basename(tep);
      ra.anh[k] = tep; q.anh = k;
    }
    const [dl, tenCh] = CHUONG[khoi](b), ma = 'B' + b;
    const ch = ra.chuong[dl] = ra.chuong[dl] || { khoi: String(khoi), chuong: tenCh, bai: [] };
    let bai = ch.bai.find(x => x.ma === ma);
    if (!bai) { bai = { ma, ten: TEN[khoi][b], cau_hoi: [] }; ch.bai.push(bai); }
    bai.cau_hoi.push(q); dem++;
  });
  Object.keys(bo).forEach(id => { if (+id.slice(3) > C.length) throw new Error('the_on_trung.json khối ' + khoi + ': không có thẻ ' + id); });
  tom.push('K' + khoi + ': ' + dem + ' câu vào kho, ' + boDi + ' thẻ trùng bỏ');
}
for (const dl in ra.chuong) ra.chuong[dl].bai.sort((a, b) => +a.ma.slice(1) - +b.ma.slice(1));

const js = '/* Câu của bộ thẻ ôn lí thuyết (on-tap/k1x-the-ly-thuyet-*.html), hai phương án. Tạo bằng tools/kho/the_on_vao_kho.js, không sửa tay. */\n' +
  '(function () {\n  var them = ' + JSON.stringify(ra) + ';\n' +
  '  var nh = window.HSDH_NH = window.HSDH_NH || { chuong: {}, anh: {} };\n' +
  '  Object.keys(them.anh).forEach(function (k) { nh.anh[k] = them.anh[k]; });\n' +
  '  Object.keys(them.chuong).forEach(function (dl) {\n' +
  '    var moi = them.chuong[dl], cu = nh.chuong[dl];\n' +
  '    if (!cu) { nh.chuong[dl] = moi; return; }\n' +
  '    moi.bai.forEach(function (b) {\n' +
  '      var o = cu.bai.filter(function (x) { return x.ma === b.ma; })[0];\n' +
  '      if (o) o.cau_hoi = o.cau_hoi.concat(b.cau_hoi); else cu.bai.push(b);\n' +
  '    });\n  });\n})();\n';
fs.writeFileSync(path.join(R, 'nguon/data/the_on.js'), js);
console.log('Đã ghi nguon/data/the_on.js |', tom.join(' | '), '| hình:', Object.keys(ra.anh).length);
for (const dl in ra.chuong) console.log(' ', dl, ra.chuong[dl].bai.map(b => b.ma + ' ' + b.cau_hoi.length).join(', '));
