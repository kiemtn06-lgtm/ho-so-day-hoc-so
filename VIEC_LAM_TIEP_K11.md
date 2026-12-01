# Vật lí 11 trong hồ sơ: đã làm gì, làm tiếp gì

Cập nhật: 16/11/2026. Ghi chú này để lần sau làm tiếp không phải dò lại từ đầu.

## 01/12/2026: giải lại toàn bộ 211 câu bài tập, sửa câu sai hoặc thiếu
- Sửa ở `tools/k11_bai_tap/src/B*.txt` rồi dựng lại trang, Word, `nguon/data/k11_bt.js`. Danh sách đầy đủ ở `kho-cau-hoi/CAU_DA_SUA_K11_01-12.md` (chỉ trên máy).
- 6 câu phần I gạch chân từ hai phương án trong mục "Cần giáo viên duyệt" đã giải lại: đáp án đang dùng đúng.

## 30/11/2026: sửa 2 lỗi dữ liệu bài tập (CHƯA đẩy lên mạng)
- Bài 15 phần I câu 6: bốn phương án mất chữ λ (do `tools/k11_bai_tap/tach_docx.py` bỏ kí hiệu phông Symbol nằm trong công thức; đã sửa công cụ).
- Bài 3 phần III câu 2: đáp án −3 trong bản Word gốc là sai, đúng là −8.
- Đã sửa `src/B03.txt`, `src/B15.txt`, `bai-giang/k11-bt/du-lieu.js`, Word Bài 3 (đáp án), Bài 15, Chương I (đáp án), Chương II; kho phòng làm bài `D:\phong-tuong-tac-k11-chuong-2` sửa 1 dòng `data/cfg.json`. Muốn học sinh thấy bản đúng phải commit và đẩy cả hai kho (hỏi cô trước).

