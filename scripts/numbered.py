"""Locate the printed number boxes in the matching 2027 math II calculus booklet.

Coordinates (in ten-thousandths of the page) and recommendations go into the
private book catalog only. Recheck the separate sources for any other edition.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2
import numpy as np

DRILL='eac3e77625fbb10d6b2e9f2435acd9a13b0b1c7480d9d779f65c34fb2115968c'
# First item of each chapter, for blanks and choices respectively.
FIRST=[1,30,62,70,88,128,140,164,189,211,254,291,315,323,366,380,404,438]
# PDF page in 基础篇, followed by the matching 数学二 row of printed item numbers.
REFERENCES=[
    [61,3,4,7,10,18,19,25,220,222,225,229,233,236],
    [78,34,36,40,42,46,48,254,256,258,263,276,278],
    [93,62,63,64,66,291,292,294,298,300,303],
    [109,72,73,74,75,83,84,317,319,320],
    [130,88,91,94,100,102,107,122,323,325,327,328,336,339,344],
    [137,128,133,134,139,367,369,372,378,379],
    [153,140,142,145,148,154,158,380,382,384,387,396,397],
    [173,164,169,173,174,185,188,404,407,409,412,413,434],
    [180,189,192,198,200,206,440,442,449,453,459],
]

def markers(folder: Path, page: int, *, min_y=.067):
    img=cv2.imdecode(np.fromfile(folder/f'{page}.webp',np.uint8),cv2.IMREAD_COLOR)
    h,w=img.shape[:2]
    sat=cv2.cvtColor(img[:,:int(w*.34)],cv2.COLOR_BGR2HSV)[:,:,1]
    matches=[]
    step=max(1,int(w*.002))
    kernel=np.ones((step,step),np.uint8)
    for threshold in (42,24,70,100):
        strip=cv2.morphologyEx(np.uint8(sat>=threshold),cv2.MORPH_OPEN,kernel)
        for c in cv2.findContours(strip,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]:
            x,y,d,r=cv2.boundingRect(c)
            if not (.04<x/w<.26 and .052<d/w<.07 and .017<r/h<.03 and min_y<y/h<.925): continue
            if cv2.contourArea(c)<.65*d*r or any(abs(q[2]-y/h*10000)<120 for q in matches): continue
            # The blue 评注 rubric at the bottom has the same dimensions as a number.
            if folder.name=='drill' and page==209 and y/h>.8: continue
            matches.append([page,round(x/w*10000),round(y/h*10000)])
    return sorted(matches,key=lambda q:q[2])

def prepare(folder: Path, books):
    drill=next(b for b in books if b['id']=='drill')
    if drill['hash']!=DRILL: return
    cv2.setNumThreads(1)
    def scan(p):
        return markers(folder/'drill',p)
    with ThreadPoolExecutor(4) as pool:
        q=[v for page in pool.map(scan,range(16,168)) for v in page]
        a=[v for page in pool.map(scan,range(170,346)) for v in page]
    if not len(q)==len(a)==460: raise ValueError(f'Check the printed question and answer markers: {len(q)}, {len(a)}')
    assert [q[n-1][0] for n in FIRST]==[16,26,36,39,45,58,62,69,77,85,99,112,119,122,136,141,149,160]
    assert [a[n-1][0] for n in FIRST]==[170,181,191,194,201,216,221,230,241,248,263,277,285,288,305,310,319,334]
    for i,(_, *items) in enumerate(REFERENCES):
        assert all(sum(v<=n for v in FIRST)%9==(i+1)%9 for n in items)
    wu=next(b for b in books if b['id']=='wu27')
    refs=REFERENCES if wu['hash'].startswith('9da79a7ab9') else []
    drill['guide']=dict(first=FIRST,refs=refs,positions=[u+v for u,v in zip(q,a)])
    print('checked',len(q),'question starts and',len(a),'answer starts,',sum(len(r)-1 for r in refs),'links')
