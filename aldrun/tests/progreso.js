// Comprueba que la progresión llega al nivel 200 y que los datos son coherentes. Uso: node tests/progreso.js
const assert = require('assert'), carga = require('./carga'), X = carga(), r = X.rng32(7);
for (const n of [1, 3]) {
  const h = X.newHero('x', 'saeta'); let f = 0;
  while (h.lvl < 200 && f < 5000) { const reg = Math.min(9, (h.lvl - 1) / 20 | 0), foes = X.genGroup(reg, h.lvl, h.lvl, n, r).map(g => X.mobUnit(reg, g.i, g.l)); X.gainXp(h, X.fightXp(foes, h.lvl, 0) / (1 + X.REPARTO * (n - 1))); f++; }
  assert.equal(h.lvl, 200); assert.equal(h.pts, 995); X.gainXp(h, 1e12); assert.equal(h.lvl, 200); X.autoStats(h); assert.equal(h.pts, 0);
  assert.equal(X.heroSpells(h).length, 12); console.log(`Nivel 200 con ${n} héroe(s): ${f} combates (sin misiones, retos ni jefes)`);
}
assert.equal(X.CLASSES.length, 10); const ids = new Set();
for (const c of X.CLASSES) {
  assert.equal(c.sp.length, 8, c.id); assert.equal(c.esp.length, 3, c.id); assert.equal(c.tal.length, 6, c.id);
  for (const e of c.esp) { assert(!ids.has(e.id), 'senda repetida ' + e.id); ids.add(e.id); assert.equal(new Set([...c.sp, ...e.sp].map(s => s.n)).size, 12, e.id); for (const s of [...c.sp, ...e.sp]) for (const q of s.fx) if (q.k === 'sum') assert(X.SUMMONS[q.id], q.id); }
  // a cualquier nivel y con cualquier senda se puede construir la unidad y siempre hay algo que lanzar
  for (const l of [1, 5, 9, 10, 15, 30, 77, 150, 200]) for (let i = 0; i < 3; i++) { const h = X.newHero('x', c.id); h.lvl = l; h.esp = i; h.tal = [0, 1, 2, 0, 1, 2]; const u = X.heroUnit(h); assert(u.mhp > 0 && u.spells.length >= 2, c.id + l); for (const s of u.spells) for (const f of s.fx) if (f.k === 'dmg' || f.k === 'dot') assert(Number.isFinite(X.SIN_COMBATE.calc(u, f, undefined, { sp: s, gastado: 0 })), `la ficha de ${s.n} no da un número`); }
}
for (let t = 0; t < 21; t++) for (const s in X.SLOTS) { const c = X.recipe(t, s); assert(c.res.every(([k]) => X.resName(k))); assert.notEqual(c.res[0][0], c.res[1][0]); }
// en cada mapa se puede ir de cualquier salida a las demás y a la puerta de cada edificio; en cada sala, los dos bandos se alcanzan
const { K, bfs, DIRS } = X;
for (let reg = 0; reg < 10; reg++) {
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) {
    const camp = x === 1 && y === 1, maz = x === 2 && !y, esp = camp ? X.campamento(reg) : maz ? X.entradaMazmorra(reg) : null, m = X.genMap(X.semillaDe(reg, x, y), camp || maz); if (camp) m.clear(); if (esp) for (const c of X.tapadas(esp)) m.set(K(c.x, c.y), 3);
    const sal = Object.entries(X.EXITS).filter(([d]) => d === 'oeste' ? x > 0 : d === 'este' ? x < 2 : d === 'norte' ? y > 0 : y < 2).map(e => e[1]), q = bfs(sal[0], (a, b) => !!m.get(K(a, b))); for (const e of sal) assert(q.has(K(e.x, e.y)), `salida ${reg} ${x} ${y}`);
    if (esp) for (const o of esp.objs) assert([...q.keys()].some(k => { const n = q.get(k); return Math.abs(n.x - o.x) + Math.abs(n.y - o.y) <= 2; }), `edificio ${o.k} de la región ${reg}`);
  }
  for (let s = 1; s < 4; s++) { const m = X.genMap(5000 + reg * 11 + s, true), f = new X.Fight(m, X.tropa([X.newHero('a', 'saeta')]), X.genGroup(reg, 5, 9, 1, r).map(g => X.mobUnit(reg, g.i, g.l))), q = bfs(f.starts[0][0], (a, b) => !!m.get(K(a, b))); for (const c of [...f.starts[0], ...f.starts[1]]) assert(q.has(K(c.x, c.y)), `sala ${s} de la región ${reg}`); }
}
console.log('Datos y mapas correctos');

