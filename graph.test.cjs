const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {analyze, arrange, connector} = vm.runInNewContext(
  fs.readFileSync('atlas/graph.js','utf8') + '\n({analyze, arrange, connector})');
const graph = analyze([[1],[2],[1,3],[],[]].map(deps => ({deps})));
assert.equal(graph.cycles.length, 1);
assert.equal(graph.cycle.join(), 'false,true,true,false,false');
assert.equal(graph.ranks.join(), '0,1,1,2,0');
assert.equal(new Set(arrange(graph.ranks).map(String)).size, 5);
assert.notEqual(connector([0,0],[300,0]), connector([0,20],[300,0]));
assert.equal(analyze(Array.from({length:10000}, (_,i) =>
  ({deps:i === 9999 ? [] : [i+1]}))).ranks[9999],9999);
