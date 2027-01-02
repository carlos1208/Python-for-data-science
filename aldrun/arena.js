// La arena, la parte sin pantalla: temporadas, puntos, ligas, rivales, pistas y comprobación de los combates. Se puede probar en Node (tests/arena.js).
// Se lucha contra el grupo de otra persona sin que tenga que estar conectada: a los suyos los mueve la IA. No hay servidor del juego, así que cada cual guarda solo lo suyo:
// quien ataca apunta el combate en su ficha, con la semilla y las órdenes, y quien defendía lo vuelve a jugar en su aparato la próxima vez que entra. Si el resultado no sale igual, no cuenta.
const ARENA = { base: 1000, suelo: 800, techo: 4000, nivel: 20, guarda: 12, premios: 10, minimas: 5, nuevas: 10 }; // guarda: combates que se recuerdan; premios: combates con recompensa al día; minimas: los que hay que luchar para el premio de temporada; nuevas: los primeros de cada temporada mueven más puntos
const LIGAS = [{ n: 'Bronce', p: 0, c: '#d08a58' }, { n: 'Plata', p: 1100, c: '#c9d6ea' }, { n: 'Oro', p: 1250, c: '#ffcf5c' }, { n: 'Platino', p: 1400, c: '#6fe0cf' }, { n: 'Diamante', p: 1600, c: '#8ab6ff' }, { n: 'Leyenda', p: 1850, c: '#ff86d0' }];
const ligaDe = p => LIGAS.reduce((a, l, i) => p >= l.p ? i : a, 0), previsto = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400)); // previsto: lo probable que es que quien tiene a puntos gane a quien tiene b
const puntosAtaque = (a, b, gana, nueva) => gana ? Math.max(1, Math.round((nueva ? 48 : 32) * (1 - previsto(a, b)))) : -Math.max(1, Math.round(24 * previsto(a, b)));
const puntosDefensa = (d, a, aguanta) => aguanta ? Math.max(1, Math.round(14 * (1 - previsto(d, a)))) : -Math.max(1, Math.round(10 * previsto(d, a))); // defender mueve menos puntos: es la IA quien lucha por ti

// ---- Temporadas de un mes, con el calendario de la hora universal para que cambien a la vez en todas partes ----
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const temporada = (t = Date.now()) => { const d = new Date(t); return (d.getUTCFullYear() - 2024) * 12 + d.getUTCMonth(); }, finTemporada = n => Date.UTC(2024, n + 1, 1), nombreTemporada = n => MESES[n % 12], diaDe = (t = Date.now()) => Math.floor(t / 864e5);
const aMitad = p => entre(Math.round(ARENA.base + (p - ARENA.base) / 2), ARENA.suelo, ARENA.techo); // al cambiar de temporada todos se acercan a la salida

