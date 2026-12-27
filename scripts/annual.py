"""Build a private index and faithful question/solution page regions for offline use.
Coordinates in the audit refer to the study PDFs. Only the math PDFs are opened.
"""
from pathlib import Path
import io,os,math,fitz,zipfile,re,json,collections,concurrent.futures,sys,hashlib,sqlite3
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
RAW=ROOT/'.local'/'sources'
OUT=ROOT/'.local'/'site'/'papers'
CACHE=ROOT/'.local'/'audit'
for path in [OUT,CACHE]:path.mkdir(parents=True,exist_ok=True)
def write(f,o):
    txt=json.dumps(o,ensure_ascii=False,separators=(',',':'))
    tmp=f.with_suffix('.tmp')
    tmp.write_text(txt,encoding='utf8')
    tmp.replace(f)
def pdf(n,latest=False):
    if not latest:return fitz.open(RAW/f'all-math{n}-solutions-20261108.pdf')
    with zipfile.ZipFile(RAW/'2027-math-politics-english.zip') as z:
        return fitz.open(stream=z.read(next(f for f in z.namelist() if f'（{" 一二三"[n]}）真题与详解' in f)),filetype='pdf')
def years(n,latest,d):
    if latest:return [(2027,1,len(d))]
    years=[(int(t[:4]),k) for level,t,k in d.get_toc() if level==1 and t[:4].isdigit() and '大纲' not in t]+[(2027,len(d)+1)]
    return [(y,k,l-1) for (y,k),(_,l) in zip(years,years[1:])]
def lines(pg):
    for b in pg.get_text('dict',flags=fitz.TEXTFLAGS_TEXT)['blocks']:
        for line in b['lines']:
            spans=line['spans']
            x,y=spans[0]['origin']
            s=''.join(s['text'] for s in spans).strip()
            if not s or y>797:continue
            yield [round(x,2),round(y,2),s,spans[0]['font']]
def marker(line):
    x,y,s,font=line
    if x>80 or x<70:return
    if s.startswith('【答案】'):return 'a',''
    if 'Bold' in font and re.search('^(?:[一二三]、)?(?:选择|填空|解答|判断|单项选择)题',s):return 'h',s[:6]
    m=re.fullmatch(r'第?(?:II?-)?([一二三四五六七八九十百0-9]+(?:\(\d+\))?)\s*题?\.',s)
    if not m and ('本题满分' in s or '本题' in s[:7]):m=re.match(r'^(\d+)\.',s)
    if m and font in ['LMRoman10-Regular','FandolSong-Regular'] and abs(x-79.37)<.2:return 'q',m[1]
def scan(n,latest,refresh=False):
    f=CACHE/f'pages-{n}-{int(latest)}.json'
    if f.is_file() and not refresh:return json.loads(f.read_text(encoding='utf8'))
    d=pdf(n,latest)
    data={}
    for year,k,l in years(n,latest,d):
        pageinfo={str(i):list(lines(d[i])) for i in range(k,l)}
        data[str(year)]=pageinfo
    write(f,data)
    return data
def summary():
    for n in [2,1,3]:
        for latest in [True,False]:
            for year,pages in scan(n,latest).items():
                marks=[m for lines in pages.values() for line in lines if (m:=marker(line))]
                q=[m[1] for m in marks if m[0]=='q']
                a=sum(m[0]=='a' for m in marks)
                if ''.join(m[0] for m in marks if m[0]!='h')!='qa'*a or int(year)>=2009 and q!=list(map(str,range(1,1+a))):
                    print(n,year,a,' '.join(q))
                if int(year) in (1987,2003,2007,2009,2027):print('head',n,year,a,' '.join(m[1] for m in marks if m[0]=='h'),q[:3])
if __name__=='__main__' and 'scan' in sys.argv:summary()

# Four stray numbers from line-wrapped formulae, zero-based PDF page and baseline.
NOT_LABEL={(2,1991,48,435.44),(2,1996,93,728.14),(2,2026,521,439.46),(3,2026,579,247.17)}
def getmark(n,y,j,row):
    if (n,y,j,row[1]) in NOT_LABEL:return
    m=marker(row)
    if m:return m
    if y==2027 and row[0]==79.37 and row[3]=='LMRoman10-Regular':
        match=re.match(r'^(\d+)\.',row[2])
        if match:return 'q',match[1]
    if row[2].startswith('【解】'):return 's',''
def clean(s):
    return re.sub(r'[\s\x00-\x1f\uffff\ufffe]+','',s).replace('ˆ','∫').replace('¨','∬').replace('lim','极限lim')
