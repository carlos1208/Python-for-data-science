// La cumbre: lo que queda por hacer cuando ya no se sube de nivel. El torneo de la arena, los laureles que se ganan en ella y el cofre de la semana. No toca la pantalla: se prueba en Node (tests/cumbre.js). Las ventanas están en gloria.js.
// Torneo: doce victorias o tres caídas. Todos llevan el mismo equipo, como en el resto de la arena; lo que os hace más fuertes son los favores que se eligen entre combate y combate, y los rivales también traen los suyos.
// G.cum = { l laureles, tot los ganados desde siempre, t torneo en marcha o null, x mejor torneo, c torneos acabados, d los de doce victorias, g combates de torneo ganados, hoy [día, torneos premiados, duelos premiados], sem { w semana, a arena, m guaridas, z caza }, ant la semana pasada, si queda su cofre por abrir, co cofres abiertos, h honores comprados }
const TORNEO = { gana: 12, cae: 3, premiados: 2, fuerza: 80, paso: 5.5, nivel: 20 }; // fuerza: la de los primeros rivales, en tanto por ciento; paso: lo que crece con cada victoria. premiados: los que dan recompensa entera cada día
const cumNueva = (t = Date.now()) => ({ l: 0, tot: 0, t: null, x: 0, c: 0, d: 0, g: 0, hoy: [diaDe(t), 0, 0], sem: { w: semanaDe(t), a: 0, m: 0, z: 0 }, ant: null, co: 0, h: [] });
const cumbre = (t = Date.now()) => pasaCumbre(G.cum = G.cum || cumNueva(t), t), ganaLaureles = (n, c = cumbre()) => { c.l += n; c.tot += n; return n; };

const LAUREL = { reto: 3, primera: 5, duelo: 3, duelos: 5, liga: 15 }, laurelDuelo = () => { const c = cumbre(); cuentaSemana('a'); return c.hoy[2] < LAUREL.duelos ? (c.hoy[2]++, ganaLaureles(LAUREL.duelo, c)) : 0; }; // duelos: los que dan laureles cada día; liga: por cada liga alcanzada en la temporada

