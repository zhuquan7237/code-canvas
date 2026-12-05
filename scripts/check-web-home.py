"""Verify coherent release links and complete, self-contained bilingual landing pages."""
import json
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlparse

SCENES = {"preview": 954, "library": 955, "code": 954, "directory": 959}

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
            if t in ('a','link','img','video','source','track','script'):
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
    images = {i['src'].rsplit('/', 1)[-1]: i for i in p.imgs}
    assert set(f'view-{k}' for k in SCENES) <= p.ids
    assert 'coral-brush.webp' in images
    for key, width in SCENES.items():
        name = f'android-gallery-{key}.webp'
        assert name in images and images[name]['width'] == str(width) and images[name]['height'] == '2048'
    assert html.index('android-gallery-preview.webp') < html.index('android-gallery-library.webp')
    readme = ROOT/('README.md' if lang=='zh' else 'README.en.md')
    assert apk in readme.read_text() and all(f'android-gallery-{key}.webp' in readme.read_text() for key in SCENES)
    print(rel, 'OK')
