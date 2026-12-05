'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const path=require('node:path'), fs=require('node:fs');
const F=require('../../web/app/formats.js');
const fixtures=path.join(__dirname,'../../app/src/androidTest/assets/fixtures');
const fixture=name=>fs.readFileSync(path.join(fixtures,name));

test('detects Android format aliases and binary bytes before misleading names',()=>{
  for(const [name,kind] of Object.entries({
    'p.xhtml':'html','p.svg':'svg','paper.markdown':'markdown','diagram.mmd':'mermaid','a.json':'json',
    'a.ndjson':'jsonl','a.xsd':'xml','a.yml':'yaml','a.csv':'csv','a.tsv':'tsv','a.py':'code','Makefile':'code',
    'a.txt':'text','p.jpeg':'image','a.gif':'gif','a.pdf':'pdf','a.ipynb':'notebook','a.zip':'binary','a.mp4':'binary'
  })) assert.equal(F.detect({name}),kind,name);
  for(const [file,kind] of [['report.pdf','pdf'],['photo.png','image'],['tiny.gif','gif']]){
    assert.equal(F.detect({name:'mislabelled.txt',bytes:fixture(file)}),kind);
  }
  assert.equal(F.detect({mime:'text/tab-separated-values; charset=utf-8'}),'tsv');
  assert.equal(F.detect({source:'<!-- hi --><svg viewBox="0 0 1 2"/>'}),'svg');
  assert.equal(F.detect({source:'<?xml version="1.0"?><v:svg xmlns:v="http://www.w3.org/2000/svg" viewBox="0 0 4 4"/>'}),'svg');
  assert.equal(F.detect({source:'<!DOCTYPE html><p>hi</p>'}),'html');
  assert.equal(F.detect({source:'{"name":"example"}'}),'json');
  assert.equal(F.detect({source:'prefix\0binary'}),'binary');
  assert.ok(F.accept.includes('.tsv')&&F.accept.includes('.ipynb'));
  assert.equal(F.info('notebook').editable,false);
  assert.equal(F.info('tsv').category,'data');
});

test('CSV/TSV retain multiline quotes, original line numbers and quoted blank rows',()=>{
  const csv=F.parseTable('\ufeffhead,data\rA,"double ""quotes""\r\ninside"\r""\r');
  assert.deepEqual(csv.rows,[{line:1,cells:['head','data']},{line:2,cells:['A','double "quotes"\r\ninside']},{line:4,cells:['']}]);
  assert.deepEqual(csv.errors,[]);
  const tsv=F.parseTable('A\tB\r\n"x\ty"\t42\r\nz\t\r\n',{kind:'tsv'});
  assert.deepEqual(tsv.rows.map(row=>row.cells),[['A','B'],['x\ty','42'],['z','']]);
  assert.equal(F.parseTable('name;count\nyear;1\nstate;2').separator,';');
  assert.equal(F.parseTable('a,b\n"unterminated').errors[0],2);
  assert.equal(F.parseTable(fixture('samples.csv').toString()).separator,',');
  const partial=F.parseTable('a,b\n'+('cell,'.repeat(200000)));
  assert.deepEqual(partial.rows,[{line:1,cells:['a','b']}]);
  assert.ok(partial.limited);
  assert.equal(F.parseTable('a,b\n'+('1,2\n'.repeat(400))).rows.length,150);
});

test('JSON outline keys are normalized, numeric object members distinct from array indexes',()=>{
  const result=F.inspectJson('{"0":[{"k.e\'y":12345678901234567890}],"__proto__":null,"line\\nbreak":true}');
  assert.deepEqual(result.rows.map(n=>n.path),['$',"$['0']","$['0'][0]","$['0'][0]['k.e\\'y']","$['__proto__']","$['line\\nbreak']"]);
  assert.equal(result.rows[3].value,'12345678901234567890');
  assert.equal(F.inspectJson('{"a":1,"\\u0061":2}').duplicate,true);
  assert.equal(F.inspectJson('{"a":1,"\\u0061":2}').rows.length,0);
  assert.equal(F.inspectJson('{\r"x":01}').errorLine,2);
  assert.equal(F.inspectJson('[1,]').errorLine,1);
  const deep='['.repeat(300)+']'.repeat(300);
  assert.equal(F.inspectJson(deep).limited,true);
  assert.equal(F.inspectJson(deep).rows.length,0);
  assert.ok(F.inspectJson(JSON.stringify(Array.from({length:2000},(_,i)=>i))).rows.length<=600);
});

