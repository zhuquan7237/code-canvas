# Run: CHROMIUM_PATH=/path/to/chromium python web/tests/viewer_adapters.py
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import base64, hashlib, json, os, re, time
from collections import Counter
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1] / 'app'
# Self-contained fixture: two visibly different pages plus ignored PDF actions.
def fixture_pdf():
    page1=b'1 0 0 rg 25 30 270 180 re f'
    page2=b'0 0 1 rg 25 30 270 180 re f'
    objects=[
        b'<< /Type /Catalog /Pages 2 0 R /OpenAction 8 0 R >>',
        b'<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
        b'<< /Type /Page /Parent 2 0 R /Resources <<>> /MediaBox [0 0 320 240] /Contents 5 0 R /Annots [7 0 R] >>',
        b'<< /Type /Page /Parent 2 0 R /Resources <<>> /MediaBox [0 0 320 240] /Contents 6 0 R >>',
        b'<< /Length %d >>\nstream\n'%len(page1)+page1+b'\nendstream',
        b'<< /Length %d >>\nstream\n'%len(page2)+page2+b'\nendstream',
        b'<< /Type /Annot /Subtype /Link /Rect [0 0 320 240] /A << /S /URI /URI (https://example.invalid/cc-pdf-no-link) >> >>',
        b'<< /Type /Action /S /JavaScript /JS (app.alert\\(99\\)) >>',
    ]
    pdf=b'%PDF-1.4\n'
    offsets=[]
    for index, obj in enumerate(objects,1):
        offsets.append(len(pdf))
        pdf+=b'%d 0 obj\n'%index+obj+b'\nendobj\n'
    xref=len(pdf)
    pdf+=b'xref\n0 %d\n0000000000 65535 f \n'%(len(objects)+1)
    pdf+=b''.join(b'%010d 00000 n \n'%offset for offset in offsets)
    pdf+=b'trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF'%(len(objects)+1,xref)
    return pdf

pdf_bytes=fixture_pdf()
pdf_base64=base64.b64encode(pdf_bytes).decode()
asset_manifest=json.loads((root/'vendor/viewer-cache.json').read_text())
assert len(asset_manifest)==len(set(asset_manifest))
assert all(entry.startswith('./') and (root/entry).is_file() for entry in asset_manifest)
assert './diagram-viewer.html' in asset_manifest and './vendor/pdfjs-6.5.438/pdf.worker.min.mjs' in asset_manifest
iframe=(root/'diagram-viewer.html').read_text()
scripts=re.findall(r'<script>([\s\S]*?)</script>', iframe)
assert len(scripts)==2
assert hashlib.sha256(scripts[0].encode()).hexdigest() == '9b5293fd4b93ee841010d1089147c585d2a29a7f9605070d2a0d8d3c32f90820'
assert scripts[1]==(root/'diagram-viewer-frame.js').read_text()
assert all("'sha256-"+base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()+"'" in iframe for script in scripts)
document=b"""<!doctype html>
<meta http-equiv=Content-Security-Policy content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; frame-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'">
<script src='/pdf-viewer.js' defer></script><script src='/diagram-viewer.js' defer></script>
<main><div id='content' style='height:500px;width:360px;position:relative'></div></main>"""
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=root,**kwargs)
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path == '/_viewer-fixture':
            self.send_response(200); self.send_header('Content-Type','text/html; charset=utf-8'); self.end_headers(); self.wfile.write(document)
        else: super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
