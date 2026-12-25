// Oficios: qué se recoge en cada región, cuánto se aprende, qué se fabrica en el taller y en la cocina, las comidas y los pedidos de los vecinos. No toca la pantalla: se prueba en Node (tests/oficios.js).
// G.ofi = { x: lo aprendido en cada oficio, y: { yacimiento: victorias que había al vaciarlo }, p: { k tanda, l: pedidos }, e: comida que se lleva { k plato, r región, n victorias que quedan } }
// Los materiales van en G.res junto a los de los monstruos, con su letra: 3_m es el mineral de la cuarta región
const MAT = { // por letra, uno de cada región: [nombre, dibujo, paleta]
  m: [['Cobre', 'ore', '#e08a4a'], ['Estaño verde', 'minerals', '#7fcf8a'], ['Sal azul', 'stone-block', 'a'], ['Plata negra', 'gold-nuggets', 'ace'], ['Hierro de turba', 'ore', '#b8a05a'], ['Ámbar bruto', 'mineral-heart', 'luz'], ['Cuarzo helado', 'crystal-bars', 'hie'], ['Jade lunar', 'minerals', '#5fe0c0'], ['Obsidiana', 'stone-block', '#c0506a'], ['Hierro de estrella', 'fragmented-meteor', 'tie']],
  l: [['Roble', 'log', 't'], ['Tejo', 'wood-pile', 'v'], ['Palma', 'half-log', 'luz'], ['Puntal viejo', 'wood-beam', '#b08a68'], ['Sauce', 'tree-branch', '#a8b86a'], ['Acacia', 'planks', '#e09050'], ['Abeto blanco', 'log', 'hie'], ['Pie de seta', 'trunk-mushroom', '#d07ae0'], ['Leño de brasa', 'burning-tree', 'f'], ['Rama sin sombra', 'dead-wood', 'som']],
  h: [['Manzanilla', 'daisy', 'luz'], ['Helecho susurro', 'fern', 'v'], ['Alga dulce', 'algae', 'a'], ['Liquen de farol', 'seedling', '#ffb04a'], ['Nenúfar', 'lotus', '#e8a0d8'], ['Flor de cactus', 'flower-star', '#ff5f8a'], ['Edelweiss', 'spoted-flower', 'hie'], ['Orquídea de luz', 'vanilla-flower', '#ff7ae0'], ['Flor de brasa', 'fire-flower', 'f'], ['Lirio mudo', 'trefoil-lily', 'som']],
  g: [['Gota de rocío', 'droplets', 'a'], ['Lágrima de musgo', 'cut-diamond', 'v'], ['Perla', 'oyster-pearl', '#f4d8f0'], ['Zafiro tiznado', 'saphir', 'tie'], ['Ojo de bruma', 'crystal-eye', 'vida'], ['Escarabajo de oro', 'gold-scarab', 'luz'], ['Corazón de hielo', 'mineral-heart', 'hie'], ['Semilla de luz', 'plant-seed', '#8fffcf'], ['Rubí de ascua', 'fire-gem', 'f'], ['Eco cristalizado', 'floating-crystal', 'som']],
  d: [['Galleta de manzanilla', 'cookie', 't'], ['Bocado de helecho', 'sandwich', 'v'], ['Rollito de alga', 'sushis', 'a'], ['Pastel de liquen', 'cake-slice', 'luz'], ['Tarrina de nenúfar', 'cupcake', '#e8a0d8'], ['Miel de cactus', 'honey-jar', 'luz'], ['Polo de edelweiss', 'ice-pop', 'hie'], ['Caramelo de orquídea', 'candy-canes', '#ff7ae0'], ['Buñuelo de brasa', 'donut', 'f'], ['Suspiro de lirio', 'stairs-cake', 'som']],
}, TIPO_MAT = { m: 'Mineral', l: 'Madera', h: 'Planta', g: 'Hallazgo', d: 'Golosina para mascotas' };
const OFICIOS = {
  min: { n: 'Minería', k: 'm', ico: ['war-pick', 'a'], hace: 'Picar', d: 'Saca mineral de las vetas que hay por el mapa.' }, tal: { n: 'Tala', k: 'l', ico: ['wood-axe', 't'], hace: 'Talar', d: 'Saca madera de los árboles marcados.' },
  her: { n: 'Herboristería', k: 'h', ico: ['sickle', 'v'], hace: 'Recoger', d: 'Recoge plantas para la cocina y el taller.' }, art: { n: 'Artesanía', ico: ['flat-hammer', 'luz'], hace: 'Fabricar', d: 'Hace piezas de la calidad que elijas.' }, coc: { n: 'Cocina', ico: ['cooking-pot', 'f'], hace: 'Cocinar', d: 'Prepara comidas para el grupo y golosinas para las mascotas.' },
}, OFICIO_DE = { m: 'min', l: 'tal', h: 'her' };
// Comidas: se toman antes de luchar y duran unas cuantas victorias. No cambian el combate: solo lo que se saca de él. Alimentan en su región y en las anteriores
const PLATOS = {
  c: { n: 'Guiso', l: 1, dura: 5, ico: 'camp-cooking-pot', xp: .2, pide: { h: 4, l: 2, 1: 1 }, d: 'un 20 % más de experiencia' }, e: { n: 'Empanada', l: 5, dura: 5, ico: 'pie-slice', oro: .3, pide: { h: 4, l: 2, 2: 1 }, d: 'un 30 % más de coronas' },
  k: { n: 'Caldo', l: 10, dura: 5, ico: 'bubbling-bowl', mat: .4, pide: { h: 5, l: 2, 3: 1 }, d: 'más materiales de los monstruos' }, n: { n: 'Tarta de nido', l: 15, dura: 5, ico: 'nest-eggs', nido: 1, pide: { h: 5, l: 2, 0: 2 }, d: 'los huevos se calientan y las mascotas crecen el doble' },
  q: { n: 'Banquete', l: 30, dura: 8, ico: 'roast-chicken', xp: .15, oro: .2, mat: .25, nido: 1, pide: { h: 8, l: 4, 0: 2, 2: 2, g: 1 }, d: 'más experiencia, coronas y materiales, y mimos para el nido' },
};
const GOLOSINA = { l: 1, da: 2, pide: { h: 3, 0: 1 } }, MAX_OFI = 50, YAC = { brota: 4, sitios: 4 };
const ES_MAT = /^\d_[0-3bmlhgdceknq]$/, partesMat = k => { const [r, i] = k.split('_'); return [+r, i]; };
function nombreMat(k) { const [r, i] = partesMat(k); return MAT[i] ? MAT[i][r][0] : PLATOS[i] ? `${PLATOS[i].n} de ${MAT.h[r][0].toLowerCase()}` : ''; }