// ---- Lo mío, dentro de la partida (G.ar) ----
// t temporada · p puntos · b máximo de la temporada · g q ataques ganados y perdidos · dg dq defensas ganadas y perdidas · s número de mi último ataque · u hueco de la última repetición compartida · n nombre del grupo · d héroes que defienden
// pub mi grupo está a la vista de los demás · c último ataque de cada cual que ya he contado · l mis ataques · r los que me han hecho · f mis últimas defensas · hoy [día, combates premiados, vencidos] · no retos sin ver · en ataque a medias · pr premio de temporada por recoger
const arenaNueva = t => ({ t: temporada(t), p: ARENA.base, b: ARENA.base, g: 0, q: 0, dg: 0, dq: 0, s: 0, u: 0, n: '', d: '', pub: 0, c: {}, l: [], r: [], f: [], hoy: [diaDe(t), 0, []], no: 0, en: 0, pr: null });
const ID_ARENA = /^[\w.-]{1,64}$/, limpiaGrupo = s => Array.from(String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} '’.-]/gu, '').replace(/ +/g, ' ')).slice(0, 22).join('').trim();
const okApunte = e => !!e && esEntero(e.s, 0, 1e9) && esTexto(e.r, 64, ID_ARENA) && esEntero(e.w, 0, 1) && esEntero(e.a, 0, 9999) && esEntero(e.b, 0, 9999) && esEntero(e.d, -99, 99) && esEntero(e.t, 0, 9e12), limpiaApuntes = l => (Array.isArray(l) ? l : []).filter(okApunte).slice(0, ARENA.guarda * 2).map(e => ({ s: e.s, r: e.r, n: limpiaGrupo(e.n), w: e.w, a: e.a, b: e.b, d: e.d, t: e.t, u: esEntero(e.u, 0, ARENA.guarda - 1) ? e.u : -1 }));
function validaArena(o) {
  if (!o || typeof o !== 'object') return null; const a = arenaNueva(), n = (v, m, d = 0) => entre(aNum(v, d) | 0, 0, m); a.t = n(o.t, 5000, a.t); a.p = entre(aNum(o.p, ARENA.base) | 0, ARENA.suelo, ARENA.techo); a.b = entre(aNum(o.b, a.p) | 0, a.p, ARENA.techo); for (const k of ['g', 'q', 'dg', 'dq', 'no']) a[k] = n(o[k], 1e6); a.s = n(o.s, 1e9); a.en = n(o.en, 1e9); a.u = n(o.u, ARENA.guarda - 1);
  a.n = limpiaGrupo(o.n); a.pub = o.pub ? 1 : 0; a.d = typeof o.d === 'string' && o.d.length <= 40 ? o.d : ''; for (const k of Object.keys(o.c || {}).slice(0, 400)) if (ID_ARENA.test(k) && esEntero(o.c[k], 0, 1e9)) a.c[k] = o.c[k]; a.l = limpiaApuntes(o.l); a.r = limpiaApuntes(o.r); a.f = (Array.isArray(o.f) ? o.f : []).filter(s => esTexto(s, 32, /^[0-9a-z,]+$/)).slice(-8);
  if (Array.isArray(o.hoy) && Array.isArray(o.hoy[2])) a.hoy = [n(o.hoy[0], 1e6), n(o.hoy[1], 999), o.hoy[2].filter(s => esTexto(s, 64, ID_ARENA)).slice(0, 99)]; if (o.pr && esEntero(o.pr.t, 0, 5000) && esEntero(o.pr.l, 0, LIGAS.length - 1)) a.pr = { t: o.pr.t, l: o.pr.l }; return a;
}
function pasaDias(a, t = Date.now()) { // cambio de temporada y de día
  const n = temporada(t), d = diaDe(t); if (a.t < n) { if (a.g + a.q >= ARENA.minimas) a.pr = { t: a.t, l: Math.max(ligaDe(a.b), a.pr ? a.pr.l : 0) }; for (; a.t < n; a.t++) a.p = aMitad(a.p); a.b = a.p; a.g = a.q = a.dg = a.dq = 0; } if (a.hoy[0] !== d) a.hoy = [d, 0, []]; return a;
}
const arena = t => pasaDias(G.ar = G.ar || arenaNueva(t), t), firmaHeroe = h => h.cls + ':' + h.name, defiendeA = (a = arena()) => a.d && losHeroes().find(h => firmaHeroe(h) === a.d) || lider(), defensa = a => [defiendeA(a)], nombreGrupo = (a = arena()) => a.n || limpiaGrupo(limpiaNombre(lider().name)); // a.d: la firma del héroe que defiende; sin elegir, el que se esté jugando

// ---- Todos con lo mismo: el nivel de quien ataca y un equipo prestado de igual calidad. Cuentan las clases, las sendas, los talentos, la armadura de duelo (liza.js) y cómo se juegue ----
const nivelArena = hs => Math.max(ARENA.nivel, ...hs.map(h => h.lvl)), igualaCarta = (c, l) => aCarta(aNivel(deCarta(c), l, l, 2, 0)), firmaCartas = l => l.map(c => { const p = igualaCarta(c, 100).split('|'); return p[1] + p[3] + p[5] + (p[16] ? cifraTexto(p[16]).toString(36).slice(-2) : ''); }).join(',');
const cifraTexto = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return (h ^ h >>> 13) >>> 0; }, semillaArena = (quien, serie, rival, t) => cifraTexto([quien, serie, rival, t].join('/')); // la semilla sale de quién reta a quién y de su número de ataque: no se puede probar suerte hasta que toque una buena

