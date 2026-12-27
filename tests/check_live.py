"""Read-only loopback checks for the installed full edition, outside browser caches."""
import hashlib
import http.client
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'dist'
LOCAL = ROOT / '.local/site'
BOOKS = ROOT / '成品'


def sha(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def check(parts):
    conn = http.client.HTTPConnection('127.0.0.1', 5191, timeout=20)
    size = 0
    try:
        for url, length, digest, filename in parts:
            conn.request('GET', url)
            resp = conn.getresponse()
            if resp.status != 200 or int(resp.getheader('Content-Length', '-1')) != length:
                raise ValueError(f'{url} 状态或长度不符，HTTP {resp.status}')
            if filename:
                label = unquote(resp.getheader('Content-Disposition', ''))
                if resp.getheader('Content-Type') != 'application/pdf' or not label.endswith(filename):
                    raise ValueError('下载文件名或类型有误 '+filename)
            data = resp.read()
            if hashlib.sha256(data).hexdigest() != digest:
                raise ValueError('内容与目标版本不同 '+url)
            size += len(data)
    finally:
        conn.close()
    return size


def verify(label, files):
    entries = [(url, *record) for url, record in files.items()]
    with ThreadPoolExecutor(max_workers=3) as pool:
        size = sum(pool.map(check, (entries[k::3] for k in range(3))))
    print(label, len(entries), '个请求', size, '字节', flush=True)


def main():
    app, library, meta, documents = {}, {}, {}, {}
    for path in WEB.rglob('*'):
        if path.is_file():
            url = '/' + path.relative_to(WEB).as_posix()
            app[url] = (path.stat().st_size, sha(path), None)
    app['/'] = app['/index.html']
    for kind in ['books', 'papers']:
        path = LOCAL/kind/'offline.json'
        meta[f'/local/{kind}/offline.json'] = (path.stat().st_size, sha(path), None)
        for group in json.loads(path.read_text(encoding='utf8')):
            for url, length, digest in group['files']:
                if not re.fullmatch(r'/local/'+kind+r'/[a-z0-9/-]+\.(?:webp|json)', url):
                    raise ValueError('无效条目 '+url)
                record = (length, digest, None)
                if library.setdefault(url, record) != record:
                    raise ValueError('共用文件版本不一致 '+url)
    groups = dict(volume='自学合订本', notes='考点精讲', formulas='公式速查表',
                  exercises='基础训练', methods='大题专题')
    for i, number in enumerate('一二三', 1):
        for suffix, label in groups.items():
            path = BOOKS/f'数{number}-{label}.pdf'
            url = f'/documents/{i}-{suffix}.pdf'
            documents[url] = (path.stat().st_size, sha(path), path.name)
    verify('应用、离线程序与首页别名', app)
    verify('教材与试卷清单', meta)
    verify('分册与合订本', documents)
    verify('按清单去重的本机资料', library)


if __name__ == '__main__':
    main()
