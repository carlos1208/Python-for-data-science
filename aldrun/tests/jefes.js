// Jefes: cada mecánica castiga a quien no responde y perdona a quien responde. Uso: node tests/jefes.js            comprueba las reglas, caso por caso
//                                                                              node tests/jefes.js mide 4 3 1 60  región, héroes, dificultad y combates: qué pasa cuando la IA responde y cuando no se entera
const assert = require('assert'), carga = require('./carga'), X = carga(), [, , que, R_ = 0, N_ = 3, DIF = 1, VECES = 40] = process.argv, HI = r => 20 * r + 20;

if (que === 'mide') {
  const O = require('./banco')(X), r = +R_, n = +N_, sp = X.CLASSES.filter(c => c.esp && !/^ref/.test(c.id)).flatMap(c => c.esp.map((e, i) => ({ c: c.id, i, rol: e.rol }))), de = (...q) => sp.filter(s => q.includes(s.rol)), P = X.Fight.prototype, { ai, take } = P;
  const eq = i => { const Z = X.rng32(i * 7919 + r * 31 + 5), p = a => a[Z() * a.length | 0]; return (n === 1 ? [sp[i % 30]] : [p(de('dano', 'apoyo')), p(de('tanque')), p(de('sanador'))].slice(0, n)).map(s => carga.heroe(X, s.c, HI(r), { esp: s.i })); };
  for (const modo of ['responde', 'no se entera']) {
    const c = {}; let gana = 0, ron = 0; P.take = function () { for (const e of this.ev) if (/^(aviso|furia|come|brotan|planta|arranca|calla|mira)$/.test(e.t) || e.mec) { const k = e.mec ? 'estalla' : e.t; c[k] = (c[k] || 0) + 1; } return take.call(this); };
    P.ai = modo === 'responde' ? ai : function (u) { const j = this.jefe; this.jefe = null; this.lado = () => 0; const o = ai.call(this, u); this.jefe = j; delete this.lado; return o; };
    for (let i = 0; i < +VECES; i++) { const q = O.combate(eq(i), HI(r), 'jefe', i * 131 + HI(r), +DIF); gana += q.win; ron += q.rondas; }
    console.log(`${X.REGIONS[r].b[0]}, ${n} contra él, ${modo.padEnd(12)} gana ${Math.round(gana / VECES * 100)} % en ${(ron / VECES).toFixed(1)} rondas  ${Object.entries(c).map(([k, v]) => `${k} ${(v / VECES).toFixed(1)}`).join(' · ')}`);
  }
  process.exit();
}

// Un combate puesto a mano: suelo liso salvo las rocas que se digan, solo el jefe enfrente, y nadie juega por su cuenta. El azar es siempre el del medio: sin críticos ni variación.
const { K, Fight } = X, pon = (u, x, y) => { u.x = x; u.y = y; return u; };
function monta(r, clases = ['baluarte', 'piromante'], sitios = [[7, 9], [3, 9]], jefe = [7, 7], rocas = []) {
  const hs = X.tropa(clases.map(c => carga.heroe(X, c, HI(r)))), j = X.bossGroup(r, hs.length)[0], f = new Fight(new Map(rocas.map(c => [K(...c), 1])), hs, [j], () => .5); hs.forEach((h, i) => pon(h, ...sitios[i])); pon(j, ...jefe); const ev = f.start(); return { f, j, hs, ev };
}
const hasta = (f, u, ev = []) => { let g = 0; do { f.next(); ev.push(...f.take()); assert(g++ < 40 && !f.over, 'no le llega el turno'); } while (f.cur !== u); return ev; }; // pasa turnos sin hacer nada hasta el próximo de u
const ajeno = (f, u, ev = []) => { hasta(f, u, ev); f.next(); ev.push(...f.take()); return ev; }; // …y también acaba el de u
const hay = (ev, t, u) => ev.filter(e => e.t === t && (!u || e.u === u)), hiere = (f, u, k, e = 't', src = null) => { f.hurt(u, u.mhp * k, e, src || f.units.find(w => w.side !== u.side), 0, {}); return f.take(); }, caso = [];
const prueba = (t, g) => { try { g(); caso.push(t); } catch (e) { console.error(`MAL ${t}: ${e.message.split('\n').slice(0, 3).join(' ')}`); process.exitCode = 1; } };

