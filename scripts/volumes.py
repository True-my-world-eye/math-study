"""Assemble each tablet edition from four independently usable, public-only PDFs."""
from pathlib import Path
import collections
import json
import re
import sys
import fitz

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT/'.generated'/'folios'
OUT = ROOT/'成品'
NAMES = ['考点精讲','基础训练','大题专题','公式速查表']
HEADS = ['总目录','考点精讲','基础训练','大题专题','公式速查']
EXTRA = ['配套练习','关联专题','查公式']
GREEN = (.066,.345,.288)
PALE = (.908,.951,.937)
INK = (.215,.329,.306)

def read(path):
    return json.loads(path.read_text('utf-8'))

def clean(text):
    return re.sub(r'\s+','',text)

class Ribbons:
    def __init__(self):
        self.keys = {}
        self.taps = {}
        self.doc = fitz.open()
        self.font = fitz.Font('cjk').buffer
        p = self.layer(45,16)
        p.draw_rect(p.rect,color=None,fill=PALE)
        p.insert_text((9.25,11.45),'看讲义',fontname='zh',fontsize=8.8,color=GREEN)
        for active in range(1,5):
            for mask in ([0,1,3,5,7] if active==1 else [0]):
                p = self.layer(595,27)
                taps = []
                for idx,text in enumerate(HEADS+EXTRA):
                    if idx>=5 and not mask & (1<<(idx-5)):
                        continue
                    w = 50 if idx==0 else 59
                    left = (38 if not idx else 91+(idx-1)*62) if idx<5 else 375+(idx-5)*62
                    r = fitz.Rect(left,7,left+w,25)
                    p.draw_rect(r,color=None,fill=GREEN if idx==active else PALE if idx>=5 or idx==0 else (.961,.968,.965))
                    p.insert_text((left+(w-len(text)*9.4)/2,19.85),text,fontname='zh',fontsize=9.4,color=(1,1,1) if idx==active else INK)
                    taps.append((idx,r))
                self.keys[(active,mask)] = p.number
                self.taps[(active,mask)] = taps
        self.doc.subset_fonts()
        self.doc=fitz.open(stream=self.doc.tobytes(garbage=4,deflate=True),filetype='pdf')

    def layer(self,w,h):
        p = self.doc.new_page(width=w,height=h)
        p.insert_font(fontname='zh',fontbuffer=self.font)
        return p

    def apply(self,p,code):
        p.show_pdf_page(fitz.Rect(0,0,595,27),self.doc,self.keys[code])
        return self.taps[code]

    def label(self,p,y):
        box=fitz.Rect(175,y+6,220,y+22)
        p.show_pdf_page(box,self.doc,0)
        return box

def blocks(page,mode='dict'):
    return page.get_text(mode,flags=fitz.TEXTFLAGS_TEXT)['blocks']

def spans(data):
    return (s for b in data for line in b.get('lines',[]) for s in line['spans'])

def targets_in_footer(p,a,b):
    # A label can cross Latin and Chinese font runs. Match the individual glyph boxes.
    data = [ch for s in spans(blocks(p,'rawdict')) if s['bbox'][1]>788 and s['bbox'][0]<385 for ch in s['chars'] if ch['c'].strip()]
    actual = ''.join(c['c'] for c in data)
    assert actual==clean('关联考点'+a+'/'+b), (p.number,actual,a,b)
    out=[]
    k=4
    for label in [a,b]:
        count=len(clean(label))
        r=fitz.Rect(data[k]['bbox'])
        for c in data[k+1:k+count]:
            r.include_rect(c['bbox'])
        out.append(r+(-2,-5,2,6))
        k+=count+1
    return out

def formula_rows(p,sheet):
    # The printed label may span lines or switch fonts mid-line. Consume
    # complete labels in reading order and verify the whole column, not a prefix.
    parts=[s for s in spans(blocks(p)) if 38<s['bbox'][0]<126
           and 121<s['bbox'][1]<790 and clean(s['text'])]
    i=0
    bottom=0
    for row in sheet['rows']:
        label=clean(row['label'])
        first=i
        actual=''
        while len(actual)<len(label) and i<len(parts):
            actual+=clean(parts[i]['text'])
            i+=1
        assert actual==label and i>first, (sheet['title'],label,actual)
        top=min(s['bbox'][1] for s in parts[first:i])
        end=max(s['bbox'][3] for s in parts[first:i])
        center=(top+end)/2
        half=max(16,(end-top)/2+3)
        assert center-half>bottom, (sheet['title'],label,'overlap')
        bottom=center+half
        yield fitz.Rect(36,center-half,127,bottom),row
    assert i==len(parts), (sheet['title'],'unmatched label')

def part_questions(root,info):
    lookup=collections.defaultdict(list)
    for name,key,idx in [('exercises','numbers',1),('methods','cards',2)]:
        book=read(root/f"{info['t']}-{name}"/'manifest.json')
        for unit in book['units']:
            ids=info[key][unit['id']]
            for s in unit['sections']:
                assert len(ids)==len(s['coords'])
                for i,((offset,y),id) in enumerate(zip(s['coords'],ids)):
                    page=info['start'][idx]+s['start']+offset
                    lookup[page].append((y,id,i+1))
    return lookup