// ---- Pistas: iguales por los dos lados. Cada una es media lista de casillas [u, v] (u: a la derecha del centro; v: de arriba abajo) y la otra mitad es su reflejo ----
const PISTAS = [
  { n: 'Las siete columnas', 1: [[0, 6], [0, 14], [0, 22], [2, 10], [2, 18]], 2: [] },
  { n: 'El estanque', 1: [[0, 4], [0, 24], [4, 8], [4, 20]], 2: [[0, 12], [0, 14], [0, 16], [1, 13], [1, 15], [2, 14]] },
  { n: 'Los dos puentes', 1: [[2, 14], [3, 5], [3, 23]], 2: [[0, 0], [0, 2], [0, 4], [0, 10], [0, 12], [0, 14], [0, 16], [0, 18], [0, 24], [0, 26], [0, 28]] },
  { n: 'El claustro', 1: [[2, 6], [2, 12], [2, 16], [2, 22], [5, 9], [5, 19]], 2: [[8, 14], [8, 2], [8, 26]] },
  { n: 'Las murallas rotas', 1: [[0, 8], [1, 9], [0, 20], [1, 19], [4, 14], [6, 6], [6, 22]], 2: [[0, 14]] },
  { n: 'Campo abierto', 1: [[0, 10], [0, 18], [5, 3], [5, 25]], 2: [[3, 14 - 1], [3, 14 + 1]] },
];
function mapaArena(n) { const m = new Map(), P = PISTAS[n % PISTAS.length]; for (const t of [1, 2]) for (const [u, v] of P[t]) for (const s of [u, -u]) if (inGrid((s + v) / 2, (v - s) / 2)) m.set(K((s + v) / 2, (v - s) / 2), t); return m; }
function formaArena(f) { // cada cual en su sitio: tanques delante, quien cura detrás. Quien ataca puede cambiar a los suyos; la defensa se queda así
  for (const s of [0, 1]) { const us = f.units.filter(u => u.side === s), va = { 1: [14], 2: [11, 17], 3: [14, 9, 19] }[us.length] || []; for (const u of us) u.x = -99; const fila = u => u.rol === 'tanque' ? 3 : u.rol === 'dano' ? (sendaDe(u.hero) || {}).cerca ? 4 : 5 : 6; [...us].sort((p, q) => fila(p) - fila(q) || p.num - q.num).forEach((u, i) => { const a = (s ? 1 : -1) * fila(u), mal = c => Math.abs(c.x - c.y - a) * 3 + Math.abs(c.x + c.y - va[i]); const c = f.starts[s].filter(c => !f.at(c.x, c.y)).reduce((p, q) => mal(q) < mal(p) ? q : p); u.x = c.x; u.y = c.y; }); }
}

