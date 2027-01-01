// Oficios: quién los practica está en gremios.js. Aquí, qué se recoge en cada región, cuánto se aprende, qué se fabrica en el taller, en la cocina y en la botica, las comidas, los elixires y los pedidos de los vecinos. No toca la pantalla: se prueba en Node (tests/oficios.js).
// G.ofi = { v: 2, x: lo aprendido en cada oficio, y: { yacimiento: victorias que había al vaciarlo }, p: { k tanda, l: pedidos }, e: comida que se lleva { k plato, r región, n victorias que quedan }, b: elixir que se ha bebido, igual, u: objetos únicos hechos, un bit por sitio en cada conjunto }
// Los materiales van en G.res junto a los de los monstruos, con su letra: 3_m es el mineral de la cuarta región
const MAT = { // por letra, uno de cada región: [nombre, dibujo, paleta]
  m: [['Cobre', 'ore', '#e08a4a'], ['Estaño verde', 'minerals', '#7fcf8a'], ['Sal azul', 'stone-block', 'a'], ['Plata negra', 'gold-nuggets', 'ace'], ['Hierro de turba', 'ore', '#b8a05a'], ['Ámbar bruto', 'mineral-heart', 'luz'], ['Cuarzo helado', 'crystal-bars', 'hie'], ['Jade lunar', 'minerals', '#5fe0c0'], ['Obsidiana', 'stone-block', '#c0506a'], ['Hierro de estrella', 'fragmented-meteor', 'tie']],
  l: [['Roble', 'log', 't'], ['Tejo', 'wood-pile', 'v'], ['Palma', 'half-log', 'luz'], ['Puntal viejo', 'wood-beam', '#b08a68'], ['Sauce', 'tree-branch', '#a8b86a'], ['Acacia', 'planks', '#e09050'], ['Abeto blanco', 'log', 'hie'], ['Pie de seta', 'trunk-mushroom', '#d07ae0'], ['Leño de brasa', 'burning-tree', 'f'], ['Rama sin sombra', 'dead-wood', 'som']],
  h: [['Manzanilla', 'daisy', 'luz'], ['Helecho susurro', 'fern', 'v'], ['Alga dulce', 'algae', 'a'], ['Liquen de farol', 'seedling', '#ffb04a'], ['Nenúfar', 'lotus', '#e8a0d8'], ['Flor de cactus', 'flower-star', '#ff5f8a'], ['Edelweiss', 'spoted-flower', 'hie'], ['Orquídea de luz', 'vanilla-flower', '#ff7ae0'], ['Flor de brasa', 'fire-flower', 'f'], ['Lirio mudo', 'trefoil-lily', 'som']],
  g: [['Gota de rocío', 'droplets', 'a'], ['Lágrima de musgo', 'cut-diamond', 'v'], ['Perla', 'oyster-pearl', '#f4d8f0'], ['Zafiro tiznado', 'saphir', 'tie'], ['Ojo de bruma', 'crystal-eye', 'vida'], ['Escarabajo de oro', 'gold-scarab', 'luz'], ['Corazón de hielo', 'mineral-heart', 'hie'], ['Semilla de luz', 'plant-seed', '#8fffcf'], ['Rubí de ascua', 'fire-gem', 'f'], ['Eco cristalizado', 'floating-crystal', 'som']],
  z: [['Moneda antigua', 'two-coins', '#d8b45a'], ['Cuenco tallado', 'bowl-spiral', 'v'], ['Ancla de bronce', 'anchor', 'a'], ['Casco de minero', 'mining-helmet', 'luz'], ['Campana hundida', 'ringing-bell', '#8fb0a0'], ['Tablilla de barro', 'stone-tablet', 't'], ['Colmillo de mamut', 'mammoth', 'hie'], ['Caracola petrificada', 'spiral-shell', '#e8a0ff'], ['Máscara de ceniza', 'carnival-mask', 'f'], ['Astrolabio roto', 'astrolabe', 'som']],
  d: [['Galleta de manzanilla', 'cookie', 't'], ['Bocado de helecho', 'sandwich', 'v'], ['Rollito de alga', 'sushis', 'a'], ['Pastel de liquen', 'cake-slice', 'luz'], ['Tarrina de nenúfar', 'cupcake', '#e8a0d8'], ['Miel de cactus', 'honey-jar', 'luz'], ['Polo de edelweiss', 'ice-pop', 'hie'], ['Caramelo de orquídea', 'candy-canes', '#ff7ae0'], ['Buñuelo de brasa', 'donut', 'f'], ['Suspiro de lirio', 'stairs-cake', 'som']],
}, TIPO_MAT = { m: 'Mineral', l: 'Madera', h: 'Planta', g: 'Hallazgo', z: 'Vestigio', d: 'Golosina para mascotas' };
const OFICIOS = {
  min: { n: 'Minería', k: 'm', ico: ['war-pick', 'a'], hace: 'Picar', d: 'Saca mineral de las vetas que hay por el mapa.' }, tal: { n: 'Tala', k: 'l', ico: ['wood-axe', 't'], hace: 'Talar', d: 'Saca madera de los árboles marcados.' },
  her: { n: 'Herboristería', k: 'h', ico: ['sickle', 'v'], hace: 'Recoger', d: 'Recoge plantas para la cocina, la botica y el taller.' }, arq: { n: 'Arqueología', k: 'z', ico: ['trowel', '#d8b45a'], hace: 'Excavar', d: 'Desentierra vestigios. Sin ellos no hay objeto único.' },
  art: { n: 'Herrería', pz: ['arma', 'casco'], ico: ['anvil-impact', 'f'], hace: 'Forjar', d: 'Hace armas y cascos, también los únicos.' }, joy: { n: 'Joyería', pz: ['amuleto', 'anillo', 'reliquia'], ico: ['gem-necklace', 'a'], hace: 'Engastar', d: 'Hace amuletos, anillos y reliquias, también los únicos.' }, sas: { n: 'Sastrería', pz: ['capa', 'cinto', 'botas'], ico: ['sewing-needle', '#e8a0d8'], hace: 'Coser', d: 'Hace capas, cinturones y botas, también los únicos.' },
  coc: { n: 'Cocina', ico: ['cooking-pot', 'f'], hace: 'Cocinar', d: 'Prepara comidas para el grupo y golosinas para las mascotas.' }, alq: { n: 'Alquimia', ico: ['bubbling-flask', 'vida'], hace: 'Destilar', d: 'Prepara elixires que hacen más fuerte al grupo en combate.' },
}, OFICIO_DE = { m: 'min', l: 'tal', h: 'her', z: 'arq' }, TALLERES = Object.keys(OFICIOS).filter(k => OFICIOS[k].pz), oficioPieza = s => TALLERES.find(k => OFICIOS[k].pz.includes(s));
// Comidas: se toman antes de luchar y duran unas cuantas victorias. No cambian el combate: solo lo que se saca de él. Alimentan en su región y en las anteriores
const PLATOS = {
  c: { n: 'Guiso', l: 1, dura: 15, ico: 'camp-cooking-pot', xp: .2, pide: { h: 4, l: 2, 1: 1 }, d: 'un 20 % más de experiencia' }, e: { n: 'Empanada', l: 5, dura: 15, ico: 'pie-slice', oro: .3, pide: { h: 4, l: 2, 2: 1 }, d: 'un 30 % más de coronas' },
  k: { n: 'Caldo', l: 10, dura: 15, ico: 'bubbling-bowl', mat: .4, pide: { h: 5, l: 2, 3: 1 }, d: 'más materiales de los monstruos' }, n: { n: 'Tarta de nido', l: 15, dura: 15, ico: 'nest-eggs', nido: 1, pide: { h: 5, l: 2, 0: 2 }, d: 'los huevos se calientan y las mascotas crecen el doble' },
  q: { n: 'Banquete', l: 30, dura: 24, ico: 'roast-chicken', xp: .15, oro: .2, mat: .25, nido: 1, pide: { h: 8, l: 4, 0: 2, 2: 2, g: 1 }, d: 'más experiencia, coronas y materiales, y mimos para el nido' },
};
// Elixires: se beben antes de luchar y duran unas cuantas victorias. Estos sí cambian el combate, y por eso solo valen luchando con el grupo propio: ni en compañía ni en la arena. pon retoca a cada héroe al empezar
const ELIXIRES = {
  r: { n: 'Furia', l: 1, dura: 12, ico: 'fizzing-flask', el: 'f', pide: { h: 4, m: 2, 0: 1 }, d: 'un 10 % más de daño', pon(u) { u.dan *= 1.1; } }, p: { n: 'Coraza', l: 4, dura: 12, ico: 'square-bottle', el: 't', pide: { h: 4, m: 3, 1: 1 }, d: 'un 15 % más de vida', pon(u) { u.hp = u.mhp = Math.round(u.mhp * 1.15); } },
  t: { n: 'Tino', l: 8, dura: 12, ico: 'standing-potion', el: 'luz', pide: { h: 5, l: 2, 2: 1 }, d: 'un 12 % más de crítico', pon(u) { u.crit = Math.min(80, u.crit + 12); } }, s: { n: 'Savia', l: 12, dura: 12, ico: 'heart-bottle', el: 'vida', pide: { h: 7, l: 2, 3: 1 }, d: 'curas y escudos un 20 % mejores', pon(u) { u.cur *= 1.2; u.esc *= 1.2; } },
  v: { n: 'Brisa', l: 20, dura: 12, ico: 'bottle-vapors', el: 'v', pide: { h: 6, m: 2, l: 2, z: 1 }, d: '1 PM más en cada turno', pon(u) { u.mpm++; u.pm++; } }, i: { n: 'Chispa', l: 28, dura: 12, ico: 'bubbling-flask', el: 'tie', pide: { h: 7, m: 3, g: 1, z: 1 }, d: 'un 4 % más por cada paso del ritmo y reacciones un 40 % más fuertes', pon(u) { u.comp += 4; u.chis += .4; } },
};
const GOLOSINA = { l: 1, da: 2, pide: { h: 3, 0: 1 } }, MAX_OFI = 50, YAC = { brota: 4, sitios: 5, da: 3 };
const ES_MAT = /^\d_[0-3bmlhgzdceknqrptsviRZETDMOPN]$/, partesMat = k => { const [r, i] = k.split('_'); return [+r, i]; };
function nombreMat(k) { const [r, i] = partesMat(k); return GEMAS[i] ? nombreGema(k) : MAT[i] ? MAT[i][r][0] : PLATOS[i] || ELIXIRES[i] ? `${(PLATOS[i] || ELIXIRES[i]).n} de ${MAT.h[r][0].toLowerCase()}` : ''; }

