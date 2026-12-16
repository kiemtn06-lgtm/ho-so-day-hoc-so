# -*- coding: utf-8 -*-
"""Dựng trang Q-Đề (Vật lí 10, ôn HK I) từ src/*.json + src/hinh.
Chạy: python -I -X utf8 tools/k10_q_de/dung.py
Chia 4 đề, mỗi phần cắt liên tiếp theo thứ tự đề gốc, giữ đủ câu."""
import json, pathlib, shutil

GOC = pathlib.Path(__file__).resolve().parent
RA = GOC.parents[1] / 'on-tap' / 'k10-q-de'
SO_DE = 4
PHAN = [('TN', 'Phần I. Trắc nghiệm nhiều phương án'), ('DS', 'Phần II. Trắc nghiệm đúng sai'),
        ('TLN', 'Phần III. Trả lời ngắn'), ('TL', 'Phần IV. Tự luận')]

cau = []
for f in sorted((GOC / 'src').glob('*.json')):
    cau += json.loads(f.read_text(encoding='utf-8'))

de = [[] for _ in range(SO_DE)]
for ma, _ in PHAN:
    ds = sorted((c for c in cau if c['phan'] == ma), key=lambda c: c['so'])
    q, r = divmod(len(ds), SO_DE)
    i = 0
    for k in range(SO_DE):
        n = q + (1 if k < r else 0)
        de[k] += ds[i:i + n]
        i += n
assert sum(map(len, de)) == len(cau)

for c in cau:
    for h in c.get('hinh', []):
        assert (GOC / 'src' / 'hinh' / h).is_file(), h
RA.mkdir(parents=True, exist_ok=True)
shutil.copytree(GOC / 'src' / 'hinh', RA / 'hinh', dirs_exist_ok=True)

du_lieu = [[{k: c[k] for k in ('phan', 'so', 'de', 'pa', 'da', 'giai', 'hinh') if k in c} for c in d] for d in de]
html = (GOC / 'mau.html').read_text(encoding='utf-8')
html = html.replace('__DU_LIEU__', json.dumps(du_lieu, ensure_ascii=False).replace('</', '<\\/'))
html = html.replace('__PHAN__', json.dumps(dict(PHAN), ensure_ascii=False))
(RA / 'index.html').write_text(html, encoding='utf-8')
for k, d in enumerate(de, 1):
    print('Q-Đề', k, {m: sum(c['phan'] == m for c in d) for m, _ in PHAN})
