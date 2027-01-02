// Partida: estado guardado, mundo, botín, misiones, crónica y mazmorras. Se juega con un héroe: los demás esperan con lo suyo guardado (vidas.js). Las reglas del combate y del botín admiten varios, porque en compañía se lucha con los de otras personas.
// No toca la pantalla: se puede probar en Node (tests/progreso.js).
const CLAVE = 'aldrun-save-1', MAX_BOLSA = 200, MAX_HEROES = 12;
let G = null; // la partida en curso

const partidaNueva = () => ({
  v: 2, ts: 0, heroes: [], party: [], inv: [], asp: TIERS.map(() => 0), res: {}, ch: 0, gold: 80, r: 0, mx: 1, my: 1, x: 8, y: 10,
  kills: {}, claimed: {}, wins: 0, visto: { mano: 1 }, maz: {}, opt: { snd: 1, mus: 1, spd: 1, gfx: 0, log: 1 },
});

// ---- Validación: todo lo que venga de fuera (otra versión, la nube, un código pegado) pasa por aquí ----
const aNum = (v, d = 0) => Number.isFinite(+v) ? +v : d, entre = (v, a, b) => Math.max(a, Math.min(b, v));
const aColor = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const conEsencia = (it, z) => { if (it) { const q = okEsencia(z, it); if (q) it.z = q; } return it; }, okObjeto = i => conEsencia(okPieza(i), i && i.z), okPieza = i => i && especial(i) ? especial(i).ok(i) : i && TIERS[i.t] && SLOTS[i.s] && (i.e === 'x' || ELS[i.e]) && QUAL[+i.q] && (+i.q !== UNICO || +i.t) && (+i.q !== ANCESTRAL || hayAncestral({ t: +i.t, s: i.s, j: okCima(i) })) ? { t: +i.t, s: i.s, e: i.e, q: +i.q, ...(i.s === 'arma' && +i.q < UNICO && Object.hasOwn(ARMAS, i.w) ? { w: i.w } : {}), ...(+i.q === ANCESTRAL ? { k: entre(aNum(i.k) | 0, 0, MAX_TEMPLE), ...(okCima(i) === undefined ? {} : { j: i.j }) } : {}) } : null; // del conjunto del Novato no hay objetos únicos
// ---- Aspecto: lo que se ve puesto. Casco, capa, botas y arma salen de su pieza; la ropa, la estela de los poderes, el adorno de espalda y el aura, de llevar 3, 4, 6 u 8 piezas del mismo conjunto ----
// h.ves guarda lo elegido en el vestidor: por parte, de qué conjunto es el aspecto (0, el de la clase; −1, nada; sin poner, lo que se lleve). Solo cambia lo que se ve.
const PARTES = { casco: { n: 'Casco' }, capa: { n: 'Capa' }, ropa: { n: 'Ropa', min: 3 }, botas: { n: 'Botas' }, arma: { n: 'Arma' }, espalda: { n: 'Espalda', min: 6 }, aura: { n: 'Aura', min: 8 }, estela: { n: 'Estela', min: 4 } }, CARAS = 5;
const cuantasDe = m => { let n = 0; for (; m; m >>= 1) n += m & 1; return n; }, tieneAspecto = (g, k, t) => t < 1 || (PARTES[k].min ? cuantasDe(g.asp[t]) >= PARTES[k].min : !!(g.asp[t] >> Object.keys(SLOTS).indexOf(k) & 1));
function okVestido(v) { const o = {}; if (v && typeof v === 'object') { for (const k in PARTES) if (Number.isInteger(v[k]) && v[k] >= -1 && v[k] < TIERS.length) o[k] = v[k]; if (Number.isInteger(v.cara) && v.cara > 0 && v.cara < CARAS) o.cara = v.cara; if (v.tono) o.tono = 1; if (v.traje) o.traje = 1; for (const k in ES_LETRA_HONOR) if (typeof v[k] === 'string' && ES_LETRA_HONOR[k].test(v[k])) o[k] = v[k]; } return o; }
function llevaPuesto(h) { // de qué conjunto es cada parte según el equipo
  const eq = h.eq || {}, n = {}; for (const s in eq) if (eq[s]) n[eq[s].t] = (n[eq[s].t] || 0) + 1; const mas = m => { let r = 0; for (const t in n) if (n[t] >= m && (!r || n[t] > n[r] || n[t] === n[r] && +t > r)) r = +t; return r; }; return Object.fromEntries(Object.entries(PARTES).map(([k, p]) => [k, p.min ? mas(p.min) : eq[k] ? eq[k].t : 0]));
}
// Diez letras: las siete partes que se visten, la cara, la calidad del arma y cómo se viste (c, armadura de su clase; p, con su color entero; d y q, lo mismo con el traje del conjunto); con estela, una más. Quien llega en una carta trae las suyas en h.asp
const letraDe = v => 'cpdq'[(v.tono ? 1 : 0) + (v.traje ? 2 : 0)];
function aspectoDe(h) { if (typeof h.asp === 'string') return h.asp; const v = h.ves || {}, l = llevaPuesto(h); const s = Object.keys(PARTES).map(k => { const t = v[k] ?? l[k]; return t < 0 ? 'x' : t ? t.toString(36) : '-'; }); return s.slice(0, 7).join('') + (v.cara || 0) + (h.eq && h.eq.arma ? Math.min(UNICO, h.eq.arma.q) : 0) + letraDe(v) + (/[^x-]/.test(s[7]) ? s[7] : '') + (v.halo || v.hue ? '!' + (v.halo || '-') + (v.hue || '-') : ''); }
const ES_ASPECTO = /^[1-9a-kx-]{7}[0-4][0-4][cpdq][1-9a-k]?(?:![a-i-][a-e-])?$/, leeAspecto = S => { const [s, hon = ''] = S.split('!'), o = {}; Object.keys(PARTES).forEach((k, i) => { const c = s[i < 7 ? i : i + 3]; o[k] = !c || c === '-' ? 0 : c === 'x' ? -1 : parseInt(c, 36); }); return Object.assign(o, { cara: +s[7] || 0, q: +s[8] || 0, propio: s[9] === 'p' || s[9] === 'q', traje: s[9] === 'd' || s[9] === 'q', halo: hon[0] && hon[0] !== '-' ? hon[0] : '', hue: hon[1] && hon[1] !== '-' ? hon[1] : '' }); };
function apuntaAspectos(g) { // recuerda todo lo que se ha tenido alguna vez con cualquier héroe, para el vestidor; devuelve los conjuntos que acaban de abrir una parte nueva
  const nuevos = [], hs = Object.keys(SLOTS), mira = x => { if (!x || !x.t) return; const a = g.asp[x.t], b = a | 1 << hs.indexOf(x.s); if (a === b) return; g.asp[x.t] = b; for (const k in PARTES) if (PARTES[k].min && cuantasDe(a) < PARTES[k].min && cuantasDe(b) >= PARTES[k].min) nuevos.push([k, x.t]); }; g.inv.forEach(mira); for (const h of g.heroes) for (const s in h.eq) mira(h.eq[s]); return nuevos;
}
function validaHeroe(h) {
  const n = newHero(String(h.name || 'Héroe').slice(0, 16), h.cls, aColor(h.col, CLS[h.cls].col), aColor(h.hair, '#5a3825'));
  n.skin = aColor(h.skin, '#f2c39b'); n.lvl = entre(aNum(h.lvl, 1) | 0, 1, MAXLV); n.xp = Math.max(0, aNum(h.xp)); n.pts = Math.max(0, aNum(h.pts) | 0);
  for (const k in n.base) n.base[k] = Math.max(0, aNum(h.base && h.base[k]) | 0);
  for (const s in SLOTS) { const i = okObjeto(h.eq && h.eq[s]); if (i && i.s === s) { n.eq[s] = i; const g = okGemas(h.eq[s].g, i); if (g) i.g = g; } }
  { const z = okHz(h.hz); if (z) n.hz = z; } { const d = okPercha(h.du); if (d) n.du = d; } n.ves = okVestido(h.ves); n.esp = entre(aNum(h.esp) | 0, 0, 2); if (h.ele) n.ele = 1; if (formasDe(n).includes(h.emp)) n.emp = h.emp; { const o = okOficios(h.of); if (o) n.of = o; } if (typeof h.mas === 'string' && MASCOTAS[h.mas]) n.mas = h.mas; { const r = okRangos(h.rg), p = okParagon(h.pg, n); if (r) n.rg = r; if (p) n.pg = p; } // ele: ya eligió senda a conciencia
  // las partidas anteriores a los talentos reciben los recomendados de su senda
  n.tal = Array.isArray(h.tal) ? Array.from({ length: 6 }, (_, i) => [0, 1, 2].includes(h.tal[i]) ? h.tal[i] : null) : CLS[h.cls].esp[n.esp].tal.slice();
  return n;
}
function validaPartida(o) {
  if (!o || !Array.isArray(o.heroes)) return null; o = separaVidas(o);
  const g = partidaNueva(), copia = (de, a, re, f) => { for (const k in de || {}) if (re.test(k)) { const v = f(de[k]); if (v) a[k] = v; } }, op = o.opt || {};
  g.heroes = o.heroes.filter(h => h && CLS[h.cls]).slice(0, 1).map(validaHeroe); if (!g.heroes.length) return null; g.party = [0];
  g.inv = (o.inv || []).map(okObjeto).filter(Boolean).slice(0, MAX_BOLSA);
  const cuenta = v => Math.max(0, aNum(v) | 0); copia(o.res, g.res, ES_MAT, cuenta); copia(o.kills, g.kills, /^\d_[0-3bj]$/, cuenta); copia(o.claimed, g.claimed, /^\d_\d$/, () => 1); copia(o.visto, g.visto, /^[a-z0-9_]{1,16}$/, () => 1); copia(o.maz, g.maz, ES_AVANCE, v => entre(cuenta(v), 0, 3));
  if (o.vit && Array.isArray(o.vit.c) && Array.isArray(o.vit.g)) { const v = o.vit.g.map(okObjeto); if (v.length === 4 && v.every(Boolean)) g.vit = { k: cuenta(o.vit.k), g: v, c: [0, 1, 2, 3].filter(i => o.vit.c.includes(i)) }; }
  if (o.due) { const a = cuenta(o.due.g), b = cuenta(o.due.p); if (a + b) g.due = { g: a, p: b }; } if (Array.isArray(o.co)) { const l = o.co.filter(Number.isInteger).slice(-8); if (l.length) g.co = l; } // duelos ganados y perdidos y últimos combates en compañía ya cobrados
  g.asp = TIERS.map((_, i) => cuenta(o.asp && o.asp[i]) & 255); if (o.ar) { const a = validaArena(o.ar); if (a) g.ar = a; } if (o.hist) { const h = validaHist(o.hist); if (h) g.hist = h; } if (o.lg) { const l = validaLg(o.lg); if (l) g.lg = l; } { const m = validaMas(o.mas, g.heroes); if (m) g.mas = m; else for (const h of g.heroes) delete h.mas; } if (o.ofi) { const a = validaOfi(o.ofi); if (a) g.ofi = a; } if (o.merc) { const m = validaMerc(o.merc); if (m) g.merc = m; } { const j = validaJef(o.jef); if (j) g.jef = j; } { const e = validaEse(o.es); if (e) g.es = e; } { const q = validaTrono(o.tr); if (q) g.tr = q; } { const q = validaInf(o.inf); if (q) g.inf = q; } { const q = validaTi(o.ti); if (q) g.ti = q; } { const q = validaCm(o.cm); if (q) g.cm = q; } { const q = validaLi(o.li); if (q) g.li = q; } { const q = validaEnt(o.ent, g.heroes.length); if (q) g.ent = q; } { const c = validaCum(o.cum); if (c) g.cum = c; for (const h of g.heroes) for (const k in ES_LETRA_HONOR) if (h.ves[k] && !(c && c.h.includes((k === 'halo' ? 'h' : 'p') + h.ves[k]))) delete h.ves[k]; }
  g.ch = cuenta(o.ch); g.gold = cuenta(o.gold); g.ts = aNum(o.ts); g.wins = cuenta(o.wins); g.r = entre(aNum(o.r) | 0, 0, 9); g.mx = entre(aNum(o.mx, 1) | 0, MUNDO.a, MUNDO.b); g.my = entre(aNum(o.my, 1) | 0, MUNDO.a, MUNDO.b); g.x = aNum(o.x, 8) | 0; g.y = aNum(o.y, 10) | 0;
  g.opt = { snd: op.snd === 0 ? 0 : 1, mus: op.mus === 0 ? 0 : 1, spd: entre(aNum(op.spd, 1) | 0, 1, 3), gfx: entre(aNum(op.gfx) | 0, 0, 3), log: op.log === 0 ? 0 : 1, ...(op.lejos ? { lejos: 1 } : {}), ...(op.solo ? { solo: 1 } : {}), ...(entre(aNum(op.cam) | 0, 0, 2) ? { cam: entre(aNum(op.cam) | 0, 0, 2) } : {}) };
  const marcas = { ...o.visto }; ponArmas(g); ponNiveles(g); if (!g.visto.b12) { g.visto.b12 = 1; g.heroes.forEach(ensanchaBarra); } if (!marcas.mano) g.heroes.forEach(aManoHz); { const b = validaBaul(o.baul); if (b) g.baul = b; const l = (Array.isArray(o.otros) ? o.otros : []).slice(0, MAX_HEROES - 1).map(v => validaVida(v, { ...o, visto: marcas })).filter(Boolean); if (l.length) g.otros = l; } return g;
}
// La app de Android guarda además una copia fuera del navegador: se abre la más reciente de las dos
const leeLocal = () => { let m = null; for (const f of [() => localStorage.getItem(CLAVE), () => window.Aldrun && Aldrun.lee()]) try { const g = validaPartida(JSON.parse(f())); if (g && (!m || g.ts > m.ts)) m = g; } catch { } return m; };
const aCodigo = g => btoa(unescape(encodeURIComponent(JSON.stringify(g)))), deCodigo = s => { try { return validaPartida(JSON.parse(decodeURIComponent(escape(atob(s.trim()))))); } catch { return null; } };