// ---- Nivel de cada oficio ----
const ofi = () => G.ofi || (G.ofi = { v: 2, x: {}, y: {}, p: null, e: null, b: null, u: [] }), pideOfi = l => 20 + l * 10, TOPE_OFI = (() => { let s = 0; for (let l = 1; l < MAX_OFI; l++) s += pideOfi(l); return s; })();
function vaOfi(k, g = G) { let x = (g.ofi && g.ofi.x[k]) || 0, l = 1; while (l < MAX_OFI && x >= pideOfi(l)) x -= pideOfi(l++); return { l, x: l < MAX_OFI ? x : 0, de: l < MAX_OFI ? pideOfi(l) : 0 }; }
const nivelOfi = (k, g) => vaOfi(k, g).l, mejorOficio = () => Math.max(...Object.keys(OFICIOS).map(nivelOfi)), peorOficio = () => Math.min(...Object.keys(OFICIOS).map(nivelOfi));
function practica(k, n) { const a = nivelOfi(k), x = ofi().x, q = quienHace(k); x[k] = Math.min(TOPE_OFI, (x[k] || 0) + Math.round(n * (q && afin(q, k) ? AFIN : 1))); const b = nivelOfi(k); if (b > a) ponNiveles(G); return b - a; } // a quien le va por su clase, le cunde más

