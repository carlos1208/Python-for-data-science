// La armadura de duelo: lo que cada héroe se pone solo para luchar contra otras personas. No toca la pantalla: se prueba en Node (tests/liza.js). La ventana está en armero.js.
// Cada héroe tiene una percha con ocho huecos. No ocupa bolsa ni sustituye a lo que lleve puesto: se la pone sola en la arena, en el torneo y en los duelos en directo, y contra los monstruos no hace nada.
// Cada pieza tiene un estilo y un grado, de 0 a 9. El estilo se cambia cuando se quiera y sin pagar, para prepararse según a quién se vaya a retar; el grado se sube con marcas de duelo, y hasta dónde depende de la mejor liga a la que se haya llegado.
// Dos caminos: las marcas salen de la arena, del torneo y de los duelos, y los vales (una pieza o un grado, sin marcas) de ganar en los cruces de las tierras lejanas, de acabar invicto un torneo y de la liga de cada temporada.
// h.du = { casco: [estilo, grado], … } · G.li = { m marcas, t las ganadas desde siempre, v vales, l mejor liga, w semana, c cruces ganados esta semana, r los ganados desde siempre, d duelos en directo premiados [día, cuántos] }
const LIZA = { nivel: 20, pieza: 120, grado: 25, tope: 9, gana: 10, liga: 2, cae: 3, cruce: 20, cruces: 5, torneo: 4, vivo: 8, vivos: 5 }, TOPE_LIZA = [3, 4, 5, 7, 8, 9], VALES_LIGA = [0, 1, 1, 2, 2, 3]; // VALES_LIGA: los que trae el premio de temporada; liga: marcas de más por cada liga; cruces: los que hay que ganar en una semana para llevarse un vale; TOPE_LIZA: hasta qué grado se sube con cada liga
const PIEZAS_LIZA = { arma: ['Empuñadura Jurada', 'sword-hilt'], casco: ['Celada de Liza', 'barbute'], capa: ['Capa del Desafío', 'cape-armor'], amuleto: ['Medalla del Retador', 'medal'], anillo: ['Sello de Campeón', 'big-diamond-ring'], cinto: ['Faja de Combate', 'belt-armor'], botas: ['Botas de Arena', 'metal-boot'], reliquia: ['Guante Arrojado', 'gauntlet'] };
const vistoLiza = (u, w) => u.mem['l' + w.id], ESTILOS_LIZA = [ // por estilo: por, lo que da cada pieza (en tanto por ciento: de salida y por grado; medido con la IA para que los tres valgan parecido), y lo que se añade con cuatro
  { n: 'Acometida', ico: 'crossed-swords', pal: 'f', c: '#ff8a6a', por: [1.2, .12], d: n => `Hace un ${n} % más de daño.`, da: n => ({ dano: f => f.duelo ? n : 0 }),
    cuatro: tes('Primera sangre', 'crossed-swords', 'El primer golpe a cada rival hace un 20 % más de daño.', { dano: (f, u, c) => f.duelo && c.w && !vistoLiza(u, c.w) ? 20 : 0, golpe(f, u, c) { if (f.duelo && c.w && c.w.side !== u.side) u.mem['l' + c.w.id] = 1; } }) },
  { n: 'Guardia', ico: 'round-shield', pal: 'a', c: '#7cc4ff', por: [.8, .08], d: n => `Recibe un ${n} % menos de daño.`, da: n => ({ recibe: f => f.duelo ? n : 0 }),
    cuatro: tes('De aquí no paso', 'round-shield', 'La primera vez que baja de media vida gana un escudo del 14 % de su vida.', { herido(f, u) { if (!f.duelo || u.mem.l_gua || u.hp <= 0 || u.hp > u.mhp / 2) return; u.mem.l_gua = 1; f.shield(u, u.mhp * .14, 3, null); f.texto(u, 'De aquí no paso', '#7cc4ff'); } }) },
  { n: 'Maña', ico: 'feather', pal: 'vida', c: '#8fe08a', por: [1.6, .16], d: n => `Sus curas y sus escudos son un ${n} % más fuertes.`, da: n => ({ cura: f => f.duelo ? n : 0, escudo: f => f.duelo ? n : 0 }),
    cuatro: tes('Juego de pies', 'feather', 'Cada 2 rondas se quita un mal, recupera un 4 % de su vida y anda 1 casilla más.', { turno(f, u) { if (!f.duelo || f.round % 2 || !unaVez(u, 'l_man', f.round)) return; f.limpia(u, 1); if (u.hp < u.mhp) f.heal(u, u.mhp * .04, null, { sec: 1 }); u.pm += 1; } }) },
];

