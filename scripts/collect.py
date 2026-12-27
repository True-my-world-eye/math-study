"""Merge the room's own printed chapters, add internal links, and audit every destination."""
import json
from pathlib import Path
import re
import sys

import fitz

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / '.generated' / 'folios'
OUT = ROOT / '成品'


def jump(doc, source, rect, target, top=0):
    page = doc[source]
    assert 0 <= target < len(doc) and 0 <= top < page.rect.height
    box = fitz.Rect(rect)
    assert page.rect.contains(box) and not box.is_empty
    page.insert_link({'kind': fitz.LINK_GOTO, 'from': box, 'page': target, 'to': fitz.Point(0, top)})


def normalize(value):
    return re.sub(r'\s+', '', value)


def check(pdf, info, expected, toc):
    with fitz.open(pdf) as doc:
        assert len(doc) == info['pages']
        assert doc.get_toc() == toc
        count = 0
        text = []
        for index, page in enumerate(doc):
            assert abs(page.rect.width - 595.27) < .5 and abs(page.rect.height - 841.89) < .5
            assert page.get_fonts(), (index, 'no embedded fonts')
            content = normalize(page.get_text())
            assert len(content) >= 25 and '\ufffd' not in content, (index, content[:120])
            text.append(content)
            if index >= info['covers']:
                assert '目录/'+str(index+1) in content, (index, 'footer')
            links = page.get_links()
            count += len(links)
            for link in links:
                assert link['kind'] == fitz.LINK_GOTO
                assert 0 <= link['page'] < len(doc)
            if index >= info['covers']:
                assert any(l['page'] < info['covers'] for l in links)
        assert count == expected, ('links', expected, count)
        for unit in info['units']:
            title = normalize(unit['title'])
            for section in unit['sections']:
                start, length = section['start'], section['count']
                assert title in text[start], (start, title)
                if section['part'] == 'notes':
                    for j, topic in enumerate(unit['topics']):
                        row = text[start+j]
                        for token in [normalize(topic), '易错', '例题', '再想一步', '参考思路']:
                            assert token in row, (start+j, token)
                else:
                    for j, (offset, _) in enumerate(section['coords']):
                        assert '第'+str(j+1)+'题' in text[start+offset], (start+offset, j+1)
        return count


def merge(folder):
    info = json.loads((folder/'manifest.json').read_text('utf-8'))
    title = info['title']
    outpath = OUT/(title+'.pdf')
    doc = fitz.open()
    for f in ['contents.pdf'] + info['files']:
        assert Path(f).name == f and f.endswith('.pdf')
        with fitz.open(folder/f) as src:
            doc.insert_pdf(src, links=False, annots=False, widgets=False)
    assert len(doc) == info['pages']
    covers = info['covers']
    w, h = doc[0].rect.width, doc[0].rect.height
    toc = [[1,'目录',1]]
    assert len(info['links']) == (2 if info['kind']=='notes' else 3) * len(info['units'])
    for p, x0, y0, x1, y1, dest in info['links']:
        jump(doc, p, (x0*w, y0*h, x1*w, y1*h), dest)
    count = len(info['links'])
    units = info['units']
    per = (len(units)+covers-1)//covers
    for part in range(len(units[0]['sections'])):
        last = None
        if info['kind'] != 'notes':
            toc.append([1, '习题' if part==0 else '分步解析', units[0]['sections'][part]['start']+1])
        for j, unit in enumerate(units):
            section = unit['sections'][part]
            current = section['start']
            subject = unit['subject']
            level = 1 if info['kind']=='notes' else 2
            if last != subject:
                toc.append([level, subject, current+1])
                last = subject
            toc.append([level+1, unit['title'], current+1])
            if section['part'] == 'notes':
                assert len(unit['topics']) == section['count']
                toc.extend([level+2, label, current+i+1] for i, label in enumerate(unit['topics']))
            else:
                target = unit['sections'][1-part]
                sourceQ = section['coords']
                targetQ = target['coords']
                assert len(sourceQ) == len(targetQ) == unit['count']
                for (a, y), (b, y_target) in zip(sourceQ, targetQ):
                    jump(doc, current+a, (36, y+1, 104, y+25), target['start']+b, max(0,y_target-24))
                    count += 1
            for index in range(current, current + section['count']):
                jump(doc, index, (478,779,562,816), j//per)
                count += 1
    doc.set_toc(toc, collapse=2)
    doc.set_metadata({'title': title, 'author': '考研数学复习室', 'subject': '研究生入学考试数学复习资料'})
    doc.set_pagemode('UseOutlines')
    temp = folder/'complete.pdf'
    doc.save(temp, garbage=4, deflate=True, deflate_fonts=True, use_objstms=1)
    doc.close()
    check(temp,info,count,toc)
    OUT.mkdir(exist_ok=True)
    temp.replace(outpath)
    print(title, info['pages'], '页', len(toc), '条书签', count, '个文内链接', round(outpath.stat().st_size / 1048576,2),'MiB',flush=True)


if __name__ == '__main__':
    kind = sys.argv[1] if len(sys.argv)>1 else 'all'
    assert kind in ('notes','methods','exercises','all')
    for t in ([int(sys.argv[2])] if len(sys.argv)>2 else [2,1,3]):
        for book in (['notes','exercises','methods'] if kind=='all' else [kind]):
            merge(SOURCE / f'{t}-{book}')
