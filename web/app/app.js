'use strict';
const strings={
 zh:{
  skip:'跳到工作区',brand:'代码画布',local:'仅在本机',offline:'当前离线',ready:'可离线使用',install:'安装应用',
  installHelp:'在 iPhone／iPad Safari 中点「分享 → 添加到主屏幕」。Android Chrome 可打开菜单选择「安装应用」或「添加到主屏幕」。',
  offlineHelp:'首次打开后等待「可离线使用」。请在相同的浏览器或已安装的网页应用中使用。',
  new:'新建',import:'导入文件',saved:'已保存在本机',unsaved:'未能写入本机',rename:'重命名',export:'导出',remove:'删除文件',
  tabs:'工作区模式',preview:'预览',source:'代码',frame:'代码预览',sandbox:'隔离预览 · 禁用脚本与联网',textPreview:'纯文本预览 · 不执行代码',
  format:'格式',plain:'纯文本',paste:'粘贴',apply:'应用并预览',sourceEditor:'代码编辑器',close:'关闭',name:'文件名',cancel:'取消',
  confirm:'确定',newFile:'新建文件',untitled:'未命名',blank:'在代码页输入或粘贴内容。',deleteConfirm:'确定删除《{name}》？这一操作无法撤销。',
  storedLimit:'最多保存 {number} 个文件。请先导出备份，再删除不需要的文件。',sizeLimit:'文件超过 512 KB，请先缩小文件大小。',
  fileType:'请导入 HTML、SVG 或文本文件。',importError:'未能读取文件。',pasteFallback:'请在下方手动粘贴。',pasteEditor:'请在代码编辑器中手动粘贴。',
  exported:'已发起下载。',imported:'已导入到本机。',storageError:'浏览器未能保存文件，请导出备份。',
  emptyTitle:'从一段代码开始',emptyText:'粘贴一段代码、导入本机文件，或新建一个空白草稿。',lines:'{number} 行',deleted:'已删除文件。',
  plainTag:'文本',characterLimit:'最多支持 524,288 个字符，请缩短内容。',
  settings:'设置',actions:'文件操作',back:'返回文件库',findStudy:'搜索文件或代码',aboutPort:'网页编辑器。文件只存在当前浏览器，不会同步。请导出重要文件。',
  noResults:'没有匹配的文件',noResultsHelp:'换一个文件名或代码关键词试试。',localDrafts:'我的文件 · {number}',canvasControls:'画布控制',
  zoomOut:'缩小',zoomIn:'放大',fitWindow:'适应窗口',fitContent:'适应内容',fitModes:'适应方式',zoomControls:'手动缩放',canvasViewport:'可滚动的画布',
  fullExit:'退出全屏',fullscreen:'全屏',refresh:'刷新',refreshed:'已刷新预览。',viewMode:'文件显示方式',listView:'列表视图',galleryView:'网格视图',
  openActions:'{name} 的文件操作',fitUnavailable:'这个 SVG 的绘制边界无法可靠测量，已保留原画框。',createFromPaste:'创建文件',noPreview:'暂无预览'
 },
 en:{
  skip:'Skip to workspace',brand:'Code Canvas',local:'On this device',offline:'Offline',ready:'Offline ready',install:'Install app',
  installHelp:'On iPhone or iPad, open Safari and choose Share → Add to Home Screen. On Android Chrome, choose Install app or Add to Home screen.',
  offlineHelp:'Wait for the Offline ready indicator on the first visit. Reopen the same browser or installed web app.',
  new:'New',import:'Import file',saved:'Saved on device',unsaved:'Not saved on device',rename:'Rename',export:'Export',remove:'Delete file',
  tabs:'Workspace mode',preview:'Preview',source:'Code',frame:'Code preview',sandbox:'Isolated preview · Scripts and network disabled',textPreview:'Plain text · Code is not executed',
  format:'Format',plain:'Plain text',paste:'Paste',apply:'Apply & preview',sourceEditor:'Code editor',close:'Close',name:'File name',cancel:'Cancel',
  confirm:'Confirm',newFile:'New file',untitled:'Untitled',blank:'Type or paste content in the Code tab.',deleteConfirm:'Delete “{name}”? This cannot be undone.',
  storedLimit:'You can save up to {number} files. Export a backup and delete a file first.',sizeLimit:'This file exceeds 512 KB. Reduce its size and try again.',
  fileType:'Import an HTML, SVG, or text file.',importError:'This file could not be read.',pasteFallback:'Paste manually below.',pasteEditor:'Paste manually in the code editor.',
  exported:'Download started.',imported:'Imported to this device.',storageError:'The browser could not save this file. Export a backup.',
  emptyTitle:'Start with a snippet',emptyText:'Paste a snippet, import a file from your device, or create a blank draft.',lines:'{number} lines',deleted:'File deleted.',
  plainTag:'Text',characterLimit:'The editor accepts up to 524,288 characters. Shorten the file and try again.',
  settings:'Settings',actions:'File actions',back:'Back to files',findStudy:'Search files or code',aboutPort:'Files stay in this browser and do not sync. Export important files to keep a backup.',
  noResults:'No matching files',noResultsHelp:'Try a different file name or a code keyword.',localDrafts:'My files · {number}',canvasControls:'Canvas controls',
  zoomOut:'Zoom out',zoomIn:'Zoom in',fitWindow:'Fit window',fitContent:'Fit content',fitModes:'Fit modes',zoomControls:'Manual zoom',canvasViewport:'Scrollable canvas',
  fullExit:'Exit full screen',fullscreen:'Full screen',refresh:'Refresh',refreshed:'Preview refreshed.',viewMode:'File layout',listView:'List view',galleryView:'Grid view',
  openActions:'File actions for {name}',fitUnavailable:'The artwork bounds could not be measured reliably. Showing the original SVG frame.',createFromPaste:'Create file',noPreview:'No preview yet'
 }
};
const F=globalThis.CanvasFormats,W=globalThis.CanvasWorkbench;
const LIMIT=524288, MAX=500, MAX_FILE=24*1024*1024;
const EDITABLE=['html','svg','markdown','mermaid','json','jsonl','xml','yaml','csv','tsv','code','text'];
const CATEGORIES=['all','web','markup','data','image','pdf','notebook','code','binary'];
const EXTRA={
 zh:{filter:'格式筛选',all:'全部',web:'网页与 SVG',markup:'Markdown 与图表',data:'表格与数据',image:'图片',pdf:'PDF',notebook:'Notebook',code:'代码与文本',binary:'其他文件',catalog:'作品目录',find:'查找替换',gotoLine:'转到行',copyCode:'复制代码',share:'分享文件',compare:'逐行对比',blockChoice:'选择代码块',wholeReply:'保留全文',findText:'查找内容',replaceText:'替换为',matchCase:'区分大小写',findNext:'下一个',replaceOne:'替换当前',replaceAll:'全部替换',before:'原文件',after:'对照文件',swap:'交换',needTwo:'至少需要两份文本文件。',compareLimit:'超过对比上限：每份不多于 1000 行、65,536 字符，每行不超过 1024 字符。',same:'两份文件的文本相同。',diff:'新增 {added} 行，删除 {removed} 行。',newlineDiff:'文件末尾的换行不同。',findMissing:'找不到匹配内容。',changed:'已替换 {number} 处。',savePending:'保存中…',fetchStorage:'正在打开本地作品库…',localReadOnly:'无法打开本地数据库。旧草稿仍可下载，暂不接受写入。',previewOnly:'只读预览 · 原文件不变',unsupported:'浏览器无法预览此格式，仍可下载原文件。',openNative:'打开原文件',unsupportedShare:'这个浏览器不支持分享文件，已改为下载。',batchDone:'已导入 {ok} 个，未导入 {failed} 个。',copied:'已复制代码。',visibleCount:'作品 · {shown}/{total}',linePrompt:'输入行号',storageConflict:'另一个标签页已修改文件。请先导出当前稿，再刷新核对。'},
 en:{filter:'Format filter',all:'All',web:'Web & SVG',markup:'Markdown & diagrams',data:'Tables & data',image:'Images',pdf:'PDF',notebook:'Notebook',code:'Code & text',binary:'Other files',catalog:'Directory',find:'Find and replace',gotoLine:'Go to line',copyCode:'Copy code',share:'Share file',compare:'Compare text',blockChoice:'Choose a code block',wholeReply:'Keep entire reply',findText:'Find text',replaceText:'Replace with',matchCase:'Match case',findNext:'Find next',replaceOne:'Replace current',replaceAll:'Replace all',before:'Original file',after:'File to compare',swap:'Swap',needTwo:'At least two text files are needed.',compareLimit:'The limit is 1,000 lines or 65,536 characters per file and 1,024 characters per line.',same:'The text is identical.',diff:'{added} lines added, {removed} removed.',newlineDiff:'Final newline differs.',findMissing:'No matches.',changed:'Replaced {number} matches.',savePending:'Saving…',fetchStorage:'Opening local workspace…',localReadOnly:'The local database could not open. You can export existing drafts, but changes are disabled.',previewOnly:'Read-only preview · Original unchanged',unsupported:'This browser cannot preview this format. You can still download the original.',openNative:'Open original file',unsupportedShare:'File sharing is not supported here. Downloading instead.',batchDone:'Imported {ok}; skipped {failed}.',copied:'Code copied.',visibleCount:'Files · {shown}/{total}',linePrompt:'Enter a line number',storageConflict:'Another tab changed this file. Export the current draft, then reload to review.'}
};
Object.assign(strings.zh,EXTRA.zh,{sizeLimit:'文本最大 512 KiB，单个图片或 PDF 最大 24 MiB。',fileType:'文件类型无法确认。',aboutPort:'作品保存在这个浏览器，不同步到安卓。建议导出重要文件。HTML 和 SVG 预览不允许运行用户脚本。'});
Object.assign(strings.en,EXTRA.en,{sizeLimit:'Text files are limited to 512 KiB and images or PDFs to 24 MiB each.',fileType:'The file type could not be identified.',aboutPort:'Files stay in this browser and do not sync with Android. Export important files. User scripts are blocked in HTML and SVG previews.'});
Object.assign(strings.zh,{undo:'撤销',redo:'重做',selectDiff:'请选择两个不同的文件。',editorKeys:'常用代码符号',theme:'主题',system:'跟随系统',light:'浅色',dark:'深色'});
Object.assign(strings.en,{undo:'Undo',redo:'Redo',selectDiff:'Choose two different files.',editorKeys:'Common code symbols',theme:'Theme',system:'System',light:'Light',dark:'Dark'});
const STORAGE='code-canvas-web:library:v1', PREF='code-canvas-web:';
const TYPES=new Set(EDITABLE);
const htmlLike=/^\s*(?:<!doctype\s+html\b|<!--|<\/?(?:html|body|head|style|script|div|main|article|section|h[1-6]|p|span|pre|button|input|img|video|canvas|table|form)\b)/i;
const svgLike=/^\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg(?:\s|>)/i;
const knownExt=/\.(html?|svg|txt|md|css|js|json|xml)$/i;
const $=id=>document.getElementById(id);
function prefsGet(key){try{return localStorage.getItem(key);}catch{return null;}}
function prefsSet(key,value){try{localStorage.setItem(key,value);return true;}catch{return false;}}
const requested=new URLSearchParams(location.search).get('lang');
let lang=requested==='en'||requested==='zh'?requested:prefsGet(PREF+'lang')==='en'?'en':'zh';
let theme=['light','dark'].includes(prefsGet(PREF+'theme'))?prefsGet(PREF+'theme'):'system';
let layout=prefsGet(PREF+'layout')==='list'?'list':'grid';
let libraryStore=null, storageReady=false, loading=true, saveEpoch=0;
let category='all', lastBlobUrl=null, previewDispose;
let editorUndo=[],editorRedo=[],lastLines=0,searchTimer;
let saveOK=true, tab='preview', fit='window', zoom=1, baseFit='window', fullscreen=false, offlineReady=false;
let toastTimer,persistTimer,installPrompt,naming,pendingDelete,renderedKey,menuOpenedBy,libraryFocus,previousFocus,prepared,libraryScroll=0;
const t=(key,args={})=>(strings[lang][key]||key).replace(/\{(\w+)\}/g,(_,name)=>args[name]??'');
const tag=format=>format==='text'?t('plainTag'):(F?.info(format)?.label||format.toUpperCase());
const isReadOnly=doc=>Boolean(doc && (doc.format==='notebook'||doc.binary));
const categoryOf=doc=>['html','svg'].includes(doc.format)?'web':['markdown','mermaid'].includes(doc.format)?'markup':['json','jsonl','xml','yaml','csv','tsv'].includes(doc.format)?'data':['image','gif'].includes(doc.format)?'image':['pdf','notebook'].includes(doc.format)?doc.format:doc.binary?'binary':'code';
const categoryText=kind=>t(kind);
function populateOptions(el,values,label) {
 const selected=el.value;el.replaceChildren();
 for(const k of values){const opt=document.createElement('option');opt.value=k;opt.textContent=label(k);el.append(opt);}
 if(values.includes(selected))el.value=selected;
}
function refreshOptions(){
 for(const el of [$('category'),$('catalog-category')]){populateOptions(el,CATEGORIES,categoryText);el.value=category;}
 for(const id of ['format-select','name-format'])populateOptions($(id),EDITABLE,tag);
 populateOptions($('theme-select'),['system','light','dark'],t);$('theme-select').value=theme;document.documentElement.dataset.theme=theme;
 if(F?.accept)$('file-picker').accept=F.accept;
}

