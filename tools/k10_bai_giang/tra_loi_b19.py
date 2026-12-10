# -*- coding: utf-8 -*-
"""Chèn slide TRẢ LỜI vào pptx bài giảng K10 Bài 19 (ngay sau mỗi slide câu hỏi).

Mỗi slide trả lời là một ảnh 1376x768 (cùng dạng với slide NotebookLM), dựng bằng HTML + Chrome không giao diện
(công thức MathML), hình lấy lại từ chính các slide gốc. Luôn dựng từ bản sao *_goc.pptx nên chạy lại không bị trùng.

    python -I -X utf8 tools/k10_bai_giang/tra_loi_b19.py <thư mục tạm>      rồi: python -I -X utf8 tools/k10_bai_giang/dung.py B19
"""
import os, sys, io, base64, shutil, subprocess, importlib.util
from PIL import Image
from pptx import Presentation

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
TEP = os.path.join(REPO, 'K10', 'VL10_Bai19_Luc_can_va_luc_nang_NotebookLM.pptx')
GOC = TEP[:-5] + '_goc.pptx'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'


def anh_goc(prs):
    """ảnh 18 slide gốc, đã áp các sửa lỗi kiến thức trong ve_lai.py (để hình cắt lại không mang lỗi cũ)"""
    spec = importlib.util.spec_from_file_location('ve_lai_k10', os.path.join(REPO, 'tools', 'k10_bai_giang', 've_lai.py'))
    L = importlib.util.module_from_spec(spec); spec.loader.exec_module(L)
    sua = {2: L.b19_s2, 3: L.b19_s3, 13: L.b19_s13, 15: L.b19_s15, 16: L.b19_s16}
    out = []
    for s in prs.slides:
        pic = [sh for sh in s.shapes if sh.shape_type == 13][0]
        out.append(Image.open(io.BytesIO(pic.image.blob)).convert('RGB'))
    return [sua[k](im) if k in sua else im for k, im in enumerate(out, 1)]


def cat(anh, so, hop, cls='', style=''):
    """cắt hình trong slide gốc số `so` (từ 1), tọa độ theo ảnh 1376x768"""
    im = anh[so - 1]
    k = im.width / 1376.0
    c = im.crop(tuple(int(round(v * k)) for v in hop))
    b = io.BytesIO(); c.save(b, 'PNG')
    return '<img class="%s" style="%s" src="data:image/png;base64,%s">' % (cls, style, base64.b64encode(b.getvalue()).decode())


# ---------- khung chung ----------
CSS = """
@import url('https://fonts.googleapis.com/css2?family=Quicksand:wght@500;600;700&family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1376px;height:768px;overflow:hidden;background:#f1f4f9}
body{font-family:'Be Vietnam Pro','Segoe UI',sans-serif;color:#0b1d4d;position:relative}
.nen{position:absolute;inset:0}
.trang{position:absolute;inset:0;padding:30px 56px 34px;display:flex;flex-direction:column;gap:18px}
.dau{display:flex;align-items:center;gap:20px}
.nhan{font:700 24px 'Quicksand',sans-serif;background:#0e9f6e;color:#fff;border-radius:999px;padding:7px 22px;white-space:nowrap}
h1{font:700 44px/1.2 'Quicksand',sans-serif;color:#0a1f55}
.than{flex:1;display:flex;flex-direction:column;justify-content:center;gap:16px;min-height:0}
.the{background:#fff;border-radius:16px;box-shadow:0 8px 26px rgba(20,40,90,.13);padding:20px 28px;font-size:30px;line-height:1.5}
.xanh{background:#d6e8ff;border:2px solid #3b82c4}
.luc{border-left:10px solid #0e9f6e}
.cot{display:flex;gap:24px;align-items:stretch}
.cot>*{min-width:0}
ul{list-style:none}
li{position:relative;padding-left:30px;margin:6px 0}
li:before{content:'';position:absolute;left:4px;top:.62em;width:11px;height:11px;border-radius:50%;background:#1597d4}
b{font-weight:700}
.do{color:#c81e1e;font-weight:700}
.dap{color:#0b7a55;font-weight:700}
h2{font:700 32px 'Quicksand',sans-serif;color:#1747a6;margin-bottom:6px}
math{font-family:'Cambria Math',math;font-size:1.12em}
mtext{font-family:'Be Vietnam Pro','Segoe UI',sans-serif;font-size:.86em}
.hinh{display:block;border-radius:12px}
"""

