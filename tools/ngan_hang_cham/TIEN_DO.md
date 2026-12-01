# Đưa câu hỏi của Chấm điểm tự động vào hồ sơ, xếp theo bài

Cô yêu cầu 26/11/2026: gõ lại thành chữ (công thức `$...$` → Equation khi xuất Word, hình cắt riêng), dò đáp án, xếp theo bài.

Quy trình mỗi bộ:
1. `node tools/ngan_hang_cham/trich.js` (một lần) → `nguon.json` (864 câu thô từ `Cham tu dong/Code_moi.gs`).
2. Câu có sẵn chữ: `node tools/ngan_hang_cham/nhap_chu.js <bộ> <nháp>` → dò đáp án → `gan_bai.js` gán bài → `src/<bộ>.txt`.
   Câu chỉ là ảnh chụp (`Cham tu dong/de/*.png`): xem ảnh, gõ khối vào `src/<bộ>.txt`; hình trong ảnh thì `anh: de/x.png@x0,y0,x1,y1`.
3. Câu gần giống nhau: `gan_nhom.js` (mỗi đề chỉ rút một câu/nhóm).
4. `node tools/ngan_hang_cham/dung.js` → `nguon/data/ngan_hang.js` + `ngan-hang/hinh/`; `node tools/kiem_tao_de.js` phải "Đúng hết"; `node tools/dong_goi.js`.

| Bộ (Chấm điểm) | Số câu | Loại | Chương | Trạng thái |
|---|---|---|---|---|
| k12-gk1-1 (4 mã 101–104) | 112 → 91 không trùng | chữ | 12-1 | XONG 26/11: dò đáp án hết, gán bài, nhóm câu giống |
| k10-gk-1 | 22 | chữ (+1 ảnh) | 10-1, 10-2 | XONG 26/11 |
| k11-gk1-1, k11-gk1-2 | 44 | ảnh 22 + chữ 22 | 11-1 | XONG 26/11 (đề 1 gõ lại từ ảnh, src/k11-gk1-de1.txt) |
| tf-cap-1, 2 | 10 → 8 (2 câu trùng k12-gk1) | ảnh | 12-1 | XONG 26/11 (src/ds-cap.txt) |
| k10-ds-1, 2 | 10 | ảnh | 10-1, 10-2 | XONG 26/11 (src/ds-cap.txt) |
| tln-cap-1…14 | 80 → 67 (13 câu trùng k12-gk1) | ảnh | 12-1 | XONG 30/11 (src/tln-cap.txt, tln-cap2.txt) |
| k12-bt-1…9 | 50 | ảnh | 12-1 | XONG 30/11 (src/k12-bt.txt); đáp án bộ 8 câu 6 sửa 443 → 442 (tệp .gs trên máy đã sửa; bản Chấm điểm đang chạy phải sửa ở trang giáo viên) |
| k10-tn-32 (8 mã) | mã 001: 32; thêm 73 câu chỉ có ở mã 002–008 | ảnh | 10-1, 10-2 | XONG 01/12 (src/k10-tn.txt, k10-tn2.txt); đã dò đủ 8 mã × 32 đáp án |
| k12-gki20-11…20 | 280 | ảnh | 12-1, 12-2 | XONG 01/12 (src/gki11…gki20.txt) |
| k12-tx-gk1, đề chính thức K10/K11 | — | chỉ có đáp án, không có đề | — | bỏ |

XONG HẾT 01/12: 677 câu. Câu phân vân duy nhất: k10-tn-m003-19 (5 hình an toàn trong đề gốc quá nhỏ).
Đáp án gki (280) và k10-tn (8 mã, 256 ô) trùng Chấm điểm, đã tự giải lại.
Câu thiếu hằng số, thiếu dữ kiện đã gõ thêm vào đề (cô dặn "thiếu thì gõ thêm").

Ảnh đề Chấm điểm đã sửa 01/12 (51 ảnh ở cham-diem/de, "Cham tu dong/de" và web/de; bản gốc lưu ở "Cham tu dong/de_goc_truoc_01-12-2026", chỉ trên máy). Không phải sửa Google Sheet vì chữ đáp án giữ nguyên:
- k10tn 003-29, 004-28, 008-23: 700 m → 800 m (trước đó không phương án nào đúng).
- k10tn 001-23, 004-13: ảnh mất 4 phương án, đã dựng lại (D đúng như đáp án đang chấm).
- k10tn 002-3, 002-13, 004-5, 004-24, 005-2, 006-24, 007-19, 007-22: đồ thị bị cắt, đã vẽ lại; xoá mẩu đồ thị thừa ở 8 ảnh câu liền trước.
- k12gki 27 ảnh: thêm dòng "Cho: …" ở cuối ảnh; gki13/16/20 sa3 (mất đồ thị): viết lại đề bằng số liệu theo lời giải.
Chưa sửa: câu "chọn đồ thị d–t chuyển động thẳng đều" (002-1, 003-10, 004-1, 006-17, 008-20) có Hình 4 cũng là đường thẳng xiên (đáp án đang lấy Hình 1); trong kho đã thêm "(độ dịch chuyển tính từ vị trí lúc t = 0)".
Cắt hình xong phải ghép các hình trong `ngan-hang/hinh/` thành một ảnh để xem: nhãn trục không bị cụt, không dính chữ của đề.
