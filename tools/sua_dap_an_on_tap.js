/* Sửa đáp án trong trang Ôn tập / Bài giảng K12 Chương II (dữ liệu "Mở rộng ôn tập" nhúng trong trang, nguồn .docx của giáo viên).
   Dùng chung cho tools/build_on_tap.js và tools/build_bai_giang.js (tự áp khi dựng lại), hoặc chạy riêng trên trang đã dựng:
     node tools/sua_dap_an_on_tap.js on-tap/k12-chuong2.html bai-giang/k12-chuong2.html
   Mỗi mục: [ghi chú, đoạn cũ, đoạn mới]. Đoạn nằm trong khối JSON nên dấu " được viết là \".
   Sửa ẢNH nhúng (trang gốc của giáo viên chỉ có ảnh cũ): khai báo ở ANH, ảnh mới để trong tools/sua_anh_on_tap/. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ANH = [
  { gc: 'K12 Bài 12, ảnh slide 12 (khoá "12"): "căn quần phương" -> "căn quân phương" (02/12/2026, SUA_TREN_MANG.md)',
    cu: '593d6ee8f892baf1',   // 16 kí tự đầu của SHA-1 của cả chuỗi data:image/jpeg;base64,... trong trang gốc
    tep: 'sua_anh_on_tap/k12_pp12_slide12.jpg' },
];
function suaAnh(h, ten) {
  const re = /data:image\/jpeg;base64,[A-Za-z0-9+\/=]+/g;
  for (const a of ANH) {
    const moi = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, a.tep)).toString('base64');
    let n = 0;
    h = h.replace(re, m => (crypto.createHash('sha1').update(m).digest('hex').slice(0, 16) === a.cu ? (n++, moi) : m));
    if (n) console.log('  sửa ảnh (' + n + ' chỗ):', a.gc, ten ? '· ' + ten : '');
    else if (!h.includes(moi)) console.log('  KHÔNG thấy ảnh cần sửa:', a.gc, ten ? '· ' + ten : '');
  }
  return h;
}
const SUA = [
  ['B11-DS1 ý d (Bài 11 Đ/S 1): ý d trùng kết quả ý b -> nung đến 450 K, áp suất 1,5 atm (rà Đ/S mã 007, cô duyệt 05/12/2026)',
    "\"noi_dung\":\"Nếu giữ $V = 6\\\\ \\\\mathrm{L}$ và nung đến $600\\\\ \\\\mathrm{K}$ thì áp suất là $2\\\\ \\\\mathrm{atm}$.\",\"dung\":true,\"giai_thich\":\"Đúng: $p = 1\\\\cdot\\\\dfrac{600}{300} = 2\\\\ \\\\mathrm{atm}$.\"",
    "\"noi_dung\":\"Nếu giữ $V = 6\\\\ \\\\mathrm{L}$ và nung đến $450\\\\ \\\\mathrm{K}$ thì áp suất là $1{,}5\\\\ \\\\mathrm{atm}$.\",\"dung\":true,\"giai_thich\":\"Đúng: $p = 1\\\\cdot\\\\dfrac{450}{300} = 1{,}5\\\\ \\\\mathrm{atm}$.\""],
  ['B11-DS1 ý c (Bài 11 Đ/S 1): ý c nhắc lại ý b (V2 = 12 L) -> "mật độ phân tử khí tăng gấp đôi", vẫn Sai (rà Đ/S mã 007, cô duyệt 05/12/2026)',
    "\"noi_dung\":\"Thể tích khí ở trạng thái 2 là $12\\\\ \\\\mathrm{L}$.\",\"dung\":false,\"giai_thich\":\"Sai: $V_2 = 6\\\\ \\\\mathrm{L}$.\"",
    "\"noi_dung\":\"Từ trạng thái 1 sang trạng thái 2, mật độ phân tử khí tăng gấp đôi.\",\"dung\":false,\"giai_thich\":\"Sai: thể tích không đổi ($V_2 = V_1 = 6\\\\ \\\\mathrm{L}$) và lượng khí xác định nên mật độ phân tử khí không đổi.\""],
  ['SBT Vật lí 12 KNTT câu 1.3 (Mở rộng Bài 8, câu 6: hai chất khí trộn lẫn): đáp án (1), (2) và (3) = D, không phải B',
    '<div class=\\"mo ok\\"><b>B.</b><span>(2) và (3).</span></div><div class=\\"mo\\"><b>C.</b><span>(3) và (1).</span></div><div class=\\"mo\\"><b>D.</b><span>cả (1), (2) và (3).</span>',
    '<div class=\\"mo\\"><b>B.</b><span>(2) và (3).</span></div><div class=\\"mo\\"><b>C.</b><span>(3) và (1).</span></div><div class=\\"mo ok\\"><b>D.</b><span>cả (1), (2) và (3).</span>'],
];
/* Mở rộng Bài 11 (tệp .docx gốc đặt lệch hình): đồ thị p–T của câu 12 nằm lẫn trong phương án B câu 11. Chuyển xuống dưới đề câu 12. */
function chuyenHinhB11(h, ten) {
  const lan = /(<span>Áp suất và thể tích cùng giảm thì nhiệt độ của lượng khí giảm\.) ?(<img alt=\\"hình minh hoạ\\" class=\\"ph\\"[^>]*?\/>)(<\/span>)/g;
  const cho = 'như đồ thị biểu diễn như hình bên. Sự biến đổi khí trên trải qua hai quá trình</p>';
  const ds = [...h.matchAll(lan)];
  if (!ds.length) return h;
  if (ds.length !== 1 || h.split(cho).length !== 2) { console.log('  KHÔNG chuyển được hình Mở rộng Bài 11 (đoạn cần sửa không còn đúng 1 chỗ)', ten || ''); return h; }
  const anh = ds[0][2];
  console.log('  sửa: chuyển hình Mở rộng Bài 11 từ câu 11 sang câu 12', ten ? '· ' + ten : '');
  return h.replace(lan, (m, a, b, c) => a + c).replace(cho, () => cho + '<p class=\\"mq-s\\">' + anh + '</p>');
}
function sua(h, ten) {
  h = chuyenHinhB11(h, ten);
  h = suaAnh(h, ten);
  for (const [gc, cu, moi] of SUA) {
    const n = h.split(cu).length - 1;
    if (n) { h = h.split(cu).join(moi); console.log('  sửa (' + n + ' chỗ):', gc, ten ? '· ' + ten : ''); }
    else if (!h.includes(moi)) console.log('  KHÔNG thấy đoạn cần sửa:', gc, ten ? '· ' + ten : '');
  }
  return h;
}
module.exports = sua;
if (require.main === module) {
  const fs = require('fs');
  for (const f of process.argv.slice(2)) { const h = fs.readFileSync(f, 'utf8'), h2 = sua(h, f); if (h2 !== h) fs.writeFileSync(f, h2); }
}