// ---- Grupo ----
const grupo = () => G.party.map(i => G.heroes[i]), lider = () => G.heroes[G.party[0]];
// Cuánto vale cada característica para un héroe según su senda: sirve para elegir equipo
function pesos(h) {
  const e = sendaDe(h), rol = e ? e.rol : 'dano', w = { vit: .35, sab: .1, pow: 1, fl: 6, crit: 3, res: 5, pa: 120, pm: 70, ran: 25, ini: .02, fue: 0, int: 0, sue: 0, agi: .05 };
  if (rol === 'tanque') Object.assign(w, { vit: .9, res: 12, crit: 1.5, fl: 3, ran: 8, pow: .7 });
  if (rol === 'sanador') Object.assign(w, { vit: .45, crit: 2, fl: 1, res: 6 });
  w[ELS[e ? e.el : CLS[h.cls].els[0]].st] = rol === 'tanque' ? .7 : 1; if (rol === 'sanador') w[ELS[e.elc || 'f'].st] = 1;
  w.h = h; return w; // h: para saber si le aprovecha una pieza de clase
}
const valorObjeto = (it, w) => Object.entries(itemStats(it)).reduce((a, [k, v]) => a + v * (w[k] || 0), 0) * (esUnico(it) || esAncestral(it) || especial(it) && especial(it).p(it) ? 1 + VALE_PODER : 1) * (1 + valeEsencia(it, w.h) + valeForma(it, w.h));
// Lo que suman los conjuntos que se llevan a medias o enteros. Cambiar una pieza puede romper uno: por eso se compara siempre el equipo completo
const valorConjuntos = (eq, w) => { const n = {}; let v = 0; for (const s in eq) if (eq[s]) n[eq[s].t] = (n[eq[s].t] || 0) + 1; for (const t in n) { const b = setBonus(+t, n[t]); for (const k in b || {}) v += b[k] * (w[k] || 0); } return v + valeLegado(eq, w) + valeConjClase(eq, w); };
// Lo que gana o pierde un héroe si se pone una pieza: no, su clase no lleva esa arma; d, en tanto por uno de lo que vale la que lleva en ese sitio (0, igual); puesta, ya la lleva; sin, no llevaba nada; lv, el nivel que le falta; rompe o une, el conjunto que cambia
function mejoraCon(it, h, w = pesos(h)) {
  const p = h.eq[it.s], n = conEsenciaDe(it, p), a = p ? valorObjeto(p, w) : 0, b = valorObjeto(n, w), c0 = valorConjuntos(h.eq, w), c1 = valorConjuntos({ ...h.eq, [it.s]: n }, w), dv = p === it ? 0 : b + c1 - a - c0;
  return { h, no: !leCuadra(it, h), dv, d: p === it ? 0 : a ? dv / a : 9, puesta: p === it, sin: !p, lv: TIERS[it.t] > h.lvl ? TIERS[it.t] : 0, conj: p === it || Math.abs(c1 - c0) < .01 ? 0 : c1 - c0 };
}
const aQuien = it => grupo().map(h => mejoraCon(it, h)), leGana = q => !q.no && !q.lv && !q.puesta && q.dv > .01, sirveA = it => aQuien(it).filter(leGana).sort((a, b) => b.d - a.d);
function planEquipo(h) { // lo mejor que puede ponerse con lo que hay en la bolsa: { eq, gana }. Busca desde lo que lleva y desde la mejor pieza suelta de cada sitio, y se queda con lo que más valga entero
  const w = pesos(h), val = new Map(), l = {}, con = x => x && conEsenciaDe(x, h.eq[x.s]), v = x => x ? val.get(x) ?? (val.set(x, valorObjeto(con(x), w)), val.get(x)) : 0, total = eq => valorConjuntos(Object.fromEntries(Object.entries(eq).map(([s, x]) => [s, con(x)])), w) + Object.values(eq).reduce((a, x) => a + v(x), 0);
  for (const x of G.inv) if (TIERS[x.t] <= h.lvl && leCuadra(x, h)) { const k = l[x.s] ||= {}; if (!k[x.t] || v(x) > v(k[x.t])) k[x.t] = x; } // de cada sitio y conjunto, solo cuenta la mejor
  const pule = eq => { for (let n = 0; n < 5; n++) { let toca = 0; for (const s in l) for (const x of Object.values(l[s])) if (x !== eq[s] && total({ ...eq, [s]: x }) > total(eq) + .01) { eq[s] = x; toca = 1; } if (!toca) break; } return eq; };
  const suelto = { ...h.eq }; for (const s in l) for (const x of Object.values(l[s])) if (v(x) > v(suelto[s]) + .01) suelto[s] = x; const a = pule({ ...h.eq }), b = pule(suelto), eq = total(b) > total(a) + .01 ? b : a; return { eq, gana: total(eq) - total(h.eq) };
}
function ponPieza(h, x) { const i = G.inv.indexOf(x); if (i < 0 || TIERS[x.t] > h.lvl || !leCuadra(x, h)) return false; G.inv.splice(i, 1); const v = h.eq[x.s]; if (v) { pasaGemas(v, x); if (pasaEsencia(v, x)) { x.z = v.z; delete v.z; } G.inv.push(v); } h.eq[x.s] = x; return true; } // las gemas y la esencia de clase se quedan con quien las lleva
function mejorEquipo(h) { const antes = { ...h.eq }; for (let v = 0; v < 6; v++) { const { eq, gana } = planEquipo(h); if (gana <= .01) break; for (const s in eq) if (eq[s] !== h.eq[s]) ponPieza(h, eq[s]); } return Object.keys(h.eq).filter(s => h.eq[s] !== antes[s]).length; } // equipa lo mejor de la bolsa, y vuelve a mirar hasta que no quede nada mejor: con otra ropa puesta puede salir a cuenta un conjunto que antes no. Devuelve cuántas piezas cambió
const hayMejor = h => planEquipo(h).gana > .01, sobrantes = q => G.inv.filter(i => i.q <= q && !especial(i) && !ensenaAlgo(i) && !sirveA(i).length); // sobrantes: lo que se puede vender de golpe sin perder nada que le mejore el equipo a alguien del grupo ni una esencia que aún no se sepa
const reiniciaPuntos = h => { for (const k in h.base) h.base[k] = 0; h.pts = (h.lvl - 1) * 5; };
const eligeSenda = (h, i, talentos) => { h.esp = i; h.ele = 1; if (talentos) h.tal = CLS[h.cls].esp[i].tal.slice(); };
function sigueSenda(h, i) { // quien juega elige senda: se quedan los puntos, los talentos y lo que subió en los poderes de su clase; los de la senda nueva empiezan de cero
  const n = Object.entries(leeNiveles(hzDe(h).n)).filter(([c]) => !/[e-n]/.test(c)); h.esp = i; h.ele = 1; if (!hzDe(h).n) ponHz(h, 'n', escribeNiveles(Object.fromEntries(n)));
}
// Lo que más rinde con lo que hay. No tiene botón: es la vara con la que se mide el juego en las pruebas
function armadoRecomendado(h) { reiniciaPuntos(h); autoStats(h); const e = sendaDe(h); if (e) h.tal = e.tal.slice(); const n = mejorEquipo(h); engarzaLoMejor(h); reparteParagon(h); return n; }
const talentosPorElegir = h => talentosDe(h).filter(t => t.abierto && t.sel < 0).length;
// Aguante, daño y curas de un héroe con lo que lleva puesto; 1 = lo normal a su nivel
const SIN_COMBATE = Object.assign(Object.create(Fight.prototype), { units: [], zones: [], map: new Map(), round: 1, cola: [], ev: [] });
function perfil(h) {
  const u = heroUnit(h), f = SIN_COMBATE, l = u.lvl, cr = 1 + Math.min(75, u.crit) / 100 * (u.mcrit - 1), base = expDmg(l), c = { src: mkUnit({ side: 1, lvl: l, x: 1 }), e: 't' };
  const esquiva = Math.min(65, f.sum(u, 'eva') + f.num(u, 'esquiva', c)), alivio = Math.min(60, u.res.t + f.num(u, 'recibe', c));
  return { aguante: u.mhp / (1 - alivio / 100) / (1 - esquiva / 100) / expHp(l), dano: u.mpa * (u.du * f.power(u, u.el) + u.fl / 3) * u.dan * cr / base, cura: u.mpa * u.du * f.sana(u) * u.cur * cr / base };
}