// ---- La percha de un héroe ----
const okLiza = z => Array.isArray(z) && esEntero(z[0], 0, ESTILOS_LIZA.length - 1) && esEntero(z[1], 0, LIZA.tope), okPercha = o => { const d = {}; if (o && typeof o === 'object') for (const s in SLOTS) if (Object.hasOwn(o, s) && okLiza(o[s])) d[s] = [o[s][0], o[s][1]]; return Object.keys(d).length ? d : null; };
const pctLiza = (c, k) => ESTILOS_LIZA[c].por[0] + ESTILOS_LIZA[c].por[1] * k, redondo1 = n => Math.round(n * 10) / 10;
function resumenLiza(h) { // por estilo: cuántas piezas y cuánto suman
  const r = ESTILOS_LIZA.map(() => [0, 0]); for (const s in h.du || {}) { const [c, k] = h.du[s]; r[c][0]++; r[c][1] += pctLiza(c, k); } return r.map(([n, p]) => [n, redondo1(p)]);
}
const poderesLiza = h => h.du ? resumenLiza(h).flatMap(([n, p], c) => [n && ESTILOS_LIZA[c].da(p), n > 3 && ESTILOS_LIZA[c].cuatro].filter(Boolean)) : [];
const ES_LIZA = /^(?=.*\d)(?:[a-c]\d|--){8}$/, cartaLiza = h => h.du ? Object.keys(SLOTS).map(s => h.du[s] ? 'abc'[h.du[s][0]] + h.du[s][1] : '--').join('') : '', leeLiza = t => okPercha(Object.fromEntries(Object.keys(SLOTS).map((s, i) => [s, ['abc'.indexOf(t[i * 2]), +t[i * 2 + 1]]]))); // en una carta, dos letras por hueco
const estiloLiza = h => { const r = resumenLiza(h), i = r.reduce((a, q, c) => q[0] > r[a][0] ? c : a, 0); return r[i][0] > 3 ? i : -1; }, galonLiza = h => entre(Math.floor(Object.values(h.du || {}).reduce((a, z) => a + z[1] + 1, 0) / 16), 0, 5); // el pendón que lleva a la espalda en los duelos: su color y cuántos galones tiene

