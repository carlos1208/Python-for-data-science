// La campaña de principio a fin sin pantalla: guion bien escrito, pasos, combates con objetivo, decisiones, premios y partidas de otras versiones. Uso: node tests/historia.js
const assert = require('assert'), C = require('./carga'), X = C(), copia = o => JSON.parse(JSON.stringify(o));
const nueva = (l, cls = ['baluarte', 'savia', 'piromante'], o = {}) => { X.G = X.partidaNueva(); X.G.heroes = cls.map(c => C.heroe(X, c, l, o)); X.G.party = cls.map((_, i) => i); };

// ---- Guion ----
const quien = q => { if (/^m:\d_\d$/.test(q)) return X.REGIONS[q[2]].m[q[4]]; return q === 'voz' || q === 'nota' || X.GENTE[q]; };
function mira(l, sitio, d) { // recorre una conversación por todas sus ramas; devuelve lo que se recuerda de ella
  const c = new Set(); for (let x of l) {
    if (typeof x === 'function') { x = x(d); if (Array.isArray(x[0])) { mira(x, sitio, d); continue; } } if (x.op) { mira([x.q], sitio, d); assert(x.op.length > 1 && x.op.length < 4 && x.op.some(o => !o[2]), sitio); if (x.c) c.add(x.c); for (const o of x.op) { assert(o[0].length < 46, sitio + ': respuesta larga: ' + o[0]); mira(o[1], sitio, d); } continue; }
    assert(quien(x[0]), `${sitio}: ${x[0]}`); assert(x[1].length > 0 && x[1].length < 240, `${sitio}: ${x[1].length} letras: ${x[1]}`); assert(!/\{(?!n\}|apodo\})/.test(x[1]), sitio); assert(!/ {2}|\.\.\.|"/.test(x[1]), sitio + ': ' + x[1]);
  } return c;
}
assert.equal(X.CAPITULOS.length, 10); let frases = 0; X.CAPITULOS.forEach((c, r) => {
  assert(X.GENTE[c.q]); assert.equal(c.p.at(-1).t, 'habla'); assert.equal(c.p.at(-2).t, 'jefe'); const todo = new Set(); for (const p of c.p) { const s = `${c.n}, ${p.t}`; assert(p.o.length < 90, s + ': ' + p.o.length); if (p.en) assert(X.nivelZona(r, ...p.en), s); if (p.t === 'busca') p.d.forEach(l => mira(l, s, {})); else for (const l of [p.a, p.d]) if (l) for (const d of [{}, { c0: 1, c1: 1, c4: 1, c6: 1, c8: 1 }]) mira(l, s, d).forEach(k => todo.add(k)); if (/busca|caza|jefe/.test(p.t)) assert(p.rec.length < 160, s); if (p.con) assert(X.GENTE[p.con]); frases++; }
  assert(todo.has('c' + r) || r === 9 && todo.has('c10'), 'sin decisión: ' + c.n); const letra = c.p.filter(p => p.t === 'busca').flatMap(p => p.d.at(-1)).find(f => f[0] === 'nota'); if (r % 2 && r < 9) assert(new RegExp('(^|— )' + 'ALBA'[(r - 1) / 2] + '$').test(letra[1]), 'letra de ' + c.n);
}); for (const g of Object.values(X.GENTE)) { if (g.charla) for (const v of [0, 1]) assert(g.charla(Object.fromEntries([...Array(11)].map((_, i) => ['c' + i, v]))).every(s => s.length < 200)); if (g.cls) assert(X.CLS[g.cls].esp[g.esp]); }

// ---- Toda la campaña, en orden, con las decisiones en cada rama ----
const lucha = (l, rnd, n = X.G.party.length) => { const q = X.luchaHist(l, n, rnd); return X.preparaHist(new X.Fight(X.genMap(77 + l), X.tropa(X.G.party.map(i => X.G.heroes[i])).concat(q.ali), q.foes, rnd), q); };
for (const rama of [0, 1, 2]) {
  nueva(200); const rnd = X.rng32(5 + rama); assert.equal(X.capAbierto(9), false); let premios = 0;
  X.CAPITULOS.forEach((c, r) => {
    assert(X.capAbierto(r), 'cerrado: ' + c.n); assert.equal(X.vecinoDe(r), r === 9 ? null : c.q); c.p.forEach((p, k) => {
      assert.equal(X.pasoDe(r), p); const o = X.objetivo(r); assert(o.o && !/[{}]/.test(o.o) && o.va < o.de); const g = X.validaPartida(copia(X.G)); assert.deepEqual(g.hist, X.G.hist); // se guarda y se recupera en cualquier paso
      const elige = l => { for (let x of l || []) if (x.c) X.hist().d[x.c] = Math.min(rama, x.op.length - 1); }; elige(p.a);
      if (p.t === 'busca') { const orden = p.d.map((_, i) => i).sort(() => rnd() - .5); orden.forEach((i, j) => { const q = X.recogeHist(r, i); assert.equal(q.d, p.d[j]); assert.equal(q.fin, j === p.d.length - 1); assert.equal(X.recogeHist(r, i), null); assert.equal(X.vaPaso(r), j + 1); }); X.avanzaHist(r); }
      else if (p.t === 'caza') { X.G.kills[r + '_' + p.i] = (X.G.kills[r + '_' + p.i] || 0) + p.n - 1; assert.deepEqual(X.revisaHist(), []); X.G.kills[r + '_' + p.i]++; assert.deepEqual(X.revisaHist(), [r]); }
      else if (p.t === 'jefe') { X.G.kills[r + '_b'] = 1; assert.deepEqual(X.revisaHist(), [r]); }
      else if (p.t === 'vence') { const f = lucha(r, rnd); assert(X.vaMeta(f).t); C.juega(X, f, 60); assert(f.over, 'no acaba: ' + p.l.n); if (f.over.win) for (const u of f.units.filter(u => u.clave && !u.side)) assert(!u.dead); X.avanzaHist(r); }
      else { assert.equal(X.quienHabla(r), p.con); assert.equal(X.charlaPaso(r), p.d); elige(p.d); X.avanzaHist(r); }
      if (k === c.p.length - 1) { const oro = X.G.gold, q = X.cierraCap(r); assert(X.G.gold > oro && q.item && X.SLOTS[q.item.s] && X.TIERS[q.item.t] <= X.regHi(r)); premios++; }
    }); assert(X.capHecho(r)); assert.equal(X.avanzaHist(r), null);
  }); assert.equal(premios, 10); assert.equal(X.letrasVistas().join(''), 'ALBA'); assert.equal(X.vecinoDe(9), 'alba'); assert.equal(X.nombreGente('censo'), rama ? X.APODOS[rama] : 'Próculo');
}

