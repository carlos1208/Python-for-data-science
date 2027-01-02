// En compañía, la parte sin pantalla: mesas donde se junta la gente y combates compartidos. Se puede probar en Node (tests/vivo.js).
// No hay servidor del juego: cada aparato monta el mismo combate con la misma semilla y juega la misma lista de órdenes, el guion, así que todos ven lo mismo.
// Quien tiene el turno propone sus órdenes; el anfitrión las comprueba, las añade al guion y lo reparte. Si se va, sigue otra persona con el mismo guion.
// Lo que se publica es siempre el estado completo («esto es lo que hay»), nunca la novedad: si algo se pierde, lo siguiente lo arregla, y quien vuelve se pone al día solo.
const VIVO = { ver: 6, min: 10, turno: 60, coloca: 45, espera: 100, cierre: 45, fuera: 5, mudo: 16, pulso: 5, abandono: 90, pasmo: 8, tope: 1800 }; // min: nivel que tiene que tener el héroe; tope: letras de guion que se publican; lo demás, en segundos
const plazas = m => m.k === 'maz' ? 4 : 2 * m.f, bandoDe = (m, k) => m.k === 'due' ? k % 2 : 0; // cada persona lleva un solo héroe. En un duelo, f es cuánta gente hay en cada bando (una o dos) y los asientos se reparten alternos: así, quien se sienta en segundo lugar juega contra quien abrió la mesa
const NIVELES_DUELO = [0, 20, 60, 120, 200], CIFRAS = '0123456789abcdefghijklmnopqrstuvwxyz', CARACT = ['vit', 'sab', 'fue', 'int', 'sue', 'agi'];

// ---- Órdenes: tres letras cada una. «...» pasa el turno, «M» y una casilla mueve, el número del hechizo y una casilla lanza, «R» y un asiento lo retira del combate ----
const PASA = '...', NUM_CASILLA = new Map(CELLS.map((c, i) => [K(c.x, c.y), i])), enDos = n => CIFRAS[n / 36 | 0] + CIFRAS[n % 36], aCasilla = (x, y) => enDos(NUM_CASILLA.get(K(x, y)) || 0), deCasilla = s => CELLS[CIFRAS.indexOf(s[0]) * 36 + CIFRAS.indexOf(s[1])];
const ordenAnda = (x, y) => 'M' + aCasilla(x, y), ordenLanza = (u, sp, x, y) => CIFRAS[u.spells.indexOf(sp)] + aCasilla(x, y), ES_ORDEN = /^(\.\.\.|[M0-9a-z][0-9a-z]{2})$/;
const esperaA = f => { if (f.over) return -2; const u = f.cur; return u && !u.dead && u.amo >= 0 ? u.amo : -1; }; // asiento de quien tiene que jugar; -1 si lo mueve el juego y -2 si ya ha acabado
function ordenVale(f, o) {
  if (!ES_ORDEN.test(o)) return false; if (o === PASA) return true; const u = f.cur, c = deCasilla(o.slice(1)); if (!c) return false; if (o[0] === 'M') { const n = f.reach(u).get(K(c.x, c.y)); return !!(n && n.d); }
  const sp = u.spells[CIFRAS.indexOf(o[0])]; return !!sp && f.usable(u, sp) && f.canCast(u, sp, c.x, c.y);
}
const pasaTurno = f => { f.nia = 0; f.nt++; f.next(); return f.take(); };
function juegaOrden(f, o) { // juega una orden del guion y devuelve lo que pasa
  if (o === PASA) return pasaTurno(f); if (o[0] === 'R') { for (const u of f.units.slice()) if (u.amo === +o[1] && !u.dead && !f.over) f.kill(u); return f.take(); }
  const u = f.cur, c = deCasilla(o.slice(1)); if (!c) return []; if (o[0] === 'M') { const n = f.reach(u).get(K(c.x, c.y)); return n ? f.move(u, pathTo(n)) : []; } const sp = u.spells[CIFRAS.indexOf(o[0])]; return sp ? f.cast(u, sp, c.x, c.y) : [];
}
function juegaSolo(f) { // un paso de quien no maneja nadie (monstruos, invocaciones) o el cambio de turno
  const u = f.cur; if (u && !u.dead && f.nia++ < 40) { const e = f.auto(u); if (e) return e; if (f.over) return f.take(); } return pasaTurno(f);
}
function piensa(f) { // lo que haría el juego con el héroe que tiene el turno, dicho como una orden
  const u = f.cur, a = f.ai(u); if (!a) return PASA; const o = a.move ? ordenAnda(a.move[a.move.length - 1].x, a.move[a.move.length - 1].y) : ordenLanza(u, a.sp, a.x, a.y); return ordenVale(f, o) ? o : PASA;
}
function huella(f) { // resumen del estado: si dos aparatos dan el mismo número, están viendo el mismo combate
  let h = 0x811c9dc5; const m = v => { h = Math.imul(h ^ (Math.round((v || 0) * 64) | 0), 16777619); h ^= h >>> 15; }; for (const v of [f.round, f.i, f.nt, f.tiradas, f.units.length, f.zones.length]) m(v);
  for (const u of f.units) { for (const v of [u.x, u.y, u.hp, u.dead ? 1 : 0, u.pa, u.pm, u.rec, u.buffs.length]) m(v); for (const b of u.buffs) { m(b.v); m(b.t); m(b.k); } } return (h >>> 0).toString(36);
}

