'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.CC_PLAYWRIGHT || 'playwright');
const pkg = process.env.CC_CHROMIUM_PACKAGE ? require(process.env.CC_CHROMIUM_PACKAGE) : null;
const root = path.resolve(__dirname, '../../web/site');
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.webp':'image/webp', '.svg':'image/svg+xml' };
(async () => {
  const server = http.createServer((req,res) => {
    const pathname = new URL(req.url,'http://localhost').pathname;
    const file = path.resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
    if (!file.startsWith(root+'/') || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
    res.setHeader('content-type',types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url = process.env.CC_SITE_TEST_URL || 'http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser = await chromium.launch(pkg ? {executablePath:await pkg.executablePath(),args:pkg.args.filter(arg=>arg!=='--single-process')} : {});
    for (const [route,width,small] of [['/',320,true],['/en/',390,true],['/',1440,false]]) {
      const context = await browser.newContext({viewport:{width,height:844},isMobile:small,hasTouch:small,reducedMotion:'no-preference'});
      const page = await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url+route);
      const element = page.locator('#live-frame');
      const frame = page.frameLocator('#live-frame');
      await element.scrollIntoViewIfNeeded();
      const wheel = frame.locator('.rotor').first();
      await wheel.waitFor();
      const before = await wheel.evaluate(el=>getComputedStyle(el).transform);
      await page.waitForTimeout(280);
      assert.notEqual(await wheel.evaluate(el=>getComputedStyle(el).transform), before);
      assert.equal(await element.getAttribute('sandbox'),'');
      assert.equal(await frame.locator('script').count(),0);
      assert.ok(await page.locator('#view-live a[download]').isVisible());
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1));
      assert.ok(await frame.locator('svg').evaluate(el=>{
        const bounds=el.getBoundingClientRect();
        return Math.abs(bounds.width - innerWidth)<=1 && Math.abs(bounds.height - innerHeight)<=1;
      }));
      await page.locator('#tab-preview').click();
      assert.equal(await element.getAttribute('src'),null);
      assert.ok(await page.locator('#view-preview img').isVisible());
      await page.locator('#tab-live').click();
      await wheel.waitFor();
      await page.locator('.live-toggle').click();
      assert.ok(await element.isHidden());
      await page.locator('.live-toggle').click();
      await wheel.waitFor();
      assert.deepEqual(errors,[]);
      console.log(route,width,'SVG motion, no script, responsive bounds, screenshot tab and playback controls passed');
      await context.close();
    }
    const reduced = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    await reduced.goto(url+'/');
    await reduced.locator('#tab-live[aria-selected=true]').waitFor();
    assert.ok(await reduced.locator('#live-frame').isHidden());
    assert.equal(await reduced.locator('#live-frame').getAttribute('src'),null);
    console.log('Reduced motion: demo does not start automatically');
    await reduced.close();
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
