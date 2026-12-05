const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const http=require('node:http');
const {chromium}=require(process.env.CC_PLAYWRIGHT || 'playwright');
const bin=process.env.CC_CHROMIUM_PACKAGE ? require(process.env.CC_CHROMIUM_PACKAGE) : null;
const root=path.join(__dirname,'../../web');
const oldRoot=process.env.CC_OLD_WEB_ROOT?path.resolve(process.env.CC_OLD_WEB_ROOT):null;
let serving=oldRoot||root;
const bytes = (name,s,mimeType='text/plain')=>({name,mimeType,buffer:Buffer.from(s)});
(async()=>{
 const requests=[];
 const server=http.createServer((req,res)=>{
  requests.push(req.url);
  const url=new URL(req.url,'http://localhost');
  const candidate=path.resolve(serving,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(!candidate.startsWith(serving+path.sep)||!fs.existsSync(candidate)){res.writeHead(404);return res.end();}
  const type={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.json':'application/json','.mjs':'text/javascript','.webp':'image/webp','.vtt':'text/vtt'}[path.extname(candidate)];
  res.writeHead(200,{'Content-Type':type||'application/octet-stream'});fs.createReadStream(candidate).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const address='http://127.0.0.1:'+server.address().port+'/app/';
 const browser=await chromium.launch({headless:true,...(bin?{executablePath:await bin.executablePath(),args:bin.args}:{})});
 try{
  const context=await browser.newContext({viewport:{width:320,height:710},acceptDownloads:true});
  const page=await context.newPage();const errors=[];const external=[];page.on('pageerror',e=>errors.push(e.message));
  await context.route('https://example.invalid/**',r=>{external.push(r.request().url());r.abort()});
  await page.addInitScript(()=>{
   if(top!==self)return;
   if(!localStorage.getItem('seed-test')) {
    localStorage.setItem('seed-test','1');
    localStorage.setItem('code-canvas-web:library:v1',JSON.stringify({docs:[{id:'original-id',name:'Original.txt',format:'text',source:'old\r\n'}],current:'original-id'}));
   }
  });
  await page.goto(address+'?lang=en');
  await page.getByText('Original.txt',{exact:true}).waitFor();
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  if(oldRoot){
   assert.equal(await page.locator('#catalog-button').count(),0);
   serving=root;await page.reload();
   await page.locator('#catalog-button').waitFor();
   await page.getByText('Original.txt',{exact:true}).waitFor();
  }
  await page.waitForFunction(()=>document.querySelector('#connection-label')?.textContent==='Offline ready');
  const pwaData=await page.evaluate(async()=>({manifest:await(await fetch('./manifest.webmanifest')).json(),icon:document.querySelector('header .brand img').naturalWidth}));
  assert.equal(pwaData.icon,64);assert.ok(pwaData.manifest.icons.every(icon=>icon.src.includes('coral')));
  await page.locator('#new-button').click();
  await page.locator('#name-input').fill('Declared.csv');
  await page.locator('#name-format').selectOption('csv');
  await page.locator('#name-form button[type=submit]').click();
  await page.locator('#editor').evaluate(target=>{
   const clip=new DataTransfer();clip.setData('text/plain','item,num\na,2');
   target.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,cancelable:true}));
  });
  assert.equal(await page.locator('#format-select').inputValue(),'csv');
  await page.locator('#apply-button').click();await page.locator('#structured-preview table').waitFor();
  await page.locator('#document-menu-button').click();await page.locator('#remove-button').click();await page.locator('#delete-confirm').click();
  await page.waitForFunction(()=>document.querySelectorAll('#documents .doc-open').length===1);
  const list=page.locator('#documents .doc-open');
  await page.locator('#file-picker').setInputFiles([
   bytes('table.csv','part,value\nalpha,12\nbeta,2','text/csv'),
   bytes('Blue.html','<div>Safe block</div><script>document.body.append("RUN");fetch("https://example.invalid/script");</script><img src="https://example.invalid/remote.png">','text/html'),
   bytes('New.txt','old\r\nnew  ','text/plain'),
   bytes('readme.md','# Read me\n\n**bold**','text/markdown'),
   bytes('data.json','{"nested":{"items":[3]}}','application/json'),
   bytes('memo.ipynb','{"nbformat":4,"nbformat_minor":5,"metadata":{},"cells":[{"cell_type":"code","source":["x = 1"],"outputs":[{"output_type":"stream","name":"stdout","text":"saved!\\n"}]}]}','application/json'),
   bytes('pictured.gif',Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64'),'image/gif'),
   bytes('flow.mmd','flowchart TD\n A[Start] --> B[Done]'),
   bytes('offline.pdf',fs.readFileSync(path.join(__dirname,'../../app/src/androidTest/assets/fixtures/report.pdf')),'application/pdf')
  ]);
  await page.waitForFunction(()=>document.querySelectorAll('#documents .doc-open').length===10);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth),true);
  await page.locator('#category').selectOption('data');
  assert.equal(await list.count(),2);
  await page.locator('#catalog-button').click();assert.equal(await page.locator('#catalog-list li').count(),2);
  await page.getByRole('button',{name:/table.csv.*CSV/}).last().click();
  await page.locator('#structured-preview table').waitFor();
  assert.match(await page.locator('#structured-preview').textContent(),/alpha/);
  for(const width of [320,390,660,1000]){
   await page.setViewportSize({width,height:710});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth),true,`preview at ${width}`);
  }
  await page.setViewportSize({width:320,height:710});
  await page.locator('#tab-code').click();
  assert.match(await page.locator('#editor').inputValue(),/beta/);
  await page.locator('#editor').fill('change me');
  await page.locator('#undo-button').click();assert.match(await page.locator('#editor').inputValue(),/beta/);
  await page.locator('#redo-button').click();assert.equal(await page.locator('#editor').inputValue(),'change me');
  await page.locator('#find-button').click();
  await page.locator('#find-needle').fill('change');
  await page.locator('#find-replacement').fill('replace');
  await page.locator('#replace-all').click();
  assert.equal(await page.locator('#editor').inputValue(),'replace me');
  await page.locator('[data-close=find-dialog]').click();
  await page.locator('#library-toggle').click();await page.locator('#category').selectOption('all');
  await page.getByText('Blue.html',{exact:true}).click();
  const safe=page.frameLocator('#preview');await safe.getByText('Safe block',{exact:true}).waitFor();
  assert.equal(await safe.getByText('RUN',{exact:true}).count(),0);assert.deepEqual(external,[]);
  await page.locator('#library-toggle').click();
  await page.getByText('pictured.gif',{exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#structured-preview img')?.naturalWidth===1);
  assert.equal(await page.locator('#tab-code').isDisabled(),true);
  await page.locator('#library-toggle').click();
  await page.getByText('memo.ipynb',{exact:true}).click();await page.locator('#structured-preview').getByText('saved!',{exact:true}).waitFor();
  assert.equal(await page.locator('#tab-code').isDisabled(),true);
  await page.locator('#library-toggle').click();
  await page.getByText('New.txt',{exact:true}).click();
  await page.locator('#document-menu-button').click();
  const download=page.waitForEvent('download');await page.locator('#export-button').click();const file=await download;
  assert.deepEqual(fs.readFileSync(await file.path()),Buffer.from('old\r\nnew  '));
  await page.locator('#compare-button').click();
  await page.locator('#compare-right').selectOption('original-id');
  await page.locator('#compare-form button[type=submit]').click();
  assert.match(await page.locator('#compare-status').textContent(),/Final newline differs/);
  assert.match(await page.locator('#compare-result').textContent(),/new␠␠/);
  await page.locator('#compare-swap').click();assert.match(await page.locator('#compare-result').textContent(),/\+/);
  await page.locator('[data-close=compare-dialog]').click();
  await page.locator('#library-toggle').click();
  await page.locator('#about-button').click();await page.locator('#theme-select').selectOption('dark');
  await page.locator('#about-dialog button[data-text=close]').click();
  await context.setOffline(true);await page.reload();
  await page.getByText('New.txt',{exact:true}).waitFor();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.getByText('flow.mmd',{exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#structured-preview iframe')?.style.visibility==='visible');
  await page.locator('#library-toggle').click();
  await page.getByText('offline.pdf',{exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#structured-preview canvas')?.width>0&&!document.querySelector('#structured-preview canvas').hidden);
  await page.locator('#library-toggle').click();
  assert.equal(await page.locator('#documents .doc-open').count(),10);
  const legacy=await page.evaluate(()=>JSON.parse(localStorage.getItem('code-canvas-web:library:v1')));
  assert.equal(legacy.docs.length,1);
  assert.deepEqual(legacy.docs[0],{id:'original-id',name:'Original.txt',format:'text',source:'old\r\n'});
  assert.deepEqual(errors,[]);
  console.log('Passed: migration, 9-format batch, filters/directory, CSV, editor undo/redo/replace, safe HTML, image and notebook, byte-exact export, EOF diff/swap, 320px width and offline reopen including Mermaid and PDF.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