// ---- Torneo. t: { s semilla, w victorias, q caídas, v favores, o los que se ofrecen, m por qué ('g' al ganar, 'c' para cambiar uno al caer), n veces que se han ofrecido, k si da la recompensa entera } ----
const azarTorneo = (t, k) => rng32((t.s ^ k * 40503) >>> 0), vaTorneo = () => cumbre().t, luchaTorneo = t => t.w + t.q;
function empiezaTorneo(s = Math.random() * 4294967296 >>> 0) { const c = cumbre(); if (c.t) return c.t; const k = c.hoy[1] < TORNEO.premiados ? 1 : 0; if (k) c.hoy[1]++; c.t = { s, w: 0, q: 0, v: '', o: '', m: '', n: 0, k }; return ofreceEn(c.t, 'g'); }
function ofreceEn(t, m) { t.m = m; t.o = ofreceFavores(t.v, azarTorneo(t, 700 + t.n++)); return t; }
function eligeFavor(i, fuera = '') { // fuera: el que se deja, si es para cambiar uno
  const t = vaTorneo(); if (!t || !t.o[i]) return false; let v = t.v; if (t.m === 'c') { const j = v.lastIndexOf(fuera); if (!fuera || j < 0) return false; v = v.slice(0, j) + v.slice(j + 1); } if (!okFavores(v + t.o[i])) return false; t.v = v + t.o[i]; t.o = t.m = ''; return true;
}
const pasaFavor = () => { const t = vaTorneo(); if (!t || t.m !== 'c') return false; t.o = t.m = ''; return true; };
const fuerzaTorneo = w => Math.round(TORNEO.fuerza + w * TORNEO.paso);
function rivalTorneo(fichas = [], t = vaTorneo(), temp = temporada()) { // el siguiente. Uno de cada tres es el grupo de otra persona, si lo hay; los demás son de la casa, de menos a más nombre
  const n = luchaTorneo(t), r = azarTorneo(t, 31 + n), gente = fichas.filter(f => !f.casa && f.cartas && f.cartas.length), casa = rivalesCasa(temp), i = entre(Math.round(t.w / (TORNEO.gana - 1) * (casa.length - 7) + r() * 6), 0, casa.length - 1), q = n % 3 === 1 && gente.length ? gente[r() * gente.length | 0] : casa[i];
  let fav = ''; for (let k = 0; k < Math.floor((t.w + 1) / 3); k++) fav += ofreceFavores(fav, r, 1); return { ...q, k: fuerzaTorneo(t.w), fav };
}
const PAGA_TORNEO = [2, 4, 7, 10, 14, 18, 23, 28, 34, 41, 49, 58, 75]; // laureles según las victorias
function apuntaTorneo(gana) { // después de cada combate. Devuelve el final si era el último
  const c = cumbre(), t = c.t; if (!t) return null; if (gana) { t.w++; c.g++; G.wins++; cuentaSemana('a'); } else t.q++; c.x = Math.max(c.x, t.w); if (t.w >= TORNEO.gana || t.q >= TORNEO.cae) return cierraTorneo(); if (gana) ofreceEn(t, 'g'); else if (t.v) ofreceEn(t, 'c'); return null;
}
function cierraTorneo(rnd = Math.random) { // recompensas: laureles siempre; el resto, en los premiados del día
  const c = cumbre(), t = c.t; if (!t) return null; c.t = null; c.c++; if (t.w >= TORNEO.gana) c.d++; const w = t.w, hs = grupo(), l = nivelMax(), k = t.k ? 1 : 0, lau = ganaLaureles(Math.max(1, Math.round(PAGA_TORNEO[w] * (k ? 1 : .25))), c), oro = Math.round((30 + l * 8) * w * k); G.gold += oro; const mar = k ? ganaMarcas(LIZA.torneo * w) : 0, vale = k && w >= TORNEO.gana ? 1 : 0; liza().v += vale;
  const loot = []; if (k && w >= 3) loot.push(rollItem(l, rnd, w >= 6 ? 3 : 2)); if (k && w >= 6) { const p = piezaClase(l, hs, rnd, 1); if (p) loot.unshift(p); } if (k && w >= TORNEO.gana) { const p = piezaClase(l, hs, rnd, 1); if (p) loot.unshift(p); } for (const it of loot) guardaPieza(conArma(it, hs));
  return { w, q: t.q, v: t.v, lau, mar, vale, oro, res: {}, loot, doce: w >= TORNEO.gana, filas: k && w ? hs.map(h => filaXp(h, xpPremio(h.lvl) * (.16 - h.lvl * .0003) * w * (1 + heroStats(h).sab / 500))) : [], entero: k };
}

