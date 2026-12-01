# -*- coding: utf-8 -*-
"""Đưa BÀI GIẢNG khối 11 dạng trình chiếu ảnh (file .pptx mỗi slide là một ảnh, làm bằng NotebookLM) vào hồ sơ.

Chạy:  python -I -X utf8 tools/k11_bai_giang/dung.py
Đọc các file .pptx ghi trong BAI (thư mục K11 của hồ sơ), tạo ra:
  bai-giang/k11-B8/s01.jpg ...     ảnh từng slide (JPEG, giữ nguyên kích thước 1376x768)
  bai-giang/k11-B8.html            trang trình chiếu: phím ← → , tổng quan slide, toàn màn hình, nút "Bài tập cuối bài"
                                   (mở bai-giang/k11-bai-tap.html#B8), công cụ lớp (Gọi tên, Bấm giờ, Chia nhóm, Ghi chú)
Trang mở đúng slide theo địa chỉ  k11-B8.html#B8@5  và báo vị trí slide cho hồ sơ như bài giảng khối 10.
Lỗi KIẾN THỨC của slide NotebookLM (chữ sai, hình vẽ sai) sửa bằng ảnh trong ve_lai.py (rà từng slide trước khi đưa bài mới vào).
Mô phỏng: file mo_phong/<MA>.js (dùng khung mo_phong/khung.js) đăng kí mô phỏng cho từng slide; slide có mô phỏng hiện nút "Mô phỏng" (phím M).
File .pptx gốc không bị sửa. Thêm bài mới: thêm một mục vào BAI (tên slide dùng cho trang tổng quan và người dùng trình đọc màn hình).
"""
import os, sys, re, io, json, zipfile, subprocess
from PIL import Image, ImageFilter, ImageDraw, ImageFont

DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, DIR)
REPO = os.path.abspath(os.path.join(DIR, '..', '..'))
NGUON = os.path.join(REPO, 'K11')
KHOA = '11-2'   # khóa dữ liệu của chương (ghi chú, điểm phát biểu trong công cụ lớp)

