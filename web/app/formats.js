'use strict';
/* Classic script: CanvasFormats.detect({name,mime,source,bytes}), info(kind), accept.
 * render({kind,source,name,lang,document,onJump}) returns {element,status}. It does not draw
 * HTML/SVG, run code, fetch assets, or retain files. Use .cc-format-preview as a scrollable surface.
 * "limited" means a preview is deliberately partial; the original must stay exportable.
 * "unsupported" is explicit for formats whose renderer is supplied elsewhere or unavailable.
 */
(function (root, build) {
  const api = build();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CanvasFormats = api;
})(globalThis, function () {
  const MAX_SOURCE = 512 * 1024, MAX_MARKDOWN_LINES = 500, MAX_TREE = 600, MAX_DEPTH = 48;
  const kinds = Object.create(null), extensions = Object.create(null), mimes = Object.create(null);
  function define(kind, label, category, mime, aliases, preview = kind, editable = true, extraMimes = '') {
    const exts = aliases.split(' ').filter(Boolean);
    kinds[kind] = Object.freeze({label, category, mime, extension:exts[0] || 'bin', preview, editable});
    for (const ext of exts) extensions[ext] = kind;
    if (extraMimes !== null) for (const type of [mime, ...extraMimes.split(' ')].filter(Boolean)) {
      if (!mimes[type]) mimes[type] = kind;
    }
  }
  define('html', 'HTML', 'visual', 'text/html', 'html htm xhtml', 'html', true, 'application/xhtml+xml');
  define('svg', 'SVG', 'visual', 'image/svg+xml', 'svg');
  define('markdown', 'Markdown', 'document', 'text/markdown', 'md markdown mdx');
  define('mermaid', 'Mermaid', 'visual', 'text/vnd.mermaid', 'mmd mermaid');
  define('json', 'JSON', 'data', 'application/json', 'json');
  define('jsonl', 'JSONL', 'data', 'application/x-ndjson', 'jsonl ndjson', 'jsonl', true, 'application/jsonl');
  define('xml', 'XML', 'data', 'application/xml', 'xml xsd xsl plist', 'xml', true, 'text/xml');
  define('yaml', 'YAML', 'data', 'application/yaml', 'yaml yml', 'yaml', true, 'application/x-yaml text/yaml text/x-yaml');
  define('csv', 'CSV', 'data', 'text/csv', 'csv');
  define('tsv', 'TSV', 'data', 'text/tab-separated-values', 'tsv');
  define('text', 'Text', 'source', 'text/plain', 'txt text log rst');
  define('code', 'Code', 'source', 'text/plain', 'py pyw js mjs cjs jsx ts tsx java kt kts c h cc cpp cxx hpp cs go rs rb php swift m mm scala lua pl r dart sh bash zsh fish ps1 bat cmd css scss sass less sql gradle groovy toml ini cfg conf properties dockerfile makefile mk vue svelte asm s v vhd vhdl tex proto graphql gql env gitignore editorconfig', 'text', true, 'text/javascript application/javascript text/css');
  define('gif', 'GIF', 'visual', 'image/gif', 'gif', 'image', false);
  define('image', 'Image', 'visual', 'image/png', 'png jpg jpeg webp bmp heic heif avif ico', 'image', false, 'image/jpeg image/webp image/bmp image/heic image/heif image/avif image/x-icon image/vnd.microsoft.icon');
  define('pdf', 'PDF', 'document', 'application/pdf', 'pdf', 'pdf', false);
  define('notebook', 'Notebook', 'notebook', 'application/x-ipynb+json', 'ipynb', 'notebook', false, 'application/x-ipynb');
  define('binary', 'Binary', 'other', 'application/octet-stream', '', null, false, null);

  const rejected = new Set('zip gz tgz bz2 xz 7z rar tar apk exe dll so mp4 mov m4v mkv webm mp3 wav ogg flac docx xlsx pptx'.split(' '));
  const accept = [...Object.keys(extensions).map(x => '.' + x), ...Object.keys(mimes), 'text/*'].join(',');
  function info(kind) { return kinds[kind] || kinds.binary; }
  function magic(bytes) {
    if (!bytes) return null;
    const b = bytes instanceof Uint8Array ? bytes : ArrayBuffer.isView(bytes)
      ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) : new Uint8Array(bytes);
    const at = (pos, ...prefix) => prefix.every((c, i) => b[pos+i] === c);
    if (at(0,37,80,68,70,45)) return 'pdf';
    if (at(0,71,73,70,56) && (b[4]===55 || b[4]===57) && b[5]===97) return 'gif';
    if (at(0,137,80,78,71,13,10,26,10) || at(0,255,216,255) ||
        at(0,82,73,70,70) && at(8,87,69,66,80)) return 'image';
    if (at(0,80,75,3,4) || at(0,80,75,5,6) || at(0,31,139) || at(0,127,69,76,70) ||
        at(0,82,97,114,33) || at(0,55,122,188,175,39,28)) return 'binary';
    return null;
  }
  function detect({name='', mime='', source='', bytes} = {}) {
    const first = magic(bytes);
    if (first) return first;
    const base = String(name || '').split(/[\\/]/).pop().toLowerCase();
    const ext = base.includes('.') ? base.slice(base.lastIndexOf('.') + 1) : base;
    const type = String(mime || '').split(';')[0].trim().toLowerCase();
    if (rejected.has(ext) || /^(audio|video)\//.test(type)) return 'binary';
    if (typeof source==='string' && source.slice(0,4096).includes('\0')) return 'binary';
    if (extensions[ext] && (base.includes('.') || ext === 'makefile' || ext === 'dockerfile')) return extensions[ext];
    if (mimes[type] && type !== 'text/plain') return mimes[type];
    if (type.endsWith('+json')) return 'json';
    if (type.endsWith('+xml')) return 'xml';
    const head = String(source || '').slice(0,4096).trimStart();
    const prefix = head.replace(/^(?:(?:<\?[^>]*\?>|<!--[\s\S]*?-->)\s*)*/, '');
    if (/^<svg(?:\s|\/?>)/i.test(prefix) || /^<([A-Za-z_][\w.-]*):svg(?=[\s/>])[^>]*\sxmlns:\1\s*=\s*(['"])http:\/\/www\.w3\.org\/2000\/svg\2/.test(prefix)) return 'svg';
    if (/^(?:<!doctype\s+html\b|<\/?(?:html|head|body|main|div|p|h[1-6]|style|script|canvas|section|span|button|article|input|img|video|table|form)\b)/i.test(prefix)) return 'html';
    if (/^<\?xml\s/i.test(head)) return 'xml';
    if (/^(?:flowchart|graph|sequenceDiagram|stateDiagram(?:-v2)?|classDiagram|erDiagram|gantt|mindmap|timeline|pie)(?:\s|$)/.test(head)) return 'mermaid';
    if (/^[\[{]/.test(head) && source.length <= MAX_SOURCE) {
      try { JSON.parse(source); return 'json'; } catch (_) { /* not a valid JSON document */ }
    }
    return 'text';
  }

  // A fixed-size prefix is parsed without splitting inside quotes. A clipped partial record
  // is never published as a complete row. Only displayed rows/cells are retained.
  function parseTable(input, {kind='csv', separator} = {}) {
    const source = String(input || '').replace(/^\uFEFF/, '');
    const maxRows = 150, maxCols = 32, maxCell = 512, maxDisplay = 100000;
    const end = Math.min(source.length, MAX_SOURCE);
    const parse = sep => {
      const rows = [], errors = [], widths = new Map();
      let count = 0, omitted = end < source.length, row = [], value = '', width = 0;
      let line = 1, recordLine = 1, quoted = false, afterQuote = false, field = false, record = false, display = 0, columns = 0, totalErrors = 0;
      const warn = () => { totalErrors++; if (errors.length < 5 && !errors.includes(line)) errors.push(line); };
      const append = c => { if (value.length < maxCell + 1) value += c; };
      const cell = () => {
        if (value.length > maxCell) {
          value = value.slice(0,maxCell).replace(/[\uD800-\uDBFF]$/, '') + '…'; omitted = true;
        }
        width++; if (width <= maxCols) row.push(value);
        value = ''; field = false; afterQuote = false;
      };
      const finish = () => {
        cell();
        if (record || width > 1 || row[0].trim()) {
          count++; columns = Math.max(columns,width);
          widths.set(width,(widths.get(width)||0)+1);
          const cost = row.reduce((n,s)=>n+s.length,0);
          if (count <= maxRows && display + cost <= maxDisplay) {
            display += cost; rows.push({line:recordLine,cells:row});
          } else omitted = true;
          if (width > maxCols) omitted = true;
        }
        row = []; width = 0; record = false;
      };
      for (let i=0; i<end; i++) {
        const c = source[i];
        if (quoted) {
          if (c === '"') {
            if (i+1<end && source[i+1] === '"') { append('"'); i++; }
            else { quoted = false; afterQuote = true; }
          } else {
            if (c==='\r' || (c==='\n' && source[i-1]!=='\r')) line++;
            append(c);
          }
        } else if (c === sep) { record = true; cell(); }
        else if (c === '\r' || c === '\n') {
          if (c==='\r' && i+1<end && source[i+1]==='\n') i++;
          finish(); recordLine = ++line;
        } else if (c === '"' && !field) {
          quoted = true; record = field = true;
        } else {
          if (c==='"' || afterQuote) warn();
          afterQuote = false; field = true; append(c);
        }
      }
      if (end === source.length && (field || record || width)) {
        if (quoted) warn();
        finish();
      }
      let matches = 0;
      for (const [w,n] of widths) if (w > 1) matches = Math.max(n,matches);
      return {rows, columns, rowCount:count, separator:sep, errors, errorCount:totalErrors, limited:omitted, matches};
    };
    if ([',',';','\t','|'].includes(separator)) return parse(separator);
    if (kind === 'tsv') return parse('\t');
    const candidate = [',',';','\t','|'].map(parse);
    // Require repeated evidence and prefer standard comma when equally plausible.
    return candidate.reduce((best,next) =>
      next.matches >= 2 && next.matches >= next.rowCount * .65 && next.errorCount <= best.errorCount &&
      (next.matches > best.matches || next.errorCount < best.errorCount) ? next : best);
  }

  const keyPath = value => "['" + value.replace(/[\\'\u0000-\u001F\uD800-\uDFFF]/gu, c =>
    c==="'" || c==='\\' ? '\\'+c : ({'\b':'\\b','\t':'\\t','\n':'\\n','\f':'\\f','\r':'\\r'}[c] ||
    '\\u' + c.charCodeAt(0).toString(16).padStart(4,'0'))) + "']";
  function inspectJson(input) {
    const source = String(input || '');
    const rows = [];
    if (source.length > MAX_SOURCE) return {rows,limited:true};
    let i=source.charCodeAt(0)===0xfeff?1:0, line=1, limited=false, duplicate=false;
    const budget = {remaining:100000};
    const ws = () => {
      while (i < source.length && /[ \t\r\n]/.test(source[i])) {
        if (source[i]==='\r' || (source[i]==='\n' && source[i-1]!=='\r')) line++;
        i++;
      }
    };
    const syntax = () => { throw new SyntaxError(); };
    const LIMIT = {};
    const string = () => {
      const start=i++;
      while (i<source.length) {
        const c=source[i++];
        if(c==='"') return JSON.parse(source.slice(start,i));
        if(c==='\\') i++;
        else if(c<' ') syntax();
      }
      syntax();
    };
    function read(path, depth) {
      if (depth>MAX_DEPTH) throw LIMIT;
      ws(); const c=source[i], nodeLine=line;
      let value, type;
      if(c==='{'||c==='['){
        type=c==='{'?'object':'array'; i++;
        record(path,type,'',nodeLine);
        const close=c==='{'?'}':']', keys=new Set(); let index=0;
        ws();
        if(source[i]===close){i++;return;}
        for (;;) {
          let child;
          if(c==='{'){
            if(source[i]!=='"') syntax();
            const key=string();
            if(keys.has(key)) duplicate=true;
            keys.add(key);
            const segment=keyPath(key);
            child=path!==null && path.length+segment.length<=1024 ? path+segment : null;
            ws(); if(source[i++]!==':') syntax();
          } else {
            const segment='['+(index++)+']';
            child=path!==null && path.length+segment.length<=1024 ? path+segment : null;
          }
          read(child,depth+1); ws();
          if(source[i]===close){i++;break;}
          if(source[i++]!==',') syntax();
          ws();
        }
        return;
      }
      if(c==='"') { type='string'; value=string(); }
      else {
        const literal=/true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
        literal.lastIndex=i;
        const token=literal.exec(source)?.[0];
        if(!token)syntax();
        i=literal.lastIndex; value=token;
        type=token==='null'?'null':token==='true'||token==='false'?'boolean':'number';
      }
      if(value?.length>160)limited=true;
      record(path,type,value,nodeLine);
    }
    function record(path,type,value,nodeLine) {
      const cost=(path?.length||0)+Math.min(value.length,160);
      if(path===null || rows.length>=MAX_TREE || budget.remaining<cost) { limited=true; return; }
      budget.remaining -= cost;
      rows.push({path,type,value:clip(value,160),line:nodeLine});
    }
    try{
      read('$',0); ws(); if(i!==source.length)syntax();
      return {rows:duplicate?[]:rows,duplicate,limited};
    }catch(e){
      return e===LIMIT ? {rows:[],limited:true} : {rows:[],errorLine:line,limited:false};
    }
  }
  function clip(value,n) { return value.length>n ? value.slice(0,n).replace(/[\uD800-\uDBFF]$/, '')+'…' : value; }
  const say = function (lang) { return (zh,en) => lang==='en' ? en : zh; };

  function render({kind, source='', lang='zh', document:doc=rootDocument(), onJump} = {}) {
    if (!doc) throw new TypeError('CanvasFormats.render requires a DOM document');
    source = String(source || '');
    const tr = say(lang), create = (name,text) => {
      const el = doc.createElement(name);
      if (text !== undefined) el.textContent=text;
      return el;
    };
    const element=create('div'); element.className='cc-format-preview'; element.dataset.kind=kind||'text';
    let status='ok';
    const note=(text, next) => {
      const p=create('p',text); p.className='cc-format-note';
      if(next==='invalid')p.setAttribute('role','status');
      element.append(p);
      if(next==='invalid' || status==='ok' && next)status=next;
    };
    const partial=()=>note(tr('仅显示部分内容；原文件未修改。','Only part of the content is shown. The original is unchanged.'),'limited');
    const pre=(text)=>create('pre',text);
    const jump=(line, label) => {
      if (typeof onJump!=='function') return create('span',label);
      const button=create('button',label); button.type='button'; button.addEventListener('click',()=>onJump(line)); return button;
    };
    if(!source.trim() && ['csv','tsv','json','jsonl','xml','yaml','markdown','text','code'].includes(kind)){
      note(tr('没有内容可预览。','Nothing to preview.'));
      return {element,status};
    }
    if(kind!=='notebook' && source.length>MAX_SOURCE){partial();return {element,status};}
    if(kind==='csv'||kind==='tsv'){
      const table=parseTable(source,{kind});
      if(table.limited)partial();
      if(table.errors.length)note(tr('引号异常，涉及行：','Unexpected quotes near lines: ')+table.errors.join(', '),'invalid');
      if(!table.rows.length)note(tr('没有完整的数据行。','No complete data rows.'));
      else {
        const [first,...rows]=table.rows, cols=Math.min(table.columns,32);
        const input=create('input'); input.type='search'; input.className='cc-format-filter';
        const filterLabel=tr('筛选预览行','Filter preview rows');
        input.placeholder=filterLabel; input.setAttribute('aria-label',filterLabel);
        element.append(input);
        const scroller=create('div'); scroller.className='cc-format-table-scroll'; scroller.tabIndex=0;
        scroller.style.overflow='auto';
        scroller.setAttribute('role','region'); scroller.setAttribute('aria-label',tr('数据表','Data table'));
        const grid=create('table'), caption=create('caption',tr('首行为标题，点标题排序。','First row is the header. Select a heading to sort.'));
        const head=create('thead'), body=create('tbody'), heading=create('tr'), headers=[];
        const lineHead=create('th',tr('行','Line')); lineHead.scope='col'; heading.append(lineHead);
        const items=rows.map((row,idx)=>{
          const el=create('tr'), number=create('th',String(row.line)); number.scope='row'; el.append(number);
          for(let c=0;c<cols;c++) el.append(create('td',row.cells[c]||''));
          return {el,row,idx};
        });
        let active=-1, dir=1;
        for(let c=0;c<cols;c++){
          const th=create('th'), b=create('button',first.cells[c]?.trim()||tr('列 ','Column ')+(c+1));
          b.type='button'; th.scope='col'; th.append(b); headers.push(th); heading.append(th);
          th.style.whiteSpace='pre-wrap';
          b.addEventListener('click',()=>{
            dir=active===c?-dir:1; active=c;
            for(const h of headers) h.removeAttribute('aria-sort');
            th.setAttribute('aria-sort',dir>0?'ascending':'descending');
            const val=item=>(item.row.cells[c]||'').trim();
            const numeric=items.every(item=>!val(item)||(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(val(item))&&Number.isFinite(Number(val(item)))));
            [...items].sort((a,b)=>{
              const av=val(a), bv=val(b);
              if(!av||!bv)return Number(!av)-Number(!bv)||a.idx-b.idx;
              return dir*(numeric?Number(av)-Number(bv):av.localeCompare(bv))||a.idx-b.idx;
            }).forEach(item=>body.append(item.el));
          });
        }
        input.addEventListener('input',()=>{
          const query=input.value.trim().toLowerCase();
          items.forEach(item=>{ item.el.hidden=!!query&&!item.row.cells.some(cell=>cell.toLowerCase().includes(query)); });
        });
        items.forEach(item=>body.append(item.el));
        head.append(heading); grid.append(caption,head,body); scroller.append(grid); element.append(scroller);
      }
    } else if(kind==='json'){
      const result=inspectJson(source);
      if(result.errorLine)note(tr('JSON 格式不正确，约在第 ','Invalid JSON near line ')+result.errorLine,'invalid');
      else if(result.duplicate)note(tr('JSON 对象含重复键，无法给出唯一的 JSONPath。请查看源码。','Duplicate object keys make JSONPath ambiguous. View the source.'),'unsupported');
      else {
        if(result.limited)partial();
        const list=create('ul'); list.className='cc-format-outline';
        for(const row of result.rows){
          const item=create('li');
          item.append(jump(row.line,row.path), create('span',' · '+row.type+(row.value?' · '+row.value:'')));
          list.append(item);
        }
        element.append(list);
      }
    } else if(kind==='jsonl'){
      const lines=source.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/), list=create('ol'); list.className='cc-format-outline';
      let inspected=0, issues=0;
      for(let i=0;i<lines.length&&inspected<300;i++){
        if(!lines[i].trim())continue;
        inspected++;
        const row=inspectJson(lines[i]), item=create('li');
        item.value=i+1;
        if(row.errorLine){issues++;item.append(jump(i+1,tr('JSON 无效','Invalid JSON')));}
        else if(row.duplicate)item.append(jump(i+1,tr('对象有重复键','Duplicate object keys')));
        else if(!row.rows.length)item.append(jump(i+1,tr('记录超过检查上限','Record exceeds inspection limits')));
        else item.append(jump(i+1,row.rows[0].type),pre(clip(lines[i],600)));
        list.append(item);
      }
      if(issues)note(tr('格式无效的记录：','Invalid records: ')+issues,'invalid');
      if(lines.filter(s=>s.trim()).length>300 || lines.some(s=>s.length>600))partial();
      element.append(list);
    } else if(kind==='xml'){
      const Parser=doc.defaultView?.DOMParser||globalThis.DOMParser;
      if(!Parser)note(tr('当前环境无 XML 解析器。','XML parser unavailable in this environment.'),'unsupported');
      else if(/<!(?:DOCTYPE|ENTITY)\b/i.test(source))note(tr('为安全起见，不预览包含 DTD 或实体声明的 XML。','XML with a DTD or entity declarations is not previewed.'),'invalid');
      else {
        const xml=new Parser().parseFromString(source,'application/xml'), top=xml.documentElement;
        // Chromium can insert a generated XHTML parsererror below the original root;
        // Firefox uses its own namespace. Unnamespaced user elements named parsererror are fine.
        const error=['http://www.mozilla.org/newlayout/xml/parsererror.xml','http://www.w3.org/1999/xhtml']
          .some(ns=>xml.getElementsByTagNameNS(ns,'parsererror').length>0);
        if(!top || error || xml.doctype){
          note(tr('XML 结构无效。请查看原文。','Invalid XML. View the source.'),'invalid');
        } else {
          let count=0, budget=100000, limited=false;
          const snippet=(text,max)=>{
            const allowance=Math.min(budget,max);
            if(text.length>allowance)limited=true;
            const out=clip(text,allowance); budget-=Math.min(allowance,text.length);
            return out;
          };
          function node(value, depth){
            if(depth>MAX_DEPTH || ++count>MAX_TREE){limited=true;return null;}
            const details=create('details'), summary=create('summary',value.nodeName);
            details.open=depth<2; details.append(summary);
            for(let j=0;j<Math.min(value.attributes.length,12)&&budget>0;j++){
              const attr=value.attributes[j];
              details.append(pre(snippet('@'+attr.name+' = '+attr.value,300)));
            }
            if(value.attributes.length>12 || budget<=0)limited=true;
            for(let ch=value.firstChild;ch && count<=MAX_TREE;ch=ch.nextSibling){
              if(ch.nodeType===1){ const el=node(ch,depth+1); if(el) details.append(el); }
              else if((ch.nodeType===3||ch.nodeType===4) && ch.nodeValue.trim()){
                count++; if(budget>0)details.append(pre(snippet(ch.nodeValue,600)));
                else limited=true;
              }
            }
            return details;
          }
          element.append(node(top,0));
          if(limited || count>MAX_TREE)partial();
        }
      }
    } else if(kind==='yaml'){
      note(tr('按缩进展示原文，不解析标签、锚点，也不验证 YAML。','Indentation outline only. YAML tags and aliases do not run, and syntax is not validated.'));
      const lines=source.split(/\r\n|\r|\n/), list=create('ol'); list.className='cc-format-outline cc-yaml-outline';
      for(let i=0;i<Math.min(600,lines.length);i++){
        if(!lines[i].trim())continue;
        const item=create('li'), code=create('code',clip(lines[i],400));
        item.value=i+1; code.style.whiteSpace='pre-wrap'; item.append(code); list.append(item);
      }
      if(lines.length>600||lines.some(x=>x.length>400))partial();
      element.append(list);
    } else if(kind==='markdown'){
      if(markdown(doc,element,source))partial();
    } else if(kind==='notebook'){
      const result=notebook(doc,element,source,tr);
      if(result==='limited')partial();
      if(result==='invalid')note(tr('无法读取 Jupyter Notebook v4。','Could not read this Jupyter Notebook v4.'),'invalid');
    } else if(kind==='text'||kind==='code'){
      if(source.length>100000)partial();
      element.append(pre(clip(source,100000)));
    } else {
      note(kind==='mermaid'
        ? tr('当前仅支持查看 Mermaid 源码。','Mermaid diagrams are available as source only.')
        : tr('当前视图不支持预览这种格式。','This view cannot preview this format.'),'unsupported');
    }
    return {element,status};
  }
  function rootDocument(){ return typeof document==='undefined'?undefined:document; }

  // Common Markdown blocks and inline emphasis/code only. HTML, URLs and remote images
  // are displayed literally, not inserted, requested, interpreted or auto-linked.
  function markdown(doc, parent, text, inlineBudget={remaining:1000}) {
    const lines=text.split(/\r\n|\r|\n/);
    let limited=lines.length>MAX_MARKDOWN_LINES, list=null, fence=null, code=[], paragraph=[];
    function el(tag,value){ const node=doc.createElement(tag); if(value!==undefined)node.textContent=value; return node; }
    function rich(tag,value){
      const node=el(tag);
      const rx=/(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;
      let last=0;
      for(const m of value.matchAll(rx)){
        if(inlineBudget.remaining-- <= 0){ limited=true; break; }
        node.append(doc.createTextNode(value.slice(last,m.index)));
        const token=m[0], n=token.startsWith('**')?2:1;
        node.append(el(n===2?'strong':token[0]==='`'?'code':'em',token.slice(n,-n))); last=m.index+token.length;
      }
      node.append(doc.createTextNode(value.slice(last))); return node;
    }
    function flush(){ if(paragraph.length){parent.append(rich('p',paragraph.join(' ')));paragraph=[];} }
    function flushCode(){ const pre=el('pre'); pre.append(el('code',code.join('\n'))); parent.append(pre); code=[]; }
    for(let i=0;i<Math.min(lines.length,MAX_MARKDOWN_LINES);i++){
      if(lines[i].length>2000)limited=true;
      const line=clip(lines[i],2000);
      const bar=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if(fence){
        if(bar&&bar[1][0]===fence[0]&&bar[1].length>=fence.length&&!bar[2].trim()){
          flushCode(); fence=null;
        } else code.push(line);
        continue;
      }
      if(bar){flush();list=null;fence=bar[1];continue;}
      if(!line.trim()){flush();list=null;continue;}
      const title=/^ {0,3}(#{1,6})\s+(.*)$/.exec(line);
      const item=/^ {0,3}(?:([-+*])|(\d{1,9})[.)])\s+(.*)$/.exec(line);
      const quote=/^ {0,3}> ?(.*)$/.exec(line);
      if(item){
        flush(); const tag=item[2]?'ol':'ul';
        if(list?.tagName?.toLowerCase()!==tag){
          list=el(tag); if(item[2])list.start=Number(item[2]); parent.append(list);
        }
        list.append(rich('li',item[3]));continue;
      }
      list=null;
      if(title||quote){ flush(); parent.append(rich(title?'h'+title[1].length:'blockquote',title?title[2]:quote[1])); }
      else paragraph.push(line.trim());
    }
    if(fence)flushCode();
    flush(); return limited;
  }
  // Validate dimensions without decoding images to pixels in application code.
  function staticImage(payload,mime) {
    if(typeof payload!=='string'||payload.length>1000000||!(/^[A-Za-z0-9+/]+={0,2}$/).test(payload)||payload.length%4!==0)return null;
    let data; try{data=atob(payload);}catch(_){return null;}
    const nums = [...data.slice(0,28)].map(c=>c.charCodeAt(0));
    const isPng = mime==='image/png', isJpeg = mime==='image/jpeg';
    let w=0,h=0;
    if(isPng && nums.length>=24 && [137,80,78,71,13,10,26,10].every((n,i)=>nums[i]===n) && data.slice(12,16)==='IHDR'){
      const u32=i=>nums[i]*2**24+nums[i+1]*2**16+nums[i+2]*256+nums[i+3];
      w=u32(16);h=u32(20);
    } else if(isJpeg && data.startsWith('\xff\xd8')){
      for(let i=2;i+8<data.length;){
        if(data.charCodeAt(i++)!==255)break;
        let marker=data.charCodeAt(i++);
        while(marker===255&&i<data.length)marker=data.charCodeAt(i++);
        if(marker===0xd9||marker===0xda)break;
        if(marker===1||marker>=0xd0&&marker<=0xd7)continue;
        const len=data.charCodeAt(i)*256+data.charCodeAt(i+1);
        if(!Number.isFinite(len)||len<2||i+len>data.length) break;
        if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
          if(len<8)break;
          h=data.charCodeAt(i+3)*256+data.charCodeAt(i+4);
          w=data.charCodeAt(i+5)*256+data.charCodeAt(i+6); break;
        }
        i+=len;
      }
    }
    return w>0&&h>0&&w*h<=3000000 ? {src:'data:'+mime+';base64,'+payload,pixels:w*h} : null;
  }
  function notebook(doc,parent,source,tr) {
    if(source.length>8*1024*1024)return 'limited';
    let model;
    try{model=JSON.parse(source.replace(/^\uFEFF/,''));}catch(_){return 'invalid';}
    if(!model || model.nbformat!==4 || !Array.isArray(model.cells))return 'invalid';
    function el(tag,value){ const node=doc.createElement(tag); if(value!==undefined)node.textContent=value; return node; }
    let limited=model.cells.length>100,remaining=180000,images=0,pixels=0,imageChars=0;
    const inlineBudget={remaining:1000};
    const offer=(v,allowance)=>{
      let text='';
      if(typeof v==='string')text=clip(v,allowance);
      else if(Array.isArray(v)){
        for(let i=0;i<Math.min(v.length,1000);i++){
          if(typeof v[i]!=='string')continue;
          if(text.length+v[i].length>allowance){text+=clip(v[i],Math.max(0,allowance-text.length));limited=true;break;}
          text+=v[i];
        }
        if(v.length>1000)limited=true;
      }
      if(typeof v==='string'&&v.length>allowance)limited=true;
      remaining-=text.length; return text;
    };
    parent.append(el('p',tr('仅显示已保存的单元和静态输出，不执行代码。','Saved cells and static outputs only. Code is not executed.')));
    for(let i=0;i<Math.min(100,model.cells.length);i++){
      const cell=model.cells[i];
      if(remaining<=0){limited=true;break;}
      if(!cell || !['markdown','code','raw'].includes(cell.cell_type)){limited=true;continue;}
      const section=el('section'), type=cell.cell_type; section.className='cc-notebook-cell';
      section.append(el('h3',(i+1)+' · '+(type==='markdown'?'Markdown':type==='code'?tr('代码','Code'):tr('原文','Raw'))));
      const text=offer(cell.source,Math.min(remaining,12000));
      if(type==='markdown'){if(markdown(doc,section,text,inlineBudget))limited=true;}
      else section.append(el('pre',text));
      if(type==='code'&&Array.isArray(cell.outputs)){
        if(cell.outputs.length>12)limited=true;
        for(const output of cell.outputs.slice(0,12)){
          if(!output||typeof output!=='object'||remaining<=0){limited=true;continue;}
          const data=output.data&&typeof output.data==='object'?output.data:null;
          let displayed=false;
          if(data){
            for(const mime of ['image/png','image/jpeg']){
              const value=data[mime];
              if(!value)continue;
              let str=value;
              if(Array.isArray(value) && value.length<=20000){
                let size=0,valid=true;
                for(const part of value){if(typeof part!=='string'||(size+=part.length)>1000000){valid=false;break;}}
                str=valid?value.join(''):null;
              }
              const img=images<12&&imageChars<1600000?staticImage(str,mime):null;
              if(img && pixels+img.pixels<=5000000 && imageChars+str.length<=1600000){
                images++;pixels+=img.pixels;imageChars+=str.length;
                const view=el('img');view.alt=tr('已保存的图表','Saved figure'); view.loading='lazy';
                view.style.maxWidth='100%'; view.style.height='auto'; view.src=img.src; section.append(view); displayed=true;break;
              }
            }
          }
          const candidate=output.output_type==='stream'?output.text:output.output_type==='error'?output.traceback:data?.['text/plain'];
          if(typeof candidate==='string'||Array.isArray(candidate)){
            const print=offer(candidate,Math.min(remaining,8000));
            if(print){
              if(print.length>900){
                const more=el('details');more.append(el('summary',tr('查看已保存的长输出','Show saved long output')),el('pre',print));section.append(more);
              }else section.append(el('pre',print));
              displayed=true;
            }
          }
          if(!displayed){ section.append(el('p',tr('此输出无可安全显示的静态内容。','No supported static content in this output.')));limited=true; }
        }
      }
      parent.append(section);
    }
    return limited?'limited':'ok';
  }
  return Object.freeze({accept, detect, info, parseTable, inspectJson, render});
});