// ---- Rivales de la casa: grupos del propio juego para que siempre haya con quién medirse, también sin conexión. En pantalla se dice que lo son. Sus héroes cambian con la temporada ----
const CASA = [
  ['Los Espantapájaros', 'Entrenan contra los cuervos. Van perdiendo.'], ['Las del Molino', 'Muelen trigo de día. De noche, mejor no preguntes.'], ['La Cuadrilla del Heno', 'Son todos primos y ninguno lo reconoce.'],
  ['Las Comadrejas', 'Si al acabar te falta algo, han sido ellas.'], ['La Marea Baja', 'Llegan tarde a todos los combates, incluido este.'], ['Los Leñadores Mudos', 'Avisan con el hacha.'],
  ['Los Percebes', 'No hay quien los mueva del sitio.'], ['Savia Vieja', 'Entre los tres suman cuatro siglos.'], ['Hollín y Compañía', 'Cobran por adelantado.'],
  ['Los Siete Picos', 'Eran siete. No hablan de ello.'], ['Los Renacuajos', 'Pequeños, verdes y muy rencorosos.'], ['Viento de Sal', 'Dicen que aprendieron a pelear en cubierta y con temporal.'],
  ['Caldero Roto', 'Nadie sabe qué cocinan. Huele a victoria.'], ['La Veta Negra', 'Cavan hasta debajo de tu guardia.'], ['Las Tres Nieblas', 'Una distrae, otra golpea y a la otra no la has visto.'],
  ['La Caravana Roja', 'Han cruzado el desierto cuarenta veces, casi siempre huyendo.'], ['Los Sin Sombra', 'Solo luchan a mediodía.'], ['Escorpiones de Ámbar', 'Pacientes hasta que dejan de serlo.'],
  ['Nieve en Julio', 'Su saludo ya enfría.'], ['Los Osos Blancos', 'Abrazan fuerte.'], ['Aliento de Escarcha', 'Ganan sin levantar la voz.'],
  ['Los Sonámbulos', 'Pelean dormidos y no recuerdan haber perdido.'], ['Las Orquídeas', 'Preciosas. Venenosas. Puntuales.'], ['Espora Real', 'Cuando los ves llegar, ya los has respirado.'],
  ['Los Escoria', 'Hechos de lo que nadie quiso.'], ['Brasa Viva', 'Se apagan solos, pero nunca a tiempo.'], ['Guardia de Vharok', 'El dragón los eligió por lo poco que duermen.'],
  ['Los Olvidados', 'Nadie recuerda la última vez que perdieron.'], ['La Última Página', 'Saben cómo acaba esto.'], ['El Coro del Silencio', 'No los oirás venir.'],
];
const GENTE_CASA = 'Bruna Toribio Casilda Nuño Jimena Fermín Ursa Galo Oria Blas Petra Lope Sancha Telmo Inés Quino Mencía Ramiro Violante Eloy Aldara Froilán Leocadia Gaspar Nerea Ulises Ximena Baltasar Elvira Rodrigo Berta Crispín Dorotea Evaristo Fabiola Gonzalo Hilaria Isidro Justa Leandro Marcela Onofre Paula Quiteria Rufino Tecla Urbano Vera Yago Zoilo'.split(' ');
const FORMAS = [['dano', 'tanque', 'sanador'], ['dano', 'sanador', 'tanque'], ['tanque', 'dano', 'dano'], ['dano', 'dano', 'sanador'], ['apoyo', 'dano', 'tanque'], ['tanque', 'sanador', 'dano'], ['dano', 'tanque', 'dano']]; // si se lucha con menos héroes, van los primeros. Solo hay una senda de apoyo, así que se reparte la primera
const fuerzaCasa = p => Math.round(entre(100 + (p - 1250) / 17, 70, 165)); // tanto por ciento de vida, daño y curas: lo que separa a los de abajo de los de arriba. Medido con la IA (tests/arena.js fuerza): cada 1 % vale unos 17 puntos, y a igualdad de fuerzas valen 1250
const casas = new Map();
function rivalesCasa(t = temporada()) {
  let l = casas.get(t); if (l) return l; const tinta = ['#5a3825', '#2b2024', '#c98f3f', '#8a2f1d', '#d9d4c8', '#6a4a8a', '#3a5a6a'], piel = ['#f2c39b', '#e0a878', '#b97f55', '#8a5a3c', '#f6d7bd'], traje = ['#b5473c', '#3f7fb5', '#4f9a4a', '#d9a441', '#7d62a8', '#2f9f94', '#c8509e', '#5a6478'];
  l = CASA.map(([n, lema], i) => { const r = rng32(t * 7717 + i * 101 + 5), de = l => l[r() * l.length | 0], p = 820 + i * 51 + (r() * 20 | 0), col = de(traje), ya = new Set(), hs = de(FORMAS).map(rol => { const s = de(CLASSES.flatMap(c => ya.has(c.id) ? [] : c.esp.map((e, k) => ({ c: c.id, k, rol: e.rol, tal: e.tal })).filter(e => e.rol === rol))); let q; do q = de(GENTE_CASA); while (ya.has(q)); ya.add(s.c).add(q); return Object.assign(newHero(q, s.c, col, de(tinta)), { skin: de(piel), lvl: 100, esp: s.k, ele: 1, tal: s.tal.slice() }); }); return { id: 'casa' + i, casa: 1, n, lema, p, k: fuerzaCasa(p), hs, cartas: hs.map(aCarta) }; }); casas.set(t, l); return l;
}

