// Comprueba que la progresión llega al nivel 200 y que los datos son coherentes. Uso: node tests/progreso.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = ['data.js', 'engine.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
vm.runInThisContext(src + ';Object.assign(globalThis,{CLASSES,CLS,REGIONS,TIERS,SLOTS,SUMMONS,genGroup,mobUnit,rng32,autoStats,newHero,fightXp,gainXp,heroSpells,heroStats,resName,recipe,genMap,EXITS,K,MAXLV,bfs,DIRS})');
const r = rng32(7);
for (const n of [1, 3]) {
  const h = newHero('x', 'saeta'); let f = 0;
  while (h.lvl < 200 && f < 5000) { const reg = Math.min(9, (h.lvl - 1) / 20 | 0), foes = genGroup(reg, h.lvl, h.lvl, n, r).map(g => mobUnit(reg, g.i, g.l)); gainXp(h, fightXp(foes, h.lvl, 0) / (1 + .35 * (n - 1))); f++; }
  assert.equal(h.lvl, 200); assert.equal(h.pts, 995); gainXp(h, 1e12); assert.equal(h.lvl, 200); autoStats(h); assert.equal(h.pts, 0);
  assert.equal(heroSpells(h).length, 10); console.log(`Nivel 200 con ${n} héroe(s): ${f} combates (sin misiones, retos ni jefes)`);
}
assert(CLASSES.length >= 8); for (const c of CLASSES) { assert.equal(c.sp.length, 10, c.id); assert.equal(new Set(c.sp.map(s => s.n)).size, 10); for (const s of c.sp) for (const e of s.fx) if (e.k === 'sum') assert(SUMMONS[e.id]); }
for (let t = 0; t < 21; t++) for (const s in SLOTS) { const c = recipe(t, s); assert(c.res.every(([k]) => resName(k))); assert.notEqual(c.res[0][0], c.res[1][0]); }
// en cada mapa, las salidas y los edificios se pueden alcanzar
for (let reg = 0; reg < 10; reg++) for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) { const camp = x === 1 && y === 1, dun = x === 2 && !y, m = genMap(1000 + reg * 97 + x * 13 + y * 31, camp || dun), ob = camp ? [[7, 4], [4, 7], [10, 5], [5, 10]] : dun ? [[7, 5]] : []; for (const o of ob) m.set(K(...o), 1); const q = bfs({ x: 0, y: 0 }, (a, b, k) => !!m.get(k)); for (const e of Object.values(EXITS)) assert(q.has(K(e.x, e.y)), `salida ${reg} ${x} ${y}`); for (const o of ob) assert(DIRS.some(d => q.has(K(o[0] + d[0], o[1] + d[1]))), `edificio ${reg}`); }
console.log('Datos y mapas correctos');