BAI = {
    'B8': dict(file='Bài 8 Mô_Tả_Sóng.pptx', ten='Bài 8. Mô tả sóng', slide=[
        'Bài 8: Mô tả sóng', 'Nghịch lí của sóng biển', 'Thí nghiệm tạo sóng mặt nước', 'Từ mặt cắt thực tế đến đồ thị hình sin',
        'Giải mã bản chất: sóng được tạo ra như thế nào?', 'Sự lệch pha trên phương truyền sóng', 'Giải phẫu đồ thị: 4 đại lượng đặc trưng',
        'Nguyên lí môi trường và công thức cốt lõi', 'Tránh bẫy trắc nghiệm: dao động và sự truyền sóng', 'Thực chiến 1: Bài toán con thuyền',
        'Thực chiến 2: Giải phẫu đồ thị dao động kí', 'Thực chiến 3: Trắc nghiệm tốc độ và chu kì', 'Thực chiến 4: Đọc độ lệch pha', 'Tổng kết: Em đã học những gì?']),
    'B9': dict(file='Bài 9 - Sóng_Ngang_và_Sóng_Dọc.pptx', ten='Bài 9. Sóng ngang. Sóng dọc. Sự truyền năng lượng của sóng cơ', slide=[
        'Bài 9: Sóng ngang và sóng dọc', 'Khởi động: Hai loại chuyển động sóng', 'Hoạt động 1: Khảo sát sóng trên dây', 'Định nghĩa: Sóng ngang',
        'Hoạt động 2: Khảo sát sóng trên lò xo', 'Định nghĩa: Sóng dọc', 'Bảng so sánh hai loại sóng', 'Hoạt động 3: Sự truyền năng lượng của sóng cơ',
        'Sóng mang gì đi xa?', 'Hoạt động 4: Mô hình sóng âm', 'Đặc trưng của âm thanh', 'Ngưỡng nghe của tai người',
        'Câu vận dụng: Tính toán bước sóng', 'Ghi nhớ trọng tâm', 'Trắc nghiệm củng cố nhanh']),
    'B11': dict(file='Bài 11 Sóng_điện_từ.pptx', ten='Bài 11. Sóng điện từ', slide=[
        'Bài 11: Sóng điện từ', 'Mục tiêu bài học', 'Đặc điểm cốt lõi của sóng điện từ', 'Thang sóng điện từ', 'Ánh sáng nhìn thấy', 'Tia hồng ngoại',
        'Tia tử ngoại', 'Sóng vô tuyến', 'Tia Rơn-ghen (tia X)', 'Tia gamma', 'Tổng hợp và so sánh thang sóng điện từ', 'Luyện tập 1: Phân loại theo bước sóng',
        'Luyện tập 2: Phân loại theo tần số', 'Tổng kết bài học']),
    'B12': dict(file='Bài 12 - hc- Giao_Thoa_Sóng.pptx', ten='Bài 12. Giao thoa sóng', slide=[
        'Bài 12: Giao thoa sóng', 'Mục tiêu bài học', 'Khởi động: tình huống hai loa và micro', 'I. Giao thoa hai sóng mặt nước: bố trí thí nghiệm', 'I.1. Kết quả quan sát',
        'I.2. Giải thích hiện tượng', 'I.3. Điều kiện xảy ra giao thoa', 'II. Thí nghiệm Y-âng về giao thoa ánh sáng', 'II.1. Hiện tượng quan sát trên màn',
        'II.2. Công thức xác định bước sóng ánh sáng', 'Ví dụ minh họa 1 (tính toán cơ bản)', 'Ví dụ minh họa 2 (phân tích khoảng vân)', 'Luyện tập (định dạng thi THPT)',
        'Em có thể: liên hệ thực tế', 'Tổng kết: sơ đồ giao thoa sóng']),
    'B13': dict(file='Bài 13 Sóng_Dừng.pptx', ten='Bài 13. Sóng dừng', slide=[
        'Bài 13: Sóng dừng', 'Mục tiêu bài học', 'Thí nghiệm tạo sóng dừng', 'Bản chất của sóng dừng', 'Đặc điểm hình học: nút và bụng', 'Khoảng cách quan trọng cần nhớ',
        'Điều kiện sóng dừng: hai đầu cố định', 'Điều kiện sóng dừng: một đầu cố định, một đầu tự do', 'Ví dụ minh họa (thực hành)', 'Sóng dừng trong thế giới nhạc cụ',
        'Kiểm tra nhanh - Câu 1', 'Kiểm tra nhanh - Câu 2', 'Thử thách suy luận - Câu 3', 'Lưu ý quan trọng để không mất điểm', 'Tổng kết: ma trận sóng dừng']),
    # Bài 13 bản mới (24/11/2026): pptx NotebookLM do Niu tạo từ SGK tr. 52-54 (19 slide), thêm cạnh bản cũ B13 (không thay). Bài tập cuối bài vẫn là #B13.
    'B13b': dict(file='VL11_Bai13_Song_dung_NotebookLM_24-11.pptx', ten='Bài 13. Sóng dừng (bản mới)', slide=["Bài 13: Sóng dừng", "Yêu cầu cần đạt", "Tình huống mở đầu: đàn K'lông pút", "I. Thí nghiệm tạo sóng dừng", "Hiện tượng sóng dừng", "II.1 Đặc điểm của sóng dừng", "Nút và bụng sóng", "Thực hành nhận diện nút, bụng", "II.2 Điều kiện: dây hai đầu cố định", "Khoảng cách quan trọng", "II.2 Điều kiện: một đầu cố định, một đầu tự do", "III.1 Nhạc cụ dây", "III.2 Nhạc cụ khí", "Luyện tập câu 1", "Luyện tập câu 2", "Luyện tập câu 3", "Giải mã bí ẩn K'lông pút", "Tổng kết: em đã học", "Kiểm tra nhanh: đúng hay sai"]),
}