// ---- Cofre de la semana: nueve casillas en tres filas. Cada una que se llena es una cosa más entre las que elegir el lunes siguiente, pero solo se elige una ----
const COFRE_DESDE = 100, CASILLAS = { a: { n: 'Arena', d: 'Combates ganados en la arena: retos, torneo y duelos', ico: 'arena', de: [3, 8, 16] }, m: { n: 'Guaridas', d: 'Jefes de mazmorra y guardianes del Infierno vencidos', ico: 'mazmorra', de: [1, 3, 6] }, z: { n: 'Caza', d: 'Grupos de monstruos vencidos, también en el Infierno', ico: 'duelo', de: [12, 30, 60] } };
const gradosDe = (k, n) => CASILLAS[k].de.filter(v => n >= v).length, llenas = s => Object.keys(CASILLAS).reduce((a, k) => a + gradosDe(k, s[k]), 0), hayCofre = () => nivelMax() >= COFRE_DESDE;
function cuentaSemana(k, n = 1) { if (!hayCofre()) return; const s = cumbre().sem; s[k] = Math.min(9999, s[k] + n); }
function pasaCumbre(c, t = Date.now()) { // cambio de día y de semana. Si nadie abre un cofre, espera; pero no se juntan dos: queda el mejor
  const d = diaDe(t), w = semanaDe(t); if (c.hoy[0] !== d) c.hoy = [d, 0, 0]; if (c.sem.w !== w) { if (c.sem.w < w && llenas(c.sem) && (!c.ant || llenas(c.sem) >= llenas(c.ant))) c.ant = { ...c.sem }; c.sem = { w, a: 0, m: 0, z: 0 }; } return c;
}
const LAUREL_COFRE = n => 10 + n * 6;
function opcionesCofre(s = cumbre().ant) { // siempre las mismas para la misma semana: volver a abrir la ventana no cambia nada
  if (!s) return []; const o = [], l = nivelMax(), hs = grupo(), r = Math.max(0, Math.min(9, Math.floor((l + 2) / 20) - 1)), els = hs.map(h => (sendaDe(h) || { el: CLS[h.cls].els[0] }).el), azar = k => rng32(s.w * 7919 + k * 131 + 17), esta = p => o.some(q => q.it && itemName(q.it) === itemName(p)), otra = (k, saca) => { let p = null; for (let i = 0; i < 9; i++) { p = saca(azar(k + i * 40)); if (!p || !esta(p)) break; } return p; }, deJefe = k => { const p = otra(k + 11, z => piezaJefe(r, k, els, z)); if (esta(p)) p.s = sitiosJefe(r).find(s => !esta({ ...p, s })) || p.s; return p; }; // que no salgan dos con el mismo nombre. Las de jefe son primero las que faltan, y si quedan menos de tres se pasa a otra de las cuatro
  for (let k = 0; k < gradosDe('a', s.a); k++) { const p = otra(k + 1, z => piezaClase(l, hs, z, 1)); if (p) o.push({ k: 'a', g: k, it: conArma(p, hs) }); }
  for (let k = 0; k < gradosDe('m', s.m); k++) o.push({ k: 'm', g: k, it: conArma(deJefe(k), hs) });
  for (let k = 0; k < gradosDe('z', s.z); k++) { const rr = azar(k + 21), res = {}; for (let i = 0; i <= k + 1; i++) { const g = gemaDe(Object.keys(GEMAS)[rr() * Object.keys(GEMAS).length | 0], entre(nivelTalla(r) + (k > 1 ? 1 : 0), 1, r + 1)); res[g] = (res[g] || 0) + 1; } o.push({ k: 'z', g: k, res, ch: Math.round((40 + l) * (k + 1)) }); }
  o.push({ k: 'l', lau: LAUREL_COFRE(llenas(s)) }); return o;
}
function abreCofre(i) { // cobra una de las opciones y las demás se pierden
  const c = cumbre(), q = opcionesCofre(c.ant)[i]; if (!q) return null; c.ant = null; c.co++; const p = { lau: 0, oro: 0, res: {}, ch: 0, loot: [], filas: [] }; if (q.it) p.loot.push(guardaPieza(q.it)); if (q.k === 'm') { const r = jefeDePieza(q.it.t), J = jefG(); J.c[r] = (J.c[r] || 0) | 1 << sitiosJefe(r).indexOf(q.it.s); } if (q.res) { for (const k in q.res) G.res[k] = (G.res[k] || 0) + q.res[k]; p.res = q.res; p.ch = q.ch; G.ch = (G.ch | 0) + q.ch; } if (q.lau) p.lau = ganaLaureles(q.lau, c); return p;
}

