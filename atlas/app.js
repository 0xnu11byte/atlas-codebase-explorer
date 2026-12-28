const $ = id => document.getElementById(id);
const files = project.files, map = $('map');
const {ids, incoming, cycle, cycles, ranks} = analyze(files);
const nameOf = i => files[i].path.split('/').pop();
const colors = ['#ae93ff','#69caff','#54dbc0','#ffb976'];
let selected = ids.find(i => files[i].deps.length) ?? 0;
let points = arrange(ranks), visible = ids, drag = null;
let tx = 0, ty = 0, scale = 1;
const cards = new Map(), links = [];
const key = 'atlas:v2:' + JSON.stringify([project.name,files.map(f => f.path)]);

function save() {
  try { localStorage.setItem(key, JSON.stringify({points, layout:$('layout').value})); }
  catch { /* file URLs can disable storage */ }
}
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && saved.points.length === files.length &&
      saved.points.every(p => p.length === 2 && p.every(Number.isFinite))) {
    points = saved.points;
    $('layout').value = saved.layout;
  }
} catch { /* use defaults */ }

function add(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
function link(parent,i,label=files[i].path) {
  const button = add(parent,'button',label);
  button.onclick = () => {
    if ($('filter').value === 'cycles' && !cycle[i]) $('filter').value = 'all';
    select(i,true);
  };
  if (i === selected) button.className = 'active';
}
function list() {
  const query = $('search').value.trim().toLowerCase();
  const root = $('files'), folders = new Map();
  root.replaceChildren();
  for (const i of ids) {
    const f = files[i];
    if (![f.path,...f.symbols].some(s => s.toLowerCase().includes(query))) continue;
    let parent = root, path = '';
    for (const part of f.path.split('/').slice(0,-1)) {
      path += '/' + part;
      if (!folders.has(path)) {
        const folder = add(parent,'details','');
        add(folder,'summary',part);
        folder.open = true;
        folders.set(path,folder);
      }
      parent = folders.get(path);
    }
    link(parent,i,nameOf(i));
  }
  if (!root.childElementCount) add(root,'p','No matching files');
}
function inspect() {
  const panel = $('details'), f = files[selected];
  panel.replaceChildren();
  if (f) {
    add(panel,'h3','File details');
    add(panel,'h2',nameOf(selected));
    add(panel,'p',f.path + ' · ' + f.lines + ' lines');
    if (f.doc) add(panel,'p',f.doc);
    if (f.source !== undefined) {
      add(panel,'button','‹ ›  View source').onclick = () => {
        $('filename').textContent = f.path;
        $('source').replaceChildren();
        f.source.split('\n').forEach((line,n) => {
          add($('source'),'span',String(n+1).padStart(4)+'   ');
          $('source').append(line+'\n');
        });
        $('reader').showModal();
        $('source').scrollTop = 0;
      };
    }
    const group = cycles.find(g => g.includes(selected));
    if (group) {
      add(panel,'h3','Circular imports');
      group.filter(i => i !== selected).forEach(i => link(panel,i));
    }
    for (const [label, group] of [['Imports',f.deps],['Imported by',incoming[selected]]]) {
      add(panel,'h3',label+' · '+group.length);
      group.forEach(i => link(panel,i));
    }
    add(panel,'h3','Symbols · '+f.symbols.length);
    f.symbols.forEach(s => add(panel,'code',s));
  }
  if (project.errors.length) {
    add(panel,'h3','Skipped files');
    project.errors.forEach(e => add(panel,'p',e));
  }
}

function svg(parent, tag, attrs = {}, text = '') {
  const el = document.createElementNS(map.namespaceURI,tag);
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
  el.textContent = text;
  parent.append(el);
  return el;
}
const defs = svg(map,'defs'), world = svg(map,'g');
for (const color of ['#596989','#ae93ff','#ff997c']) {
  const marker = svg(defs,'marker',{id:'a'+color.slice(1),markerWidth:6,
    markerHeight:6,refX:6,refY:3,orient:'auto'});
  svg(marker,'path',{d:'M0 0L6 3L0 6Z',fill:color});
}
function move(i) {
  cards.get(i).setAttribute('transform','translate('+points[i].join(' ')+')');
}
function route({el,i,j}) {
  el.setAttribute('d',connector(points[i],points[j]));
}
function render() {
  world.replaceChildren();
  cards.clear();
  links.length = 0;
  const filter = $('filter').value;
  visible = filter === 'cycles' ? ids.filter(i => cycle[i]) :
    filter === 'near' && files.length ? [...new Set([selected,...incoming[selected],...files[selected].deps])] : ids;
  $('empty').hidden = !!visible.length;
  $("export").disabled = !visible.length;
  $('empty').textContent = files.length ? 'No circular imports found' : 'No readable Python files';
  const shown = new Set(visible);
  for (const i of visible) for (const j of files[i].deps) {
    if (!shown.has(j)) continue;
    const active = selected === i || selected === j;
    const color = active ? '#ae93ff' : filter === 'cycles' ? '#ff997c' : '#596989';
    const el = svg(world,'path',{fill:'none',stroke:color,'stroke-width':active?2.5:1.6,
      'marker-end':'url(#a'+color.slice(1)+')'});
    links.push({el,i,j});
  }
  links.forEach(route);
  for (const i of visible) {
    const active = selected === i;
    const g = svg(world,'g',{'data-i':i,'font-family':'system-ui,sans-serif'});
    cards.set(i,g);
    move(i);
    svg(g,'title',{},files[i].path);
    svg(g,'rect',{x:-91,y:-34,width:182,height:68,rx:11,fill:active?'#282143':'#171d2b',
      stroke:active?'#ae93ff':'#394359','stroke-width':active?2:1});
    svg(g,'circle',{cx:-73,cy:-8,r:5,fill:cycle[i]?'#ff997c':colors[ranks[i]%4]});
    const name = nameOf(i);
    svg(g,'text',{x:-60,y:-3,fill:'#eff2ff','font-size':14,'font-weight':600},
      name.length>16 ? name.slice(0,12)+'….py' : name);
    svg(g,'text',{x:-60,y:17,fill:'#a7b4cd','font-size':12},
      files[i].lines+' lines · '+files[i].deps.length+' imports');
  }
}
function camera() {
  world.setAttribute('transform','translate('+tx+' '+ty+') scale('+scale+')');
  $('percent').textContent = Math.round(scale*100)+'%';
}
function bounds() {
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for (const i of visible) {
    const [x,y] = points[i];
    left=Math.min(left,x-115); right=Math.max(right,x+115);
    top=Math.min(top,y-64); bottom=Math.max(bottom,y+64);
  }
  return [left,top,right-left,bottom-top];
}
function fit() {
  if (!visible.length) return;
  const [x,y,w,h] = bounds();
  scale = Math.min(1.35,map.clientWidth/w,map.clientHeight/h);
  tx = map.clientWidth/2 - (x+w/2)*scale;
  ty = map.clientHeight/2 - (y+h/2)*scale;
  camera();
}
function select(i,center=false) {
  selected = i;
  list(); inspect(); render();
  if ($('filter').value==='near') fit();
  else if (center) {
    scale = Math.max(.85,scale);
    tx = map.clientWidth/2 - points[i][0]*scale;
    ty = map.clientHeight/2 - points[i][1]*scale;
    camera();
  }
}
function zoom(factor,x=map.clientWidth/2,y=map.clientHeight/2) {
  const next = Math.min(4,Math.max(.001,scale*factor));
  tx = x-(x-tx)*next/scale;
  ty = y-(y-ty)*next/scale;
  scale = next;
  camera();
}
map.onwheel = e => {
  e.preventDefault();
  const rect = map.getBoundingClientRect();
  zoom(Math.exp(-e.deltaY*.0015),e.clientX-rect.left,e.clientY-rect.top);
};
map.onpointerdown = e => {
  if (drag || e.button !== 0) return;
  const card = e.target.closest('[data-i]');
  const i = card ? Number(card.dataset.i) : null;
  map.setPointerCapture(e.pointerId);
  drag = {id:e.pointerId,i,x:e.clientX,y:e.clientY,start:i===null?[tx,ty]:points[i]};
};
map.onpointermove = e => {
  if (!drag || drag.id!==e.pointerId) return;
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y, {i,start}=drag;
  if (!drag.moved && Math.hypot(dx,dy)<3) return;
  drag.moved = true;
  if (i===null) {
    tx=start[0]+dx; ty=start[1]+dy;
    camera();
  } else {
    points[i]=[start[0]+dx/scale,start[1]+dy/scale];
    move(i);
    for (const edge of links) if (edge.i===i || edge.j===i) route(edge);
  }
};
map.onpointerup = map.onpointercancel = map.onlostpointercapture = e => {
  if (!drag || drag.id!==e.pointerId) return;
  const {i,moved}=drag;
  drag=null;
  if (i!==null && moved) save();
  else if (i!==null && e.type==='pointerup') select(i);
};
$('repo').textContent=project.name;
$('stats').textContent=files.length+' files · '+incoming.reduce((n,a)=>n+a.length,0)+' imports · '+cycles.length+' cyclic groups';
$('search').oninput=list;
$('close').onclick=()=>$('reader').close();
$('filter').onchange=()=>{
  if ($('filter').value==='cycles' && cycles.length && !cycle[selected]) select(cycles[0][0]);
  else render();
  fit();
};
$('reset').onclick=$('layout').onchange=()=>{
  points=arrange(ranks,$('layout').value==='circle');
  save(); render(); fit();
};
$('fit').onclick=fit;
$('plus').onclick=()=>zoom(1.25);
$('minus').onclick=()=>zoom(.8);
$('export').onclick=()=>{
  const clone=map.cloneNode(true);
  clone.setAttribute('viewBox',bounds().join(' '));
  clone.lastElementChild.removeAttribute('transform');
  clone.setAttribute('style','background:#0a0d15');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));
  a.download='atlas.svg';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
document.onkeydown=e=>{
  if ($('reader').open || e.target.tagName==='INPUT' || e.ctrlKey || e.metaKey) return;
  if (e.key==='/') {e.preventDefault(); $('search').focus()}
  if (e.key==='f') fit();
};
window.onresize=fit;
select(selected);
fit();
