// Exercise the generated HTML with a small document adapter, without a browser.
const assert = require('node:assert/strict');
const {readFileSync,writeFileSync} = require('node:fs');
const vm = require('node:vm');
class Element {
  constructor(tag) { this.tag=tag; }
  children=[]; value=''; clientWidth=800; clientHeight=600; attrs={}; dataset={};
  append(e){this.children.push(e)}
  replaceChildren(){this.children=[]}
  get childElementCount(){return this.children.length}
  setAttribute(k,v){this.attrs[k]=v;if(k==='data-i') this.dataset.i=v}
  setPointerCapture(){}
  closest(){return this.tag==='g'?this:null}
  showModal(){this.open=true}
  get lastElementChild(){return this.children.at(-1)}
  removeAttribute(k){delete this.attrs[k]}
  cloneNode(){const el=new Element(this.tag);el.attrs={...this.attrs};
    el.children=this.children.map(c=>c.cloneNode());el.textContent=this.textContent;return el}
  click(){this.onclick?.()}
}
const nodes={map:new Element('svg')};
nodes.map.setAttribute('xmlns','http://www.w3.org/2000/svg');
const document={
  createElement:tag=>new Element(tag),
  createElementNS:(_,tag)=>new Element(tag),
  getElementById:id=>nodes[id]??=new Element(id)
};
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
class XMLSerializer {
  serializeToString(el){
    const attrs=Object.entries(el.attrs).map(([k,v])=>k+'="'+escape(v)+'"').join(' ');
    return '<'+el.tag+' '+attrs+'>'+escape(el.textContent??'')+
      el.children.map(c=>this.serializeToString(c)).join('')+'</'+el.tag+'>';
  }
}
let output;
const script=readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
const storage=new Map();
const context=vm.createContext({document,window:{},XMLSerializer,
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  Blob:class {constructor([s]){output=s}},URL:{createObjectURL:()=>''},setTimeout:()=>{}});
const run=s=>vm.runInContext(s,context);
run(script);
assert.equal(run('cards.size'),8);
assert.equal(run('links.length'),10);
function capture(name) {
  nodes.export.click();
  assert.match(output,/viewBox=/);
  if(process.argv[3]) writeFileSync(process.argv[3]+'/'+name+'.svg',output);
}
capture('overview');
const target=run('cards.get(0)'), map=nodes.map;
const before=run('links[0].el.attrs.d');
const event={pointerId:1,button:0,target,clientX:100,clientY:100};
map.onpointerdown(event);
map.onpointermove({...event,clientX:130,clientY:155});
map.onpointerup({...event,type:'pointerup'});
assert.notEqual(before,run('links[0].el.attrs.d'));
assert.equal(storage.size,1);
nodes.reset.click();
assert.equal(before,run('links[0].el.attrs.d'));
nodes.search.value='summary';
nodes.search.oninput();
assert.equal(nodes.files.children.length,1);
nodes.files.children[0].click();
assert.equal(nodes.details.children[1].textContent,'reports.py');
nodes.details.children.find(el=>el.textContent.includes('View source')).click();
assert(nodes.reader.open);
nodes.filter.value='near';
nodes.filter.onchange();
assert.equal(run('cards.size'),4);
capture('neighbors');
nodes.filter.value='cycles';
nodes.filter.onchange();
assert(nodes.export.disabled);
console.log('UI smoke tests passed');