// ---- Recoger ----
const xpYac = r => (10 + r * 4) * YAC.da, listoYac = y => { const v = G.ofi && G.ofi.y[y.id]; return v === undefined || G.wins - v >= YAC.brota; }, faltaYac = y => listoYac(y) ? 0 : YAC.brota - (G.wins - G.ofi.y[y.id]);
// Los yacimientos de un mapa son siempre los mismos: uno de cada clase, otro de lo que más abunde allí y una excavación. En la entrada de la mazmorra, dos y la excavación
function yacimientos(r, mx, my, map) {
  if (mx === 1 && my === 1) return []; const R = rng32(semillaDe(r, mx, my) * 7 + 3), hay = (x, y) => inGrid(x, y) && !map.get(K(x, y)), salidas = Object.values(EXITS), l = [], esp = 'mlh'[(mx + my * 3 + r + 6) % 3], clases = mx === 2 && my === 0 ? [esp, 'mlh'[(mx + my * 3 + r + 1) % 3], 'z'] : ['m', 'l', 'h', esp, 'z', ...(lugarDe(r, mx, my) === 'a' ? ['z', 'mlh'[(mx + my * 3 + r + 7) % 3]].slice(0, TIERRAS.prodigio) : [])], cifra = v => v < 0 ? 9 : v;
  const ancho = c => { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += hay(c.x + i, c.y + j); return n; }, base = CELLS.filter(c => hay(c.x, c.y) && c.x + c.y > 4 && c.x + c.y < 24 && Math.abs(c.x - c.y) < 7 && salidas.every(e => dist(e, c) > 2));
  clases.forEach((k, i) => { for (const lejos of [5, 4, 3, 2]) { const m = base.filter(c => ancho(c) > 8 && l.every(q => dist(q, c) > lejos)); if (!m.length) continue; const c = m[R() * m.length | 0]; l.push({ id: `${r}${cifra(mx)}${cifra(my)}${i}`, r, k, x: c.x, y: c.y }); return; } }); // con todo libre alrededor, para no cerrar el paso
  return l;
}
function recolecta(y, rnd = Math.random) { // vacía un yacimiento: { k material, n, g hallazgo o '', sube niveles }. De todo se saca a puñados: YAC.da veces la cuenta
  const o = OFICIO_DE[y.k]; if (!listoYac(y) || !veOficio(o)) return null; const l = nivelOfi(o), k = y.r + '_' + y.k, n = Math.round((2 + (rnd() < .2 + l * .012) + (rnd() < l * .008)) * YAC.da * cunde(o)), g = rnd() < .05 + l * .003 ? y.r + '_g' : ''; const d = ofi(); for (const i in d.y) if (G.wins - d.y[i] >= YAC.brota) delete d.y[i]; d.y[y.id] = G.wins;
  mete(k, n); suma('rec'); if (g) { mete(g, YAC.da); suma('gem'); } return { k, n, g, sube: practica(o, xpYac(y.r)) };
}
const mete = (k, n) => { G.res[k] = (G.res[k] || 0) + n; }, tiene = l => l.every(([k, n]) => (G.res[k] || 0) >= n), gasta = l => { for (const [k, n] of l) G.res[k] -= n; }, listaMat = (r, o) => Object.entries(o).map(([i, n]) => [r + '_' + i, n]).sort((a, b) => /\d$/.test(a[0]) - /\d$/.test(b[0]));