# Chỉnh trên ảnh slide khi đưa vào hồ sơ (file .pptx gốc không bị sửa). Tọa độ theo ảnh gốc 1376x768.
#   ('xoa', (x0, y0, x1, y1))            xóa một vùng: tô lại bằng nền, nội suy theo chiều dọc từ mép trên xuống mép dưới
#   ('chep', (x0, y0, x1, y1), (dx, dy)) chép một vùng sang vị trí lệch (dx, dy)
#   ('to', (x0, y0, x1, y1))  tô phẳng vùng bằng màu nền (nền phẳng)
#   ('chu', (x, y_đường_chữ), 'chữ', cỡ, phông, (r, g, b)[, neo 'ls' (mặc định) hoặc 'ms' = căn giữa])  viết chữ (phông 'toan' = Cambria Math, 'thuong' = Segoe UI, 'dam' = Segoe UI đậm)
SUA_ANH = {
    ('B9', 8): [('xoa', (150, 290, 370, 336)), ('xoa', (580, 290, 800, 336)), ('xoa', (1010, 290, 1240, 336)),   # hàng nhãn trên bị lỗi chữ ("Thờn gian 3")
                ('chep', (165, 548, 355, 592), (-5, -256)), ('chep', (595, 548, 785, 592), (-5, -256)), ('chep', (1030, 548, 1220, 592), (-7, -256))],
    # B12 (bản hc): slide 11, 12 sai đơn vị (0,06 mm = 0,6 μm là sai) nên đổi a = 0,2 mm → 2,0 mm và a = 0,15 mm → 1,50 mm để đáp số 0,6 μm và 0,59 μm của tác giả đúng.
    # Nền ô tính slide 11 có kẻ ô (chu kì ≈ 31,4 × 33 px): chép nền sạch từ chỗ trống cách đúng số chu kì rồi viết chữ.
    ('B12', 11): [('to', (978, 190, 1032, 226)), ('chu', (980, 216), '2,0', 38, 'toan', (8, 8, 16)),
                  ('chep', (1081, 396, 1137, 440), (-597, 0)), ('chu', (486, 426), '2,0', 38, 'toan', (8, 8, 16)),
                  ('chep', (660, 446, 718, 500), (0, 66)), ('chu', (663, 556), '2,0', 38, 'toan', (8, 8, 16)),
                  ('chep', (755, 446, 1075, 511), (0, 99)), ('chu', (761, 584), '0,6 μm', 38, 'toan', (8, 8, 16)),
                  ('to', (370, 696, 1110, 736)), ('chu', (373, 722), '(0.36 x 2)/1.2 = 0.6 μm.', 29, 'thuong', (30, 30, 30))],
    ('B12', 12): [('to', (760, 138, 822, 176)), ('chu', (761, 167), '1,50', 35, 'toan', (8, 8, 16)),
                  ('to', (453, 603, 510, 632)), ('chu', (452, 625), '1,50', 28, 'toan', (8, 8, 16)),
                  ('to', (548, 612, 890, 660)), ('chu', (549, 647), '0,59 μm.', 36, 'toan', (8, 8, 16))],
    # B12 slide 8: chữ lỗi của NotebookLM ("Column 1/2/3", "hẹp $ hai khe hẹp$")
    # B11 slide 4 (thang sóng điện từ): ảnh gốc ngược chiều và sai số. Sửa: hình sóng lật lại (gamma dày nhất bên trái), "Năng lượng tăng dần" → "giảm dần"
    # (mũi tên chỉ sang phải, về phía vô tuyến), hai nhãn bước sóng đổi chỗ, các mốc λ–f viết lại theo f = c/λ (c = 3·10⁸ m/s; mốc 10⁻⁹ m trùng 1 nm nên đổi thành 10⁻¹¹ m).
    ('B11', 4): [('lat', (45, 120, 1335, 255)),
                ('xoa', (570, 268, 806, 306)), ('chu', (688, 298), 'Năng lượng giảm dần', 24, 'thuong', (28, 38, 80), 'ms'),
                ('xoa', (85, 497, 290, 535)), ('chu', (92, 524), 'Bước sóng ngắn', 27, 'thuong', (28, 38, 80)),
                ('xoa', (1100, 497, 1300, 535)), ('chu', (1290, 524), 'Bước sóng dài', 27, 'thuong', (28, 38, 80), 'rs'),
                ('xoa', (32, 404, 176, 468)), ('chu', (104, 428), '10⁻¹² m', 27, 'thuong', (28, 38, 80), 'ms'), ('chu', (104, 461), '3·10²⁰ Hz', 27, 'thuong', (28, 38, 80), 'ms'),
                ('xoa', (218, 404, 362, 468)), ('chu', (290, 428), '10⁻¹¹ m', 27, 'thuong', (28, 38, 80), 'ms'), ('chu', (290, 461), '3·10¹⁹ Hz', 27, 'thuong', (28, 38, 80), 'ms'),
                ('xoa', (406, 404, 550, 468)), ('chu', (478, 428), '10⁻⁸ m', 27, 'thuong', (28, 38, 80), 'ms'), ('chu', (478, 461), '3·10¹⁶ Hz', 27, 'thuong', (28, 38, 80), 'ms'),
                ('xoa', (652, 404, 812, 468)), *[('chep', (638, 470, 690, 471), (0, y - 470)) for y in range(404, 468)], ('chu', (689, 428), '1 µm', 27, 'thuong', (28, 38, 80)), ('chu', (689, 461), '3·10¹⁴ Hz', 27, 'thuong', (28, 38, 80)),
                ('xoa', (800, 404, 944, 468)), ('chu', (872, 428), '1 mm', 27, 'thuong', (28, 38, 80), 'ms'), ('chu', (872, 461), '3·10¹¹ Hz', 27, 'thuong', (28, 38, 80), 'ms'),
                ('xoa', (990, 404, 1134, 468)), ('chu', (1062, 428), '1 m', 27, 'thuong', (28, 38, 80), 'ms'), ('chu', (1062, 461), '3·10⁸ Hz', 27, 'thuong', (28, 38, 80), 'ms'),
                ('xoa', (1181, 404, 1325, 468)), ('chu', (1253, 428), '1 km', 27, 'thuong', (28, 38, 80), 'ms'), ('chu', (1253, 461), '3·10⁵ Hz', 27, 'thuong', (28, 38, 80), 'ms')],
    # B12 slide 5 (I.1. Kết quả quan sát): hình hệ vân của NotebookLM vẽ sai (đường liền chạm/cắt nhau, nét đứt cắt nét liền, giữa hai cực đại có 2-3 cực tiểu).
    # Vẽ lại đúng: hypebol tiêu điểm S₁, S₂; S₁S₂ = 2,8λ nên có 5 cực đại (k = 0, ±1, ±2) xen kẽ 6 cực tiểu.
    ('B12', 5): [('hypebol', (707, 131, 1310, 483), dict(S1=(945, 307), S2=(1070, 307), lam=125 / 2.8, luoi=(863, 1152)))],
    ('B12', 8): [('to', (180, 470, 340, 508)), ('chu', (258, 498), 'Nguồn sáng', 27, 'dam', (24, 36, 90), 'ms'),
                 ('to', (600, 470, 770, 508)), ('chu', (685, 498), 'Màn chắn', 27, 'dam', (24, 36, 90), 'ms'),
                 ('to', (1030, 470, 1205, 508)), ('chu', (1117, 498), 'Màn quan sát', 27, 'dam', (24, 36, 90), 'ms'),
                 ('to', (569, 543, 766, 579)), ('chep', (768, 543, 848, 579), (-191, 0)), ('to', (766, 543, 852, 579))],
}


