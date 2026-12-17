/* Đưa câu hỏi trong tài liệu "Vật lí 10 HK I" (tools/cau_word_k10_c3.json) lên ĐẦU mục Bài tập của từng bài trong nguon/data/k10-3.js.
   Câu có sẵn (bài thêm, mở rộng) giữ nguyên, xếp sau. Chạy lại nhiều lần không bị trùng. build_du_lieu_roi.js tự gọi.
   Chạy: node tools/gop_cau_word.js   rồi   node tools/dong_goi.js */
const fs = require('fs'), path = require('path');
const f = path.join(__dirname, '..', 'nguon', 'data', 'k10-3.js');
const them = JSON.parse(fs.readFileSync(path.join(__dirname, 'cau_word_k10_c3.json'), 'utf8'));
/* câu cũ trùng nội dung (cô bảo xóa 28/11/2026): { mã câu bỏ: mã câu giữ thay nó } */
const trung = JSON.parse(fs.readFileSync(path.join(__dirname, 'cau_trung_k10_c3.json'), 'utf8'));
const s = fs.readFileSync(f, 'utf8'), dau = 'window.HSDH_DATA["10-3"]=', i = s.indexOf(dau) + dau.length;
const d = JSON.parse(s.slice(i).trim().replace(/;$/, ''));
/* bài chỉ có câu tài liệu HK I, không có trang tương tác gốc (Bài 18, 19, 21, 22: không khai `nguon` trong noi_dung_k10_chuong3.json), thêm vào sau các bài đã có.
   Bài chưa có bài giảng trình chiếu ghi thêm chua_bai_giang (Bài 18, 19 đã có bai-giang/k10-B18.html, k10-B19.html từ pptx). */
JSON.parse(fs.readFileSync(path.join(__dirname, 'noi_dung_k10_chuong3.json'), 'utf8')).bai.filter(b => !b.nguon && !d.bai.some(x => x.ma === b.ma)).forEach(b => {
  d.bai.push({ ma: b.ma, ten: b.ten, trang_sgk: b.trang_sgk, ...(b.chua_bai_giang && { chua_bai_giang: true }), kien_thuc: b.kien_thuc || [], cong_thuc: b.cong_thuc || [], dang_bai: b.dang_bai || [],
    loi_hay_mac: b.loi_hay_mac || [], hinh: [], the: b.the || [], cau_hoi: [] });
});
d.bai.forEach(b => {
  const cu = b.cau_hoi.filter(q => !q.w && !trung[q.id]), moi = them.bai[b.ma] || [];
  b.cau_hoi = moi.concat(cu);
  /* ví dụ của dạng bài đang trỏ tới câu đã bỏ thì trỏ sang câu giữ lại */
  (b.dang_bai || []).forEach(x => { x.vi_du = String(x.vi_du || '').replace(/B\d+-[A-Z]+\d+/g, id => trung[id] || id); });
  console.log(b.ma + ':', moi.length, 'câu tài liệu HK I +', cu.length, 'câu thêm');
});
Object.keys(d.anh).forEach(k => { if (k.startsWith('HK1/')) delete d.anh[k]; });
Object.assign(d.anh, them.anh);
fs.writeFileSync(f, s.slice(0, i) + JSON.stringify(d) + ';\n');
