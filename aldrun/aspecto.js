// Aspecto en 3D de héroes, monstruos, invocaciones y vecinos. Para cambiar un modelo basta con tocar su línea aquí.
const T3 = THREE, V = (x, y, z) => new T3.Vector3(x, y, z);
// Casillas de color de KayKit (textura * 32 + celda): 0 caballero, 1 bárbaro, 2 mago, 3 pícaro, 4 esqueleto
const CODKK = {}; for (const c of [3, 4, 7, 10, 11, 12, 35, 43, 49, 67, 68, 75, 99, 106, 107, 131, 139]) CODKK[c] = 1; for (const c of [86, 159]) CODKK[c] = 2; for (const c of [2, 34, 66, 98, 130]) CODKK[c] = 3;
const pon = (o, l, c) => { for (const k of l) o[k] = c; return o; };
const TELA = [8, 18, 40, 41, 50, 72, 73, 105, 113], TELA2 = [79, 104], ADORNO = [74, 81], PELO = [1, 33, 65, 97], PIEL = [0, 32, 64, 87, 96];

// ---- Piezas hechas por código ----
function tinte(g, c, cod = 0, gr = .3) { // color por vértice con degradado vertical
  if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, a = new Uint8Array(p.count * 4), k = rgbDe(c), h = Math.max(1e-4, b.max.y - b.min.y);
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - b.min.y) / h; a.set([...repinta(k, 100 * (1 + gr * (t * 2 - 1.1)), 100), cod], i * 4); } g.setAttribute('aCol', new T3.BufferAttribute(a, 4, true)); return g;
}
const mueve = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { g.applyMatrix4(new T3.Matrix4().compose(V(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s))); return g; };
const une = l => T3.mergeGeometries(l), plano = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
function roca(r, sem, d = 1, apl = 1) { const R = rng32(sem), g = new T3.IcosahedronGeometry(r, d), p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e3)).join(); let f = m.get(k); if (!f) m.set(k, f = .78 + R() * .42); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * apl, p.getZ(i) * f); } return plano(g); }
const pieza = (g, o = {}) => { const m = new T3.Mesh(g, material({ rim: .4, ...o })); m.castShadow = true; return m; };
const enHueso = (a, h, o, x = 0, y = 0, z = 0, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); a.B[h].add(o); return o; };
const giro = (x, y, z) => new T3.Quaternion().setFromEuler(new T3.Euler(x, y, z));
// En la mano derecha y recto en reposo: un bastón no apunta al suelo
const empuna = (a, o, q, x = 0, y = 0, z = 0, s = 1) => { enHueso(a, 'handslot.r', o, x, y, z, s); a.recto.push([o, q]); return o; };
// En coordenadas del personaje ya en pie, pegado a un hueso: sirve con cualquier esqueleto
const alCuerpo = (a, h, o, x, y, z, s = 1, q = giro(0, 0, 0)) => { a.B[h].add(o); a.fijos.push([o, new T3.Matrix4().compose(V(x, y, z), q, V(s, s, s))]); return o; };
const suelta = (a, n) => pieza(rigida(a, n), { std: a.look.std });
function rigida(a, n) { const g = geoDe(a.m, [n], a.look.t, codDe(a.look), (a.look.ka || a.look.key) + n); if (!g.userData.r) { g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.userData.r = 1; } return g; }
function corona(c = '#ffc93d', gema = '#ff4f6a', r = .5) {
  const l = [tinte(new T3.CylinderGeometry(r, r * .92, r * .34, 20, 1, true), c, 1), tinte(new T3.TorusGeometry(r * .93, r * .07, 6, 20).rotateX(Math.PI / 2).translate(0, -r * .17, 0), c, 1)];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; l.push(tinte(new T3.ConeGeometry(r * .2, r * .5, 4).translate(Math.cos(a) * r * .97, r * .38, Math.sin(a) * r * .97), c, 1), tinte(new T3.IcosahedronGeometry(r * .11, 1).translate(Math.cos(a + .52) * r, 0, Math.sin(a + .52) * r), gema, 2)); }
  const m = pieza(une(l)); m.material.side = T3.DoubleSide; return m;
}
function sombrero(c, cinta, pluma) { const P = [[0, .5], [.3, .5], [.4, .44], [.43, .1], [.46, .04], [.86, .1], [.98, .17], [.96, .13], [.84, .03], [.42, -.04], [0, -.04]].map(([x, y]) => new T3.Vector2(x, y)).reverse(), l = [tinte(new T3.LatheGeometry(P, 22), c), tinte(new T3.CylinderGeometry(.445, .465, .13, 22, 1, true).translate(0, .12, 0), cinta, 1)]; for (let i = 0; i < 9; i++) l.push(tinte(mueve(new T3.IcosahedronGeometry(.11 - i * .006, 1), -.34 - i * .085, .28 + Math.sin(i * .36) * .28, -.24 - i * .055, 0, 0, .4, [1.4, .55, .5]), i > 6 ? '#ffffff' : pluma)); return pieza(une(l)); }
function flores(c1, c2) { const l = [tinte(new T3.TorusGeometry(.56, .055, 6, 22).rotateX(Math.PI / 2), '#4f9e4a')]; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, x = Math.cos(a) * .58, z = Math.sin(a) * .58, k = i % 3 ? c1 : c2, r = i % 3 ? .085 : .115; for (let j = 0; j < 5; j++) { const b = j / 5 * Math.PI * 2; l.push(tinte(mueve(new T3.IcosahedronGeometry(r, 0), x + Math.cos(b) * r * Math.sin(a), .04 + Math.sin(b) * r, z - Math.cos(b) * r * Math.cos(a), 0, 0, 0, .8), k)); } l.push(tinte(new T3.IcosahedronGeometry(r * .62, 1).translate(x * 1.1, .04, z * 1.1), '#ffd75e', 0)); } return pieza(une(l)); }
function reloj(c = '#ffcf5c') { // aro de relojero que flota a la espalda
  const g = new T3.Group(), l = [tinte(new T3.TorusGeometry(.78, .055, 8, 36), c, 1), tinte(new T3.TorusGeometry(.6, .022, 6, 36), c, 1)]; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; l.push(tinte(mueve(new T3.BoxGeometry(i % 3 ? .035 : .06, .13, .04), Math.sin(a) * .69, Math.cos(a) * .69, 0, 0, 0, -a), i % 3 ? c : '#7fe3ff', i % 3 ? 1 : 2)); }
  g.add(pieza(une(l))); const h1 = pieza(tinte(new T3.BoxGeometry(.05, .5, .035).translate(0, .22, 0), '#7fe3ff', 2)), h2 = pieza(tinte(new T3.BoxGeometry(.06, .34, .035).translate(0, .14, 0), '#bff3ff', 2)); g.add(h1, h2); g.gira = t => { h1.rotation.z = -t * 1.4; h2.rotation.z = -t * .23; }; return g;
}
function runas(c, n = 3, r = 1.05) { const g = new T3.Group(); for (let i = 0; i < n; i++) { const p = new T3.Group(), k = i % 3, l = [tinte(plano(new T3.CylinderGeometry(.2, .17, .09, 6).rotateX(Math.PI / 2).scale(1, 1.3, 1)), '#5d6b78')]; for (const [x, y, w, h, a] of [[[0, 0, .035, .28, 0], [.05, .06, .035, .16, -.8]], [[0, 0, .035, .26, .5], [0, 0, .035, .26, -.5]], [[-.05, 0, .035, .24, 0], [.05, 0, .035, .24, 0], [0, 0, .12, .035, .4]]][k]) for (const s of [1, -1]) l.push(tinte(mueve(new T3.BoxGeometry(w, h, .02), x, y, .05 * s, 0, 0, a), c, 2)); p.add(pieza(une(l))); p.f = i / n * Math.PI * 2; g.add(p); } g.gira = t => g.children.forEach(p => { const a = p.f + t * .9; p.position.set(Math.cos(a) * r, Math.sin(t * 2 + p.f) * .09, Math.sin(a) * r); p.rotation.y = -a + Math.PI / 2; }); return g; }
function cartas(p) { const l = []; for (let i = 0; i < 5; i++) { const a = (i - 2) * .3, x = -Math.sin(a) * .34, y = Math.cos(a) * .34; l.push(tinte(mueve(new T3.BoxGeometry(.24, .36, .012), x, y, i * .016, 0, 0, a), p ? i % 2 ? p.tela : p.adorno : '#fffdf2', 0, .1), tinte(mueve(new T3.OctahedronGeometry(.06, 0), x, y, i * .016 + .008, 0, 0, a, [1, 1.3, .25]), p ? p.luz : i % 2 ? '#d8243c' : '#2a2338', p ? 2 : 0, 0)); } return pieza(une(l)); }
function llama(c1 = '#ff7a1f', c2 = '#ffd84f') { const g = new T3.Group(), a = pieza(tinte(new T3.ConeGeometry(.17, .5, 7).translate(0, .2, 0), c1, 2)), b = pieza(tinte(new T3.ConeGeometry(.09, .32, 6).translate(0, .13, .03), c2, 2)); a.castShadow = b.castShadow = false; g.add(a, b); g.gira = t => { a.scale.set(1 + Math.sin(t * 13) * .12, 1 + Math.sin(t * 17) * .2, 1); b.scale.y = 1 + Math.cos(t * 19) * .25; g.rotation.y = t * 3; }; return g; }
const fijo3 = (n, t) => { const m = MODELOS.get(n); return pieza(geoDe(m, ['todo'], t, k => CODKK[k] || 0, n + JSON.stringify(t || 0))); };
const gira = (a, ...l) => { const f = a.tick; a.tick = (dt, t) => { if (f) f(dt, t); for (const o of l) o.gira(t); }; };