// ---- Marcas y vales ----
const lizaNueva = t => ({ m: 0, t: 0, v: 0, l: 0, w: semanaDe(t), c: 0, r: 0, d: [diaDe(t), 0] });
function liza(t = Date.now()) { const z = G.li = G.li || lizaNueva(t), w = semanaDe(t), d = diaDe(t); if (z.w !== w) { z.w = w; z.c = 0; } if (z.d[0] !== d) z.d = [d, 0]; if (G.ar) z.l = Math.max(z.l, ligaDe(G.ar.b), entre((G.lg && G.lg.c || {}).lig | 0, 0, LIGAS.length - 1)); return z; }
const ganaMarcas = (n, t) => { const z = liza(t); z.m += n; z.t += n; return n; }, hayLiza = () => nivelMax() >= LIZA.nivel, topeLiza = () => TOPE_LIZA[liza().l], ligaPara = k => TOPE_LIZA.findIndex(t => t >= k), costeGrado = k => LIZA.grado * (k + 1);
const marcasArena = (gana, lig) => ganaMarcas(gana ? LIZA.gana + LIZA.liga * lig : LIZA.cae), marcasVivo = () => { const z = liza(); return z.d[1] < LIZA.vivos ? (z.d[1]++, ganaMarcas(LIZA.vivo)) : 0; };
function ganaCruce(m, t = Date.now()) { // vencer a quien espera en un cruce. Cada cruce cuenta una vez al día; los cinco primeros de la semana traen un vale
  if (!m || medidoHoy(m, t)) return null; tierras(t).s[m] = diaDe(t); const z = liza(t); z.c++; z.r++; const vale = z.c === LIZA.cruces ? 1 : 0; z.v += vale; return { mar: ganaMarcas(LIZA.cruce, t), c: z.c, vale };
}
const medidoHoy = (m, t) => tierras().s[m] === diaDe(t);
const puedePieza = (h, s) => { const z = liza(); return h.du && h.du[s] ? '' : z.v ? 'vale' : z.m >= LIZA.pieza ? 'marcas' : ''; };
function compraLiza(h, s, c) { // una pieza nueva para un hueco. Primero se gastan los vales
  const con = SLOTS[s] && ESTILOS_LIZA[c] && puedePieza(h, s); if (!con) return false; const z = liza(); if (con === 'vale') z.v--; else z.m -= LIZA.pieza; h.du = { ...h.du, [s]: [c, 0] }; suma('liz'); return true;
}
const faltaGrado = (h, s) => { const q = h.du && h.du[s], z = liza(); return !q ? 'pieza' : q[1] >= LIZA.tope ? 'tope' : q[1] >= topeLiza() ? 'liga' : z.m < costeGrado(q[1]) ? 'marcas' : ''; };
function subeLiza(h, s, vale = 0) { const f = faltaGrado(h, s), z = liza(); if (f && !(vale && f === 'marcas') || vale && !z.v) return false; const q = h.du[s]; if (vale) z.v--; else z.m -= costeGrado(q[1]); h.du = { ...h.du, [s]: [q[0], q[1] + 1] }; suma('grd'); return true; }
function cambiaEstilo(h, c, s) { if (!h.du || !ESTILOS_LIZA[c]) return false; const l = s ? [s] : Object.keys(h.du); let n = 0; h.du = { ...h.du }; for (const q of l) if (h.du[q] && h.du[q][0] !== c) { h.du[q] = [c, h.du[q][1]]; n++; } return !!n; } // sin hueco, todas las que tenga
const consejoLiza = h => { const e = sendaDe(h), r = e && e.rol; return r === 'tanque' ? [1, 0] : r === 'sanador' ? [2, 1] : r === 'apoyo' ? [2, 0] : [0, 1]; }, repartoLiza = h => { const [a, b] = consejoLiza(h), l = Object.keys(h.du || {}), m = l.length > 7 ? 4 : l.length; h.du = Object.fromEntries(l.map((s, i) => [s, [i < m ? a : b, h.du[s][1]]])); return l.length > 0; }; // lo que mejor le va según su papel: con las ocho, cuatro y cuatro, para llevarse las dos ventajas
function validaLi(o) {
  if (!o || typeof o !== 'object') return null; const n = (v, m, d = 0) => esEntero(v, 0, m) ? v : d, z = lizaNueva(0); z.m = n(o.m, 1e6); z.t = Math.max(z.m, n(o.t, 1e7)); z.v = n(o.v, 99); z.l = n(o.l, LIGAS.length - 1); z.w = n(o.w, 1e5); z.c = n(o.c, 999); z.r = n(o.r, 1e6); z.d = Array.isArray(o.d) ? [n(o.d[0], 1e6), n(o.d[1], 99)] : z.d; return z;
}
const REGLAS_LIZA = () => [LIZA.tope, String(poderesLiza), String(resumenLiza), ESTILOS_LIZA.map(e => [e.por, String(e.da), e.cuatro])];