// ---- Nivel de cada oficio ----
const ofi = () => G.ofi || (G.ofi = { x: {}, y: {}, p: null, e: null }), pideOfi = l => 20 + l * 10, TOPE_OFI = (() => { let s = 0; for (let l = 1; l < MAX_OFI; l++) s += pideOfi(l); return s; })();
function vaOfi(k) { let x = (G.ofi && G.ofi.x[k]) || 0, l = 1; while (l < MAX_OFI && x >= pideOfi(l)) x -= pideOfi(l++); return { l, x: l < MAX_OFI ? x : 0, de: l < MAX_OFI ? pideOfi(l) : 0 }; }
const nivelOfi = k => vaOfi(k).l, mejorOficio = () => Math.max(...Object.keys(OFICIOS).map(nivelOfi)), peorOficio = () => Math.min(...Object.keys(OFICIOS).map(nivelOfi));
function practica(k, n) { const a = nivelOfi(k), x = ofi().x; x[k] = Math.min(TOPE_OFI, (x[k] || 0) + n); return nivelOfi(k) - a; }

// ---- Recoger ----
const xpYac = r => 10 + r * 4, listoYac = y => { const v = G.ofi && G.ofi.y[y.id]; return v === undefined || G.wins - v >= YAC.brota; }, faltaYac = y => listoYac(y) ? 0 : YAC.brota - (G.wins - G.ofi.y[y.id]);
// Los yacimientos de un mapa son siempre los mismos: uno de cada clase y otro de lo que más abunde allí. En la entrada de la mazmorra, dos
function yacimientos(r, mx, my, map) {
  if (mx === 1 && my === 1) return []; const R = rng32(semillaDe(r, mx, my) * 7 + 3), hay = (x, y) => inGrid(x, y) && !map.get(K(x, y)), salidas = Object.values(EXITS), l = [], esp = 'mlh'[(mx + my * 3 + r) % 3], clases = mx === 2 && my === 0 ? [esp, 'mlh'[(mx + my * 3 + r + 1) % 3]] : ['m', 'l', 'h', esp];
  const ancho = c => { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += hay(c.x + i, c.y + j); return n; }, base = CELLS.filter(c => hay(c.x, c.y) && c.x + c.y > 4 && c.x + c.y < 24 && Math.abs(c.x - c.y) < 7 && salidas.every(e => dist(e, c) > 2));
  clases.forEach((k, i) => { for (const lejos of [5, 4, 3, 2]) { const m = base.filter(c => ancho(c) > 8 && l.every(q => dist(q, c) > lejos)); if (!m.length) continue; const c = m[R() * m.length | 0]; l.push({ id: `${r}${mx}${my}${i}`, r, k, x: c.x, y: c.y }); return; } }); // con todo libre alrededor, para no cerrar el paso
  return l;
}
function recolecta(y, rnd = Math.random) { // vacía un yacimiento: { k material, n, g hallazgo o '', sube niveles }
  if (!listoYac(y)) return null; const o = OFICIO_DE[y.k], l = nivelOfi(o), k = y.r + '_' + y.k, n = 2 + (rnd() < .2 + l * .012) + (rnd() < l * .008), g = rnd() < .05 + l * .003 ? y.r + '_g' : ''; const d = ofi(); for (const i in d.y) if (G.wins - d.y[i] >= YAC.brota) delete d.y[i]; d.y[y.id] = G.wins;
  mete(k, n); suma('rec'); if (g) { mete(g, 1); suma('gem'); } return { k, n, g, sube: practica(o, xpYac(y.r)) };
}
const mete = (k, n) => { G.res[k] = (G.res[k] || 0) + n; }, tiene = l => l.every(([k, n]) => (G.res[k] || 0) >= n), gasta = l => { for (const [k, n] of l) G.res[k] -= n; }, listaMat = (r, o) => Object.entries(o).map(([i, n]) => [r + '_' + i, n]).sort((a, b) => /\d$/.test(a[0]) - /\d$/.test(b[0]));