// ---- Partidas de antes: sin historia, con jefes ya vencidos o con datos estropeados ----
nueva(68); X.G.kills = { '0_b': 3, '0_0': 40 }; const vieja = X.validaPartida(copia(X.G)); assert.equal(vieja.hist, undefined); X.G = vieja; assert.equal(X.pasoDe(0).t, 'habla'); assert(X.capAbierto(3) && !X.capAbierto(4));
while (X.pasoDe(0).t !== 'vence') X.avanzaHist(0); X.avanzaHist(0); assert.equal(X.pasoDe(0).t, 'habla', 'a un jefe ya vencido no hay que volver'); assert.match(X.charlaPaso(0)[0][1], /Rey Jalatín/);
X.G.hist = { p: [99, -4, 'x', null], n: 'no', d: { c0: 7, mal: 1, __proto__: 3, c10: 2, y0: 1 } }; const rara = X.validaPartida(copia(X.G)).hist; assert.deepEqual(rara.p, [X.CAPITULOS[0].p.length, 0, 0, 0, 0, 0, 0, 0, 0, 0]); assert.deepEqual(rara.d, { c0: 2, c10: 2, y0: 1 }); X.G.hist = 5; assert.equal(X.validaPartida(copia(X.G)).hist, undefined);

// ---- Reglas de los objetivos ----
const hasta = t => { const r = X.CAPITULOS.findIndex(c => c.p.some(p => p.t === 'vence' && t(p.l))); nueva(r * 20 + 15); while (X.pasoDe(r).t !== 'vence') X.avanzaHist(r); const f = lucha(r, X.rng32(9)); f.start(); return f; };
let f = hasta(l => l.ronda && l.clave); f.kill(f.units.find(u => u.clave), f.units.find(u => u.side)); assert.equal(f.over.win, false, 'si cae quien hay que proteger, se pierde');
f = hasta(l => l.ronda); const n0 = f.meta.n; for (let g = 0; !f.over && g < 900; g++) { for (const u of f.units) u.hp = u.mhp; f.next(); f.take(); } assert(f.over.win && f.round === n0 + 1, 'aguantar hasta el final gana');
f = hasta(l => l.olas); const antes = f.units.length; for (const w of f.units.filter(u => u.side)) f.kill(w, f.units[0]); assert(!f.over && f.units.length > antes, 'al caer un grupo llega el siguiente'); while (!f.over) for (const w of f.units.filter(u => u.side && !u.dead)) f.kill(w, f.units[0]); assert(f.over.win);
f = hasta(l => l.jefe && !l.solo); f.kill(f.units.find(u => u.clave && u.side), f.units[0]); assert(f.over.win && f.units.some(u => u.side && !u.dead), 'con quien manda basta');
f = hasta(l => l.pistas); const u0 = f.units[0]; for (const z of f.zones.filter(z => z.z === 'pista')) { assert(!f.over); f.pisa(u0, [{ x: z.x, y: z.y }]); } assert(f.over.win, 'recogerlo todo gana'); assert.equal(X.vaMeta(f).va, f.pistas);
f = hasta(l => l.ali && l.pistas); for (const u of f.units.filter(u => !u.side && !u.aliado)) f.kill(u, f.units.find(u => u.side)); assert.equal(f.over && f.over.win, false, 'los aliados no siguen sin el grupo');
f = hasta(l => l.duelo); assert(f.units.filter(u => u.side).length === 1 && f.units.find(u => u.side).k === 'ascua');

// ---- Dificultad: nadie se queda atascado ----
let g = 0, t = 0; X.CAPITULOS.forEach((c, r) => { const k = c.p.findIndex(p => p.t === 'vence'), hi = X.nivelZona(r, ...c.p[k].en)[1]; for (const [cls, v] of [[['sanguino'], 1], [['domador'], 2], [['baluarte', 'savia', 'piromante'], 3], [['saeta', 'filo'], 4]]) { nueva(hi, cls); X.hist().p[r] = k; const f = C.juega(X, lucha(r, X.rng32(v * 31 + r)), 60); t++; if (f.over && f.over.win) g++; } });
assert(g >= t * .85, `solo se ganan ${g} de ${t}`); console.log(`Historia bien: 10 capítulos, ${frases} pasos, 3 finales; combates con objetivo ganados sin ayuda, ${g} de ${t}`);
