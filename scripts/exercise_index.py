"""Rebuild the local 660 reader from edition-checked private indices.

Run exercise_books.py index only after every source has matching renders and OCR.
An edition change requires recalibrating both the page marks and the reading
windows, including hand corrections to formulas and stepped boundaries.
"""
import hashlib
from PIL import Image
from books import BOOKS, OCR, save
from shelf_index import read, SOURCES, OLD_IDS, TRACKS, text_row

COUNTS={'j1c':276,'j1l':106,'j1p':107,'j2l':144,'j3q':247,'j3a':244}
EDITION='27262676f69ab21558b0a2695fb756a0c6ef3f73ea03a7c7ceffc238f13aee32'
CALCULUS='eac3e77625fbb10d6b2e9f2435acd9a13b0b1c7480d9d779f65c34fb2115968c'
MARKS='75bc995d45d8a27f04008b8254bb9f3ad6e39f1b03aa479e30a039eff9b76818'
WINDOWS='1a640b0c3a0cdc43efea6b533faf096926ed8798cc81899ee62ff4fc1addf13e'
NUMBERS={'drill':(1,460),'j1c':(1,360),'j1l':(361,510),'j1p':(511,660),'j2l':(461,660),'j3q':(1,660)}
RANGES={
 'j1c':[[17,138,16],[141,274,16]], 'j1l':[[5,54,4],[57,104,4]],
 'j1p':[[6,57,5],[60,103,5]], 'j2l':[[3,70,2],[73,140,2]],
 'j3q':[[10,215,7],[217,246,6]], 'j3a':[[5,208,2],[210,243,1]]
}
TITLES={
 'c':'函数、极限与连续 导数与微分 中值定理与导数应用 不定积分 定积分与反常积分 定积分的应用 微分方程 多元函数微分学 二重积分 无穷级数 空间几何 多元积分与场论'.split(),
 'l':'行列式 矩阵 向量 线性方程组 特征值与特征向量 二次型'.split(),
 'p':'随机事件与概率 随机变量及其分布 多维随机变量 数字特征 大数定律与中心极限定理 数理统计基础 参数估计 假设检验'.split(),
}
FIRST={
 'j1c':[1,20,39,43,55,75,81,94,104,121,135,140,161,191,216,226,232,259,265,280,298,316,341,345],
 'j1l':[361,368,385,398,404,418,421,432,458,478,489,502],
 'j1p':[511,521,530,540,551,556,563,568,571,591,603,616,634,638,654,659],
 'j2l':[461,468,492,509,522,539,546,557,594,617,632,650],
}
# Subject, stage, printed chapters, first fill-in and first choice IDs per chapter.
THIRD=[
 ('c',1,[1,2,4,7,8,9],[1,21,43,71,86,103],[119,149,176,210,225,253]),
 ('l',1,[1,2,3,4,5,6],[276,283,300,313,320,333],[336,347,373,393,404,417]),
 ('p',1,[1,2,3,4,5,6,7],[426,437,447,461,471,474,482],[486,497,510,532,553,557,572]),
 ('c',2,[1,2,4,7,10],[576,580,584,589,596],[616,622,629,636,641]),
]
B_STARTS=[11,32,57,79,95,112,134,162,194,218,239,265,281,291,308,317,327,340,364,385,
          399,413,422,432,443,455,467,480,484,493,507,522,544,563,575,592,606,616,651]
SELF_TESTS=[['微积分',10,5],['微积分',11,7],['线性代数',106,111],['线性代数',107,113],
            ['概率统计',161,163],['概率统计',162,164]]
SHORT={'c':'高数','l':'线代','p':'概率统计','q':'习题','a':'答案'}

def verified(name,digest):
    path=SOURCES/name
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
        raise ValueError('Recheck the private position file: '+name)
    return read(path)

