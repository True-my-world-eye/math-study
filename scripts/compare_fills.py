"""Cache just the short, independent answer label used for manual cross-checks.
This is an optional audit. Nothing scraped here is used as a scoring key.
"""
import json, re, time
import requests
from bs4 import BeautifulSoup
from annual import CACHE, write

ROOT_URL='https://www.shuatigo.com/exams/math{}/years/{}/preview'

def answer_tag(article):
    box=article.select_one('.exam-preview-answer-body')
    if not box:
        return ''
    p=box.select_one('p')
    if not p:
        return ''
    # Only retain the label at the start of a reference solution, never prose or a derivation.
    for node in p.select('.katex'):
        a=node.select_one('annotation')
        node.replace_with(a.get_text().strip() if a else '')
    s=p.get_text().strip()
    s=re.sub(r'^\s*[【（(]?(?:参考)?答案[】）)。：:\s]*','',s).strip().rstrip('。.')
    if re.search(r'[\u4e00-\u9fff]',s) or len(s)>100:
        return ''
    return s

def audit():
    for n in [2,1,3]:
        local=json.loads((CACHE/f'index-{n}-0.json').read_text('utf8'))
        for y in range(2026,1996,-1):
            target=CACHE/f'fill-compare-{n}-{y}.json'
            if target.exists():
                continue
            try:
                time.sleep(1.55)
                r=requests.get(ROOT_URL.format(n,y),timeout=(8,25))
                if r.status_code in (403,429):
                    print('pause',r.status_code,flush=True)
                    return
                r.raise_for_status()
                items=BeautifulSoup(r.content,'lxml').select('article.exam-preview-question')
                wanted=[a for a in local if a['year']==y]
                assert len(items)==len(wanted)
                labels={}
                for a,item in zip(wanted,items):
                    if a['kind']!='fill':
                        continue
                    assert int(item.select_one('.exam-preview-question-number').get_text(strip=True))==a['no']
                    labels[a['id']]=answer_tag(item)
                write(target,labels)
                print(n,y,sum(bool(s) for s in labels.values()),len(labels),flush=True)
            except Exception as e:
                print('unavailable',n,y,type(e).__name__,flush=True)

if __name__=='__main__':
    audit()
