const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const src = filename => fs.readFileSync(path.join(__dirname, '../../web/site', filename), 'utf8');

class FakeElement {
  constructor(props) { Object.assign(this, props); this.attrs = {}; this.handlers = {}; }
  setAttribute(name, value) { this.attrs[name] = value; }
  addEventListener(name, fn) { this.handlers[name] = fn; }
  focus() { this.focused = true; }
}
const keys = ['live','preview','library','code','directory'];
const tabs = keys.map(key => new FakeElement({id:'tab-'+key,hash:'#view-'+key}));
const panels = keys.map(key => new FakeElement({id:'view-'+key}));
const nav = new FakeElement({querySelectorAll:() => tabs});
const gallery = {querySelector:() => nav};
const location = {hash:''};
const win = new FakeElement({});
vm.runInNewContext(src('gallery.js'), {
  window:win, location, document:{
    querySelector:() => gallery, getElementById:id => panels.find(el=>el.id===id)
  }
});
function selected(index) {
  for (let i=0;i<keys.length;i++) {
    assert.equal(tabs[i].attrs['aria-selected'], String(i===index));
    assert.equal(tabs[i].attrs['aria-controls'], panels[i].id);
    assert.equal(tabs[i].tabIndex, i===index?0:-1);
    assert.equal(panels[i].hidden, i!==index);
  }
}
function keyAt(index, key) { tabs[index].handlers.keydown({key,preventDefault(){}}); }
assert.equal(nav.attrs.role,'tablist');
selected(0);
tabs[2].handlers.click({preventDefault(){}});
selected(2);
assert.ok(tabs[2].focused);
keyAt(2,'End'); selected(4);
keyAt(4,'ArrowRight'); selected(0);
keyAt(0,'ArrowLeft'); selected(4);
keyAt(4,'Home'); selected(0);
location.hash='#view-library'; win.handlers.hashchange(); selected(2);
location.hash='#unrelated'; win.handlers.hashchange(); selected(2);
tabs[3].handlers.click({ctrlKey:true,preventDefault(){assert.fail('modified click should keep native behavior')}});
selected(2);

for(const reduced of [false,true]){
  let requested=0,observed=0,unobserved=0,entered=0;
  vm.runInNewContext(src('motion.js'), {
    matchMedia:query => {assert.ok(query.includes('reduced-motion'));return {matches:reduced}},
    IntersectionObserver:function(callback,opts){
      assert.equal(opts.threshold,.2);requested++;
      this.observe=target=>{observed++;callback([{isIntersecting:false,target}]);callback([{isIntersecting:true,target}]);};
      this.unobserve=()=>{unobserved++};
    },
    document:{querySelectorAll:()=>[{classList:{add:name=>{assert.equal(name,'in-view');entered++}}}]}
  });
  assert.deepEqual([requested,observed,unobserved,entered],Array(4).fill(reduced?0:1));
}
console.log('Gallery: click, focus, arrow keys, Home/End, direct fragment, modified click. Motion: reduced-motion bypass and one-shot reveals.');