// ---- Taller: la pieza que se quiera, con la calidad que se quiera ----
const DE_PIEZA = { arma: 'ml', casco: 'mh', capa: 'hl', amuleto: 'mh', anillo: 'ml', cinto: 'hm', botas: 'hl', reliquia: 'lm' }; // material principal y secundario de cada una
const CALIDAD = [null, { l: 1, a: 8, b: 5, m: 2, g: 0, o: 1 }, { l: 10, a: 12, b: 8, m: 4, g: 1, o: 2.2 }, { l: 25, a: 16, b: 11, m: 6, g: 3, j: 1, o: 4 }];
function piezaTaller(t, s, q) { const c = CALIDAD[q], b = recipe(t, s), r = partesMat(b.res[0][0])[0], [p, z] = DE_PIEZA[s]; return { l: c.l, gold: Math.round(b.gold * c.o), res: [[r + '_' + p, c.a], [r + '_' + z, c.b], [b.res[0][0], c.m], ...(c.g ? [[r + '_g', c.g]] : []), ...(c.j ? [[r + '_b', 1]] : [])] }; }
const puedeFabricar = (t, s, q) => { const c = piezaTaller(t, s, q); return nivelOfi('art') >= c.l && G.gold >= c.gold && G.inv.length < MAX_BOLSA && tiene(c.res); }, obraMaestra = () => Math.min(.15, nivelOfi('art') * .003);
function fabrica(t, s, e, q, rnd = Math.random) { // a veces sale mejor de lo pedido
  if (!puedeFabricar(t, s, q)) return null; const c = piezaTaller(t, s, q), arte = q < 3 && rnd() < obraMaestra(), it = { t, s, e, q: q + (arte ? 1 : 0) }; G.gold -= c.gold; gasta(c.res); G.inv.push(it); suma('fab'); return { it, arte, sube: practica('art', Math.round((14 + partesMat(c.res[0][0])[0] * 5) * [0, 1, 2, 4][q])) };
}
// ---- Cocina ----
const recetaDe = i => i === 'd' ? GOLOSINA : PLATOS[i], costeCocina = (r, i) => listaMat(r, recetaDe(i).pide), puedeCocinar = (r, i, n = 1) => nivelOfi('coc') >= recetaDe(i).l && tiene(costeCocina(r, i).map(([k, v]) => [k, v * n]));
function cocina(r, i) { if (!puedeCocinar(r, i)) return null; const R = recetaDe(i), k = r + '_' + i, n = R.da || 1; gasta(costeCocina(r, i)); mete(k, n); suma('coc'); return { k, n, sube: practica('coc', Math.round((10 + r * 4) * (i === 'd' ? 1 : 1 + R.l / 12))) }; }
function come(k) { const [r, i] = partesMat(k), P = PLATOS[i]; if (!P || !(G.res[k] > 0)) return null; G.res[k]--; return ofi().e = { k: i, r, n: P.dura }; } // la nueva sustituye a la que se llevara
const NADA = {}, comidaEn = r => { const e = G.ofi && G.ofi.e; return e && e.n > 0 && r <= e.r ? PLATOS[e.k] : NADA; };
function gastaComida(r) { const e = G.ofi && G.ofi.e; if (!e || comidaEn(r) === NADA) return null; if (!--e.n) G.ofi.e = null; return { k: e.r + '_' + e.k, n: e.n }; }

