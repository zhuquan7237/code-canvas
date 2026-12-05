'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const http=require('node:http');
const {chromium}=require(process.env.CC_PLAYWRIGHT||'playwright');
const bin=process.env.CC_CHROMIUM_PACKAGE?require(process.env.CC_CHROMIUM_PACKAGE):null;
const repo=process.argv[2]||path.join(__dirname,'../..'),root=path.join(repo,'web');
const samples=path.join(repo,'docs/samples');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const requests=[];
 const srv=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost');
  requests.push(u.pathname);
  const file=path.resolve(root,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));
  if(!file.startsWith(root+'/')||!fs.existsSync(file)){res.writeHead(404);return res.end();}
  const mime={'.html':'text/html; charset=UTF-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json'};
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
 });
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({headless:true,...(bin?{executablePath:await bin.executablePath(),args:bin.args}:{})});
 try{
  const ctx=await b.newContext({viewport:{width:390,height:850},reducedMotion:'no-preference'});
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+srv.address().port+'/app/?lang=zh');
  await p.getByText('可离线使用',{exact:true}).waitFor();
  const files=[
    ['pelican-ride.html','text/html'],
    ['wide-ride.svg','image/svg+xml'],
    ['motion.gif','image/gif']
  ].map(([name,mimeType])=>({name,mimeType,buffer:fs.readFileSync(path.join(samples,name))}));
  // A valid standalone SVG may use qualified SVG names. Include a stylesheet
  // animation, SMIL click event, local xlink:href, and untrusted script/URL.
  files.push({name:'prefixed-animation.svg',mimeType:'image/svg+xml',buffer:Buffer.from(`
    <?xml version="1.0"?>
    <v:svg xmlns:v="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 300 100">
      <v:style><![CDATA[
        @media (prefers-reduced-motion: no-preference) {
          #disk { animation: sweep 2s linear infinite alternate; }
          @keyframes sweep { to { transform:translateX(80px); } }
        }
      ]]></v:style>
      <v:defs><v:circle id="diskShape" cx="16" cy="25" r="12"/></v:defs>
      <v:use id="disk" xlink:href="#diskShape" fill="#ca472b"/>
      <v:rect id="trigger" x="12" y="60" width="23" height="23" fill="#219990"/>
      <v:circle id="recipient" cx="100" cy="70" r="10"><v:animate attributeName="r" from="10" to="27" dur="0.2s" fill="freeze" begin="trigger.click"/></v:circle>
      <v:script><![CDATA[document.querySelector('#recipient').remove()]]></v:script>
      <v:image width="20" height="20" xlink:href="/not-permitted.svg" onload="this.remove()"/>
    </v:svg>`.trim())});
  files.push({name:'invalid-vector.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<g><path d="M0 0"/></g>')});
  files.push({name:'local-motion-check.html',mimeType:'text/html',buffer:Buffer.from('<style>.dot{width:20px;height:20px;background:#e31;animation:go 2s linear infinite}@keyframes go{to{transform:translateX(100px)}}</style><div class="dot">A</div><script>document.querySelector(".dot").textContent="script-ran";</script><img src="/not-permitted.gif">')});
  await p.locator('#file-picker').setInputFiles(files);
  await p.waitForFunction(()=>document.querySelectorAll('.documents .document').length===6);
  function card(name){return p.locator('.document').filter({has:p.getByText(name,{exact:true})});}
  const html=card('pelican-ride.html'),svg=card('wide-ride.svg'),guard=card('local-motion-check.html');
  const thumbFrame=doc=>doc.frameLocator('.live-thumb iframe');
  async function moving(label,read){
   const a=await read();await delay(320);const b=await read();assert.notEqual(a,b,label);console.log(label,JSON.stringify(a),'→',JSON.stringify(b));
  }
  async function htmlMove(f, label){
   const wheel=f.locator('.wheel').first();
   await wheel.waitFor({timeout:5000});
   await moving(label,()=>wheel.evaluate(e=>getComputedStyle(e).transform));
  }
  async function svgMove(f,label){
   const ani=f.locator('animate[attributeName=cy]').first();await ani.waitFor({state:'attached',timeout:5000});
   await moving(label,()=>ani.evaluate(e=>e.parentElement.cy.animVal.value));
  }
  await htmlMove(thumbFrame(html),'authored HTML thumbnail wheel');
  await svgMove(thumbFrame(svg),'authored SVG thumbnail SMIL');
  assert.equal(await thumbFrame(guard).locator('.dot').textContent(),'A');
  assert.ok(!requests.includes('/not-permitted.gif'));
  const gif=card('motion.gif').locator('img');
  await gif.waitFor();assert.ok(await gif.evaluate(e=>e.naturalWidth)>0);
  await moving('GIF thumbnail pixels',async()=>{const x=await gif.screenshot({animations:'allow'});return require('node:crypto').createHash('sha256').update(x).digest('hex').slice(0,12);});
  await html.getByRole('button',{name:/pelican-ride.html/}).first().click();
  await htmlMove(p.frameLocator('#preview'),'authored HTML detail wheel');
  await p.getByText(/JavaScript 未运行/).waitFor();
  assert.equal(await p.locator('.live-thumb iframe').count(),0);
  await p.locator('#library-toggle').click();
  await svg.getByRole('button',{name:/wide-ride.svg/}).first().click();
  await svgMove(p.frameLocator('#preview'),'authored SVG detail SMIL');
  await p.locator('#fullscreen-button').click();
  await svgMove(p.frameLocator('#preview'),'full screen SVG detail SMIL');
  await p.locator('#fullscreen-button').click();await p.locator('#library-toggle').click();
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>document.querySelectorAll('.live-thumb iframe').length===0);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.waitForFunction(()=>document.querySelectorAll('.live-thumb iframe').length>=2);
  await card('prefixed-animation.svg').getByRole('button',{name:/prefixed-animation.svg/}).first().click();
  const prefixed=p.frameLocator('#preview'), disk=prefixed.locator('#disk');
  assert.equal(await disk.evaluate(e=>e.getBBox().width),24);
  await moving('prefixed SVG CSS with media query',()=>disk.evaluate(e=>getComputedStyle(e).transform));
  assert.equal(await prefixed.locator('script').count(),0);
  assert.equal(await prefixed.locator('image').getAttribute('xlink:href'),null);
  assert.equal(await prefixed.locator('image').getAttribute('onload'),null);
  await p.getByText(/此 SVG 包含脚本/).waitFor();
  assert.equal(await prefixed.locator('#recipient').evaluate(e=>e.r.animVal.value),10);
  await prefixed.locator('#trigger').click();
  await delay(350);
  assert.equal(await prefixed.locator('#recipient').evaluate(e=>e.r.animVal.value),27);
  assert.ok(!requests.includes('/not-permitted.svg'));
  await p.locator('#library-toggle').click();
  await card('invalid-vector.svg').getByRole('button',{name:/invalid-vector.svg/}).first().click();
  await p.getByText(/没有找到可绘制的 SVG 根元素/).waitFor();
  assert.ok(await p.locator('#preview').isHidden());
  await p.locator('#library-toggle').click();
  await ctx.setOffline(true);await p.reload();
  await htmlMove(thumbFrame(html),'offline authored HTML thumbnail');
  assert.deepEqual(errors,[]);
  console.log('No injected script ran, no external image request, reduced motion and offline behavior passed.');
 }finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exit(1)});
