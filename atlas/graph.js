// Iterative Kosaraju traversal keeps deeply nested projects off the call stack.
function analyze(files) {
  const ids = files.map((_, i) => i);
  const incoming = ids.map(() => []);
  ids.forEach(i => files[i].deps.forEach(j => incoming[j].push(i)));
  const seen = new Set(), order = [];
  for (const root of ids) {
    const stack = [root];
    while (stack.length) {
      const i = stack.pop();
      if (i < 0) order.push(~i);
      else if (!seen.has(i)) {
        seen.add(i);
        stack.push(~i);
        for (const j of files[i].deps) stack.push(j);
      }
    }
  }
  const component = [], groups = [];
  for (const root of order.reverse()) {
    if (component[root] !== undefined) continue;
    const group = [], stack = [root];
    while (stack.length) {
      const i = stack.pop();
      if (component[i] !== undefined) continue;
      component[i] = groups.length;
      group.push(i);
      for (const j of incoming[i]) stack.push(j);
    }
    groups.push(group);
  }
  const ranks = groups.map(() => 0);
  groups.forEach((group, k) => {
    for (const i of group) for (const j of files[i].deps) {
      const target = component[j];
      if (target !== k) ranks[target] = Math.max(ranks[target], ranks[k] + 1);
    }
  });
  return {ids, incoming, cycle: ids.map(i => groups[component[i]].length > 1),
    ranks: ids.map(i => ranks[component[i]]), cycles: groups.filter(g => g.length > 1)};
}

function arrange(ranks, radial = false) {
  const counts = new Map(), used = new Map();
  ranks.forEach(r => counts.set(r, (counts.get(r) || 0) + 1));
  return ranks.map((r, i) => {
    if (radial) {
      const angle = 2 * Math.PI * i / ranks.length;
      const radius = Math.max(170, ranks.length * 36);
      return [radius * Math.cos(angle), radius * Math.sin(angle)];
    }
    const row = used.get(r) || 0;
    used.set(r, row + 1);
    return [r * 290, (row - (counts.get(r) - 1) / 2) * 130];
  });
}

function connector([x,y], [u,v]) {
  if (Math.abs(u-x) < 190) {
    const s = Math.sign(v-y) || 1;
    return 'M'+x+','+(y+34*s)+' C'+x+','+(y+v)/2+' '+u+','+(y+v)/2+' '+u+','+(v-36*s);
  }
  const s = Math.sign(u-x);
  return 'M'+(x+91*s)+','+y+' C'+(x+u)/2+','+y+' '+(x+u)/2+','+v+' '+(u-94*s)+','+v;
}
