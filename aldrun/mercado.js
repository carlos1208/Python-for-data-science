// Mercado entre jugadores: las ofertas, las compras y cómo se ponen de acuerdo varios aparatos sin que nadie mande. No toca la pantalla ni la red: se prueba en Node (tests/mercado.js).
// Cada cual escribe solo en mercado/<su identificador>: lo que vende (o) y lo que ha comprado a otras personas (b). Los demás lo leen. Solo corre oro del juego.
// Comprar: 1) se aparta el oro y se apunta la compra como pedida; 2) se lee lo de todos; si nadie más la ha pedido antes, 3) se apunta como cerrada y se recibe. Quien vende cobra al ver una compra cerrada y quita la oferta
// Lo guardado en la partida (G.merc) manda sobre lo compartido, y siempre se guarda antes de escribir fuera: si el juego se cierra a medias, al volver se termina o se devuelve
const MERC = { puestos: 8, compras: 60, min: .25, max: 5, lote: 99, plazo: 60e3, olvido: 120e3 };
const mercNuevo = () => ({ s: 0, r: 0, w: 0, nv: 0, o: [], b: [], v: [], c: null, ks: [] }); // b: compras, con su fase en fa (1 pedida, 2 cerrada, 3 entregada; z es la esencia de la pieza); s: última oferta; r: última versión compartida; w: victorias ya miradas por los mercaderes; nv: ventas sin ver; v: últimas ventas; c: lo comprado a los mercaderes de paso; ks: con qué claves ha escrito esta partida, para distinguir lo suyo de lo que escriba la misma cuenta en otro sitio
const esPieza = c => c.t !== undefined, soloGenero = c => esPieza(c) ? { t: c.t, s: c.s, e: c.e, q: c.q, ...(c.w ? { w: c.w } : {}), ...(c.z ? { z: c.z } : {}) } : { k: c.k, n: c.n }, valeGenero = c => esPieza(c) ? Math.round(itemPrice(c) * .5) : valeMat(c.k) * c.n, topesPrecio = c => { const v = valeGenero(c); return [Math.max(1, Math.ceil(v * MERC.min)), Math.max(2, Math.floor(v * MERC.max))]; };
const claveGenero = c => esPieza(c) ? [c.t, c.s, c.e, c.q, ...(c.w ? [c.w] : []), ...(c.z ? [c.z] : [])].join() : c.k + ',' + c.n, okPuntero = (v, i) => esTexto(v, 64, ID_ARENA) && esEntero(i, 1, 1e9);
function okGenero(o) { // de fuera puede venir cualquier cosa
  if (!o || typeof o !== 'object') return null; if (typeof o.k === 'string') return ES_MAT.test(o.k) && esEntero(o.n, 1, MERC.lote) ? { k: o.k, n: o.n } : null;
  return esEntero(o.t, 0, TIERS.length - 1) && typeof o.s === 'string' && Object.hasOwn(SLOTS, o.s) && typeof o.e === 'string' && (o.e === 'x' || Object.hasOwn(ELS, o.e)) && esEntero(o.q, 0, o.t ? 4 : 3) ? conEsencia({ t: o.t, s: o.s, e: o.e, q: o.q, ...(o.s === 'arma' && o.q < UNICO && typeof o.w === 'string' && Object.hasOwn(ARMAS, o.w) ? { w: o.w } : {}) }, o.z) : null;
}
function okOferta(o) { const c = okGenero(o); if (!c || !esEntero(o.i, 1, 1e9)) return null; const [a, b] = topesPrecio(c); return esEntero(o.p, a, b) ? { i: o.i, ...c, p: o.p, x: o.x ? 1 : 0 } : null; }
function leePuesto(id, d) { // lo que comparte una persona, o null si no se entiende
  if (!esTexto(id, 64, ID_ARENA) || esCasa(id) || !d || d.v !== 1 || !esEntero(d.r, 0, 1e9) || !esEntero(d.s, 0, 1e9)) return null; const o = new Map(), b = new Map();
  for (const q of (Array.isArray(d.o) ? d.o : []).slice(0, MERC.puestos)) { const z = okOferta(q); if (z) o.set(z.i, z); } for (const c of (Array.isArray(d.b) ? d.b : []).slice(0, MERC.compras)) if (c && okPuntero(c.v, c.i) && esEntero(c.e, 1, 2)) b.set(c.v + ':' + c.i, c.e);
  return { id, n: limpiaGrupo(d.n) || 'Alguien', r: d.r, s: d.s, k: esTexto(d.k, 12, /^\w+$/) ? d.k : '', o, b };
}
const fichaPuesto = (q, ts) => ({ v: 1, n: q.n, r: q.r, s: q.s, k: q.k, o: [...q.o.values()].map(({ x, ...z }) => x ? { ...z, x: 1 } : z), b: [...q.b].map(([k, e]) => { const [v, i] = k.split(':'); return { v, i: +i, e }; }), ts }), mismoPuesto = q => q ? JSON.stringify([q.n, q.s, [...q.o.values()], [...q.b]]) : '';

