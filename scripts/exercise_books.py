"""Read only the six selected 660 volumes in the local exercise manifest.

PDFs remain in separate subject directories. Position data, OCR and images
stay under .local. The 2027 math II calculus volume is managed by books.py.
"""
from pathlib import Path
import argparse
import hashlib
import json
import fitz
from shelf import prepare, BOOKS, ROOT, OCR

MANIFEST=ROOT/'.local/sources/exercises.json'
IDS=('j1c','j1l','j1p','j2l','j3q','j3a')

def local_sources(root,ids):
    manifest=json.loads(MANIFEST.read_text('utf-8'))
    for key in ids or IDS:
        item=manifest[key]
        name=item['name']
        if key not in IDS or not name.endswith('.pdf') or Path(name).name!=name or ':' in name:
            raise ValueError('Unexpected source name')
        folder=root/('数学'+' 一二三'[int(key[1])]+'660')
        path=folder/name
        if path.is_symlink() or path.resolve().parent!=folder.resolve() or folder.resolve().parent!=root.resolve():
            raise ValueError('Expected an ordinary PDF in the selected subdirectory')
        with path.open('rb') as f:
            digest=hashlib.file_digest(f,'sha256').hexdigest()
        if digest!=item['sha256']:
            raise ValueError('File changed: '+key)
        with fitz.open(path) as pdf:
            count=len(pdf)
            if not 0<count<1000 or pdf.needs_pass:raise ValueError(key)
        marker=OCR/key/'source'
        if marker.exists():
            if marker.read_text('utf8')!=digest:raise ValueError('Incompatible edition: '+key)
        elif (BOOKS/key).exists() or (OCR/key).exists():
            raise ValueError('Missing edition record: '+key)
        print(key,count,'pages',flush=True)
        yield path,key,count,digest

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('root',type=Path)
    ap.add_argument('mode',choices=['pages','ocr','index','check'])
    ap.add_argument('ids',nargs='*')
    ap.add_argument('--workers',type=int,default=3)
    args=ap.parse_args()
    table=list(local_sources(args.root,args.ids))
    if args.mode in ('index','check'):
        if args.ids:ap.error('A complete set is required for indexing')
        from exercise_index import publish
        publish(table,args.mode=='check')
    else:
        prepare(table,args.workers,args.mode)

if __name__=='__main__':
    main()
