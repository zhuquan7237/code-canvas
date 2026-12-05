"""Verify coherent release links and complete, self-contained bilingual landing pages."""
import json
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT/'web/site'
release = json.loads((SITE/'release.json').read_text())
version = release['version']
apk = f"{release['repository']}/releases/download/v{version}/code-canvas-{version}.apk"
assert re.fullmatch('[0-9a-f]{64}', release['sha256'])
assert f'versionName = "{version}"' in (ROOT/'app/build.gradle.kts').read_text()
for lang, rel in [('zh','index.html'), ('en','en/index.html')]:
    class Page(HTMLParser):
        def __init__(self):
            super().__init__()
            self.ids = set()
            self.links = []
            self.imgs = []
            self.h1 = 0
        def handle_starttag(self,t,attrs):
            a = dict(attrs)
            if 'id' in a:
                assert a['id'] not in self.ids
                self.ids.add(a['id'])
            self.h1 += t == 'h1'
            if t == 'img':
                assert 'alt' in a
                self.imgs.append(a)
            if t in ('a','link','img','video','source','track'):
                self.links += [a[k] for k in ('href','src','poster') if k in a]
    p = Page()
    f = SITE/rel
    html = f.read_text()
    p.feed(html)
    assert p.h1 == 1 and apk in p.links and 'workflow' in p.ids
    assert 'support.apple.com' not in html and 'SwiftUI' not in html
    for url in p.links:
        q = urlparse(url)
        if q.netloc: continue
        if q.path:
            resolved = (f.parent/q.path).resolve()
            if not resolved.exists(): assert (ROOT/'web'/resolved.relative_to(SITE)).exists(), url
        elif q.fragment: assert q.fragment in p.ids, url
    assert any(i.get('width') == '900' and i.get('height') == '2000' for i in p.imgs)
    readme = ROOT/('README.md' if lang=='zh' else 'README.en.md')
    assert apk in readme.read_text() and '900' in readme.read_text()
    print(rel, 'OK')
