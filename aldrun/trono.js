// El trono: la estatua que hay en la plaza de cada campamento es la de quien va primero en la clasificación de la arena, y desde ella se le puede retar. No toca la pantalla: se prueba en Node (tests/trono.js). La figura y la ventana están en estatua.js.
// Cada semana hay un premio por vencer al rival del trono: quien va primero o, si primero vas tú, quien te pisa los talones. Los grupos de la casa que llegan tan arriba son muy fuertes, así que cada derrota peleada les cansa un poco hasta el lunes: insistir siempre sirve.
// G.tr = { id, n: quién estaba en el trono la última vez que se miró · w semana en la que cobraste por vencerle · v semanas en las que le has vencido · s, o, i: semana, rival y derrotas que le han cansado · d último día con tributo · r tributos cobrados · e [cuál de los que defienden, postura, frase] de tu estatua }
const TRONO = { laurel: 25, cansa: 16, justo: 100, rondas: 3, punto: 17, tributo: 4 }; // cansa: tanto por ciento de fuerza que pierde con cada derrota; justo: de ahí no baja; rondas: las que hay que aguantar para que cuente; punto: lo que vale en la clasificación cada 1 % de fuerza (arena.js, fuerzaCasa); tributo: laureles al día para quien está en el trono
// [nombre, movimiento, en qué momento de él se queda quieta]. El momento va de 0 a 1
const POSTURAS = [['Firme', 'idle', .2], ['En guardia', 'combat', .1], ['Victoria', 'cheer', .3], ['Desafío', 'taunt', .65], ['Arenga', 'raise', .4], ['Al ataque', 'long', .5], ['Llamada', 'summon', .3], ['Muro', 'block', .5]];
const FRASES_TRONO = ['Aquí me quedo.', 'Subid, que hay sitio. Para mirar.', 'No es suerte. Bueno, un poco sí.', 'Quien quiera el sitio, que venga a por él.', 'La paloma también es mía.', 'Gracias a quien me enseñó a perder.', 'Primero la siesta. Luego, las revanchas.', 'Se aceptan retos y bocadillos.', 'Tres contra tres y sin rencor.', 'Llegué por el camino largo.', 'Esto lo han hecho mis amigos. Yo solo poso.', 'Mañana, más.'];

const tronoNuevo = (t = Date.now()) => ({ id: '', n: '', w: 0, v: 0, s: semanaDe(t), o: '', i: 0, d: 0, r: 0, e: [0, 0, 0] });
const trono = (t = Date.now()) => pasaTrono(G.tr = G.tr || tronoNuevo(t), t);
function pasaTrono(q, t = Date.now()) { const w = semanaDe(t); if (q.s !== w) { q.s = w; q.o = ''; q.i = 0; } return q; } // el lunes, todos descansados

const campeonDe = tabla => tabla[0], rivalTrono = tabla => tabla.find(r => !r.mia); // tabla: la de clasificacion(), de arena.js
const okEstatua = e => Array.isArray(e) && esEntero(e[0], 0, 2) && esEntero(e[1], 0, POSTURAS.length - 1) && esEntero(e[2], 0, FRASES_TRONO.length - 1) ? [e[0], e[1], e[2]] : [0, 0, 0];
function estatuaDe(r) { // cómo posa: cada persona elige lo suyo; los de la casa, siempre lo mismo
  const e = r.mia ? trono().e : r.casa ? [0, 1 + cifraTexto(r.n) % (POSTURAS.length - 1), 0] : okEstatua(r.e), h = r.hs[Math.min(e[0], r.hs.length - 1)]; return { h, pos: e[1], lema: r.casa ? r.lema : FRASES_TRONO[e[2]] };
}
function comoLlega(r, q = trono()) { // el mismo rival con el cansancio de la semana. Vale menos puntos en la misma medida en que es más débil
  if (!r || !r.casa || !q.i || q.o !== r.id) return r; const k = Math.max(Math.min(r.k, TRONO.justo), r.k - TRONO.cansa * q.i); return { ...r, k, p: Math.max(ARENA.suelo, r.p - (r.k - k) * TRONO.punto), cansado: r.k - k };
}
const tronoVencido = (q = trono(), t = Date.now()) => q.w === semanaDe(t);
function apuntaTrono(era, gana, rondas, t = Date.now()) { // después de cada reto normal. era: si el rival era el del trono antes de mover los puntos. Devuelve los laureles si toca premio
  if (!era) return null; const q = trono(t); if (gana) { q.o = ''; q.i = 0; if (tronoVencido(q, t)) return null; q.w = semanaDe(t); q.v++; return { lau: ganaLaureles(TRONO.laurel, cumbre(t)) }; }
  if (era.casa && era.k > TRONO.justo && rondas >= TRONO.rondas) { if (q.o !== era.id) { q.o = era.id; q.i = 0; } if (comoLlega(era, q).k > TRONO.justo) { q.i++; return { cansa: comoLlega(era, q).k }; } } return null;
}
function miraTrono(tabla, t = Date.now()) { // quién hay ahora y si ha cambiado desde la última vez: { que: 'mio' (acabas de llegar), 'cae' (te lo han quitado), 'otro' }, o null
  const q = trono(t), c = campeonDe(tabla), id = c.mia ? 'yo' : c.id, antes = q.id, n = q.n; if (antes === id) { q.n = c.n; return null; } q.id = id; q.n = c.n; return antes ? { que: c.mia ? 'mio' : antes === 'yo' ? 'cae' : 'otro', c, antes: n } : c.mia ? { que: 'mio', c, antes: '' } : null;
}
const hayTributo = (tabla, t = Date.now()) => !!campeonDe(tabla).mia && trono(t).d !== diaDe(t);
function cobraTributo(tabla, t = Date.now()) { // una vez al día, mientras la estatua sea la tuya
  if (!hayTributo(tabla, t)) return null; const q = trono(t), oro = Math.round(monedas(nivelMax()) * .5); q.d = diaDe(t); q.r++; G.gold += oro; return { oro, lau: ganaLaureles(TRONO.tributo, cumbre(t)), res: {}, loot: [], filas: [] };
}
function poneEstatua(i, v) { const e = trono().e.slice(); e[i] = v; if (okEstatua(e).join() !== e.join()) return false; G.tr.e = e; return true; } // i: 0, quién posa; 1, postura; 2, frase

function validaTrono(o, t = Date.now()) {
  if (!o || typeof o !== 'object') return null; const q = tronoNuevo(t), n = (v, m) => esEntero(v, 0, m) ? v : 0; if (esTexto(o.id, 64, ID_ARENA)) { q.id = o.id; q.n = limpiaGrupo(o.n); } q.w = n(o.w, 1e5); q.v = n(o.v, 1e5); q.d = n(o.d, 1e6); q.r = n(o.r, 1e6); q.e = okEstatua(o.e); if (esEntero(o.s, 0, 1e5) && esTexto(o.o, 64, ID_ARENA)) { q.s = o.s; q.o = o.o; q.i = n(o.i, 20); } return pasaTrono(q, t);
}
