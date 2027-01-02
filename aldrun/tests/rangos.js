// Prueba en Node de los rangos de equipo y del Paragón: cuentas, topes, atributos, chatarra, árboles, experiencia tras el 200, guardado, cartas y mesas de menos nivel. Uso: node tests/rangos.js
const assert = require('assert'), carga = require('./carga'), X = carga(), { heroe } = carga; let mal = 0;
const prueba = (n, f) => { try { f(); console.log('  bien  ' + n); } catch (e) { mal++; console.log('  MAL   ' + n + ': ' + e.message.split('\n')[0]); } };
const partida = (l = 100, q = 2) => { const g = X.partidaNueva(); g.heroes = [heroe(X, 'piromante', l, { q }), heroe(X, 'baluarte', l, { q }), heroe(X, 'savia', l, { q })]; g.party = [0, 1, 2]; g.gold = 1e7; g.ch = 1e5; g.r = 4; X.G = X.validaPartida(JSON.parse(JSON.stringify(g))); return X.G; };
const azar = X.rng32(5), lleno = (h, a = 'abc', r = 20) => { h.rg = Object.fromEntries(Object.keys(X.SLOTS).map(s => [s, { r, a }])); return h; };
const pelea = (hs, s) => { const f = new X.Fight(X.genMap(s), hs.map(X.heroUnit), X.bossGroup(9, 3, 1.7), X.rng32(s)); f.start(); return f; };