// ---- Fichas: lo que se comparte de cada cual (su grupo, sus puntos y sus últimos ataques). Lo que llega de otra persona se limpia antes de usarlo ----
const esCasa = id => /^casa\d+$/.test(id);
function fichaArena(a, ts = Date.now()) { // la mía. Los ataques contra la casa no le importan a nadie más
  const h = defensa(a).map(aCarta), f = firmaCartas(h); if (a.f[a.f.length - 1] !== f) a.f = [...a.f.filter(q => q !== f), f].slice(-8); return { v: 1, n: nombreGrupo(a), h, t: a.t, p: a.p, g: a.g, q: a.q, dg: a.dg, dq: a.dq, s: a.s, l: a.l.filter(e => !esCasa(e.r)).map(e => [e.s, e.r, e.w, e.a, e.b, e.t, e.u]), c: { ...a.c }, e: trono().e, z: fichaInf(ts), ts };
}
function leeFicha(id, o) {
  if (!ID_ARENA.test(id) || esCasa(id) || !o || o.v !== 1 || !esEntero(o.t, 0, 5000) || !esEntero(o.p, 0, 9999) || !esEntero(o.s, 0, 1e9)) return null; const h = okCartas(o.h); if (!h.length) return null; const n = v => esEntero(v, 0, 1e6) ? v : 0, c = new Map(); for (const k of Object.keys(o.c && typeof o.c === 'object' ? o.c : {}).slice(0, 400)) if (ID_ARENA.test(k) && esEntero(o.c[k], 0, 1e9)) c.set(k, o.c[k]);
  const l = (Array.isArray(o.l) ? o.l : []).slice(0, ARENA.guarda).filter(e => Array.isArray(e)).map(e => ({ s: e[0], r: e[1], w: e[2], a: e[3], b: e[4], d: 0, t: e[5], u: e[6] })).filter(e => okApunte(e) && e.s <= o.s && esEntero(e.u, 0, ARENA.guarda - 1)); return { id, casa: 0, n: limpiaGrupo(o.n) || 'Grupo sin nombre', cartas: h, hs: h.map(deCarta), k: 100, t: o.t, p: entre(o.p, ARENA.suelo, ARENA.techo), g: n(o.g), q: n(o.q), dg: n(o.dg), dq: n(o.dq), s: o.s, l, c, e: okEstatua(o.e), z: okFichaInf(o.z), ts: esEntero(o.ts, 0, 9e12) ? o.ts : 0 };
}
function alDia(fichas, t = temporada()) { // puntos de cada ficha a día de hoy: los que guardó, más lo que le han hecho desde entonces y todavía no ha visto
  const m = new Map(); for (const f of fichas) { let p = f.p; for (let k = f.t; k < t && k < f.t + 24; k++) p = aMitad(p); m.set(f.id, { ...f, p }); }
  for (const f of m.values()) for (const e of f.l) { const v = m.get(e.r); if (v && v !== f && e.s > (v.c.get(f.id) || 0) && temporada(e.t) === t) v.p = entre(v.p + puntosDefensa(e.b, e.a, !e.w), ARENA.suelo, ARENA.techo); } return [...m.values()];
}
function clasificacion(fichas, yo, a) { return [...alDia(fichas.filter(f => f.id !== yo)), ...rivalesCasa(a.t), { id: yo || 'yo', mia: 1, n: nombreGrupo(a), p: a.p, hs: defensa(a), g: a.g, q: a.q }].sort((x, y) => y.p - x.p || !!y.mia - !!x.mia || !!x.casa - !!y.casa || (x.n < y.n ? -1 : 1)); }
const vencidoHoy = (a, id) => a.hoy[2].includes(id);
function candidatos(tabla, a, giro = 0, n = 5) { // a quién retar: primero gente de verdad y después los de la casa que anden cerca. giro va pasando a los siguientes
  const libres = tabla.filter(r => !r.mia && !vencidoHoy(a, r.id)), cerca = l => l.sort((x, y) => Math.abs(x.p - a.p) - Math.abs(y.p - a.p)), vuelta = (l, k) => l.length > k ? Array.from({ length: k }, (_, i) => l[(giro * k + i) % l.length]) : l, gente = vuelta(cerca(libres.filter(r => !r.casa)), 3), casa = libres.filter(r => r.casa), falta = n - gente.length;
  const alza = cerca(casa.filter(r => r.p >= a.p)).slice(0, 9), baja = cerca(casa.filter(r => r.p < a.p)).slice(0, 9), sube = Math.min(alza.length, Math.max(Math.ceil(falta * .6), falta - baja.length)); return [...gente, ...vuelta(alza, sube), ...vuelta(baja, falta - sube)].sort((x, y) => y.p - x.p);
}

