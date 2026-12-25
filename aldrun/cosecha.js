// Cosecha: los yacimientos en el mapa. Su figura en 3D, quién los señala, cómo se vacían y lo que se ve al recoger.
// Cada uno es lo propio de su región con las señales del oficio al lado: un pico, un hacha o una cesta. Vacío queda la escombrera, el tocón o los tallos cortados.
const COLOR_MENA = [['#e8843c', 1], ['#7fdc9a', 1], ['#7cc8ff', 5], ['#c4d0ea', 1], ['#d0a040', 1], ['#ffae2a', 5], ['#d4f4ff', 5], ['#4fe8b4', 5], ['#ff5a3a', 2], ['#a88cff', 2]], FONDO_MENA = [0, 0, 0, 0, 0, 0, 0, 0, '#2c2230', '#2a2450'];
const HERRAMIENTA = { // apoyadas en el suelo, junto al yacimiento
  m: (x, z, a) => mueve(junta([tinte(new T3.CylinderGeometry(.028, .034, .86, 7).translate(0, .43, 0), '#9a6a3c'), tinte(plano(mueve(new T3.ConeGeometry(.06, .34, 4), .2, .8, 0, 0, 0, -1.85, [1, 1, .7])), '#d4deea', 1), tinte(plano(mueve(new T3.ConeGeometry(.06, .34, 4), -.2, .8, 0, 0, 0, 1.85, [1, 1, .7])), '#d4deea', 1), tinte(new T3.BoxGeometry(.13, .1, .09).translate(0, .84, 0), '#7a8494', 1)]), x, 0, z, -.32, a, .1),
  l: (x, z, a) => mueve(junta([tinte(new T3.CylinderGeometry(.026, .034, .74, 7).translate(0, -.37, 0), '#b07a44'), tinte(mueve(new T3.CylinderGeometry(.15, .19, .05, 10, 1, false, -.75, 1.5), 0, -.06, .02, Math.PI / 2, 0, 0, [1, 1, 1]), '#dfe8f2', 1), tinte(new T3.BoxGeometry(.05, .12, .1).translate(0, -.06, 0), '#7a8494', 1)]), x, .3, z, 0, a, -1.9),
  h: (x, z) => mueve(junta([tinte(new T3.CylinderGeometry(.2, .14, .2, 12, 1).translate(0, .1, 0), '#c08a4a', 0, .5), tinte(mueve(new T3.TorusGeometry(.2, .026, 6, 16), 0, .2, 0, Math.PI / 2), '#8a5a2c'), tinte(mueve(new T3.TorusGeometry(.18, .018, 6, 14, Math.PI), 0, .2, 0), '#8a5a2c'), ...aros(5, (i, a) => tinte(mueve(new T3.IcosahedronGeometry(.07, 0), Math.cos(a) * .1, .21, Math.sin(a) * .1), i % 2 ? '#7fc04a' : '#a8d85a'))]), x, 0, z),
};
const lenos = (R, c, x, z, a) => [0, 1, 2].map(i => mueve(junta([tinte(new T3.CylinderGeometry(.085, .085, .52, 9).rotateX(Math.PI / 2), c, 0, .3), ...[1, -1].map(s => tinte(new T3.CylinderGeometry(.07, .07, .012, 9).rotateX(Math.PI / 2).translate(0, 0, .262 * s), claro(c, .55), 0, 0))]), x + (i - 1) * (i < 2 ? .18 : 0) + (i === 0 ? .02 : i === 1 ? -.02 : 0) + (i === 2 ? -.09 : 0), i === 2 ? .23 : .085, z, 0, a));
const petalos = (n, r, y, l, w, c, cod, abre, e = .28) => aros(n, (i, a) => tinte(mueve(new T3.SphereGeometry(1, 8, 5), Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, abre, [l, w * e, w]), c, cod, .12)); // corona de pétalos alrededor de un eje vertical
const FLORES = [ // la flor de cada región, de una en una: se plantan varias en la misma mata
  () => [...petalos(9, .1, .52, .085, .036, '#ffffff', 0, .1), tinte(mueve(new T3.SphereGeometry(.055, 9, 6), 0, .53, 0, 0, 0, 0, [1, .6, 1]), '#ffc21f')], null, null,
  () => [tinte(mueve(new T3.SphereGeometry(.085, 10, 8), 0, .5, 0, 0, 0, 0, [1, 1.25, 1]), '#ffc45a', 2, .1), ...petalos(4, .055, .56, .07, .05, '#7a8a5a', 0, .9)],
  () => [...petalos(8, .13, .3, .12, .055, '#ff9ad0', 0, .55), ...petalos(6, .07, .36, .11, .05, '#ffd0ea', 0, 1.05), tinte(new T3.SphereGeometry(.05, 8, 6).translate(0, .37, 0), '#ffd84a', 2)],
  () => [...petalos(8, .085, .5, .1, .045, '#ff3f7a', 0, .7), ...petalos(5, .04, .54, .08, .04, '#ff9ab8', 0, 1.1), tinte(new T3.SphereGeometry(.035, 8, 6).translate(0, .57, 0), '#ffe04a', 2)],
  () => [...petalos(7, .11, .42, .1, .042, '#ffffff', 5, .12), ...aros(4, (i, a) => tinte(new T3.SphereGeometry(.03, 7, 5).translate(Math.cos(a) * .035, .45, Math.sin(a) * .035), '#ffe89a'))],
  () => [...petalos(5, .09, .56, .11, .065, '#ff6ae0', 2, .35), tinte(mueve(new T3.ConeGeometry(.05, .13, 8), 0, .57, 0, Math.PI), '#ffe0fa', 2)],
  () => [...petalos(7, .07, .5, .13, .05, '#ff5a1f', 2, .8), ...petalos(5, .03, .57, .1, .04, '#ffc83a', 2, 1.15)],
  () => [...petalos(6, .07, .56, .14, .045, '#5a3fb8', 0, .75), ...petalos(6, .035, .6, .09, .03, '#c0a0ff', 2, 1.05)],
];
const MATA = { // la planta entera
  h(R, r, p) {
    const l = [], c = r === 9 ? ['#1c1840', '#3a3080', '#7a6ae0'] : r === 8 ? ['#2a1a1c', '#5a3028', '#a85a3a'] : r === 6 ? ['#5a7a8a', '#9ab8b8', '#e0f0ea'] : p.hojas[0];
    if (r === 1) return junta([hojarasca(R, ['#0f5a3a', '#3fae5a', '#b8f07a'], 13, 1, .15), ...aros(5, (i, a) => tinte(mueve(new T3.TorusGeometry(.055, .02, 5, 12, 4.6), Math.cos(a) * .16, .5 + i % 2 * .14, Math.sin(a) * .16, 0, a), '#d0ff8a', 2))]);
    if (r === 2) return junta([hojarasca(R, ['#0f5a5a', '#1fae9a', '#a0ffd8'], 14, .95, .1), ...aros(6, (i, a) => tinte(new T3.SphereGeometry(.055 + i % 3 * .012, 9, 7).translate(Math.cos(a) * .24, .2 + i % 3 * .15, Math.sin(a) * .24), '#6fe8ff', 5))]);
    if (r === 4) l.push(...aros(4, (i, a) => tinte(new T3.CircleGeometry(.26, 14, .4, 5.6).rotateX(-Math.PI / 2).rotateY(a).translate(Math.cos(a) * .3, .06 + i * .012, Math.sin(a) * .3), i % 2 ? '#4f9a4a' : '#6fb45a')));
    else l.push(hojarasca(R, c, 10, r === 6 ? .34 : .5, .12));
    const n = r === 4 ? 3 : 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .5, d = i ? .13 + R() * .17 : .02, s = .85 + R() * .5, x = Math.cos(a) * d, z = Math.sin(a) * d, f = FLORES[r](), alto = r === 4 ? .28 : .5; if (r !== 4) f.push(tinte(new T3.CylinderGeometry(.014, .02, alto, 5).translate(0, alto / 2, 0), c[1])); l.push(mueve(junta(f), x, 0, z, Math.sin(a) * d * .9, R() * 6, -Math.cos(a) * d * .9, s)); } return junta(l);
  },
  l(R, r, p) {
    if (r === 2) return PIEZAS.palmerita(R, p); if (r === 7) return setota(R, 1.7, '#b85ae8', '#a8ffe0', 1); if (r === 6) return mueve(PIEZAS.pino(R, p, .56), 0, 0, 0); if (r === 1) return PIEZAS.pino(R, p, .6);
    if (r === 3) return junta([...[-.42, .42].map(x => tinte(new T3.BoxGeometry(.17, 1.35, .17).translate(x, .67, 0), '#8a5f3a', 0, .4)), tinte(mueve(new T3.BoxGeometry(1.25, .18, .2), 0, 1.4, 0, 0, 0, .03), '#a5744a'), ...[-1, 1].map(s => tinte(mueve(new T3.BoxGeometry(.09, .5, .1), s * .26, 1.18, 0, 0, 0, -s * .8), '#7a5232')), tinte(mueve(roca(.24, 5, 1, .6), .1, .08, .1), p.roca)]);
    if (r === 5) { const t = tronco(R, 1, .13, .07, p.tronco, .5); return junta([t, ...[[0, 0, .52], [.34, -.12, .36], [-.3, -.18, .34]].map(([x, y, q], i) => copa(R, { r: q, alto: .34, x: t.punta[0] + x, y: 1.06 + y, z: t.punta[2] + (i - 1) * .2, n: 6, cols: ['#4a6a24', '#8aa83a', '#d8d86a'], hojas: 70, tam: .1 }))]); }
    if (r > 7) { const c = r === 8 ? '#3a2a2a' : '#3a3068', b = r === 8 ? '#ff7a2a' : '#b89aff', l = [tronco(R, 1.15, .17, .08, c, .35)]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(), y = .55 + i * .11, h = .5 - i * .035; l.push(tinte(mueve(new T3.CylinderGeometry(.012, .045, h, 6).translate(0, h / 2, 0), l[0].punta[0] * y * .7, y, l[0].punta[2] * y * .7, Math.sin(a) * .95, 0, -Math.cos(a) * .95), c), tinte(new T3.IcosahedronGeometry(.045, 0).translate(l[0].punta[0] * y * .7 + Math.cos(a) * Math.sin(.95) * h, y + Math.cos(.95) * h, l[0].punta[2] * y * .7 + Math.sin(a) * Math.sin(.95) * h), b, 2, 0)); } return junta(l); }
    if (r === 4) { const t = tronco(R, .95, .16, .09, p.tronco, .2), l = [t, copa(R, { r: .46, alto: .6, x: t.punta[0], y: 1.1, z: t.punta[2], n: 7, cols: ['#4a6a2a', '#8aa84a', '#d0d878'], hojas: 90, tam: .1 })]; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, h = .45 + R() * .3; l.push(tinte(mueve(new T3.ConeGeometry(.035, h, 4), t.punta[0] + Math.cos(a) * .44, 1.05 - h / 2, t.punta[2] + Math.sin(a) * .44, Math.PI), i % 2 ? '#9ab850' : '#7a9a40', 4)); } return junta(l); }
    return PIEZAS.arbolito(R, p);
  },
  m(R, r, p) {
    const [c, cod] = COLOR_MENA[r], f = FONDO_MENA[r] || oscuro(p.roca, .18), l = [tinte(mueve(roca(.44, 31 + r, 1, .95), 0, .28, 0), f, 0, .34), tinte(mueve(roca(.27, 47 + r, 1, .9), .38, .14, .16), claro(f, .1), 0, .3), tinte(mueve(roca(.2, 59 + r, 1, .9), -.36, .11, .22), f, 0, .3)], pepita = s => cod === 1 ? plano(new T3.IcosahedronGeometry(s, 0)) : plano(new T3.OctahedronGeometry(s, 0));
    for (let i = 0; i < 13; i++) { const a = i * 2.4 + R() * .5, e = .1 + R() * 1.15, q = .43, s = (cod === 1 ? .08 : .085) + R() * .045; l.push(tinte(mueve(pepita(s), Math.cos(a) * Math.cos(e) * q, .28 + Math.sin(e) * q * .92, Math.sin(a) * Math.cos(e) * q, R() * 3, a, R() * 3, cod === 1 ? 1 : [1, 1.9, 1]), i % 3 ? c : claro(c, .3), cod, .2)); }
    for (const [x, y, z] of [[.42, .32, .2], [-.38, .24, .26], [.1, .08, .5]]) l.push(tinte(mueve(pepita(.075), x, y, z, R(), R(), R()), c, cod)); return junta(l);
  },
};
const RESTO = { m: (R, r, p) => junta([[0, 0, .2], [.28, .12, .14], [-.26, .1, .15], [.06, -.28, .13], [-.08, .3, .11]].map(([x, z, s], i) => tinte(mueve(roca(s, 70 + i + r, 1, .6), x, s * .4, z), FONDO_MENA[r] || oscuro(p.roca, i % 2 * .16), 0, .3))), l: (R, r, p) => { const c = r === 7 ? '#f4e6cc' : r === 8 ? '#3a2a2a' : r === 9 ? '#3a3068' : p.tronco; return junta([tinte(new T3.CylinderGeometry(.16, .23, .24, 10).translate(0, .12, 0), c), tinte(new T3.CylinderGeometry(.14, .14, .02, 10).translate(0, .245, 0), claro(c, .5), 0, 0), ...lenos(R, c, .4, .16, .5)]); }, h: (R, r, p) => junta([hojarasca(R, r === 9 ? ['#1c1840', '#3a3080', '#7a6ae0'] : p.hojas[0], 7, .2, .12), ...aros(6, (i, a) => tinte(new T3.CylinderGeometry(.013, .018, .13, 5).translate(Math.cos(a) * .15, .065, Math.sin(a) * .15), '#8aa860'))]) };
for (let r = 0; r < 10; r++) for (const k of 'mlh') { COSAS['y' + k + r] = () => { const R = rng32(r * 97 + k.charCodeAt(0)); return junta([MATA[k](R, r, PALETAS[r]), HERRAMIENTA[k](...(k === 'm' ? [.12, .52, .5] : k === 'l' ? [.36, .34, .7] : [.42, .28])), ...(k === 'l' ? lenos(R, r === 7 ? '#f0e0c4' : r === 9 ? '#4a3f80' : PALETAS[r].tronco, -.42, .34, .9) : [])]); }; COSAS['v' + k + r] = () => RESTO[k](rng32(r * 53 + 5), r, PALETAS[r]); }