prueba('doce atributos en cuatro familias, cuatro árboles y textos que caben', () => {
  assert(Object.keys(X.ATRIBUTOS).length === 12); for (const f in X.FAMILIAS) assert(X.letrasDe(f).length === 3); const n = new Set(); for (const a of Object.values(X.ATRIBUTOS)) { assert(!n.has(a.n) && a.n.length <= 24 && a.d.length <= 170); n.add(a.n); }
  X.ARBOLES.forEach((A, i) => { assert(A.nodos.length === 4 && A.mae.length === 2); assert.equal(4 * X.TOPE_NODO + 2 * X.CUESTA_MAE, X.PUNTOS_ARBOL); for (const [m, , d] of A.mae) assert(m.length <= 24 && d.length <= 170 && !n.has(m), m), n.add(m); A.nodos.forEach((q, j) => { assert(q[0].length <= 24 && !n.has(q[0]), q[0]); n.add(q[0]); const t = X.textoNodo(i, j, 10); assert(t.length <= 170 && !/undefined|NaN|\.\d/.test(t), t); }); });
});
prueba('el rango sube lo que da la pieza, y nada que no deba', () => {
  for (let t = 0; t < X.TIERS.length; t++) for (const s in X.SLOTS) { const o = X.itemStats({ t, s, e: 'f', q: 2 }), m = X.conRango(o, 20); assert(X.conRango(o, 0) === o); for (const k in o) { if (['crit', 'res', 'pa', 'pm', 'ran', 'ini'].includes(k)) assert.equal(m[k], o[k]); else assert(m[k] > o[k] && m[k] <= Math.ceil(o[k] * 1.3), `${s} ${k}: ${o[k]} ${m[k]}`); } }
  const h = heroe(X, 'piromante', 200, { q: 3 }), a = X.heroStats(h); h.rg = { arma: { r: 20, a: 'dfj' } }; const b = X.heroStats(h); assert(b.int > a.int && b.hp > a.hp && b.pa === a.pa && b.pm === a.pm);
});
prueba('un rango cada diez niveles, y se paga con chatarra y oro', () => {
  const g = partida(47), h = g.heroes[0]; assert.equal(X.topeRango(h), 4); const c = X.costeRango(0), ch = g.ch, o = g.gold; assert.equal(X.subeRango(h, 'arma', azar), ''); assert(g.ch === ch - c.ch && g.gold === o - c.gold && X.rangoDe(h, 'arma') === 1); for (let i = 0; i < 3; i++) assert(X.subeRango(h, 'arma', azar) !== null); assert.equal(X.subeRango(h, 'arma', azar), null, 'pasa del tope');
  g.ch = 0; assert.equal(X.subeRango(h, 'casco', azar), null, 'fía'); g.ch = 100; g.gold = 0; assert.equal(X.subeRango(h, 'casco', azar), null, 'fía oro'); g.gold = 1e6; delete h.eq.casco; assert.equal(X.subeRango(h, 'casco', azar), null, 'sube un hueco vacío');
});
prueba('despierta un atributo en los rangos 6, 11 y 16, sin repetir en la pieza', () => {
  for (let i = 0; i < 60; i++) { const g = partida(200), h = g.heroes[0], en = []; for (let r = 1; r <= 20; r++) if (X.subeRango(h, 'arma', azar)) en.push(r); assert.deepEqual(en, X.ABRE_ATR); assert.equal(new Set(h.rg.arma.a).size, 3); }
});
prueba('subir todo reparte: ninguna pieza se adelanta más de un rango', () => { const g = partida(130), h = g.heroes[0]; g.ch = 700; const { n } = X.subeRangos(h, azar), l = Object.keys(X.SLOTS).map(s => X.rangoDe(h, s)); assert(n > 20 && Math.max(...l) - Math.min(...l) <= 1, l.join()); assert(g.ch >= 0 && !X.hayRango(h)); g.ch = 1e6; X.subeRangos(h, azar); assert(Object.keys(X.SLOTS).every(s => X.rangoDe(h, s) === 13)); });
prueba('reforjar: la familia que se elige, nunca un atributo que ya esté, y llega a la unión', () => {
  const g = partida(200), h = g.heroes[0]; for (const f in X.FAMILIAS) { lleno(h, 'adg'); const ch = g.ch; let n = 0; for (let i = 0; i < 3; i++) { if (X.ATRIBUTOS[h.rg.arma.a[i]].f === f) continue; const l = X.reforja(h, 'arma', i, f, azar); assert(X.ATRIBUTOS[l].f === f && new Set(h.rg.arma.a).size === 3); n++; } assert.equal(ch - g.ch, n * X.REFORJA); assert.equal(X.unionDe(h.rg.arma.a), f); assert.equal(X.reforja(h, 'arma', 0, f, azar), null, 'cobra sin poder cambiar nada'); }
  g.ch = 0; assert.equal(X.reforja(h, 'arma', 0, 'f', azar), null);
});
prueba('cada atributo y cada unión hacen lo que dicen', () => {
  const base = X.heroStats(heroe(X, 'savia', 200, { q: 3 })); for (const [l, q] of Object.entries(X.ATRIBUTOS)) { const h = heroe(X, 'savia', 200, { q: 3 }); h.rg = { arma: { r: 6, a: l } }; const p = X.poderesRango(h), s = X.heroStats(h); assert.equal(p.length, 1); const eng = ['dano', 'recibe', 'esquiva', 'cura', 'turno'].some(k => p[0][k]), st = { vida: 'hp', crit: 'crit', saña: 'mcrit', esc: 'esc', cur: 'cur', ini: 'ini', chis: 'chis' }[q.k]; assert(eng !== !!st, q.n); if (st) assert(s[st] > base[st], q.n); }
  for (const f in X.FAMILIAS) { const h = heroe(X, 'savia', 200, { q: 3 }); h.rg = { arma: { r: 20, a: X.letrasDe(f).join('') } }; const [k, v] = X.UNION[f], p = X.poderesRango(h)[0]; if (k === 'dano' || k === 'recibe') assert(p[k]() >= v); }
});
prueba('la chatarra: mejor pieza, más; y desguazar no toca lo que sirve', () => {
  const g = partida(100, 1), it = q => ({ t: 9, s: 'arma', e: 'f', q }); assert(X.chatarraDe(it(0)) < X.chatarraDe(it(1)) && X.chatarraDe(it(2)) < X.chatarraDe(it(3))); g.inv = [{ t: 2, s: 'arma', e: 'f', q: 0 }, { t: 10, s: 'arma', e: 'f', q: 2 }]; const l = X.desguazables(2); assert(l.length === 1 && l[0].t === 2); const ch = g.ch; assert.equal(X.desguaza(l[0]), g.ch - ch); assert(g.inv.length === 1 && X.desguaza(l[0]) === 0);
});
prueba('ganar un combate da chatarra, y más con jefes', () => { const g = partida(100), ch = g.ch, p = X.cobra([X.mobUnit(4, 0, 98), X.mobUnit(4, 1, 98), X.mobUnit(4, 2, 98)]); assert(p.ch > 0 && g.ch === ch + p.ch); const b = X.cobra(X.bossGroup(4, 3, 1)); assert(b.ch > p.ch); });
prueba('Paragón: un punto cada dos niveles desde el 100 y un árbol lleno al llegar al 200', () => {
  assert.deepEqual([99, 100, 101, 102, 156, 200].map(l => X.puntosParagon({ lvl: l })), [0, 1, 1, 2, 29, 51]); const h = heroe(X, 'filo', 200, { q: 3 }); assert.equal(X.libresParagon(h), 51); assert.equal(X.paragonDe(h).a, 1); const n = X.reparteParagon(h, 1); assert.equal(X.cuestaArbol(X.leeNodos(h.pg.p[1])), 50); assert.equal(X.libresParagon(h), 1); assert(n === 42, n); assert(!X.puedeNodo(h, 1, 0)); X.vaciaArbol(h, 1); assert.equal(X.libresParagon(h), 51);
});
prueba('las maestrías piden 15 y 30 puntos, cuestan cinco y se cogen una vez', () => { const h = heroe(X, 'filo', 200, { q: 3 }); assert(!X.ponNodo(h, 1, 4)); for (let i = 0; i < 10; i++) X.ponNodo(h, 1, 0); assert(!X.ponNodo(h, 1, 0) && !X.puedeNodo(h, 1, 4)); for (let i = 0; i < 5; i++) X.ponNodo(h, 1, 1); assert(X.ponNodo(h, 1, 4) && !X.ponNodo(h, 1, 4) && !X.puedeNodo(h, 1, 5)); assert.equal(X.gastadoParagon(h), 20); });
prueba('a cada nivel, el reparto solo no deja puntos sin motivo', () => { for (let l = 100; l <= 200; l++) { const h = heroe(X, 'savia', l, { q: 2 }); X.reparteParagon(h, 3); const q = X.libresParagon(h); assert(q <= (l === 200 ? 1 : 4), `${l}: sobran ${q}`); } });
prueba('solo cuenta el árbol despierto', () => { const h = heroe(X, 'filo', 200, { q: 3 }), a = X.heroStats(h); X.reparteParagon(h, 0); X.despiertaArbol(h, 1); assert.deepEqual(X.heroStats(h), a); X.despiertaArbol(h, 0); assert(X.heroStats(h).hp > a.hp); });
prueba('cada maestría hace algo en combate', () => {
  for (let A = 0; A < 4; A++) { if (X.ARBOLES[A].id === 'bus') continue; for (const j of [4, 5]) { const nom = `${X.ARBOLES[A].mae[j - 4][0]}`; let toca = 0; for (let s = 1; s < 14 && !toca; s++) { const hs = ['baluarte', 'filo', 'savia'].map(c => heroe(X, c, 200, { q: 2 })), con = hs.map(h => { X.despiertaArbol(h, A); h.pg.p[A] = '000000'.split('').map((_, i) => i === j ? 1 : 0).join(''); return h; }), f = pelea(con, s), g = pelea(hs.map(h => ({ ...h, pg: undefined })), s); carga.juega(X, f, 14); carga.juega(X, g, 14); const huella = q => JSON.stringify([q.round, q.units.map(u => [u.hp, u.log])]); if (huella(f) !== huella(g)) toca = 1; assert(f.units.every(u => Number.isFinite(u.hp))); } assert(toca, nom); } }
});
prueba('Buscatesoros: cuenta el mejor del grupo, y paga', () => { const g = partida(200, 3); assert.equal(X.ventaja('oro'), 0); X.reparteParagon(g.heroes[0], 2); X.despiertaArbol(g.heroes[0], 2); assert(Math.abs(X.ventaja('oro') - .1) < 1e-9 && Math.abs(X.ventaja('xp') - .06) < 1e-9 && X.ventaja('manos') === 1); const p = X.cobra([X.mobUnit(9, 0, 198)]); assert(Object.keys(p.res).length > 0); X.despiertaArbol(g.heroes[0], 0); assert.equal(X.ventaja('oro'), 0); });
prueba('tras el nivel 200 la experiencia sube el Paragón, cada vez más despacio y con tope', () => {
  const h = heroe(X, 'filo', 199, { q: 2 }); X.gainXp(h, X.xpNeed(199) + 10); assert(h.lvl === 200 && h.xp === 0 && h.pg.x === 10 && h.pg.n === 0); X.gainXp(h, X.xpParagon(0)); assert(h.pg.n === 1 && X.puntosParagon(h) === 52 && X.xpParagon(5) > X.xpParagon(1)); for (let i = 0; i < 80; i++) X.gainXp(h, 1e12); assert.equal(X.puntosParagon(h), X.MAX_PARAGON); for (let A = 0; A < 4; A++) X.reparteParagon(h, A); assert.equal(X.libresParagon(h), 0);
});
prueba('el botín del combate avisa de los puntos nuevos', () => { const g = partida(101), h = g.heroes[0]; h.xp = X.xpNeed(101) - 1; const p = X.cobra([X.mobUnit(5, 0, 101)]), n = p.filas[0].nuevo.find(q => q.t === 'paragon'); assert(n && n.n === 1); });
prueba('guardado: ida y vuelta, y lo de fuera se limpia', () => {
  const g = partida(200, 3), h = g.heroes[0]; lleno(h, 'abc'); X.reparteParagon(h, 1); h.pg.n = 7; const v = X.validaPartida(JSON.parse(JSON.stringify(g))); assert.deepEqual(v.heroes[0].rg, h.rg); assert.deepEqual(v.heroes[0].pg, h.pg); assert.equal(v.ch, g.ch); assert(!X.losHeroes(v)[1].rg && !X.losHeroes(v)[1].pg);
  const m = X.okRangos({ arma: { r: 99, a: 'aaz!' }, casco: { r: 1.5, a: '' }, capa: { r: 6, a: '' }, otra: { r: 3, a: '' }, botas: { r: 3, a: 'abc' } }); assert(m.arma.r === 20 && m.arma.a.length === 3 && new Set(m.arma.a).size === 3 && !m.casco && m.capa.a.length === 1 && !m.otra && m.botas.a === ''); assert.equal(X.okRangos('x'), null); assert.equal(X.okRangos({}), null);
  const p = X.okParagon({ n: 0, a: 9, p: ['aaaa11', 'aaaa11', 'zz', 4] }, { lvl: 200 }); assert(p.a === 3 && X.gastadoParagon({ lvl: 200, pg: p }) <= 51 && p.p.length === 4); assert.equal(X.okParagon({ n: 3 }, { lvl: 80 }), null);
});
prueba('cartas: van y vuelven con rangos y Paragón, y caben', () => {
  let max = 0; for (const c of X.CLASSES) for (let e = 0; e < 3; e++) { const h = heroe(X, c.id, 200, { esp: e, q: 3, n: 'Ñandúñandúñandúñ' }); lleno(h, 'alg'); X.reparteParagon(h, 1); X.despiertaArbol(h, 1); h.pg.n = 149; for (const s in h.eq) { h.eq[s].g = '5R5R'; const z = X.todasEse(c.id).find(z => X.sitiosEse(z).includes(s)); if (z) h.eq[s].z = z; } h.mas = undefined; const t = X.aCarta(h), d = X.deCarta(t); assert(d, t); assert.equal(X.aCarta(d), t); assert.deepEqual(X.heroStats(d), X.heroStats(h)); max = Math.max(max, t.length); } assert(max <= X.LARGO_CARTA - 60, 'larga: ' + max); console.log('        la carta más larga: ' + max);
  const h = heroe(X, 'filo', 50, {}); assert(X.aCarta(h).length < 90, X.aCarta(h));
});
prueba('en una mesa de menos nivel bajan con ella; en la arena y los duelos igualados no cuentan', () => {
  const h = heroe(X, 'filo', 200, { q: 3 }); lleno(h); X.reparteParagon(h, 1); const b = X.aNivel(h, 60, 60, 1, 1); assert.equal(X.rangoDe(b, 'arma'), 6); assert.equal(X.atributosDe(b, 'arma'), 'a'); assert.equal(X.nodosDe(b), null); const m = X.aNivel(h, 150, 150, 1, 1), n = X.nodosDe(m); assert(n[0] < 10 && n[4] === 1 && !n[5], n.join()); const a = X.aNivel(h, 200, 200, 2, 0); assert(!a.rg && !a.pg);
});
console.log(mal ? `${mal} fallos` : 'Todo correcto'); process.exit(mal ? 1 : 0);