// ---- Talleres: la pieza que se quiera, con la calidad que se quiera. Lo único solo sale de aquí ----
const DE_PIEZA = { arma: 'ml', casco: 'mh', capa: 'hl', amuleto: 'mh', anillo: 'ml', cinto: 'hm', botas: 'hl', reliquia: 'lm' }; // material principal y secundario de cada una
const CALIDAD = [null, { a: 7, b: 5, m: 2, o: 1.25, x: 1 }, { a: 9, b: 6, m: 3, g: 1, o: 2.2, x: 2 }, { a: 12, b: 8, m: 5, g: 2, j: 1, o: 4, x: 4 }, { a: 12, b: 8, m: 5, g: 2, z: 5, o: 6, x: 7 }]; // a y b, materiales; m, de monstruo; g, hallazgos; j, trofeo del jefe; z, vestigios; o, oro; x, lo que enseña
const nivelPieza = (t, q) => Math.max(1, [0, 1, Math.min(10, t), Math.min(25, Math.ceil(t * 1.5)), t * 2][q]); // nivel de oficio: lo único pide 2 por cada conjunto
function piezaTaller(t, s, q) { // en los conjuntos pares, los últimos de cada región, una pieza única pide además el trofeo de su jefe
  const c = CALIDAD[q], b = recipe(t, s), r = partesMat(b.res[0][0])[0], [p, z] = DE_PIEZA[s], j = c.j || q === UNICO && t % 2 === 0; return { of: oficioPieza(s), l: nivelPieza(t, q), gold: Math.round(b.gold * c.o), res: conMat(oficioPieza(s), [...(c.z ? [[r + '_z', c.z]] : []), [r + '_' + p, c.a], [r + '_' + z, c.b], [b.res[0][0], c.m], ...(c.g ? [[r + '_g', c.g]] : []), ...(j ? [[r + '_b', 1]] : [])]) };
}
const puedeFabricar = (t, s, q) => { if (q === UNICO && !t) return false; const c = piezaTaller(t, s, q); return hayOficio(c.of) && nivelOfi(c.of) >= c.l && G.gold >= c.gold && G.inv.length < MAX_BOLSA && tiene(c.res); }, obraMaestra = o => Math.min(.15, nivelOfi(o) * .003) * conArte(o);
const hechoUnico = (t, s) => !!(G.ofi && G.ofi.u && G.ofi.u[t] >> PIEZAS_ORDEN.indexOf(s) & 1), cuantosUnicos = () => (G.ofi && G.ofi.u || []).reduce((a, m) => a + cuantasDe(m || 0), 0);
function fabrica(t, s, e, q, rnd = Math.random, w = '') { // a veces sale mejor de lo pedido: { it, arte, nueva: primera vez que se hace esa única, sube }
  if (!puedeFabricar(t, s, q)) return null; const c = piezaTaller(t, s, q), arte = q < (t ? UNICO : 3) && rnd() < obraMaestra(c.of), it = { t, s, e, q: q + (arte ? 1 : 0), ...(w && q + (arte ? 1 : 0) < UNICO ? { w } : {}) }, nueva = it.q === UNICO && !hechoUnico(t, s); G.gold -= c.gold; gasta(c.res); conArma(it); G.inv.push(it); suma('fab');
  if (it.q === UNICO) { suma('uni'); const o = ofi(), u = o.u ||= []; for (let i = u.length; i <= t; i++) u[i] = 0; u[t] |= 1 << PIEZAS_ORDEN.indexOf(s); } return { it, arte, nueva, sube: practica(c.of, Math.round((36 + partesMat(c.res[0][0])[0] * 12) * CALIDAD[q].x)) };
}
// ---- Cocina ----
const recetaDe = i => i === 'd' ? GOLOSINA : PLATOS[i], costeCocina = (r, i) => listaMat(r, recetaDe(i).pide), puedeCocinar = (r, i, n = 1) => nivelOfi('coc') >= recetaDe(i).l && tiene(costeCocina(r, i).map(([k, v]) => [k, v * n]));
function cocina(r, i) { if (!puedeCocinar(r, i)) return null; const R = recetaDe(i), k = r + '_' + i, n = R.da || 1; gasta(costeCocina(r, i)); mete(k, n); suma('coc'); return { k, n, sube: practica('coc', Math.round((15 + r * 6) * (i === 'd' ? 1 : 1 + R.l / 12))) }; }
function come(k) { const [r, i] = partesMat(k), P = PLATOS[i]; if (!P || !(G.res[k] > 0)) return null; G.res[k]--; return ofi().e = { k: i, r, n: P.dura }; } // la nueva sustituye a la que se llevara
const NADA = {}, comidaEn = r => { const e = G.ofi && G.ofi.e; return e && e.n > 0 && r <= e.r ? PLATOS[e.k] : NADA; };
function gastaComida(r) { const e = G.ofi && G.ofi.e; if (!e || comidaEn(r) === NADA) return null; if (!--e.n) G.ofi.e = null; return { k: e.r + '_' + e.k, n: e.n }; }