// ---- En el mapa ----
const figuraYac = y => ({ ...y, yac: 1, listo: listoYac(y), cosa: (listoYac(y) ? 'y' : 'v') + y.k + y.r });
function ponYacimientos() { const l = yacimientos(G.r, G.mx, G.my, mapa).map(figuraYac); for (const y of l) mapa.set(K(y.x, y.y), 3); return l; }
function quitaYacimientos() { if (MUN) for (const y of MUN.yac || []) mapa.delete(K(y.x, y.y)); } // en un combate estorbarían: el terreno vuelve a ser el de siempre
const lejosDeYac = (c, d = 1) => (MUN.yac || []).every(y => dist(y, c) > d), colorMat = y => MAT[y.k][y.r][2].startsWith('#') ? MAT[y.k][y.r][2] : { t: '#e0a860', f: '#ff8a4a', a: '#6ec4ff', v: '#a4e86a', luz: '#ffd76a', vida: '#a4f0b0', som: '#c49aff', san: '#ff7a88', hie: '#d0f4ff', tie: '#a4c8ff', ace: '#cfdce6' }[MAT[y.k][y.r][2]];
const yacEn = (px, py) => { let m = null, D = estrecho() || bajo() ? 30 : 34; for (const y of (MUN && MUN.yac) || []) { const [a, b] = M3.pantalla(y.x, y.listo && y.k === 'l' ? .7 : .35, y.y), d = Math.hypot(px - a, py - b); if (d < D) { D = d; m = y; } } return m; };
function aYac(y) { // va hasta él y lo vacía; si aún no ha brotado, lo dice
  if (!y.listo) { const n = faltaYac(y); suena('no'); return aviso(`${icoRecurso(y.r + '_' + y.k)}<span>${MAT[y.k][y.r][0]}: vuelve a brotar tras ${plural(n, 'victoria')}</span>`); }
  const l = DIRS.map(([a, b]) => ({ x: y.x + a, y: y.y + b })).filter(c => libre(c.x, c.y)).sort((a, b) => dist(a, MUN.lider) - dist(b, MUN.lider) || b.x + b.y - a.x - a.y), c = l[0] || cercana(y); camina(c.x, c.y, () => { if (dist(MUN.lider, y) > 2) return; mira_(MUN.lider, y.x, y.y); conRed(() => cosecha(y)); });
}
const GESTO = { m: ['chop', 'pica', 3], l: ['chop', 'tala', 3], h: ['use', 'corta', 2] };
async function cosecha(y) { // tres golpes, y lo que haya salido
  if (ocupado || !listoYac(y)) return; const m = MUN, L = m.lider, a = L.v.act, [clip, son, n] = GESTO[y.k], c = EF.cl(colorMat(y)), q = recolecta(y); if (!q) return; ocupado = true; guarda();
  try {
    for (let i = 0; i < n; i++) { a.una(clip, { v: 1.5, f: .08 }); await dormir(.3); suena(son, .8); const f = m.yac.find(z => z.id === y.id); if (f) f.golpe = 1; protege('un efecto', () => { if (y.k === 'h') EF.sueltos(y.x, .35, y.y, 'v', 5, 1.1); else EF.trozos(y.x, y.y, y.k === 'm' ? c : EF.cl('#c98f55'), 7, 2.6, .08); if (y.k === 'm') EF.chispas(y.x, .5, y.y, 'luz', 5, 2.4); if (y.k === 'l') EF.sueltos(y.x, 1, y.y, 'v', 3, .9); }); await dormir(.22); }
    if (MUN !== m) return; m.yac = m.yac.map(z => z.id === y.id ? figuraYac(y) : z); protege('un efecto', () => { EF.humo(y.x, .1, y.y, [.9, .85, .75], 5, .4); EF.onda(y.x, y.y, 'luz', 1.1, .5); if (q.g) { EF.suben(y.x, y.y, 'luz', 22, 1, 1); EF.columna(y.x, y.y, 'luz', .8, 2.4, .35); } });
    OV.salta(L, `+${q.n} ${resName(q.k)}`, { palabra: 1, c: '#fff0c0', t: 19 }); suena(q.g ? 'logro' : 'equipa', .8); if (q.g) aviso(`${icoRecurso(q.g)}<span><small>¡Un hallazgo!</small>${resName(q.g)}</span>`, 'logro'); avisaOficio(OFICIO_DE[y.k], q.sube); guarda(); protege('los logros', avisaLogros);
  } finally { if (MUN === m && modo === 'mundo') { ocupado = false; refresca(); } }
}
function avisaOficio(o, sube) { if (!o || !sube) return; const l = nivelOfi(o), O = OFICIOS[o]; PORDECIR.push([`${icoHtml('comun', ...O.ico)}<span><small>${O.n}</small>¡Nivel ${l}!</span>`, 1]); if (modo === 'mundo' && MUN) protege('un efecto', () => EF.subeNivel(MUN.lider.v)); }
function marcasYac() { for (const y of MUN.yac || []) if (y.listo) { const on = foco && foco.t === 'yac' && foco.y === y, k = .5 + .5 * Math.sin(performance.now() / 520 + y.x); M3.marca(2, y.x, y.y, colorMat(y), on ? 1 : .3 + k * .22, .66, 0, on ? 1 : 0); } }
function rotulosYac() { // señalado, su nombre; si no, solo el dibujo de lo que da
  for (const y of MUN.yac || []) { const on = foco && foco.t === 'yac' && foco.y === y; if (!y.listo && !on) continue; const [x, b] = M3.pantalla(y.x, y.listo ? y.k === 'l' ? 1.75 : 1.02 : .5, y.y), t = on ? 26 : 19, [g, i, p] = dibujoMat(y.r + '_' + y.k); OV.ico(g, i + '|' + p, x - t / 2, b - t - (on ? 20 : 0), t, on ? '#ffd76a' : '#0b0e1a'); if (on) OV.texto(y.listo ? MAT[y.k][y.r][0] : `Brota en ${plural(faltaYac(y), 'victoria')}`, x, b, 15, '#fff3c0'); }
}
