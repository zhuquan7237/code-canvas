const t=require('node:test');
const a=require('node:assert/strict');
const w=require('../../web/app/workbench.js');
t('a CRLF-only encoding difference is normalized, a final newline difference is not',()=>{
 a.equal(w.compare('a\r\nb\r', 'a\nb\n').same,true);
 a.equal(w.compare('a\n', 'a').same,false);
 a.equal(w.compare('a\n', 'a').changes.length,0);
});
t('preserves raw whitespace in changed rows, bounded comparison never mutates either string',()=>{
 a.deepEqual(w.compare('a   ','a\t').changes.map(x=>w.trailing(x.text)),['a␠␠␠','a⇥']);
 a.throws(()=>w.compare('x'.repeat(1025),'x'),RangeError);
});
t('multiblock paste retains payload and does not consume an unterminated block',()=>{
 const sample=['note','````svg','<svg/>','```','````','~~~ JSON','{"safe":1}','~~~','```html'].join('\n');
 a.deepEqual(w.fences(sample),[{language:'svg',source:'<svg/>\n```'},{language:'JSON',source:'{"safe":1}'}]);
});
t('UTF8, BOM UTF16, GB18030, and binary are distinguished',()=>{
 a.equal(w.decode(Uint8Array.of(97,13,10,98)).newline,'\r\n');
 a.equal(w.decode(Uint8Array.of(255,254,97,0)).source,'a');
 a.equal(w.decode(Uint8Array.of(196,227,186,195)).source,'你好');
 a.equal(w.decode(Uint8Array.of(0,1,3,99)),null);
});