// ---- Gólem de rocas flotantes: modelo y animaciones hechos por código ----
function hazGolem(id, totem) {
  const H = [['raiz', -1, 0, 0, 0], ['cuerpo', 0, 0, totem ? .75 : 1.05, 0], ['cabeza', 1, 0, totem ? .92 : .68, totem ? 0 : .14], ['manoI', 0, .92, .78, .16], ['manoD', 0, -.92, .78, .16], ['pieI', 0, .36, .2, 0], ['pieD', 0, -.36, .2, 0]], cur = (n, d, f) => { const o = []; for (let i = 0; i < n; i++) o.push(...f(i / (n - 1))); return [n, o]; };
  const base = i => H[i].slice(2), P = (i, f, n = 13) => { const [k, v] = cur(n, 1, t => { const d = f(t); return base(i).map((x, z) => x + d[z]); }); return [i, 0, k, v]; }, R = (i, f, n = 13) => { const q = new T3.Quaternion(), e = new T3.Euler(), [k, v] = cur(n, 1, t => { const d = f(t); return q.setFromEuler(e.set(d[0], d[1], d[2])).toArray(); }); return [i, 1, k, v]; }, S = Math.sin, PI = Math.PI, gol = t => t < .4 ? -S(t / .4 * PI / 2) * .5 : t < .55 ? -.5 + (t - .4) / .15 * 1.5 : 1 - (t - .55) / .45;
  const a = {
    idle: [2.6, [P(1, t => [0, S(t * 2 * PI) * .05, 0]), P(2, t => [0, S(t * 2 * PI - .7) * .04, 0]), P(3, t => [0, S(t * 2 * PI - 1.2) * .08, 0]), P(4, t => [0, S(t * 2 * PI + .9) * .08, 0]), R(2, t => [0, S(t * 2 * PI) * .16, 0])]],
    walk: [.85, [P(1, t => [0, Math.abs(S(t * 2 * PI)) * .1, 0]), P(5, t => [0, Math.max(0, S(t * 2 * PI)) * .22, Math.cos(t * 2 * PI) * .3]), P(6, t => [0, Math.max(0, -S(t * 2 * PI)) * .22, -Math.cos(t * 2 * PI) * .3]), P(3, t => [0, 0, -Math.cos(t * 2 * PI) * .3]), P(4, t => [0, 0, Math.cos(t * 2 * PI) * .3]), R(1, t => [.1, S(t * 2 * PI) * .12, 0])]],
    attack: [.85, [P(4, t => { const k = gol(t); return k < 0 ? [0, -k * 1.7, k * .6] : [k * .6, -.3 * k, k * 1.15]; }), R(1, t => [gol(t) * .35, -gol(t) * .4, 0]), P(3, t => [0, 0, -gol(t) * .25])]],
    cast: [1, [P(3, t => [-.15 * S(t * PI), S(t * PI) * 1.05, .2 * S(t * PI)]), P(4, t => [.15 * S(t * PI), S(t * PI) * 1.05, .2 * S(t * PI)]), P(1, t => [0, S(t * PI) * .2, 0]), R(2, t => [-.3 * S(t * PI), 0, 0])]],
    hit: [.42, [R(1, t => [-S(t * PI) * .35, 0, S(t * PI) * .1]), P(1, t => [0, 0, -S(t * PI) * .22]), P(3, t => [S(t * PI) * .2, 0, 0]), P(4, t => [-S(t * PI) * .2, 0, 0])]],
    death: [.9, [1, 2, 3, 4].flatMap(i => {
      const y = i === 2 ? base(2)[1] - .1 : base(i)[1] - .3, dx = (i - 2.4) * .22, dz = [.1, .55, .3, -.2][i - 1], g = [[.6, 1, .4], [1.7, 1, -.8], [2, 1, 1], [-1.4, 1, 1.5]][i - 1];
      return [P(i, t => { const k = Math.min(1, t * 1.5); return [dx * k, -y * k * k, dz * k]; }), R(i, t => g.map(v => v * t))];
    })],
  };
  const m = { b: H.map(([n, p, x, y, z]) => [n, p, x, y, z, 0, 0, 0, 1, 1, 1, 1]), j: H.map((_, i) => i), a, h: [0, totem ? 2.35 : 2.25, 2], c: {}, ibm: new Float32Array(H.flatMap(() => new T3.Matrix4().elements)) };
  m.hace = (t = {}) => {
    const A = t.piedra || '#7d7a86', G = t.luz || '#7ff6ff', C = t.capa || claro(A, .25), L = [], put = (g, b, c, cod = 0, gr) => { g = tinte(g, c, cod, gr); const n = g.attributes.position.count; g.setAttribute('skinIndex', new T3.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 ? 0 : b), 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 ? 0 : 255), 4, true)); L.push(g); };
    if (totem === 2) { // farol de piedra con la llama dentro y dos ascuas que le dan vueltas
      const cub = (x, y, z, a, h, b) => mueve(new T3.BoxGeometry(a, h, b), x, y, z); put(plano(new T3.CylinderGeometry(.4, .5, .2, 6).translate(0, .1, 0)), 0, A); put(plano(new T3.CylinderGeometry(.15, .24, .52, 6).translate(0, .44, 0)), 0, A); put(plano(new T3.CylinderGeometry(.44, .24, .16, 6).translate(0, .76, 0)), 0, C);
      put(mueve(new T3.IcosahedronGeometry(.27, 2), 0, .42, 0, 0, 0, 0, [1, 1.35, 1]), 1, G, 2, 0); for (const x of [.3, -.3]) for (const z of [.3, -.3]) put(cub(x, .42, z, .09, .72, .09), 1, A); put(plano(new T3.ConeGeometry(.78, .42, 4, 1).rotateY(Math.PI / 4).translate(0, .98, 0)), 1, C); put(cub(0, .8, 0, .74, .07, .74), 1, A); put(mueve(new T3.IcosahedronGeometry(.1, 1), 0, 1.24, 0), 1, G, 2, 0);
      for (const b of [3, 4]) put(mueve(new T3.IcosahedronGeometry(.1, 1), 0, 0, 0, 0, 0, 0, [1, 1.5, 1]), b, G, 2, 0);
    }
    else if (totem === 3) { // hoguera: leña cruzada entre piedras, la lumbre que respira y dos pavesas que suben
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; put(mueve(roca(.17, 60 + i, 1, .8), Math.cos(a) * .66, .1, Math.sin(a) * .66), 0, C); } for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + .3; put(mueve(new T3.CylinderGeometry(.09, .11, 1, 7), Math.cos(a) * .24, .36, Math.sin(a) * .24, -Math.sin(a) * .62, 0, Math.cos(a) * .62), 0, A); }
      put(mueve(new T3.ConeGeometry(.42, 1.25, 9), 0, -.28, 0), 1, G, 2, .35); put(mueve(new T3.ConeGeometry(.26, .95, 8), .14, -.32, .12, .1, 0, -.12), 1, claro(G, .45), 2, .2); put(mueve(new T3.ConeGeometry(.24, .85, 8), -.18, -.36, .06, 0, 0, .16), 1, oscuro(G, .12), 2, .2); for (const b of [3, 4]) put(mueve(new T3.OctahedronGeometry(.085, 0), 0, 0, 0, 0, 0, 0, [1, 1.7, 1]), b, G, 2, 0);
    }
    else if (totem) { put(plano(new T3.CylinderGeometry(.44, .56, .62, 7).translate(0, .32, 0)), 0, A); put(plano(new T3.CylinderGeometry(.5, .42, .7, 7)), 1, C); for (const s of [1, -1]) put(mueve(new T3.IcosahedronGeometry(.09, 1), .17 * s, .08, .44, 0, 0, 0, [1.2, .7, .6]), 1, G, 2, 0); put(mueve(new T3.BoxGeometry(.3, .05, .08), 0, -.16, .43), 1, G, 2, 0); put(mueve(new T3.TorusGeometry(.36, .1, 8, 20, Math.PI * 1.25), 0, .12, 0, 0, 0, -Math.PI * .62), 2, G, 2, .1); for (const s of [3, 4]) put(roca(.2, s * 7), s, A); }
    else {
      put(roca(.62, 11, 1, .95), 1, A); put(mueve(roca(.4, 23), 0, .34, -.2), 1, C); put(mueve(roca(.36, 5), .5, .3, 0), 1, C); put(mueve(roca(.36, 6), -.5, .3, 0), 1, C); put(mueve(new T3.IcosahedronGeometry(.25, 1), 0, -.02, .48, 0, 0, 0, [1, 1, .55]), 1, G, 2, 0);
      put(roca(.36, 31, 1, .9), 2, A); for (const s of [1, -1]) put(mueve(new T3.IcosahedronGeometry(.075, 1), .14 * s, .03, .3, 0, 0, s * .3, [1.35, .75, .6]), 2, G, 2, 0); put(mueve(roca(.3, 8, 1, .5), 0, .2, -.02), 2, C);
      for (const [b, s] of [[3, 41], [4, 43]]) { put(roca(.36, s), b, A); put(mueve(roca(.2, s + 1), 0, .33, -.08), b, C); put(mueve(new T3.TorusGeometry(.26, .035, 6, 14), 0, .05, 0, 1.4, 0, 0), b, G, 2, 0); } for (const [b, s] of [[5, 51], [6, 53]]) put(roca(.25, s, 1, .8), b, A);
    }
    const g = une(L.map(g => { g.setAttribute('normal', g.attributes.normal); return g; })); return g;
  };
  MODELOS.pon(id, m);
}
hazGolem('golem'); hazGolem('totem', 1); hazGolem('farol', 2); hazGolem('hoguera', 3);

