"""Cắt (nếu có vùng), thu về rộng tối đa 1000 px, nén: hình vẽ ít màu -> PNG bảng màu, ảnh chụp -> JPEG 88. In ra đuôi tệp.
python -I -X utf8 nen_hinh.py <vào> <ra không đuôi> [x0,y0,x1,y1]"""
import sys, io
from PIL import Image
im = Image.open(sys.argv[1])
if im.mode in ('RGBA', 'LA', 'P'):
    im = im.convert('RGBA'); nen = Image.new('RGB', im.size, 'white'); nen.paste(im, mask=im.split()[3]); im = nen
else:
    im = im.convert('RGB')
if len(sys.argv) > 3 and sys.argv[3]:
    im = im.crop(tuple(int(v) for v in sys.argv[3].split(',')))
if im.width > 1000:
    im = im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS)
mau = im.getcolors(1 << 16)
b1 = io.BytesIO(); im.quantize(256 if mau is None or len(mau) > 256 else len(mau)).save(b1, 'PNG', optimize=True)
b2 = io.BytesIO(); im.save(b2, 'JPEG', quality=88)
anh_chup = mau is None or len(mau) > 6000
if anh_chup and b2.tell() < b1.tell():
    open(sys.argv[2] + '.jpg', 'wb').write(b2.getvalue()); print('jpg')
else:
    open(sys.argv[2] + '.png', 'wb').write(b1.getvalue()); print('png')
