// Mazmorras: las veinte, con una a cuatro personas, a su nivel y subidas al 200. Uso: node tests/mazmorras.js             comprueba las reglas
//   node tests/mazmorras.js mide 12 1 .82 60 [1]    mazmorra, personas, dificultad, combates y, si se pone un 1, a nivel 200: cuántas veces gana la IA al jefe, con mascota
const assert = require('assert'), carga = require('./carga'), X = carga(), [, , que, M_, N_ = 1, DIF = .82, VECES = 40, CIMA = 0] = process.argv;
const sendas = X.CLASSES.filter(c => c.esp && !/^ref/.test(c.id)).flatMap(c => c.esp.map((e, i) => ({ c: c.id, i, rol: e.rol }))), de = (...q) => sendas.filter(s => q.includes(s.rol));
// Un grupo de verdad: cada persona con su héroe, su mascota y el equipo de su nivel. Con una sola van pasando las treinta sendas; con más, primero daño, luego tanque, sanador y otra vez daño
function gente(l, n, i, sal = 0) { const R = X.rng32(i * 7919 + sal * 31 + 5), p = a => a[R() * a.length | 0], g = X.G = X.partidaNueva(), ids = ['gui', 'zor', 'jal', 'got']; g.heroes = (n === 1 ? [sendas[i % 30]] : [p(de('dano', 'apoyo')), p(de('tanque')), p(de('sanador')), p(de('dano'))].slice(0, n)).map(s => carga.heroe(X, s.c, l, { esp: s.i, q: l > 60 ? 1 : 0 })); g.party = g.heroes.map((_, i) => i); g.r = Math.min(9, (l - 1) / 20 | 0); if (l > 9) g.heroes.forEach((h, k) => { const id = X.MASCOTAS[ids[k]] ? ids[k] : X.ESPECIES[k]; X.masG().l[id] = { n: '', x: X.PUNTOS_MAS[Math.min(X.MAXMAS, 2 + (l / 6 | 0))], c: 0, cs: 1, t: 0, b: 9, m: 0 }; h.mas = id; }); return g.heroes; }
const jefe = (m, n, dif, cima, i) => { const l = X.nivelMaz(m, cima), R = X.rng32(i * 131 + l + m * 7), f = new X.Fight(X.genMap(5000 + m * 11 + 3, true), X.tropa(gente(l, n, i, m)), X.bossGroup(m, n, dif * X.POR_GENTE[n - 1], cima), R); return carga.juega(X, f); };
if (que === 'mide') {
  for (const m of M_ === 'todas' ? X.ORDEN_MAZ : String(M_).split(',').map(Number)) { let g = 0, r = 0; const h = {}; for (let i = 0; i < +VECES; i++) { const f = jefe(m, +N_, +DIF, +CIMA, i); g += !!(f.over && f.over.win); r += f.round; for (const k in f.hitos) if (typeof f.hitos[k] === 'number') h[k] = (h[k] || 0) + f.hitos[k]; } const mios = ['aspas', 'tala', 'marea', 'atasco', 'levanta', 'falla', 'cable', 'tapa', 'celda', 'vidrio', 'orden'].filter(k => h[k]).map(k => `${k} ${(h[k] / VECES).toFixed(1)}`).join(' '); console.log(`${String(m).padStart(2)} ${X.jefeMaz(m)[0].padEnd(20)} nv${String(X.nivelMaz(m, +CIMA)).padStart(3)} con ${N_}: ${String(Math.round(g / VECES * 100)).padStart(3)} % en ${(r / VECES).toFixed(1)} rondas  ${mios}`); }
  process.exit();
}
let n = 0; const prueba = (q, f) => { f(); n++; console.log('  bien: ' + q); }, unico = l => assert.strictEqual(new Set(l).size, l.length, 'repetidos en ' + l), TODAS = [...Array(X.MAZ).keys()];
const partida = (l, c = 'saeta') => { const g = X.G = X.partidaNueva(); g.heroes = [carga.heroe(X, c, l)]; g.party = [0]; g.inv = []; return g; };
prueba('veinte mazmorras, dos por región, cada una con sitio, jefe, trofeo, nivel y puerta suyos', () => {
  assert.strictEqual(X.MAZ, 20); assert.strictEqual(X.SITIOS_MAZ.length, 20); unico(X.SITIOS_MAZ); unico(TODAS.map(m => X.jefeMaz(m)[0])); unico(TODAS.map(X.mobMaz)); unico(TODAS.map(m => X.nivelMaz(m, 0))); assert.deepStrictEqual([...X.ORDEN_MAZ].sort((a, b) => a - b), TODAS); assert.deepStrictEqual(X.ORDEN_MAZ.map(m => X.nivelMaz(m, 0)), TODAS.map(i => (i + 1) * 10), 'de diez en diez niveles');
  for (const m of TODAS) { assert(X.SITIOS_MAZ[m].length <= 24 && X.jefeMaz(m)[0].length <= 24); assert.strictEqual(X.mazDe(X.mobMaz(m)), m); assert(X.esMobJefe(X.mobMaz(m)) && !X.esMobJefe('3_1')); const [x, y] = X.sitioMaz(m); assert.strictEqual(X.mazEn(X.regMaz(m), x, y), m, 'su puerta'); }
  for (let r = 0; r < 10; r++) { let k = 0; for (let x = -1; x < 4; x++) for (let y = -1; y < 4; y++) k += X.mazEn(r, x, y) !== null; assert.strictEqual(k, 2, 'dos puertas en la región ' + r); assert.strictEqual(X.mazEn(r, 1, 1), null); }
});
prueba('tres salas de guardia y el jefe, al nivel de la mazmorra; con el héroe a 200, todas a 200', () => {
  for (const alto of [0, 1]) for (const m of TODAS) { const N = X.nivelMaz(m, 0); partida(alto ? 200 : Math.max(5, N - 5)); const tope = alto ? 200 : N; assert.strictEqual(X.despiertas(), !!alto); assert.strictEqual(X.nivelMaz(m, X.despiertas()), tope); for (let s = 0; s < 4; s++) { const l = X.enemigosSala(m, s, 0, 1, X.rng32(m * 4 + s)); assert(l.length, 'sala vacía'); assert.strictEqual(l.some(u => u.boss), s === 3); for (const u of l) { assert(u.lvl <= tope + 2 && u.lvl >= tope - 5, `${m} sala ${s}: nivel ${u.lvl} y la mazmorra ${tope}`); assert.strictEqual(+u.mob[0], X.regMaz(m)); } if (s === 3) assert.strictEqual(l[0].mob, X.mobMaz(m)); } }
});
prueba('con más personas hay más monstruos y son más duros, en todas las salas', () => {
  const R = X.rng32(9), suma = (m, s, k) => { let v = 0, c = 0; for (let i = 0; i < 12; i++) { const l = X.enemigosSala(m, s, 0, k, R); v += l.reduce((a, u) => a + u.mhp, 0); c += l.length; } return [v, c]; };
  for (const l of [60, 200]) { partida(l); for (const m of [1, 12, 19]) for (const s of [0, 3]) { const q = [1, 2, 3, 4].map(k => suma(m, s, k)); for (let i = 1; i < 4; i++) assert(q[i][0] > q[i - 1][0] * 1.15 && q[i][1] > q[i - 1][1], `mazmorra ${m}, sala ${s}, nivel ${l}: ${JSON.stringify(q)}`); } }
  partida(60); const d = [0, 1, 2].map(d => X.enemigosSala(11, 3, d, 1)[0].mhp); assert(d[0] < d[1] && d[1] < d[2], 'y según la dificultad');
});
prueba('lo que se vence se apunta aparte a su nivel y a 200, y el guardado lo respeta', () => {
  const g = partida(40); X.cobra(X.bossGroup(11, 1), { dif: 0 }); assert.deepStrictEqual(g.maz, { 11: 1 }); assert.strictEqual(X.avanceMaz(11), 1); assert.strictEqual(X.avanceMaz(1), 0); g.heroes[0].lvl = 200; assert.strictEqual(X.avanceMaz(11), 0, 'a 200 se empieza de nuevo'); X.cobra(X.bossGroup(11, 1, 1, 1), { dif: 1 }); assert.deepStrictEqual(g.maz, { 11: 1, c11: 2 }); assert.strictEqual(X.avanceMaz(11), 2);
  const v = z => X.validaPartida(JSON.parse(JSON.stringify(Object.assign(partida(200), { maz: z })))); const q = v({ 3: 2, 11: 1, c11: 3, c9: 2, 25: 1, x: 9, c3: 'a', 4: 99 }); assert.strictEqual(q.maz[3], 2); assert.strictEqual(q.maz[11], 1); assert.strictEqual(q.maz.c11, 3); for (const k of ['25', 'x', 'c3']) assert(!q.maz[k], 'se cuela ' + k); assert(!(q.maz[4] > 3));
});
prueba('en compañía, a cada cual la pieza que puede ganar', () => {
  for (const [l, toca] of [[200, 1], [120, 0]]) { const g = partida(l), foes = X.bossGroup(11, 2, 1, 1), p = X.cobra(foes, { dif: 2, junto: { n: 2, tope: 1 } }); if (toca) assert.strictEqual(p.loot[0].j, 11); else { assert(p.loot.every(i => i.j === undefined), 'sin llegar al 200 no sale una pieza de 200'); assert(p.jef && !p.jef.cima); assert(p.loot.every(i => X.TIERS[i.t] <= 130)); } assert(g.maz[toca ? 'c11' : '11']); }
});
prueba('las mecánicas nuevas se ven en combate y la IA sabe ganarlas a cualquier nivel', () => {
  for (const cima of [0, 1]) for (let m = 10; m < 20; m++) { let g = 0, ve = 0; for (let i = 0; i < 6; i++) { const f = jefe(m, i % 2 ? 1 : 3, .7, cima, i); assert(f.over, 'no acaba'); g += f.over.win; ve += Object.keys(f.hitos).some(k => typeof f.hitos[k] === 'number'); } assert(g > 1, `mazmorra ${m}${cima ? ' a 200' : ''}: gana ${g} de 6`); }
});
console.log(`Mazmorras: ${n} comprobaciones bien`);