def validate(path,stats,outline,total,expected):
    count=0
    with fitz.open(path) as pdf:
        assert len(pdf)==total and pdf.get_toc()==outline
        for p in pdf:
            links=p.get_links()
            assert all(l['kind']==fitz.LINK_GOTO and p.rect.contains(l['from']) and 0<=l['page']<total for l in links),p.number
            assert len(links)>0
            if p.number>=2:
                upper=[l for l in links if l['from'].y1<=27.1]
                assert len(upper)>=5 and any(l['page']==0 for l in upper),p.number
            count+=len(links)
            for source,dest,top in expected.get(p.number,[]):
                candidates=[l for l in links if l['from'].contains((source.tl+source.br)/2)]
                assert len(candidates)==1,(p.number,source,candidates)
                l=candidates[0]
                assert dest==l['page'] and abs(l['to'].y-top)<.4,(p.number,dest,l)
        assert count==sum(stats.values()), (count,dict(stats))

def assemble(t,decor):
    folder=WORK/f'{t}-volume'
    info=read(folder/'manifest.json')
    label=info['label']
    start=info['start']
    topics=info['topics']
    titles={v['page']:v for v in topics.values()}
    qmap=part_questions(WORK,info)
    assert start[1]-start[0]-1==len(titles)
    title=label+'-自学合订本'
    doc=fitz.open()
    outline=[[1,'总目录',1],[1,'公式索引',2]]
    stats=collections.Counter()
    expected=collections.defaultdict(list)

    def jump(page,rect,dest,role,top=0):
        assert page.rect.contains(rect) and 0<=dest<len(doc)
        page.insert_link({'kind':fitz.LINK_GOTO,'from':rect,'page':dest,'to':fitz.Point(0,top)})
        stats[role]+=1
        expected[page.number].append((rect,dest,top))

    with fitz.open(folder/'contents.pdf') as cover:
        doc.insert_pdf(cover)
    for i,name in enumerate(NAMES):
        with fitz.open(OUT/f'{label}-{name}.pdf') as src:
            assert len(doc)==start[i]
            assert len(src)==(start[i+1] if i<3 else info['total'])-start[i]
            outline.append([1,name,len(doc)+1])
            if i==3:
                for k,sheet in enumerate(info['meta']):
                    outline.append([2,sheet['title'],len(doc)+k+1])
            else:
                outline.extend([level+1,item,len(doc)+page] for level,item,page in src.get_toc())
            for p in src:
                for l in p.get_links():
                    assert l['kind']==fitz.LINK_GOTO
                    expected[len(doc)+p.number].append((l['from'],len(doc)+l['page'],l['to'].y))
                    stats['original']+=1
            doc.insert_pdf(src,links=True,annots=False,widgets=False)
    assert len(doc)==info['total']
    for k,x0,y0,x1,y1,dest in info['links']:
        p=doc[k]
        w,h=p.rect.width,p.rect.height
        jump(p,fitz.Rect(x0*w,y0*h,x1*w,y1*h),dest,'index')

    for j in range(2,len(doc)):
        p=doc[j]
        active=sum(a<=j for a in start)
        tabs=[(k,0) for k in [0,*start[:3],1]]
        mask=0
        if j in titles:
            topic=titles[j]
            exercise_page, exercise_top = topic['method']
            assert start[2] <= exercise_page < start[3]
            assert any(abs(max(0,y-24)-exercise_top)<.01 for y,_,_ in qmap[exercise_page]),topic
            mask=3+4*int(topic['formula'] is not None)
            tabs.extend([topic['practice'],topic['method'],(topic['formula'],0)])
            other=[topics[id] for id in topic['related']]
            rects=targets_in_footer(p,*[v['title'] for v in other])
            for rect,entry in zip(rects,other):
                jump(p,rect,entry['page'],'related')
        if active==4:
            sheet=info['meta'][j-start[3]]
            assert clean(sheet['title']) in clean(p.get_text())
            for rect,row in formula_rows(p,sheet):
                jump(p,rect,topics[row['id']]['page'],'formula')
        if j in qmap:
            page_blocks=blocks(p)
            for y,id,num in qmap[j]:
                group=[s for s in spans(page_blocks) if y<=(s['bbox'][1]+s['bbox'][3])/2<=y+24]
                assert '第'+str(num)+'题' in clean(''.join(s['text'] for s in group if s['bbox'][0]<92)),(j,num)
                assert not any(s['bbox'][0]<222 and s['bbox'][2]>173 for s in group),(j,num)
                rect=decor.label(p,y)
                jump(p,rect,topics[id]['page'],'lecture')
        for idx,rect in decor.apply(p,(active,mask)):
            dest,y=tabs[idx]
            jump(p,rect,dest,'tabs' if idx<5 else 'next',y)

    assert stats['related']==len(titles)*2
    assert stats['lecture']==(len(titles)*3+len(info['cards'])*3)*2
    assert stats['formula']==sum(len(s['rows']) for s in info['meta'])
    doc.set_toc(outline,collapse=2)
    doc.set_pagemode('UseOutlines')
    doc.set_metadata({'title':title,'author':'考研数学复习室','subject':'自学合订本 · 考点、训练、专题与公式'})
    tmp=folder/'all.pdf'
    doc.save(tmp,garbage=3,deflate=True,deflate_fonts=True,use_objstms=1)
    doc.close()
    validate(tmp,stats,outline,info['total'],expected)
    path=OUT/(title+'.pdf')
    tmp.replace(path)
    print(title,info['total'],'页',len(outline),'条书签',sum(stats.values()),'个文内链接',dict(stats),round(path.stat().st_size / 1048576,2),'MiB',flush=True)

if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Please run without -O')
    ribbon=Ribbons()
    for t in ([int(sys.argv[1])] if len(sys.argv)>1 else [2,1,3]):
        assemble(t,ribbon)
