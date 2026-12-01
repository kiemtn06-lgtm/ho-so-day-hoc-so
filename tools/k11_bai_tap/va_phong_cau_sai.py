# -*- coding: utf-8 -*-
"""Vá các câu Bài 8-15 (nhóm chép từ trang Bài tập theo bài) trong phòng K11 Chương II, cả chữ trên trang lẫn đoạn Word.
Phòng có chỉnh tay nên KHÔNG dựng lại bằng tao_phong.py. Chạy lại được (câu đã vá thì bỏ qua).
    python -I -X utf8 tools/k11_bai_tap/va_phong_cau_sai.py <thư mục kho phòng>"""
import sys, json, os, unicodedata
from lxml import etree

NFC = lambda s: unicodedata.normalize('NFC', s)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
M = '{http://schemas.openxmlformats.org/officeDocument/2006/math}'
VA = {
    'B8-III-04': [('đợt sóng đầu tiên truyền tâm chấn', 'đợt sóng đầu tiên truyền từ tâm chấn')],
    'B9-I-10': [('mô tả đúng hướng truyền dao động', 'mô tả đúng phương dao động')],
    'B13-III-03': [('sóng dừng có hình dạng như Hình 3 (3 bụng sóng).', 'sóng dừng có 3 bụng sóng.')],
    'B15-I-02': [('thủy tinh trong suất', 'thủy tinh trong suốt')],
    'B15-I-03': [('thủy tinh trong suất', 'thủy tinh trong suốt')],
    'B15-II-01': [('Âm truyền trong không khí có dạng hình sin.', 'Khi máy phát tần số phát tín hiệu hình sin, sóng âm do loa phát ra là sóng hình sin.')],
}


def thay_trong_doan(p, cu, moi):
    """thay chuỗi nằm vắt qua nhiều w:t của một đoạn; giữ định dạng của đoạn chữ đầu tiên"""
    ts = [t for t in p.iter(W + 't')]
    for t in ts:
        t.text = NFC(t.text or '')
    s = ''.join(t.text for t in ts)
    i = s.find(cu)
    if i < 0:
        return False
    j, pos, dau = i + len(cu), 0, True
    for t in ts:
        a, b = pos, pos + len(t.text)
        pos = b
        if b <= i or a >= j:
            continue
        truoc = t.text[:max(0, i - a)]
        sau = t.text[j - a:] if j < b else ''
        t.text = truoc + (moi if dau else '') + sau
        dau = False
        t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    return True


def main(repo):
    d = os.path.join(repo, 'data')
    cfg = json.load(open(os.path.join(d, 'cfg.json'), encoding='utf8'))
    wp = json.load(open(os.path.join(d, 'word_parts.json'), encoding='utf8'))
    Q = {q['id']: q for q in cfg['questions']}
    sua = bo = 0
    for qid, ds in VA.items():
        q = Q[qid]
        for cu, moi in ds:
            cu, moi = NFC(cu), NFC(moi)
            q['text'] = NFC(q['text'])
            if q.get('options'):
                q['options'] = [NFC(x) for x in q['options']]
            chuoi = [q['text']] + q.get('options', [])
            if any(moi in x for x in chuoi) and not any(cu in x for x in chuoi):
                bo += 1
                continue
            n = sum(x.count(cu) for x in chuoi)
            assert n == 1, '%s: trên trang, "%s" xuất hiện %d lần' % (qid, cu, n)
            q['text'] = q['text'].replace(cu, moi)
            if q.get('options'):
                q['options'] = [x.replace(cu, moi) for x in q['options']]
            goc = etree.fromstring(wp['head'] + wp['items'][qid]['stem'] + '</w:body></w:document>' if False else (wp['head'][wp['head'].index('<w:document'):] + wp['items'][qid]['stem'] + '</w:body></w:document>').encode('utf8'))
            body = goc.find(W + 'body')
            k = sum(1 for p in body.iter(W + 'p') if thay_trong_doan(p, cu, moi))
            assert k == 1, '%s: trong đoạn Word, thay được %d chỗ' % (qid, k)
            wp['items'][qid]['stem'] = ''.join(etree.tostring(e, encoding='unicode') for e in body)
            sua += 1
    json.dump(cfg, open(os.path.join(d, 'cfg.json'), 'w', encoding='utf8'), ensure_ascii=False)
    json.dump(wp, open(os.path.join(d, 'word_parts.json'), 'w', encoding='utf8'), ensure_ascii=False)
    print('Phòng: vá', sua, 'chỗ, đã vá từ trước', bo)


if __name__ == '__main__':
    main(sys.argv[1])