// ---- Cuánto vale cada cosa ----
const VALE = { b: 12, g: 9, d: 2.5, c: 9, e: 9, k: 10, n: 10, q: 30 }, valeMat = k => { const [r, i] = partesMat(k); return Math.max(1, Math.round((6 + (r * 20 + 10) * 1.6) * .45 * (VALE[i] || 1))); };

// ---- Pedidos: tres vecinos que necesitan algo; cambian cada ocho victorias ----
const PEDIDO = { n: 3, cada: 8 }, PIDEN = {
  m: [['El herrero del camino', 'Me he quedado sin metal a media herradura. El caballo no lo entiende.'], ['Una relojera ambulante', 'Con esto haré engranajes. Muchos. Demasiados, según mi hermana.'], ['El puente del norte', 'Le faltan clavos. Al puente, digo: yo solo soy quien lo cruza.']],
  l: [['La carpintera', 'Un tejado no se aguanta con buenas intenciones. Lo he probado.'], ['La posada', 'La chimenea no perdona y la clientela, menos.'], ['Un laudero', 'Si suena bien, será un laúd. Si no, será una silla.']],
  h: [['La curandera', 'Para la tos, para el susto y para el té de las cinco.'], ['La posada', 'La sopa de ayer salió sosa y me lo han dicho cantando.'], ['Un perfumista', 'No preguntes para quién es. Es para mí.']],
  d: [['Una niña con un perro', 'Se ha portado muy bien. Casi siempre. Hoy, un rato.'], ['El criador de la colina', 'Son doce y todas dicen que no han comido.']], p: [['Una caravana', 'Quedan tres días de camino y nadie quiere cocinar.'], ['La guardia del puente', 'Doce horas de pie y solo nos traen consejos.']],
  x: [['Un coleccionista', 'Lo quiero para una vitrina. De las que tienen luz.'], ['Una estudiosa', 'Es para un tratado. Llevo seis tomos y sigo en la introducción.']],
};
function pedidos(rnd = Math.random) {
  const o = ofi(), t = G.wins / PEDIDO.cada | 0; if (o.p && o.p.k === t) return o.p.l; const top = Math.max(0, REGIONS.findLastIndex((_, r) => regionAbierta(r))), coc = nivelOfi('coc'), van = new Set(), de = l => l[rnd() * l.length | 0]; o.p = { k: t, l: [] };
  for (let i = 0; i < PEDIDO.n; i++) { const r = rnd() < .7 ? Math.min(top, G.r) : rnd() * (top + 1) | 0, d = rnd(), libre = [...'mlh'].filter(q => !van.has(q)), c = !i || d < .55 ? de(libre.length ? libre : ['h']) : d < .72 && coc > 1 ? 'd' : d < .84 && coc > 4 ? de(Object.keys(PLATOS).filter(q => q !== 'q' && PLATOS[q].l <= coc)) : String(rnd() * 4 | 0); if (van.has(c)) { i--; continue; } van.add(c); const g = MAT[c] ? c : PLATOS[c] ? 'p' : 'x', n = g === 'p' ? 1 : g === 'd' ? 2 + (rnd() * 3 | 0) : 6 + (rnd() * 6 | 0); o.p.l.push({ q: rnd() * PIDEN[g].length | 0, k: r + '_' + c, n, h: 0, x: i === 2 ? 1 : 0 }); }
  return o.p.l;
}
const quienPide = p => { const c = partesMat(p.k)[1]; return PIDEN[MAT[c] ? c : PLATOS[c] ? 'p' : 'x'][p.q]; }, oficioDe = k => { const c = partesMat(k)[1]; return OFICIO_DE[c] || (c === 'd' || PLATOS[c] ? 'coc' : ''); };
const premioPedido = p => { const [r] = partesMat(p.k), o = oficioDe(p.k); return { oro: Math.round(valeMat(p.k) * p.n * 1.4), o, xp: o ? 15 + r * 5 : 0, g: p.x ? r + '_g' : '' }; }, puedeEntregar = p => !p.h && (G.res[p.k] || 0) >= p.n, pedidosListos = () => G.ofi && G.ofi.p && G.ofi.p.k === (G.wins / PEDIDO.cada | 0) ? G.ofi.p.l.filter(puedeEntregar).length : 0;
function entrega(i) { const p = pedidos()[i]; if (!p || !puedeEntregar(p)) return null; const q = premioPedido(p); gasta([[p.k, p.n]]); p.h = 1; G.gold += q.oro; if (q.g) { mete(q.g, 1); suma('gem'); } suma('ped'); return { ...q, sube: q.o ? practica(q.o, q.xp) : 0 }; }