## Bài 13 Sóng dừng, bản mới NotebookLM (24/11/2026)
- Trang `bai-giang/k11-B13b.html` (19 slide ảnh) thêm CẠNH bản cũ `k11-B13.html` (15 slide), không thay bản cũ. Nguồn: `K11/VL11_Bai13_Song_dung_NotebookLM_24-11.pptx` (Niu làm bằng NotebookLM từ chữ SGK tr. 52–54 dán vào sổ "Vật Lí 11: Hiện Tượng Sóng Dừng", kiểu "Trang trình bày"). Khai báo `BAI['B13b']` trong `tools/k11_bai_giang/dung.py`; dựng: `python -I -X utf8 tools/k11_bai_giang/dung.py B13b` (tham số mã bài: chỉ dựng bài đó). Nút "Bài tập cuối bài" mở bài tập Bài 13 (#B13). Mục menu: chương Sóng, ngay dưới bài giảng Bài 13 cũ.
- Mô phỏng sóng dừng dùng lại của bản cũ, gắn lại theo thứ tự slide mới: `tools/k11_bai_giang/mo_phong/B13b.js` (slide 6–13, 15–17, phím M).
- **Cần giáo viên duyệt / chọn:** (1) giữ bản cũ hay dùng bản mới (hoặc cả hai); (2) slide 4 (thí nghiệm) vẽ sơ đồ có nhãn tiếng Anh (Audio Frequency Generator, Vibrator, String PQ, Pulley, Weight), không phải ảnh SGK; (3) slide 8 "Thực hành nhận diện" dùng hình 4 bụng, 5 nút (kể cả hai đầu), khác Hình 13.3 SGK (3 bụng, 4 nút); (4) slide 17 "Giải mã bí ẩn K'lông pút" nêu ống một đầu kín, một đầu hở (suy ra từ mô hình, SGK chưa nói rõ); (5) slide 19 câu hỏi nhanh đúng/sai do NotebookLM nghĩ ra (kiến thức đúng, không có trong SGK). Bài tập thêm của cô: chưa có.

## Nguồn (thư mục `K11/` của hồ sơ, không đưa lên GitHub)
- `Bài 8 Mô_Tả_Sóng.pptx` (14 slide, thay bằng bản "Chuẩn lớp học" ngày 16/11/2026), `Bài 9 - Sóng_Ngang_và_Sóng_Dọc.pptx` (15 slide): mỗi slide là một ảnh (làm bằng NotebookLM).
- `L11_ BÀI TẬP VẬT LÍ 11 _ HKI 2026_GV.pdf`: tên đuôi .pdf nhưng thực chất là file Word (bản giáo viên, đáp án gạch chân). Bản giống hệt: `OneDrive\Fujitsu\4- 2026- 2027\K11\L11_ BÀI TẬP VẬT LÍ 11 _ HKI 2026_GV -In.docx`.

## Đã có trong hồ sơ (khối 11)
- **Bài tập theo bài, học kì I**: 211 câu (130 trắc nghiệm, 22 đúng sai, 42 trả lời ngắn, 17 tự luận), 61 hình, 12 bài: Chương I Bài 1–6, Chương II Bài 8, 9, 11, 12, 13, 15 (tập bài tập không có Bài 7, 10, 14). Trang `bai-giang/k11-bai-tap.html#B1..#B15`, gắn trong cây chương Dao động (6 mục) và Sóng (6 mục). Mỗi câu có nút "Đáp án"; đáp án lấy theo bản giáo viên. File Word (công thức là Equation): từng bài và từng chương, bản đề và bản `*_Dap_an`, ở `bai-giang/k11-bt/word/` và bản chép ở `K11/Bài tập theo bài/`.
- **Phòng làm bài Chương II Sóng (16/11/2026)**: kho `D:\phong-tuong-tac-k11-chuong-2` (GitHub: kiemtn06-lgtm/Phong-tuong-tac-k11-chuong-2, đã đẩy 16/11/2026). 90 câu (58 TN, 11 ĐS, 21 TLN) của Bài 8, 9, 11, 12, 13, 15, 6 nhóm theo bài, đề ôn ngẫu nhiên 18-4-6, in giấy, xuất Word. Đã có phần nhận đáp án gửi muộn (trễ cho phép 5 giây, muộn thì không tính điểm) và nút "±". Đã chạy thử cục bộ: gửi kịp, gửi 2 giây sau khi đóng (tính điểm), gửi 6 giây sau (ghi muộn). Hồ sơ đã gắn link `https://phong-tuong-tac-k11-chuong-2.onrender.com` (Làm bài trực tuyến khối 11). Render đã chạy (16/11/2026), kiểm tra từ ngoài đạt: trang học sinh, `/teacher`, `/healthz`, 90 câu, 6 nhóm, ảnh. Tạo lại dữ liệu: `python -I -X utf8 tools/k11_bai_tap/tao_phong.py D:\phong-tuong-tac-k11-chuong-2` rồi `node tools/kiem_tra.js` trong kho phòng. Kho được lập bằng `tools/k11_bai_tap/tao_kho_phong.py` từ kho phòng K10.
- **Bài giảng Bài 8, Bài 9** (chương Sóng): `bai-giang/k11-B8.html`, `bai-giang/k11-B9.html`. Trình chiếu ảnh: phím ← →, phím O xem tất cả slide, phím F toàn màn hình, nút "Bài tập cuối bài" (phím B) mở bài tập của bài, nút "👥 Lớp" (Gọi tên, Bấm giờ, Chia nhóm, Ghi chú) như bài giảng khối 10. Mở đúng slide theo địa chỉ `k11-B8.html#B8@5`.
- **Mô phỏng trong bài giảng (16/11/2026)**: slide có mô phỏng hiện nút "🌊 Mô phỏng" (phím M; Esc đóng, phím cách tạm dừng). Bài 8: slide 1 (gợn sóng tròn, bấm để đặt nguồn), slide 2 (sóng biển và phao), slide 3 (bể tạo sóng, miếng xốp C). Bài 9: slide 2 (sóng trên dây và lò xo), slide 10 (mô hình sóng âm nén, dãn). Mã ở `tools/k11_bai_giang/mo_phong/` (`khung.js` dùng chung, `B8.js`, `B9.js`; đăng kí bằng `MP.dangKy(mã bài, chỉ số slide tính từ 0, ...)`), `dung.py` tự gắn vào trang.

## Cách dựng lại
1. Khi có bản Word bài tập mới: `python -I -X utf8 tools/k11_bai_tap/tach_docx.py "<file Word>" --ghi-de` : tách lại `tools/k11_bai_tap/src/B*.txt` và hình `bai-giang/k11-bt/h/`. Lệnh này GHI ĐÈ mọi chỗ đã sửa tay trong `src`.
2. Sửa nội dung: sửa thẳng `tools/k11_bai_tap/src/B*.txt` (dòng `=> ` là đáp án, `=: ` là lời giải/hướng dẫn, `[[IMG tên bề_rộng_cm]]` là hình), rồi `python -I -X utf8 tools/k11_bai_tap/dung.py` : dựng `du-lieu.js` và 28 file Word.
3. Bài giảng: `python -I -X utf8 tools/k11_bai_giang/dung.py` (thêm bài mới: thêm một mục vào `BAI` trong file đó và một dòng trong `nguon/config.js`).
4. `node tools/dong_goi.js` : gộp thành `Ho-so-day-hoc-so.html`.

Công cụ: `tools/k11_bai_tap/mtef.py` chuyển công thức MathType sang LaTeX; phần dựng Word dùng lại `tools/k10_chuong2_mo_rong/dung.py`.

## Cần giáo viên duyệt
- [ ] 6 câu phần I mà bản Word gạch chân từ hai phương án trở lên, đáp án đã xác định lại theo kiến thức (danh sách `SUA_DA` trong `tach_docx.py`): Bài 3 câu 2 (C), câu 3 (C), câu 4 (B), câu 8 (C); Bài 5 câu 10 (C); Bài 11 câu 2 (B).
- [x] Bài 3 phần I câu 4: phương án D trong bản Word trùng A; đã sửa D thành $a=\omega^2A\sin(\omega t+\varphi)$ trong `src/B03.txt` (đáp án vẫn là B).
- [ ] Hai hình trôi nổi trong Word được chuyển sang câu kế tiếp vì câu trước không nhắc tới hình: Bài 13 phần I (hình bộ thí nghiệm sóng dừng, câu "dây PQ hình"), Bài 15 phần I câu 2 (hình bộ thí nghiệm đo tốc độ truyền âm). Nên lướt lại vị trí hình ở các bài.
- [x] Bài 9 slide 8: hàng nhãn trên bị lỗi chữ ("Thờu gian", "Thờn gian") đã thay bằng chữ "Thời gian 1/2/3" chép từ hàng nhãn dưới. Sửa trên ảnh khi dựng (`SUA_ANH` trong `tools/k11_bai_giang/dung.py`), file .pptx gốc không đổi.
- [ ] Bài 8 (bản mới) có vài chữ lỗi trên ảnh do NotebookLM: slide 5 dòng t = 3T/4 ("công ʰthể trạng lực ... các trử trị P"), slide 10 đề bài ("bờ l̀"). Chưa sửa trên ảnh.

## Làm tiếp
1. Phòng cho Chương I Dao động (104 câu chấm tự động được) chưa làm: cần kho GitHub mới, chạy `tao_phong.py` với `CHUONG = 'C1'`.
2. Bài giảng các bài còn lại của Chương I, II (trong `OneDrive\Fujitsu\Tài liệu 11` có BÀI 1–7 dạng .pptx).
3. Dữ liệu bài (kiến thức trọng tâm, KHBD, kiểm tra nhanh) cho chương Dao động, Sóng như Chương III khối 10: chưa có, nên hai chương mới hiện ở dạng danh sách trang.
4. Đã commit và đẩy GitHub (16/11/2026).
