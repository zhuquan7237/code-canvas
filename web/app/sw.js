'use strict';
const ROOT = new URL('./', self.location.href);
const CACHE_PREFIX = 'code-canvas-pwa-' + ROOT.pathname + '-';
const RELEASE = '20261205-svg2';
const CACHE = CACHE_PREFIX + RELEASE;
const SHELL = ['./index.html?v=svg2','./styles.css?v=svg2','./app.js?v=svg2','./workbench.js?v=svg2','./library-store.js?v=svg2','./formats.js?v=svg2','./vector-fit.js?v=svg2','./manifest.webmanifest','./icon-coral-64.png','./icon-coral-foreground.png','./icon-coral-touch-180.png','./icon-coral-192.png','./icon-coral-512.png','./icon-coral-maskable-512.png','./vendor/viewer-cache.json'].map(path => new URL(path, ROOT).href);
const VIEWERS = SHELL.at(-1);
let viewersPromise;
function allowedViewer(path){
 return typeof path==='string'&&(/^\.\/(?:pdf-viewer\.js|diagram-viewer\.(?:js|html))$/.test(path)||
  /^\.\/vendor\/pdfjs-[0-9]+\.[0-9]+\.[0-9]+\/(?:[A-Za-z0-9_.-]+\.mjs|(?:cmaps|standard_fonts|iccs|wasm)\/[A-Za-z0-9_.-]+\.(?:bcmap|ttf|pfb|icc|js))$/.test(path));
}
function viewerUrls(cache){
 return viewersPromise ||= cache.match(VIEWERS).then(response=>{
  if(!response)throw new Error('Missing viewer manifest');
  return response.json();
 }).then(entries=>{
  if(!Array.isArray(entries)||entries.length>250||!entries.every(allowedViewer))throw new Error('Invalid viewer manifest');
  return new Set(entries.map(path=>new URL(path,ROOT).href));
 });
}
self.addEventListener('install', event => {
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  const request=url=>new Request(url,{cache:'reload'});
  await cache.addAll(SHELL.map(request));
  const files=[...await viewerUrls(cache)];
  for(let start=0;start<files.length;start+=24)await cache.addAll(files.slice(start,start+24).map(request));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate', event => {
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('message',event=>{
 if(event.data?.type==='code-canvas-revision'&&event.ports[0])event.ports[0].postMessage(RELEASE);
});
self.addEventListener('fetch', event => {
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
 const index=SHELL[0];
 const fromThisCache=key=>caches.open(CACHE).then(cache=>cache.match(key));
 if(request.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===new URL(index).pathname)){
  event.respondWith(fetch(request,{cache:'no-cache'}).then(response=>response.ok?response:fromThisCache(index).then(saved=>saved||response)).catch(()=>fromThisCache(index)));
 }else if(SHELL.includes(url.href)){
  event.respondWith(fromThisCache(request).then(saved=>saved||fetch(request)));
 }else if(allowedViewer('./'+url.pathname.slice(ROOT.pathname.length))&&!url.search){
  event.respondWith(caches.open(CACHE).then(async cache=>{
   const urls=await viewerUrls(cache);
   return urls.has(url.href)?await cache.match(request)||fetch(request):fetch(request);
  }).catch(()=>fetch(request)));
 }
});
