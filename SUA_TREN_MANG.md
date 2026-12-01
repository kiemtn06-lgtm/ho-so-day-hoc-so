# Nhật kí sửa theo phiếu trên GitHub

Claude trên GitHub (quy trình `.github/workflows/claude-sua.yml`) ghi mỗi lần sửa vào đầu bảng.
Trên máy giáo viên: dòng nào cột cuối là `chưa` thì phải áp bản sửa vào tệp nguồn trên máy trước khi dựng lại trang (xem CLAUDE.md).

| Ngày | Phiếu | Tệp đã sửa | Cũ → mới | Đã áp vào nguồn trên máy |
|---|---|---|---|---|
| 2026-12-02 | (làm trên máy) | tools/k10_chuong2_mo_rong/src, bai-giang/k10-c2-mr, tools/ngan_hang_cham/src, phòng K10 Mở rộng và Giữa kì I | Giải lại câu khối 10: sửa số liệu rơi tự do (3 chỗ), B10 câu tr.39/40/41 (phương án trùng, không có phương án đúng), B9 (hai phương án cùng đúng, câu toa tàu, đơn vị cm/s², ý đúng sai thiếu đơn vị), B12 (đề ném đĩa mâu thuẫn, "cm" → "m" kèm đổi đáp án, "chữ số có nghĩa"); bỏ dấu ** thừa ở 4 câu | không cần |
| 2026-11-24 | #19 | bai-giang/k10-B14.html | Slide 13 "Quán tính trong đời sống": hoàn tác phiếu #12, trả về 2 ảnh tĩnh ban đầu (Hình 14.4 đầu búa, 14.5 giật giấy), bỏ mô phỏng SVG và hàm `svgRun` | chưa |
| 2026-11-23 | #16 | bai-giang/k11-B11.html, tools/k11_bai_giang/mo_phong/B11.js | Slide 11 (@10) mô phỏng lò vi sóng: thêm nút "▶ Video tham khảo 2" mở https://www.youtube.com/watch?v=D9_2qtD8flo (nút video cũ giữ nguyên) | chưa |
| 2026-11-22 | #15 | bai-giang/k11-B11.html, tools/k11_bai_giang/mo_phong/B11.js | Slide 11 (@10) "Tổng hợp và so sánh thang sóng điện từ": thêm mô phỏng mới "Lò vi sóng nấu gà" (phân tử nước H₂O quay theo điện trường vi sóng 2,45 GHz, gà nóng lên và chuyển màu chín; thanh công suất, bật/tắt sóng) | chưa |
| 2026-11-22 | #12 | bai-giang/k10-B14.html | Slide 13 (#13) "Quán tính trong đời sống": thay 2 ảnh tĩnh (Hình 14.4 đầu búa, 14.5 giật giấy) bằng mô phỏng SVG động có nút ▶ (đập cán xuống đất; giật mạnh / kéo từ từ) + Đặt lại; thêm hàm `svgRun` ở đầu một thẻ script | chưa |
| 2026-11-22 | #10 | bai-giang/k10-B13.html, tools/k10_bai_giang/mo_phong/B13.js | Slide 16 (@15) "Bài toán dây phơi": khung công thức/đáp án T = P/(2·sin α) mặc định ẩn, thêm nút "Hiện đáp án" / "Ẩn đáp án" cho giáo viên bật (hàm treo thêm tham số anDapAn, chỉ dây phơi dùng) | chưa |
| 2026-11-22 | #8 | bai-giang/k10-B13.html, tools/k10_bai_giang/mo_phong/B13.js | Slide 14 "Luyện tập dạng 2: Đúng/Sai" (ảnh): thêm mô phỏng tương tác chọn Đúng/Sai 4 ý + Kiểm tra + lời giải (đăng kí chỉ số 13 trong trang, 14 trong B13.js theo đánh số cũ có slide Mini-quiz). Ảnh slide giữ nguyên | chưa |
| 2026-11-22 | #7 | bai-giang/k10-B13.html, bai-giang/k10-B13/s08..s19.jpg | Bỏ slide 8/19 "Mini-quiz (củng cố tiết 1)": xóa ảnh s08, đánh số lại s09-s19 → s08-s18, bỏ tên slide, lùi chỉ số mô phỏng từ 8,9,10,11,12,15,16 → 7,8,9,10,11,14,15. Khi dựng lại từ pptx (dung.py) phải bỏ slide 8 và lùi chỉ số trong tools/k10_bai_giang/mo_phong/B13.js, dung.py (slide, xoa ảnh) | chưa |
| 2026-11-20 | #3 | bai-giang/k10-B13-tuong-tac.html (trước là k10-B13.html) | Củng cố 2, câu 3 (Đúng/Sai) ý a, b: F<sub>K</sub>, F<sub>c</sub> → thêm kí hiệu vectơ (→) trên F | đã áp 2026-11-22 (vào `tools/va_bai_giang_roi.js`) |
| 2026-11-18 | #2 | nguon/data/k12-2.js, Ho-so-day-hoc-so.html | Câu B8-TN2: "...các hạt khói chuyển động" → "...các hạt khói chuyển động như thế nào?" | chưa |
