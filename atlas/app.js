const $ = id => document.getElementById(id);
const files = project.files;
const ids = files.map((_, i) => i);
const incoming = files.map(() => []);
files.forEach((f, i) => f.deps.forEach(j => incoming[j].push(i)));
const nameOf = i => files[i].path.split('/').pop();
const colors = ['#aa90ff', '#67c4fc', '#53dbc0', '#ffb676', '#ee91ca'];
let selected = ids.find(i => files[i].deps.length) ?? 0;
let zoom = 1;
let fitAll = false;

function add(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}

function link(parent, i) {
  const button = add(parent, 'button', files[i].path);
  button.onclick = () => select(i);
  if (i === selected) button.className = 'active';
}

function list() {
  const query = $('search').value.trim().toLowerCase();
  $('files').replaceChildren();
  for (const i of ids) {
    const f = files[i];
    if ([f.path, ...f.symbols].some(s => s.toLowerCase().includes(query))) link($('files'), i);
  }
  if (!$('files').childElementCount) add($('files'), 'p', 'No matching files');
}

function inspect() {
  const panel = $('details');
  panel.replaceChildren();
  const f = files[selected];
  if (f) {
    add(panel, 'h3', 'File details');
    add(panel, 'h2', nameOf(selected));
    add(panel, 'p', f.path + ' · ' + f.lines + ' lines');
    if (f.doc) add(panel, 'p', f.doc);
    for (const [label, group] of [['Imports', f.deps], ['Imported by', incoming[selected]]]) {
      add(panel, 'h3', label + ' · ' + group.length);
      group.forEach(i => link(panel, i));
    }
    add(panel, 'h3', 'Symbols · ' + f.symbols.length);
    f.symbols.forEach(s => add(panel, 'code', s));
  }
  if (project.errors.length) {
    add(panel, 'h3', 'Skipped files');
    project.errors.forEach(e => add(panel, 'p', e));
  }
}

function svg(parent, tag, attrs = {}, text = '') {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  el.textContent = text;
  parent.append(el);
  return el;
}

// Put callers on the left and their dependencies on the right.
function draw() {
  const map = $('map');
  map.replaceChildren();
  const cols = [[], [], []];
  for (const i of ids) {
    const col = !incoming[i].length ? 0 : files[i].deps.length ? 1 : 2;
    cols[col].push(i);
  }
  const height = Math.max(...cols.map(c => c.length)) * 116 + 40;
  const width = 766;
  const scale = Math.max(fitAll ? 0 : .55, Math.min($('view').clientWidth / width,
    $('view').clientHeight / height)) * zoom;
  map.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  map.setAttribute('width', width * scale);
  map.setAttribute('height', height * scale);
  const points = [];
  cols.forEach((col, c) => col.forEach((i, r) => {
    points[i] = [22 + c * 260, height / 2 + (r - (col.length - 1) / 2) * 116];
  }));
  const defs = svg(map, 'defs');
  for (const color of ['#505d77', '#ae93ff']) {
    const marker = svg(defs, 'marker', {id:'a'+color.slice(1), markerWidth:6,
      markerHeight:6, refX:6, refY:3, orient:'auto'});
    svg(marker, 'path', {d:'M0 0L6 3L0 6Z', fill:color});
  }
  files.forEach((f, i) => f.deps.forEach(j => {
    const [x,y] = points[i], [u,v] = points[j];
    const active = [i,j].includes(selected);
    const color = active ? '#ae93ff' : '#505d77';
    const right = x <= u;
    const start = right ? x+170 : x;
    const end = x === u || !right ? u+170 : u;
    const bend = right ? 46 : -46;
    // Route long edges between rows so they do not cross a middle card.
    const mid = height / 2 - (cols[1].length % 2 ? 58 : 0);
    const route = Math.abs(x-u) > 260
      ? 'M'+start+' '+y+' C'+(start+bend)+' '+y+' '+start+' '+mid+' '+(start+bend)+' '+mid+
        ' H'+(end-bend)+' C'+end+' '+mid+' '+(end-bend)+' '+v+' '+end+' '+v
      : 'M'+start+' '+y+' C'+(start+bend)+' '+y+' '+
        (end+(x===u ? bend : -bend))+' '+v+' '+end+' '+v;
    svg(map, 'path', {d:route,
      fill:'none',stroke:color,'stroke-width':active ? 2.5 : 1.6,
      'marker-end':'url(#a'+color.slice(1)+')'});
  }));
  points.forEach(([x,y], i) => {
    const active = i === selected;
    const group = svg(map, 'g', {transform:'translate('+x+' '+y+')'});
    group.onclick = () => select(i);
    svg(group,'title',{},files[i].path);
    svg(group,'rect',{x:0,y:-33,width:170,height:66,rx:11,
      fill:active?'#282143':'#171d2b',stroke:active?'#ae93ff':'#394359','stroke-width':active?2:1});
    svg(group,'circle',{cx:17,cy:-8,r:5,fill:colors[i%5]});
    const name = nameOf(i);
    svg(group,'text',{x:30,y:-3,fill:'#eef1ff','font-size':15,'font-weight':600},
      name.length>15 ? name.slice(0,11)+'….py' : name);
    svg(group,'text',{x:30,y:18,fill:'#9caac5','font-size':12},files[i].lines+' lines');
  });
}

function select(i) {
  selected = i;
  list();
  inspect();
  draw();
  if (files.length) $('map').querySelectorAll('g')[i].scrollIntoView({block:'nearest',inline:'nearest'});
}

$('repo').textContent = project.name;
$('stats').textContent = files.length + ' files · ' +
  files.reduce((sum,f) => sum + f.deps.length, 0) + ' imports';
$('search').oninput = list;
if (files.length) {
  $('plus').onclick = () => {zoom = Math.min(4, zoom * 1.25); draw()};
  $('minus').onclick = () => {zoom = Math.max(.2, zoom / 1.25); draw()};
  $('fit').onclick = () => {fitAll = true; zoom = 1; draw()};
  window.onresize = draw;
  select(selected);
} else {
  inspect();
  add($('view'), 'p', 'No readable Python files found.');
}