local=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(); requests=[]; errors=[]
    page.on('console',lambda x: print('console',x.type,x.text[:280]) if x.type in ['warning','error'] else None)
    page.on('pageerror',lambda x: errors.append(str(x)))
    messages=[]
    page.on('dialog', lambda prompt: (messages.append(prompt.message), prompt.dismiss()))
    page.on('request',lambda req: requests.append(req.url))
    page.goto(local+'_viewer-fixture')
    def until(expr, timeout=12000):
        deadline=time.monotonic()+(timeout/1000)
        while time.monotonic()<deadline:
            if page.evaluate(expr): return
            time.sleep(.08)
        raise AssertionError(page.locator('#content').inner_text()+' '+repr(requests[-12:]))
    page.evaluate('data => {window.bytes = Uint8Array.from(atob(data), y => y.charCodeAt(0));window.dispose = CodeCanvasPdf.mount(document.querySelector("#content"), bytes, {locale:"en"});}',pdf_base64)
    until('document.querySelector("canvas")?.width > 100 && document.querySelector("canvas").hidden === false')
    assert page.locator('output').inner_text()=='1 / 2'
    def pixel(): return page.locator('canvas').evaluate('c => Array.from(c.getContext("2d").getImageData(c.width/2,c.height/2,1,1).data)')
    assert pixel()==[255,0,0,255],pixel()
    page.get_by_role('button',name='Next').click()
    until('document.querySelector("output").value === "2 / 2" && document.querySelector("canvas").hidden === false')
    assert pixel()==[0,0,255,255],pixel()
    assert page.evaluate('bytes.byteLength')==len(pdf_bytes)
    assert not page.locator('#content a, #content iframe, form').count()
    assert not messages, messages
    print("PDF rendered local 2-page canvas, pages/pixels distinct, original bytes retained")
    for diagram in ['flowchart TD\n  A[Start] --> B[Finish]','sequenceDiagram\n  Alice->>Bob: Hello','stateDiagram-v2\n  [*] --> Idle\n  Idle --> Active','pie title Split\n  "Alpha": 52\n  "Beta": 48']:
        page.evaluate('source => {window.dispose?.();window.dispose = CodeCanvasDiagram.mount(document.querySelector("#content"), source, {locale:"en"});}',diagram)
        until('!!document.querySelector("#content iframe") && document.querySelector("#content iframe").style.visibility === "visible"',timeout=12000)
        assert page.locator('#content iframe').get_attribute('sandbox')=='allow-scripts'
        assert page.frame_locator('#content iframe').locator('img').evaluate('img=>img.complete && img.naturalWidth>1')
        assert page.evaluate('document.querySelector("#content iframe").contentDocument === null')
        print("Mermaid rendered",diagram.splitlines()[0])
    cjk = 'flowchart TD\n  A[导入] --> B[预览]\n  B --> C[保存]'
    for theme in ('light','dark'):
        # Opposite OS theme catches adapter theme requests that ignore app choice.
        page.emulate_media(color_scheme='dark' if theme=='light' else 'light')
        page.evaluate('([theme, source]) => {window.dispose?.(); document.documentElement.dataset.theme=theme; document.querySelector("#content").style.backgroundColor=theme==="light"?"#ffffff":"#17191a";window.dispose=CodeCanvasDiagram.mount(document.querySelector("#content"),source,{locale:"zh-CN"});}',[theme,cjk])
        until('document.querySelector("#content iframe")?.style.visibility === "visible"')
        img=page.frame_locator('#content iframe').locator('img')
        screen=Image.open(BytesIO(img.screenshot())).convert('RGB')
        fill, ink = ((238,238,238),(0,0,0)) if theme=='light' else ((31,32,32),(204,204,204))
        pixels=screen.load()
        x=screen.width//4
        edges=[y for y in range(1,screen.height) if (pixels[x,y]==fill)!=(pixels[x,y-1]==fill)]
        boxes=[(lo,hi) for lo,hi in zip(edges,edges[1:]) if hi-lo>24 and pixels[x,lo]==fill]
        assert len(boxes)==3, (theme, 'expected three visibly styled nodes', edges)
        for lo,hi in boxes:
            # Contrast must come from the label pixels *inside* the node,
            # not the arrows or borders. This fails on black-on-black text.
            cropped=screen.crop((screen.width//3,lo+9,screen.width*2//3,hi-9))
            data=cropped.tobytes()
            counts=Counter(data[index:index+3] for index in range(0,len(data),3))
            assert counts[bytes(ink)]>20, (theme,'label missing contrasting pixels',counts.most_common(4))
        print('Mermaid CJK flowchart: all three labels visibly contrast in',theme,'theme')
    for diagram in ['flowchart TD\n  A[Text]\n  click A "https://example.invalid/mermaid-link"','%%{init: { "securityLevel": "loose" }}%%\nflowchart TD\nA[demo]','---\nconfig:\n securityLevel: loose\n---\nflowchart TD\nA[demo]','invalid graph']:
        page.evaluate('source => {window.dispose?.();window.dispose = CodeCanvasDiagram.mount(document.querySelector("#content"), source, {locale:"en"});}',diagram)
        until('document.querySelector("#content [role=status]")?.textContent?.startsWith("Invalid or unsupported")',timeout=12000)
        assert not page.locator('#content iframe').count()
    assert not [x for x in requests if not x.startswith(local) and not x.startswith('blob:')], requests
    assert not errors, errors
    print("Mermaid unsafe configuration rejected and no external requests")
