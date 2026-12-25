// Pone a comprar y vender a la vez a varias personas con la red en contra: escrituras que fallan, que llegan sin avisar, juegos que se cierran a medias. No puede perderse ni duplicarse nada. Uso: node tests/mercado.js [partidas simuladas] [semilla]
const assert = require('assert'), X = require('./carga')(), N = +process.argv[2] || 700, S0 = +process.argv[3] || 1; let bien = 0; const va = (t, f) => { f(); bien++; console.log('  bien: ' + t); };
const partida = (res = {}, inv = [], gold = 1e5) => { const g = X.partidaNueva(); g.heroes = [X.newHero('Lía', 'piromante')]; g.party = [0]; g.res = res; g.inv = inv; g.gold = gold; return g; };

// ---- Tiempo simulado: todo lo que espera va a una cola y se despierta en orden ----
class Mundo {
  constructor(semilla) { this.R = X.rng32(semilla * 2654435761 >>> 0); this.t = 1e6; this.q = []; this.n = 0; this.d = new Map(); this.gente = []; }
  azar(a, b) { return a + this.R() * (b - a); }
  en(ms, f) { this.q.push({ t: this.t + ms, n: this.n++, f }); }
  duerme(ms) { return new Promise(ok => this.en(ms, ok)); }
  async corre(hasta) { const calma = () => new Promise(ok => setImmediate(ok)); await calma(); while (this.q.length) { let m = 0; for (let i = 1; i < this.q.length; i++) if (this.q[i].t < this.q[m].t || this.q[i].t === this.q[m].t && this.q[i].n < this.q[m].n) m = i; if (this.q[m].t > hasta) break; const [e] = this.q.splice(m, 1); this.t = e.t; e.f(); await calma(); } this.t = Math.max(this.t, hasta); }
  todos() { return new Map([...this.d].map(([id, d]) => [id, X.leePuesto(id, JSON.parse(d))])); }
}
class Alguien {
  constructor(M, id, g, mala) { this.M = M; this.id = id; this.mala = mala; this.disco = JSON.stringify(g); this.ult = 0; this.vida = 0; M.gente.push(this); this.abre(); }
  abre() { // vuelve a abrir el juego desde lo último guardado
    const M = this.M, vida = ++this.vida, viva = () => this.vida === vida, nunca = () => new Promise(() => { }), g = JSON.parse(this.disco), v = X.validaPartida(g); assert.deepStrictEqual(JSON.parse(JSON.stringify(v.merc || null)), g.merc || null, 'el mercado no se guarda igual'); this.g = v;
    const red = {
      pon: async f => { const j = JSON.stringify(f), falla = M.R() < this.mala, llega = !falla || M.R() < .5; if (!viva()) return nunca(); const cuando = Math.max(this.ult + 1, M.t + M.azar(20, M.R() < .1 ? 4000 : 300)); this.ult = cuando; if (llega) M.en(cuando - M.t, () => { M.d.set(this.id, j); for (const q of M.gente) M.en(M.azar(20, 900), () => q.ve()); }); await M.duerme(cuando - M.t + M.azar(10, 200)); if (!viva()) return nunca(); if (falla) throw { code: 'unavailable' }; },
      todos: async () => { await M.duerme(M.azar(10, 250)); if (!viva()) return nunca(); const l = M.R() < this.mala ? null : M.todos(); await M.duerme(M.azar(10, 250)); return viva() ? l : nunca(); },
    };
    this.t = new X.Tendero(this.g, this.id, red, { ahora: () => Math.floor(M.t), espera: async ms => { await M.duerme(ms); if (!viva()) await nunca(); }, rnd: M.R, guarda: () => { if (viva()) this.disco = JSON.stringify(this.g); }, nombre: () => 'Grupo de ' + this.id, k: 'k' + ++M.n }); M.en(M.azar(20, 400), () => { if (viva()) this.ve(); }); const pulso = () => { if (!viva()) return; if (this.t.listo && this.t.porHacer()) this.t.recibe(M.todos()); M.en(8000, pulso); }; M.en(8000, pulso);
  }
  ve() { this.t.recibe(this.M.todos()); }
}
const genero = c => c.t !== undefined ? [c.t, c.s, c.e, c.q].join() : c.k, suma = (a, k, n) => { a[k] = (a[k] || 0) + n; };
function cuenta(M) { // todo el oro y todo el género: en las bolsas, puesto a la venta y pagado o comprado sin entregar
  const o = {}; let oro = 0; const vend = new Map(); for (const p of M.gente) for (const f of p.g.merc ? p.g.merc.o : []) vend.set(p.id + ':' + f.i, f);
  for (const p of M.gente) { const g = p.g; oro += g.gold; for (const k in g.res) suma(o, k, g.res[k]); for (const x of g.inv) suma(o, genero(x), 1); const m = g.merc; if (!m) continue; for (const f of m.o) suma(o, genero(f), f.n || 1); for (const c of m.b) { if (c.z < 3) { oro += c.p; continue; } const f = vend.get(c.v + ':' + c.i); if (f) { suma(o, genero(f), -(f.n || 1)); oro += f.p; } } } // lo ya entregado que quien vende aún no ha cobrado
  return { oro, o: Object.entries(o).filter(q => q[1]).sort() };
}