// ---- Héroes ----
const CUERPO = n => [n + '_Body', n + '_Arms', n + '_Legs'];
const ARMAZON = {
  baluarte: { p: [...CUERPO('Knight'), 'Knight_Head', 'Knight_Helmet', 'Knight_Cape', '1H_Sword', 'Badge_Shield'], alt: { attack: 'slice', cast: 'block', shoot: 'throw' }, t: h => ({ 12: '#ffd34d', 9: claro(h.col, .75), 14: '#ffd34d', 15: h.col, 'Badge_Shield:11': h.col, 'Badge_Shield:13': '#ffd34d' }) },
  saeta: { p: [...CUERPO('Rogue'), 'Rogue_Head_Hooded', 'Rogue_Cape', '2H_Crossbow'], alt: { attack: 'shoot', cast: 'use', idle: 'idle2', punch: 'kick' }, t: h => ({ 101: '#c9925e' }), x: a => { if (a.look.v.espalda) return; const q = fijo3('quiver'); enHueso(a, 'chest', q, .16, .3, -.36); q.rotation.set(.1, .2, .5); } },
  filo: { p: [...CUERPO('Rogue'), 'Rogue_Head', 'Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape', 'Knife', 'Knife_Offhand'], alt: { attack: 'dual', cast: 'throw', shoot: 'throw' }, t: h => ({ 146: oscuro(h.col, .25), 101: '#6b5a78', 102: '#4a3d5a', 104: oscuro(h.col, .35), 111: '#39324a', 115: '#39324a', 106: '#c9d6e8' }) },
  piromante: { p: [...CUERPO('Mage'), 'Mage_Head', 'Mage_Hat', 'Mage_Cape'], alt: { attack: 'cast', cast: 'raise' }, t: h => ({ 86: '#ffb02e', 74: '#7a1f1a', 81: '#ffcf4d', 79: oscuro(h.col, .5), 69: '#ffd34d' }), luz: 2.4, x: a => { const b = empuna(a, suelta(a, '2H_Staff'), giro(.12, 0, .34)), f = llama(); f.position.y = 1.32; f.scale.setScalar(1.3); b.add(f); gira(a, f); } },
  savia: { p: [...CUERPO('Mage'), 'Rogue_Head', 'Mage_Cape', 'Spellbook'], alt: { attack: 'cast', cast: 'raise' }, t: h => ({ 74: '#5fae5a', 81: '#5fae5a', 79: claro(h.col, .55), 82: '#ffe08a', 69: '#8fcf6a' }), x: a => { empuna(a, suelta(a, '1H_Wand'), giro(.75, 0, -.1), 0, 0, 0, 1.15); if (!a.look.v.casco) enHueso(a, 'head', flores(claro(a.look.col, .45), '#fff3c9'), 0, .74, .02, .93); } },
  domador: { p: [...CUERPO('Barbarian'), 'Barbarian_Head', 'Barbarian_Hat', 'Barbarian_Cape', '1H_Axe', 'Barbarian_Round_Shield'], alt: { attack: 'chop', cast: 'taunt', shoot: 'throw' }, t: h => ({ 39: '#6b4327', 46: '#6b4327', 42: '#f1e3c8' }) },
  cronista: { p: [...CUERPO('Mage'), 'Rogue_Head_Hooded', 'Mage_Cape', 'Spellbook_open'], alt: { attack: 'cast', cast: 'long' }, t: h => ({ 105: h.col, 74: oscuro(h.col, .35), 81: '#ffcf5c', 79: '#ffcf5c', 69: '#ffcf5c', 82: '#ffcf5c' }), x: a => { empuna(a, suelta(a, '1H_Wand'), giro(.75, 0, -.1), 0, 0, 0, 1.15); if (a.look.v.espalda) return; const r = reloj(); enHueso(a, 'chest', r, 0, .55, -.62, .98); gira(a, r); } },
  sanguino: { p: [...CUERPO('Barbarian'), 'Barbarian_Head', 'Skeleton_Warrior_Helmet', '2H_Axe'], alt: { attack: 'chop2', cast: 'taunt', idle: 'idle2', shoot: 'throw' }, t: h => ({ 39: '#4a2328', 42: '#c9b8a8', 146: h.col, 46: '#4a2328', 51: '#3a2226', 47: '#3a2226' }) },
  tahur: { p: [...CUERPO('Rogue'), 'Rogue_Head', 'Rogue_Cape'], alt: { attack: 'throw', cast: 'cheer', shoot: 'throw' }, t: h => ({ 104: '#5b2a6b', 105: h.col, 113: h.col, 101: '#8a5a34' }), x: a => { if (!a.look.v.casco) enHueso(a, 'head', sombrero('#5b2a6b', '#ffcf4d', a.look.col), 0, .72, -.03, .92).rotation.set(-.1, .3, .06); empuna(a, cartas(ROPA.MODA[a.look.v.arma]), giro(-.25, 0, 0), 0, .02, .1, 1.05); } },
  runico: { p: [...CUERPO('Knight'), 'Rogue_Head_Hooded', 'Knight_Cape'], alt: { attack: 'cast', cast: 'raise' }, t: h => ({ 105: h.col, 86: '#7dffe8', 3: '#7f93a3', 12: '#ffd98a', 9: '#e8f7f2', 15: oscuro(h.col, .1) }), luz: 2.2, x: a => { empuna(a, suelta(a, '2H_Staff'), giro(.1, 0, .2)); const r = runas(a.look.v.ropa > 0 ? ROPA.MODA[a.look.v.ropa].luz : '#7dffe8'); enHueso(a, 'chest', r, 0, .35, 0); gira(a, r); } },
};
const HTAL = 1.52;
// Qué color del conjunto lleva cada casilla. Se dice por partes del modelo para que las botas, el arma y la capa puedan ser de conjuntos distintos
const TRAJE = { 3: 'tela', 4: 'cuero', 6: 'cuero', 7: 'metal', 8: 'adorno', 9: 'adorno', 10: 'metal', 12: 'adorno', 15: 'tela2', 35: 'metal', 38: 'tela', 39: 'cuero', 40: 'adorno', 41: 'adorno', 42: 'adorno', 47: 'tela2', 55: 'cuero', 67: 'metal', 68: 'metal', 69: 'metal', 72: 'tela', 79: 'tela2', 80: 'adorno', 82: 'luz', 99: 'metal', 101: 'cuero', 102: 'cuero', 104: 'tela2', 105: 'tela', 111: 'tela2', 117: 'cuero' };
const CALZADO = { 3: 'metal', 6: 'cuero', 7: 'adorno', 15: 'tela2', 79: 'tela2', 83: 'cuero', 38: 'cuero', 42: 'adorno', 47: 'tela2', 51: 'cuero', 111: 'tela2', 115: 'cuero' }, HIERRO = { 11: 'metal', 13: 'cuero', 43: 'metal', 45: 'cuero', 48: 'adorno', 50: 'tela', 75: 'metal', 77: 'cuero', 81: 'tela', 82: 'luz', 86: 'luz', 106: 'metal', 107: 'metal', 109: 'adorno', 110: 'cuero', 112: 'tela' }, ESCUDO = { 11: 'tela', 13: 'adorno', 14: 'metal', 43: 'adorno', 44: 'tela', 46: 'tela2', 48: 'metal', 50: 'metal' };
const FILOS = ['1H_Sword', 'Knife', 'Knife_Offhand', '1H_Axe', '2H_Axe', '2H_Crossbow', '2H_Staff', '1H_Wand', 'Spellbook', 'Spellbook_open'], ESCUDOS = ['Badge_Shield', 'Barbarian_Round_Shield'], ROSTROS = [null, 'Knight_Head', 'Mage_Head', 'Barbarian_Head', 'Rogue_Head'];
function viste(L, h, c) { // cambia piezas, tintas y superficies de la figura según el aspecto del héroe
  const s = aspectoDe(h), v = L.v = leeAspecto(s), t = L.t, k = L.k = {}, prop = v.propio ? { tela: c.col, tela2: oscuro(c.col, .42) } : null, tono = i => v.traje ? { ...ROPA.MODA[i], ...prop } : ARNES.paleta(h.cls, i, c.col, v.propio), de = L.p[0].split('_')[0], pinta = (ps, mapa, m) => { for (const p of ps) for (const q in mapa) t[p + ':' + q] = m[mapa[q]]; }; let p = L.p;
  if (v.cara && p.includes('Rogue_Head_Hooded') && !v.casco) { p = p.concat('Skeleton_Rogue_Hood'); t[146] = c.col; } if (v.casco) p = p.filter(q => !/_(Helmet|Hat|Hood)$/.test(q)); if (v.casco || v.cara) p = p.map(q => /_Head(_Hooded)?$/.test(q) ? ROSTROS[v.cara] || (q === 'Rogue_Head_Hooded' ? 'Rogue_Head' : q) : q); if (v.capa) p = p.filter(q => !/_(Cape|Cloak)$/.test(q)); L.p = p;
  if (v.ropa > 0) pinta([de + '_Body', de + '_Arms'], TRAJE, tono(v.ropa)); if (v.botas > 0) pinta([de + '_Legs'], CALZADO, tono(v.botas));
  if (v.arma > 0) { const m = tono(v.arma), f = v.q > 1 ? { ...m, metal: mezcla(m.metal, m.luz, v.q > 2 ? .75 : .4) } : m; pinta(FILOS, HIERRO, f); pinta(ESCUDOS, ESCUDO, m); if (v.q > 1) for (const n of FILOS) for (const q of [11, 43, 107, 75]) k[n + ':' + q] = 5; for (const n of FILOS) k[n + ':82'] = 2; }
  L.ka = 'a' + [h.cls, c.col, v.arma, v.q]; L.key = 'h' + [h.cls, c.col, c.hair, c.skin, s.slice(0, 10)]; if (v.casco > 0 || v.capa > 0 || v.ropa > 0 || v.botas > 0 || v.espalda > 0) L.cose = () => v.traje ? ROPA.piezas(v, prop) : ARNES.piezas(h.cls, v, c.col); if (v.aura > 0) { const x = L.extra; L.extra = a => { if (x) x(a); gira(a, ROPA.aura(a, v.aura)); }; } if (v.casco > 0) { const A = v.traje ? { alto: ROPA.alto[v.casco], pelo: ROPA.pelo[v.casco], capucha: ROPA.capucha[v.casco] && ROPA.MODA[v.casco].tela2 } : { alto: ARNES.alto(h.cls, v.casco), pelo: ARNES.pelo(h.cls, v.casco), capucha: ARNES.capucha(h.cls, v.casco, c.col, v.propio) }; L.copete = A.alto; L.pelo = A.pelo; if (A.capucha) { L.p = L.p.concat('Skeleton_Rogue_Hood'); t[146] = A.capucha; } } return L;
}
function lookHeroe(h) {
  const A = ARMAZON[h.cls], c = { col: h.col || CLS[h.cls].col, hair: h.hair || '#5a3825', skin: h.skin || '#f2c39b' }, t = {}; pon(t, TELA, c.col); pon(t, TELA2, oscuro(c.col, .28)); pon(t, ADORNO, claro(c.col, .35)); pon(t, PELO, c.hair); pon(t, PIEL, c.skin); Object.assign(t, A.t ? A.t(c) : 0);
  return viste({ m: 'heroes', p: A.p, t, h: HTAL, h0: 2.42, b0: 0, alt: { run: 'run', ...A.alt }, extra: A.x, col: c.col, luz: A.luz, heroe: 1 }, h, c);
}