// ---- Botica: elixires para el combate ----
const costeElixir = (r, i) => conMat('alq', listaMat(r, ELIXIRES[i].pide)), puedeDestilar = (r, i) => hayOficio('alq') && nivelOfi('alq') >= ELIXIRES[i].l && tiene(costeElixir(r, i));
function destila(r, i) { if (!puedeDestilar(r, i)) return null; const k = r + '_' + i; gasta(costeElixir(r, i)); mete(k, 1); suma('eli'); return { k, n: 1, sube: practica('alq', Math.round((21 + r * 7.5) * (1 + ELIXIRES[i].l / 12))) }; }
function bebe(k) { const [r, i] = partesMat(k), E = ELIXIRES[i]; if (!E || !(G.res[k] > 0)) return null; G.res[k]--; return ofi().b = { k: i, r, n: duraElixir(E) }; }
const elixirEn = r => { const b = G.ofi && G.ofi.b; return b && b.n > 0 && r <= b.r ? ELIXIRES[b.k] : null; }, conElixir = (us, r) => { const E = elixirEn(r); if (E) for (const u of us) if (u.hero) E.pon(u); return us; }; // como la comida, hace efecto en su región y en las anteriores
function gastaElixir(r) { const b = G.ofi && G.ofi.b; if (!elixirEn(r)) return null; if (!--b.n) G.ofi.b = null; return { k: b.r + '_' + b.k, n: b.n }; }

