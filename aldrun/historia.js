// Historia: por dónde va cada capítulo, qué falta para seguir, sus combates con objetivo y lo que se gana al cerrarlos. No toca la pantalla: se prueba en Node (tests/historia.js).
// G.hist = { p: paso por el que va cada capítulo, n: lo que hay que recordar de ese paso, d: lo que se ha ido decidiendo }. En busca, n son las cosas ya recogidas (un bit cada una); en caza, las bajas que había al empezar.
const PAREJAS = [['rama', 'ascua'], ['zahir', 'bruna'], ['mar', 'dorna']], LETRAS = 'ALBA'; // quién acompaña ante la última puerta; la letra que aparece en los capítulos 2, 4, 6 y 8
const histNueva = () => ({ p: CAPITULOS.map(() => 0), n: CAPITULOS.map(() => 0), d: {} }), hist = () => G.hist || (G.hist = histNueva());
function validaHist(o) {
  if (!o || !Array.isArray(o.p)) return null; const h = histNueva(); h.p = h.p.map((_, r) => entre(aNum(o.p[r]) | 0, 0, CAPITULOS[r].p.length)); h.n = h.n.map((_, r) => Math.max(0, aNum(o.n && o.n[r]) | 0));
  for (const k in o.d || {}) if (/^(c\d{1,2}|y\d|apodo)$/.test(k)) h.d[k] = entre(aNum(o.d[k]) | 0, 0, 2); return h;
}
const elegido = () => (G && G.hist || {}).d || {}, nombreGente = id => GENTE[id].n.replace('{apodo}', elegido().c4 === 0 ? 'Próculo' : APODOS[elegido().apodo || 0]);
const conNombres = s => s.replaceAll('{n}', lider().name).replaceAll('{apodo}', APODOS[elegido().apodo || 0]);

const pasoDe = r => CAPITULOS[r].p[G.hist ? G.hist.p[r] : 0] || null, capHecho = r => !pasoDe(r), capitulosHechos = () => CAPITULOS.filter((_, r) => capHecho(r)).length; // sin paso: capítulo cerrado
const letrasVistas = () => [...LETRAS].map((l, i) => { const r = i * 2 + 1, k = CAPITULOS[r].p.findIndex(p => p.t === 'busca'); return (G.hist ? G.hist.p[r] : 0) > k ? l : ''; });
const capAbierto = r => regionAbierta(r) && (r < 9 || capitulosHechos() >= 9); // el último espera a que estén cerrados los otros nueve
const metaPaso = p => p.t === 'busca' ? p.d.length : p.t === 'caza' ? p.n : 1, cogidas = r => p1s(hist().n[r]), p1s = n => { let k = 0; for (; n; n >>= 1) k += n & 1; return k; };
function vaPaso(r) { const p = pasoDe(r); return !p ? 0 : p.t === 'busca' ? cogidas(r) : p.t === 'caza' ? entre((G.kills[r + '_' + p.i] || 0) - hist().n[r], 0, p.n) : p.t === 'jefe' && G.kills[r + '_b'] ? 1 : 0; }
const objetivo = r => { const p = pasoDe(r); return p && { p, r, o: p.t === 'vence' && ganada(r) ? `Habla con ${nombreGente(p.con)}` : conNombres(p.o), va: vaPaso(r), de: metaPaso(p), en: p.en || (p.t === 'jefe' ? [2, 0] : p.t === 'habla' ? [1, 1] : null) }; };
function avanzaHist(r) { // pasa al paso siguiente; si es el jefe y ya se le venció, también se da por hecho
  const h = hist(); if (h.p[r] >= CAPITULOS[r].p.length) return null; h.p[r]++; const p = pasoDe(r); h.n[r] = p && p.t === 'caza' ? G.kills[r + '_' + p.i] || 0 : 0; if (p && p.t === 'jefe' && G.kills[r + '_b']) { h.d['y' + r] = 1; return avanzaHist(r); } return p;
}
function revisaHist() { // después de cada combate: qué capítulos han avanzado porque ya están las bajas que hacían falta
  const l = []; CAPITULOS.forEach((_, r) => { const p = pasoDe(r); if (p && (p.t === 'caza' || p.t === 'jefe') && capAbierto(r) && vaPaso(r) >= metaPaso(p)) { avanzaHist(r); l.push(r); } }); return l;
}
function recogeHist(r, i) { // coge una de las cosas del paso: devuelve lo que se lee y si era la última. Los textos salen en su orden, se empiece por donde se empiece
  const p = pasoDe(r), h = hist(); if (!p || p.t !== 'busca' || i >= p.d.length || h.n[r] >> i & 1) return null; const k = cogidas(r); h.n[r] |= 1 << i; return { d: p.d[k], fin: k + 1 >= p.d.length };
}
function charlaPaso(r) { // lo que se dice al cumplir el paso en el que va el capítulo
  const p = pasoDe(r); if (!p) return []; return p.t === 'habla' && elegido()['y' + r] ? [['olmo', `Con ${jefeEl(r)} ya habías hablado, y en su idioma. La página lleva todo este tiempo en tu mochila.`], ...p.d] : p.d;
}
const ganada = r => !!G.visto['hg' + r]; // el combate del capítulo ya se ganó y solo falta lo que se dice después
const quienHabla = r => { const p = pasoDe(r); return p && (p.t === 'habla' || p.t === 'vence') ? p.con : null; };
const vecinoDe = r => r === 9 && (G.hist ? G.hist.p[9] : 0) < CAPITULOS[9].p.length - 1 ? null : CAPITULOS[r].q; // quién vive en el campamento; a la cronista no se la ve hasta el final

