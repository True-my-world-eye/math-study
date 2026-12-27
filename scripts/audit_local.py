"""Read-only verification of the complete local edition. Does not access the network."""
import argparse
import collections
import hashlib
import json
from pathlib import Path
import re

from fetch_exams import verify, ROOT
import exercise_index as drills
from shelf_index import NEW_COUNTS, OLD_IDS, build_catalog, text_row, AD

LIB = ROOT / '.local/site'
PROOF = ROOT / '.local/audit'

def load(path):
    return json.loads(path.read_text(encoding='utf-8'))

def sha(data):
    return hashlib.sha256(data).hexdigest()

def check_papers():
    all_q = set()
    flags = load(ROOT/'content/annual-exceptions.json')
    assert set(flags)=={'outside','debated'}
    flagged = set(flags['outside']+flags['debated'])
    pairs = {}
    joined = collections.defaultdict(set)
    counts = collections.Counter()
    for n, expected in ((1,1124),(2,893),(3,1113)):
        qs = load(LIB / f'papers/{n}.json')
        assert len(qs) == expected
        assert set(q['paper']['year'] for q in qs) == set(range(1987,2028))
        guides=load(LIB/f'papers/{n}/guide.json')
        assert set(guides)=={q['id'] for q in qs}
        assert guides==load(ROOT/f'.generated/coaching-{n}.json')
        printed = {q['id']:int(m[1]) for q in load(PROOF/f'index-{n}-0.json')
                   if q['year']<1997 and (m:=re.search(r'满分(\d+)分）',q['index']))}
        matched = {}
        crops = {}
        for series in (0,1):
            proof = load(PROOF / f'crops-{n}-{series}.json')
            assert not proof['flags'], proof['flags'][:3]
            for key, page, h, w, top, bottom, digest in proof['audit']:
                assert key not in crops and h == bottom-top and len(digest) == 64
                crops[key] = [page,h,w]
        for q in qs:
            p = q['paper']
            ident = q['id']
            assert ident == f"p{n}-{p['year']}-{p['no']:02d}" and ident not in all_q
            assert p['track'] == n
            for flag,ids in flags.items():
                assert bool(p.get(flag))==(ident in ids),(ident,flag)
            assert p.get('printedPoints')==printed.get(ident),ident
            counts['printed']+=int('printedPoints' in p)
            all_q.add(ident)
            data=guides[ident]
            assert data['version']==p['stemVersion']
            assert data['topic']==q['topic'] and data['points']==q['points']
            assert data['answer']==q.get('answer','-') and data['kind']==q['kind']
            g=data['guide']
            for pair in g.get('comparisons',[]):
                cases = [k for c in pair['parts'] for k in c['keys']]
                assert cases==list(pair['versions']) and ident in cases
                assert pair['versions'][ident]==data['version']
                assert pairs.setdefault(pair['id'],pair)==pair
                joined[pair['id']].add(ident)
                assert bool(pair.get('extended'))==bool(flagged.intersection(cases))
            assert matched.setdefault(g['cue'],ident)==p.get('group',ident),ident
            counts['duplicates']+=int('group' in p)
            assert g['cue'] and g['setup'] and g['verify'] and len(g['transfer'])==2 and len(g['steps'])>=2
            if 'stem' in g:
                reading=g['stem']
                counts['reading']+=1
                assert reading['paragraphs'] and all(reading['paragraphs'])
                assert len(reading.get('options',[]))==(4 if q['kind']=='choice' else 0)
                assert bool(reading.get('illustration'))==bool(reading.get('crops'))
                if reading.get('illustration'):
                    counts['illustrated']+=1
                    if reading.get('options')==['图 '+s for s in 'ABCD']:
                        assert len(reading['crops'])>=4
                    for i,x,y,w,h in reading['crops']:
                        assert i>=0 and min(x,y)>=0 and min(w,h)>0
                        assert x+w<=p['q'][i][2] and y+h<=p['q'][i][1]
                        counts['details']+=1
            if q['kind']=='written':
                assert sum(s['points'] for s in g['steps'])==q['points']
            if q['kind']=='choice':
                assert set(g['options'])==set('ABCD')
            counts['recall' if p['year']==2027 else 'earlier'] += 1
            counts['manual'] += int(bool(p.get('debated')))
            counts['notes'] += int(bool(p.get('correction')))
            counts['numeric'] += int(q['kind']=='fill' and 'answer' in q)
            counts['auto'] += int('answer' in q)
            if p.get('debated'):
                assert p.get('correction') and 'answer' not in q
            stamp = hashlib.sha256()
            for part in ('q','a'):
                assert p[part]
                for i,shape in enumerate(p[part]):
                    name = f'{ident}-{part}{i}'
                    assert crops.pop(name) == shape, name
                    counts['images'] += 1
                    if part == 'q':
                        stamp.update((LIB/f'papers/{n}/{name}.webp').read_bytes())
            assert p['stemVersion'] == stamp.hexdigest()[:24]
        assert not crops
    assert flagged<=all_q
    for name,keys in joined.items():
        assert keys==set(pairs[name]['versions']),name
    print('Comparisons',len(joined),'questions',len(set().union(*joined.values())))
    assert counts['reading']==(len(all_q) if (ROOT/'.local/reading').exists() else 0)
    print('Annual',len(all_q),dict(counts))
    assert counts['numeric'] == 441 and counts['images'] == 7389 and counts['recall'] == 66
    assert counts['printed']==80
    assert counts['earlier'] == 3064 and counts['manual'] == 4