class Tendero { // el puesto de una partida. red: { pon(ficha) guarda la mía, todos() trae las de todos recién leídas (Map) o null }
  constructor(g, yo, red, o) { Object.assign(this, { g, yo, red, l: new Map(), cola: Promise.resolve(), va: 0, vistos: new Map(), otra: 0, listo: 0, esp: 0, mio: null, k: Math.random().toString(36).slice(2, 10), ahora: Date.now, espera: ms => new Promise(ok => setTimeout(ok, ms)), rnd: Math.random, guarda() { }, di() { }, nombre: () => 'Alguien' }, o); if (!g.merc) g.merc = mercNuevo(); }
  get m() { return this.g.merc; }
  enfila(f) { this.va++; const q = this.cola.then(f).finally(() => { this.va--; }); this.cola = q.catch(() => { }); return q; } // una cosa detrás de otra
  mia() { const m = this.m; return { id: this.yo, n: limpiaGrupo(this.nombre()) || 'Alguien', r: m.r, s: m.s, k: this.k, o: new Map(m.o.map(o => [o.i, { i: o.i, ...soloGenero(o), p: o.p, x: o.x ? 1 : 0 }])), b: new Map(m.b.map(c => [c.v + ':' + c.i, c.fa > 1 ? 2 : 1])) }; }
  async sube() { if (this.otra) return false; this.m.r++; this.guarda(); const q = this.mia(); try { await this.red.pon(fichaPuesto(q, this.ahora())); this.mio = q; return true; } catch { return false; } }
  async lee() { // lo de todos, recién leído y con mi última escritura dentro; si no, null
    for (let n = 0; n < 4; n++) { let l = null; try { l = await this.red.todos(); } catch { } if (!l) return null; this.mira(l); const q = l.get(this.yo); if (!this.mio || q && q.r >= this.mio.r) return l; await this.espera(400); } return null;
  }
  mira(l) { const t = this.ahora(), hay = new Set(); for (const q of l.values()) for (const [k, e] of q.b) if (e === 1) { const c = q.id + '|' + k + '|' + q.r; hay.add(c); if (!this.vistos.has(c)) this.vistos.set(c, t); } for (const c of this.vistos.keys()) if (!hay.has(c)) this.vistos.delete(c); }
  viva(q, key) { const t = this.vistos.get(q.id + '|' + key + '|' + q.r); return q.b.get(key) === 1 && (t === undefined || this.ahora() - t < MERC.olvido); } // una compra pedida que lleva dos minutos igual es de alguien que se fue: quien compra tiene uno para cerrarla
  rivales(l, key) { return [...l.values()].filter(q => q.id !== this.yo && q.b.has(key)); }
  oferta(v, i) { const q = this.l.get(v); return q && q.o.get(i); }
  comoVa(v, i) { const key = v + ':' + i, r = this.rivales(this.l, key); return r.some(q => q.b.get(key) === 2) ? 2 : r.some(q => this.viva(q, key)) ? 1 : 0; } // 2 vendida, 1 la están comprando
  escaparate() { const l = []; for (const q of this.l.values()) if (q.id !== this.yo) for (const o of q.o.values()) if (!o.x && !this.m.b.some(c => c.v === q.id && c.i === o.i) && this.comoVa(q.id, o.i) < 2) l.push({ ...o, v: q.id, de: q.n, va: this.comoVa(q.id, o.i) }); return l; }

