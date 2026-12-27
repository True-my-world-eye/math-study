"""Local, read-only PDF conversion. Source files and page text stay outside the public build."""
import os,sys,argparse,json,concurrent.futures,hashlib,time
from pathlib import Path
import fitz
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
PRIVATE=ROOT/'.local'/'site'
BOOKS=PRIVATE/'books'
OCR=ROOT/'.local'/'ocr'
CATALOG=[
 ('wu27','27*基础篇》_含目录.pdf','武忠祥 · 高等数学基础篇','2027','讲义'),
 ('select','27*严选题*_含目录.pdf','武忠祥 · 基础篇严选题','2027','习题'),
 ('drill','*660*含目录.pdf','基础过关 660 · 高数篇','2027','数二习题'),
 ('wu26','2026*基础篇_含目录.pdf','武忠祥 · 高等数学基础篇','2026','讲义')]
def save(path,data):
    temp=path.with_suffix(path.suffix+'.tmp')
    temp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    temp.replace(path)
def inventory(source):
    table=[]
    for id,pattern,title,edition,kind in CATALOG:
        files=list(source.glob(pattern))
        if len(files)!=1: raise ValueError(f'{pattern} matched {len(files)}')
        file=files[0]
        digest=hashlib.sha256(file.read_bytes()).hexdigest()
        with fitz.open(file) as doc:
            toc=[[level,' '.join(label.split()),n] for level,label,n in doc.get_toc() if 1<=n<=len(doc)]
            assert toc
            record=dict(id=id,title=title,edition=edition,kind=kind,count=len(doc),toc=toc,hash=digest)
            table.append((file,record))
    return table
def pages(job):
    src,key,start,end=job
    with fitz.open(src) as doc:
        for n in range(start,end):
            target=BOOKS/key/f'{n}.webp'
            if target.is_file(): continue
            pg=doc[n-1]
            scale=min(3.25,1880/min(pg.rect.width,pg.rect.height))
            pix=pg.get_pixmap(matrix=fitz.Matrix(scale,scale),alpha=False,colorspace=fitz.csRGB)
            im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
            tmp=target.with_suffix('.tmp')
            im.save(tmp,'WEBP',quality=87,method=3)
            tmp.replace(target)
    return end-start
def init_rec():
    global engine
    os.environ['OMP_NUM_THREADS']='1'
    import cv2
    cv2.setNumThreads(1)
    from rapidocr_onnxruntime import RapidOCR
    engine=RapidOCR(intra_op_num_threads=1,inter_op_num_threads=1,det_limit_side_len=1280,det_limit_type='max',print_verbose=False)
def recognize(job):
    key,n=job
    target=OCR/key/f'{n}.json'
    if target.exists(): return 1
    img=Image.open(BOOKS/key/f'{n}.webp').convert('RGB')
    img.thumbnail((1350,1930) if img.width < img.height else (1930,1350))
    result,_=engine(np.asarray(img)[:,:,::-1].copy(),use_cls=False)
    lines=[txt for box,txt,confidence in result or [] if confidence>.55 and len(txt.strip())>1 and box[0][1]<img.height*.965]
    save(target,lines)
    return 1
def run(jobs,workers,fn,init=None):
    start=time.time()
    done=0
    with concurrent.futures.ProcessPoolExecutor(max_workers=workers,initializer=init) as pool:
        tasks=[pool.submit(fn,job) for job in jobs]
        for future in concurrent.futures.as_completed(tasks):
            done+=future.result()
            if done%25==0:print(done,'pages',round(time.time()-start,1),'s',flush=True)
    print('completed',done,flush=True)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('source',type=Path)
    ap.add_argument('mode',choices=['pages','ocr','index','check'])
    ap.add_argument('--workers',type=int,default=3)
    args=ap.parse_args()
    table=inventory(args.source)
    allpages=[]
    chunks=[]
    for file,b in table:
        key=b['id']
        (BOOKS/key).mkdir(parents=True,exist_ok=True)
        (OCR/key).mkdir(parents=True,exist_ok=True)
        marker=OCR/key/'source'
        if marker.exists() and marker.read_text()!=b['hash']:raise RuntimeError(f'{key}: source changed. Move both derived directories aside first.')
        marker.write_text(b['hash'])
        allpages.extend([(key,n) for n in range(1,b['count']+1)])
        chunks.extend([(file,key,n,min(n+5,b['count']+1)) for n in range(1,b['count']+1,5)])
    if args.mode=='pages':
        run(chunks,args.workers,pages)
        # The index step adds precise exercise positions once all pages exist.
        if not (BOOKS/'catalog.json').exists():save(BOOKS/'catalog.json',[b for _,b in table])
    elif args.mode=='ocr':
        run([job for job in allpages if not (OCR/job[0]/f'{job[1]}.json').exists()],args.workers,recognize,init_rec)
    if args.mode in ['ocr','index','check']:
        from numbered import prepare
        catalog=[b for _,b in table]
        prepare(BOOKS,catalog)
        records=[]
        for key,n in allpages:
            lines=json.loads((OCR/key/f'{n}.json').read_text(encoding='utf-8'))
            records.append([key,n,' '.join(lines)])
            if args.mode=='check':
                im=Image.open(BOOKS/key/f'{n}.webp')
                assert min(im.size)>=1880 and max(im.size)>=2600,(key,n,im.size)
                im.load()
        def extra(filename,field):
            path=BOOKS/filename
            keys={b['id'] for b in catalog}
            if not path.is_file():return []
            return [r for r in json.loads(path.read_text(encoding='utf-8')) if r[field] not in keys]
        all_books=catalog+extra('catalog.json','id')
        all_text=records+extra('text.json',0)
        if args.mode=='check':
            assert all_text==json.loads((BOOKS/'text.json').read_text(encoding='utf-8'))
            assert all_books==json.loads((BOOKS/'catalog.json').read_text(encoding='utf-8'))
        else:
            save(BOOKS/'text.json',all_text)
            save(BOOKS/'catalog.json',all_books)
        print('indexed',len(records),'text pages',sum(bool(s) for _,_,s in records),'characters',sum(len(s) for _,_,s in records))
if __name__=='__main__':main()