def blocks(k):
    first,last=NUMBERS[k]
    if k=='j3q':
        parts=THIRD
    else:
        sub=k[2]
        n=len(TITLES[sub])
        parts=[(sub,0,range(1,n+1),FIRST[k][:n],FIRST[k][n:])]
    sections=[]
    for subject,stage,chs,fills,choices in parts:
        for label,starts in [('填空',fills),('选择',choices)]:
            for num,start in zip(chs,starts,strict=True):
                chapter=subject+str(num).zfill(2)
                title=TITLES[subject][num-1]
                if k=='j3q':
                    title={'c02':'一元函数微分学','c04':'一元函数积分学','c07':'微分方程与差分方程'}.get(chapter,title)
                sections.append(dict(chapter=chapter,title=title,start=start,kind=label,stage=stage))
    assert sections[0]['start']==first
    for j,row in enumerate(sections):
        row['end']=sections[j+1]['start']-1 if j+1<len(sections) else last
        assert row['start']<=row['end']
        if k=='j3q':
            changes=[n for n in B_STARTS if row['start']<=n<=row['end']]
            if changes:row['bStart'],=changes
    return sections

def outline(k,groups,positions):
    toc=[]
    chapters={}
    for off in ([0] if k=='j3q' else [3] if k=='j3a' else [0,3]):
        prev=''
        for row in groups:
            page=positions[row['start']-groups[0]['start']][off]
            chapter=row['chapter']
            if off==0:chapters.setdefault(chapter,[]).append(page)
            prefix='解析 · ' if off else ''
            if row['stage']:
                prefix+=('一阶' if row['stage']==1 else '二阶')+' · '
                prefix+={'c':'微积分','l':'线性代数','p':'概率统计'}[chapter[0]]+' · '
            head=prefix+row['kind']+'题'
            if prev!=head:toc.append([1,head,page])
            prev=head
            toc.append([2,f"{row['title']}　{row['start']}–{row['end']}",page])
    if k in ('j3q','j3a'):
        for i,(name,q,a) in enumerate(SELF_TESTS):
            toc.append([1,name+' · 自测 '+str(i%2+1)+(' 解析' if off else ''),a if off else q])
    return sorted(toc,key=lambda v:v[2]),chapters

def validate_marks(marks):
    assert set(marks)==set(NUMBERS)
    for key,(first,last) in NUMBERS.items():
        rows=marks[key]
        assert len(rows)==last-first+1
        prev_q=prev_a=(0,0)
        for n,(p,x,y,a,u,v) in enumerate(rows,first):
            assert all(type(i) is int for i in (p,x,y,a,u,v))
            assert min(x,y,u,v)>=400 and max(x,y,u,v)<9700
            assert (p,y)>prev_q and (a,v)>prev_a,(key,n)
            prev_q,prev_a=(p,y),(a,v)
            if key=='j3q':
                assert any(lo<=p<=hi for lo,hi in ((12,105),(108,160),(163,215),(217,246)))
                assert any(lo<=a<=hi for lo,hi in ((9,110),(115,162),(167,208),(210,243)))
            else:
                q1,q2,_=[16,167,15] if key=='drill' else RANGES[key][0]
                a1,a2,_=[170,345,15] if key=='drill' else RANGES[key][1]
                assert q1<=p<=q2 and a1<=a<=a2

