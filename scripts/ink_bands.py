"""Precompute ink bands on the user's local pages for workbook reading windows."""
import os
os.environ.setdefault('OMP_NUM_THREADS','1')
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
from pathlib import Path
import cv2,numpy as np,time
from books import ROOT, BOOKS, OCR
cv2.setNumThreads(1)
def ink(key):
    output=ROOT/'.local'/'bands'/key
    output.mkdir(exist_ok=True,parents=True)
    fn=(OCR/key/'source')
    stamp=output/'source'
    if stamp.is_file() and stamp.read_bytes()!=fn.read_bytes():raise RuntimeError('Changed source: '+key)
    stamp.write_bytes(fn.read_bytes())
    start=time.time()
    count=0
    for file in sorted((BOOKS/key).glob('*.webp'),key=lambda f:int(f.stem)):
        dest=output/(file.stem+'.npz')
        if dest.is_file():continue
        im=cv2.imdecode(np.fromfile(file,np.uint8),cv2.IMREAD_GRAYSCALE)
        h,w=im.shape
        # Ink span, foreground density and horizontal run length in 1% strips of the page.
        crop=(im[:,:100*(w//100)]<146).reshape(h,100,-1).sum(axis=2,dtype='uint8')
        np.savez_compressed(dest,counts=crop,h=h,w=w)
        count+=1
    print(key,count,round(time.time()-start,1),flush=True)
if __name__=='__main__':
    for k in 'z1q z2q z3q z1a z2a z3a drill'.split():ink(k)