// ---- Mundo: cada región son veinticinco mapas. En el centro, los nueve de la historia (de 0 a 2): el campamento en medio y una mazmorra en cada una de dos esquinas, la del jefe de la región y la otra, que es la primera a la que se llega (mazmorras.js). Alrededor, los dieciséis de las tierras lejanas (−1 y 3), cada uno con un sitio propio (tierras.js) ----
const MUNDO = { a: -1, b: 3 }, lejana = (x, y) => x < 0 || x > 2 || y < 0 || y > 2, cifraMapa = v => v + 1;
const ORDEN = [[0, 1], [1, 2], [1, 0], [0, 2], [0, 0], [2, 1], [2, 2], [2, 0]];
const LADOS = { oeste: [-1, 0, 'este'], este: [1, 0, 'oeste'], norte: [0, -1, 'sur'], sur: [0, 1, 'norte'] };
const esCampamento = () => G.mx === 1 && G.my === 1, mazEn = (r, x, y) => x === 2 && y === 0 ? r : x === 0 && y === 2 ? r + 10 : null, mazAqui = () => mazEn(G.r, G.mx, G.my), esMazmorra = () => mazAqui() !== null, sitioMaz = m => m < 10 ? [2, 0] : [0, 2];
const salidasDe = (x, y) => ({ oeste: x > MUNDO.a, este: x < MUNDO.b, norte: y > MUNDO.a, sur: y < MUNDO.b }), haySalida = d => salidasDe(G.mx, G.my)[d];
const semillaDe = (r, x, y) => 1000 + r * 97 + x * 13 + y * 31;
const despiertas = () => grupo().every(h => h.lvl >= MAXLV); // al llegar al 200, las tierras lejanas de las diez regiones suben a ese nivel
function nivelZona(r, mx, my) { // las lejanas van un paso por delante de la zona que tienen al lado
  const l = lejana(mx, my); if (l && despiertas()) return [MAXLV - 4, MAXLV]; const k = ORDEN.findIndex(o => o[0] === entre(mx, 0, 2) && o[1] === entre(my, 0, 2)); if (k < 0) return null; const c = regLo(r) + Math.min(k + (l ? 1 : 0), 7) * 2.5; return [Math.max(regLo(r), Math.floor(c)), Math.min(regHi(r), Math.ceil(c + 2))];
}
const nivelMax = () => Math.max(...grupo().map(h => h.lvl)), regionAbierta = r => nivelMax() >= needLv(r);

