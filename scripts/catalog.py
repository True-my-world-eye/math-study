"""Join the private scan index with the independent topic index, score table and errata.
The flattened question text is search input only. The rendered page is the reading copy.
"""
from annual import ROOT, CACHE, OUT, chunks, titles, scan, score, write
import json, collections, re, unicodedata, csv, hashlib, sys

def read(f):
    return json.loads(f.read_text(encoding='utf8'))
def lookup(s):
    text=re.sub(r'^.*?\.([（\(]本题[^）\)]*[）\)])?', '',s,count=1)
    return re.sub(r'[\ue000-\uf8ff\u0000-\u001f\ufffd]','',unicodedata.normalize('NFKC',text))
def group(s,default):
    # Never group on an empty formula or purely mathematical punctuation.
    k=re.sub(r'[，,．.。 :：；;。]+','',s)
    return k if len(k)>10 else default

def numeric_fills():
    keys={}
    for line in (ROOT/'content/annual-values.txt').read_text('utf8').splitlines():
        uid,value=line.split()
        assert uid not in keys and re.fullmatch(r'p[123]-\d{4}-\d{2}',uid),uid
        assert re.fullmatch(r'[a-z0-9*/^()+.\-]+',value),uid
        keys[uid]=value
    assert len(keys)==441
    return keys

