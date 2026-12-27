"""Compute viewports into the original pages. No new images or PDF copies are produced."""
from functools import lru_cache
import numpy as np
from books import ROOT, OCR
from book_pages import anchors

DATA=ROOT/'.local'/'bands'

def runs(test):
    edges=np.flatnonzero(np.diff(test.astype('i1'),prepend=0,append=0))
    return edges.reshape((-1,2)).tolist()

class Page:
    def __init__(self,key,p):
        with np.load(DATA/key/f'{p}.npz',allow_pickle=False) as data:
            self.h=int(data['h'])
            self.w=int(data['w'])
            self.data=data['counts']
        self.p=p
        self.unit=self.w//100
        self.density=self.data[:,2:99].sum(axis=1)
        self.gaps=runs(self.density<=5)
        self.top=self.header_end(key)
        self.bottom=self.footer_start()
        self.bottom=max(self.bottom,int(.956*self.h))

    def header_end(self,key):
        # Answers have two layouts with different top margins; use the running rule itself.
        row=self.density
        strong=np.nonzero(row[:int(.119*self.h)]>206)[0]
        if len(strong):
            h=int(strong[0])
            for a,b in self.gaps:
                if 42<=a-h<=117 and b-a>=17:
                    return a+min((b-a)//2,17)
        return int(self.h*(.078 if key.endswith('a') else .105))

    def footer_start(self):
        # Isolate the small folio number from mathematical lines reaching the bottom.
        for a,b in reversed(self.gaps):
            if b<.845*self.h:break
            if b<.951*self.h or b-a<9 or b==self.h:continue
            tmp=self.data[b:,2:99].sum(axis=0)
            if 3<=tmp.sum()<=1760 and np.count_nonzero(tmp>5)<=8:
                return b-min(13,(b-a)//2)
        return self.h-2

    def cut(self,number_y,wider=False):
        y=round(number_y*self.h/10000)
        options=[]
        for a,b in self.gaps:
            if b<y-138 or b>y+4 or b-a<5:continue
            value=min(30,b-a)-.38*abs(b-y+7)
            if wider:value=min(33,b-a)-.142*abs(b-y+9)
            options.append((value,b-min(19,(b-a)//2),b-a))
        if options:return max(options)
        start=y-105
        scores=np.convolve(self.density[start:y+2].astype(float),np.ones(5),mode='valid')
        j=np.argmin(scores+.09*np.abs(np.arange(len(scores))-72))
        return -100,int(start+j+2),0

    def window(self,upper,lower,first):
        lo=min(upper[1:]);hi=max(lower[1:])
        lo=max(0,lo);hi=min(self.h,hi)
        if lo>=hi:
            if first:raise ValueError((self.p,lo,hi))
            return None
        density=self.density[lo:hi]
        content=np.flatnonzero(density>6)
        if not first and (len(content)<8 or density.sum()<235):return None
        assert len(content),(self.p,lo,hi)
        start=lo+max(int(content[0])-15,0)
        end=lo+min(int(content[-1])+17,hi-lo)
        cols=np.flatnonzero(self.data[start:end].sum(axis=0)>4)
        assert len(cols)
        left=max(0,min(round(self.w*.12),int(cols[0])*self.unit-28))
        right=max(int(self.w*.807),min(self.w,(int(cols[-1])+1)*self.unit+30))
        if cols[-1]>=98:right=self.w
        base=[self.p,left,start,right,end,self.w,self.h]
        if upper[0] or lower[0]:
            # The optional two (x, left-y, right-y) triples encode a polygon.
            for mid,u,v in [upper,lower]:
                base.extend([min(right,max(left,mid)),min(end,max(start,u)),min(end,max(start,v))])
        return base

# A few diagrams or stacked fractions reach into the neighbouring text line.
# For these printings the safe separator has a single step. Values relative to
# the printed digit: horizontal offset of step, left y offset, right y offset.
STEPS={
    ('12q','bc12',3):(1100,-19,41),
    ('12q','bc15',8):(780,-24,-130),
    ('123q','sc05',21):(1100,-19,-190),
    ('13q','sp08',10):(913,-17,-73),
    ('2q','bc08',3):(817,-18,-74),
    ('123a','bc10',5):(840,-13,-61),
    ('12a','bc10',9):(920,-44,32),
    ('123a','bc14',8):(1080,-16,58),
    ('13a','bp06',3):(275,-15,4),
    ('13a','bp06',14):(640,-13,16),
    ('12a','sc12',4):(971,-18,76),
    ('123a','sc14',35):(957,-13,-214),
    ('1a','sp04',3):(265,-16,20),
    ('13a','sp06',11):(413,-40,-115),
    ('13a','sp09',4):(345,-33,-5),
    ('13a','t01',4):(693,-26,42),
}
FLAT={
    # Select the narrower gap *after* a wrapped answer blank, option or short last line.
    ('1q','bc01',5):-34,
    ('1q','bc08',12):-39,
    ('2q','bc08',12):-31,
    ('3q','bc08',11):-45,
    ('3q','bc15',17):-47,
    ('3q','sc04',4):-48,
    ('13q','sp06',11):-47,
    ('3a','sc05',19):-97,
    ('23a','sc01',11):-87,
    ('3q','sp06',8):-52,
}

# Multi-line matrices, cases and probability tables often have an internal
# gap directly above the digit. Prefer the larger outer gap for these cases.
WIDE={
    'q':set('bc01.3 bl01.3 bl01.5 bl01.10 bl02.1 bl02.9 bl04.1 bl04.7 bl04.14 bl05.2 bp06.13 sc01.20 sl02.2 sl05.3 sl08.3 sl08.7 sp05.11 sp09.17 t01.16 t02.16 t03.9 t04.13'.split()),
    'a':set('bc02.6 bc04.12 bc04.14 bc13.9 bl02.3 bl06.6 bl06.7 sl03.2 sl03.4 sl07.7 sl08.8 sl08.21 sl09.10 sl09.24 t02.20'.split()),
}

def fence(key,group,no,page,mark):
    _,x,y=mark
    ax=round(x*page.w/10000)
    ay=round(y*page.h/10000)
    for (books,code,n),value in STEPS.items():
        if key[1] in books and key[2]==books[-1] and group==code and no==n:
            dx,l,r=value
            return (ax+dx,ay+l,ay+r)
    for (books,code,n),value in FLAT.items():
        if key[1] in books and key[2]==books[-1] and group==code and no==n:
            return (0,ay+value,ay+value)
    choose=f'{group}.{no}' in WIDE[key[2]]
    cut=page.cut(y,choose)[1]
    return (0,cut,cut)


def windows(key,markers,regions,diagnostics=None):
    assert (DATA/key/'source').read_bytes()==(OCR/key/'source').read_bytes()
    @lru_cache(maxsize=6)
    def load(p):
        return Page(key,p)
    offset=0 if key.endswith('q') else 3
    output={}
    for group,(first,last) in anchors(key).items():
        entries=markers[group]
        parts=[]
        for j,mark in enumerate(entries):
            page,_,y=mark[offset:offset+3]
            other=entries[j+1][offset:offset+3] if j<len(entries)-1 else None
            until=other[0] if other else last
            start=load(page)
            quality,y0,gap=start.cut(y)
            clips=[]
            for p in range(page,until+1):
                if key=='z3q' and p==124 or not any(a<=p<=b for a,b,_ in regions):continue
                sheet=load(p)
                lo=fence(key,group,j+1,sheet,mark[offset:offset+3]) if p==page else (0,sheet.top,sheet.top)
                hi=fence(key,group,j+2,sheet,other) if other and p==until else (0,sheet.bottom,sheet.bottom)
                clip=sheet.window(lo,hi,p==page)
                if clip:clips.append(clip)
            assert clips and clips[0][0]==page and len(clips)<9,(key,group,j,clips)
            parts.append(clips)
            if diagnostics is not None:
                diagnostics.append([key,group,j+1,page,round(quality,2),gap,y0,round(y*start.h/10000),clips])
        output[group]=parts
    return output

def private_views(key,digest,markers,regions):
    return {'hash':digest,'clips':windows(key,markers,regions)}