// ---- De varias en varias ----
// Hacer n de una vez es hacerlas una a una: las mismas cuentas, la misma suerte y lo mismo aprendido. Se para en cuanto falte algo
const TANDAS = [1, 5, 10, 0], porMat = l => l.reduce((a, [k, n]) => Math.min(a, Math.floor((G.res[k] || 0) / n)), 999), porOro = c => c > 0 ? Math.max(0, Math.floor(G.gold / c)) : 999, porVeces = (l, n) => l.map(([k, v]) => [k, v * n]); // en TANDAS, 0 es todas las que se pueda
const cuantasPieza = (t, s, q) => { if (q === UNICO && !t) return 0; const c = piezaTaller(t, s, q); return !hayOficio(c.of) || nivelOfi(c.of) < c.l ? 0 : Math.max(0, Math.min(porMat(c.res), porOro(c.gold), MAX_BOLSA - G.inv.length)); };
const cuantasCocina = (r, i) => nivelOfi('coc') < recetaDe(i).l ? 0 : porMat(costeCocina(r, i)), cuantasElixir = (r, i) => !hayOficio('alq') || nivelOfi('alq') < ELIXIRES[i].l ? 0 : porMat(costeElixir(r, i)), cuantasTalla = r => { const c = costeTalla(r); return !hayOficio('joy') || nivelOfi('joy') < pideTalla(r) ? 0 : Math.min(porMat(c.res), porOro(c.gold)); };
const deTanda = (n, hay) => n ? Math.min(n, hay) : hay;
function enTanda(n, f) { const l = []; let sube = 0, q; while (l.length < n && (q = f())) { l.push(q); sube += q.sube; } return l.length ? { l, sube } : null; } // { l: lo que ha salido cada vez, sube: niveles ganados en total }