const makeId=()=>globalThis.crypto?.randomUUID?.()||'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const validName=value=>(typeof value==='string'?value.replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g,' ').trim().slice(0,80):'')||t('untitled');
function readState(raw){
 try{
  const data=JSON.parse(raw);
  if(!Array.isArray(data?.docs))return {docs:[],current:null};
  const seen=new Set();
  const docs=data.docs.filter(d=>d&&d.sample!==true&&typeof d.id==='string'&&d.id.length<=100&&!seen.has(d.id)&&seen.add(d.id)&&TYPES.has(d.format)&&typeof d.source==='string'&&d.source.length<=LIMIT)
   .slice(0,MAX).map(d=>({id:d.id,name:validName(d.name),format:d.format,source:d.source}));
  return {docs,current:docs.some(d=>d.id===data.current)?data.current:null};
 }catch{return {docs:[],current:null};}
}
const state=readState(prefsGet(STORAGE));
const current=()=>state.docs.find(d=>d.id===state.current);
function toast(key,args){
 $('status').textContent=t(key,args);
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('status').textContent='',4000);
}
function persist(){
 clearTimeout(persistTimer);persistTimer=undefined;
 if(!storageReady||!libraryStore)return false;
 const epoch=++saveEpoch;
 $('save-state').textContent=t('savePending');
 libraryStore.save(state).then(()=>{
  if(epoch!==saveEpoch)return;
  saveOK=true;$('save-state').textContent=t('saved');
 }).catch(error=>{
  if(epoch!==saveEpoch)return;
  saveOK=false;$('save-state').textContent=t('unsaved');
  toast(error?.name==='LibraryConflictError'?'storageConflict':'storageError');
 });
 return true;
}
function queueSave(){clearTimeout(persistTimer);persistTimer=setTimeout(persist,150);}
function flushPending(){if(persistTimer!==undefined)persist();}
window.addEventListener('pagehide',flushPending);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushPending();});
function updateConnection(){$('connection').dataset.state=navigator.onLine?'online':'offline';$('connection-label').textContent=t(navigator.onLine?offlineReady?'ready':'local':'offline');}
function localize(){
 document.documentElement.lang=lang==='zh'?'zh-CN':'en';
 document.title=t('brand')+(lang==='zh'?' · Code Canvas':' · Web workspace');
 for(const n of document.querySelectorAll('[data-text]'))n.textContent=t(n.dataset.text);
 for(const n of document.querySelectorAll('[data-label]'))n.setAttribute('aria-label',t(n.dataset.label));
 for(const n of document.querySelectorAll('[data-title]'))n.title=t(n.dataset.title);
 $('language-button').lang=lang==='en'?'zh-CN':'en';$('language-button').textContent=lang==='en'?'中文':'English';
 $('search').placeholder=t('findStudy');$('save-state').textContent=t(saveOK?'saved':'unsaved');
 refreshOptions();updateConnection();updateViewportLabels();
}
const BLOCK = new Set(['script','noscript','link','meta','base','iframe','frame','frameset','object','embed','portal','fencedframe','foreignobject','template','handler','discard']);
const URL_ATTR = new Set(['href','src','srcset','imagesrcset','srcdoc','action','formaction','data','poster','background','ping','cite','manifest','longdesc','codebase','classid','profile','archive','target','download','attributionsrc','itemid','itemtype','itemprop','lowsrc','dynsrc','urn']);
const LOCAL_FRAGMENT = /^#[^\s"'<>]*$/;
const INLINE_MEDIA = /^data:(?:image\/(?:png|jpe?g|gif|webp|avif|bmp|x-icon)|audio\/(?:ogg|wav|mp3|mpeg|webm)|video\/(?:mp4|webm|ogg));base64,[a-z0-9+/=\s]+$/i;
const SAFE_ANIMATION = /^(?:[dxy]|opacity|stroke(?:-width|-dashoffset|-dasharray|-opacity)?|fill(?:-opacity)?|(?:cx|cy|r|rx|ry|fr)|(?:x|y)[12]|width|height|viewbox|offset|stop-color|stop-opacity|flood-(?:color|opacity)|transform|gradienttransform|patterntransform|points|rotate|visibility|display|stddeviation|basefrequency|values|scale)$/i;
const VISUAL_ANIMATION = /<(?:animate(?:transform|motion|color)?|set|video)\b|@(?:-webkit-)?keyframes\b|(?:^|[;{\s])(?:-webkit-)?animation(?:-name)?\s*:/i;
const SCRIPT_MARKERS = /<(?:[\w.-]+:)?script\b|\son[a-z]+\s*=/i;
const PAGE_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; media-src data:; font-src data:; base-uri 'none'; form-action 'none'; object-src 'none'; connect-src 'none'; frame-src 'none'; script-src 'none'";
function scrubVisualTree(template) {
  for (const node of template.content.querySelectorAll('*')) {
    const tag = node.localName.toLowerCase();
    if (BLOCK.has(tag) || (['animate','set','animatetransform','animatecolor'].includes(tag) && !SAFE_ANIMATION.test(node.getAttribute('attributeName') || ''))) {
      node.remove();
      continue;
    }
    // Use inline playback on mobile without requesting an OS/player takeover.
    if(tag==='video'){node.setAttribute('playsinline','');if(node.hasAttribute('autoplay'))node.setAttribute('muted','');}
    for (const attr of [...node.attributes]) {
      const k = attr.localName.toLowerCase();
      const val = attr.value.trim();
      if (k.startsWith('on') || k === 'autofocus' || k === 'is' || k === 'xmlns') {
        node.removeAttributeNode(attr);
      } else if (URL_ATTR.has(k)) {
        const isSvgReference = k === 'href' && node.namespaceURI === 'http://www.w3.org/2000/svg'
          && tag !== 'a' && LOCAL_FRAGMENT.test(val);
        const isInlineMedia = ['img','image','audio','video','source'].includes(tag) && ['src','href','poster'].includes(k) && INLINE_MEDIA.test(val);
        if (!isSvgReference && !isInlineMedia) node.removeAttributeNode(attr);
      }
    }
  }
  return template;
}
function isolatedTree(source) {
  // Template content is inert while parsing; user markup is never attached to the app DOM.
  const template = document.createElement('template');
  template.innerHTML = source;
  return scrubVisualTree(template);
}
const NAMESPACED_SVG = /^<(?:[A-Za-z_][\w.-]*:)?svg(?=[\s/>])/;
function svgTree(source) {
 const html=isolatedTree(source);
 const root=html.content.querySelector('svg');
 if(root?.namespaceURI===SVG_NS) {
  html.content.replaceChildren(root);
  return {template:html,root};
 }
 // Inline HTML understands only unprefixed <svg>. A valid SVG XML document can
 // instead use a namespace prefix on its root and children. Normalize just
 // that case, copying no DTD, processing instructions or foreign elements.
 const start=source.trimStart().replace(/^(?:(?:<\?[^>]*\?>|<!--[\s\S]*?-->)\s*)*/, '');
 const template=document.createElement('template');
 if(!NAMESPACED_SVG.test(start)||/<!DOCTYPE|<!ENTITY/i.test(source))return {template,root:null};
 const parsed=new DOMParser().parseFromString(source,'image/svg+xml').documentElement;
 if(parsed.localName!=='svg'||parsed.namespaceURI!==SVG_NS)return {template,root:null};
 // Create inside the template’s inert document, never in the app document.
 // Use an explicit stack so a nested SVG cannot overflow the JS call stack.
 function cloneElement(node) {
  const clone=template.content.ownerDocument.createElementNS(SVG_NS,node.localName);
  for(const a of node.attributes) {
   if(!a.namespaceURI)clone.setAttribute(a.localName,a.value);
   else if(a.namespaceURI==='http://www.w3.org/1999/xlink'||a.namespaceURI==='http://www.w3.org/XML/1998/namespace')clone.setAttributeNS(a.namespaceURI,a.name,a.value);
  }
  return clone;
 }
 const svg=cloneElement(parsed), stack=[[parsed,svg]];
 template.content.append(svg);
 while(stack.length){
  const [from,to]=stack.pop();
  for(const child of from.childNodes){
   if(child.nodeType===1&&child.namespaceURI===SVG_NS){
    const item=cloneElement(child);to.append(item);stack.push([child,item]);
   }else if(child.nodeType===3||child.nodeType===4)to.append(child.nodeValue);
  }
 }
 scrubVisualTree(template);
 return {template,root:svg};
}
const SVG_SHELL='html,body{margin:0;width:100%;height:100%;overflow:hidden}body>svg:first-of-type{display:block;width:100%!important;height:100%!important}';
const HTML_SHELL='html{min-height:100%;color-scheme:light dark}body{margin:0;overflow-wrap:anywhere}img,video,Svg{max-width:100%}svg{height:auto}pre{max-width:100%;overflow:auto}';
function prepareSvg(source){
 const {template,root}=svgTree(source);
 if(!root)return {template,root:null,bounds:null};
 const frame=declaredFrame(root);
 root.setAttribute('viewBox',frame.join(' '));
 root.setAttribute('xmlns',SVG_NS);
 return {template,root,frame,bounds:contentFrame(root,frame)};
}
function markupFor(source,format,scaleFit){
 let template;
 if(format==='svg'){
  if(prepared?.source!==source)prepared={source,...prepareSvg(source)};
  ({template}=prepared);
  if(prepared.root)prepared.root.setAttribute('viewBox',(scaleFit==='content'&&prepared.bounds?prepared.bounds:prepared.frame).join(' '));
 }else template=isolatedTree(source);
 return framePage(template,format);
}
function framePage(template,format,thumb=false){
 // CSP precedes every source-derived element; the iframe is origin-opaque and scripts are off.
 const extra=thumb?'html{overflow:hidden}body{pointer-events:none}':'';
 return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+PAGE_CSP+'"><style>'+HTML_SHELL+(format==='svg'?SVG_SHELL:'')+extra+'</style><body>'+template.innerHTML+'</body>';
}
function renderPreview(force=false){
 const doc=current();
 const format=doc?.format||'text', source=doc?.source||'';
 if(format==='svg'&&baseFit==='content'&&prepared?.source!==source){
  prepared={source,...prepareSvg(source)};
  if(!prepared.bounds){baseFit='window';if(fit==='content')fit='window';}
 }
 if(format==='svg'&&source.trim()&&prepared?.source!==source)prepared={source,...prepareSvg(source)};
 const unrenderableSvg=format==='svg'&&source.trim()&&!prepared?.root;
 const visual=(format==='html'||format==='svg'&&!unrenderableSvg)&&source.trim();
 const structured=Boolean(doc&&(doc.binary||(!unrenderableSvg&&!visual&&source.trim()&&!['text','code'].includes(format))));
 const key=(doc?.id||'')+'\0'+format+'\0'+source+'\0'+(format==='svg'?baseFit:'window')+'\0'+lang;
 if(force||key!==renderedKey){
  renderedKey=key;
  previewDispose?.();previewDispose=null;
  if(lastBlobUrl){URL.revokeObjectURL(lastBlobUrl);lastBlobUrl=null;}
  $('preview').hidden=!visual;$('plain-preview').hidden=Boolean(visual||structured);$('structured-preview').hidden=!structured;
  const structuredRoot=$('structured-preview');structuredRoot.replaceChildren();
  if(!visual)$('preview').removeAttribute('srcdoc');
  if(visual)$('preview').srcdoc=markupFor(source,format,baseFit);
  else if(structured){
   if(doc.binary&&doc.blob){
    lastBlobUrl=URL.createObjectURL(doc.blob);
    if(['image','gif'].includes(format)&&doc.blob.type.startsWith('image/')){
     const img=document.createElement('img');img.alt=doc.name;img.src=lastBlobUrl;
     img.addEventListener('error',()=>{const span=document.createElement('p');span.textContent=t('unsupported');img.replaceWith(span);},{once:true});
     structuredRoot.append(img);
    }else if(format==='pdf'&&globalThis.CodeCanvasPdf?.mount){
     previewDispose=CodeCanvasPdf.mount(structuredRoot,doc.blob,{locale:lang});
    }else{const span=document.createElement('p');span.textContent=t('unsupported');structuredRoot.append(span);}
    const anchor=document.createElement('a');anchor.href=lastBlobUrl;
    anchor.textContent=format==='pdf'?t('openNative'):t('export');
    if(format==='pdf'){anchor.target='_blank';anchor.rel='noopener noreferrer';}else anchor.download=doc.name;
    structuredRoot.append(anchor);
   }else if(format==='mermaid'&&globalThis.CodeCanvasDiagram?.mount){
    previewDispose=CodeCanvasDiagram.mount(structuredRoot,source,{locale:lang});
   }else if(F?.render){
    const result=F.render({kind:format,source,name:doc.name,lang,document,onJump:line=>{if(!isReadOnly(doc)){selectTab('code',true);goToLine(line);}}});
    if(result?.element)structuredRoot.append(result.element);
   }else structuredRoot.textContent=source;
  }else $('plain-preview').textContent=unrenderableSvg?t('unrenderableSvg'):(source||t('blank'));
 }
 $('preview-wrap').dataset.format=format;
 $('preview-description').textContent=doc?tag(format):'';
 $('preview-security').textContent=t(visual?(SCRIPT_MARKERS.test(source)?(format==='svg'?'svgScriptNote':'scriptMotionNote'):'sandbox'):structured?'previewOnly':'textPreview');
 $('fit-content').hidden=format!=='svg'||!visual;
 updateViewportLabels();
}
function updateViewportLabels(){
 $('fit-window').setAttribute('aria-pressed',String(fit==='window'));
 $('fit-content').setAttribute('aria-pressed',String(fit==='content'));
 $('fullscreen-button').setAttribute('aria-pressed',String(fullscreen));
 $('fullscreen-button').querySelector('[data-text]').textContent=t(fullscreen?'fullExit':'fullscreen');
 $('zoom-in').disabled=zoom>=3;
 $('zoom-out').disabled=zoom<=.5;
 $('zoom-value').textContent=Math.round(zoom*100)+'%';
}
function paintViewport(recenter=false){
 const view=$('preview-wrap'), spacer=$('preview-spacer'), content=$('preview-content');
 // Keep SVG controls clickable at fit; the outer viewport receives drag when zoomed.
 view.dataset.pan=String(zoom>1);
 const w=view.clientWidth,h=view.clientHeight;
 if(!w||!h)return;
 const x=(view.scrollLeft+w/2)/Math.max(w,view.scrollWidth), y=(view.scrollTop+h/2)/Math.max(h,view.scrollHeight);
 content.style.width=w+'px';content.style.height=h+'px';content.style.transform='scale('+zoom+')';
 spacer.style.width=Math.max(1,Math.round(w*zoom))+'px';spacer.style.height=Math.max(1,Math.round(h*zoom))+'px';
 spacer.style.marginInlineStart=zoom<1?Math.round((w*(1-zoom))/2)+'px':'0';
 spacer.style.marginBlockStart=zoom<1?Math.round((h*(1-zoom))/2)+'px':'0';
 if(zoom<=1){view.scrollLeft=0;view.scrollTop=0;}
 else if(recenter){
  view.scrollLeft=Math.round(view.scrollWidth*x-w/2);view.scrollTop=Math.round(view.scrollHeight*y-h/2);
 }
}
new ResizeObserver(()=>paintViewport()).observe($('preview-wrap'));
function setFit(mode,announce=true){
 if(mode==='content'){
  const doc=current();
  if(doc?.format!=='svg'||!doc.source.trim())return;
  if(prepared?.source!==doc.source)prepared={source:doc.source,...prepareSvg(doc.source)};
  if(!prepared.bounds){if(announce)toast('fitUnavailable');return;}
 }
 fit=baseFit=mode;zoom=1;renderPreview();paintViewport();
}
function manualZoom(step){
 zoom=Math.max(.5,Math.min(3,zoom+step));fit='manual';updateViewportLabels();paintViewport(true);
}
function setFullscreen(on){
 if(fullscreen===on)return;
 fullscreen=on;$('preview-panel').classList.toggle('fullscreen',on);
 document.body.classList.toggle('immersive',on);
 document.querySelector('.nav').inert=on;document.querySelector('.mode-toggle').inert=on;
 updateViewportLabels();paintViewport();
 $('fullscreen-button').focus({preventScroll:true});
}
window.addEventListener('keydown',event=>{if(event.key==='Escape'&&fullscreen){event.preventDefault();setFullscreen(false);}});
function selectTab(next,focus=false){
 if(next==='code'&&isReadOnly(current()))next='preview';
 const old=tab;
 if(next!=='preview'&&fullscreen)setFullscreen(false);
 tab=next;
 for(const name of ['preview','code']){
  const yes=next===name;
  $('tab-'+name).setAttribute('aria-selected',String(yes));$('tab-'+name).tabIndex=yes?0:-1;
  $(name+'-panel').hidden=!yes;
 }
 if(old!==next)animate($(next+'-panel'),'tab-enter');
 if(next==='preview'){renderPreview();paintViewport();}
 if(focus)$('tab-'+next).focus();
}
function animate(el,klass){
 el.classList.remove(klass);void el.offsetWidth;el.classList.add(klass);
}
function route(detail,moveFocus=true){
 if(!detail){
  if(fullscreen)setFullscreen(false);
  previewDispose?.();previewDispose=null;
  if(lastBlobUrl){URL.revokeObjectURL(lastBlobUrl);lastBlobUrl=null;}
  $('preview').removeAttribute('srcdoc');$('structured-preview').replaceChildren();renderedKey=undefined;
 }
 $('workspace').dataset.screen=detail?'detail':'library';
 syncLiveThumbs();
 for(const id of ['library-toggle','document-title','document-tools','studio'])$(id).hidden=!detail;
 for(const id of ['library-title','library-tools','library'])$(id).hidden=detail;
 animate($(detail?'studio':'library'),detail?'screen-enter':'library-enter');
 if(detail)paintViewport();
 window.scrollTo(0,detail?0:libraryScroll);
 if(moveFocus)(detail?$('document-title'):libraryFocus?.isConnected?libraryFocus:$('new-button')).focus({preventScroll:true});
}
function openDetail(doc,mode='preview'){
 if($('workspace').dataset.screen!=='detail'){
  libraryScroll=window.scrollY;libraryFocus=document.activeElement;
  if(history.state?.codeCanvasDetail!==true)history.pushState({codeCanvasDetail:true},'','#file');
 }
 state.current=doc.id;fit=baseFit='window';zoom=1;prepared=null;renderedKey=undefined;
 $('preview').removeAttribute('srcdoc');
 $('document-title').textContent=doc.name;
 $('editor').value=doc.source||'';$('format-select').value=doc.format;
 $('tab-code').disabled=isReadOnly(doc);$('editor').readOnly=!storageReady||isReadOnly(doc);
 if(isReadOnly(doc))mode='preview';
 editorUndo=[];editorRedo=[];syncHistory();syncCount();persist();selectTab(mode);route(true);
}
function leaveDetail(){
 flushPending();renderLibrary();route(false);
 if(history.state?.codeCanvasDetail===true)history.back();
}
window.addEventListener('popstate',event=>{
 if(event.state?.codeCanvasDetail&&current())openDetail(current());
 else{renderLibrary();route(false);}
});
if(history.state?.codeCanvasDetail||location.hash==='#file')history.replaceState(null,'',location.pathname+location.search);
function formatBytes(value){
 const bytes=typeof value==='number'?value:new TextEncoder().encode(value||'').length;
 return bytes<1024?bytes+' B':(bytes/1024).toLocaleString(lang,{maximumFractionDigits:1})+' KB';
}
Object.assign(strings.zh,{
 scriptMotionNote:'样式动画可播放；此文件里的 JavaScript 未运行，脚本驱动的动画或按钮仍需安卓版。',
 svgScriptNote:'此 SVG 包含脚本。网页只绘制图形并播放 CSS 和 SVG 原生动画，不执行文件里的 JavaScript；由脚本驱动的按钮、拖动和声音不会响应。原文件未改动。',
 unrenderableSvg:'没有找到可绘制的 SVG 根元素。可以切到「代码」检查源文件；原文件仍可导出。'
});
Object.assign(strings.en,{
 scriptMotionNote:'Style animations can play. This file’s JavaScript is blocked; use Android for script-driven motion or controls.',
 svgScriptNote:'This SVG contains scripts. Web preview renders the artwork and plays CSS and native SVG animations, but JavaScript-driven buttons, dragging and sound are inactive. The original file is unchanged.',
 unrenderableSvg:'No renderable SVG root was found. Check the source in the Code tab; the original file is still exportable.'
});
const thumbCache=new Map();
const thumbMotionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
const liveThumbs=new Map(), seenThumbs=new Set();
const THUMB_WIDTH=640,THUMB_HEIGHT=480,MAX_LIVE=6;
function fitLiveThumb(target){
 const iframe=target.firstElementChild;if(!iframe)return;
 const factor=target.clientWidth/THUMB_WIDTH;if(factor)iframe.style.transform='scale('+factor+')';
}
const thumbResize=new ResizeObserver(entries=>entries.forEach(e=>fitLiveThumb(e.target)));
function stopLiveThumb(target){
 if(target.firstElementChild){
  thumbResize.unobserve(target);
  target.replaceChildren();
  delete target.dataset.live;
 }
}
function syncLiveThumbs(){
 const run=$('workspace').dataset.screen==='library'&&layout==='grid'&&!document.hidden&&!thumbMotionPreference.matches;
 const visible=new Set(run?[...seenThumbs].filter(el=>el.isConnected).slice(0,MAX_LIVE):[]);
 for(const [target,doc] of liveThumbs){
  if(!visible.has(target)){stopLiveThumb(target);continue;}
  if(target.firstElementChild)continue;
  const isSvg=doc.format==='svg';
  const {template,root}=isSvg?svgTree(doc.source):{template:isolatedTree(doc.source)};
  if(!VISUAL_ANIMATION.test(template.innerHTML)){thumbObserver?.unobserve(target);seenThumbs.delete(target);liveThumbs.delete(target);target.remove();continue;}
  if(root){
   root.setAttribute('viewBox',declaredFrame(root).join(' '));
   root.setAttribute('xmlns',SVG_NS);
  }
  const iframe=document.createElement('iframe');
  iframe.title=doc.name;iframe.tabIndex=-1;
  iframe.setAttribute('sandbox','');iframe.referrerPolicy='no-referrer';
  iframe.width=THUMB_WIDTH;iframe.height=THUMB_HEIGHT;
  iframe.srcdoc=framePage(template,doc.format,true);
  target.append(iframe);target.dataset.live='true';thumbResize.observe(target);fitLiveThumb(target);
 }
}
const thumbObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const e of entries){
  if(e.isIntersecting&&e.intersectionRatio>=.18)seenThumbs.add(e.target);
  else seenThumbs.delete(e.target);
 }
 syncLiveThumbs();
},{threshold:[0,.18]}):null;
function clearLiveThumbs(){
 thumbObserver?.disconnect();
 for(const target of liveThumbs.keys())stopLiveThumb(target);
 seenThumbs.clear();liveThumbs.clear();
}
thumbMotionPreference.addEventListener?.('change',syncLiveThumbs);
document.addEventListener('visibilitychange',syncLiveThumbs);