SCORE_FILE=ROOT/'content'/'exam-scores.json'
SCORES=json.loads(SCORE_FILE.read_text(encoding='utf8')) if SCORE_FILE.exists() else {}
def score(n,y,no,kind):
    if f'{n}-{y}' in SCORES:return SCORES[f'{n}-{y}'][no-1]
    if y<2008:return 5 if kind in ('choice','judge','fill') else 10
    if y>=2021:return 5 if no<=16 else 10 if no==17 else 12
    return 4 if no<=14 else 10 if no<=19 else 11
def chunks(n,y,pages):
    result=[]
    cur=None
    typ=''
    variant=''
    for j,L in pages.items():
        j=int(j)
        if any(t[2].startswith('绝密★') for t in L):
            cur=None
            continue
        intro=any('全国硕士研究生招生考试' in r[2] for r in L)
        if intro:
            cur=None
            if y<1997 and n==1:variant='Ⅱ' if any('II 卷' in r[2] for r in L) else 'Ⅰ'
        for ii,row in enumerate(L):
            m=getmark(n,y,j,row)
            if m and m[0]=='s':
                if not(cur and stage=='q'):m=None
                else:m=('a','')
            if m:
                mark,label=m
                if mark=='h':
                    cur=None
                    typ=next(code for key,code in [('选择','choice'),('填空','fill'),('解答','written'),('判断','judge')] if key in label)
                    # 1987 starts with judgments. In 1988 each booklet has both
                    # fill-ins and judgments, so only the first section signals a new booklet.
                    if n==3 and y<1997 and typ==('judge' if y==1987 else 'fill'):
                        variant='Ⅴ' if variant else 'Ⅳ'
                elif mark=='q':
                    if cur is not None and stage!='a':raise ValueError(('no answer',n,y,j,ii,cur['label'],label))
                    no=len(result)+1
                    assert typ
                    cur=dict(id=f'p{n}-{y}-{no:02d}',track=n,year=y,no=no,label=label,variant=variant,kind=typ,points=score(n,y,no,typ),q={},a={})
                    result.append(cur)
                    stage='q'
                elif mark=='a':
                    assert cur is not None and stage=='q',(n,y,j,ii,row,cur and cur['label'])
                    stage='a'
            if cur:cur[stage].setdefault(j,[]).append(ii)
    if y>=2009:
        assert [z['label'] for z in result]==[str(i) for i in range(1,23 if y>=2021 else 24)],(n,y,[z['label'] for z in result])
        assert sum(q['points'] for q in result)==150
    for q in result:
        def text(part):
            return clean(''.join(pages[str(j)][idx][2] for j,ids in q[part].items() for idx in ids))
        question=text('q')
        answer=text('a')
        assert answer and question,(n,y,q['no'])
        q['index']=question
        q['reason']=answer
        if q['kind']=='choice':
            match=re.match('【答案】[（(]?([ABCD])',answer)
            if match:q['answer']=match[1]
    return result

def titles(n):
    filename=CACHE/f'titles-{n}.json'
    if filename.exists():return json.loads(filename.read_text(encoding='utf8'))
    with zipfile.ZipFile(RAW/f'Math{n}-Past-Exams-20261108.apkg') as z:
        c=sqlite3.connect(':memory:')
        c.deserialize(z.read('collection.anki2'))
        c.execute('pragma trusted_schema=OFF')
        c.execute('pragma query_only=ON')
        rows=[[f.split('\x1f')[0],tags] for f,tags in c.execute('SELECT flds,tags FROM notes WHERE mid=674849506')]
        c.close()
    write(filename,rows)
    return rows

def build_index(n,latest):
    allq=[]
    t=titles(n) if not latest else []
    for year,pages in scan(n,latest).items():
        y=int(year)
        result=chunks(n,y,pages)
        if y<2027:
            expected=collections.Counter(tag.split()[2] for title,tag in t if title.startswith(year))
            kinds=dict(choice='single_choice',fill='fill_blank',written='free_response',judge='true_false')
            got=collections.Counter(kinds[q['kind']] for q in result)
            assert expected==got,(n,y,expected,got)
        missing=[(q['no'],q['reason'][:22]) for q in result if q['kind']=='choice' and not q.get('answer')]
        if missing: print('card',n,y,missing)
        allq+=result
    print('built',n,latest,len(allq),'choice',sum('answer' in q for q in allq),flush=True)
    write(CACHE/f'index-{n}-{int(latest)}.json',allq)
    return allq
if __name__=='__main__' and 'index' in sys.argv:
    for n in [2,1,3]:
        for latest in (True,False):build_index(n,latest)