// ---- Partida: guardar y cargar, partidas antiguas, botín, armado y misiones ----
{
  const g = X.partidaNueva(); X.G = g; const h = X.newHero('Aren', 'filo'); g.heroes.push(h); g.party = [0];
  const ida = X.deCodigo(X.aCodigo(g)); assert.equal(ida.heroes[0].cls, 'filo'); assert.equal(X.validaPartida({ heroes: [] }), null); assert.equal(X.deCodigo('basura'), null);
  const vieja = X.validaPartida({ v: 1, heroes: [{ name: 'Vieja', cls: 'savia', lvl: 80, xp: 5, pts: 3, base: { int: 100 }, eq: { arma: { t: 8, s: 'arma', e: 'f', q: 2 } } }], party: [0], opt: { snd: 0, spd: 2 } });
  assert.equal(vieja.heroes[0].esp, 0); assert.equal(vieja.heroes[0].tal.length, 6); assert.equal(vieja.opt.snd, 0); assert.equal(vieja.opt.mus, 1); assert.equal(vieja.heroes[0].eq.arma.q, 2);
  assert.equal(X.validaPartida({ heroes: [{ cls: 'filo', lvl: 9999, esp: 7, tal: [9, 1, 'x'] }], party: [4], r: 99 }).heroes[0].lvl, 200);
  for (let i = 0; i < 60; i++) { const r = Math.min(9, (h.lvl - 1) / 20 | 0), foes = i % 6 ? X.genGroup(r, h.lvl, h.lvl, 1, Math.random).map(q => X.mobUnit(r, q.i, q.l)) : X.bossGroup(r, 1), o = X.cobra(foes, { reto: i % 2, dif: i % 3 }); assert(o.oro > 0 && o.filas.length === 1 && Number.isFinite(h.xp)); }
  assert(g.inv.length && g.inv.length <= 200); X.armadoRecomendado(h); assert.equal(h.pts, 0); assert(!X.hayMejor(h));
  for (const m of X.misiones(0)) if (m.done) { X.cobraMision(m); assert.equal(X.misiones(0)[m.i].got, true); }
  assert(X.validaPartida(JSON.parse(JSON.stringify(g)))); assert.equal(X.CRONICA.length, 10);
  // vitrina: el género no cambia al recargar ni al mover el grupo, solo con las victorias; y no se puede comprar dos veces lo mismo
  const verV = () => JSON.stringify(X.vitrina().map(a => a.it)), v0 = verV(); g.heroes.push(X.newHero('Otra', 'savia')); g.party = [1, 0]; assert.equal(verV(), v0); g.gold = 1e7; g.inv.length = 0; const p0 = X.vitrina()[2].p; assert(X.compraVitrina(2)); assert.equal(g.gold, 1e7 - p0); assert.equal(X.compraVitrina(2), null); assert.equal(g.inv.length, 1);
  X.G = X.validaPartida(JSON.parse(JSON.stringify(g))); assert.equal(verV(), v0); assert(X.vitrina()[2].ido && !X.vitrina()[0].ido); X.G.wins += 5; assert.notEqual(verV(), v0); assert(X.vitrina().every(a => !a.ido && X.TIERS[a.it.t] <= h.lvl && new Set(X.vitrina().map(b => b.it.s)).size === 4)); X.G = g; g.party = [0];
  // mejorar en la forja: sube de grado, cobra lo que dice y el último grado pide un trofeo del jefe
  const pieza = { t: 8, s: 'casco', e: 'f', q: 1 }, da = () => { for (const [k, n] of X.costeMejora(pieza).res) g.res[k] = n; g.gold = X.costeMejora(pieza).gold; }; g.res = {}; g.gold = 1e7; assert(!X.mejorable(pieza)); da(); assert(X.mejorable(pieza)); g.gold--; assert(!X.mejorable(pieza)); g.gold++; X.mejora(pieza); assert(pieza.q === 2 && g.gold === 0 && Object.values(g.res).every(n => !n));
  assert(X.costeMejora(pieza).res.some(([k]) => k === '3_b')); da(); X.mejora(pieza); assert.equal(pieza.q, 3); assert(!X.mejorable(pieza));
}
// ---- El armado cambia el papel: la misma clase aguanta, cura o pega más según la senda y los puntos ----
for (const c of X.CLASSES.filter(c => c.esp.some(e => e.rol === 'tanque') && c.esp.some(e => e.rol === 'dano'))) {
  const p = c.esp.map((e, i) => ({ rol: e.rol, ...X.perfil(carga.heroe(X, c.id, 100, { esp: i })) })), de = r => p.find(q => q.rol === r);
  assert(de('tanque').aguante > de('dano').aguante * 1.25, c.id + ': el tanque debe aguantar más'); assert(de('dano').dano > de('tanque').dano * 1.15, c.id + ': el atacante debe pegar más'); if (de('sanador')) assert(de('sanador').cura > de('dano').cura * 1.15, c.id + ': el sanador debe curar más');
}
// ---- Ningún combate es eterno ----
{
  const f = new X.Fight(new Map(), X.tropa([X.newHero('a', 'savia')]), [X.mobUnit(0, 0, 5)]); f.start(); for (let g = 0; !f.over && g < 999; g++) f.next(); assert(f.over && f.round >= 50 && f.round < 75, 'aunque nadie haga nada, el cansancio tiene que acabarlo');
  // un rincón con la entrada tapada por un aliado que no se mueve: el monstruo no encuentra camino hasta el más cercano, así que rodea y va a por el que tapa
  const m = new Map([[9, 14], [8, 13], [8, 15], [7, 13], [6, 13]].map(([x, y]) => [X.K(x, y), 1])), hs = ['domador', 'savia'].map(c => carga.heroe(X, c, 60, { esp: 0 })), q = new X.Fight(m, X.tropa(hs), [X.mobUnit(5, 3, 60)]); q.start(); const [a, b, w] = q.units; Object.assign(a, { x: 8, y: 14 }); Object.assign(b, { x: 7, y: 14, pm: 0, mpm: 0 }); Object.assign(w, { x: 8, y: 12, pm: 3, pa: 6, aim: 0, hechos: [] });
  for (let g = 0; g < 4; g++) { for (let e, n = 0; n++ < 20 && (e = q.auto(w));); Object.assign(w, { pm: 3, pa: 6, aim: 0, uses: {}, hechos: [] }); } assert.equal(X.dist(w, b), 1, 'el monstruo tiene que llegar hasta quien tapa el paso');
}
console.log('Partida, botín, armados y final de los combates correctos');