function thumbFor(doc){
 if(doc.binary&&['image','gif'].includes(doc.format)&&doc.blob?.type?.startsWith('image/')){
  if(!thumbCache.has(doc.id))thumbCache.set(doc.id,{url:URL.createObjectURL(doc.blob)});
  return thumbCache.get(doc.id).url;
 }
 if(doc.format!=='svg'||!doc.source?.trim()||doc.source.length>131072)return null;
 const previous=thumbCache.get(doc.id);
 if(previous?.source===doc.source)return previous.url;
 if(previous)URL.revokeObjectURL(previous.url);
 const {root:svg}=svgTree(doc.source);
 if(!svg)return null;
 svg.setAttribute('viewBox',declaredFrame(svg).join(' '));
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
 thumbCache.set(doc.id,{source:doc.source,url});
 return url;
}
function renderLibrary(){
 if($('catalog-dialog').open)renderCatalog();
 const term=$('search').value.trim().toLocaleLowerCase(lang);
 const all=state.docs, matching=all.filter(d=>(category==='all'||categoryOf(d)===category)&&(!term||(d.name+' '+tag(d.format)+' '+(d.source||'')).toLocaleLowerCase(lang).includes(term)));
 for(const [id,thumb] of thumbCache)if(!all.some(d=>d.id===id)){URL.revokeObjectURL(thumb.url);thumbCache.delete(id);}
 $('document-count').textContent=loading?t('fetchStorage'):matching.length===all.length?t('localDrafts',{number:all.length}):t('visibleCount',{shown:matching.length,total:all.length});
 const list=$('documents');list.dataset.view=layout;
 $('view-list').setAttribute('aria-pressed',String(layout==='list'));$('view-grid').setAttribute('aria-pressed',String(layout==='grid'));
 clearLiveThumbs();list.replaceChildren();
 for(const doc of matching){
  const li=document.createElement('li');li.className='document';
  const open=document.createElement('button');open.className='doc-open';open.type='button';open.dataset.docId=doc.id;
  const preview=document.createElement('span');preview.className='thumbnail';preview.dataset.kind=doc.format;preview.setAttribute('aria-hidden','true');
  const url=layout==='grid'?thumbFor(doc):null;
  if(url){const image=document.createElement('img');image.src=url;image.alt='';image.loading='lazy';preview.append(image);}
  else preview.textContent=layout==='list'?tag(doc.format):(doc.source||'').trim().split('\n').slice(0,4).join('\n').slice(0,175)||t('noPreview');
  const labels=document.createElement('span');labels.className='doc-labels';
  const title=document.createElement('strong');title.textContent=doc.name;
  const meta=document.createElement('span');meta.className='doc-meta';
  const badge=document.createElement('span');badge.className='badge';badge.dataset.kind=doc.format;badge.textContent=tag(doc.format);
  meta.append(badge,document.createTextNode(' '+formatBytes(doc.modified?doc.source:doc.blob?.size??doc.source)));labels.append(title,meta);
  open.append(preview,labels);
  const more=document.createElement('button');more.type='button';more.className='control icon doc-menu';more.dataset.moreId=doc.id;
  more.setAttribute('aria-label',t('openActions',{name:doc.name}));more.textContent='⋮';
  li.append(open,more);list.append(li);
  if(layout==='grid'&&thumbObserver&&['html','svg'].includes(doc.format)&&doc.source?.length<=131072&&VISUAL_ANIMATION.test(doc.source)){
   const target=document.createElement('span');target.className='live-thumb';
   target.setAttribute('aria-hidden','true');target.inert=true;
   li.append(target);liveThumbs.set(target,doc);thumbObserver.observe(target);
  }
 }
 $('empty').hidden=matching.length>0;
 $('empty-title').textContent=t(term||category!=='all'?'noResults':'emptyTitle');$('empty-text').textContent=t(term||category!=='all'?'noResultsHelp':'emptyText');$('empty-new').hidden=Boolean(term||category!=='all'||!storageReady);
}
function guessFormat(source,name='',mime='',bytes){
 return F?.detect({source,name,mime,bytes})||(/\.svg$/i.test(name)||svgLike.test(source.slice(0,4096))?'svg':/\.html?$/i.test(name)||htmlLike.test(source.slice(0,4096))?'html':'text');
}
function addDoc(name,format,source='',mode='preview',extra={},open=true){
 if(!storageReady){toast('localReadOnly');return null;}
 if(state.docs.length>=MAX){toast('storedLimit',{number:MAX});return null;}
 const now=Date.now(),doc={id:makeId(),name:validName(name),format,source,createdAt:now,updatedAt:now,...extra};
 state.docs.unshift(doc);if(open)openDetail(doc,mode);return doc;
}
function syncCount(){
 const editor=$('editor'),n=editor.value.split('\n').length;
 $('source-count').textContent=t('lines',{number:n.toLocaleString(lang)});
 const gutter=$('line-numbers'),visible=Math.min(20000,n);
 if(lastLines!==visible){gutter.textContent=Array.from({length:visible},(_,i)=>i+1).join('\n');lastLines=visible;}
 gutter.scrollTop=editor.scrollTop;
}
$('editor').addEventListener('scroll',()=>{$('line-numbers').scrollTop=$('editor').scrollTop;},{passive:true});
$('editor-keys').addEventListener('click',event=>{
 const key=event.target.closest('[data-token]')?.dataset.token,doc=current(),editor=$('editor');
 if(!key||!doc||!storageReady||isReadOnly(doc))return;
 const a=editor.selectionStart,b=editor.selectionEnd;
 const val=key==='tab'?'  ':key.length===2?key[0]+editor.value.slice(a,b)+key[1]:key;
 if(editor.value.length+val.length-(b-a)>LIMIT)return;
 editor.focus();editor.setRangeText(val,a,b,'end');if(key.length===2)editor.setSelectionRange(a+1,b+1);
 updateEditor();
});
function syncHistory(){
 $('undo-button').disabled=!storageReady||!editorUndo.length;
 $('redo-button').disabled=!storageReady||!editorRedo.length;
}
function retainEdit(stack,entry){
 stack.push(entry);
 let total=stack.reduce((n,e)=>n+e.length,0);
 while(stack.length>24||total>1500000&&stack.length>1)total-=stack.shift().length;
}
function updateEditor({record=true}={}){
 const doc=current();if(!doc||!storageReady||isReadOnly(doc))return;
 const source=$('editor').value;
 if(source.length>LIMIT){$('editor').value=source.slice(0,LIMIT);toast('characterLimit');}
 if(record&&W.sameLines(doc.source)!==$('editor').value){retainEdit(editorUndo,W.sameLines(doc.source));editorRedo=[];}
 doc.source=doc.newline&&doc.newline!=='\n'?$('editor').value.replace(/\n/g,doc.newline):$('editor').value;doc.updatedAt=Date.now();doc.modified=true;syncHistory();syncCount();queueSave();
}
function insertPaste(text){
 const doc=current(), editor=$('editor');if(!doc||typeof text!=='string')return;
 if(editor.value.length+text.length-(editor.selectionEnd-editor.selectionStart)>LIMIT){toast('characterLimit');return;}
 if(!storageReady||isReadOnly(doc))return;
 // Keep the explicit file type when the first content is pasted.
 editor.setRangeText(text,editor.selectionStart,editor.selectionEnd,'end');updateEditor();
}
function createFromPaste(text,hint=''){
 if(!text.trim())return;
 if(text.length>LIMIT||new TextEncoder().encode(text).length>LIMIT){toast('sizeLimit');return;}
 const format=guessFormat(text,hint?'snippet.'+hint:'');
 addDoc(t('untitled'),format,text);
}
function openMenu(from,doc){
 if(doc)state.current=doc.id;
 if(!current())return;
 menuOpenedBy=from;$('document-menu').showModal();
}
function showName(mode){
 if(!storageReady){toast('localReadOnly');return;}
 if(mode==='new'&&state.docs.length>=MAX){toast('storedLimit',{number:MAX});return;}
 const doc=current();
 naming=mode;previousFocus=document.activeElement;
 $('name-title').textContent=t(mode==='new'?'newFile':'rename');
 $('name-input').value=mode==='new'?'':doc?.name||'';
 $('name-input').placeholder=t('untitled');$('name-format').value=mode==='new'?'html':doc?.format||'text';
 $('name-format').disabled=mode!=='new';$('name-dialog').showModal();$('name-input').focus();
}
$('library-toggle').addEventListener('click',leaveDetail);
$('search').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(renderLibrary,80);});
$('theme-select').addEventListener('change',()=>{theme=$('theme-select').value;document.documentElement.dataset.theme=theme;prefsSet(PREF+'theme',theme);});
$('about-button').addEventListener('click',()=>$('about-dialog').showModal());
$('new-button').addEventListener('click',()=>showName('new'));
$('empty-new').addEventListener('click',()=>showName('new'));
$('document-menu-button').addEventListener('click',event=>openMenu(event.currentTarget));
$('library-paste').addEventListener('click',async()=>{
 if(state.docs.length>=MAX){toast('storedLimit',{number:MAX});return;}
 try{const text=await navigator.clipboard.readText();if(text.trim()&&!W.fences(text).length){createFromPaste(text);return;}if(text.trim()){openPaste(text);return;}}catch{}
 openPaste('');
});
$('paste-form').addEventListener('submit',event=>{
 event.preventDefault();const full=$('paste-input').value;const sel=$('paste-blocks').value;
 const block=sel==='all'?null:W.fences(full)[Number(sel)], text=block?.source??full;
 if(!text.trim())return;$('paste-dialog').close();createFromPaste(text,block?.language);
});
$('language-button').addEventListener('click',()=>{
 lang=lang==='zh'?'en':'zh';prefsSet(PREF+'lang',lang);
 const url=new URL(location.href);url.searchParams.set('lang',lang);
 try{history.replaceState(history.state,'',url);}catch{}
 localize();renderLibrary();syncCount();if(current())renderPreview(true);
});
for(const mode of ['list','grid'])$('view-'+mode).addEventListener('click',()=>{layout=mode;prefsSet(PREF+'layout',mode);renderLibrary();});
$('documents').addEventListener('click',event=>{
 const open=event.target.closest('[data-doc-id]'), more=event.target.closest('[data-more-id]');
 if(open){const doc=state.docs.find(d=>d.id===open.dataset.docId);if(doc)openDetail(doc);}
 if(more){const doc=state.docs.find(d=>d.id===more.dataset.moreId);if(doc)openMenu(more,doc);}
});
$('document-menu').addEventListener('close',()=>menuOpenedBy?.focus({preventScroll:true}));
$('tab-preview').addEventListener('click',()=>selectTab('preview'));
$('tab-code').addEventListener('click',()=>selectTab('code'));
document.querySelector('[role=tablist]').addEventListener('keydown',event=>{
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
 event.preventDefault();selectTab(event.key==='Home'?'code':event.key==='End'?'preview':tab==='code'?'preview':'code',true);
});
$('fit-window').addEventListener('click',()=>setFit('window'));
$('fit-content').addEventListener('click',()=>setFit('content'));
$('zoom-out').addEventListener('click',()=>manualZoom(-.25));
$('zoom-in').addEventListener('click',()=>manualZoom(.25));
$('fullscreen-button').addEventListener('click',()=>setFullscreen(!fullscreen));
$('refresh-button').addEventListener('click',()=>{renderPreview(true);toast('refreshed');});
$('editor').addEventListener('input',updateEditor);
function editStep(undo){
 const doc=current(),editor=$('editor');if(!storageReady||isReadOnly(doc))return;
 const from=undo?editorUndo:editorRedo,to=undo?editorRedo:editorUndo;
 if(!from.length)return;
 retainEdit(to,editor.value);editor.value=from.pop();updateEditor({record:false});editor.focus();
}
$('undo-button').addEventListener('click',()=>editStep(true));
$('redo-button').addEventListener('click',()=>editStep(false));
$('editor').addEventListener('keydown',event=>{
 if(!event.isComposing&&(event.ctrlKey||event.metaKey)&&!event.altKey&&['z','y'].includes(event.key.toLowerCase())){
  event.preventDefault();editStep(event.key.toLowerCase()==='z'&&!event.shiftKey);
 }
});
$('apply-button').addEventListener('click',()=>{if(!persist())toast('storageError');selectTab('preview',true);});
$('format-select').addEventListener('change',()=>{
 const doc=current(),format=$('format-select').value;
 if(!doc||!storageReady||isReadOnly(doc)||!TYPES.has(format))return;
 doc.format=format;doc.updatedAt=Date.now();doc.modified=true;fit=baseFit='window';zoom=1;persist();
});
$('paste-button').addEventListener('click',async()=>{
 try{insertPaste(await navigator.clipboard.readText());}catch{toast('pasteEditor');}
 $('editor').focus();
});
$('editor').addEventListener('paste',event=>{
 if(!event.clipboardData)return;event.preventDefault();insertPaste(event.clipboardData.getData('text/plain'));
});
$('import-button').addEventListener('click',()=>$('file-picker').click());
let importBusy=false;
async function importFiles(files) {
 if(!storageReady){toast('localReadOnly');return;}
 if(importBusy)return;
 importBusy=true;let ok=0,failed=0,first=null;
 try{
  for(const file of files){
   if(state.docs.length>=MAX||file.size>MAX_FILE){failed++;continue;}
   try{
    const head=new Uint8Array(await file.slice(0,128).arrayBuffer());
    const svg=/\.svg$/i.test(file.name)||file.type==='image/svg+xml';
    const media=guessFormat('',file.name,file.type,head);
    const mime=file.type.toLowerCase();
    const pdf=String.fromCharCode(...head.slice(0,5))==='%PDF-';
    const knownPicture=/\.(png|jpe?g|gif|webp|avif|bmp|ico|heic|heif)$/i.test(file.name);
    if(pdf||(!svg&&knownPicture&&['image','gif'].includes(media))){
     const types={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',avif:'image/avif',bmp:'image/bmp',ico:'image/x-icon',heic:'image/heic',heif:'image/heif'};
     const format=pdf?'pdf':media;
     const ext=file.name.toLowerCase().split('.').pop(),safeType=pdf?'application/pdf':types[ext];
     const doc=addDoc(file.name,format,'','preview',{blob:file.slice(0,file.size,safeType),binary:true},false);
     if(doc){ok++;first||=doc;}else failed++;
     continue;
    }
    if(file.size>LIMIT){failed++;continue;}
    const source=W.decode(new Uint8Array(await file.arrayBuffer()));
    if(!source){const doc=addDoc(file.name,'binary','','preview',{blob:file.slice(0,file.size,'application/octet-stream'),binary:true},false);if(doc){ok++;first||=doc;}else failed++;continue;}
    const format=guessFormat(source.source,file.name,mime,head);
    if(format==='binary'||format==='pdf'||format==='image'||format==='gif'){failed++;continue;}
    const doc=addDoc(file.name,format,source.source,'preview',{blob:file,encoding:source.encoding,newline:source.newline},false);
    if(doc){ok++;first||=doc;}else failed++;
   }catch{failed++;}
  }
  if(files.length===1&&first)openDetail(first);
  else if(first){persist();renderLibrary();}
  toast('batchDone',{ok,failed});
 }finally{importBusy=false;}
}
$('file-picker').addEventListener('change',()=>{
 const picker=$('file-picker'),files=[...picker.files];picker.value='';if(files.length)void importFiles(files);
});
const libRegion=$('library');
libRegion.addEventListener('dragover',event=>{if(event.dataTransfer?.types.includes('Files'))event.preventDefault();});
libRegion.addEventListener('drop',event=>{if(event.dataTransfer?.files.length){event.preventDefault();void importFiles([...event.dataTransfer.files]);}});
$('rename-button').addEventListener('click',()=>showName('rename'));
$('name-form').addEventListener('submit',event=>{
 event.preventDefault();const name=validName($('name-input').value);
 $('name-dialog').close('confirmed');
 if(naming==='new'){if(addDoc(name,$('name-format').value,'','code'))$('editor').focus();}
 else if(current()){
  current().name=name;current().updatedAt=Date.now();persist();$('document-title').textContent=name;renderLibrary();$('document-menu').close();
 }
});
$('name-dialog').addEventListener('close',()=>{if($('name-dialog').returnValue!=='confirmed')previousFocus?.focus();$('name-dialog').returnValue='';});
$('remove-button').addEventListener('click',()=>{
 const doc=current();if(!doc||!storageReady)return;
 pendingDelete=doc.id;$('delete-message').textContent=t('deleteConfirm',{name:doc.name});$('delete-dialog').showModal();
});
$('delete-confirm').addEventListener('click',()=>{
 const index=state.docs.findIndex(doc=>doc.id===pendingDelete);if(index<0)return;
 state.docs.splice(index,1);state.current=null;
 $('delete-dialog').close();$('document-menu').close();persist();renderLibrary();
 if($('workspace').dataset.screen==='detail')leaveDetail();else $('new-button').focus();
 toast('deleted');
});
for(const button of document.querySelectorAll('[data-close]'))button.addEventListener('click',()=>$(button.dataset.close).close());
function exportFile(doc){
 const info=F?.info(doc.format)||{extension:doc.format==='text'?'txt':doc.format,mime:'text/plain'};
 const name=/\.[a-z0-9]{1,12}$/i.test(doc.name)?doc.name:doc.name+'.'+(info.extension||'txt').replace(/^\./,'');
 const blob=doc.blob&&!doc.modified?doc.blob:new Blob([doc.source||''],{type:(info.mime||'text/plain')+';charset=utf-8'});
 return new File([blob],name,{type:blob.type,lastModified:doc.updatedAt||Date.now()});
}
function download(doc){
 const file=exportFile(doc),anchor=document.createElement('a'),url=URL.createObjectURL(file);
 anchor.href=url;anchor.download=file.name;anchor.hidden=true;document.body.append(anchor);anchor.click();anchor.remove();
 setTimeout(()=>URL.revokeObjectURL(url),45000);toast('exported');
}
$('export-button').addEventListener('click',()=>{const doc=current();if(doc)download(doc);});
$('share-button').addEventListener('click',async()=>{
 const doc=current();if(!doc)return;
 const file=exportFile(doc);
 if(navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return;}catch(error){if(error?.name==='AbortError')return;}
 }
 download(doc);toast('unsupportedShare');
});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
$('install-button').addEventListener('click',async()=>{
 if(installPrompt){const prompt=installPrompt;installPrompt=null;try{await prompt.prompt();return;}catch{}}
 $('install-dialog').showModal();
});
window.addEventListener('online',updateConnection);window.addEventListener('offline',updateConnection);
if('serviceWorker'in navigator&&location.protocol!=='file:'){
 const verifyOffline=()=>{
  const worker=navigator.serviceWorker.controller;
  if(!worker||typeof MessageChannel!=='function')return;
  const port=new MessageChannel();
  const timeout=setTimeout(()=>port.port1.close(),3500);
  port.port1.onmessage=event=>{
   clearTimeout(timeout);port.port1.close();
   offlineReady=event.data==='20261205-svg2';updateConnection();
  };
  worker.postMessage({type:'code-canvas-revision'},[port.port2]);
 };
 navigator.serviceWorker.addEventListener('controllerchange',verifyOffline);
 navigator.serviceWorker.register('./sw.js').then(registration=>{
  if(navigator.onLine)registration.update().catch(()=>{});
  return navigator.serviceWorker.ready;
 }).then(verifyOffline).catch(()=>{});
}
function openPaste(value){
 $('paste-input').value=value;updatePasteBlocks();$('paste-dialog').showModal();$('paste-input').focus();
}
function updatePasteBlocks(){
 const field=$('paste-blocks'),blocks=W.fences($('paste-input').value);
 field.replaceChildren();
 for(const [value,label] of [['all',t('wholeReply')],...blocks.map((b,i)=>[String(i),`#${i+1} · ${b.language||tag(guessFormat(b.source))} · ${b.source.split('\n').length}`])]){
  const option=document.createElement('option');option.value=value;option.textContent=label;field.append(option);
 }
 field.hidden=$('paste-block-label').hidden=!blocks.length;
 if(blocks.length===1)field.value='0';
}
$('paste-input').addEventListener('input',updatePasteBlocks);
function renderCatalog(){
 const list=$('catalog-list');list.replaceChildren();
 for(const doc of state.docs){
  if(category!=='all'&&categoryOf(doc)!==category)continue;
  const li=document.createElement('li'),button=document.createElement('button');button.type='button';button.className='control outline';
  button.textContent=doc.name+' · '+tag(doc.format);
  button.addEventListener('click',()=>{$('catalog-dialog').close();openDetail(doc);});li.append(button);list.append(li);
 }
}
function changeCategory(value){
 category=CATEGORIES.includes(value)?value:'all';
 $('category').value=$('catalog-category').value=category;renderLibrary();
}
$('category').addEventListener('change',()=>changeCategory($('category').value));
$('catalog-category').addEventListener('change',()=>changeCategory($('catalog-category').value));
$('catalog-button').addEventListener('click',()=>{renderCatalog();$('catalog-dialog').showModal();});
function goToLine(line){
 const editor=$('editor'),parts=editor.value.split('\n');
 const idx=Math.min(parts.length-1,Math.max(0,Math.trunc(Number(line)||1)-1));
 const start=parts.slice(0,idx).reduce((n,s)=>n+s.length+1,0);
 editor.focus();editor.setSelectionRange(start,start+parts[idx].length);
 editor.scrollTop=Math.max(0,idx*(parseFloat(getComputedStyle(editor).lineHeight)||20)-editor.clientHeight*.25);
}
$('goto-button').addEventListener('click',()=>{const x=window.prompt(t('linePrompt'));if(x!==null&&/^\d+$/.test(x.trim()))goToLine(x);});
$('copy-code').addEventListener('click',async()=>{
 const editor=$('editor'),value=editor.value.slice(editor.selectionStart,editor.selectionEnd)||editor.value;
 try{await navigator.clipboard.writeText(value);toast('copied');}catch{editor.focus();editor.select();}
});
function matcher(global=false){
 const needle=$('find-needle').value;
 if(!needle||needle.length>512)return null;
 return new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),(global?'g':'')+($('find-case').checked?'u':'iu'));
}
function locate(){
 const editor=$('editor'),rx=matcher();
 if(!rx)return null;
 const pos=editor.selectionEnd, value=editor.value;
 const tail=rx.exec(value.slice(pos)),head=tail?null:rx.exec(value.slice(0,pos));
 if(tail)return {start:pos+tail.index,len:tail[0].length};
 if(head)return {start:head.index,len:head[0].length};
 return null;
}
function markMatch(hit){
 if(!hit){$('find-status').textContent=t('findMissing');return;}
 $('find-status').textContent=t('lines',{number:$('editor').value.slice(0,hit.start).split('\n').length});
 $('find-dialog').close();goToLine($('editor').value.slice(0,hit.start).split('\n').length);$('editor').setSelectionRange(hit.start,hit.start+hit.len);
}
$('find-button').addEventListener('click',()=>{
 const e=$('editor');if(e.selectionStart!==e.selectionEnd)$('find-needle').value=e.value.slice(e.selectionStart,e.selectionEnd).slice(0,512);
 $('find-status').textContent='';$('find-dialog').showModal();$('find-needle').focus();
});
$('find-form').addEventListener('submit',event=>{event.preventDefault();markMatch(locate());});
$('replace-one').addEventListener('click',()=>{
 if(!storageReady||isReadOnly(current()))return;
 const editor=$('editor'),rx=matcher();
 if(!rx)return;
 const selected=editor.value.slice(editor.selectionStart,editor.selectionEnd),found=rx.exec(selected);
 const hit=found&&found[0]===selected?{start:editor.selectionStart,len:selected.length}:locate();
 if(!hit){markMatch(null);return;}
 const replacement=$('find-replacement').value;
 if(editor.value.length-hit.len+replacement.length>LIMIT){toast('characterLimit');return;}
 editor.setRangeText(replacement,hit.start,hit.start+hit.len,'end');updateEditor();$('find-status').textContent=t('changed',{number:1});
});
$('replace-all').addEventListener('click',()=>{
 if(!storageReady||isReadOnly(current()))return;
 const editor=$('editor'),rx=matcher(true);if(!rx)return;
 const rep=$('find-replacement').value;let count=0,delta=0;
 for(const hit of editor.value.matchAll(rx)){count++;delta+=rep.length-hit[0].length;if(editor.value.length+delta>LIMIT){toast('characterLimit');return;}}
 if(!count){$('find-status').textContent=t('findMissing');return;}
 editor.setRangeText(editor.value.replace(rx,()=>rep),0,editor.value.length,'end');updateEditor();$('find-status').textContent=t('changed',{number:count});
});
$('compare-button').addEventListener('click',()=>{
 const candidates=state.docs.filter(d=>typeof d.source==='string'&&!d.binary);
 if(candidates.length<2){toast('needTwo');return;}
 for(const id of ['compare-left','compare-right']){
  const select=$(id);select.replaceChildren();
  for(const doc of candidates){const option=document.createElement('option');option.value=doc.id;option.textContent=doc.name+' · '+formatBytes(doc.source)+' · '+doc.id.slice(-8);select.append(option);}
 }
 $('compare-left').value=candidates.some(d=>d.id===state.current)?state.current:candidates[0].id;
 $('compare-right').value=candidates.find(d=>d.id!==$('compare-left').value).id;
 $('compare-status').textContent='';$('compare-result').replaceChildren();$('document-menu').close();$('compare-dialog').showModal();
});
function drawComparison(){
 const left=state.docs.find(d=>d.id===$('compare-left').value),right=state.docs.find(d=>d.id===$('compare-right').value);
 const list=$('compare-result');list.replaceChildren();
 if(!left||!right)return;if(left.id===right.id){$('compare-status').textContent=t('selectDiff');return;}
 try{
  const data=W.compare(left.source,right.source),added=data.changes.filter(x=>x.added).length;
  $('compare-status').textContent=data.same?t('same'):
   t('diff',{added,removed:data.changes.length-added})+(data.leftFinal===data.rightFinal?'':' '+t('newlineDiff'));
  for(const row of data.changes){
   const li=document.createElement('li');li.dataset.added=String(row.added);
   li.textContent=(row.added?'+':'−')+' '+row.number+'  '+W.trailing(row.text);list.append(li);
  }
 }catch{$('compare-status').textContent=t('compareLimit');}
}
$('compare-form').addEventListener('submit',event=>{event.preventDefault();drawComparison();});
$('compare-swap').addEventListener('click',()=>{
 const left=$('compare-left'),right=$('compare-right'),temp=left.value;left.value=right.value;right.value=temp;drawComparison();
});

async function startStorage(){
 try{
  libraryStore=await CanvasLibrary.open({key:STORAGE});
  const snapshot=await libraryStore.load();
  state.docs=snapshot.docs;state.current=snapshot.current;storageReady=true;
  if(globalThis.launchQueue?.setConsumer)launchQueue.setConsumer(async ({files=[]})=>{
   const authorized=await Promise.allSettled(files.slice(0,MAX).map(file=>file.getFile()));
   const opened=authorized.filter(x=>x.status==='fulfilled').map(x=>x.value);
   if(opened.length)await importFiles(opened);
  });
 }catch{saveOK=false;toast('localReadOnly');}
 loading=false;localize();renderLibrary();
}
localize();renderLibrary();syncHistory();void startStorage();