// ---- Mazmorras: normal, heroica y mítica; cada una se abre al vencer la anterior ----
// Fuerza medida con el equipo que se tiene de verdad al llegar (tests/campana.js). Jefes ganados por la IA en normal, heroica y mítica: tres atacantes 45, 0 y 0 %; con tanque y sanador 100, 79 y 33 %
const DIFICULTAD = [
  { n: 'Normal', k: .82, q: [2, 1], x: 1, d: 'Un objeto épico y otro raro, como mínimo.' },
  { n: 'Heroica', k: 1.15, q: [2, 2], x: 1.5, d: 'Dos objetos épicos y un 50 % más de recompensas.' },
  { n: 'Mítica', k: 1.45, q: [3, 2], x: 2.2, d: 'Un legendario, un épico y más del doble de recompensas.' },
];
// m: qué mazmorra; n: cuántas personas entran; cima: si va a nivel 200, como todas para quien ya ha llegado a él En las salas caben ocho monstruos como mucho: con cuatro personas ya no hay sitio para más y por eso son un poco más duros
const enemigosSala = (m, sala, dif, n = G.party.length, rnd = Math.random, cima = despiertas()) => { const r = regMaz(m), l = nivelMaz(m, cima), g = POR_GENTE[n - 1] || 1; return sala < 3 ? genGroup(r, l - 4, l - 1, n, rnd).map(q => mobUnit(r, q.i, q.l, dureza(q.l) * (1 + (DIFICULTAD[dif].k - 1) * .7) * g * (n > 3 ? 1.12 : 1))) : bossGroup(m, n, DIFICULTAD[dif].k * g, cima && !esCima(m)); };
// Hasta qué dificultad se ha superado cada una: «3» la de siempre, «c3» la misma a nivel 200
const ES_AVANCE = /^c?1?\d$/, claveAvance = (m, cima) => (cima && !esCima(m) ? 'c' : '') + m, avanceMaz = (m, cima = despiertas()) => G.maz[claveAvance(m, cima)] || 0;