// ---- Cuánto vale cada cosa ----
const VALE = { b: 12, g: 9, z: 1.5, d: 2.5, c: 9, e: 9, k: 10, n: 10, q: 30, r: 8, p: 9, t: 9, s: 11, v: 13, i: 24 }, valeMat = k => { const [r, i] = partesMat(k); return Math.max(1, Math.round((6 + (r * 20 + 10) * 1.6) * .45 * (GEMAS[i] ? 20 : VALE[i] || 1))); };

// ---- Pedidos: tres vecinos que necesitan algo; cambian cada ocho victorias ----
const PEDIDO = { n: 3, cada: 8 }, PIDEN = {
  m: [['El herrero del camino', 'Me he quedado sin metal a media herradura. El caballo no lo entiende.'], ['Una relojera ambulante', 'Con esto haré engranajes. Muchos. Demasiados, según mi hermana.'], ['El puente del norte', 'Le faltan clavos. Al puente, digo: yo solo soy quien lo cruza.']],
  l: [['La carpintera', 'Un tejado no se aguanta con buenas intenciones. Lo he probado.'], ['La posada', 'La chimenea no perdona y la clientela, menos.'], ['Un laudero', 'Si suena bien, será un laúd. Si no, será una silla.']],
  h: [['La curandera', 'Para la tos, para el susto y para el té de las cinco.'], ['La posada', 'La sopa de ayer salió sosa y me lo han dicho cantando.'], ['Un perfumista', 'No preguntes para quién es. Es para mí.']],
  d: [['Una niña con un perro', 'Se ha portado muy bien. Casi siempre. Hoy, un rato.'], ['El criador de la colina', 'Son doce y todas dicen que no han comido.']], p: [['Una caravana', 'Quedan tres días de camino y nadie quiere cocinar.'], ['La guardia del puente', 'Doce horas de pie y solo nos traen consejos.']],
  z: [['El museo de la villa', 'Tenemos la vitrina, el cartel y la inauguración. Nos falta lo de dentro.'], ['Una nieta curiosa', 'Mi abuela jura que esto era suyo. Es de hace mil años, pero cualquiera le discute.']], y: [['Una exploradora', 'Me espera una cueva larga y un oso corto de vista. O eso espero.'], ['El boticario', 'Se me ha caído la estantería. Entera. No quiero hablar de ello.']],
  x: [['Un coleccionista', 'Lo quiero para una vitrina. De las que tienen luz.'], ['Una estudiosa', 'Es para un tratado. Llevo seis tomos y sigo en la introducción.']],
};
const tipoPedido = c => MAT[c] ? c : PLATOS[c] ? 'p' : ELIXIRES[c] ? 'y' : 'x';
function pedidos(rnd = Math.random) {
  const o = ofi(), t = G.wins / PEDIDO.cada | 0; if (o.p && o.p.k === t) return o.p.l; const top = Math.max(0, REGIONS.findLastIndex((_, r) => regionAbierta(r))), coc = nivelOfi('coc'), alq = hayOficio('alq') ? nivelOfi('alq') : 0, van = new Set(), de = l => l[rnd() * l.length | 0]; o.p = { k: t, l: [] };
  for (let i = 0; i < PEDIDO.n; i++) { const r = rnd() < .7 ? Math.min(top, G.r) : rnd() * (top + 1) | 0, d = rnd(), libre = [...'mlhz'].filter(q => !van.has(q)), suyas = libre.filter(q => veOficio(OFICIO_DE[q])), c = !i || d < .55 ? de(suyas.length ? suyas : libre.length ? libre : ['h']) : d < .72 && coc > 1 ? 'd' : d < .84 && coc > 4 ? de(Object.keys(PLATOS).filter(q => q !== 'q' && PLATOS[q].l <= coc)) : d < .92 && alq > 3 ? de(Object.keys(ELIXIRES).filter(q => q !== 'i' && ELIXIRES[q].l <= alq)) : String(rnd() * 4 | 0); if (van.has(c)) { i--; continue; } van.add(c); const g = tipoPedido(c), n = g === 'p' || g === 'y' ? 1 : g === 'd' ? 2 + (rnd() * 3 | 0) : 6 + (rnd() * 6 | 0); o.p.l.push({ q: rnd() * PIDEN[g].length | 0, k: r + '_' + c, n, h: 0, x: i === 2 ? 1 : 0 }); }
  return o.p.l;
}
const quienPide = p => { const c = partesMat(p.k)[1]; return PIDEN[tipoPedido(c)][p.q]; }, oficioDe = k => { const c = partesMat(k)[1]; return OFICIO_DE[c] || (c === 'd' || PLATOS[c] ? 'coc' : ELIXIRES[c] ? 'alq' : ''); };
const premioPedido = p => { const [r] = partesMat(p.k), o = oficioDe(p.k); return { oro: Math.round(valeMat(p.k) * p.n * 1.4), o, xp: o ? 15 + r * 5 : 0, g: p.x ? r + '_g' : '' }; }, puedeEntregar = p => !p.h && (G.res[p.k] || 0) >= p.n, pedidosListos = () => G.ofi && G.ofi.p && G.ofi.p.k === (G.wins / PEDIDO.cada | 0) ? G.ofi.p.l.filter(puedeEntregar).length : 0;
function entrega(i) { const p = pedidos()[i]; if (!p || !puedeEntregar(p)) return null; const q = premioPedido(p); gasta([[p.k, p.n]]); p.h = 1; G.gold += q.oro; if (q.g) { mete(q.g, 1); suma('gem'); } suma('ped'); return { ...q, sube: q.o ? practica(q.o, q.xp) : 0 }; }