NEN = ('<svg class="nen" width="1376" height="768">'
       '<defs><pattern id="o" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M64 0H0V64" fill="none" stroke="#dde3ee" stroke-width="1"/></pattern></defs>'
       '<rect width="1376" height="768" fill="url(#o)"/><g fill="none" stroke="#cdd8e8" stroke-width="1.4">'
       + ''.join('<path d="M0 %d C 300 %d, 520 %d, 760 %d S 1200 %d, 1376 %d"/>' % (y, y, y - 34, y - 8, y + 18, y) for y in (60, 84, 108, 690, 714, 738))
       + '</g></svg>')


def trang(tieu_de, than):
    return ('<!doctype html><html lang="vi" translate="no"><meta charset="utf-8"><style>%s</style><body>%s<div class="trang">'
            '<div class="dau"><span class="nhan">TRẢ LỜI</span><h1>%s</h1></div><div class="than">%s</div></div></body></html>'
            % (CSS, NEN, tieu_de, than))


def M(x): return '<math>%s</math>' % x
def v(x): return '<mi>%s</mi>' % x
def s(x, y): return '<msub><mi>%s</mi><mi mathvariant="normal">%s</mi></msub>' % (x, y)
def n(x): return '<mn>%s</mn>' % x
def o(x): return '<mo>%s</mo>' % x
def dv(x): return '<mtext>&#160;%s</mtext>' % x
def mu(a, b): return '<msup><mn>%s</mn><mn>%s</mn></msup>' % (a, b)


def mui_ten(x1, y1, x2, y2, mau, w=9):
    import math
    a = math.atan2(y2 - y1, x2 - x1); L = w * 2.8
    bx, by = x2 - L * math.cos(a), y2 - L * math.sin(a)
    px, py = -math.sin(a) * w * 1.35, math.cos(a) * w * 1.35
    return ('<line x1="%.0f" y1="%.0f" x2="%.0f" y2="%.0f" stroke="%s" stroke-width="%d"/><polygon points="%.0f,%.0f %.0f,%.0f %.0f,%.0f" fill="%s"/>'
            % (x1, y1, bx, by, mau, w, x2, y2, bx + px, by + py, bx - px, by - py, mau))


def chu(x, y, t, neo='start', co=24, mau='#0b1d4d', dam=600):
    return '<text x="%d" y="%d" text-anchor="%s" font-size="%d" font-weight="%d" fill="%s" font-family="Be Vietnam Pro,Segoe UI">%s</text>' % (x, y, neo, co, dam, mau, t)


def may_bay(goc, tieu):
    """sơ đồ lực máy bay đang bay lên (goc>0) hoặc đi xuống (goc<0), mũi bay hướng sang phải"""
    import math
    cx, cy = 300, 158
    r = math.radians(goc)
    d = (math.cos(r), -math.sin(r))                 # hướng bay
    len_ = (-math.sin(r), -math.cos(r))             # vuông góc mặt cánh, hướng lên
    P = lambda u, k: (cx + u[0] * k, cy + u[1] * k)
    than = ('<g transform="translate(%d,%d) rotate(%d)" fill="#8fb8e8" stroke="#1747a6" stroke-width="2">'
            '<path d="M-100 -13 H70 Q112 0 70 13 H-100 Z"/><path d="M-96 -13 L-116 -50 H-88 L-62 -13 Z"/><path d="M-12 8 L-48 40 H-22 L30 8 Z"/></g>' % (cx, cy, -goc))
    g = than
    x, y = P(len_, 122); g += mui_ten(cx, cy, x, y, '#0e9f6e') + chu(x + 26, y + 20, 'Lực nâng', mau='#0b7a55', dam=700)
    x, y = P((0, 1), 112); g += mui_ten(cx, cy, cx, y, '#5b6475') + chu(cx + 16, y, 'Trọng lực')
    x1, y1 = P((-d[0], -d[1]), 118); x, y = P((-d[0], -d[1]), 226)
    g += mui_ten(x1, y1, x, y, '#d41c1c') + chu(max(x - 6, 6), y + (36 if goc > 0 else -20), 'Lực cản', mau='#c81e1e', dam=700)
    x1, y1 = P(d, 125); x, y = P(d, 220)
    g += mui_ten(x1, y1, x, y, '#1747a6', 4) + chu(x, y + (-16 if goc > 0 else 34), 'Hướng bay', 'middle', 22, '#1747a6')
    return '<svg width="560" height="262" viewBox="0 0 590 276">%s%s</svg>' % (g, chu(6, 28, tieu, 'start', 27, '#1747a6', 700))