// ---- Recompensas de un combate ----
const RETO_PREMIO = 1.25, REPARTO = .5; // REPARTO: cuánto se divide la experiencia por cada compañero
function filaXp(h, x) { // da experiencia a un héroe y cuenta lo que ha cambiado: niveles, hechizos nuevos y talentos por elegir
  const l0 = h.lvl, x0 = h.xp / xpNeed(l0) || 0, g0 = puntosParagon(h); x = Math.round(x); const sube = gainXp(h, x), c = CLS[h.cls], e = sendaDe(h), entra = lv => lv > l0 && lv <= h.lvl;
  const nuevo = [...c.sp, ...(e ? e.sp : [])].filter(s => entra(s.lv)).map(s => ({ t: 'hechizo', s })); LV_TAL.forEach(lv => { if (entra(lv)) nuevo.push({ t: 'talento', lv }); }); if (entra(LV_SENDA)) nuevo.push({ t: 'senda' }); if (entra(LV_CUMBRE)) nuevo.push({ t: 'cumbre' }); { const n = puntosPoder(h.lvl) - puntosPoder(l0); if (n > 0) nuevo.push({ t: 'punto', n }); } { const n = puntosParagon(h) - g0; if (n > 0) nuevo.push({ t: 'paragon', n }); }
  return { h, l0, x0, x, sube, nuevo };
}
function cumpleReto(id, f, hs) { const tot = hs.reduce((a, u) => a + u.hp, 0) / hs.reduce((a, u) => a + u.mhp, 0); return id === 'rapido' ? f.round <= 5 : id === 'sano' ? tot > .6 : f.round <= 8 && hs.every(u => !u.dead); }
function cobra(foes, { reto = false, dif = 0, hs = grupo(), junto = 0, prima = 0 } = {}) { // apunta el botín en la partida y cuenta qué ha pasado
  // prima: nivel de lo que paga la historia aparte, aunque el objetivo no fuera vencer a nadie
  // junto: combate en compañía, { n: héroes que han luchado entre todos, tope: niveles que puede subir de golpe cada uno }. Quien acompaña a gente de más nivel cobra según el suyo, y la victoria solo cuenta en regiones que ya puede pisar
  const D = DIFICULTAD[dif], k = (reto ? RETO_PREMIO : 1) * (dif ? D.x : 1), res = {}, loot = [], techo = junto ? nivelMax() + 5 : MAXLV; let oro = 0, jef = null; G.wins++; const reb = botinMas(hs), donde = Math.max(...foes.map(m => +m.mob.split('_')[0])), com = comidaEn(donde), ben = junto ? 0 : masBendito(); // solo cuenta quien mejor rebusca; ben: lo que da de más la bendición de un santuario
  for (const m of foes) {
    const r = +m.mob.split('_')[0], l = Math.min(m.lvl, techo), cuenta = !junto || regionAbierta(r); if (cuenta) G.kills[m.mob] = (G.kills[m.mob] || 0) + 1; oro += (6 + l * 1.6) * (m.boss ? 6 : 1) * k;
    const n = m.boss ? 2 + dif : (Math.random() < .75) + (Math.random() < .2) + (reb && Math.random() < reb ? 1 : 0) + (com.mat && Math.random() < com.mat ? 1 : 0); if (n) res[m.mob] = (res[m.mob] || 0) + n;
    if (m.boss) { for (const q of D.q) loot.push(rollItem(l, Math.random, q)); const mz = mazDe(m.mob), cima = l >= MAXLV - 2 && !esCima(mz), jf = cuenta && l >= nivelMaz(mz) - 2 && sueltaJefe(mz, dif, hs.map(h => (sendaDe(h) || { el: CLS[h.cls].els[0] }).el), Math.random, cima, junto ? junto.n : hs.length); if (jf) loot.unshift(jf); if (jf !== false) jef = { m: mz, cima, it: jf, n: jefG().f[mz] || 0 }; if (cuenta) { const k = claveAvance(mz, cima); cuentaSemana('m'); G.maz[k] = Math.max(G.maz[k] || 0, dif + 1); } } else if (Math.random() < .13 * k) loot.push(rollItem(l, Math.random));
  }
  { const p = (!junto || regionAbierta(donde)) && sueltaClase(Math.min(techo, Math.max(...foes.map(m => m.lvl))), hs, foes.some(m => m.boss), dif, k); if (p) loot.splice(jef && jef.it ? 1 : 0, 0, p); }
  if (!jef && foes.length) cuentaSemana('z');
  if (prima) oro += (6 + prima * 1.6) * 3; oro = Math.round(oro * (1 + reb + (com.oro || 0) + ben + ventaja('oro', hs))); G.gold += oro; if (ventaja('manos', hs)) { const m = foes[Math.random() * foes.length | 0].mob; res[m] = (res[m] || 0) + 1; } if (!junto || regionAbierta(donde)) for (const k of gemaCaida(donde, foes.some(m => m.boss), dif)) res[k] = (res[k] || 0) + 1; for (const i in res) G.res[i] = (G.res[i] || 0) + res[i];
  const ch = Math.round(chatarraCaida(foes, k) * (1 + ventaja('chatarra', hs))); G.ch = (G.ch | 0) + ch; if (ventaja('ojo', hs)) for (const it of loot) if (it.q < 2 && Math.random() < .25) it.q++;

  for (const it of loot) conArma(it, hs); for (const it of loot) if (G.inv.length < MAX_BOLSA) G.inv.push(it); else G.gold += Math.round(itemPrice(it) / 4);
  const filas = hs.map(h => filaXp(h, Math.min((fightXp(foes, h.lvl, heroStats(h).sab) + (prima ? mobXp(prima) * 3 : 0)) * k * (1 + (com.xp || 0) + ben + ventaja('xp', hs)) / (1 + REPARTO * ((junto ? junto.n : hs.length) - 1)), junto ? junto.tope * xpNeed(h.lvl) : Infinity)));
  return { oro, res, ch, loot, filas, jef, mas: cobraMascotas(foes, hs, dif, junto, Math.random, com.nido || 0), com: gastaComida(donde), eli: junto ? null : gastaElixir(donde), ben: junto ? null : gastaBendicion() };
}
const vendeObjeto = i => { const v = Math.round(itemPrice(G.inv.splice(i, 1)[0]) / 4); G.gold += v; return v; };
function forja(t, s, e, w) { const c = recipe(t, s); G.gold -= c.gold; for (const [k, n] of c.res) G.res[k] -= n; const r = Math.random(), it = { t, s, e, q: r < .08 ? 3 : r < .35 ? 2 : 1, ...(w ? { w } : {}) }; conArma(it); G.inv.push(it); suma('for'); return it; }
const puedeForjar = (t, s) => { const c = recipe(t, s); return G.gold >= c.gold && c.res.every(([k, n]) => (G.res[k] || 0) >= n); };