class Element {
  constructor(tagName){ this.tagName=tagName;this.children=[];this.dataset={};this.style={};this.attrs={};this.events={};this.textContent=''; }
  append(...children){for(const child of children){child.parent?.children.splice(child.parent.children.indexOf(child),1);child.parent=this;this.children.push(child);}}
  setAttribute(k,v){this.attrs[k]=v;}
  removeAttribute(k){delete this.attrs[k];}
  addEventListener(k,f){this.events[k]=f;}
  set innerHTML(_){throw new Error('Unsafe HTML write');}
}
const mock=()=>({
  createElement:t=>new Element(t),createTextNode:s=>Object.assign(new Element('#text'),{textContent:s}),
  defaultView:{DOMParser:class { parseFromString(){throw new Error('Blocked XML must never reach parser');} }}
});
const descendants=node=>[node,...node.children.flatMap(descendants)];
const texts=node=>descendants(node).map(n=>n.textContent).join('|');

test('renders data as DOM text; sort/filter/line jump are bounded UI actions',()=>{
  const document=mock();
  const result=F.render({kind:'csv',source:'name,value\n<script>,10\n<img onerror=x>,2',document,lang:'en'});
  assert.equal(result.status,'ok');
  const nodes=descendants(result.element);
  assert.ok(texts(result.element).includes('<script>'));
  assert.equal(nodes.some(n=>n.tagName==='script'||n.tagName==='img'),false);
  const sort=nodes.filter(n=>n.tagName==='button')[1];sort.events.click();
  const body=nodes.find(n=>n.tagName==='tbody');
  assert.deepEqual(body.children.map(n=>n.children[2].textContent),['2','10']);
  const input=nodes.find(n=>n.tagName==='input');input.value='onerror';input.events.input();
  assert.deepEqual(body.children.map(n=>n.hidden),[false,true]);
  let jumped=0;
  const outline=F.render({kind:'json',source:'{\n"a":"</script>"}',document,onJump:line=>jumped=line});
  descendants(outline.element).filter(n=>n.tagName==='button')[1].events.click();
  assert.equal(jumped,2);assert.ok(texts(outline.element).includes('</script>'));
  assert.equal(F.render({kind:'jsonl',source:'{}\nnot a record',document}).status,'invalid');
});

test('rejects XML declarations before parsing; Markdown and Notebook never insert executable output',()=>{
  const document=mock();
  assert.equal(F.render({kind:'xml',source:'<!DOCTYPE a SYSTEM "https://invalid.local"><a/>',document}).status,'invalid');
  const malformed=mock();
  malformed.defaultView.DOMParser=class { parseFromString(){ return {
    documentElement:{localName:'retained-root'},
    getElementsByTagNameNS: ns=>ns==='http://www.w3.org/1999/xhtml'?[{}]:[],
  }; } };
  assert.equal(F.render({kind:'xml',source:'<root><open></root>',document:malformed}).status,'invalid');
  const markdown=F.render({kind:'markdown',source:'# Hi\n\n**bold**\n<img src=https://invalid.local>\n\n~~~js\nalert(1)\n~~~',document});
  assert.ok(texts(markdown.element).includes('<img src=https://invalid.local>'));
  assert.deepEqual(descendants(markdown.element).filter(n=>n.tagName==='strong').map(n=>n.textContent),['bold']);
  assert.equal(descendants(markdown.element).some(n=>n.tagName==='img'),false);
  const source=JSON.stringify({nbformat:4,cells:[{cell_type:'code',source:'print(1)',outputs:[
    {output_type:'stream',text:['hello',' world']},
    {output_type:'display_data',data:{'text/html':'<script>alert(1)</script>'}},
    {output_type:'display_data',data:{'image/png':fixture('photo.png').toString('base64')}},
  ]}]});
  const nb=F.render({kind:'notebook',source,document,lang:'en'});
  assert.equal(nb.status,'limited');
  assert.ok(texts(nb.element).includes('hello world'));
  assert.equal(texts(nb.element).includes('<script>'),false);
  assert.ok(descendants(nb.element).some(n=>n.tagName==='img'&&n.src.startsWith('data:image/png;base64,')));
  assert.equal(F.render({kind:'mermaid',source:'graph TD; A-->B',document}).status,'unsupported');
  assert.equal(F.render({kind:'notebook',source:'{"nbformat":3}',document}).status,'invalid');
});