prueba('todos explican qué hacen, cómo se responde y qué cambia al enfurecerse', () => { assert.equal(X.MECANICAS.length, X.REGIONS.length); for (const m of X.MECANICAS) for (const k of 'ndcf') assert(m[k] && m[k].length > 5, m.n + ' ' + k); assert.equal(new Set(X.MECANICAS.map(m => m.n)).size, 10); });
prueba('los jefes se enfurecen una sola vez, por debajo del 40 %', () => { for (let r = 0; r < 10; r++) { const { f, j } = monta(r); j.buffs = []; j.el = 'x'; let n = hay(hiere(f, j, .5), 'furia').length; assert.equal(n, 0, 'antes de tiempo, región ' + r); f.kd = 1; for (let i = 0; i < 6; i++) n += hay(hiere(f, j, .05), 'furia').length; assert.equal(n, 1, `región ${r}: ${n}`); assert.equal(f.sum(j, 'dp') >= 15, true); } });

prueba('Jalatín: suelta un pedazo por cada quinto de vida, se come los que tenga al lado y no los demás', () => {
  const { f, j } = monta(0), t = () => f.units.filter(u => u.trozo && !u.dead); hiere(f, j, .1); assert.equal(t().length, 0); hiere(f, j, .15); assert.equal(t().length, 1); const a = t()[0]; assert.equal(X.dist(a, j), 1); assert.equal(a.side, 1);
  let hp = j.hp, ev = hasta(f, j); assert.equal(hay(ev, 'come', j).length, 1); assert(a.dead && j.hp > hp, 'comérselo cura'); hiere(f, j, .25); const b = t()[0]; pon(b, 0, 0); hp = j.hp; ev = hasta(f, j); assert.equal(hay(ev, 'come').length, 0); assert.equal(j.hp, hp); hiere(f, j, .25); assert.equal(t().length, 3, 'enfurecido, de dos en dos');
});
prueba('Zarza: las raíces salen donde se avisó; quien se ha ido se libra', () => {
  const { f, j, hs: [a, b] } = monta(1), ev = f.cur === j ? (f.next(), f.take()) : ajeno(f, j); assert.equal(hay(ev, 'aviso', j).length, 1); const z = f.zones.find(z => z.z === 'aviso'); assert.deepEqual([...z.k].sort(), [K(a.x, a.y), K(b.x, b.y)].sort());
  pon(a, 8, 10); const va = a.hp, vb = b.hp; hasta(f, j); assert.equal(a.hp, va, 'quien se va no recibe nada'); assert(b.hp < vb); assert(f.est(b, 'enraizado') && !f.est(a, 'enraizado')); assert(!f.zones.length); f.next(); f.take(); assert(!f.zones.length, 'un turno sí y otro no');
});
prueba('Percebe: duro de frente, blando por la espalda, y se vuelve al pegar', () => {
  const { f, j, hs: [a] } = monta(2), g = { e: 'f', p: 3, k: 'dmg' }, de = (x, y) => { pon(a, x, y); return f.calc(a, g, j, { u: a }); }; j.mira = { x: 0, y: 1 }; const l = de(9, 7), d = de(7, 9), e = de(7, 5); assert(Math.abs(d / l - .55) < .01, `frente ${d / l}`); assert(Math.abs(e / l - 1.3) < .01, `espalda ${e / l}`);
  pon(a, 7, 6); if (f.cur !== j) hasta(f, j); const s = j.spells.find(s => s.r[0] <= 1 && s.fx.some(q => q.k === 'dmg')); j.pa = 99; f.cast(j, s, 7, 6); assert.deepEqual(j.mira, { x: 0, y: -1 }, 'mira a quien pega');
  j.mira = { x: 0, y: 1 }; hiere(f, j, .7, 'f', a); assert(j.mem.furia); j.mira = { x: 0, y: 1 }; j.mem.vuelta = 0; f.hurt(j, 10, 'f', a, 0, {}); assert.deepEqual(j.mira, { x: 0, y: -1 }, 'enfurecido, se vuelve'); j.mira = { x: 0, y: 1 }; f.hurt(j, 10, 'f', a, 0, {}); assert.deepEqual(j.mira, { x: 0, y: 1 }, 'una vez por ronda');
});
prueba('Hollín: a la tercera revienta, solo cerca, y con agua se apaga', () => {
  for (const agua of [0, 1]) { const { f, j, hs: [a, b] } = monta(3); let g = 0; while (!f.zones.length) { assert(g++ < 5, 'no avisa nunca'); ajeno(f, j); } assert.equal(f.est(j, 'presion'), 3); assert(f.zones[0].k.has(K(7, 9)) && !f.zones[0].k.has(K(3, 9))); if (agua) { const ev = hiere(f, j, .01, 'a'); assert(!f.zones.length && hay(ev, 'apaga', j).length === 1); assert.equal(f.est(j, 'presion'), 2); } const va = a.hp, vb = b.hp, ev = hasta(f, j); assert.equal(ev.some(e => e.mec), !agua); assert.equal(a.hp < va, !agua); assert.equal(b.hp, vb); }
});
prueba('Bruma: un farol a solas y dos en grupo; con ellos apenas se la hiere, sin ellos sí, y vuelve a encenderlos una vez', () => {
  assert.equal(monta(4, ['saeta'], [[7, 9]]).f.units.filter(u => u.farol).length, 1); const { f, j, hs: [a] } = monta(4), l = () => f.units.filter(u => u.farol && !u.dead), g = { e: 't', p: 3, k: 'dmg' }, con = f.calc(a, g, j, { u: a }); assert.equal(l().length, 2); for (const w of l()) { assert.equal(w.spells.length + w.mpm, 0); assert.equal(X.lookDe ? 1 : w.look, X.lookDe ? 1 : 'farol'); }
  f.kill(l()[0]); assert(f.est(j, 'brumoso')); f.kill(l()[0]); assert(!f.est(j, 'brumoso')); const sin = f.calc(a, g, j, { u: a }); assert(Math.abs(con / sin - .2) < .01, `con faroles ${con / sin}`); hasta(f, j); assert.equal(l().length, 0); hiere(f, j, .55); hasta(f, j); assert.equal(l().length, 2); while (l().length) f.kill(l()[0]); hasta(f, j); assert.equal(l().length, 0);
});
prueba('Faraón: la maldición daña a los de alrededor, sean de quien sean', () => {
  for (const cerca of [0, 1]) { const { f, j, hs: [a, b] } = monta(5); let g = 0; while (!f.est(a, 'maldito') && !f.est(b, 'maldito')) { assert(g++ < 4); ajeno(f, j); } const w = f.est(a, 'maldito') ? a : b, o = w === a ? b : a; pon(w, 7, cerca ? 8 : 13); pon(o, cerca ? 0 : 7, cerca ? 13 : 12); const v = [w.hp, o.hp, j.hp]; hasta(f, j); assert(w.hp < v[0]); assert.equal(o.hp < v[1], !cerca, 'el compañero'); assert.equal(j.hp < v[2], !!cerca, 'el Faraón'); assert(!f.est(w, 'maldito')); }
});
prueba('Escarcha: dos turnos quieto congelan; andar lo evita', () => {
  const { f, hs: [a, b] } = monta(6), ev = []; let pierde = 0; if (f.cur !== a) hasta(f, a, ev); for (let i = 0; i < 6; i++) { f.next(); const l = f.take(); ev.push(...l); while (f.cur !== a) { if (f.cur === b) { b.pm = 9; const m = [...X.bfs(b, (x, y) => f.solid(x, y) || !!f.at(x, y), 1).values()].find(c => c.d === 1); f.move(b, [{ x: m.x, y: m.y }]); } f.next(); ev.push(...f.take()); if (f.round > 14) break; } }
  pierde = hay(ev, 'stun', a).length; assert(pierde >= 1, 'quien no anda se congela'); assert.equal(hay(ev, 'stun', b).length, 0, 'quien anda, no'); assert(pierde <= 3, 'no se encadena un turno tras otro');
});
prueba('Micelio: los brotes lo curan mientras sigan; pisarlos los arranca y cura', () => {
  const { f, j, hs: [a] } = monta(7), br = () => f.zones.filter(z => z.z === 'brote'); if (f.cur === j) { f.next(); f.take(); } else ajeno(f, j); assert.equal(br().length, 2); hiere(f, j, .2); let hp = j.hp; const ev = hasta(f, j); assert.equal(hay(ev, 'brotan', j).length, 1); assert(Math.abs((j.hp - hp) / j.mhp - .03) < .002);
  const z = br()[0]; a.hp = a.mhp >> 1; hp = a.hp; hasta(f, a); const n = br().length; pon(a, z.x, z.y); f.pisa(a, [a]); assert.equal(br().length, n - 1); assert(a.hp > hp); assert.equal(hay(f.take(), 'arranca', a).length, 1); for (let i = 0; i < 8; i++) ajeno(f, j); assert(br().length <= 7, 'no se llena el mapa: ' + br().length);
});
prueba('Vharok: abrasa el abanico entero, salvo detrás de una roca', () => {
  for (const roca of [0, 1]) { const { f, j, hs: [a, b] } = monta(8, undefined, [[7, 11], [3, 7]], [7, 7], roca ? [[7, 9]] : []); a.ame = 9; if (f.cur === j) { f.next(); f.take(); } else ajeno(f, j); const z = f.zones.find(z => z.z === 'aviso'); assert(z, 'avisa'); if (roca) { assert(!z.k.has(K(7, 11)), 'la roca tapa'); continue; } assert(z.k.has(K(7, 11)) && !z.k.has(K(3, 7))); const v = [a.hp, b.hp]; hasta(f, j); assert(a.hp < v[0] && f.est(a, 'quemado')); assert.equal(b.hp, v[1]); }
});
prueba('El Silencio: el último hechizo no se puede usar en el próximo turno, y al siguiente sí', () => {
  const { f, j, hs: [a] } = monta(9), s = a.spells.find(s => s.r[0] <= 1 && s.r[1] >= 1 && !s.cd && s.fx.some(q => q.k === 'dmg')); pon(a, 7, 8); if (f.cur !== a) hasta(f, a); a.pa = 99; assert(f.cast(a, s, 7, 7).length, 'lo lanza'); const ev = hasta(f, a); assert.deepEqual(hay(ev, 'calla', a).map(e => e.l), [[s.n]]); assert(!f.usable(a, s), 'sin voz'); hasta(f, a); a.pa = 99; assert(f.usable(a, s), 'la recupera');
});
prueba('quien aparece en el turno de otro no se lo quita', () => { const { f, j, hs: [a] } = monta(0); if (f.cur !== a) hasta(f, a); const c = f.cur; hiere(f, j, .45); assert.equal(f.cur, c); assert(f.order.filter(u => u.trozo).length >= 2); });
prueba('los avisos escritos nunca fallan y la IA acaba todos los combates', () => {
  for (let r = 0; r < 10; r++) for (const n of [1, 3]) { let dice = 0; for (let v = 0; v < 4; v++) { const ids = [['saeta', 'baluarte', 'savia'], ['sanguino', 'runico', 'domador']][r % 2].slice(0, n), Z = X.rng32(r * 17 + n + v * 1009), f = new Fight(X.genMap(90 + r + v * 10), X.tropa(ids.map(c => carga.heroe(X, c, HI(r)))), X.bossGroup(r, n), Z), M = X.MECANICAS[r]; f.start(); let g = 0; while (!f.over && g++ < 6000) { const u = f.cur, t = M.a(f, f.jefe, u.side ? null : u); if (t) { dice++; assert(typeof t === 'string' && t.length < 90 && !/undefined|NaN/.test(t), `«${t}»`); } let k = 0; while (!f.over && f.cur === u && !u.dead && k++ < 25 && f.auto(u)); if (!f.over) f.next(); f.take(); } assert(f.over, `región ${r} con ${n}: no acaba`); } if (n > 1) assert(dice, 'nunca avisa ' + r); } // cuatro combates: en uno suelto puede que el grupo no le deje prepararlo ni una vez
});
prueba('el mismo azar da el mismo combate', () => { for (let r = 0; r < 10; r++) { const una = () => { const Z = X.rng32(r + 3), f = new Fight(X.genMap(40 + r), X.tropa(['filo', 'baluarte', 'savia'].map(c => carga.heroe(X, c, HI(r)))), X.bossGroup(r, 3), Z); carga.juega(X, f); return JSON.stringify([f.round, f.over && f.over.win, ...f.units.map(u => [u.name, Math.round(u.hp), u.x, u.y])]); }; assert.equal(una(), una()); } });
if (!process.exitCode) console.log(`Jefes bien: ${caso.length} casos`);