// ---- Premio al cerrar un capítulo ----
const RANURAS_CAP = ['amuleto', 'capa', 'cinto', 'botas', 'anillo'], premioCap = r => { const h = lider(), e = sendaDe(h), hay = Object.keys(SLOTS), s = RANURAS_CAP.filter(s => hay.includes(s)), l = s.length ? s : hay; return { xp: Math.round(mobXp(regHi(r)) * 8), gold: 150 + regHi(r) * 20, item: { t: Math.min(20, r * 2 + 1), s: l[r % l.length], e: e ? e.el : CLS[h.cls].els[0], q: 2 } }; };
function cierraCap(r) { // cobra el premio; la experiencia no pasa de un nivel por héroe
  const q = premioCap(r); G.gold += q.gold; if (G.inv.length < MAX_BOLSA) G.inv.push(q.item); else G.gold += Math.round(itemPrice(q.item) / 4); return { ...q, filas: grupo().map(h => filaXp(h, Math.min(q.xp, xpNeed(Math.min(MAXLV - 1, h.lvl))))) };
}

// ---- Combates con objetivo ----
const AGUANTE_CLAVE = 2.2, AGUANTE_COSA = 3.2; // vida de quien hay que proteger, en veces la de un héroe de su nivel
function aliadoDe(id, lvl, clave) { // un personaje de la historia que pelea por su cuenta, con un oficio de verdad y equipo corriente de su nivel
  const g = GENTE[id]; if (!g.cls) return mkUnit({ name: nombreGente(id), k: g.k, side: 0, aliado: 1, clave: clave ? 1 : 0, lvl, hp: 1, mhp: 1, mpa: 0, mpm: 0, ame: 1.1, spells: [] });
  const h = newHero(nombreGente(id), g.cls), T = TIERS.reduce((a, t, i) => t <= lvl ? i : a, 0); h.lvl = lvl; h.esp = g.esp; h.ele = 1; const e = CLS[g.cls].esp[g.esp]; h.tal = e.tal.slice(); h.pts = (lvl - 1) * 5; if (lvl > 1) for (const s in SLOTS) h.eq[s] = { t: T, s, e: e.el, q: 0 }; autoStats(h);
  return Object.assign(heroUnit(h), { k: g.k, aliado: 1, clave: clave ? 1 : 0 });
}
const vidaDe = (u, hp) => { u.hp = u.mhp = Math.round(hp); return u; };
function luchaHist(r, n = grupo().length, rnd = Math.random) { // enemigos, acompañantes y objetivo del paso «vence» en el que va el capítulo
  const p = pasoDe(r); if (!p || p.t !== 'vence') return null; const L = p.l, [lo, hi] = nivelZona(r, ...p.en), van = L.eligen ? PAREJAS[elegido()[L.eligen] || 0] : L.ali || [], lados = van.filter(id => id !== L.clave), foes = [], olas = [];
  const ali = [...lados.map(id => aliadoDe(id, hi)), ...(L.clave ? [aliadoDe(L.clave, hi, 1)] : [])]; for (const u of ali) if (u.clave) vidaDe(u, expHp(hi) * AGUANTE_CLAVE); if (L.cosa) ali.push(vidaDe(mkUnit({ name: L.cosa === 'hoguera' ? 'La hoguera' : 'La linterna del faro', look: L.cosa, side: 0, aliado: 1, clave: 1, cosa: 1, lvl: hi, mpa: 0, mpm: 0, ame: .8, spells: [] }), expHp(hi) * AGUANTE_COSA));
  const N = n + lados.length * .7, tanda = k => { const g = genGroup(r, lo, hi, N, rnd); return g.slice(0, Math.max(1, Math.round(g.length * k))).map(q => mobUnit(r, q.i, q.l)); };
  if (L.duelo) { const u = Object.assign(aliadoDe(L.duelo, hi), { side: 1, aliado: 0, clave: 1 }); u.dan *= .16 * (1 + .3 * (n - 1)) * expHp(hi) / expDmg(hi); foes.push(vidaDe(u, expDmg(hi) * 7 * (.55 + .5 * (n - 1)))); }
  else { if (L.jefe) { const u = mobUnit(r, L.jefe.i, hi); Object.assign(u, { name: L.jefe.n, clave: 1, s: L.jefe.s, du: u.du * 1.15 }); foes.push(vidaDe(u, u.mhp * L.jefe.k * (.8 + .5 * (n - 1)))); } if (!L.solo) foes.push(...tanda(L.jefe ? .7 : L.olas ? .75 : 1)); for (let i = 0; i < (L.olas || 0); i++) olas.push(tanda(.45)); }
  return { foes, ali, meta: { n: L.ronda || 0, olas }, pistas: L.pistas || 0, L };
}
function preparaHist(f, q) { // deja puesto el objetivo en un combate recién creado: quien hay que proteger, detrás; lo que hay que recoger, repartido por el medio
  f.meta = q.meta; f.pistas = q.pistas; for (const u of f.units.filter(u => u.clave && !u.side)) { u.x = -99; const l = f.starts[0].filter(c => !f.at(c.x, c.y)).sort((a, b) => a.x - a.y - b.x + b.y).slice(0, 7), c = l[f.rnd() * l.length | 0]; u.x = c.x; u.y = c.y; }
  const l = CELLS.filter(c => !f.solid(c.x, c.y) && !f.at(c.x, c.y) && c.x + c.y > 6 && c.x + c.y < 22 && Math.abs(c.x - c.y) < 6), van = []; for (let i = 0; i < q.pistas && l.length; i++) { const s = l.filter(c => van.every(v => dist(v, c) > 3)), c = saca(f, s.length ? s : l); van.push(c); f.zones.push({ z: 'pista', cosa: q.L.que || 'semilla', x: c.x, y: c.y, n: 0, t: SIEMPRE, fx: [], owner: { side: 1 } }); }
  return f;
}
function vaMeta(f) { // cómo va el objetivo: { va, de, k (0 a 1), t }
  const c = f.units.find(u => u.clave && !u.side), j = f.units.find(u => u.clave && u.side); if (!f.meta) return null;
  if (f.pistas) { const q = f.zones.filter(z => z.z === 'pista').length; return { va: f.pistas - q, de: f.pistas, k: 1 - q / f.pistas, t: `${f.pistas - q} de ${f.pistas}` }; }
  if (f.meta.n) { const v = Math.min(f.round, f.meta.n); return { va: v - 1, de: f.meta.n, k: (v - 1) / f.meta.n, t: `Ronda ${v} de ${f.meta.n}`, c }; }
  const u = j || c; return { va: 0, de: 1, k: j ? 1 - Math.max(0, u.hp) / u.mhp : Math.max(0, u.hp) / u.mhp, t: `${u.name}: ${Math.ceil(Math.max(0, u.hp) / u.mhp * 100)} %`, c, j };
}