// Mejorar una pieza: sube un grado de calidad a cambio de oro y de materiales de su conjunto; el último grado pide además un trofeo del jefe de la región
const costeMejora = it => { const r = recipe(it.t, it.s).res; if (esAncestral(it)) return { gold: Math.round(itemPrice(it) * .12), res: [[mobMaz(mazDePieza(it)), 1], ...r.map(([k, n]) => [k, n])] }; return { gold: Math.round(itemPrice({ ...it, q: it.q + 1 }) * .45), res: [...r.map(([k, n]) => [k, Math.ceil(n * (it.q + 1) / 2)]), ...(it.q === 2 ? [[r[0][0].split('_')[0] + '_b', 1]] : [])] }; };
const mejorable = it => { if (!it || !admiteMejora(it)) return false; const c = costeMejora(it); return G.gold >= c.gold && c.res.every(([k, n]) => (G.res[k] || 0) >= n); };
function mejora(it) { const c = costeMejora(it); G.gold -= c.gold; for (const [k, n] of c.res) G.res[k] -= n; if (esAncestral(it)) it.k++; else it.q++; suma('mej'); return it; }

const admiteMejora = it => it.q < 3 || esAncestral(it) && it.k < topeTemple(it.k); // las de jefe suben de temple, hasta el tope de la dificultad en la que salieron