PHONG = {'toan': (r'C:\Windows\Fonts\cambria.ttc', 1), 'thuong': (r'C:\Windows\Fonts\segoeui.ttf', 0), 'dam': (r'C:\Windows\Fonts\segoeuib.ttf', 0)}


def ve_hypebol(im, hop, o):
    """Vẽ lại hình hệ vân giao thoa hai nguồn trong vùng hop (gồm cả viền khung 2 px): nền, lưới, cực đại (nét liền) |d₂ − d₁| = kλ, cực tiểu (nét đứt) = (k + 0,5)λ, S₁, S₂.
    o: S1, S2 (tọa độ ảnh, cùng hàng), lam (px), luoi (các cột lưới dọc). Vẽ to gấp 4 rồi thu nhỏ cho nét mịn."""
    import math
    x0, y0, x1, y1 = hop
    Z, W, H = 4, x1 - x0, y1 - y0
    NEN, LUOI, LIEN, DUT, CHAM = (242, 241, 239), (218, 217, 215), (24, 34, 78), (86, 196, 212), (14, 46, 122)
    g = Image.new('RGB', (W * Z, H * Z), NEN); d = ImageDraw.Draw(g)
    cx, cy = (o['S1'][0] + o['S2'][0]) / 2 - x0, o['S1'][1] - y0
    for x in o['luoi']: d.line(((x - x0) * Z, 0, (x - x0) * Z, H * Z), fill=LUOI, width=Z)
    d.line((0, cy * Z, W * Z, cy * Z), fill=LUOI, width=Z)
    c, lam = (o['S2'][0] - o['S1'][0]) / 2, o['lam']

    def nhanh(dl, dau):   # một nhánh hypebol |d₁ − d₂| = dl, dau = +1 nhánh phải (gần S₂), −1 nhánh trái
        a = dl / 2; b = math.sqrt(c * c - a * a); T = math.asinh(2 * max(W, H) / b)
        if a < 1e-9: return [(cx * Z, -Z), (cx * Z, (H + 1) * Z)]
        return [((cx + dau * a * math.cosh(t)) * Z, (cy + b * math.sinh(t)) * Z) for t in (T * (i / 400 - 1) for i in range(801))]

    def net_dut(ds, dai=10 * Z, ho=7 * Z, w=2 * Z):
        con, ve, tr = 0.0, True, ds[0]
        for p in ds[1:]:
            L = math.dist(tr, p); s = 0.0
            while L - s > 1e-9:
                buoc = min(L - s, (dai if ve else ho) - con)
                a = (tr[0] + (p[0] - tr[0]) * s / L, tr[1] + (p[1] - tr[1]) * s / L); s += buoc; con += buoc
                b = (tr[0] + (p[0] - tr[0]) * s / L, tr[1] + (p[1] - tr[1]) * s / L)
                if ve: d.line((a, b), fill=DUT, width=w)
                if con >= (dai if ve else ho) - 1e-9: ve, con = not ve, 0.0
            tr = p

    m = 0
    while m * lam / 2 < 2 * c - 1e-6:   # m chẵn: cực đại, m lẻ: cực tiểu
        for dau in ((1,) if m == 0 else (1, -1)):
            ds = nhanh(m * lam / 2, dau)
            if m % 2: net_dut(ds)
            else: d.line(ds, fill=LIEN, width=3 * Z, joint='curve')
        m += 1
    for S in (o['S1'], o['S2']):
        X, Y = (S[0] - x0) * Z, (S[1] - y0) * Z; d.ellipse((X - 6 * Z, Y - 6 * Z, X + 6 * Z, Y + 6 * Z), fill=CHAM)
    d.rectangle((0, 0, W * Z - 1, H * Z - 1), outline=(204, 204, 204), width=2 * Z)   # viền khung
    g = g.resize((W, H), Image.LANCZOS); im.paste(g, (x0, y0))
    dv = ImageDraw.Draw(im)
    for i, S in enumerate((o['S1'], o['S2'])):   # nhãn S₁ (trên trái chấm), S₂ (trên phải chấm), chữ đậm, chỉ số nhỏ
        f1, f2 = ImageFont.truetype(PHONG['dam'][0], 30), ImageFont.truetype(PHONG['dam'][0], 20)
        x = S[0] - 37 if i == 0 else S[0] + 9
        dv.text((x, S[1] - 9), 'S', font=f1, fill=LIEN, anchor='ls'); dv.text((x + 18, S[1] - 2), str(i + 1), font=f2, fill=LIEN, anchor='ls')