# A crop is always a direct page render. Choose a horizontal white band between
# successive blocks, then retain all occupied rows, including diagrams and continuation pages.
SCALE=3.5
X0,X1,Y0,Y1=49,546,58,793
def cut(ink,prev,nxt,log):
    maxp=max(a[1] for a in prev)
    minn=min(a[1] for a in nxt)
    approx=round(((maxp+minn-6)*.5-Y0)*SCALE)
    low=max(0,round((maxp-Y0-1)*SCALE))
    high=min(len(ink)-1,round((minn-Y0-4)*SCALE))
    blank=np.flatnonzero(~ink)
    runs=np.split(blank,np.where(np.diff(blank)>1)[0]+1)
    eligible=[(int(arr[0]),int(arr[-1])) for arr in runs if len(arr)>0 and arr[-1]>=low and arr[0]<=high]
    if not eligible:
        eligible=[(int(arr[0]),int(arr[-1])) for arr in runs if len(arr) and arr[-1]>=low-SCALE*8 and arr[0]<=high+SCALE*8]
        log.append(['narrow',maxp,minn])
    if not eligible:raise RuntimeError(('cannot split',maxp,minn,prev[-1],nxt[0]))
    a,b=max(eligible,key=lambda r:min(r[1]-r[0],50)-abs((r[1]+r[0])/2-approx)*.95)
    if b-a<4:log.append(['gap',a,b,maxp,minn])
    return (a+b)//2
def render(n,latest,check=False):
    d=pdf(n,latest)
    years=scan(n,latest)
    qlist=json.loads((CACHE/f'index-{n}-{int(latest)}.json').read_text(encoding='utf8'))
    bypage=collections.defaultdict(dict)
    audit=[]
    flags=[]
    dest=OUT/str(n)
    dest.mkdir(parents=True,exist_ok=True)
    byid={q['id']:q for q in qlist}
    for q in qlist:
        for kind in ['q','a']:
            for j,ids in q[kind].items():
                for i in ids:
                    assert i not in bypage[j]
                    bypage[j][i]=(q['id'],kind)
            q[kind]=[]
    for year,pages in years.items():
        for j,rows in pages.items():
            if j not in bypage:continue
            p=d[int(j)]
            pix=p.get_pixmap(matrix=fitz.Matrix(SCALE,SCALE),clip=fitz.Rect(X0,Y0,X1,Y1),alpha=False,colorspace=fitz.csRGB)
            raw=np.frombuffer(pix.samples,dtype=np.uint8).reshape((pix.height,pix.width,3))
            ink=np.min(raw[:,:,1],axis=1)<232
            parts=[]
            for i,row in enumerate(rows):
                who=bypage[j].get(i)
                if not parts or parts[-1][0]!=who:parts.append((who,[]))
                parts[-1][1].append(row)
            if ink[0] or ink[-1]:flags.append([year,j,'outer'])
            bounds=[0]
            for (_,before),(who,after) in zip(parts,parts[1:]):
                log=[]
                try:bounds.append(cut(ink,before,after,log))
                except Exception as e:
                    print('cut failed',n,year,int(j)+1,who,repr(e),flush=True)
                    raise
                if log:flags.append([year,j,who,log])
            bounds.append(len(ink))
            assert bounds==sorted(bounds)
            for (who,section),start,end in zip(parts,bounds,bounds[1:]):
                if not who:continue
                id,kind=who
                fg=np.flatnonzero(ink[start:end])
                if not len(fg):raise RuntimeError(('empty',id,kind,j))
                if fg[0]==0 or fg[-1]==end-start-1:flags.append([year,j,who,'edge'])
                top=max(start,int(fg[0])+start-14)
                bottom=min(end,int(fg[-1])+start+15)
                area=raw[top:bottom]
                if np.min(area[:,:4,1])<210 or np.min(area[:,-4:,1])<210:flags.append([year,j,who,'wide'])
                q=byid[id]
                key=f'{id}-{kind}{len(q[kind])}'
                file=dest/(key+'.webp')
                if check:
                    with Image.open(file) as im:
                        assert im.width==area.shape[1] and im.height==area.shape[0],key
                        assert np.array_equal(np.asarray(im.convert('RGB')),area),key
                else:
                    img=Image.fromarray(area)
                    img.save(file,format='WEBP',lossless=True,quality=40,method=2)
                info=[int(j)+1,area.shape[0],area.shape[1]]
                q[kind].append(info)
                audit.append([key,*info,top,bottom,hashlib.sha256(area.tobytes()).hexdigest()])
    for q in qlist:
        assert q['q'] and q['a']
    if not check:
        write(CACHE/f'rendered-{n}-{int(latest)}.json',qlist)
        write(CACHE/f'crops-{n}-{int(latest)}.json',dict(audit=audit,flags=flags))
    print(n,latest,len(qlist),'items',len(audit),'crops','flags',len(flags),flags[:3],flush=True)
def render_both(n):
    for latest in (True,False):render(n,latest,'verify' in sys.argv)
if __name__=='__main__' and ('render' in sys.argv or 'verify' in sys.argv):
    with concurrent.futures.ProcessPoolExecutor(max_workers=3) as pool:
        list(pool.map(render_both,[2,1,3]))
