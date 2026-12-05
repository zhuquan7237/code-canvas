'use strict';
// Exercise the browser's actual native WebVTT paint boxes, not only cue parsing.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.CC_PLAYWRIGHT || 'playwright');
const pkg = process.env.CC_CHROMIUM_PACKAGE ? require(process.env.CC_CHROMIUM_PACKAGE) : null;
const root = path.resolve(__dirname, '../../web/site');
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript',
  '.webp':'image/webp', '.mp4':'video/mp4', '.vtt':'text/vtt; charset=utf-8' };
function serve(req, res) {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(root, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
  if (!file.startsWith(root + '/') || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end();
  }
  const size = fs.statSync(file).size;
  const mime = types[path.extname(file)] || 'application/octet-stream';
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end) { res.writeHead(416, { 'Content-Range': 'bytes */' + size }); return res.end(); }
    res.writeHead(206, { 'Content-Type':mime, 'Content-Range':`bytes ${start}-${end}/${size}`,
      'Content-Length':end - start + 1, 'Accept-Ranges':'bytes' });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type':mime, 'Content-Length':size, 'Accept-Ranges':'bytes' });
    fs.createReadStream(file).pipe(res);
  }
}
function find(root, match) {
  if (match(root)) return root;
  for (const child of [...(root.children || []), ...(root.shadowRoots || [])]) {
    const found = find(child, match); if (found) return found;
  }
}
function bounds(quads) {
  return [
    Math.min(...quads.flatMap(q => [q[0],q[2],q[4],q[6]])),
    Math.min(...quads.flatMap(q => [q[1],q[3],q[5],q[7]])),
    Math.max(...quads.flatMap(q => [q[0],q[2],q[4],q[6]])),
    Math.max(...quads.flatMap(q => [q[1],q[3],q[5],q[7]])),
  ];
}
async function assertCue(cdp, expected, label) {
  const { root } = await cdp.send('DOM.getDocument', { depth:-1, pierce:true });
  const video = find(root, node => node.nodeName === 'VIDEO');
  assert.ok(video, label + ' missing video');
  const cue = find(video, node => node.attributes?.includes('-webkit-media-text-track-display'));
  assert.ok(cue, label + ' did not display native captions');
  const node = find(cue, child => child.nodeName === '#text' && child.nodeValue === expected);
  assert.ok(node, label + ' missing caption text');
  const { quads } = await cdp.send('DOM.getContentQuads', { nodeId:node.nodeId });
  assert.ok(quads.length > 0, label + ' did not lay out caption text');
  const outer = async target => bounds((await cdp.send('DOM.getContentQuads', { nodeId:target.nodeId })).quads);
  const [wl, wt, wr, wb] = await outer(video);
  const [cl, ct, cr, cb] = await outer(cue);
  const [tl, tt, tr, tb] = bounds(quads);
  assert.ok(tl >= cl - 1 && tr <= cr + 1 && tt >= ct - 1 && tb <= cb + 1,
    label + ` clip: text [${tl}, ${tt}, ${tr}, ${tb}] vs cue [${cl}, ${ct}, ${cr}, ${cb}]`);
  assert.ok(tl >= wl + 6 && tr <= wr - 6 && tt >= wt + 1 && tb <= wb - 1, label + ' outside video safe area');
}

(async () => {
  const server = http.createServer(serve);
  await new Promise(r => server.listen(0,'127.0.0.1',r));
  const url = process.env.CC_SITE_TEST_URL || 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch(pkg ? { executablePath:await pkg.executablePath(),
      args:pkg.args.filter(arg => arg !== '--single-process') } : {});
    for (const width of [320, 390, 1440]) {
      const context = await browser.newContext({ viewport:{ width, height:844 }, isMobile:width<700, hasTouch:width<700 });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      for (const [route, langs] of [['/', ['zh-CN','en']], ['/en/', ['en']]]) {
        await page.goto(url + route + '#android-demo');
        const video = page.locator('.demo-player video');
        await video.scrollIntoViewIfNeeded();
        await video.evaluate(async el => { el.muted = true; await el.play(); el.pause(); });
        assert.equal(await video.evaluate(el => [...el.textTracks].find(t=>t.mode==='showing')?.language), langs[0]);
        for (const lang of langs) {
          const cues = await video.evaluate(async (el, lang) => {
            const track = [...el.textTracks].find(t=>t.language===lang);
            for (const t of el.textTracks) t.mode = t===track ? 'showing' : 'disabled';
            if (!track.cues?.length) await new Promise((resolve,reject)=>{
              const node = [...el.querySelectorAll('track')].find(t=>t.track===track);
              node.addEventListener('load',resolve,{once:true});
              node.addEventListener('error',reject,{once:true});
            });
            return [...track.cues].map(c=>[c.startTime,c.endTime,c.text,c.size,c.line,c.align]);
          }, lang);
          assert.equal(cues.length, 6);
          for (const [start,end,caption,size,line,align] of cues) {
            assert.deepEqual([size,line,align], [90,-2,'center']);
            await video.evaluate((el,time)=> new Promise(resolve=>{
              el.addEventListener('seeked',resolve,{once:true});
              el.currentTime=time;
            }), (start + end) / 2);
            // Native cue layout settles on the next animation frame after seek.
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            await assertCue(cdp, caption, `${route} width=${width} ${lang} @${start}s`);
          }
          console.log(`${route} width=${width} ${lang}: all six native cues fully within video`);
        }
      }
      await context.close();
    }
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
