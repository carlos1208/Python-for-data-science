// Las armas de cada clase: qué forma puede llevar cada cual, su don y su golpe, botín, tienda, forja, refundir, guardado, cartas y que ninguna mande sobre las demás. Uso: node tests/armas.js
const assert = require('assert'), carga = require('./carga'), X = carga(); let bien = 0; const va = (n, f) => { f(); bien++; console.log('  bien: ' + n); }, copia = o => JSON.parse(JSON.stringify(o));
const nueva = (ids = ['baluarte', 'piromante', 'savia'], lvl = 60) => { const g = X.G = X.partidaNueva(); g.heroes = ids.map(c => carga.heroe(X, c, lvl, { n: c, q: 1 })); g.party = [0, 1, 2].filter(i => g.heroes[i]); g.gold = 1e7; return g; }, arma = (w, t = 6, q = 1) => ({ t, s: 'arma', e: 'x', q, ...(w ? { w } : {}) });

va('cada clase tiene las suyas, y cada senda, una para empezar', () => {
  assert.deepStrictEqual(Object.keys(X.ARMAS_DE).sort(), X.CLASSES.map(c => c.id).sort()); const usadas = new Set();
  for (const c of X.CLASSES) { const l = X.ARMAS_DE[c.id]; assert(l.length > 1 && new Set(l).size === l.length); l.forEach(w => { assert(X.ARMAS[w], w); usadas.add(w); }); assert.strictEqual(X.FORMA_DE[c.id].length, 3); for (const w of X.FORMA_DE[c.id]) assert(l.includes(w), c.id + w); } assert.strictEqual(usadas.size, Object.keys(X.ARMAS).length, 'sobra alguna forma');
  for (const [w, a] of Object.entries(X.ARMAS)) { assert(/^[a-z]{2}$/.test(w)); assert(a.n.length <= 24 && a.d.length <= 170 && a.g && a.va, w); for (const t of X.SETS) assert(`${a.w} ${t}`.length <= 32, `${a.w} ${t}`); }
  assert(X.ARMAS_DE.piromante.join() === 'ba,va' && X.ARMAS_DE.baluarte.includes('ee') && X.ARMAS_DE.baluarte.includes('ge'));
});
va('nadie se pone un arma que no es de su clase', () => {
  const g = nueva(), [b, p] = g.heroes; g.inv = [arma('ba', 6, 3), arma('ge', 6, 3)]; const [baston, espadas] = g.inv; assert(!X.leCuadra(baston, b) && X.leCuadra(baston, p)); assert(X.mejoraCon(baston, b).no && !X.leGana(X.mejoraCon(baston, b)) && X.leGana(X.mejoraCon(baston, p))); assert(!X.ponPieza(b, baston)); assert.strictEqual(X.planEquipo(b).eq.arma, espadas); X.mejorEquipo(b); assert.strictEqual(b.eq.arma, espadas); assert.strictEqual(X.formaArma(b), 'ge'); assert(X.ponPieza(p, baston)); assert(!X.sirveA(arma('ha', 6, 3)).length);
});
va('las únicas y las de jefe se adaptan a la mano que las lleva', () => {
  const g = nueva(), b = g.heroes[0]; b.eq.arma = arma('', 6, X.UNICO); assert.strictEqual(X.formaArma(b), X.formaSenda(b)); assert(X.eligeForma(b, 'ma') && !X.eligeForma(b, 'ba')); assert.strictEqual(X.formaArma(b), 'ma'); assert(!X.puedeRefundir(b.eq.arma, b, 'ge')); assert.strictEqual(X.validaPartida(copia(g)).heroes[0].emp, 'ma');
});
va('cada forma se nota: su don, su golpe y ninguna sin efecto', () => {
  for (const c of X.CLASSES) { const h = carga.heroe(X, c.id, 120, { q: 2 }), v = new Set(); for (const w of X.ARMAS_DE[c.id]) { h.eq.arma.w = w; const u = X.heroUnit(h), s = X.heroSpells(h).find(s => s.arma); assert(s, 'sin golpe de arma'); assert.deepStrictEqual(s.r, X.ARMAS[w].alc); v.add(JSON.stringify([u.mhp, u.crit, u.mcrit, u.cur, u.esc, u.comp, ['dano', 'recibe', 'esquiva'].map(k => (u.hk[k] || []).map(String))])); } assert.strictEqual(v.size, X.ARMAS_DE[c.id].length, c.id); delete h.eq.arma; assert(!X.poderArma(h).length && !X.heroSpells(h).some(s => s.arma)); }
});
va('el botín, la tienda, la forja y el taller dan armas que alguien puede usar', () => {
  const g = nueva(['filo', 'runico', 'tahur'], 80), de = new Set(g.heroes.flatMap(h => X.ARMAS_DE[h.cls])), vistas = new Set(); for (let i = 0; i < 4000; i++) { const it = X.conArma(X.rollItem(80, Math.random)); if (it.s === 'arma') { assert(de.has(it.w), it.w); vistas.add(it.w); } else assert(!('w' in it)); } assert.strictEqual(vistas.size, de.size);
  const foes = X.bossGroup(4, 3); for (let i = 0; i < 60; i++) { g.inv = []; for (const it of X.cobra(foes, { dif: 1 }).loot) assert(it.s !== 'arma' || it.q > 3 && !it.w || de.has(it.w)); } const c = X.recipe(5, 'arma'); for (const [k, n] of c.res) g.res[k] = n; g.inv = []; assert.strictEqual(X.forja(5, 'arma', 'f', 'mz').w, 'mz'); assert(/^Maza /.test(X.itemName(g.inv[0])), X.itemName(g.inv[0]));
});
va('refundir cambia la forma y nada más', () => { const g = nueva(), b = g.heroes[0], it = b.eq.arma; Object.assign(it, { w: 'ee', q: 3 }); const a = copia(it), o = g.gold; assert(!X.refunde(it, b, 'ba') && !X.refunde(it, b, 'ee')); assert(X.refunde(it, b, 'ma')); assert.deepStrictEqual(it, { ...a, w: 'ma' }); assert.strictEqual(g.gold, o - X.costeRefundir(it)); g.gold = 0; assert(!X.refunde(it, b, 'ge')); });
va('las partidas de antes reciben su forma, y lo de fuera se mira', () => {
  const g = nueva(['saeta', 'savia', 'cronista'], 150); g.inv = Array.from({ length: 6 }, (_, i) => arma('', i + 3)); g.inv.push({ ...arma('', 9, 3), z: X.CLASSES.findIndex(c => c.id === 'savia') + 'a' }, arma('zz'), arma('', 8, X.UNICO)); const v = X.validaPartida(copia(g)); assert(X.losHeroes(v).length === 3 && X.losHeroes(v).every(h => h.eq.arma.w === X.formaSenda(h))); assert(v.inv.every(it => it.q > 3 ? !it.w : X.ARMAS[it.w])); assert(X.ARMAS_DE.savia.includes(v.inv[6].w) || !v.inv[6].z); assert.deepStrictEqual(X.validaPartida(copia(v)).inv, v.inv);
  for (const h of X.losHeroes(v)) for (const w of X.ARMAS_DE[h.cls]) { h.eq.arma.w = w; const c = X.aCarta(h), d = X.deCarta(c); assert.strictEqual(X.formaArma(d), w); assert.strictEqual(X.heroUnit(d).mhp, X.heroUnit(h).mhp); assert(c.length <= X.LARGO_CARTA); } const h = v.heroes[0]; h.eq.arma.w = 'ar'; assert.strictEqual(X.formaArma(X.aNivel(h, 80, 80, 2, 0)), 'ar', 'con equipo prestado se conserva la forma');
  assert.strictEqual(X.okGenero({ ...arma('ba') }).w, 'ba'); assert(!('w' in X.okGenero(arma('zz')))); assert(!('w' in X.okGenero({ t: 3, s: 'capa', e: 'f', q: 1, w: 'ba' })));
});
console.log(`Armas: ${bien} comprobaciones bien`);