// ---- El combate ----
function retoArena(hs, r, { yo, s, t, ley = leySemana(), fav = null }) { // hs: mis héroes; r: rival; s: número de este ataque. Van tantos por bando como tenga quien menos tenga
  const n = Math.min(3, hs.length, r.cartas.length), l = nivelArena(hs), e = semillaArena(yo, s, r.id, t); return { m: { k: 'are', r: 0, d: r.k, l, f: n, ley, ...(fav ? { fav } : {}) }, x: { i: 1, s: e, q: 0, b: e >>> 3 & 1, z: 0, h: [...hs.slice(0, n).map(h => '0 0|' + igualaCarta(aCarta(h), l)), ...r.cartas.slice(0, n).map(c => '- 1|' + igualaCarta(c, l))], p: null } };
}
class Pista { // hace de mesa de una sola persona: un combate de arena vive entero en este aparato. rep: es una repetición y las órdenes salen de la grabación, al ritmo de la pantalla
  constructor({ m, x, g = '', rep = 0, guarda = () => {} }) { Object.assign(this, { m: { ...m, s: ['yo'] }, x, rep, guarda, todo: rep ? g : '', comp: null, corte: 0, mi: 'yo', asiento: rep ? 9 : 0 }); if (x.p) this.abre(rep ? '' : g); }
  abre(g = '') { const c = new Compartido(this.m, this.x, this.asiento); c.guion = g; c.of = c.largo; c.avanza(); this.comp = c; }
  coloca(p, ya) { if (!ya || this.x.p) return; const f = montaCombate(this.m, this.x), us = f.units.filter(u => u.amo === 0); this.x.p = sitiosDe(f, u => { const i = us.indexOf(u); return i < 0 ? null : deCasilla(p.slice(i * 2, i * 2 + 2)); }); this.abre(); this.guarda(this); }
  ordena(o) { if (!this.comp || this.rep || !this.comp.ordena(o)) return false; this.guarda(this); return true; }
  voy(n) { const c = this.comp; if (!this.rep || !c) return; if (c.largo <= n && this.todo.length > n * 3) c.apunta(this.todo.slice(n * 3, n * 3 + 3)); if (c.n < c.largo) c.avanza(8); }
  abandona() { if (this.rep || !this.comp || this.comp.f.over) return; this.comp.apunta('R0.'); this.comp.avanza(); this.guarda(this); }
  sitioPedido() { return null; } falta() { return 0; } nombre() { return ''; }
}