def build_catalog(table,drill):
    if not __debug__:raise RuntimeError('Run the reader checks without -O')
    assert {k:n for _,k,n,_ in table}==COUNTS and len(table)==len(COUNTS)
    sha={k:digest for _,k,_,digest in table}
    payload=''.join(k+':'+h+'\n' for k,h in sorted(sha.items()))
    if hashlib.sha256(payload.encode('ascii')).hexdigest()!=EDITION or drill.get('hash')!=CALCULUS:
        raise ValueError('660 volumes do not match this edition')
    windows=verified('exercise-windows.json',WINDOWS)
    marks=verified('exercise-marks.json',MARKS)
    marks['drill']=drill['guide']['positions']
    validate_marks(marks)
    result=[]
    for key,count in COUNTS.items():
        if (OCR/key/'source').read_text('utf8')!=sha[key]:raise ValueError('Wrong source: '+key)
        track=key[1]
        kind={'q':'习题','a':'解析'}.get(key[2],'习题与解析')
        edition='2026' if track=='3' else '2027'
        title=TRACKS[track]+' · '+SHORT[key[2]]
        qkey='j3q' if track=='3' else key
        positions=marks[qkey]
        groups=blocks(qkey)
        toc,chapters=outline(key,groups,positions)
        assert all(1<=n<=count for _,_,n in toc)
        shelf=dict(author='李永乐等',scope=track,subject='mixed',short=TRACKS[track]+' 660 · '+SHORT[key[2]],
                   cover=['基础过关 660',SHORT[key[2]]+('册' if track=='3' else '篇')],ranges=RANGES[key],chapters=chapters)
        if key!='j3a':
            shelf['practice']=dict(sections=groups,positions=positions,
                                   answerEnds=[c[-1][0] for c in windows['j3a' if key=='j3q' else key]['a']])
            if key=='j3q':
                shelf['practice']['quizzes']=SELF_TESTS
        result.append(dict(id=key,title='基础过关 660（'+title+'）',edition=edition,kind=kind,count=count,
                           toc=toc,hash=sha[key],shelf=shelf))
    return result

def reading_windows(books,decode=False):
    data=verified('exercise-windows.json',WINDOWS)
    assert set(data)==set(COUNTS)|{'drill'}
    by_id={b['id']:b for b in books}
    total=0
    result={}
    for key,table in data.items():
        ref=by_id['j3q' if key=='j3a' else key]
        guide=ref['guide'] if key=='drill' else ref['shelf']['practice']
        assert set(table)==({'a'} if key=='j3a' else {'q'} if key=='j3q' else {'q','a'})
        info=by_id[key]
        seen={}
        for side,items in table.items():
            offset=0 if side=='q' else 3
            for mark,clips in zip(guide['positions'],items,strict=True):
                page,x,y=mark[offset:offset+3]
                assert 0<len(clips)<=5 and clips[0][0]==page
                for i,(p,l,t,r,b,w,h,*step) in enumerate(clips):
                    assert p==page+i and 1<=p<=info['count']
                    if p not in seen:
                        with Image.open(BOOKS/key/f'{p}.webp') as im:
                            seen[p]=im.size
                            if decode:im.load()
                    assert seen[p]==(w,h) and 0<=l<r<=w and 0<=t<b<=h
                    if not i:assert l<=x*w/10000<=r and t<=y*h/10000<=b
                    if step:
                        m,u,v,n,d,e=step
                        assert l<=m<=r and l<=n<=r and t<=u<d<=b and t<=v<e<=b
                    total+=1
        result[key]=dict(hash=info['hash'],clips=table)
    assert total==1980+2464
    return result

def publish(table,check):
    full=read(BOOKS/'catalog.json')
    pages=read(BOOKS/'text.json')
    base=[b for b in full if b['id'] not in COUNTS]
    original=[r for r in pages if r[0] not in COUNTS]
    assert OLD_IDS.issubset({v['id'] for v in base})
    assert len(original)==sum(b['count'] for b in base)
    books=base+build_catalog(table,next(b for b in base if b['id']=='drill'))
    windows=reading_windows(books,check)
    output=list(original)
    for k,count in COUNTS.items():
        for p in range(1,count+1):
            with Image.open(BOOKS/k/f'{p}.webp') as im:
                assert min(im.size)>=1880 and max(im.size)>=2600
                if check:im.load()
            output.append([k,p,text_row(k,p,RANGES)])
    if check:
        assert full==books and output==pages
        for k,v in windows.items():assert read(BOOKS/k/'windows.json')==v
    else:
        for k,v in windows.items():save(BOOKS/k/'windows.json',v)
        save(BOOKS/'text.json',output)
        save(BOOKS/'catalog.json',books)
    print('660 pairs',sum(n-m+1 for m,n in NUMBERS.values()),'volumes',len(books),'pages',len(output))
