"""Read-only ingestion of extra course books. Never ships scans or OCR in the app bundle.

The user's input manifest is .local/sources/shelf.json, keyed by book id.
An entry holds a plain PDF file name and its SHA-256. No network access is needed.
"""
import os
os.environ.setdefault('OMP_NUM_THREADS','1')
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
import argparse, hashlib, json, re
from pathlib import Path

import fitz
from PIL import Image
import books
from books import ROOT, BOOKS, OCR, run, save

MANIFEST=ROOT/'.local/sources/shelf.json'
def read(path):
    return json.loads(path.read_text('utf-8'))

def sources(where, ids):
    files=read(MANIFEST)
    for key in ids or files:
        assert re.fullmatch(r'z[clp]|f[lp]|z[123][aq]',key),key
        entry=files[key]
        name=entry['name']
        if not name.lower().endswith('.pdf') or Path(name).name!=name or ':' in name:
            raise ValueError('Expected a plain PDF file name')
        src=where/name
        if src.is_symlink() or src.resolve().parent!=where.resolve():
            raise ValueError('Expected a regular local file')
        with src.open('rb') as f:
            digest=hashlib.file_digest(f,'sha256').hexdigest()
        if digest!=entry['sha256']: raise ValueError(f'{key}: source mismatch')
        with fitz.open(src) as pdf:
            count=len(pdf)
            if not 0<count<1000 or pdf.needs_pass:raise ValueError(key)
            print(key,count,'pages,',len(pdf.get_toc()),'bookmarks',flush=True)
        marker=OCR/key/'source'
        if marker.is_file():
            if marker.read_text('utf8')!=digest:raise ValueError(f'{key}: changed edition')
        elif (BOOKS/key).exists() or (OCR/key).exists():
            raise ValueError(f'{key}: found pages without a source record')
        yield src,key,count,digest

def raster(job):
    src,key,start,end=job
    with fitz.open(src) as pdf:
        for j in range(start,end):
            fn=BOOKS/key/f'{j}.webp'
            if fn.is_file(): continue
            page=pdf[j-1]
            size=page.rect
            scale=min(1880/min(size.width,size.height),4160/max(size.width,size.height),4.8)
            pix=page.get_pixmap(matrix=fitz.Matrix(scale,scale),alpha=False,colorspace=fitz.csRGB)
            with Image.frombytes('RGB',(pix.width,pix.height),pix.samples) as im:
                tmp=fn.with_suffix('.tmp')
                im.save(tmp,'WEBP',quality=87,method=3)
                tmp.replace(fn)
            del pix
    return end-start

def recognize(job):
    key,j=job
    import numpy as np
    fn=OCR/key/f'{j}.json'
    if fn.exists(): return 1
    with Image.open(BOOKS/key/f'{j}.webp') as page:
        page.thumbnail((1390,1940) if page.width<page.height else (1940,1390))
        lines,_=books.engine(np.asarray(page.convert('RGB'))[:,:,::-1].copy(),use_cls=False)
        # Normalised coordinates support navigation even when the reader is resized.
        rows=[[int(round(box[0][0]*1000/page.width)),int(round(box[0][1]*1000/page.height)),
               int(round(box[2][0]*1000/page.width)),int(round(box[2][1]*1000/page.height)),
               int(score*100),txt.strip()] for box,txt,score in lines or [] if txt.strip() and score>.42]
        save(fn,rows)
    return 1

def prepare(table,workers,mode):
    jobs=[]
    images=[]
    for src,key,count,digest in table:
        (OCR/key).mkdir(parents=True,exist_ok=True)
        (OCR/key/'source').write_text(digest,'utf8')
        (BOOKS/key).mkdir(parents=True,exist_ok=True)
        for n in range(1,count+1,4):
            end=min(n+4,count+1)
            if not all((BOOKS/key/f'{j}.webp').is_file() for j in range(n,end)):
                jobs.append((src,key,n,end))
            images.extend((key,j) for j in range(n,end) if not (OCR/key/f'{j}.json').exists())
    if jobs: run(jobs,workers,raster)
    if mode=='ocr' and images:run(images,workers,recognize,books.init_rec)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('mode',choices=['pages','ocr','index','check'])
    parser.add_argument('ids',nargs='*')
    parser.add_argument('--workers',type=int,default=2)
    args=parser.parse_args()
    table=list(sources(args.source,args.ids))
    if args.mode in ['pages','ocr']:
        prepare(table,args.workers,args.mode)
    else:
        if args.ids:parser.error('Index and check apply to the entire manifest')
        from shelf_index import publish
        publish(table,args.mode=='check')

if __name__=='__main__':
    main()