// ---- Monstruos: clave región_índice ----
const CUAD = k => ({ Head: k, 'FrontShoulder.L': [1.45, .82, 1.45], 'FrontShoulder.R': [1.45, .82, 1.45], 'BackLeg.L': [1.4, .82, 1.4], 'BackLeg.R': [1.4, .82, 1.4] }), pel = (m, h, t, o) => ({ m, h, t: { Eye_White: '#ffffff', Eyes: '#ffffff', ...t }, ...o }), gel = (m, h, a, b, o) => ({ m, h, t: { Eye_White: '#ffffff', Pink_Main: a, Pink_Secondary: b, Main: a, Main_Dark: b, Green_Main: a }, k: { Pink_Main: 3, Pink_Secondary: 3, Main: 3, Main_Dark: 3, Green_Main: 3 }, ...o }), GOL = (h, piedra, capa, luz, o) => ({ m: 'golem', h, t: { piedra, capa, luz }, luz: 2.2, ...o });
const cor = (h, y, s, c, g) => a => enHueso(a, h, corona(c, g), 0, y, 0, s), ESQ = (n, t, extra = [], o) => ({ m: 'heroes', p: [n, ...extra], t, h0: 2.42, b0: 0, h: 1.5, luz: 2.6, alt: { attack: 'chop', idle: 'combat', cast: 'raise', death: 'death' }, ...o });
const BICHOS = {
  '0_0': gel('slime_pink', .92, '#4fd6a0', '#2c9f7d'), '0_1': pel('fox', 1.02, { Main: '#e0692a', Main_Light: '#ffe9cf' }, { hs: CUAD(1.55) }), '0_2': pel('blob_bird', 1.02, {}), '0_3': pel('mushroom_imp', 1.12, { MushroomKing_Main: '#e2382f', MushroomKing_Secondary: '#f6dfc2' }),
  '0_b': gel('slime_horned', 2.15, '#22c08f', '#12805f', { t: { Main: '#22c08f', Main_Dark: '#12805f', Horns: '#ffe7a8', Teeth: '#ffffff' }, extra: cor('Head', .82, 1.25) }),
  '1_0': pel('wolf', 1.12, { Main: '#5f8a52', Main_Light: '#d5e8a8' }, { hs: CUAD(1.5) }), '1_1': gel('slime_spiky', 1.12, '#5a9a2c', '#5a9a2c', { k: {} }), '1_2': pel('fluffy_flyer', 1.0, { Alpaking_Main: '#8d6237', Alpaking_Secondary: '#f2cf8a', Wings: '#b58a58' }, { y: .35 }), '1_3': pel('stag', 1.8, {}, { hs: CUAD(1.25) }),
  '1_b': pel('alien_big', 2.6, { Alien_Main: '#8a2f74', Alien_Secondary: '#69c43f' }),
  '2_0': pel('crab', 1.0, {}), '2_1': pel('blob_bird', 1.02, { Birb_Main: '#eef3f6', Birb_Secondary: '#8fa5b5', Birb_Beak: '#ff9a2e' }), '2_2': pel('jelly_flyer', 1.4, { Glub_Main: '#e06fc8', Wings: '#ffd0f4' }, { y: .3, rim: 1.2 }), '2_3': pel('skeleton_crew', 1.42, {}),
  '2_b': pel('pirate', 2.5, {}),
  '3_0': pel('demon_blue', 1.35, { BlueDemon_Main: '#8a6a52', BlueDemon_Secondary: '#e8c79a' }), '3_1': GOL(1.65, '#5f5a60', '#7d747a', '#ff8a2e'), '3_2': pel('bat', 1.25, { Main: '#6a3a86', Belly: '#e39ad0' }, { y: .3 }), '3_3': gel('slime_spiky', 1.12, '#2f7fd8', '#2f7fd8', { rim: 1.4 }),
  '3_b': GOL(2.75, '#38333d', '#55505c', '#ffa022', { luz: 3 }),
  '4_0': pel('armored_bee', 1.05, { Armabee_Main: '#3f5a24', Armabee_Secondary: '#d6ee4f', Wings: '#dff5c9' }, { y: .4 }), '4_1': pel('ghost', 1.25, { Ghost_Main: '#4fe0c4' }, { y: .3, k: { Ghost_Main: 2, Eye_White: 0, Eye_Black: 3 }, luz: .55, rim: 1.4 }), '4_2': pel('frog', .82, { Green: '#6fa52c', Yellow: '#f0de6a' }, { hs: { Head: 1.3 } }), '4_3': pel('blob_wizard', 1.35, { Wizard_Main: '#4b2f74', Wizard_Secondary: '#b9f25a' }),
  '4_b': pel('ghost_skull', 2.6, { Ghost_Main: '#3f5fa8', Ghost_Secondary: '#efffc4' }, { y: .25, k: { Ghost_Main: 0, Ghost_Secondary: 2 }, luz: .35, rim: 2 }),
  '5_0': pel('raptor', 1.12, { LightBrown: '#ffd27a', Brown: '#c0532f' }, { hs: { Head: 1.55, Tail1: .72 } }), '5_1': ESQ('Skeleton_Minion', { 137: '#e6d3a3', 159: '#4fe3ff', 133: '#3f9fb0' }, ['Skeleton_Minion_Cloak'], { alt: { attack: 'punch', idle: 'combat', cast: 'taunt' } }), '5_2': pel('imp', 1.15, { Demon_Main: '#f08a24', Black: '#7a2f12' }, { y: .3, rim: 1.3 }), '5_3': pel('triceratops', 1.02, { LightBrown: '#ffe39a', Purple: '#e0a522', Brown: '#8a5a1c' }, { hs: { Head: 1.3, Tail1: .7 } }),
  '5_b': ESQ('Skeleton_Mage', { 146: '#e0a922', 137: '#f0dfb2', 149: '#1f9e95', 145: '#1f9e95', 159: '#5ff5ff', 135: '#1f7e78' }, [], { h: 2.6, extra: a => { enHueso(a, 'head', corona('#ffcf3d', '#2fe0d0', .5), 0, .93, -.03, 1); enHueso(a, 'handslot.r', fijo3('Skeleton_Staff')); }, alt: { attack: 'cast', idle: 'idle', cast: 'raise' } }),
  '6_0': pel('husky', 1.12, { Material: '#eef5fa', 'Material.001': '#9fc4de', 'Material.006': '#ffffff' }, { hs: CUAD(1.4) }), '6_1': GOL(1.7, '#7fc4ea', '#ffffff', '#eaffff', { rim: 1.3 }), '6_2': pel('dragon_whelp', 1.05, { Dragon_Main: '#6fa8e8', Dragon_Secondary: '#eaf8ff', Dragon_Horn: '#ffffff' }, { y: .4 }), '6_3': pel('blob_yeti', 1.25, { Yeti_Main: '#eef4fb', Yeti_Secondary: '#6a8fd0', Teeth: '#ffffff' }),
  '6_b': pel('yeti', 2.75, { Yeti_Main: '#f6fbff', Yeti_Secondary: '#4fa8e8' }, { extra: cor('Head', .95, 1.05, '#bfeaff', '#5fd0ff') }),
  '7_0': pel('mushroom_king', 1.55, { MushroomKing_Main: '#e8489a', MushroomKing_Secondary: '#ffe3b8', Orc_Main: '#7a4fc0' }), '7_1': pel('pebble_flyer', 1.02, { Goleling_Main: '#2fbf72', Goleling_Secondary: '#1f6f5a' }, { y: .4 }), '7_2': pel('blob_alien', 1.35, { Alien_Main: '#2f8f4a', Alien_Secondary: '#ff5470' }), '7_3': gel('slime_green', 1.05, '#c04fe0', '#c04fe0', { rim: 1.5 }),
  '7_b': pel('trex', 2.35, { Green: '#3a2a78', LightGreen: '#6a4fd0', LightYellow: '#5ff0c8' }, { hs: { Head: 1.25, Tail1: .7 }, k: { LightYellow: 2, Eye_White: 0 }, luz: .5, extra: a => { const L = []; for (let i = 0; i < 8; i++) { const s = .16 + (i * 37 % 10) / 55, x = Math.sin(i * 2.4) * .2, z = .5 - i * .17, y = -.05 - Math.abs(x) * .4; L.push(tinte(mueve(new T3.CylinderGeometry(.16, .22, 1.1, 6).translate(0, .4, 0), x, y, z, -.2, 0, -x * 1.6, s), '#f3e6ff'), tinte(mueve(new T3.SphereGeometry(.8, 12, 6, 0, 7, 0, 1.6).translate(0, .8, 0), x, y, z, -.2, 0, -x * 1.6, s), i % 3 ? '#7fffd0' : '#ff7ad9', 2)); } alCuerpo(a, 'Torso', pieza(une(L), { rim: 1 }), 0, 1.72, -.1); } }),
  '8_0': pel('dragon_whelp', 1.08, { Dragon_Main: '#d8382a', Dragon_Secondary: '#ffc25a', Dragon_Horn: '#4a2a2a' }, { y: .4 }), '8_1': ESQ('Skeleton_Warrior', { 131: '#4a4552', 137: '#7a6a66', 146: '#c23a1c', 159: '#ffb04a', 150: '#8f2a1c', 134: '#4a4552' }, ['Skeleton_Warrior_Helmet', 'Skeleton_Warrior_Cloak'], { h: 1.6, extra: a => { enHueso(a, 'handslot.r', fijo3('Skeleton_Axe')); enHueso(a, 'handslot.l', fijo3('Skeleton_Shield_Large_A')); } }), '8_2': pel('dino', 1.35, { Dino_Main: '#f07a24', Dino_Secondary: '#ffe07a' }), '8_3': gel('skull_hopper', 1.05, '#5a3a3a', '#5a3a3a', { t: { Main: '#e8c9a0', Main_Light: '#ff7a22' }, k: { Main_Light: 2 }, luz: 1.3 }),
  '8_b': pel('dragon', 3.0, { Dragon_Main: '#7a1428', Dragon_Secondary: '#ffab2e', Dragon_Horn: '#ffe9c0' }, { y: .3, k: { Dragon_Secondary: 0 }, rim: 1.1 }),
  '9_0': GOL(1.7, '#454070', '#6a63a0', '#5ff0ff'), '9_1': pel('ghost', 1.3, { Ghost_Main: '#4a2f86' }, { y: .3, k: { Eye_White: 2, Eye_Black: 3 }, t: { Ghost_Main: '#4a2f86', Eye_White: '#ff6ac0' }, rim: 2.2 }), '9_2': pel('blob_alien', 1.35, { Alien_Main: '#5a34b0', Alien_Secondary: '#4fe0f0' }, { rim: 1.3 }), '9_3': pel('wyvern', 1.45, { Main: '#34387a', Belly: '#8fe8ff', Claws: '#e8f4ff', Eyes: '#ff5fc0' }, { y: .25, k: { Eyes: 2, Belly: 2 }, luz: .5, rim: 1.3 }),
  '9_b': pel('demon', 3.0, { Demon_Main: '#241640', Black: '#ff3f8f' }, { k: { Black: 2, Eye_White: 2, Eye_Black: 3 }, t: { Demon_Main: '#241640', Black: '#ff3f8f', Eye_White: '#ffd0ea' }, luz: 1.5, rim: 2.6 }),
};
const ALIADOS = {
  lobo: pel('wolf', 1.05, { Main: '#7f8796', Main_Light: '#e4e9f2' }, { hs: CUAD(1.5) }), halcon: pel('fluffy_flyer', .95, { Alpaking_Main: '#b5652c', Alpaking_Secondary: '#ffe2ac', Wings: '#d99a5c' }, { y: .4 }), oso: pel('triceratops', 1.05, { LightBrown: '#e8cfa0', Purple: '#8a5a3a', Brown: '#4f3424' }, { hs: { Head: 1.3, Tail1: .7 } }),
  totem: { m: 'totem', h: 1.6, t: { piedra: '#4c7c86', capa: '#6fa3ab', luz: '#cdf6ff' }, luz: 2 }, farol: { m: 'farol', h: 1.75, t: { piedra: '#5d6472', capa: '#3f6f78', luz: '#ffc65a' }, luz: 2.4 }, ancestral: pel('dragon', 2.1, { Dragon_Main: '#1f8a5c', Dragon_Secondary: '#d7f59a', Dragon_Horn: '#fff3c0' }, { y: .3, rim: 1.2 }),
};
const VECINO = (p, t, o) => ({ m: 'heroes', p, t: Object.assign(pon(pon({}, PIEL, '#e8b48c'), PELO, '#5a3825'), t), h: 1.5, h0: 2.42, b0: 0, ...o });
const VECINOS = {
  tienda: VECINO([...CUERPO('Rogue'), 'Rogue_Head'], pon(pon(pon({}, TELA, '#c98a2e'), TELA2, '#7a4a24'), PELO, '#c9782e'), { alt: { idle: 'idle', attack: 'cheer' } }),
  forja: VECINO([...CUERPO('Barbarian'), 'Barbarian_Head', '1H_Axe'], pon(pon({}, TELA, '#5a4a44'), [42], '#8a6a4a')),
  portal: VECINO([...CUERPO('Mage'), 'Mage_Head', 'Mage_Hat', 'Mage_Cape'], pon(pon(pon({ 86: '#8fe8ff' }, TELA, '#4a5fc0'), ADORNO, '#c9a8ff'), PELO, '#e9e6ea'), { key: 'v-portal', extra: a => empuna(a, suelta(a, '2H_Staff'), giro(.1, 0, .2)) }),
  mazmorra: ESQ('Skeleton_Rogue', { 146: '#5a3f7a', 159: '#c8ff6a' }, ['Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape'], { alt: { idle: 'idle' } }),
};
// Aspecto de cualquier unidad: vecino, invocación (un aliado, un monstruo o la copia de quien la llama), monstruo o héroe
function lookDe(u) {
  if (u.cria) return lookCria(u.cria); if (u.k && VECINOS[u.k]) return VECINOS[u.k]; const l = u.look || u.sum;
  if (l) return l === 'copia' ? { ...lookHeroe(u.owner.hero), rim: 2.6 } : ALIADOS[l] || BICHOS[l] || ALIADOS.lobo;
  return u.mob ? BICHOS[u.mob] : lookHeroe(u.hero || u);
}
const SUPLENTE = GOL(1.25, '#6a6f86', '#8f96b0', '#9fe8ff'); // figura de repuesto cuando la de verdad no ha podido llegar
// En qué paquete viaja cada modelo; los que no están aquí van con los héroes o se hacen por código (tests/figuras.js comprueba que coincide con los archivos)
const PAQUETES = {
  bichos0: 'slime_pink slime_horned fox blob_bird mushroom_imp wolf slime_spiky fluffy_flyer stag alien_big', bichos1: 'crab jelly_flyer skeleton_crew pirate demon_blue bat armored_bee ghost frog blob_wizard ghost_skull',
  bichos2: 'raptor imp triceratops husky dragon_whelp blob_yeti yeti pebble_flyer blob_alien slime_green', bichos3: 'mushroom_king trex dino skull_hopper dragon wyvern demon',
}, EN_PAQUETE = {}; for (const p in PAQUETES) for (const m of PAQUETES[p].split(' ')) EN_PAQUETE[m] = p;
const paqueteDe = u => u.look === 'copia' ? undefined : EN_PAQUETE[lookDe(u).m];
// Los que hacen falta en una región: los de sus monstruos y los de todo lo que puedan invocar esos héroes
const paquetesDe = (r, hs = []) => [...new Set([...[...'0123b'].map(i => ({ mob: r + '_' + i })), ...hs.flatMap(h => Object.values(CLS[h.cls].inv || {}))].map(paqueteDe).concat(hs.map(h => { const m = mascotaDe(h); return m && EN_PAQUETE[FIGURA[m.id].m]; })).filter(Boolean))];
