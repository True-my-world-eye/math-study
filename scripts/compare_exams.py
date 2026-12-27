"""Cross-check only the score, subject and letter key against public preview pages."""
import requests,time
from bs4 import BeautifulSoup
from annual import *
def get(n,y):
    path=CACHE/f'compare-{n}-{y}.json'
    if path.exists():return json.loads(path.read_text(encoding='utf8'))
    url=f'https://www.shuatigo.com/exams/math{n}/years/{y}/preview'
    time.sleep(1.4)
    r=requests.get(url,timeout=(8,30))
    r.raise_for_status()
    soup=BeautifulSoup(r.content,'lxml')
    items=[]
    for q in soup.select('article.exam-preview-question'):
        def take(css):
            node=q.select_one('.exam-preview-'+css)
            return node.get_text(strip=True) if node else ''
        a=re.search('参考答案[：:]([ABCD])',take('answer'))
        items.append([int(take('question-number')),take('subject'),int(take('score').replace('分','').strip()),a[1] if a else ''])
    if items:write(path,items)
    return items
if __name__=='__main__':
    for n in [2,1,3]:
        local=json.loads((CACHE/f'index-{n}-0.json').read_text(encoding='utf8'))
        for y in range(2026,1996,-1):
            try:
                ref=get(n,y)
                own=[q for q in local if q['year']==y]
                issues=[]
                if len(ref)!=len(own):print('rows',n,y,len(ref),len(own),flush=True);continue
                for q,(i,sub,score,key) in zip(own,ref):
                    if i!=q['no'] or SCORES[f'{n}-{y}'][q['no']-1]!=score or q.get('answer','')!=key:
                        issues.append((i,q['no'],q['points'],score,q.get('answer',''),key))
                print(n,y,len(own),issues or 'match',flush=True)
            except Exception as e:print('skip',n,y,type(e).__name__,flush=True)
