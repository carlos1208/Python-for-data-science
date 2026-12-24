// Comprueba que la progresión llega al nivel 200 y que los datos son coherentes. Uso: node tests/progreso.js
const assert = require('assert'), X = require('./carga')(), r = X.rng32(7);
for (const n of [1, 3]) {
  const h = X.newHero('x', 'saeta'); let f = 0;
  while (h.lvl < 200 && f < 5000) { const reg = Math.min(9, (h.lvl - 1) / 20 | 0), foes = X.genGroup(reg, h.lvl, h.lvl, n, r).map(g => X.mobUnit(reg, g.i, g.l)); X.gainXp(h, X.fightXp(foes, h.lvl, 0) / (1 + .35 * (n - 1))); f++; }
  assert.equal(h.lvl, 200); assert.equal(h.pts, 995); X.gainXp(h, 1e12); assert.equal(h.lvl, 200); X.autoStats(h); assert.equal(h.pts, 0);
  assert.equal(X.heroSpells(h).length, 12); console.log(`Nivel 200 con ${n} héroe(s): ${f} combates (sin misiones, retos ni jefes)`);
}
assert.equal(X.CLASSES.length, 10); const ids = new Set();
for (const c of X.CLASSES) {
  assert.equal(c.sp.length, 8, c.id); assert.equal(c.esp.length, 3, c.id); assert.equal(c.tal.length, 6, c.id);
  for (const e of c.esp) { assert(!ids.has(e.id), 'senda repetida ' + e.id); ids.add(e.id); assert.equal(new Set([...c.sp, ...e.sp].map(s => s.n)).size, 12, e.id); for (const s of [...c.sp, ...e.sp]) for (const q of s.fx) if (q.k === 'sum') assert(X.SUMMONS[q.id], q.id); }
  // a cualquier nivel y con cualquier senda se puede construir la unidad y siempre hay algo que lanzar
  for (const l of [1, 5, 9, 10, 15, 30, 77, 150, 200]) for (let i = 0; i < 3; i++) { const h = X.newHero('x', c.id); h.lvl = l; h.esp = i; h.tal = [0, 1, 2, 0, 1, 2]; const u = X.heroUnit(h); assert(u.mhp > 0 && u.spells.length >= 2, c.id + l); }
}
for (let t = 0; t < 21; t++) for (const s in X.SLOTS) { const c = X.recipe(t, s); assert(c.res.every(([k]) => X.resName(k))); assert.notEqual(c.res[0][0], c.res[1][0]); }
// en cada mapa, las salidas y los edificios se pueden alcanzar
const { K, bfs, DIRS } = X;
for (let reg = 0; reg < 10; reg++) for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) { const camp = x === 1 && y === 1, dun = x === 2 && !y, m = X.genMap(1000 + reg * 97 + x * 13 + y * 31, camp || dun), ob = camp ? [[7, 4], [4, 7], [10, 5], [5, 10]] : dun ? [[7, 5]] : []; for (const o of ob) m.set(K(...o), 1); const q = bfs({ x: 0, y: 0 }, (a, b, k) => !!m.get(k)); for (const e of Object.values(X.EXITS)) assert(q.has(K(e.x, e.y)), `salida ${reg} ${x} ${y}`); for (const o of ob) assert(DIRS.some(d => q.has(K(o[0] + d[0], o[1] + d[1]))), `edificio ${reg}`); }
console.log('Datos y mapas correctos');