// ---- Repeticiones: con la semilla, las cartas, los sitios y las órdenes sale siempre el mismo combate, mientras no cambien las reglas ----
let marcaReglas = ''; const TEXTO_SUELTO = new Set(['d', 'ico', 'vfx', 'juego', 'dificil']), reglasArena = () => marcaReglas = marcaReglas || cifraTexto(JSON.stringify([Fight, COMPAS, HUELLA_T, REAC, COMBINA, REMATES, FUERZA_REMATE, REGLAS_GEMA(), REGLAS_ESE(), REGLAS_RANGO(), REGLAS_PARAGON(), REGLAS_ARMAS(), REGLAS_OFICIO(), REGLAS_FAVOR(), REGLAS_CRONICA(), REGLAS_LIZA(), remateBasico, OBRAS, PODERES, CLASSES, SUMMONS, EST, ROL, DUELO, String(SUBIDO), String(ALIVIO), VENTAJA, PISTAS, RUEDA, eficacia, Object.values(ELS).map(e => e.op), itemStats, setBonus, autoStats, heroStats, heroSpells, heroUnit, golpeDeArma, REGLAS_HZ(), REGLAS_JEFE(), aNivel, montaCombate, formaArena, sitiosDe, juegaOrden, juegaSolo], (k, v) => TEXTO_SUELTO.has(k) ? undefined : typeof v === 'function' ? String(v) : v)).toString(36); // huella de las reglas con las que se jugó
const grabaLucha = (L) => ({ v: reglasArena(), s: L.s, y: L.y, r: L.r, t: L.t, w: L.w, ts: L.ts, n: L.n, d: L.m.d, l: L.m.l, x: L.x.s, b: L.x.b, h: L.x.h, p: L.x.p, g: L.g, e: L.m.ley, ...(L.m.fav ? { f: L.m.fav } : {}) }); // e: la ley de aquella semana; f: los favores de cada bando, si era de torneo
function leeLucha(o) {
  if (!o || !esTexto(o.v, 8, /^\w+$/) || !esEntero(o.s, 1, 1e9) || !esTexto(o.y, 64, ID_ARENA) || !esTexto(o.r, 64, ID_ARENA) || !esEntero(o.t, 0, 5000) || !esEntero(o.w, 0, 1) || !esEntero(o.ts, 0, 9e12) || !esEntero(o.d, 50, 200) || !esEntero(o.l, ARENA.nivel, MAXLV) || !esEntero(o.x, 0, 4294967295) || !esEntero(o.b, 0, 1) || !esEntero(o.e, 0, LEYES.length - 1) || o.f !== undefined && !(Array.isArray(o.f) && o.f.length === 2 && o.f.every(okFavores)) || !Array.isArray(o.h) || ![2, 4, 6].includes(o.h.length) || !okGuion(o.g)) return null;
  const f = o.h.length / 2; if (!o.h.every((c, i) => esTexto(c, LARGO_CARTA + 4, i < f ? /^0 0\|/ : /^- 1\|/) && deCarta(c.slice(4))) || !okSitios(o.p, o.h.length)) return null; const n = Array.isArray(o.n) ? o.n : []; return { v: o.v, s: o.s, y: o.y, r: o.r, t: o.t, w: o.w, ts: o.ts, n: [limpiaGrupo(n[0]) || 'Grupo sin nombre', limpiaGrupo(n[1]) || 'Grupo sin nombre'], m: { k: 'are', r: 0, d: o.d, l: o.l, f, ley: o.e, ...(o.f ? { fav: o.f } : {}) }, x: { i: 1, s: o.x, q: 0, b: o.b, z: 0, h: o.h.slice(), p: o.p }, g: o.g };
}
async function repite(L, respira) { const c = new Compartido(L.m, L.x, -1); c.guion = L.g; while (!c.avanza(10)) await respira(); return c.f.over && c.n === c.largo ? c.f.over.win ? 1 : 0 : -1; } // vuelve a jugar un combate sin dibujarlo: 1 si gana quien ataca, 0 si pierde, −1 si no llega al final
function reparo(L, e, quien, yo, firmas) { // ¿es de verdad un combate de esa persona contra mí, y en igualdad? Vacío si no hay nada raro; «version» si se jugó con otras reglas y ya no se puede repetir
  if (!L || L.s !== e.s || L.y !== quien || L.r !== yo || L.w !== e.w || L.m.d !== 100) return 'no coincide'; if (L.v !== reglasArena()) return 'version'; const s = semillaArena(quien, e.s, yo, L.t); if (L.x.s !== s || L.x.b !== (s >>> 3 & 1) || Math.abs(temporada(e.t) - L.t) > 1) return 'semilla'; if (L.m.fav || ![-1, 0, 1].some(k => leySemana(e.t + k * 6048e5) === L.m.ley)) return 'ley';
  if (!L.x.h.every(c => c.slice(4) === igualaCarta(c.slice(4), L.m.l))) return 'cartas'; const mias = firmaCartas(L.x.h.filter(c => c[0] === '-').map(c => c.slice(4))); if (!firmas.some(f => f === mias || f.startsWith(mias + ','))) return 'defensa'; const f = montaCombate(L.m, L.x); return sitiosDe(f, u => u.side ? null : deCasilla(L.x.p.slice(u.num * 2, u.num * 2 + 2))) === L.x.p ? '' : 'sitios';
}

