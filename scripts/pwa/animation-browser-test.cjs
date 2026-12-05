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
  files.push({name:'local-motion-check.html',mimeType:'text/html',buffer:Buffer.from('<style>.dot{width:20px;height:20px;background:#e31;animation:go 2s linear infinite}@keyframes go{to{transform:translateX(100px)}}</style><div class="dot">A</div><script>document.querySelector(".dot").textContent="script-ran";</script><img src="/not-permitted.gif">')});
  await p.locator('#file-picker').setInputFiles(files);
  await p.waitForFunction(()=>document.querySelectorAll('.documents .document').length===4);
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
  await ctx.setOffline(true);await p.reload();
  await htmlMove(thumbFrame(html),'offline authored HTML thumbnail');
  assert.deepEqual(errors,[]);
  console.log('No injected script ran, no external image request, reduced motion and offline behavior passed.');
 }finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exit(1)});