// ---- Honores: en lo que se gastan los laureles. No dan ninguna ventaja: son para que se vea por dónde habéis pasado ----
// [tipo, nombre, laureles, texto, color, requisito: [texto, función]]. halo: aro de luz bajo los pies; hue: huella que se deja al andar. La letra es la que viaja en el aspecto (partida.js)
const HONORES = {
  ha: ['halo', 'Halo de ascuas', 60, 'Brasas que dan vueltas a tus pies.', '#ff7a2e'], hb: ['halo', 'Halo de escarcha', 60, 'Un copo de luz que nunca se derrite.', '#a6e8ff'], hc: ['halo', 'Halo de hojas', 60, 'Hojas que te siguen aunque no haya viento.', '#8ee05a'],
  hd: ['halo', 'Halo de tormenta', 110, 'Chispas a ras de suelo.', '#8fb4ff'], he: ['halo', 'Halo de penumbra', 110, 'La luz se aparta un poco a tu paso.', '#a86bff'], hf: ['halo', 'Halo de estrellas', 160, 'Un trozo de cielo para llevar puesto.', '#fff0b0'],
  hg: ['halo', 'Halo de laureles', 220, 'Solo para quien ha llegado lejos en un torneo.', '#ffcf5c', ['Llega a 9 victorias en un torneo', () => cumbre().x >= 9]], hh: ['halo', 'Halo del campeón', 320, 'Doce de doce. No hace falta decir nada más.', '#ff86d0', ['Gana un torneo entero, con 12 victorias', () => cumbre().d > 0]], hi: ['halo', 'Halo del abismo', 260, 'Lo que sube del fondo cuando alguien vuelve.', '#ff4a24', ['Llega al piso 25 del Infierno', () => (G.inf || {}).x >= 25]],
  pa: ['hue', 'Huellas de fuego', 40, 'Por donde pisas queda el suelo encendido.', '#ff7a2e'], pb: ['hue', 'Huellas de hielo', 40, 'Pisadas que se quedan blancas.', '#c4f0ff'], pc: ['hue', 'Huellas de musgo', 40, 'Allá donde pisas, brota algo.', '#7ee05a'],
  pd: ['hue', 'Huellas de sombra', 80, 'Alguien camina a tu lado.', '#8a4ae0'], pe: ['hue', 'Huellas de oro', 140, 'Para que sepan por dónde ha pasado quien gana.', '#ffd23f', ['Gana 50 combates de torneo', () => cumbre().g >= 50]],
};
const honoresDe = k => Object.keys(HONORES).filter(i => HONORES[i][0] === k), tieneHonor = i => cumbre().h.includes(i), puedeHonor = i => { const H = HONORES[i], c = cumbre(); return !!H && !c.h.includes(i) && c.l >= H[2] && (!H[5] || H[5][1]()); };
function compraHonor(i) { if (!puedeHonor(i)) return false; const c = cumbre(); c.l -= HONORES[i][2]; c.h.push(i); return true; }
function poneHonor(h, i) { const H = HONORES[i]; if (!H || !tieneHonor(i)) return false; h.ves = h.ves || {}; if (h.ves[H[0]] === i[1]) delete h.ves[H[0]]; else h.ves[H[0]] = i[1]; return true; } // tocarlo otra vez lo quita
const ES_LETRA_HONOR = { halo: /^[a-i]$/, hue: /^[a-e]$/ };

// ---- Guardado ----
function validaCum(o, t = Date.now()) {
  if (!o || typeof o !== 'object') return null; const c = cumNueva(t), n = (v, m = 1e6) => Math.floor(entre(aNum(v), 0, m)), sem = s => s && typeof s === 'object' && esEntero(s.w, 0, 1e5) ? { w: s.w, a: n(s.a, 9999), m: n(s.m, 9999), z: n(s.z, 9999) } : null;
  for (const k of ['l', 'tot', 'c', 'd', 'g', 'co']) c[k] = n(o[k]); c.x = n(o.x, TORNEO.gana); if (Array.isArray(o.hoy)) c.hoy = [n(o.hoy[0]), n(o.hoy[1], 99), n(o.hoy[2], 99)]; c.sem = sem(o.sem) || c.sem; c.ant = sem(o.ant); if (c.ant && !llenas(c.ant)) c.ant = null; c.h = Array.isArray(o.h) ? [...new Set(o.h.filter(i => typeof i === 'string' && Object.hasOwn(HONORES, i)))] : [];
  const T = o.t; if (T && typeof T === 'object' && esEntero(T.s, 0, 4294967295) && esEntero(T.w, 0, TORNEO.gana - 1) && esEntero(T.q, 0, TORNEO.cae - 1) && okFavores(T.v)) { c.t = { s: T.s, w: T.w, q: T.q, v: T.v, o: okFavores(T.o) && T.o.length <= 3 && /^[gc]$/.test(T.m) ? T.o : '', m: '', n: n(T.n, 99), k: T.k ? 1 : 0 }; if (c.t.o) c.t.m = T.m; } return c;
}