def sua_anh(im, viec):
    px = im.load()
    for v in viec:
        if v[0] == 'hypebol': ve_hypebol(im, v[1], v[2]); px = im.load(); continue
        if v[0] == 'chu':
            f, k = PHONG[v[4]]; ImageDraw.Draw(im).text(v[1], v[2], font=ImageFont.truetype(f, v[3], index=k), fill=v[5], anchor=v[6] if len(v) > 6 else 'ls'); continue
        x0, y0, x1, y1 = v[1]
        if v[0] == 'lat':     # lật ngược trái-phải một vùng
            im.paste(im.crop((x0, y0, x1, y1)).transpose(Image.FLIP_LEFT_RIGHT), (x0, y0)); px = im.load(); continue
        if v[0] == 'to':      # tô phẳng cả vùng bằng màu nền ở góc trên trái (chỉ dùng trên nền phẳng)
            ImageDraw.Draw(im).rectangle((x0, y0, x1 - 1, y1 - 1), fill=px[x0, y0]); continue
        if v[0] == 'xoa':     # tô lại bằng nền: mỗi cột nội suy từ mép trên xuống mép dưới của vùng (bóng mờ phía trên nhạt dần)
            for x in range(x0, x1):
                a, b = px[x, y0 - 1], px[x, y1]
                for y in range(y0, y1):
                    t = ((y - y0 + 1) / (y1 - y0 + 1)) ** 0.6
                    px[x, y] = tuple(round(a[k] + (b[k] - a[k]) * t) for k in range(3))
            vung = (x0 - 6, y0, x1 + 6, y1)     # làm mịn theo chiều ngang để không còn sọc dọc
            im.paste(im.crop(vung).filter(ImageFilter.BoxBlur(9)).crop((6, 0, x1 - x0 + 6, y1 - y0)), (x0, y0))
            px = im.load()
        else:
            im.paste(im.crop((x0, y0, x1, y1)), (x0 + v[2][0], y0 + v[2][1]))
    return im


def anh_da_sua(ma, i, du_lieu):
    """ảnh slide i của bài ma sau mọi chỉnh sửa: SUA_ANH rồi tới các sửa lỗi kiến thức trong ve_lai.py"""
    import ve_lai
    im = Image.open(io.BytesIO(du_lieu)).convert('RGB')
    if (ma, i) in SUA_ANH: im = sua_anh(im, SUA_ANH[(ma, i)])
    if (ma, i) in ve_lai.SUA_THEM: im = ve_lai.SUA_THEM[(ma, i)](im)
    return im