  // ---- Comprar ----
  compra(v, i) {
    return this.enfila(async () => {
      const g = this.g, m = this.m, of = this.oferta(v, i), key = v + ':' + i, t0 = this.ahora(); if (this.otra) return 'otra'; if (!this.listo) return 'red'; if (v === this.yo || !of || of.x || this.comoVa(v, i) > 1 || m.b.some(c => c.v === v && c.i === i)) return 'ido'; if (this.comoVa(v, i)) return 'antes';
      if (g.gold < of.p) return 'oro'; if (esPieza(of) && g.inv.length >= MAX_BOLSA) return 'llena'; if (m.b.length >= MERC.compras) return 'muchas'; const c = { v, i, ...soloGenero(of), p: of.p, fa: 1, r: 0, cu: t0 }; g.gold -= c.p; m.b.push(c); if (!await this.sube()) return this.anula(c, 'red');
      for (; ;) {
        const l = await this.lee(); if (!l) return this.anula(c, 'red'); const q = l.get(v), z = q && q.o.get(i); if (!z || z.x || z.p !== c.p || claveGenero(z) !== claveGenero(c)) return this.anula(c, 'ido'); c.r = q.r;
        const r = this.rivales(l, key); if (r.some(q => q.b.get(key) === 2)) return this.anula(c, 'ido'); const p = r.filter(q => this.viva(q, key)); if (!p.length) break; if (p.some(q => q.id < this.yo)) return this.anula(c, 'antes'); // si dos la piden a la vez, cede quien va detrás en la lista
        if (this.ahora() - t0 > MERC.plazo * .8) return this.anula(c, 'lento'); await this.espera(700);
      }
      if (this.ahora() - t0 > MERC.plazo) return this.anula(c, 'lento'); c.fa = 2; return await this.sube() ? this.entrega(c) : this.aclara(c);
    });
  }
  async aclara(c) { // no se sabe si llegó a guardarse: se mira, y se insiste mientras quede plazo
    for (let n = 0; n < 4; n++) { const l = await this.lee(), q = l && l.get(this.yo); if (q && q.b.get(c.v + ':' + c.i) === 2) return this.entrega(c); if (l && this.ahora() - c.cu > MERC.plazo) return this.anula(c, 'lento'); if (this.ahora() - c.cu < MERC.plazo && await this.sube()) return this.entrega(c); await this.espera(1500); } return 'duda';
  }
  entrega(c) { if (esPieza(c) && this.g.inv.length >= MAX_BOLSA) return 'llena'; c.fa = 3; this.mete(c); this.guarda(); this.di('compra', c); return 'ok'; }
  async anula(c, por) { const m = this.m; this.g.gold += c.p; m.b = m.b.filter(x => x !== c); this.guarda(); await this.sube(); return por; }
  mete(c) { if (esPieza(c)) this.g.inv.push(soloGenero(c)); else this.g.res[c.k] = (this.g.res[c.k] || 0) + c.n; }