def build():
    from fetch_exams import verify
    verify()
    if '--require-comparison' in sys.argv:
        for n in (1,2,3):
            for y in range(1997,2027):
                file=CACHE/f'compare-{n}-{y}.json'
                if not file.is_file() or not read(file):raise ValueError('Missing comparison data: '+file.name)
    topics={x['id']:x for x in read(ROOT/'.generated/library.json')['topics']}
    params=read(ROOT/'.generated/annual-params.json')
    index=read(ROOT/'content/annual-topics.json')
    related=read(ROOT/'content/annual-links.json')
    notes=read(ROOT/'content/annual-notes.json')
    manual={'p3-1993-09','p3-2002-07'}
    debated=manual|{'p3-1996-39','p2-1988-03'}
    values=numeric_fills()
    used=set()
    allrows=[]
    outputs=[]
    duplicates=marked=0
    total=images=letters=disputed=0
    labels={'高等数学':'c','微积分':'c','线性代数':'l','概率论与数理统计':'p'}
    for n in [1,2,3]:
        data=[]
        buckets=collections.defaultdict(list)
        for latest in [0,1]:
            rendered=read(CACHE/f'rendered-{n}-{latest}.json')
            pages=scan(n,latest)
            for z in rendered:
                buckets[z['year']].append(z)
            for year,p in pages.items():
                y=int(year)
                fresh=chunks(n,y,p)
                assert len(fresh)==len(buckets[y])
                for x,z in zip(fresh,buckets[y]):
                    for k in ['id','label','kind','index','reason']:
                        assert x[k]==z[k],(z['id'],k)
                    z['variant']=x['variant']
                    assert all([j+1 for j in x[key]]==[v[0] for v in z[key]] for key in ['q','a']),z['id']
        assert sorted(buckets)==list(range(1987,2028))
        groups={}
        for y,qs in sorted(buckets.items()):
            ids=index[f'{n}-{y}']
            assert len(ids)==len(qs),(n,y)
            if n==3 and y<1997:
                variants=collections.Counter(q['variant']for q in qs)
                for name,v in [('IV','Ⅳ'),('V','Ⅴ')]:
                    assert variants[v]==sum(title.startswith(f'{y} · 试卷{name} ·') for title,tags in titles(3)),(y,v)
            checkfile=CACHE/f'compare-{n}-{y}.json'
            ref=read(checkfile) if 1997<=y<=2026 and checkfile.is_file() else []
            if ref:assert len(ref)==len(qs)
            points=0
            outside=0
            for z,slug in zip(qs,ids):
                number=z['no']
                kind=z['kind']
                id=z['id']
                assert id not in used
                used.add(id)
                t=topics[slug]
                score_value=score(n,y,number,kind)
                points+=score_value
                if ref:
                    pos,source,pts,letter=ref[number-1]
                    assert pos==number and labels[source]==t['chapter'][0] and pts==score_value,(id,ref[number-1])
                    if kind=='choice':
                        letters+=1
                        if letter!=z.get('answer',''):
                            assert id in notes,(id,letter)
                            disputed+=1
                s=lookup(z['index'])
                p={k:z[k] for k in ['track','year','no','label','variant','q','a']}
                p.update(text=s,tag=t['title'])
                # Old compilations omit most values. Keep run weights stable and show
                # printed marks separately, without inferring missing section totals.
                value=re.match(r'^[^.]+[.]（本题[^）]*?满分(\d+)分）',z['index'])
                if value:
                    assert kind=='written' and 0<int(value[1])<20,id
                    if y<1997:
                        p['printedPoints']=int(value[1])
                        marked+=1
                    else:assert int(value[1])==score_value,id
                if id in related:
                    links=related[id]
                    assert links and isinstance(links,list) and len(set([slug]+links))==len(links)+1,id
                    assert all(str(n) in topics[k]['scope'] and topics[k]['chapter'][0]==t['chapter'][0] for k in links),id
                    p['related']=links
                if id in debated:p['debated']=True
                sig=group(s,id)
                if sig in groups:
                    p['group']=groups[sig]
                    duplicates+=1
                else:groups[sig]=id
                if '超纲' in z['index'] or '超纲' in z['reason'] or str(n) not in t['scope']:
                    p['outside']=True
                    outside+=1
                if id in notes:p['correction']=notes[id]
                row=dict(id=id,topic=slug,chapter=t['chapter'],scope=str(n),kind=kind,points=score_value,prompt='',steps=[],paper=p)
                if id in params:row['replay']=params[id]
                if id in values:
                    assert kind=='fill' and id not in debated,id
                    row['answer']=values.pop(id)
                if kind=='judge':
                    row['answer']={'√':'A','×':'B'}[z['reason'][4]]
                    row['options']=['正确','错误']
                if kind=='choice' and id not in manual:
                    assert z.get('answer') in list('ABCD'),id
                    row['answer']=z['answer']
                stamp=hashlib.sha256()
                for part in ['q','a']:
                    assert p[part]
                    for i,(page,h,w) in enumerate(p[part]):
                        assert page>0 and w>0 and h>0
                        image=OUT/str(n)/f'{id}-{part}{i}.webp'
                        assert image.stat().st_size>0
                        if part=='q':stamp.update(image.read_bytes())
                        images+=1
                p['stemVersion']=stamp.hexdigest()[:24]
                data.append(row)
            if y>=1997:assert points==(100 if y<2003 else 150),(n,y,points)
            count=collections.Counter(q['kind'] for q in qs)
            allrows.append([n,y,'回忆整理' if y==2027 else '早年选题' if y<1997 else '真题整理',len(qs),count['choice'],count['fill'],count['written'],count['judge'],points if y>=1997 else '',outside])
        total+=len(data)
        outputs.append((OUT/f'{n}.json',data))
        print(n,len(data),'questions',sum('answer' in q for q in data),'objective keys')
    assert marked==80,marked
    print('Early printed point values',marked)
    assert not values,values
    assert set(params)<=used
    assert set(notes)<=used
    assert debated<=set(notes)
    assert set(related)<=used
    print(len(related),'items with secondary topics;',len(notes),'reading notes')
    assert total==3130 and images==7389 and len(allrows)==123
    if letters!=702:
        print('Secondary review incomplete. Run compare_exams.py to check all 702 choices.')
        if '--require-comparison' in sys.argv:raise ValueError('Missing comparison data')
    for path,data in outputs:write(path,data)
    with (ROOT/'content/annual-audit.csv').open('w',newline='',encoding='utf-8-sig') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(['数学','年份','类型','题数','单选','填空','解答','判断','原卷分值合计','含旧纲提示'])
        w.writerows(allrows)
    print(total,images,'segments;',duplicates,'duplicates within a track;',letters,'keys checked,',disputed,'version differences')
if __name__=='__main__':build()