def check_books(source):
    books = load(LIB/'books/catalog.json')
    pages = load(LIB/'books/text.json')
    assert len(books)==21 and len(pages)==5530
    expect = {b['id']:b['count'] for b in books}
    assert expect == {'wu27':235,'select':115,'drill':347,'wu26':308,**NEW_COUNTS,**drills.COUNTS}
    source_table=[(None,b['id'],b['count'],b['hash']) for b in books if b['id'] in NEW_COUNTS]
    assert books[4:15]==build_catalog(source_table)
    added=[(None,b['id'],b['count'],b['hash']) for b in books if b['id'] in drills.COUNTS]
    assert books[15:]==drills.build_catalog(added,next(b for b in books if b['id']=='drill'))
    for k,v in drills.reading_windows(books).items():
        assert load(LIB/'books'/k/'windows.json')==v
    print('660: 3 x 660 problem/solution pairs')
    if source:
        from books import inventory
        current = inventory(source)
        for (_,book),target in zip(current,books):
            assert all(target[k]==v for k,v in book.items()),book['id']
    indexes = [(b['id'],j) for b in books for j in range(1,b['count']+1)]
    assert [tuple(x[:2]) for x in pages] == indexes
    for k,p,s in pages:
        if k in OLD_IDS:
            assert s.strip()
        else:
            assert s==(text_row(k,p,drills.RANGES) if k in drills.COUNTS else text_row(k,p))
            assert not AD.search(s),(k,p)
    clip_check(books)
    guide = next(b for b in books if b['id']=='drill')['guide']
    assert len(guide['positions'])==460
    assert len({n for row in guide['refs'] for n in row[1:]})==101
    assert all(len(q)==6 and 16<=q[0]<=167 and 170<=q[3]<=345 for q in guide['positions'])
    print('Textbooks',len(books),'indexed pages',len(pages),'characters',sum(len(row[2]) for row in pages))

def clip_check(books):
    sizes={b['id']:b['count'] for b in books}
    from PIL import Image
    from functools import lru_cache
    @lru_cache(maxsize=8)
    def size(k,p):
        with Image.open(LIB/'books'/k/f'{p}.webp') as im:return im.size
    total=parts=0
    for b in books:
        key=b['id']
        if not re.fullmatch('z[123][qa]',key):continue
        slices=load(LIB/'books'/key/'windows.json')
        assert b['hash']==slices['hash']
        answer=key.endswith('a')
        off=3 if answer else 0
        groups=next(r['shelf']['sets'] for r in books if r['id']==key[:2]+'q')
        table=slices['clips']
        assert table.keys()=={s['id'] for s in groups}
        for s in groups:
            for row,clips in zip(s['items'],table[s['id']],strict=True):
                page,x,y=row[off:off+3]
                assert 0<len(clips)<9 and clips[0][0]==page
                prev=page-1
                for p,x0,y0,x1,y1,w,h,*step in clips:
                    assert prev<p<=s['answerTo' if answer else 'toPage']<=sizes[key]
                    assert (w,h)==size(key,p)
                    assert 0<=x0<x1<=w and 0<=y0<y1<=h
                    if p==page:
                        assert x0-18<=w*x/10000<=x1 and y0-10<=h*y/10000<=y1
                    if step:
                        m,l,u,n,d,e=step
                        assert x0<=m<=x1 and x0<=n<=x1 and y0<=l<=d<=y1 and y0<=u<=e<=y1
                    prev=p
                    parts+=1
                total+=1
    assert total==6814
    print('Workbooks',total//2,'pairs',parts,'snippets')

def check_manifests():
    unique = {}
    for folder,expected in [('papers',{'1','2','3'}),('books',OLD_IDS|set(NEW_COUNTS)|set(drills.COUNTS))]:
        groups = load(LIB/folder/'offline.json')
        assert {g['id'] for g in groups} == expected
        for g in groups:
            entries = g['files']
            assert g['version'] == sha(json.dumps(entries,separators=(',',':')).encode())[:16]
            assert len({a[0] for a in entries})==len(entries)
            assert g['bytes']==sum(row[1] for row in entries)
            for url,size,digest in entries:
                assert re.fullmatch(r'/local/'+folder+r'/[a-z0-9/-]+\.(?:json|webp)',url)
                rel = url.removeprefix('/local/')
                assert unique.setdefault(rel,(size,digest))==(size,digest)
        site = {p.relative_to(LIB).as_posix() for p in (LIB/folder).rglob('*') if p.is_file() and p.name!='offline.json'}
        assert site=={s for s in unique if s.startswith(folder+'/')}
    base=LIB.resolve()
    parents=set()
    for rel,(size,digest) in unique.items():
        file=base/rel
        if file.parent not in parents:
            assert file.parent.resolve()==file.parent
            parents.add(file.parent)
        assert not file.is_symlink() and file.stat().st_size==size and sha(file.read_bytes())==digest,rel
    print('Offline assets',len(unique),'unique files',sum(v[0] for v in unique.values()),'bytes')

if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Please run without -O')
    parser=argparse.ArgumentParser()
    parser.add_argument('--source',type=Path)
    args=parser.parse_args()
    verify()
    check_papers()
    check_books(args.source)
    check_manifests()