  // ---- Vender ----
  expone(c, p) { // c: { k, n } o la propia pieza de la bolsa
    return this.enfila(async () => {
      const g = this.g, m = this.m; if (this.otra) return 'otra'; if (!this.listo) return 'red'; if (m.o.length >= MERC.puestos) return 'puestos'; const ge = okGenero(c), [a, b] = ge ? topesPrecio(ge) : [1, 0]; if (!esEntero(p, a, b)) return 'precio';
      if (esPieza(ge)) { const i = g.inv.indexOf(c); if (i < 0) return 'ido'; g.inv.splice(i, 1); } else { if (!((g.res[ge.k] || 0) >= ge.n)) return 'ido'; g.res[ge.k] -= ge.n; } if (!m.o.length) m.w = g.wins; m.o.push({ i: ++m.s, ...ge, p, x: 0 }); return await this.sube() ? 'ok' : 'luego'; // si no ha podido salir, ya saldrá
    });
  }
  retira(i) { return this.enfila(async () => { const o = this.m.o.find(o => o.i === i); if (this.otra) return 'otra'; if (!o) return 'ido'; if (esPieza(o) && this.g.inv.length >= MAX_BOLSA) return 'llena'; o.x = 1; delete o.h; return await this.sube() ? this.remata(o, 25e3) : 'luego'; }); }
  async remata(o, paciencia = 0) { // ya no está a la venta: se devuelve si nadie la tenía pedida. Con o.h se la queda un mercader de paso
    const t = this.ahora(), key = this.yo + ':' + o.i; for (; ;) {
      const l = await this.lee(), D = l && l.get(this.yo), z = D && D.o.get(o.i); if (!l) return 'red'; if (z && !z.x) return await this.sube() ? this.remata(o, paciencia) : 'red'; const r = this.rivales(l, key), si = r.find(q => q.b.get(key) === 2); if (si) return this.cobra(o, si.n);
      if (!r.some(q => this.viva(q, key))) { if (o.h) this.cobra(o, ''); else { if (esPieza(o) && this.g.inv.length >= MAX_BOLSA) return 'llena'; this.m.o = this.m.o.filter(x => x !== o); this.mete(o); this.guarda(); } await this.sube(); return 'ok'; } if (this.ahora() - t > paciencia) return 'espera'; await this.espera(800);
    }
  }
  cobra(o, n) { const m = this.m, v = { ...soloGenero(o), p: o.p, de: n, cu: this.ahora() }; this.g.gold += o.p; m.o = m.o.filter(x => x !== o); m.v = [v, ...m.v].slice(0, 12); m.nv++; this.guarda(); this.di('venta', v); return 'vendida'; }
  tientaCasa() { const m = this.m; for (let n = Math.min(20, this.g.wins - m.w); n-- > 0;) { const l = m.o.filter(o => !o.x && o.p <= valeGenero(o) * CASA_PAGA); if (l.length && this.rnd() < .35) { const o = l[this.rnd() * l.length | 0]; o.x = o.h = 1; } } m.w = this.g.wins; } // con cada victoria, alguno de los mercaderes de paso puede llevarse lo que esté a buen precio

  // ---- Ponerse al día: cada vez que cambia lo de alguien ----
  recibe(l) { this.l = l; this.mira(l); if (!this.esp) { this.esp = 1; this.enfila(async () => { this.esp = 0; await this.procesa(); }).catch(() => { this.esp = 0; }); } }
  arranca(D) { // al abrir: lo que se vendió o retiró desde una partida más nueva que esta vuelve a la bolsa, y no se olvida lo que otros aún tienen que cobrar
    const m = this.m; m.ks = [...new Set([this.k, ...(D && D.k ? [D.k] : []), ...m.ks])].slice(0, 6); if (D) { for (const o of m.o.slice()) if (o.i <= D.s && !D.o.has(o.i)) { m.o = m.o.filter(x => x !== o); this.mete(o); } m.s = Math.max(m.s, D.s); m.r = Math.max(m.r, D.r); for (const [k, e] of D.b) { const [v, i] = k.split(':'); if (e === 2 && !m.b.some(c => c.v === v && c.i === +i)) m.b.push({ v, i: +i, p: 0, fa: 3, r: 0, cu: this.ahora() }); } } this.listo = 1; this.guarda();
  }
  async procesa() {
    const l = this.l, m = this.m; let D = l.get(this.yo); if (!this.listo) this.arranca(D); if (D && !m.ks.includes(D.k)) { if (!this.otra) { this.otra = 1; this.di('otra'); } return; } if (this.otra) return; if (this.mio && (!D || D.r < this.mio.r)) D = this.mio;
    if (m.w > this.g.wins) m.w = this.g.wins; this.tientaCasa(); for (const o of m.o.slice()) { const key = this.yo + ':' + o.i, si = this.rivales(l, key).find(q => q.b.get(key) === 2); if (si) this.cobra(o, si.n); }
    for (const c of m.b.slice()) { const q = l.get(c.v); if (c.fa === 1) await this.anula(c, ''); else if (c.fa === 2) await this.aclara(c); else if (q ? q.r >= c.r && !q.o.has(c.i) : l.size < 250 && this.ahora() - c.cu > MERC.olvido) m.b = m.b.filter(x => x !== c); }
    if (mismoPuesto(this.mia()) !== mismoPuesto(this.mio && (!D || this.mio.r >= D.r) ? this.mio : D) && (D || m.o.length || m.b.length)) await this.sube(); for (const o of m.o.slice()) if (o.x && m.o.includes(o)) await this.remata(o);
  }
  porHacer() { const m = this.m; return !this.otra && (!this.listo || m.o.some(o => o.x) || m.b.some(c => c.fa < 3) || m.w !== this.g.wins && m.o.length > 0 || (m.o.length || m.b.length || this.mio || this.l.has(this.yo)) && mismoPuesto(this.mia()) !== mismoPuesto(this.mio || this.l.get(this.yo))); }
}