def anh_slide(pptx):
    """-> danh sách ảnh (bytes) theo đúng thứ tự trình chiếu"""
    z = zipfile.ZipFile(pptx)
    rel = lambda p: dict(re.findall(r'Id="([^"]+)"[^>]*?Target="([^"]+)"', z.read(p).decode('utf8'))) | \
        {b: a for a, b in re.findall(r'Target="([^"]+)"[^>]*?Id="([^"]+)"', z.read(p).decode('utf8'))}
    pr = rel('ppt/_rels/presentation.xml.rels')
    out = []
    for rid in re.findall(r'<p:sldId [^>]*r:id="([^"]+)"', z.read('ppt/presentation.xml').decode('utf8')):
        s = pr[rid]                                             # slides/slide3.xml
        x = z.read('ppt/' + s).decode('utf8')
        sr = rel('ppt/slides/_rels/' + os.path.basename(s) + '.rels')
        emb = re.findall(r'r:embed="([^"]+)"', x)
        assert len(emb) == 1, '%s: slide không phải dạng một ảnh (%d ảnh)' % (s, len(emb))
        out.append(z.read(os.path.normpath('ppt/slides/' + sr[emb[0]]).replace(os.sep, '/')))
    return out


def cong_cu_lop(ma):
    js = "const c=require(%s)(%s,%s);process.stdout.write(JSON.stringify(c))" % (
        json.dumps(os.path.join(REPO, 'tools', 'cong_cu_lop.js')), json.dumps(ma), json.dumps(KHOA))
    return json.loads(subprocess.run(['node', '-e', js], capture_output=True, check=True, encoding='utf8').stdout)