def cac_slide(a):
    """{số slide gốc (từ 1): HTML slide trả lời}"""
    T = {}
    T[2] = trang('Vì sao ô tô A tốn ít nhiên liệu hơn?',
        '<div class="cot"><div style="flex:1;display:flex;flex-direction:column;gap:16px">'
        '<div class="the"><ul><li>Ô tô A có <b>hình dạng thuôn (dạng con thoi)</b> hơn ô tô B.</li>'
        '<li>Vì vậy <b>lực cản của không khí</b> lên ô tô A <b>nhỏ hơn</b>.</li>'
        '<li>Cùng chạy đều 72 km/h, động cơ ô tô A chỉ cần tạo <b>lực kéo nhỏ hơn</b> để thắng lực cản.</li></ul></div>'
        '<div class="the luc">Kết luận: trên cùng quãng đường 100 km, <span class="dap">ô tô A tiêu thụ ít nhiên liệu hơn.</span></div></div>'
        '<div class="the" style="width:470px;display:flex;align-items:center;padding:14px">%s</div></div>'
        % cat(a, 2, (795, 135, 1345, 645), 'hinh', 'width:442px'))
    T[4] = trang('Lực cản phụ thuộc yếu tố nào?',
        '<div class="the xanh">Độ lớn lực cản phụ thuộc <span class="do">hình dạng</span> và <span class="do">tốc độ</span> của vật.</div>'
        '<div class="cot"><div class="the" style="flex:1"><h2>Kiểm tra: hình dạng</h2><ul>'
        '<li>Thả đồng thời hai tờ giấy giống nhau: một tờ để phẳng, một tờ vo tròn.</li>'
        '<li>So sánh tờ nào chạm đất trước.</li></ul></div>'
        '<div class="the" style="flex:1"><h2>Kiểm tra: tốc độ</h2><ul>'
        '<li>Dùng lực kế kéo đều <b>cùng một vật</b> trong nước, lần đầu chậm, lần sau nhanh.</li>'
        '<li>Số chỉ lực kế lớn hơn khi kéo nhanh hơn.</li></ul></div></div>'
        '<div class="the luc">Chú ý: mỗi thí nghiệm chỉ <b>thay đổi một yếu tố</b>, giữ nguyên các yếu tố còn lại.</div>')
    T[5] = trang('Tờ giấy nào chạm đất trước?',
        '<div class="the xanh"><span class="do">Tờ giấy vo tròn chạm đất trước.</span></div>'
        '<div class="cot"><div class="the" style="flex:1"><ul>'
        '<li>Hai tờ giấy giống nhau nên có <b>trọng lực P bằng nhau</b>.</li>'
        '<li>Tờ để phẳng có mặt hứng không khí lớn nên chịu <b>lực cản lớn hơn</b>.</li>'
        '<li>Hợp lực kéo xuống %s nhỏ hơn nên tờ phẳng rơi chậm hơn.</li></ul></div>'
        '<div class="the" style="width:500px;display:flex;align-items:center;padding:12px">%s</div></div>'
        '<div class="the luc">Kết luận: lực cản của không khí <b>phụ thuộc hình dạng của vật</b>.</div>'
        % (M(v('P') + o('−') + s('F', 'c')), cat(a, 5, (200, 150, 1090, 500), 'hinh', 'width:472px')))
    T[6] = trang('Lực cản của nước và hình dạng của vật',
        '<div class="cot"><div style="flex:1;display:flex;flex-direction:column;gap:16px">'
        '<div class="the xanh">Vật có dạng càng <b>thuôn (con thoi)</b> thì <span class="do">lực cản của nước càng nhỏ.</span></div>'
        '<div class="the"><ul><li><b>Tàu cao tốc, mô tô nước:</b> mũi nhọn, thân thuôn để rẽ nước dễ, đi nhanh.</li>'
        '<li><b>Cá heo:</b> thân thuôn tự nhiên nên bơi rất nhanh.</li>'
        '<li><b>Người bơi:</b> thân không thuôn bằng cá heo nên chịu cản nhiều hơn; cần giữ người thẳng, nằm ngang để giảm lực cản.</li></ul></div></div>'
        '<div class="the" style="width:540px;display:flex;align-items:center;padding:14px">%s</div></div>'
        % cat(a, 6, (370, 192, 1008, 576), 'hinh', 'width:512px'))
    bong = cat(a, 11, (150, 165, 365, 405), '', '')
    src = bong.split('src="')[1].split('"')[0]
    T[11] = trang('Chuồn chuồn và khinh khí cầu',
        '<div class="cot"><div style="flex:1;display:flex;flex-direction:column;gap:18px">'
        '<div class="the"><h2>1. Vì sao chuồn chuồn không rơi?</h2>Khi chuồn chuồn đập cánh và bay lượn, không khí tác dụng lên cánh một '
        '<span class="dap">lực nâng</span> cân bằng được trọng lực của nó.</div>'
        '<div class="the"><h2>2. Khinh khí cầu đang lơ lửng chịu hai lực</h2><ul>'
        '<li><b>Trọng lực</b> %s: thẳng đứng, hướng <b>xuống</b>.</li>'
        '<li><b>Lực nâng</b> (lực đẩy Archimedes) %s: thẳng đứng, hướng <b>lên</b>.</li></ul>'
        'Hai lực cân bằng: %s</div></div>'
        '<div class="the" style="width:420px;display:flex;align-items:center;justify-content:center;padding:10px">'
        '<svg width="390" height="560" viewBox="0 0 390 560"><image href="%s" x="55" y="125" width="280" height="312"/>%s</svg></div></div>'
        % (M('<mover><mi>P</mi><mo>→</mo></mover>'), M('<mover><msub><mi>F</mi><mi mathvariant="normal">n</mi></msub><mo>→</mo></mover>'),
           M(s('F', 'n') + o('=') + v('P')), src,
           mui_ten(195, 262, 195, 30, '#0e9f6e', 11) + mui_ten(195, 262, 195, 520, '#d41c1c', 11)
           + chu(212, 60, 'Lực nâng', co=26, mau='#0b7a55', dam=700) + chu(212, 505, 'Trọng lực', co=26, mau='#c81e1e', dam=700)
           + '<circle cx="195" cy="262" r="9" fill="#0a1f55"/>'))
    T[12] = trang('So sánh lực cản và lực nâng',
        '<table style="border-collapse:collapse;background:#fff;box-shadow:0 8px 26px rgba(20,40,90,.13);font-size:29px;line-height:1.5;width:100%">'
        '<tr style="background:#0d2152;color:#fff;font:700 32px Quicksand"><th style="width:230px;padding:16px"></th><th>Lực cản</th><th>Lực nâng</th></tr>'
        + ''.join('<tr><th style="background:#d3e2f7;border:1px solid #9aa8c0;font:700 31px Quicksand;padding:22px 12px">%s</th>'
                  '<td style="border:1px solid #9aa8c0;padding:20px 22px">%s</td><td style="border:1px solid #9aa8c0;padding:20px 22px">%s</td></tr>' % r for r in (
            ('Hướng', '<b>Ngược hướng chuyển động</b> của vật.', 'Thường <b>hướng lên</b>; với cánh máy bay: vuông góc với mặt dưới cánh.'),
            ('Tác dụng', '<b>Cản trở</b>, làm chuyển động chậm lại.', '<b>Nâng vật</b>: giúp vật bay, lơ lửng hoặc nổi.'),
            ('Ví dụ', 'Dù của người nhảy dù; người đi xe đạp ngược gió; tàu chạy trên nước.', 'Máy bay đang bay; khinh khí cầu lơ lửng; tàu thuyền nổi.')))
        + '</table>')
    T[13] = trang('Máy bay 500 tấn: lực nâng',
        '<div class="the"><ul><li>Đổi đơn vị: %s</li>'
        '<li>Máy bay bay ngang ở độ cao không đổi nên theo phương thẳng đứng, <b>lực nâng cân bằng với trọng lực</b>:</li></ul>'
        '<div style="text-align:center;font-size:36px;margin-top:10px">%s</div></div>'
        '<div class="the xanh" style="text-align:center">Lực nâng có độ lớn <span class="do">%s</span>, phương thẳng đứng, hướng lên.</div>'
        '<div class="the" style="display:flex;justify-content:center;padding:6px">%s</div>'
        % (M(v('m') + o('=') + n('500') + dv('tấn') + o('=') + n('500&#8201;000') + dv('kg')),
           M(s('F', 'n') + o('=') + v('P') + o('=') + v('m') + v('g') + o('=') + n('500&#8201;000') + o('·') + n('10') + o('=') + n('5') + o('·') + mu(10, 6) + dv('N')),
           M(n('5') + o('·') + mu(10, 6) + dv('N')),
           cat(a, 13, (370, 305, 990, 570), 'hinh', 'width:520px')))
    T[14] = trang('Ví dụ 1 và Ví dụ 2',
        '<div class="the"><h2>Ví dụ 1. Máy bay 400 tấn bay ngang, tốc độ không đổi</h2>'
        'Máy bay chuyển động thẳng đều nên các lực cân bằng từng đôi một.<ul>'
        '<li>Phương thẳng đứng: %s</li>'
        '<li>Phương ngang: %s (ngược hướng bay).</li></ul></div>'
        '<div class="the"><h2>Ví dụ 2. Người và dù 80 kg đang rơi đều</h2>'
        'Rơi đều nên lực cản cân bằng với trọng lực:<div style="margin:6px 0">%s</div>'
        'Lực cản có phương thẳng đứng, <b>hướng lên</b>.</div>'
        % (M(s('F', 'n') + o('=') + v('P') + o('=') + v('m') + v('g') + o('=') + n('400&#8201;000') + o('·') + n('10') + o('=') + n('4') + o('·') + mu(10, 6) + dv('N')),
           M(s('F', 'c') + o('=') + s('F', 'đ') + o('=') + n('2,5') + o('·') + mu(10, 5) + dv('N')),
           M(s('F', 'c') + o('=') + v('P') + o('=') + v('m') + v('g') + o('=') + n('80') + o('·') + n('10') + o('=') + n('800') + dv('N'))))
    T[15] = trang('Ví dụ 3: Khối gỗ nổi',
        '<div class="the">Đổi đơn vị: %s</div>'
        '<div class="the"><h2>Lực đẩy Archimedes</h2>%s</div>'
        '<div class="the"><h2>Khối lượng khối gỗ</h2>Khối gỗ đứng yên nên trọng lực cân bằng với lực đẩy Archimedes:'
        '<div style="margin-top:12px">%s</div></div>'
        '<div class="the xanh">Đáp số: <span class="do">%s; &#160;%s.</span></div>'
        % (M(v('V') + o('=') + n('1,2') + dv('dm³') + o('=') + n('1,2') + o('·') + mu(10, '−3') + dv('m³')).replace('<mn>−3</mn>', '<mrow><mo>−</mo><mn>3</mn></mrow>'),
           M(s('F', 'A') + o('=') + v('ρ') + v('g') + v('V') + o('=') + n('1000') + o('·') + n('10') + o('·') + n('1,2') + o('·') + '<msup><mn>10</mn><mrow><mo>−</mo><mn>3</mn></mrow></msup>' + o('=') + n('12') + dv('N')),
           M(v('P') + o('=') + s('F', 'A') + o('⇒') + v('m') + o('=') + '<mfrac><msub><mi>F</mi><mi mathvariant="normal">A</mi></msub><mi>g</mi></mfrac>' + o('=') + '<mfrac><mn>12</mn><mn>10</mn></mfrac>' + o('=') + n('1,2') + dv('kg')),
           M(s('F', 'A') + o('=') + n('12') + dv('N')), M(v('m') + o('=') + n('1,2') + dv('kg'))))
    T[16] = trang('Củng cố nhanh',
        '<div class="the"><b>Câu 1.</b> Đáp án <span class="dap">C. Hình dạng và tốc độ của vật.</span></div>'
        '<div class="the"><b>Câu 2.</b> Đáp án <span class="dap">B. Cân bằng với trọng lực.</span><br>'
        'Máy bay bay ngang, độ cao ổn định nên hợp lực theo phương thẳng đứng bằng 0.</div>'
        '<div class="the"><b>Câu 3.</b> Rơi đều nên %s<br>'
        'Độ lớn: <span class="dap">600 N</span>. Hướng: <span class="dap">thẳng đứng, từ dưới lên.</span></div>'
        '<div class="the"><b>Câu 4.</b> Lực đẩy Archimedes là trường hợp riêng của <span class="dap">lực nâng</span> khi vật đứng yên trong chất lưu; '
        'công thức %s.</div>'
        % (M(s('F', 'c') + o('=') + v('P') + o('=') + v('m') + v('g') + o('=') + n('60') + o('·') + n('10') + o('=') + n('600') + dv('N')),
           M(s('F', 'A') + o('=') + v('ρ') + o('·') + v('g') + o('·') + v('V'))))
    T[17] = trang('Vận dụng',
        '<div class="the" style="padding:12px 24px;font-size:27px"><h2>1. Vì sao phương tiện tốc độ cao cần có dạng con thoi?</h2>'
        'Tốc độ càng lớn thì lực cản của chất lưu càng lớn. Dạng con thoi <span class="dap">làm giảm lực cản</span>, '
        'giúp phương tiện đạt tốc độ cao và tiết kiệm nhiên liệu.</div>'
        '<div class="the" style="padding:12px 24px"><h2>2. Lực nâng và lực cản khi máy bay cất cánh, hạ cánh</h2>'
        '<div style="display:flex;justify-content:space-between">%s%s</div>'
        '<div style="font-size:25px;line-height:1.4"><ul><li><b>Lực cản</b> của không khí: ngược hướng bay.</li>'
        '<li><b>Lực nâng</b>: vuông góc với cánh, hướng lên. Cất cánh: lực nâng đủ lớn để đưa máy bay lên. '
        'Hạ cánh: giảm lực nâng để hạ dần độ cao.</li></ul></div></div>'
        % (may_bay(18, 'Cất cánh'), may_bay(-14, 'Hạ cánh')))
    return T