va('lo que llega de fuera se mira entero', () => {
  const malo = [null, 5, { v: 1 }, { v: 1, r: 1, s: 1, o: 'x', b: 9 }, { v: 1, r: -1, s: 0 }, { v: 2, r: 1, s: 1 }]; for (const d of malo) { const q = X.leePuesto('u-1', d); if (q) assert.strictEqual(q.o.size + q.b.size, 0); } assert.strictEqual(X.leePuesto('casa3', { v: 1, r: 1, s: 1 }), null); assert.strictEqual(X.leePuesto('a:b', { v: 1, r: 1, s: 1 }), null);
  const q = X.leePuesto('u-1', { v: 1, r: 3, s: 9, n: '<b>Los "malos"</b>', k: 'abc', o: [{ i: 1, k: '3_m', n: 10, p: X.valeGenero({ k: '3_m', n: 10 }) }, { i: 2, k: '3_m', n: 1000, p: 5 }, { i: 3, k: '__proto__', n: 1, p: 1 }, { i: 4, t: 3, s: 'constructor', e: 'f', q: 1, p: 100 }, { i: 5, t: 3, s: 'arma', e: 'toString', q: 1, p: 100 }, { i: 6, k: '3_m', n: 10, p: 1e9 }, { i: 7, t: 3, s: 'arma', e: 'f', q: 2, p: X.valeGenero({ t: 3, s: 'arma', e: 'f', q: 2 }) }], b: [{ v: 'u-2', i: 4, e: 2 }, { v: 'x y', i: 1, e: 1 }, { v: 'u-3', i: 1, e: 7 }] });
  assert.deepStrictEqual([...q.o.keys()], [1, 7]); assert.deepStrictEqual([...q.b], [['u-2:4', 2]]); assert(!/[<>"]/.test(q.n)); assert.strictEqual(X.mismoPuesto(X.leePuesto('u-1', JSON.parse(JSON.stringify(X.fichaPuesto(q, 5))))), X.mismoPuesto(q));
  for (const m of [[], { o: [{}], b: [1], v: [null], c: { k: 'x', l: [9, 1] } }, { s: 1e99, o: [{ i: 5, k: '0_m', n: 1, p: 10 }] }]) { const v = X.validaMerc(m); assert(v && Array.isArray(v.o)); assert.deepStrictEqual(JSON.parse(JSON.stringify(X.validaMerc(JSON.parse(JSON.stringify(v))))), JSON.parse(JSON.stringify(v))); }
});
va('nadie se hace rico comprando para revender', () => { const g = X.G = X.partidaNueva(), paga = c => X.valeGenero(c) * X.CASA_PAGA, vale = l => l.reduce((s, [k, n]) => s + X.valeMat(k) * n, 0); g.heroes.push(X.newHero('A', 'saeta')); g.party = [0];
  X.TIERS.forEach((_, t) => { for (const s in X.SLOTS) for (const q of [0, 1, 2, 3, ...(t ? [4] : [])]) { const it = { t, s, e: 'f', q }, p = paga(it); assert(p < X.itemPrice(it) * .9, 'la tienda y la vitrina'); assert(p > X.itemPrice(it) / 4, 'vender en el puesto compensa'); if (q) { const c = X.piezaTaller(t, s, q); assert(p < c.gold + vale(c.res), 'el taller'); } } });
  for (let w = 0; w < 800; w += 8) { g.wins = w; g.r = w / 8 % 10; for (const o of X.mercaderes()) assert(paga(o) < o.p * .8, 'los mercaderes de paso'); } for (let r = 0; r < 10; r++) for (const i of 'dceknq') assert(paga({ k: r + '_' + i, n: i === 'd' ? 2 : 1 }) < vale(X.costeCocina(r, i)) * 1.15, 'la cocina'); });
va('los mercaderes de paso venden caro y no se repiten', () => {
  for (let r = 0; r < 10; r++) for (let w = 0; w < 400; w += 8) { X.G = partida(); X.G.r = r; X.G.wins = w; const l = X.mercaderes(); assert(l.length >= 2 && l.length < 5); assert.strictEqual(new Set(l.map(o => o.k)).size, l.length); for (const o of l) assert(o.p >= X.valeGenero(o) * 1.2 && X.okGenero(o), JSON.stringify(o)); assert.deepStrictEqual(X.mercaderes(), l); }
  X.G = partida({}, [], 1e6); const o = X.compraCasa(0); assert.strictEqual(X.G.res[o.k], o.n); assert.strictEqual(X.G.gold, 1e6 - o.p); assert.strictEqual(X.compraCasa(0), null); X.G.r = 5; assert(X.mercaderes()[0].ido); X.G.wins = 8; assert(!X.mercaderes()[0].ido); X.G.gold = 0; assert.strictEqual(X.compraCasa(1), null);
});

(async () => {
  { // una venta normal, de principio a fin
    const M = new Mundo(7), a = new Alguien(M, 'u-ana', partida({ '2_m': 30 }, [{ t: 4, s: 'arma', e: 'f', q: 2 }], 0), 0), b = new Alguien(M, 'u-bea', partida({}, [], 5000), 0), c = new Alguien(M, 'u-caz', partida({}, [], 5000), 0); await M.corre(M.t + 2000); let r = {}; const p = X.valeGenero({ k: '2_m', n: 10 });
    a.t.expone({ k: '2_m', n: 10 }, p).then(x => { r.a = x; }); a.t.expone(a.g.inv[0], 900).then(x => { r.i = x; }); await M.corre(M.t + 5000); assert.deepStrictEqual(r, { a: 'ok', i: 'ok' }); assert.strictEqual(a.g.res['2_m'], 20); assert.strictEqual(a.g.inv.length, 0); assert.strictEqual(b.t.escaparate().length, 2); assert.strictEqual(b.t.escaparate()[0].de, 'Grupo de u-ana');
    b.t.compra('u-ana', 1).then(x => { r.b = x; }); c.t.compra('u-ana', 1).then(x => { r.c = x; }); await M.corre(M.t + 90e3); assert.deepStrictEqual([r.b, r.c].sort(), ['antes', 'ok'].sort(), JSON.stringify(r)); const g = r.b === 'ok' ? b : c, q = r.b === 'ok' ? c : b; assert.strictEqual(g.g.res['2_m'], 10); assert.strictEqual(g.g.gold, 5000 - p); assert.strictEqual(q.g.gold, 5000); assert.strictEqual(a.g.gold, p); assert.strictEqual(a.g.merc.o.length, 1); assert.strictEqual(a.g.merc.v[0].de, 'Grupo de ' + g.id); assert.strictEqual(g.g.merc.b.length, 0, 'la compra cobrada se olvida');
    a.t.retira(2).then(x => { r.r = x; }); await M.corre(M.t + 20e3); assert.strictEqual(r.r, 'ok'); assert.strictEqual(a.g.inv.length, 1); assert.strictEqual(X.leePuesto('u-ana', JSON.parse(M.d.get('u-ana'))).o.size, 0); const n = M.d.get('u-ana'); await M.corre(M.t + 120e3); assert.strictEqual(M.d.get('u-ana'), n, 'sigue escribiendo sin motivo');
    a.g.res['2_m'] = 20; for (const [x, y] of [[X.topesPrecio({ k: '2_m', n: 10 })[1] + 1, 'precio'], [0, 'precio'], [1.5, 'precio']]) { let z; a.t.expone({ k: '2_m', n: 10 }, x).then(q => { z = q; }); await M.corre(M.t + 3000); assert.strictEqual(z, y); } let z; a.t.expone({ k: '2_m', n: 21 }, X.valeGenero({ k: '2_m', n: 21 })).then(q => { z = q; }); await M.corre(M.t + 3000); assert.strictEqual(z, 'ido'); bien++; console.log('  bien: una venta de principio a fin, y dos personas a por lo mismo');
    // la misma cuenta en otro sitio: el que llega después se queda el puesto y el primero deja de escribir
    a.t.expone({ k: '2_m', n: 5 }, X.valeGenero({ k: '2_m', n: 5 })); await M.corre(M.t + 4000); const a2 = new Alguien(M, 'u-ana', JSON.parse(a.disco), 0); await M.corre(M.t + 4000); a2.t.retira(3); await M.corre(M.t + 9000); assert.strictEqual(a.t.otra, 1); assert.strictEqual(a2.t.otra, 0); let y; a.t.expone({ k: '2_m', n: 5 }, X.valeGenero({ k: '2_m', n: 5 })).then(q => { y = q; }); await M.corre(M.t + 4000); assert.strictEqual(y, 'otra'); bien++; console.log('  bien: con la misma cuenta abierta dos veces solo escribe la última');
    // un mercader de paso se lleva lo barato
    const d = new Alguien(M, 'u-dan', partida({ '1_l': 40 }, [], 0), 0); await M.corre(M.t + 3000); d.t.expone({ k: '1_l', n: 10 }, Math.floor(X.valeGenero({ k: '1_l', n: 10 }) * .8)); d.t.expone({ k: '1_l', n: 10 }, X.valeGenero({ k: '1_l', n: 10 }) * 2); await M.corre(M.t + 4000); d.g.wins = 20; await M.corre(M.t + 30e3); assert.strictEqual(d.g.merc.o.length, 1); assert(d.g.gold > 0); assert.strictEqual(d.g.merc.v[0].de, ''); bien++; console.log('  bien: los mercaderes de paso compran lo que está a buen precio');
  }
  let ventas = 0, dobles = 0, cierres = 0; const por = {};
  for (let s = S0; s < S0 + N; s++) {
    const M = new Mundo(s), mala = [0, .1, .3][s % 3], n = 3 + s % 3, ids = ['u-e', 'u-a', 'u-d', 'u-b', 'u-c'].slice(0, n); for (const id of ids) new Alguien(M, id, partida({ '0_m': 40, '1_h': 25 }, Array.from({ length: 4 }, (_, i) => ({ t: i + 1, s: 'arma', e: 'f', q: 1 })), 3000), mala); await M.corre(M.t + 1500);
    const base = JSON.stringify(cuenta(M)), fin = M.t + 200e3, hechos = []; const haz = p => { if (M.t > fin) return; const d = M.R(), vida = p.vida, T = p.t, ap = (q, z) => z.then(r => { por[q + ' ' + r] = (por[q + ' ' + r] || 0) + 1; if (q === 'compra' && r === 'ok') ventas++; });
      if (d < .3) { const c = M.R() < .5 ? { k: '0_m', n: 5 } : p.g.inv[0]; if (c) ap('pon', T.expone(c, X.topesPrecio(c)[0] + (M.R() * 40 | 0))); } else if (d < .85) { const l = T.escaparate(); if (l.length) { const o = l[M.R() * l.length | 0]; ap('compra', T.compra(o.v, o.i)); for (const q of M.gente) if (q !== p && q.id !== o.v && M.R() < .5) M.en(M.azar(0, 400), () => ap('compra', q.t.compra(o.v, o.i))); if (M.R() < .25) { const v = M.gente.find(q => q.id === o.v); if (v) M.en(M.azar(0, 900), () => ap('retira', v.t.retira(o.i))); } } } else if (d < .93) { const o = p.g.merc && p.g.merc.o[0]; if (o) ap('retira', T.retira(o.i)); } else { cierres++; p.vida++; M.en(M.azar(5, M.R() < .3 ? 90e3 : 5e3), () => { if (p.vida === vida + 1) p.abre(); }); }
      M.en(M.azar(300, 9000), () => haz(p)); }; for (const p of M.gente) M.en(M.azar(0, 2000), () => haz(p));
    await M.corre(fin + 100e3); for (const p of M.gente) p.mala = 0; await M.corre(M.t + 400e3); const quedo = JSON.stringify(cuenta(M)); if (quedo !== base) { dobles++; if (dobles < 4) console.error(`semilla ${s}: ${base} → ${quedo}`); }
    for (const p of M.gente) { const m = p.g.merc; if (m && (m.o.some(o => o.x) || m.b.some(c => c.z < 3))) { dobles++; console.error(`semilla ${s}: ${p.id} se queda a medias ${JSON.stringify(m)}`); } if (m && M.d.has(p.id) && X.mismoPuesto(X.leePuesto(p.id, JSON.parse(M.d.get(p.id)))) !== X.mismoPuesto(p.t.mia())) { dobles++; console.error(`semilla ${s}: ${p.id} no acaba al día`); } }
  }
  console.log(`  ${N} mercados: ${ventas} compras cerradas, ${cierres} juegos cerrados a medias; ${Object.entries(por).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', ')}`); assert.strictEqual(dobles, 0, dobles + ' mercados con género u oro perdido o duplicado'); assert(ventas > N); bien++; console.log('  bien: con la red en contra no se pierde ni se duplica nada'); console.log(`Mercado: ${bien} comprobaciones bien`); process.exit(0);
})().catch(e => { console.error(e.stack); process.exit(1); });
