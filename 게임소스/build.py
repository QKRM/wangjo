"""Build two dependency-free pages. Run python build.py in this folder."""
from pathlib import Path
from urllib.parse import urlsplit
from io import BytesIO
from zipfile import ZipFile, ZIP_DEFLATED
import html, os, re, argparse

ROOT=Path(__file__).resolve().parent
def read(file):
    return (ROOT/file).read_text(encoding='utf-8')
def page(api='',github='auto'):
    if github not in ('auto','off'):
        if not re.fullmatch(r'[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?/[A-Za-z0-9_.-]{1,100}',github) or github.split('/')[1] in ('.','..'):
            raise ValueError('GitHub 저장소는 소유자/저장소 형식으로 입력하세요.')
    if api:
        u=urlsplit(api)
        if (u.scheme!='https' or not u.hostname or u.username is not None or u.password is not None
                or u.query or u.fragment or any(c.isspace() for c in api) or '\\' in api):
            raise ValueError('공유 API에는 비밀번호나 쿼리 문자열이 없는 HTTPS 주소를 사용하세요.')
        _=u.port  # Also reject malformed or out-of-range ports.
    doc=read('index.tmpl')
    parts={'RANKING_API':html.escape(api.rstrip('/'),quote=True),'RANKING_GITHUB':'off' if api else github,
           'STYLE':read('style.css'),'ENGINE':read('engine.js'),'RANKING':read('ranking.js'),
           'GHREPLAY':read('github-ranking.js'),'GHBOARD':read('github-board.js'),
           'UI':read('ui.js'),'DATA':read('kbo.json').replace('<',r'\u003c')}
    for name,value in parts.items():
        token='__'+name+'__'
        assert doc.count(token)==1
        doc=doc.replace(token,value)
    assert doc.lower().count('</script>')==6
    return doc.encode('utf8')
def atomic(path,b):
    dst=Path(path)
    dst.parent.mkdir(exist_ok=True,parents=True)
    tmp=dst.with_suffix(dst.suffix+'.new')
    tmp.write_bytes(b)
    os.replace(tmp,dst)
    print(dst.name,len(b),'bytes')
def package(site):
    # Only these two public files. Never walk the project or the local database directory.
    buf=BytesIO()
    with ZipFile(buf,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
        z.writestr('.nojekyll',b'')
        z.writestr('index.html',site)
    with ZipFile(buf) as z:
        assert z.testzip() is None and z.read('index.html')==site
    return buf.getvalue()
if __name__=='__main__':
    arg=argparse.ArgumentParser()
    sources=arg.add_mutually_exclusive_group()
    sources.add_argument('--api',default='',help='optional HTTPS base URL, e.g. https://example.com/api')
    sources.add_argument('--github',default='auto',help='auto (default on github.io), off, or owner/repository')
    arg.add_argument('--out',type=Path,default=ROOT.parent)
    arg.add_argument('--test-file',type=Path)
    arg.add_argument('--zip',action='store_true',help='also build 왕조건설_Pages.zip')
    opts=arg.parse_args()
    standalone=page('')
    if opts.test_file:
        atomic(opts.test_file,standalone)
    else:
        site=page(opts.api,opts.github) if opts.api or opts.github!='auto' else standalone
        atomic(opts.out/'왕조건설.html',standalone)
        atomic(opts.out/'docs'/'index.html',site)
        atomic(opts.out/'docs'/'.nojekyll',b'')
        if opts.zip:
            atomic(opts.out/'왕조건설_Pages.zip',package(site))