// ---- Resultados ----
const losUltimos = l => { const n = [0, 0]; return l.filter(e => n[esCasa(e.r) ? 1 : 0]++ < ARENA.guarda); }; // por separado, para que los combates con la casa no borren uno que la otra persona aún no ha visto
function apuntaAtaque(a, r, gana, { s, ts, u = -1 }) { // un ataque mío ya acabado; devuelve lo que queda escrito
  const p0 = a.p, d = puntosAtaque(p0, r.p, gana, a.g + a.q < ARENA.nuevas); a.p = entre(p0 + d, ARENA.suelo, ARENA.techo); a.b = Math.max(a.b, a.p); if (gana) { a.g++; if (!vencidoHoy(a, r.id)) a.hoy[2].push(r.id); } else a.q++; const e = { s, r: r.id, n: r.n, w: gana ? 1 : 0, a: p0, b: r.p, d: a.p - p0, t: ts, u }; a.l = losUltimos([e, ...a.l]); return e;
}
const porContar = (a, fichas, yo) => fichas.flatMap(f => f.id === yo ? [] : f.l.filter(e => e.r === yo && e.s > (a.c[f.id] || 0)).map(e => ({ f, e }))).sort((x, y) => x.f.id === y.f.id ? x.e.s - y.e.s : x.e.t - y.e.t);
async function cuentaRetos(a, fichas, yo, { trae, respira, ahora = Date.now() }) { // lo que me han hecho mientras no estaba: se comprueba uno por uno. trae(id, hueco) devuelve la grabación, null si no la hay o undefined si ahora mismo no se puede leer
  const nuevos = []; for (const { f, e } of porContar(a, fichas, yo)) {
    if (e.s <= (a.c[f.id] || 0)) continue; const o = await trae(f.id, e.u); if (o === undefined) break; const L = leeLucha(o); let mal = reparo(L, e, f.id, yo, a.f); if (!mal && await repite(L, respira) !== e.w) mal = 'resultado'; if (e.s <= (a.c[f.id] || 0)) continue; a.c[f.id] = e.s; // mientras se comprobaba puede haber pasado de todo
    if (mal || e.t > ahora + 36e5 || temporada(e.t) !== a.t || e.w && a.r.some(q => q.r === f.id && q.w && diaDe(q.t) === diaDe(e.t))) continue; const p0 = a.p; a.p = entre(p0 + puntosDefensa(e.b, e.a, !e.w), ARENA.suelo, ARENA.techo); a.b = Math.max(a.b, a.p); if (e.w) a.dq++; else a.dg++; const q = { s: e.s, r: f.id, n: f.n, w: e.w, a: e.a, b: p0, d: a.p - p0, t: e.t, u: e.u }; a.r = [q, ...a.r].slice(0, ARENA.guarda); a.no++; nuevos.push(q);
  } return nuevos;
}

// ---- Recompensas: experiencia y coronas en los primeros combates del día, un cofre con la primera victoria y un premio al acabar la temporada ----
const COFRE = [1, 1, 2, 2, 2, 3], PREMIOS = [[1, [1]], [2, [2]], [3, [2, 2]], [4, [3]], [6, [3, 2]], [8, [3, 3]]], monedas = l => 200 + l * 40; // calidad del cofre y premio de temporada de cada liga: coronas y calidad de cada pieza
const guardaPieza = it => { if (G.inv.length < MAX_BOLSA) G.inv.push(it); else G.gold += Math.round(itemPrice(it) / 4); return it; };
function premiaArena(a, gana, hs, rnd = Math.random) { // después de apuntaAtaque
  const lig = ligaDe(a.p), ya = a.hoy[1]++ >= ARENA.premios, k = ya ? 0 : gana ? 1 : .25, n = hs.length, l = Math.max(...hs.map(h => h.lvl)), cofre = gana && a.hoy[2].length === 1, oro = Math.round((20 + l * 5) * k * (1 + lig * .15) * n * (cofre ? 2 : 1)), lau = gana && !ya ? ganaLaureles(LAUREL.reto + (cofre ? LAUREL.primera : 0)) : 0; G.gold += oro; if (gana) { G.wins++; cuentaSemana('a'); } const mar = ya ? 0 : marcasArena(gana, lig);
  return { oro, lau, mar, res: {}, loot: cofre ? [guardaPieza(sueltaClase(l, hs, false, 0, 4, rnd) || rollItem(l, rnd, COFRE[lig]))] : [], filas: hs.map(h => filaXp(h, xpPremio(h.lvl) * (.42 - h.lvl * .0007) * (1 + heroStats(h).sab / 500) * k)), ya };
}
function premioTemporada(a, rnd = Math.random) { const p = a.pr; if (!p) return null; const [k, q] = PREMIOS[p.l], l = nivelMax(), oro = Math.round(monedas(l) * k), lau = ganaLaureles(LAUREL.liga * (p.l + 1)), vale = VALES_LIGA[p.l]; a.pr = null; G.gold += oro; liza().v += vale; return { ...p, oro, lau, vale, loot: q.map(c => guardaPieza(rollItem(l, rnd, c))) }; }