TRANG = r'''<!doctype html>
<html lang="vi" translate="no">
<head>
<meta charset="utf-8">
<meta name="google" content="notranslate">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>__TEN__ · Vật lí 11</title>
<script>window.__hsdhHash=location.hash;</script>
<style>
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:#0b1220;color:#e5e7eb;font:16px/1.4 "Segoe UI",Roboto,Arial,sans-serif;overflow:hidden}
#san{position:absolute;inset:0 0 52px 0;display:flex;align-items:center;justify-content:center}
#san img{max-width:100%;max-height:100%;width:auto;height:auto;display:block;background:#fff;box-shadow:0 6px 30px #0008;user-select:none;-webkit-user-drag:none}
.vung{position:absolute;top:0;bottom:0;width:18%;border:0;background:transparent;cursor:pointer;padding:0}
#vTruoc{left:0}#vSau{right:0}
.vung:focus-visible{outline:3px solid #60a5fa;outline-offset:-3px}
#thanh{position:absolute;left:0;right:0;bottom:0;height:52px;display:flex;align-items:center;gap:8px;padding:0 12px;background:#111a2e;border-top:1px solid #24304a}
#thanh button{font:600 15px "Segoe UI",sans-serif;color:#e5e7eb;background:#1c2742;border:1px solid #33415f;border-radius:999px;padding:7px 14px;cursor:pointer;min-height:36px;white-space:nowrap}
#thanh button:hover{border-color:#60a5fa}
#thanh button:focus-visible,#luoi button:focus-visible{outline:3px solid #60a5fa;outline-offset:2px}
#thanh button.c{background:#b91c1c;border-color:#b91c1c;color:#fff}
#thanh #bMP{background:#0369a1;border-color:#38bdf8;color:#fff;animation:mpNhay 1.2s ease-in-out 3}
@keyframes mpNhay{50%{box-shadow:0 0 0 6px #38bdf855}}
#thanh button:disabled{opacity:.4;cursor:default}
#vt{min-width:64px;text-align:center;font-weight:700;font-variant-numeric:tabular-nums}
#td{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#aab4c8}
#thuoc{position:absolute;left:0;bottom:52px;height:4px;background:#3b82f6;transition:width .2s}
#luoi{position:absolute;inset:0 0 52px 0;background:#0b1220;overflow:auto;padding:16px;display:none;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px;align-content:start}
#luoi.mo{display:grid}
#luoi button{background:#111a2e;border:2px solid #24304a;border-radius:10px;padding:6px;color:#e5e7eb;font:14px "Segoe UI",sans-serif;cursor:pointer;text-align:left}
#luoi button.on{border-color:#3b82f6}
#luoi img{width:100%;height:auto;display:block;border-radius:6px;background:#fff}
#luoi span{display:block;padding:5px 2px 1px}
#btK{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.7);display:none;padding:2vh 2vw}
#btK iframe{width:100%;height:100%;border:0;border-radius:12px;background:#fff}
#btK button{position:absolute;bottom:calc(2vh + 12px);right:calc(2vw + 22px);font:600 16px "Segoe UI",sans-serif;border:0;border-radius:999px;padding:7px 16px;background:#14213d;color:#fff;cursor:pointer;box-shadow:0 2px 10px #0006}
@media (max-width:720px){#td{display:none}#thanh{gap:5px;padding:0 6px}#thanh button{padding:6px 10px;font-size:14px}}
@media print{#thanh,#thuoc,.vung{display:none}#san{inset:0}}
__CSS__
</style>
</head>
<body>
<div id="san"><img id="anh" alt=""><button class="vung" id="vTruoc" aria-label="Slide trước" title="Slide trước"></button><button class="vung" id="vSau" aria-label="Slide sau" title="Slide sau"></button></div>
<div id="luoi" role="list" aria-label="Tất cả slide"></div>
<div id="thuoc"></div>
<div id="thanh">
  <button id="bTruoc" title="Slide trước (phím ←)">◀</button>
  <span id="vt" aria-live="polite"></span>
  <button id="bSau" title="Slide sau (phím → hoặc phím cách)">▶</button>
  <span id="td"></span>
  <button id="bMP" hidden title="Mô phỏng cho slide này (phím M)">🌊 Mô phỏng</button>
  <button id="bLuoi" title="Xem tất cả slide (phím O)">Tất cả slide</button>
  <button id="bBT" class="c" title="Bài tập của bài này, có đáp án (phím B)">Bài tập cuối bài</button>
  <button id="bToan" title="Toàn màn hình (phím F)">⛶ Toàn màn hình</button>
</div>
<div id="btK"><button type="button">Đóng ✕</button></div>
__MP__<script>
var MA=__MA__,TEN=__SLIDE__,THU="k11-"+MA+"/",slides=TEN.map(function(t,i){return {ten:t,src:THU+"s"+(i<9?"0":"")+(i+1)+".jpg"}}),cur=0;
(function(){
  var $=function(i){return document.getElementById(i)},anh=$("anh"),luoi=$("luoi"),btK=$("btK");
  window.go=function(i){
    cur=Math.max(0,Math.min(slides.length-1,i|0));var s=slides[cur];
    anh.src=s.src;anh.alt="Slide "+(cur+1)+": "+s.ten;
    $("vt").textContent=(cur+1)+" / "+slides.length;$("td").textContent=s.ten;
    $("bTruoc").disabled=cur===0;$("bSau").disabled=cur===slides.length-1;
    $("thuoc").style.width=((cur+1)/slides.length*100)+"%";
    if(slides[cur+1]){(new Image()).src=slides[cur+1].src}
    var mp=window.MP&&MP.co(MA,cur);$("bMP").hidden=!mp;if(window.MP&&MP.dangMo())MP.dong();
    try{history.replaceState(null,"","#"+MA+"@"+cur)}catch(e){}
    dongLuoi();
  };
  function dongLuoi(){luoi.classList.remove("mo");$("bLuoi").textContent="Tất cả slide"}
  function moLuoi(){
    if(luoi.classList.contains("mo")){dongLuoi();return}
    if(!luoi.firstChild)slides.forEach(function(s,i){var b=document.createElement("button");b.setAttribute("role","listitem");b.dataset.i=i;
      b.innerHTML='<img loading="lazy" width="1376" height="768" alt="" src="'+s.src+'"><span><b>'+(i+1)+'.</b> '+s.ten+'</span>';luoi.appendChild(b)});
    [].forEach.call(luoi.children,function(b,i){b.classList.toggle("on",i===cur)});
    luoi.classList.add("mo");$("bLuoi").textContent="Đóng tổng quan";
    var on=luoi.children[cur];if(on){on.focus();on.scrollIntoView({block:"center"})}
  }
  function toan(){var d=document;if(d.fullscreenElement)d.exitFullscreen();else if(d.documentElement.requestFullscreen)d.documentElement.requestFullscreen()}
  function moBT(){if(!btK.querySelector("iframe")){var f=document.createElement("iframe");f.title="Bài tập cuối bài";f.src="k11-bai-tap.html#"+MA;btK.appendChild(f)}btK.style.display="block";btK.querySelector("button").focus()}
  function dongBT(){btK.style.display="none";$("bBT").focus()}
  luoi.addEventListener("click",function(e){var b=e.target.closest("button");if(b)go(+b.dataset.i)});
  $("bTruoc").onclick=$("vTruoc").onclick=function(){go(cur-1)};
  $("bSau").onclick=$("vSau").onclick=function(){go(cur+1)};
  $("bLuoi").onclick=moLuoi;$("bToan").onclick=toan;$("bBT").onclick=moBT;$("bMP").onclick=function(){if(window.MP)MP.mo(MA,cur)};btK.querySelector("button").onclick=dongBT;
  document.addEventListener("keydown",function(e){
    if(btK.style.display==="block"){if(e.key==="Escape")dongBT();return}
    var t=e.target.tagName;if(t==="INPUT"||t==="TEXTAREA"||t==="SELECT"||e.ctrlKey||e.altKey||e.metaKey)return;
    if(document.querySelector(".hl-ov")||(window.MP&&MP.dangMo()))return;
    var k=e.key;
    if(k==="ArrowRight"||k==="PageDown"||(k===" "&&t!=="BUTTON")){go(cur+1);e.preventDefault()}
    else if(k==="ArrowLeft"||k==="PageUp"){go(cur-1);e.preventDefault()}
    else if(k==="Home")go(0);else if(k==="End")go(slides.length-1);
    else if(k==="f"||k==="F")toan();else if(k==="o"||k==="O")moLuoi();else if(k==="b"||k==="B")moBT();
    else if((k==="m"||k==="M")&&window.MP&&MP.co(MA,cur))MP.mo(MA,cur);
    else if(k==="Escape")dongLuoi();
  });
  var x0=null;
  $("san").addEventListener("touchstart",function(e){x0=e.touches[0].clientX},{passive:true});
  $("san").addEventListener("touchend",function(e){if(x0===null)return;var d=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(d)>50)go(cur+(d<0?1:-1))},{passive:true});
  var m=/^#B[0-9]+@([0-9]+)$/.exec(window.__hsdhHash||"");go(m?+m[1]:0);
  setInterval(function(){try{if(parent!==window)parent.postMessage({hsdh:"pos",ma:MA,i:cur,n:slides.length,q:null},"*")}catch(e){}},1000);
})();
</script>
<script>__JS__</script>
</body>
</html>
'''