// ---- Mercaderes de paso: venden cuatro cosas algo caras y compran lo que esté a buen precio. Así hay mercado aunque no haya nadie más ----
const CASA_PAGA = .85, CASA_DURA = 8, deCasa = () => { const m = G.merc || (G.merc = mercNuevo()), k = G.wins / CASA_DURA | 0; if (!m.c || m.c.k !== k) m.c = { k, r: G.r, l: [] }; return m.c; };
function mercaderes() { const c = deCasa(), R = rng32(c.k * 131 + c.r * 17 + 5), de = l => l[R() * l.length | 0], l = [], pon = (i, n) => { const k = c.r + '_' + i; if (!l.some(o => o.k === k)) l.push({ i: l.length, k, n, p: Math.round(valeMat(k) * n * (1.25 + R() * .5)) }); }; pon(de('mlh'), 5 + (R() * 6 | 0)); pon(String(R() * 4 | 0), 4 + (R() * 5 | 0)); pon(R() < .5 ? 'g' : 'd', 1 + (R() * 3 | 0)); pon(de('ceknmlh'), 1 + (R() * 2 | 0)); return l.map(o => ({ ...o, casa: 1, ido: c.l.includes(o.i) })); }
function compraCasa(i) { const o = mercaderes()[i]; if (!o || o.ido || G.gold < o.p) return null; G.gold -= o.p; deCasa().l.push(i); mete(o.k, o.n); return o; }

function validaMerc(o) { // lo guardado en la partida
  if (!o || typeof o !== 'object') return null; const m = mercNuevo(), n = (v, b = 1e9) => entre(Math.floor(aNum(v)), 0, b), de = (l, k) => (Array.isArray(l) ? l : []).slice(0, k); m.s = n(o.s); m.r = n(o.r); m.w = n(o.w); m.nv = n(o.nv, 99);
  for (const q of de(o.o, MERC.puestos)) { const z = okOferta(q); if (z && z.i <= m.s && !m.o.some(x => x.i === z.i)) m.o.push({ ...z, ...(q.h ? { h: 1 } : {}) }); } for (const c of de(o.b, MERC.compras)) { const fa = c && (c.fa || typeof c.z === 'number' && c.z); if (!fa || !okPuntero(c.v, c.i) || !esEntero(fa, 1, 3)) continue; const g = okGenero(c); if (fa < 3 && !g) continue; m.b.push({ v: c.v, i: c.i, ...(g || {}), p: n(c.p), fa, r: n(c.r), cu: n(c.cu, 9e12) }); }
  for (const v of de(o.v, 12)) { const g = okGenero(v); if (g) m.v.push({ ...g, p: n(v.p), de: limpiaGrupo(v.de), cu: n(v.cu, 9e12) }); } if (o.c && typeof o.c === 'object') m.c = { k: n(o.c.k), r: n(o.c.r, 9), l: de(o.c.l, 4).filter(i => esEntero(i, 0, 3)) }; m.ks = de(o.ks, 6).filter(k => esTexto(k, 12, /^\w+$/)); return m;
}