// Vitrina del mercado: cuatro piezas buenas y caras que se renuevan cada cinco victorias. El género se guarda con la partida para que no cambie al recargar ni al mover el grupo
const GENERO = 5;
function vitrina() {
  const k = G.wins / GENERO | 0; if (G.vit && G.vit.k === k) return G.vit.g.map((it, i) => ({ it, p: Math.round(itemPrice(it) * .9), ido: G.vit.c.includes(i) }));
  const h = lider(), top = TIERS.reduce((a, T, i) => T <= h.lvl ? i : a, 0), els = grupo().map(h => (sendaDe(h) || { el: CLS[h.cls].els[0] }).el), hay = Object.keys(SLOTS), r = Math.random;
  G.vit = { k, c: [], g: Array.from({ length: 4 }, (_, i) => ({ t: Math.max(0, top - (r() < .25)), s: hay.splice(r() * hay.length | 0, 1)[0], e: r() < .72 ? els[r() * els.length | 0] : 'x', q: i === 3 ? 3 : r() < .6 ? 2 : 1 })) }; { const p = h.lvl >= 10 && r() < .4 && piezaClase(h.lvl - 2, [h]); if (p) G.vit.g[3] = p; } for (const it of G.vit.g) conArma(it); return vitrina(); // la legendaria es a veces una pieza de clase para quien va delante
}
function compraVitrina(i) { const a = vitrina()[i]; if (!a || a.ido || G.gold < a.p || G.inv.length >= MAX_BOLSA) return null; G.gold -= a.p; G.vit.c.push(i); G.inv.push(a.it); return a.it; }