def main():
    chon = sys.argv[1:]      # ví dụ: dung.py B13b  chỉ dựng bản đó (không đụng các bài khác)
    for ma, B in BAI.items():
        if chon and ma not in chon: continue
        f = os.path.join(NGUON, B['file'])
        if not os.path.exists(f):
            print('Bỏ qua', ma, ': không thấy', f); continue
        anh = anh_slide(f)
        assert len(anh) == len(B['slide']), '%s: %d slide nhưng có %d tên slide' % (ma, len(anh), len(B['slide']))
        thu = os.path.join(REPO, 'bai-giang', 'k11-' + ma); os.makedirs(thu, exist_ok=True)
        tong = 0
        for i, b in enumerate(anh, 1):
            im = anh_da_sua(ma, i, b)
            g = os.path.join(thu, 's%02d.jpg' % i); im.save(g, quality=88, optimize=True); tong += os.path.getsize(g)
        cc = cong_cu_lop(ma)
        mp = os.path.join(DIR, 'mo_phong', ma + '.js')     # mô phỏng gắn vào slide (nếu bài có)
        mp = ''.join('<script>%s</script>\n' % open(g, encoding='utf8').read().replace('</script', '<\\/script')
                     for g in (os.path.join(DIR, 'mo_phong', 'khung.js'), mp)) if os.path.exists(mp) else ''
        h = (TRANG.replace('__TEN__', B['ten']).replace('__MA__', json.dumps(ma)).replace('__SLIDE__', json.dumps(B['slide'], ensure_ascii=False))
             .replace('__MP__', mp).replace('__CSS__', cc['css']).replace('__JS__', cc['js'].replace('</script', '<\\/script')))
        if ma == 'B13b': h = h.replace('f.src="k11-bai-tap.html#"+MA', 'f.src="k11-bai-tap.html#B13"')   # bài tập cuối bài của bản mới = bài tập Bài 13
        dich = os.path.join(REPO, 'bai-giang', 'k11-%s.html' % ma)
        open(dich, 'w', encoding='utf8').write(h)
        subprocess.run(['node', os.path.join(REPO, 'tools', 'gan_nut_sua.js'), dich], check=True, stdout=subprocess.DEVNULL)   # nút ✎ Sửa
        print(ma, B['ten'], '·', len(anh), 'slide ·', round(tong / 1048576, 2), 'MB ảnh')


if __name__ == '__main__':
    main()
