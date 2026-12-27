"""Download the public study packages for a private local import. Never execute a template or extract arbitrary paths."""
from pathlib import Path
import hashlib, json, time, concurrent.futures
import requests

ROOT=Path(__file__).resolve().parents[1]
RAW=ROOT/'.local'/'sources'
REPO='CHNragdoll/anki-pipeline'
SETS={'math-exams':[f'{pattern.format(n)}' for n in [2,1,3] for pattern in (
    '2027-math{}-syllabus.pdf','Math{}-Past-Exams-20261108.apkg','all-math{}-solutions-20261108.pdf')],
    'exams-2027':['2027-math-politics-english.zip','2027-math-errata.pdf']}

def fingerprints():
    data=json.loads((ROOT/'content/annual-sources.json').read_text('utf-8'))
    assert set(data)=={n for names in SETS.values() for n in names}
    return data

def verify():
    for name,(size,digest) in fingerprints().items():
        path=RAW/name
        if not path.is_file() or path.stat().st_size!=size or 'sha256:'+hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
            raise ValueError('核对来源和版本 '+name)
    print('11 source files verified')

def fetch(item):
    target=RAW/item['name']
    size,digest=item['size'],item['digest']
    def valid(path):
        if not path.is_file() or path.stat().st_size!=size: return False
        return 'sha256:'+hashlib.sha256(path.read_bytes()).hexdigest()==digest
    if valid(target):
        print(target.name,'OK',flush=True)
        return
    temp=target.with_suffix(target.suffix+'.partial')
    for k in range(5):
        try:
            url=item['browser_download_url'] if k%2==0 else item['url']
            with requests.get(url,headers={'Accept':'application/octet-stream'},timeout=(16,90),stream=True) as r:
                r.raise_for_status()
                with temp.open('wb') as f:
                    for data in r.iter_content(262144):
                        f.write(data)
                        if f.tell()>size: raise ValueError('size')
            if not valid(temp):raise ValueError('digest')
            temp.replace(target)
            print(target.name,'verified',size,flush=True)
            return
        except Exception as e:
            print(target.name,k,type(e).__name__,getattr(getattr(e,'response',None),'status_code',None),flush=True)
            time.sleep(k+1)
    raise RuntimeError(target.name)

def main():
    RAW.mkdir(parents=True,exist_ok=True)
    assets=[]
    locked=fingerprints()
    for tag,names in SETS.items():
        r=requests.get(f'https://api.github.com/repos/{REPO}/releases/tags/{tag}',timeout=30)
        r.raise_for_status()
        bank={a['name']:a for a in r.json()['assets']}
        for name in names:
            v=bank[name]
            if [v['size'],v['digest']]!=locked[name]:raise ValueError('资料已更新，请先另行核对版本 '+name)
            assets.append({key:v[key] for key in ('name','size','digest','url','browser_download_url','updated_at')})
    (RAW/'index.json').write_text(json.dumps(assets,indent=2),encoding='utf-8')
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch,assets))

    verify()
if __name__=='__main__':
    import sys
    if '--verify' in sys.argv:verify()
    else:main()