// ---- Lo que viene de fuera ----
function validaOfi(o) {
  if (!o || typeof o !== 'object') return null; const a = { v: 2, x: {}, y: {}, p: null, e: null, b: null, u: [] }, n = (v, b) => entre(Math.floor(aNum(v)), 0, b), ob = v => v && typeof v === 'object' ? v : {};
  for (const k in OFICIOS) { const v = n(ob(o.x)[k], TOPE_OFI); if (v) a.x[k] = v; } if (o.v !== 2 && a.x.art) a.x.joy = a.x.sas = a.x.art; // antes un solo oficio hacía las ocho piezas: quien lo aprendió sabe ya los tres
  for (const k in ob(o.y)) if (/^\d[0-39][0-39][0-6]$/.test(k)) a.y[k] = n(o.y[k], 1e9);
  const e = ob(o.e); if (typeof e.k === 'string' && Object.hasOwn(PLATOS, e.k) && n(e.n, PLATOS[e.k].dura)) a.e = { k: e.k, r: n(e.r, 9), n: n(e.n, PLATOS[e.k].dura) };
  const b = ob(o.b); if (typeof b.k === 'string' && Object.hasOwn(ELIXIRES, b.k) && n(b.n, Math.round(ELIXIRES[b.k].dura * MAS_DURA))) a.b = { k: b.k, r: n(b.r, 9), n: n(b.n, Math.round(ELIXIRES[b.k].dura * MAS_DURA)) }; if (Array.isArray(o.u)) a.u = o.u.slice(0, TIERS.length).map((v, i) => i ? n(v, 255) : 0);
  const p = ob(o.p); if (Array.isArray(p.l) && p.l.length === PEDIDO.n && p.l.every(q => q && typeof q.k === 'string' && /^\d_[0-3mlhzdceknrptsv]$/.test(q.k))) a.p = { k: n(p.k, 1e9), l: p.l.map((q, i) => { const c = partesMat(q.k)[1]; return { q: n(q.q, PIDEN[tipoPedido(c)].length - 1), k: q.k, n: entre(aNum(q.n) | 0, 1, 12), h: q.h ? 1 : 0, x: i === 2 ? 1 : 0 }; }) }; return a;
}