// ---- Lo que viene de fuera ----
function validaOfi(o) {
  if (!o || typeof o !== 'object') return null; const a = { x: {}, y: {}, p: null, e: null }, n = (v, b) => entre(Math.floor(aNum(v)), 0, b), ob = v => v && typeof v === 'object' ? v : {};
  for (const k in OFICIOS) { const v = n(ob(o.x)[k], TOPE_OFI); if (v) a.x[k] = v; } for (const k in ob(o.y)) if (/^\d[0-2][0-2][0-3]$/.test(k)) a.y[k] = n(o.y[k], 1e9);
  const e = ob(o.e); if (typeof e.k === 'string' && Object.hasOwn(PLATOS, e.k) && n(e.n, PLATOS[e.k].dura)) a.e = { k: e.k, r: n(e.r, 9), n: n(e.n, PLATOS[e.k].dura) };
  const p = ob(o.p); if (Array.isArray(p.l) && p.l.length === PEDIDO.n && p.l.every(q => q && typeof q.k === 'string' && /^\d_[0-3mlhdcekn]$/.test(q.k))) a.p = { k: n(p.k, 1e9), l: p.l.map((q, i) => { const c = partesMat(q.k)[1]; return { q: n(q.q, PIDEN[MAT[c] ? c : PLATOS[c] ? 'p' : 'x'].length - 1), k: q.k, n: entre(aNum(q.n) | 0, 1, 12), h: q.h ? 1 : 0, x: i === 2 ? 1 : 0 }; }) }; return a;
}