// ---- Misiones de la región ----
const ARTICULO = ['el', '', 'el', 'el', 'la', 'el', 'el', '', '', '', 'el', 'el', 'el', 'el', '', 'el', 'la', 'la', 'el', ''], jefeEl = m => (ARTICULO[m] ? ARTICULO[m] + ' ' : '') + jefeMaz(m)[0], jefeDe = m => ('de ' + jefeEl(m)).replace(/^de el /i, 'del '); // «el Rey Jalatín», «del Rey Jalatín»
function misiones(r = G.r) {
  const R = REGIONS[r], L = [[0, 6], [1, 8], [2, 10], [3, 12]].map(([i, g]) => { const l = regLo(r) + i * 5; return { n: `Caza: ${R.m[i][0]}`, d: `Derrota a ${g}.`, mob: r + '_' + i, c: G.kills[r + '_' + i] || 0, g, xp: Math.round(mobXp(l) * 6), gold: 40 + l * 14 }; });
  L.push({ n: `La caída ${jefeDe(r)}`, d: 'Vence al jefe de la mazmorra y recupera la página perdida.', mob: r + '_b', c: G.kills[r + '_b'] || 0, g: 1, xp: Math.round(mobXp(regHi(r)) * 12), gold: 200 + regHi(r) * 30, item: { t: Math.min(20, (r + 1) * 2), s: 'reliquia', e: 'x', q: 3 } });
  { const m = r + 10, l = nivelMaz(m), [x, y] = sitioMaz(m); L.push({ n: SITIOS_MAZ[m], d: `Vence ${('a ' + jefeEl(m)).replace(/^a el /i, 'al ')} en la otra mazmorra de la región, ${y > x ? 'abajo a la izquierda' : 'arriba a la derecha'} del mapa.`, mob: mobMaz(m), c: G.kills[mobMaz(m)] || 0, g: 1, xp: Math.round(mobXp(l) * 9), gold: 120 + l * 22, item: { t: dePorJefe(m), s: 'anillo', e: 'x', q: 3 } }); }
  return L.map((q, i) => ({ ...q, i, id: r + '_' + i, done: q.c >= q.g, got: !!G.claimed[r + '_' + i] }));
}
function cobraMision(q) { // devuelve los héroes que suben de nivel
  if (!q.done || q.got) return null; G.claimed[q.id] = 1; G.gold += q.gold; if (q.item && G.inv.length < MAX_BOLSA) G.inv.push(q.item);
  return grupo().filter(h => gainXp(h, Math.min(q.xp, xpNeed(Math.min(MAXLV - 1, h.lvl)) * 2)));
}

// ---- La Crónica: lo que se cuenta al llegar a cada región y al recuperar su página ----
const CRONICA = [
  ['La Crónica de Aldrún guardaba la memoria del mundo entero, hasta que una noche amaneció con diez páginas arrancadas. En la aldea nadie recuerda ya la canción de la cosecha, y las jalatinas han coronado a un rey.', 'Dentro del Rey Jalatín flotaba la primera página. Al leerla en voz alta, todo el pueblo volvió a cantar. Alguien había escrito al margen: «El resto se lo llevó el Silencio».'],
  ['Los árboles del Tejo contaban cuentos a quien se sentara a escuchar. Ahora repiten una sola palabra, y siempre es la misma: hambre.', 'Madre Zarza había enterrado la página entre sus raíces para que nadie se la llevara. No era malvada: tenía miedo de olvidar a sus hijos.'],
  ['Los barcos de Puerto Salobre salen a pescar y no vuelven, porque nadie recuerda hacia dónde queda el puerto. El Capitán Percebe cobra por decirlo, y miente.', 'La página era un mapa, y el Percebe la usaba de mantel. Esa misma noche volvieron diecisiete barcos, uno de ellos perdido desde hacía cuarenta años.'],
  ['Los cristales de la mina cantaban para avisar de los derrumbes. Se han callado. Abajo, algo enorme y caliente sigue cavando sin saber qué buscaba.', 'El Gran Hollín fue un día la fragua de los enanos, y solo quería que alguien le dijera que ya podía parar. La página ardía sin quemarse.'],
  ['En el palafito aseguran que la niebla es una anciana que cocina recuerdos. Cada mañana falta un nombre en el censo y sobra una cucharada de sopa.', 'En el fondo del caldero, doblada en cuatro, estaba la página. Quienes probaron la sopa recuperaron su nombre; dos prefirieron quedarse con el nuevo.'],
  ['Hubo un faraón que mandó borrar su nombre de todas las piedras para que la muerte no supiera a quién llamar. Funcionó demasiado bien.', 'Al caer la máscara no había nadie debajo. La página decía quién fue, y por fin pudo descansar. El desierto dejó de moverse durante una noche entera.'],
  ['El frío baja de la montaña con andares de rey. En el Refugio del Oso, las palabras se congelan en el aire y hay que acercarlas al fuego para oírlas.', 'El Rey Escarcha guardaba la página en el pecho, donde no le latía nada. Cuando se deshizo, en el valle se oyeron de golpe las conversaciones de todo un invierno.'],
  ['La selva sueña, y lo que sueña crece. Últimamente tiene pesadillas con dientes.', 'El Rex Micelio era el recuerdo que el bosque guardaba de un monstruo antiguo, y nadie le había dicho que su tiempo terminó. La página brillaba en la oscuridad.'],
  ['Vharok el Viejo vio escribir la primera página de la Crónica. No piensa permitir que nadie escriba la última.', '«Si la lees, él vendrá», dijo el dragón antes de cerrar los ojos. La página estaba en blanco, salvo una línea: «El Silencio también fue una voz».'],
  ['Aquí no hay eco. Falta una página, y la lleva puesta quien se ha comido todas las demás historias. Lo que pase ahora lo escribes tú.', 'El Silencio se rompió con un ruido muy pequeño, como cuando alguien coge aire para empezar a hablar. La Crónica está completa, y la última página lleva tu nombre.'],
];
const paginas = () => REGIONS.filter((_, r) => G.kills[r + '_b']).length;
