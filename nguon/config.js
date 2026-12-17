/* CẤU HÌNH HỒ SƠ DẠY HỌC SỐ. Sửa file này rồi chạy: node tools/dong_goi.js
   - Chương có dữ liệu: ghi duLieu (mã file trong nguon/data) và baiGiang (file trình chiếu).
   - Chương chưa có: chỉ ghi tên, sẽ hiện "chưa có dữ liệu".
   Tên chương theo chương trình GDPT 2018, bộ KNTT. [CẦN KIỂM TRA] với SGK thật. */
var MR_GC = "Chép từ tài liệu scan Chương II (tr. 22–58), có tóm tắt lí thuyết (Bài 10–12) và bài tập 3 phần. Công thức hiển thị bằng KaTeX, hình cắt từ bản scan. Có file Word của bài (công thức là Equation), bản đề và bản có đáp án. Bản gốc không có đáp án; đáp án và lời giải được soạn bổ sung (bấm \"Đáp án\" ở mỗi câu), giáo viên cần duyệt lại.";
var BT11_GC = "Lấy từ tập Bài tập Vật lí 11 học kì I (bản giáo viên), xếp theo bài: trắc nghiệm, đúng sai, trả lời ngắn, tự luận. Công thức hiển thị bằng KaTeX, hình lấy từ file Word. Đáp án theo bản giáo viên (bấm \"Đáp án\" ở mỗi câu). Có file Word của bài và của chương (công thức là Equation), bản đề và bản có đáp án.";
var BG12_GC = "Bài giảng trình chiếu (14 slide, làm bằng NotebookLM): bấm vào khung rồi dùng phím ← → để chuyển slide, phím O xem tất cả slide, phím F toàn màn hình. Nút \"Bài tập cuối bài\" mở bài tập có sẵn của bài kèm đáp án. Mở toàn trang để dùng nút \"Lớp\" (Gọi tên, Bấm giờ, Chia nhóm, Ghi chú).";
var BT12_GC = "Bài tập cuối bài lấy từ tệp .docx do giáo viên cung cấp (phần Mở rộng ôn tập Bài 8-12): trắc nghiệm, đúng sai, trả lời ngắn, có mô phỏng ở một số câu. Đáp án đang ẩn: bấm \"Hiện đáp án (tất cả)\" hoặc bấm vào từng câu. Đáp án trong tệp gốc chưa được tính lại, cần đối chiếu khi có nghi ngờ. Phần này dùng chung một bản dữ liệu với trang Ôn tập nên giống hệt bản gốc.";
var BG11_GC = "Bài giảng trình chiếu (15 slide): bấm vào khung rồi dùng phím ← → để chuyển slide, phím O xem tất cả slide, phím F toàn màn hình. Nút \"Bài tập cuối bài\" mở bài tập của bài kèm đáp án. Mở toàn trang để dùng nút \"Lớp\" (Gọi tên, Bấm giờ, Chia nhóm, Ghi chú).";
window.HO_SO = {
  ten: "Hồ sơ dạy học số",
  namHoc: "2026-2027",
  khoiMacDinh: "12",
  /* Sổ chủ nhiệm số (sổ theo dõi nề nếp, Apps Script): mục trong hồ sơ mở thẳng liên kết web app, sửa sổ chỉ cần dán lên
     Apps Script (nguồn SoChuNhiem/trien_khai chỉ có trên máy), không phải đẩy GitHub. Dữ liệu ở Google Sheet, vào sổ phải có mã.
     KHÔNG ghi mã nào vào đây (kho công khai): mã tự vào sổ chỉ lưu trong trình duyệt của giáo viên (app.js, scnMa). */
  soChuNhiem: { ten: "Sổ chủ nhiệm số", lop: "10A5", trang: "https://script.google.com/macros/s/AKfycbxhoRJbCEg22IeDkhSJ6XImhifLZyKGZO2s5BK4oDEs6tXZVayoxA0Xzy2-ZXNAHGDA/exec" },
  /* Chấm điểm tự động (Apps Script + Google Sheet): trang tĩnh cham-diem/ chép từ "Cham tu dong/web" (chỉ trên máy),
     gọi web app bằng fetch; địa chỉ /exec ghi trong cham-diem/config.js. Đáp án, kết quả, mật khẩu GV nằm ở Apps Script. */
  chamDiem: { ten: "Chấm điểm tự động", trang: "cham-diem/index.html" },
  /* Hỏi đáp: để trống api thì tra cứu ngay trên dữ liệu bài (không AI).
     Khi có máy chủ AI riêng, điền địa chỉ vào api: trang sẽ gửi {cau_hoi, ngu_canh} và hiện trường tra_loi nhận về. */
  chatbot: { api: "" },
  /* Phòng tương tác trên lớp (học sinh quét QR). Điền địa chỉ Render sau khi đưa máy chủ lên, ví dụ https://phong-tuong-tac.onrender.com */
  tuongTac: "https://phong-tuong-tac.onrender.com",
  /* Phòng làm bài có máy chủ bổ sung theo chương (ngoài phòng chính của khối ở mục "ph" phía trên) */
  phongPhu: { 10: [{ ten: "Chương II · Động học · Mở rộng cuối bài + Chương III (Bài 13-17)", moTa: "308 câu: Chương II Bài 8-12 (7 nhóm), Bài 9-12 từ tài liệu GV (4 nhóm), Chương III. Động lực học Bài 13-17 (5 nhóm cuối)", url: "https://phong-k10-chuong2-mo-rong.onrender.com" },
          { ten: "ÔN thi HK I", moTa: "197 câu từ 5 phần tổng hợp HK I: 110 trắc nghiệm, 22 đúng sai, 25 trả lời ngắn, 40 tự luận (chỉ xem)", url: "https://phong-on-thi-hk1-li10.onrender.com" },
          { ten: "Ôn tập tổng hợp", moTa: "398 câu: K10 - Ôn HK I (Mở đầu, Động học, Động lực học) và K12 - Ôn HK I (Khí lí tưởng); có mục Ôn luyện tự chấm, 1 điểm/câu, bảng điểm ở trang giáo viên", url: "https://phong-on-tap-tong-hop.onrender.com" },
          { ten: "Tạo đề ôn Vật lí 10", moTa: "1344 câu từ Kho câu hỏi, Chương I, II, III: cô chọn chương, bài, dạng, số câu; mỗi em một đề riêng hoặc cả lớp một đề", url: "https://phong-tao-de-li10.onrender.com" }],
    11: [{ ten: "Chương II · Sóng", moTa: "273 câu: 6 nhóm theo bài (Bài 8, 9, 11, 12, 13, 15, 92 câu) và 7 nhóm Mở rộng ôn tập HK I (Dao động, Sóng; 181 câu); kèm thí nghiệm ảo Bài 10. Đo tần số của sóng âm", url: "https://phong-tuong-tac-k11-chuong-2.onrender.com" },
          { ten: "Tạo đề ôn Vật lí 11", moTa: "553 câu từ Kho câu hỏi, Chương I Dao động và Chương II Sóng: cô chọn chương, bài, dạng, số câu; mỗi em một đề riêng hoặc cả lớp một đề", url: "https://phong-tao-de-li11.onrender.com" }],
    12: [{ ten: "Chương 2 · Chất khí", moTa: "706 câu: 26 buổi luyện tập (519 câu), Mở rộng ôn tập Bài 8-12, Đề tổng hợp Bài 8-13", url: "https://phong-chuong-2-chat-khi.onrender.com" },
          { ten: "ÔN TẬP CHƯƠNG I, II", moTa: "93 câu trắc nghiệm: 61 thẻ ôn lí thuyết (12 câu đọc đồ thị) và 32 câu từ 8 bảng so sánh khái niệm, chia 15 nhóm", url: "https://phong-on-tap-chuong-1-2.onrender.com" },
          { ten: "20 đề ÔN HK I · Khí lí tưởng và Vật lí nhiệt", moTa: "Hai nhóm, mỗi nhóm Đề 01_CB đến Đề 05_CB và Đề 01_NC đến Đề 05_NC. Chế độ Đề Ôn: 35 phút/đề, làm từng câu, chấm điểm thang 10. Trong phòng còn 10 đề Ôn Đúng sai, mã 101 đến 110", url: "https://phong-on-tap-chuong-1-2.onrender.com" }] },
  congCu: [
    { id: "on", ten: "Ôn tập", moTa: "Lịch ôn, thẻ ghi nhớ, đề tổng hợp (trang cho học sinh)", khoi: {} },
    /* Phòng làm bài: mỗi khối một máy chủ trên Render (link cố định). Khối 12 là phòng luyện tập Vật lí nhiệt. */
    { id: "ph", ten: "Phòng làm bài", moTa: "Mở phòng, học sinh làm và nộp bài",
      khoi: { 10: "https://phong-lam-bai-li10.onrender.com", 11: "https://phong-lam-bai-li11.onrender.com", 12: "https://phong-luyen-vat-li-nhiet.onrender.com" } },
    { id: "de", ten: "Soạn đề", moTa: "Soạn đề theo ma trận và đặc tả",
      ghiChu: { 10: "Dùng skill soan-de-vat-li-10 trong Claude Code", 11: "Dùng skill soan-de-vat-li-11 trong Claude Code" }, khoi: {} },
    { id: "mp", ten: "Mô phỏng", moTa: "Mô phỏng tương tác cho từng bài", khoi: {} },
    { id: "cb", ten: "Chatbot", moTa: "Hỏi đáp có trích nguồn SGK", khoi: {} },
    { id: "nb", ten: "NotebookLM", moTa: "Sổ tay đọc SGK (dùng cá nhân)", khoi: {} }
  ],
  khoi: {
    10: { ten: "Vật lí 10", chuong: [
      { ten: "Mở đầu", luyenTap: [
        { ten: "ÔN LÍ THUYẾT CHƯƠNG I, II, III", trang: "on-tap/k10-the-ly-thuyet-c1-c3.html", ghiChu: "Bộ 123 thẻ ôn lí thuyết Mở đầu, Động học và Động lực học: mỗi thẻ một câu hỏi chọn A hoặc B, tự chấm ngay; 17 thẻ đọc số liệu từ đồ thị và hình vẽ trên lưới. Học sinh tự ôn, kết quả chỉ lưu trên máy của em (giáo viên không xem được)." },
        { ten: "Bảng so sánh khái niệm dễ nhầm (Chương I, II, III)", trang: "on-tap/k10-so-sanh-khai-niem.html", ghiChu: "Mười một cặp khái niệm hay nhầm (sai số hệ thống và ngẫu nhiên, sai số tuyệt đối và tỉ đối, quãng đường và độ dịch chuyển, tốc độ và vận tốc, đồ thị d–t và v–t, nhanh dần và chậm dần, ném ngang theo hai phương, tổng hợp và phân tích lực, lực cân bằng và lực – phản lực, khối lượng và trọng lượng, ma sát nghỉ và trượt): bảng so sánh, khung Hay nhầm và phần luyện ghép thẻ vào bảng (chọn thẻ rồi bấm ô, hoặc kéo thả) cho mỗi cặp." },
        { ten: "Q-Đề 1", trang: "on-tap/k10-q-de/index.html#de1", ghiChu: "Ôn thi HK I Vật lí 10: trắc nghiệm, đúng/sai, trả lời ngắn, tự luận. Chọn đáp án là chấm ngay, có lời giải từng câu." },
        { ten: "Q-Đề 2", trang: "on-tap/k10-q-de/index.html#de2", ghiChu: "Ôn thi HK I Vật lí 10: trắc nghiệm, đúng/sai, trả lời ngắn, tự luận. Chọn đáp án là chấm ngay, có lời giải từng câu." },
        { ten: "Q-Đề 3", trang: "on-tap/k10-q-de/index.html#de3", ghiChu: "Ôn thi HK I Vật lí 10: trắc nghiệm, đúng/sai, trả lời ngắn, tự luận. Chọn đáp án là chấm ngay, có lời giải từng câu." },
        { ten: "Q-Đề 4", trang: "on-tap/k10-q-de/index.html#de4", ghiChu: "Ôn thi HK I Vật lí 10: trắc nghiệm, đúng/sai, trả lời ngắn, tự luận. Chọn đáp án là chấm ngay, có lời giải từng câu." } ] },
      /* tên chương II, III theo SGK KNTT (Động học, Động lực học) */
      { ten: "Động học", luyenTap: [
        { ten: "Bài giảng Bài 12. Chuyển động ném (ném ngang)", trang: "bai-giang/k10-B12.html", ghiChu: "Bài giảng tương tác: bấm vào khung rồi dùng phím → để chuyển slide. Hai video thí nghiệm chỉ có trên máy giáo viên (thư mục bai-giang/Chuyendongnem-media), không đưa lên mạng. Phần mở rộng cuối bài: nút \"Mở rộng cuối bài\" ở hai slide cuối." },
        /* phần mở rộng cuối bài, xếp theo bài, chép từ tài liệu scan. Dựng lại: python -I -X utf8 tools/k10_chuong2_mo_rong/dung.py "<Quân -Ch2ly.pdf>" */
        { ten: "Mở rộng cuối bài · Bài 8. Gia tốc", trang: "bai-giang/k10-chuong2-mo-rong.html#B8", ghiChu: MR_GC },
        { ten: "Mở rộng cuối bài · Bài 9. Chuyển động thẳng biến đổi đều", trang: "bai-giang/k10-chuong2-mo-rong.html#B9", ghiChu: MR_GC },
        { ten: "Mở rộng cuối bài · Bài 10. Sự rơi tự do", trang: "bai-giang/k10-chuong2-mo-rong.html#B10", ghiChu: MR_GC },
        { ten: "Mở rộng cuối bài · Bài 11. Thực hành đo gia tốc rơi tự do", trang: "bai-giang/k10-chuong2-mo-rong.html#B11", ghiChu: MR_GC },
        { ten: "Mở rộng cuối bài · Bài 12. Chuyển động ném", trang: "bai-giang/k10-chuong2-mo-rong.html#B12", ghiChu: MR_GC } ] },
      /* mỗi bài một file bài giảng: {ma} được thay bằng mã bài (B13, B14, B15). Dữ liệu: node tools/build_du_lieu_roi.js tools/noi_dung_k10_chuong3.json */
      { ten: "Động lực học", duLieu: "10-3", baiGiang: "bai-giang/k10-{ma}.html", luyenTap: [
        { ten: "Q-Các loại lực", trang: "on-tap/k10-q-luc/index.html", ghiChu: "Lí thuyết đã điền đáp án: trọng lực, lực ma sát, lực căng dây, lực đẩy Archimedes, áp suất chất lỏng. Xem trên trang hoặc tải PDF." } ] },
      { ten: "Năng lượng, công, công suất" }, { ten: "Động lượng" }, { ten: "Chuyển động tròn" }, { ten: "Biến dạng của vật rắn" } ] },
    11: { ten: "Vật lí 11", chuong: [
      /* bài tập theo bài lấy từ tập Bài tập Vật lí 11 HKI (bản giáo viên). Dựng lại: python -I -X utf8 tools/k11_bai_tap/dung.py */
      { ten: "Dao động", luyenTap: [
        { ten: "ÔN LÍ THUYẾT CHƯƠNG I, II", trang: "on-tap/k11-the-ly-thuyet-c1-c2.html", ghiChu: "Bộ 87 thẻ ôn lí thuyết Dao động và Sóng: mỗi thẻ một câu hỏi chọn A hoặc B, tự chấm ngay; 16 thẻ đọc số liệu từ đồ thị (x–t, v–t, a–x, năng lượng, sóng u–x, u–t, dao động kí, sóng dừng, giao thoa). Học sinh tự ôn, kết quả chỉ lưu trên máy của em (giáo viên không xem được)." },
        { ten: "Bảng so sánh khái niệm dễ nhầm (Chương I, II)", trang: "on-tap/k11-so-sanh-khai-niem.html", ghiChu: "Tám cặp khái niệm hay nhầm (T, f và ω; li độ, vận tốc, gia tốc; tắt dần, duy trì, cưỡng bức; sóng ngang và sóng dọc; bước sóng và biên độ; cực đại và cực tiểu giao thoa; nút và bụng; sóng âm và sóng điện từ): bảng so sánh, khung Hay nhầm và phần luyện ghép thẻ vào bảng (chọn thẻ rồi bấm ô, hoặc kéo thả) cho mỗi cặp." },
        { ten: "Bài tập · Bài 1. Dao động điều hòa", trang: "bai-giang/k11-bai-tap.html#B1", ghiChu: BT11_GC },
        { ten: "Bài tập · Bài 2. Mô tả dao động điều hòa", trang: "bai-giang/k11-bai-tap.html#B2", ghiChu: BT11_GC },
        { ten: "Bài tập · Bài 3. Vận tốc, gia tốc trong dao động điều hòa", trang: "bai-giang/k11-bai-tap.html#B3", ghiChu: BT11_GC },
        { ten: "Bài tập · Bài 4. Bài tập về dao động điều hòa", trang: "bai-giang/k11-bai-tap.html#B4", ghiChu: BT11_GC },
        { ten: "Bài tập · Bài 5. Động năng. Thế năng. Sự chuyển hóa năng lượng", trang: "bai-giang/k11-bai-tap.html#B5", ghiChu: BT11_GC },
        { ten: "Bài tập · Bài 6. Dao động tắt dần. Dao động cưỡng bức. Cộng hưởng", trang: "bai-giang/k11-bai-tap.html#B6", ghiChu: BT11_GC } ] },
      /* bài giảng Bài 8, 9: trình chiếu ảnh từ file .pptx trong thư mục K11. Dựng lại: python -I -X utf8 tools/k11_bai_giang/dung.py */
      { ten: "Sóng", luyenTap: [
        { ten: "Bài giảng Bài 8. Mô tả sóng", trang: "bai-giang/k11-B8.html", ghiChu: BG11_GC },
        { ten: "Bài giảng Bài 9. Sóng ngang. Sóng dọc. Sự truyền năng lượng của sóng cơ", trang: "bai-giang/k11-B9.html", ghiChu: BG11_GC },
        { ten: "Bài tập · Bài 8. Mô tả sóng", trang: "bai-giang/k11-bai-tap.html#B8", ghiChu: BT11_GC },
        { ten: "Bài tập · Bài 9. Sóng ngang. Sóng dọc", trang: "bai-giang/k11-bai-tap.html#B9", ghiChu: BT11_GC },
        { ten: "Thực hành · Bài 10. Đo tần số của sóng âm (thí nghiệm ảo)", trang: "bai-giang/k11-B10-thi-nghiem.html", ghiChu: "Thí nghiệm ảo để giáo viên biểu diễn trên lớp: nối dây loa/micro với máy hiện sóng, chọn nguồn âm (10 nguồn + âm thoa 440 Hz), đọc số ô và TIME/DIV để tính chu kì T và tần số f, ghi Bảng 10.1, câu hỏi trang 42 và luyện đọc màn hình như Hình 10.2 SGK. Chế độ giáo viên (cuối trang, mật khẩu gv): sửa tần số thật, tần số ngẫu nhiên, xuất CSV, in báo cáo. Học sinh làm cùng thí nghiệm này trong phòng làm bài K11 Chương II Sóng." },
        { ten: "Bài giảng Bài 11. Sóng điện từ", trang: "bai-giang/k11-B11.html", ghiChu: BG11_GC },
        { ten: "Bài tập · Bài 11. Sóng điện từ", trang: "bai-giang/k11-bai-tap.html#B11", ghiChu: BT11_GC },
        { ten: "Bài giảng Bài 12. Giao thoa sóng", trang: "bai-giang/k11-B12.html", ghiChu: BG11_GC },
        { ten: "Bài tập · Bài 12. Giao thoa sóng", trang: "bai-giang/k11-bai-tap.html#B12", ghiChu: BT11_GC },
        { ten: "Bài giảng Bài 13. Sóng dừng", trang: "bai-giang/k11-B13.html", ghiChu: BG11_GC },
        { ten: "Bài giảng Bài 13. Sóng dừng (bản mới soạn 24/11, 19 slide)", trang: "bai-giang/k11-B13b.html", ghiChu: "Bản mới làm bằng NotebookLM từ SGK tr. 52–54 (19 slide), có mô phỏng sóng dừng (phím M) và nút \"Bài tập cuối bài\" (phím B). Để cô xem và chọn: giữ bản cũ ở trên hoặc dùng bản này. Bấm vào khung rồi dùng phím ← → để chuyển slide, phím O xem tất cả slide, phím F toàn màn hình." },
        { ten: "Bài tập · Bài 13. Sóng dừng", trang: "bai-giang/k11-bai-tap.html#B13", ghiChu: BT11_GC },
        { ten: "Bài tập · Bài 15. Thực hành: Đo tốc độ truyền âm", trang: "bai-giang/k11-bai-tap.html#B15", ghiChu: BT11_GC } ] },
      { ten: "Điện trường" }, { ten: "Dòng điện, mạch điện" } ] },
    12: { ten: "Vật lí 12", chuong: [
      { ten: "Vật lí nhiệt", luyenTap: [
        { ten: "ÔN LÍ THUYẾT CHƯƠNG I, II", trang: "on-tap/k12-the-ly-thuyet-c1-c2.html", ghiChu: "Bộ 61 thẻ ôn lí thuyết Vật lí nhiệt và Khí lí tưởng: mỗi thẻ một câu hỏi chọn A hoặc B, tự chấm ngay; 12 thẻ đọc số liệu từ đồ thị. Học sinh tự ôn, kết quả chỉ lưu trên máy của em (giáo viên không xem được)." },
        { ten: "Bảng so sánh khái niệm dễ nhầm (Chương I, II)", trang: "on-tap/k12-so-sanh-khai-niem.html", ghiChu: "Tám cặp khái niệm hay nhầm (bay hơi và sôi, kết tinh và vô định hình, dấu của A và Q, nội năng và nhiệt lượng, c λ L, ba đẳng quá trình, R và k, Celsius và Kelvin): bảng so sánh, khung Hay nhầm và phần luyện ghép thẻ vào bảng (chọn thẻ rồi bấm ô, hoặc kéo thả) cho mỗi cặp." },
        { ten: "Luyện đúng sai", trang: "chuong-1-vat-li-nhiet/bai-day-dung-sai-vat-li-nhiet.html", ghiChu: "Bản xem và làm thử ngay trong hồ sơ. Để học sinh làm và giáo viên xem được kết quả cả lớp, dùng mục Làm bài trực tuyến." },
        { ten: "Đúng -Sai_ Chương I-II", trang: "on-tap/k12-dung-sai-c2/index.html", ghiChu: "Mười đề Đúng/Sai Vật lí 12 (mã 101–110), mỗi đề 10 câu, mỗi câu 4 ý a–d. Chọn một đề rồi dùng phím ← → đổi câu; phím cách hoặc ↓ bấm Phân tích rồi Hiện đáp án." },
        { ten: "Luyện trả lời ngắn", trang: "chuong-1-vat-li-nhiet/bai-tra-loi-ngan-vat-li-nhiet.html", ghiChu: "Bản xem và làm thử ngay trong hồ sơ. Để học sinh làm và giáo viên xem được kết quả cả lớp, dùng mục Làm bài trực tuyến." } ] },
      { ten: "Khí lí tưởng", duLieu: "12-2", baiGiang: "bai-giang/k12-chuong2.html",
        /* trang Ôn tập nhúng trong hồ sơ: ngày ôn của từng bài, và các bài có phần Mở rộng ôn tập */
        onTap: "on-tap/k12-chuong2.html",
        onTapNgay: { B8: "n1", B9: "n1", B10: "n2", B11: "n2", B12: "n3", B13: "n3" },
        /* Mở rộng ôn tập Bài 8-12 đã chuyển thành "Bài tập cuối bài" (luyenTap bên dưới, trang on-tap/k12-chuong2.html#bt-N), nên không còn nút Mở rộng ôn tập ở đây */
        onTapMoRong: [],
        luyenTap: [
          { ten: "Bài giảng Bài 11. Phương trình trạng thái của khí lí tưởng", trang: "bai-giang/k12-B11.html", ghiChu: BG12_GC },
          { ten: "Bài giảng Bài 12. Áp suất khí theo mô hình động học phân tử", trang: "bai-giang/k12-B12.html", ghiChu: BG12_GC },
          { ten: "Bài tập cuối bài · Bài 8. Mô hình động học phân tử chất khí", trang: "on-tap/k12-chuong2.html#bt-8", ghiChu: BT12_GC },
          { ten: "Bài tập cuối bài · Bài 9. Định luật Boyle", trang: "on-tap/k12-chuong2.html#bt-9", ghiChu: BT12_GC },
          { ten: "Bài tập cuối bài · Bài 10. Định luật Charles", trang: "on-tap/k12-chuong2.html#bt-10", ghiChu: BT12_GC },
          { ten: "Bài tập cuối bài · Bài 11. Phương trình trạng thái của khí lí tưởng", trang: "on-tap/k12-chuong2.html#bt-11", ghiChu: BT12_GC },
          { ten: "Bài tập cuối bài · Bài 12. Áp suất khí theo mô hình động học phân tử", trang: "on-tap/k12-chuong2.html#bt-12", ghiChu: BT12_GC } ] },
      { ten: "Từ trường" },
      { ten: "Vật lí hạt nhân và phóng xạ" } ] }
  }
};