def main():
    tam = os.path.abspath(sys.argv[1]); os.makedirs(tam, exist_ok=True)
    if not os.path.exists(GOC): shutil.copy2(TEP, GOC)
    prs = Presentation(GOC)
    assert len(prs.slides) == 18, 'Bản gốc phải có đúng 18 slide'
    anh = anh_goc(prs)
    T = cac_slide(anh)
    png = {}
    for so, h in T.items():
        f = os.path.join(tam, 'tl%02d.html' % so); open(f, 'w', encoding='utf8').write(h)
        g = os.path.join(tam, 'tl%02d.png' % so)
        if os.path.exists(g): os.remove(g)
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2',
                        '--window-size=1376,900', '--virtual-time-budget=8000', '--user-data-dir=' + os.path.join(tam, 'chrome'),
                        '--screenshot=' + g, 'file:///' + f.replace('\\', '/')], check=True, capture_output=True, timeout=90)
        Image.open(g).convert('RGB').crop((0, 0, 2752, 1536)).save(g, optimize=True)
        png[so] = g
    ids = prs.slides._sldIdLst
    cu = list(ids)
    moi = {}
    pic = prs.slides[0].shapes[0]
    for so, g in png.items():
        sl = prs.slides.add_slide(prs.slide_layouts[6])
        for ph in list(sl.placeholders): ph._element.getparent().remove(ph._element)
        sl.shapes.add_picture(g, pic.left, pic.top, pic.width, pic.height)
        moi[so] = list(ids)[-1]
    thu_tu = []
    for k, e in enumerate(cu, 1):
        thu_tu.append(e)
        if k in moi: thu_tu.append(moi[k])
    for e in list(ids): ids.remove(e)
    for e in thu_tu: ids.append(e)
    prs.save(TEP)
    print('Đã lưu', TEP, len(prs.slides), 'slide')


if __name__ == '__main__':
    main()