// ---- Cartas: un héroe en una línea de texto. Lo que llega de fuera no se da por bueno: se limpia y se ajusta a lo que permite su nivel ----
const limpiaNombre = s => Array.from(String(s).normalize('NFC').replace(/[^\p{L}\p{N} '’.-]/gu, '')).slice(0, 16).join('').trim() || 'Héroe';
const aCarta = h => { const m = cartaMascota(h), z = cartaHz(h), g = cartaGemas(h), es = cartaEsencias(h), rg = cartaRangos(h), pg = cartaParagon(h), ma = cartaManos(h), du = cartaLiza(h), c = (k, d) => aColor(h[k], d).slice(1).toLowerCase(), v = aspectoDe(h), i = s => { const x = h.eq[s]; return x ? especial(x) ? especial(x).cod(x) : (otraCima(x) ? String.fromCharCode(65 + x.j) : CIFRAS[x.t]) + x.e + (x.q === ANCESTRAL ? CIFRAS[ANCESTRAL + x.k] : x.q) : '---'; }; return [limpiaNombre(h.name), CIFRAS[CLASSES.findIndex(q => q.id === h.cls)], h.lvl, h.esp | 0, CARACT.map(k => h.base[k] | 0).join('.'), Array.from({ length: 6 }, (_, n) => h.tal[n] ?? '-').join(''), Object.keys(SLOTS).map(i).join(''), c('col', CLS[h.cls].col) + c('hair', '#5a3825') + c('skin', '#f2c39b')].join('|') + colaCarta([v, m, z, g, es, rg, pg, ma, du]); }, colaCarta = l => { while (l.length && !l[l.length - 1]) l.pop(); return l.map(x => '|' + x).join(''); }, COLA = [ES_ASPECTO, ES_MASCOTA, ES_HZ_CARTA, ES_GEMAS, ES_ESENCIAS, ES_RANGOS, ES_PARAGON, ES_MANOS, ES_LIZA], LARGO_CARTA = 370; // el aspecto, la mascota, lo que haya tocado de sus poderes, las gemas, las esencias, los rangos, el Paragón, la forma del arma con los oficios y la armadura de duelo van al final, y solo hasta la última que haya
const costePuntos = b => CARACT.reduce((a, k) => a + (k === 'vit' || k === 'sab' ? b[k] : b[k] + Math.max(0, b[k] - 200) + Math.max(0, b[k] - 400)), 0);
function deCarta(s) {
  const p = String(s).split('|'), c = p.length > 7 && p.length < 9 + COLA.length && p.slice(8).every((x, i, l) => !x && i < l.length - 1 || COLA[i].test(x)) && CLASSES[CIFRAS.indexOf(p[1])]; if (!c || p[1].length !== 1) return null; const eq = {}, b = p[4].split('.'), col = i => '#' + p[7].slice(i, i + 6);
  Object.keys(SLOTS).forEach((k, i) => { const q = p[6].slice(i * 3, i * 3 + 3); if ((/^[0-9a-k][tfavx][0-3]$/.test(q) || /^[1-9a-k][tfavx]4$/.test(q))) eq[k] = { t: CIFRAS.indexOf(q[0]), s: k, e: q[1], q: +q[2] }; else if (/^[1-9a-kA-T][tfavx][5-9a-j]$/.test(q)) { const j = q.charCodeAt(0) - 65, x = { ...(j < 20 ? { t: 20, j } : { t: CIFRAS.indexOf(q[0]) }), s: k, e: q[1], q: ANCESTRAL, k: CIFRAS.indexOf(q[2]) - ANCESTRAL }; if (hayAncestral(x)) eq[k] = x; } else for (const c in ESPECIAL) { const x = ESPECIAL[c].lee(q, k); if (x) eq[k] = x; } }); if (p[11]) p[11].split('.').forEach((g, i) => { const x = eq[Object.keys(SLOTS)[i]]; if (x && g) x.g = g; }); if (p[12]) Object.keys(SLOTS).forEach((s, i) => { const z = p[12].slice(i * 2, i * 2 + 2); if (eq[s] && z !== '--') eq[s].z = z; });
  const h = validaHeroe({ name: limpiaNombre(p[0]), cls: c.id, lvl: p[2], esp: p[3], base: Object.fromEntries(CARACT.map((k, i) => [k, b[i]])), tal: [...p[5]].map(x => x === '-' ? null : +x), eq, col: col(0), hair: col(6), skin: col(12), rg: p[13] && leeRangos(p[13]), pg: p[14] && leeCartaParagon(p[14]), ...(p[15] ? leeManos(p[15]) : {}) });
  for (const k in h.eq) if (TIERS[h.eq[k].t] > h.lvl) delete h.eq[k]; if (costePuntos(h.base) > (h.lvl - 1) * 5) { reiniciaPuntos(h); autoStats(h); } h.xp = h.pts = 0; h.asp = p[8] || ''; h.masc = leeMascota(p[9] || ''); if (p[10]) { const z = leeCartaHz(p[10], h.esp); if (z) h.hz = z; } if (p[16]) h.du = leeLiza(p[16]); return h;
}
const equipoPrestado = (h, q) => { const e = sendaDe(h); let t = 0; TIERS.forEach((T, i) => { if (T <= h.lvl) t = i; }); return Object.fromEntries(Object.keys(SLOTS).map(s => [s, { t, s, e: e ? e.el : CLS[h.cls].els[0], q }])); };
function aNivel(h, min, max, q, mio) { // copia del héroe con el nivel que pide la mesa. Lo que le falte se le presta: puntos, talentos y equipo de calidad q. mio: conserva lo suyo donde sea mejor
  const l = entre(h.lvl, min, max), n = { ...h, lvl: l, base: { ...h.base }, eq: {} }; if (l !== h.lvl || !mio) { reiniciaPuntos(n); autoStats(n); n.pts = 0; } n.emp = formaArma(h); if (!mio) { delete n.rg; delete n.pg; delete n.of; } const e = sendaDe(n), rec = (e || CLS[h.cls].esp[0]).tal, w = pesos(n), p = equipoPrestado(n, q); n.tal = Array.from({ length: 6 }, (_, i) => h.tal[i] ?? rec[i]);
  for (const s in p) { const x = mio && h.eq[s]; n.eq[s] = x && TIERS[x.t] <= l && valorObjeto(x, w) >= valorObjeto(p[s], w) ? x : p[s]; } return l === h.lvl ? n : ajustaHz(n, h.lvl);
}
const nivelMesa = m => m.k === 'maz' ? [nivelMaz(m.r, m.c) - 2, nivelMaz(m.r, m.c)] : m.l ? [m.l, m.l] : null, paraMesa = (h, m) => { const n = nivelMesa(m); return !n ? h : m.k === 'maz' ? aNivel(h, n[0], n[1], 1, 1) : aNivel(h, n[0], n[1], 2, 0); }; // en una mazmorra se lucha a su nivel; en un duelo igualado, todos con lo mismo. En una mesa de mazmorra, r es el número de la mazmorra (0 a 19) y c dice si va subida al nivel 200; en un duelo, r es la región donde se pelea

// ---- Combate: sale entero de la mesa m (qué se juega) y de la partida x (semilla, héroes y sitios) ----
const DUELO = { duelo: 1, desde: 8, final: 22, kc: .75 }, SUBIDO = l => 1 + l * .0024, ALIVIO = l => (.86 - l * .0008) / SUBIDO(l); // un duelo empieza a cansar antes que un combate contra monstruos. SUBIDO: lo que han crecido golpes y curas con los niveles de los poderes, que la vida no crece con ellos
const VENTAJA = { guardian: .80, templario: 1.08, campeon: .81, artificiera: 1.07, vigia: 1.48, asesino: .70, ponzonero: .74, danzante: .95, incendiario: 1.25, magma: .97, fenix: 1.5, floracion: 1.74, zarzal: .98, marchitar: 1.12, alfa: .85, manada: .84, chaman: .88, paradoja: .98, relojero: 1.76, restaurador: 1.62, berserker: .85, carmesi: .96, hemomante: 1.06, fullero: .88, farolero: .83, crupier: 1.57, glifomante: 1.36, custodio: 1.43, escriba: 1.77, francotiradora: 1.02 }; // uno contra uno: ajuste del daño de cada senda para que todas tengan opciones (medido con la IA, tests/duelos.js)
const tableroMesa = (m, x) => m.k === 'maz' ? [0, 0, x.q] : [...[[0, 2], [2, 2], [0, 0], [2, 1], [1, 2], [0, 1]][x.s % 6], 0]; // mapa: mx, my y sala. La arena tiene sus propias pistas (arena.js)
function montaCombate(m, x) {
  const azar = rng32(x.s), [mx, my, q] = tableroMesa(m, x); let n = 0; const tira = () => { n++; return azar(); };
  const are = m.k === 'are', us = x.h.map((l, i) => { const h = deCarta(l.slice(4)); if (are) { if (m.ley >= 0) h.ley = m.ley; if (m.fav) h.fav = m.fav[+l[2]]; } const u = heroUnit(h); u.amo = +l[0]; u.side = +l[2]; u.num = i; if (m.k === 'maz') acompana(u); return u; }), l0 = us.filter(u => !u.side), l1 = us.filter(u => u.side); if (m.k !== 'maz' && l0.length === 1 && l1.length === 1) for (const u of us) u.dan *= VENTAJA[u.esp] || 1;
  const f = new Fight(are ? mapaArena(x.s) : genMap(q ? 5000 + m.r * 11 + q : semillaDe(m.r, mx, my), !!q), l0, m.k === 'maz' ? enemigosSala(m.r, q, m.d, us.length, tira, m.c ? 1 : 0) : l1, tira); f.nt = f.nia = 0; Object.defineProperty(f, 'tiradas', { get: () => n }); if (m.k !== 'maz') { const l = us.reduce((a, u) => a + u.lvl, 0) / us.length; Object.assign(f, DUELO, { primero: x.b || 0, kd: ALIVIO(l), kc: DUELO.kc / SUBIDO(l) }); }
  if (are) { const k = m.d / 100; if (k !== 1) for (const u of l1) { u.hp = u.mhp = Math.round(u.mhp * k); u.dan *= k; u.cur *= k; u.esc *= k; } formaArena(f); } return f; // m.d: fuerza de los rivales de la casa, en tanto por ciento
}
function sitiosDe(f, quiere) { // reparte las casillas de salida: quiere(u) da la que pide cada cual; si está ocupada o no es suya, se queda donde le tocó o en la primera libre
  const usadas = new Set(), us = f.units.filter(u => u.num !== undefined).sort((a, b) => a.num - b.num); return us.map(u => { const s = f.starts[u.side], libre = c => c && !usadas.has(K(c.x, c.y)) && s.some(q => q.x === c.x && q.y === c.y), c = [quiere(u), u, ...s].find(libre); usadas.add(K(c.x, c.y)); return aCasilla(c.x, c.y); }).join('');
}
function arrancaCombate(f, p) { for (const u of f.units) if (u.num !== undefined) { const c = deCasilla(p.slice(u.num * 2, u.num * 2 + 2)); u.x = c.x; u.y = c.y; } return f.start(); }

class Compartido { // un combate de la mesa: su motor, siempre al día y sin dibujar nada, y el guion
  constructor(m, x, yo) { this.m = m; this.x = x; this.yo = yo; this.guion = ''; this.of = 0; this.ver = 0; this.huellas = []; this.nuevo(); } // of: cuántas órdenes ha confirmado ya el anfitrión
  nuevo() { this.f = montaCombate(this.m, this.x); arrancaCombate(this.f, this.x.p); this.n = 0; }
  get largo() { return this.guion.length / 3; }
  orden(i) { return this.guion.slice(i * 3, i * 3 + 3); }
  avanza(ms = 1e9) { // lleva el motor hasta donde llega el guion. Falso si lo deja a medias para no entretenerse
    for (const t = performance.now(); ;) {
      const q = esperaA(this.f); if (q === -2) return true;
      if (q < 0) juegaSolo(this.f); else { if (this.huellas[this.n] === undefined) this.huellas[this.n] = huella(this.f); if (this.n >= this.largo) return true; juegaOrden(this.f, this.orden(this.n++)); }
      if (performance.now() - t > ms) return false;
    }
  }
  recibe(base, g) { // guion del anfitrión desde la orden base. -1 si falta un trozo por medio, 1 si desdice algo que aquí ya se había jugado
    if (base > this.of) return -1; const mio = this.guion; g = mio.slice(0, base * 3) + g; this.of = g.length / 3; if (mio.startsWith(g)) return 0; let k = 0; while (k < mio.length && k < g.length && mio[k] === g[k]) k++;
    this.guion = g; k = k / 3 | 0; this.huellas.length = Math.min(this.huellas.length, k + 1); if (this.n <= k) return 0; this.nuevo(); this.ver++; return 1;
  }
  apunta(o) { this.guion += o; } // solo el anfitrión escribe órdenes de otros
  ordena(o) { this.avanza(); if (esperaA(this.f) !== this.yo || !ordenVale(this.f, o)) return false; this.guion += o; this.avanza(6); return true; } // una orden mía: aquí se juega ya, sin esperar a nadie
  propuesta() { return this.largo > this.of ? [this.x.i, this.of, this.guion.slice(this.of * 3)] : null; }
  toma(p) { // siguiente orden que propone otra persona, si encaja con lo que ya está en el guion
    if (!Array.isArray(p) || p[0] !== this.x.i || !esEntero(p[1], 0, this.largo) || typeof p[2] !== 'string') return null; const d = this.guion.slice(p[1] * 3); return p[2].length > d.length && p[2].startsWith(d) ? p[2].slice(d.length, d.length + 3) : null;
  }
}

// ---- Mesas. Cada aparato publica en la sala lo suyo: quién es, sus héroes, si está listo, por dónde va. El anfitrión publica además la mesa y el guion ----
const LETRAS_MESA = 'abcdefghjkmnpqrstuvwxyz23456789', codigoMesa = () => Array.from({ length: 4 }, () => LETRAS_MESA[Math.random() * LETRAS_MESA.length | 0]).join(''), limpiaCodigo = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 4);
class CanalMesa { // La sala es una sola para todo el que tiene el juego abierto. Quien se sienta a una mesa lleva escrito su código (en), y así la mesa solo ve a los suyos. Hay salas aparte con nombre, pero la plataforma no se las da a todo el mundo
  constructor(sala, codigo) { Object.assign(this, { sala, codigo, puse: new Set(), todos: null, mios: [] }); }
  peers() { const l = this.sala.peers(); if (l !== this.todos) { this.todos = l; this.mios = l.filter(p => p.sameTab || p.presence.en === this.codigo); } return this.mios; }
  connected() { return this.sala.connected(); }
  presence(o) { for (const k in o) this.puse.add(k); return this.sala.presence({ en: this.codigo, ...o }); }
  leave() { const o = { en: null }; for (const k of this.puse) if (k !== 'v') o[k] = null; return Promise.resolve(this.sala.presence(o)); }
}
const esEntero = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, esTexto = (s, n, re) => typeof s === 'string' && s.length <= n && re.test(s), semilla = () => Math.random() * 4294967296 >>> 0;
const okSitios = (p, n) => esTexto(p, n * 2, /^[0-9a-z]+$/) && p.length === n * 2 && p.match(/../g).every(deCasilla), okGuion = g => esTexto(g, 6000, /^(\.\.\.|[M0-9a-z][0-9a-z]{2}|R[0-3]\.)*$/);
const okCartas = l => Array.isArray(l) ? l.slice(0, 3).filter(c => typeof c === 'string' && c.length <= LARGO_CARTA && deCarta(c)) : [];
function leeMesa(m) { // la mesa tal como la cuenta otro aparato: solo pasa lo que tiene sentido
  if (!m || !['maz', 'due'].includes(m.k) || !esEntero(m.e, 1, 1e6) || !esEntero(m.r, 0, m.k === 'maz' ? MAZ - 1 : 9) || !esEntero(m.c, 0, m.k === 'maz' && !esCima(m.r) ? 1 : 0) || !esEntero(m.d, 0, 2) || !NIVELES_DUELO.includes(m.l) || !esEntero(m.f, 1, 2) || !esEntero(m.w, 0, 1e6) || !Array.isArray(m.s) || !m.s.length || m.s.length > plazas(m) || !m.s.every(p => esTexto(p, 64, /^[\w.-]+$/)) || new Set(m.s).size !== m.s.length || !Array.isArray(m.t) || m.t.length !== m.s.length || !m.t.every(u => esTexto(u, 24, /^\w*$/))) return null;
  let x = null; const y = m.x; if (y) {
    if (!esEntero(y.i, 1, 1e6) || !esEntero(y.s, 0, 4294967295) || !esEntero(y.q, m.k === 'maz' ? 1 : 0, m.k === 'maz' ? 3 : 0) || !esEntero(y.b, 0, 1) || !esEntero(y.z, 0, 2) || !Array.isArray(y.h) || !y.h.length || y.h.length > plazas(m) || !y.h.every((l, k) => esTexto(l, LARGO_CARTA + 4, /^[0-3] [01]\|/) && +l[0] === k && +l[2] === bandoDe(m, k) && deCarta(l.slice(4)))) return null;
    const lados = new Set(y.h.map(l => l[2])); if (m.k === 'due' && lados.size < 2) return null; x = { i: y.i, s: y.s, q: y.q, b: y.b, z: y.z, h: y.h.slice(), p: y.p && okSitios(y.p, y.h.length) ? y.p : null };
  } return { e: m.e, k: m.k, r: m.r, c: m.c, d: m.d, l: m.l, f: m.f, w: m.w, o: m.o ? 1 : 0, s: m.s.slice(), t: m.t.slice(), x };
}
class Mesa {
  constructor(canal, codigo, yo, { ahora = Date.now, avisa = () => {}, memoria = null, guarda = null } = {}) { // yo: { n: nombre, u: señal de esta pestaña, h: () => cartas de mis héroes }. avisa(qué, dato) cuenta a la pantalla lo que cambia. memoria: lo último que se pasó a guarda(), para seguir donde estaba tras recargar
    Object.assign(this, { canal, codigo, yo, ahora, avisa, guarda, m: null, host: null, comp: null, gente: [], env: {}, mis: { t: 0 }, vivos: new Map(), quien: new Map(), echados: new Set(), leidas: new Map(), cabe: new Map(), desde: ahora(), t: ahora(), tPulso: 0, corte: 0, T: {}, listo: -1, fallo: 0, copia: '' });
    const m = memoria && memoria.c === codigo && esTexto(memoria.h, 64, /^[\w.-]+$/) && okGuion(memoria.g) && leeMesa(memoria.m); if (m) { this.host = memoria.h; this.cambia(m); if (this.comp && memoria.i === m.x.i) this.comp.recibe(0, memoria.g); }
  }
  // ---- Quién hay ----
  get mi() { const p = this.gente.find(p => p.sameTab); return p ? p.peer : null; }
  get soyHost() { return !!this.host && this.host === this.mi; }
  get asiento() { return this.m ? this.m.s.indexOf(this.mi) : -1; }
  get x() { return this.m && this.m.x; }
  get enJuego() { const x = this.x; return !!x && (!x.z || this.sigueMaz); }               // hay un combate, o una mazmorra a medias
  get sigueMaz() { const x = this.x; return !!x && this.m.k === 'maz' && x.z === 1 && x.q < 3; }
  de(peer) { return this.gente.find(p => p.peer === peer); }
  falta(peer) { return peer === this.mi ? 0 : Math.max(0, this.t - (this.vivos.get(peer) ?? this.desde)); } // cuánto hacía, en el último latido, que no daba señales; en milisegundos
  mira() { // repasa la sala: quién está y desde cuándo falta quien no
    const t = this.t = this.ahora(); this.gente = this.canal.peers().filter(p => p.kind === 'viewer' && (p.sameTab || p.presence.v === VIVO.ver));
    for (const p of this.gente) { if (p.sameTab || t - Math.max(p.updatedAt, this.desde) < VIVO.mudo * 1e3) this.vivos.set(p.peer, t); const u = p.presence; this.quien.set(p.peer, { by: p.by || null, u: esTexto(u.u, 24, /^\w+$/) ? u.u : null, n: limpiaNombre(u.n || '') }); }
  }
  nombre(peer) { const q = this.quien.get(peer); return q ? q.n : 'Alguien'; }
  leida(p) { const j = JSON.stringify(p.presence.mesa || null), a = this.leidas.get(p.peer); if (a && a.j === j) return a.m; const m = leeMesa(p.presence.mesa); this.leidas.set(p.peer, { j, m }); return m; }

  // ---- Latido: lo llama la pantalla varias veces por segundo y cada vez que cambia algo en la sala ----
  late() {
    const t = this.ahora(); if (!this.canal.connected()) { this.corte = this.corte || t; return; } if (this.corte) { this.corte = 0; this.desde = t; this.vivos.clear(); } // al volver de un corte nadie cuenta como ausente hasta que pase un rato
    this.mira(); if (!this.mi) return; if (t - this.tPulso >= VIVO.pulso * 1e3) { this.tPulso = t; this.mis.t = (this.mis.t + 1) % 1e6; }
    this.elige(); if (this.m) { if (this.soyHost) this.dirige(t); else this.sigue(t); } this.publica();
  }
  callado(p) { const d = this.de(p); return !d || this.falta(p) > 0 || this.t - Math.max(d.updatedAt, this.desde) > VIVO.pulso * 1500; }
  vuelve(k) { const u = this.m.t[k], q = this.m.s[k]; if (!u || q === this.mi || !this.callado(q)) return null; const p = this.gente.find(p => !this.m.s.includes(p.peer) && !this.echados.has(p.peer) && (p.sameTab ? this.yo.u : this.quien.get(p.peer).u) === u); return p ? p.peer : null; } // quién ocupa ahora el asiento k: la misma pestaña, que ha recargado
  elige() { // manda la mesa más reciente; si dos la reclaman a la vez, la de la etiqueta menor. Si el anfitrión falta, hereda el primero de la lista que esté y sepa cómo va
    let b = null; for (const p of this.gente) { const m = p.sameTab ? (this.soyHost ? this.m : null) : this.leida(p); if (m && m.s.includes(p.peer) && (!b || m.e > b.m.e || (m.e === b.m.e && p.peer < b.p.peer))) b = { p, m }; }
    if (b && !b.p.sameTab && (!this.m || b.m.e > this.m.e || (b.m.e === this.m.e && (b.p.peer === this.host || b.p.peer < this.host)))) { if (this.host !== b.p.peer) this.T = {}; this.host = b.p.peer; if (this.m !== b.m) this.cambia(b.m); }
    if (!this.m || this.soyHost) return; const m = this.m, kh = m.s.indexOf(this.host); if (this.falta(this.host) <= VIVO.fuera * 1e3 && !(kh >= 0 && this.vuelve(kh))) return;
    const sabe = p => p === this.mi || (this.falta(p) === 0 && this.de(p) && this.de(p).presence.e === m.e), s = m.s.map((q, k) => this.vuelve(k) || q), h = s.find(q => q !== this.host && sabe(q)); if (h !== this.mi) return;
    this.host = h; this.T = {}; if (this.comp) this.comp.of = this.comp.largo; this.cambia({ ...m, s, e: m.e + 1 }); this.avisa('hereda');
  }
  cambia(m) { // la mesa ha cambiado, la haya escrito quien la haya escrito
    const a = this.m, x = m.x; this.m = m; if (!x || (this.comp && this.comp.x.i !== x.i)) this.comp = null; if (x && (!a || !a.x || a.x.i !== x.i)) { this.pos = null; if (!x.z) this.avisa('combate', x); }
    if (x && x.p && !x.z && !this.comp) { this.comp = new Compartido(m, x, this.asiento); this.avisa('arranca', this.comp); } if (this.comp) this.comp.yo = this.asiento;
    if (a && a.s.includes(this.mi) && !m.s.includes(this.mi)) this.avisa('fuera'); this.avisa('mesa', a);
  }
  pon(o) { this.cambia({ ...this.m, ...o }); }

  // ---- Anfitrión ----
  abre(o) { this.mira(); this.host = this.mi; this.cambia({ e: 1, k: 'maz', r: 0, c: 0, d: 0, l: 60, f: 1, w: 1, o: 1, ...o, s: [this.mi], t: [this.yo.u], x: null }); this.late(); }
  ajusta(o) { if (this.soyHost && !this.enJuego) { this.pon({ ...o, w: this.m.w + 1 }); const n = plazas(this.m); if (this.m.s.length > n) this.sienta(this.m.s.slice(0, n)); this.late(); } }
  echa(peer) { if (this.soyHost && !this.enJuego && peer !== this.mi) { this.echados.add(peer); this.sienta(this.m.s.filter(q => q !== peer)); this.late(); } }
  sienta(s) { this.pon({ s, t: s.map(q => q === this.mi ? this.yo.u : (this.quien.get(q) || {}).u || this.m.t[this.m.s.indexOf(q)] || '') }); }
  estaListo(peer) { return peer === this.host ? true : peer === this.mi ? this.listo === this.m.w : (this.de(peer) || { presence: {} }).presence.l === this.m.w; }
  carta(peer) { const l = peer === this.mi ? this.yo.h() : (this.de(peer) || { presence: {} }).presence.h, s = Array.isArray(l) ? l[0] : null; if (!s) return null; const a = this.cabe.get(peer); if (a && a[0] === s) return a[1]; const v = okCartas([s]).find(c => deCarta(c).lvl >= VIVO.min) || null; this.cabe.set(peer, [s, v]); return v; } // el héroe que trae cada persona, si llega al nivel
  puede() { const m = this.m; return !!m && !this.enJuego && (m.k === 'due' ? m.s.length === plazas(m) : m.s.length > 1) && m.s.every(p => this.falta(p) === 0 && this.estaListo(p) && this.carta(p)); }
  empieza() { // monta el combate con los héroes de todos, ajustados al nivel de la mesa
    if (!this.soyHost || !this.puede()) return false; const m = this.m; this.nueva(m.k === 'maz' ? 1 : 0, m.s.map((p, k) => `${k} ${bandoDe(m, k)}|${aCarta(paraMesa(deCarta(this.carta(p)), m))}`)); return true;
  }
  nueva(q, h) { const s = semilla(); this.T = {}; this.pon({ x: { i: (this.x ? this.x.i : 0) + 1, s, q, b: s & 1, z: 0, h, p: null } }); }
  asientos() {
    const m = this.m, libre = !this.enJuego; let s = m.s.map((q, k) => this.vuelve(k) || q); // quien vuelve después de recargar recupera su sitio
    for (const p of this.gente) if (!s.includes(p.peer) && !this.echados.has(p.peer)) {
      const yo = this.quien.get(p.peer), k = s.findIndex(q => { const a = this.quien.get(q); return a && q !== this.mi && this.falta(q) > 0 && a.by && a.by === yo.by; }); // o quien vuelve desde otro aparato
      if (k >= 0) s[k] = p.peer; else if (libre && s.length < plazas(m) && this.carta(p.peer)) { s.push(p.peer); this.avisa('entra', p.peer); }
    } if (libre) s = s.filter(q => this.falta(q) < VIVO.fuera * 1600); if (s.join() !== m.s.join()) this.sienta(s);
  }
  dirige(t) {
    this.asientos(); const x = this.x, T = this.T; if (!x) return; const hay = this.m.s.filter(p => this.falta(p) === 0), dice = (p, k) => p === this.mi ? this.mis[k] : (this.de(p) || { presence: {} }).presence[k];
    if (!x.p) { // colocación: se espera a que todos hayan cargado y elegido sitio, con un límite
      const c = hay.map(p => dice(p, 'c')), va = c.map(c => Array.isArray(c) && c[0] === x.i); T.x = T.x || t; if (va.every(Boolean)) T.c = T.c || t;
      if ((va.every(Boolean) && c.every(c => c[2] === 1)) || (T.c && t - T.c > VIVO.coloca * 1e3) || t - T.x > VIVO.espera * 1e3) this.pon({ x: { ...x, p: sitiosDe(montaCombate(this.m, x), u => this.sitioPedido(u)) } }); return;
    }
    const c = this.comp; if (c && !x.z) {
      for (let g = 0; g < 200 && c.avanza(8); g++) { c.of = c.largo; const q = esperaA(c.f); if (q === -2) { this.pon({ w: this.m.w + 1, x: { ...x, z: c.f.over.win ? 1 : 2 } }); this.T = {}; break; } const o = this.seRinde(t) || this.propone(q) || this.suple(q, t); if (!o) break; c.apunta(o); } c.of = c.largo;
    }
    if (this.sigueMaz) { const va = hay.map(p => dice(p, 'f') === x.i); if (va.some(Boolean)) T.s = T.s || t; if (va.every(Boolean) || (T.s && t - T.s > VIVO.cierre * 1e3)) this.nueva(x.q + 1, x.h); }
  }
  sitioPedido(u) { const p = this.m.s[u.amo], c = p === this.mi ? this.mis.c : (this.de(p) || { presence: {} }).presence.c, mios = this.x.h.map((l, i) => +l[0] === u.amo ? i : -1).filter(i => i >= 0); return Array.isArray(c) && c[0] === this.x.i && okSitios(c[1], mios.length) ? deCasilla(c[1].slice(mios.indexOf(u.num) * 2)) : null; }
  propone(q) { const p = q === this.asiento ? null : this.de(this.m.s[q]), o = p && this.comp.toma(p.presence.p); if (!o || !ordenVale(this.comp.f, o)) return null; if (this.T.pasmo) this.T.pasmo[q] = 0; return o; }
  seRinde(t) { // en un duelo cae quien se retira y, si es uno contra uno, también quien falta demasiado; en parejas y en una mazmorra, quien falta sigue en automático
    if (this.m.k !== 'due') return null; for (let k = 0; k < this.m.s.length; k++) { const p = this.m.s[k], r = k === this.asiento ? this.mis.r : (this.de(p) || { presence: {} }).presence.r; if ((r === this.x.i || this.m.f === 1 && this.falta(p) > VIVO.abandono * 1e3) && this.comp.f.units.some(u => u.amo === k && !u.dead)) return `R${k}.`; } return null;
  }
  suple(q, t) { // juega por quien no está; a quien está pero no se decide se le pasa el turno
    const c = this.comp, T = this.T; if (T.nt !== c.f.nt) { T.nt = c.f.nt; T.t = t; T.ve = 0; T.n = c.n; } if (q === this.asiento) return t - T.t > (VIVO.espera + 20) * 1e3 ? PASA : null; const p = this.m.s[q], falta = this.falta(p), due = this.m.k === 'due' && this.m.f === 1, d = this.de(p), v = d && d.presence.q;
    if (falta > 0) return (due ? t - T.t > VIVO.turno * 1e3 : falta > VIVO.fuera * 1e3) ? piensa(c.f) : null; if (Array.isArray(v) && v[0] === c.x.i && v[1] >= T.n) T.ve = T.ve || t;
    if (!T.ve) return t - T.t > VIVO.espera * 1e3 ? piensa(c.f) : null; const l = T.pasmo = T.pasmo || [], dos = l[q] > 1; if (t - T.ve <= (dos ? VIVO.pasmo : VIVO.turno + 10) * 1e3) return null; if (T.pn !== T.nt) { T.pn = T.nt; l[q] = (l[q] || 0) + 1; } return dos ? piensa(c.f) : PASA; // a la tercera vez seguida sin moverse ya no se le espera: juega el automático hasta que vuelva a tocar algo
  }

  // ---- Los demás ----
  sigue() {
    const c = this.comp, h = this.de(this.host), r = h && h.presence.reg; if (!c) return; if (Array.isArray(r) && r[0] === c.x.i && esEntero(r[1], 0, 1e5)) { const g = r.slice(2).join(''); if (okGuion(g)) { const v = c.recibe(r[1], g); this.fallo = v < 0 ? 1 : 0; if (v > 0) this.avisa('corrige'); } } c.avanza(8);
    const q = h && h.presence.q; if (Array.isArray(q) && q[0] === c.x.i && c.huellas[q[1]] !== undefined && typeof q[2] === 'string' && q[2] !== c.huellas[q[1]] && !c.raro && q[1] <= c.of) { c.raro = 1; c.huellas.length = 0; c.nuevo(); c.ver++; this.avisa('distinto', q[1]); } // no debería pasar nunca: se rehace desde el principio
  }
  ordena(o) { const c = this.comp; if (!c || this.corte || !c.ordena(o)) return false; if (this.soyHost) c.of = c.largo; this.late(); return true; }
  preparado(si) { this.listo = si && this.m ? this.m.w : -1; this.late(); }
  coloca(p, ya) { if (this.x) { this.mis.c = [this.x.i, p, ya ? 1 : 0]; this.late(); } }
  voy(n) { const c = this.comp; if (c && c.huellas[n] !== undefined) this.mis.q = [c.x.i, n, c.huellas[n]]; } // por dónde va mi pantalla
  continua() { if (this.x) { this.mis.f = this.x.i; this.late(); } }
  abandona() { if (this.x) { this.mis.r = this.x.i; this.late(); } }
  di(k) { this.mis.k = [((this.mis.k || [0])[0] + 1) % 1e6, k]; this.late(); }
  vete() { this.ido = 1; return this.canal.leave().catch(() => {}); }

  // ---- Lo que publico: siempre el estado entero. Solo se manda lo que ha cambiado ----
  publica() {
    if (this.ido) return; const x = this.x, c = this.comp, M = this.mis, de = k => x && M[k] && (Array.isArray(M[k]) ? M[k][0] : M[k]) === x.i ? M[k] : null, a = { v: VIVO.ver, u: this.yo.u, n: this.yo.n, t: M.t, e: this.m ? this.m.e : null, k: M.k || null, c: de('c'), q: de('q'), f: de('f'), r: de('r'), h: this.enJuego && this.asiento >= 0 ? null : this.yo.h(), l: this.m && this.listo === this.m.w ? this.listo : null, mesa: null, reg: null, p: null };
    if (this.soyHost) { a.mesa = this.m; if (c) { const b = Math.max(0, c.largo - VIVO.tope / 3), g = c.guion.slice(b * 3); a.reg = [c.x.i, b, ...(g.match(/.{1,900}/g) || [])]; } } else if (c) a.p = c.propuesta();
    const o = {}; let n = 0; for (const k in a) { const j = JSON.stringify(a[k]); if (j !== (this.env[k] ?? 'null')) { o[k] = a[k]; this.env[k] = j; n++; } } if (n) Promise.resolve(this.canal.presence(o)).catch(() => { for (const k in o) this.env[k] = '?'; });
    if (this.guarda && this.m) { const j = JSON.stringify({ c: this.codigo, h: this.host, i: c ? c.x.i : 0, g: c ? c.guion.slice(0, c.of * 3) : '', m: this.m }); if (j !== this.copia) { this.copia = j; this.guarda(j); } }
  }
}
const anuncioMesa = z => ({ c: z.codigo, k: z.m.k, r: z.m.r, m: z.m.c, d: z.m.d, l: z.m.l, f: z.m.f, g: z.m.s.length, j: z.enJuego ? 1 : 0, n: z.yo.n }); // lo que se cuelga en la posada
const leeAnuncio = a => a && ['maz', 'due'].includes(a.k) && esTexto(a.c, 4, /^[a-z0-9]{4}$/) && esEntero(a.r, 0, a.k === 'maz' ? MAZ - 1 : 9) && esEntero(a.m, 0, 1) && esEntero(a.d, 0, 2) && NIVELES_DUELO.includes(a.l) && esEntero(a.f, 1, 2) && esEntero(a.g, 1, plazas(a)) ? { c: a.c, k: a.k, r: a.r, m: a.m, d: a.d, l: a.l, f: a.f, g: a.g, j: a.j ? 1 : 0, n: limpiaNombre(a.n || '') } : null;
