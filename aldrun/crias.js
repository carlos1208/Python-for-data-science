// Figura de cada mascota: qué modelo usa, sus colores, cómo cambia al crecer, y las dos que se hacen por código (el huevo y la hoja viva).
// z: zonas de color del modelo, en tres grupos (cuerpo, vientre, detalles); c: su color natural; h: alto de adulta; y: a qué altura vuela
const FIGURA = {
  jal: { m: 'slime_pink', h: .66, z: ['Pink_Main', 'Pink_Secondary'], c: ['#7cf0c4', '#3fb48c'], k: 3 }, zor: { m: 'fox', h: .84, z: ['Main', 'Main_Light', 'Grey'], c: ['#f0772c', '#fff0d8', '#5a3a30'], cu: 1 },
  buh: { m: 'blob_bird', h: .7, z: ['Birb_Main', 'Birb_Secondary', 'Birb_Beak'], c: ['#a9763f', '#ffe3a6', '#ffa63a'] }, cer: { m: 'stag', h: 1.12, z: ['Material Material.001 Material.010', 'Material.003', 'Material.011'], c: ['#c08a4e', '#fff0d2', '#7a5230'], cu: 1 },
  pin: { m: 'crab', h: .58, z: ['Main', 'Main_Dark'], c: ['#ff6d52', '#c93f38'] }, med: { m: 'jelly_flyer', h: .92, y: .5, z: ['Glub_Main', '', 'Wings'], c: ['#6fc4ff', '#6fc4ff', '#d8f2ff'], rim: 1.3 },
  mur: { m: 'bat', h: .78, y: .55, hs: 1.3, z: ['Main', 'Belly', 'Nose'], c: ['#7d5a9e', '#f2b6d8', '#ff8fb4'] }, gui: { m: 'golem', h: .86, cod: 1, c: ['#8d8894', '#b4aeb8', '#ffb04a'] },
  ran: { m: 'frog', h: .56, z: ['Green', 'Yellow', 'Red'], c: ['#5fc44a', '#fff2a0', '#e0503c'], hs: 1.25 }, bru: { m: 'blob_wizard', h: .8, z: ['Wizard_Main', 'Wizard_Secondary'], c: ['#6a3fa6', '#c8ff6a'] },
  esc: { m: 'armored_bee', h: .66, y: .6, hs: 1.15, z: ['Armabee_Main', 'Armabee_Secondary', 'Wings'], c: ['#1f7f8f', '#ffcf4a', '#d8fff4'] }, cal: { m: 'skull_hopper', h: .62, z: ['Main', 'Main_Light'], c: ['#efe2c2', '#d0b888'] },
  cop: { m: 'husky', h: .84, z: ['Material Material.002', 'Material.001', 'Material.006'], c: ['#6f8aa8', '#f4f9ff', '#4f6886'], cu: 1 }, yet: { m: 'blob_yeti', h: .74, z: ['Yeti_Main', 'Yeti_Secondary', 'Tongue'], c: ['#f6faff', '#5fa8e8', '#e8607a'] },
  tri: { m: 'triceratops', h: .78, z: ['LightBrown', 'Purple', 'Brown'], c: ['#9fd67a', '#4f9a6a', '#f2e2b8'], hs: 1.35 }, rex: { m: 'trex', h: .98, z: ['Green', 'LightGreen', 'LightYellow'], c: ['#3fa85c', '#a6e07a', '#f4ffd0'], hs: 1.45 },
  dia: { m: 'imp', h: .78, y: .5, hs: 1.2, z: ['Demon_Main', '', 'Black'], c: ['#f2483a', '#f2483a', '#5a1a2a'] }, dra: { m: 'dragon_whelp', h: .8, y: .55, hs: 1.15, z: ['Dragon_Main', 'Dragon_Secondary', 'Dragon_Horn'], c: ['#ef5a34', '#ffd27a', '#fff3d6'] },
  sus: { m: 'ghost', h: .82, y: .5, hs: 1.15, z: ['Ghost_Main'], c: ['#a9b4ff'], k: 2, luz: .5, rim: 1.8 }, pag: { m: 'hoja', h: .84, y: .5, cod: 1, c: ['#7a3f8f', '#fff6df', '#ffcf5c'] },
}, TALLA = [.62, .8, 1], CABEZA = [2.1, 1.62, 1.28];
const tintaCria = (id, c) => { const F = FIGURA[id], q = PELAJES[c].c || F.c; if (F.cod) return id === 'gui' ? { piedra: q[0], capa: q[1], luz: q[2] } : { tapa: q[0], hoja: c ? claro(q[1], .35) : q[1], tinta: q[2] }; const t = { Eye_White: '#ffffff' }; F.z.forEach((z, i) => { for (const n of z.split(' ')) if (n) t[n] = q[i] || q[0]; }); return t; };
function lookCria({ id, et = 0, c = 0, huevo }) {
  if (huevo) return LOOK_HUEVO(huevo); const F = FIGURA[id], k = {}, cab = CABEZA[et], h = F.h * TALLA[et], el = MASCOTAS[id].el; if (!F.cod) { const cod = c === 3 ? 1 : F.k; if (cod) for (const n of F.z.slice(0, c === 3 ? 1 : 2).join(' ').split(' ')) if (n) k[n] = cod; if (F.k === 2) { k.Eye_White = 0; k.Eye_Black = 3; } }
  return { m: F.m, h, y: F.y ? F.y * (.7 + .15 * et) : 0, t: tintaCria(id, c), k, rim: (F.rim || .8) + (c === 2 ? .8 : 0), luz: F.cod ? 1.6 : F.luz, hs: F.cu ? { ...CUAD(cab), ...(et ? 0 : { 'FrontShoulder.L': [1.7, .66, 1.7], 'FrontShoulder.R': [1.7, .66, 1.7], 'BackLeg.L': [1.6, .66, 1.6], 'BackLeg.R': [1.6, .66, 1.6] }) } : F.hs ? { Head: 1 + (F.hs - 1) * [2.2, 1.55, 1][et] } : undefined, key: 'q' + id + c, cria: [id, et, c].join(), extra: et ? a => orbita(a, el, et === 2 ? 3 : 1, h * ESCALA, a.look.y || 0) : undefined };
}
function orbita(a, el, n, h, y) { // chispas de su elemento que le dan vueltas: una de joven, tres de adulta
  const c = ELS[el].c, l = Array.from({ length: n }, () => { const p = pieza(tinte(new T3.OctahedronGeometry(.045, 0).scale(1, 1.5, 1), claro(c, .3), 2, 0), { rim: 0 }); p.castShadow = false; a.g.add(p); return p; });
  gira(a, { gira: t => l.forEach((p, i) => { const g = t * 1.7 + i / n * Math.PI * 2, r = h * .5 + .1; p.position.set(Math.cos(g) * r, y + h * .55 + Math.sin(t * 2.3 + i * 2) * .1, Math.sin(g) * r); p.rotation.y = t * 3; }) });
}

// ---- Modelos hechos por código: huesos sueltos con sus animaciones ----
function hazSuelto(id, H, a, alto, hace) { // H: [nombre, padre, x, y, z]; a: { animación: [segundos, { hueso: t => ({ p: [x, y, z], r: [x, y, z] }) }] }
  const N = 17, q = new T3.Quaternion(), e = new T3.Euler(), A = {}; for (const n in a) { const [d, hs] = a[n], l = []; for (const b in hs) { const i = H.findIndex(x => x[0] === b), P = [], R = []; for (let j = 0; j < N; j++) { const t = j / (N - 1), v = hs[b](t), p = v.p || [0, 0, 0], r = v.r || [0, 0, 0]; P.push(...p.map((x, z) => x + H[i][2 + z])); q.setFromEuler(e.set(...r)).toArray(R, R.length); } l.push([i, 0, N, P], [i, 1, N, R]); } A[n] = [d, l]; }
  const m = { b: H.map(([n, p, x, y, z]) => [n, p, x, y, z, 0, 0, 0, 1, 1, 1, 1]), j: H.map((_, i) => i), a: A, h: [0, alto, alto], c: {}, ibm: new Float32Array(H.flatMap(() => new T3.Matrix4().elements)) };
  m.hace = (t = {}) => { const L = [], put = (g, b, c, cod = 0, gr) => { g = tinte(g, c, cod, gr); const n = g.attributes.position.count; g.setAttribute('skinIndex', new T3.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 ? 0 : b), 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 ? 0 : 255), 4, true)); L.push(g); }; hace(put, t); return une(L); }; MODELOS.pon(id, m);
}
const ONDA = (t, n = 1) => Math.sin(t * n * Math.PI * 2), LOMO = t => Math.sin(t * Math.PI);
hazSuelto('huevo', [['raiz', -1, 0, 0, 0], ['huevo', 0, 0, 0, 0]], {
  idle: [3.4, { huevo: t => ({ r: t < .7 ? [0, 0, 0] : [0, 0, ONDA((t - .7) / .3, 2) * .13 * LOMO((t - .7) / .3)] }) }], walk: [.6, { huevo: t => ({ r: [0, 0, ONDA(t) * .16] }) }], attack: [.5, { huevo: t => ({ r: [0, 0, ONDA(t, 3) * .24 * LOMO(t)], p: [0, LOMO(t) * .06, 0] }) }],
  cast: [.9, { huevo: t => ({ r: [ONDA(t, 5) * .1 * t, 0, ONDA(t, 6) * .3 * (.3 + t * .7)], p: [0, Math.abs(ONDA(t, 3)) * .1 * t, 0] }) }], hit: [.4, { huevo: t => ({ r: [-LOMO(t) * .3, 0, 0] }) }], death: [.5, { huevo: t => ({ r: [0, 0, t * 1.4] }) }],
}, 1.1, (put, t) => {
  const P = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI, y = .5 - Math.cos(a) * .5, r = Math.sin(a) * (.4 - .07 * (y - .4)); P.push(new T3.Vector2(Math.max(0, r), y * 1.08)); } put(new T3.LatheGeometry(P, 26), 1, t.base || '#fff3d8', 0, .16);
  const R = rng32(t.s || 3), radio = y => { const a = Math.acos(Math.max(-1, Math.min(1, (.5 - y / 1.08) / .5))); return Math.sin(a) * (.4 - .07 * (y / 1.08 - .4)); }; for (let i = 0; i < 15; i++) { const y = .16 + i / 15 * .78, a = i * 2.4 + R() * .5, r = radio(y), s = .045 + R() * .075, pen = (radio(y - .03) - radio(y + .03)) / .06; put(mueve(new T3.SphereGeometry(s, 12, 6).scale(1, 1.15, .2).rotateX(-Math.atan(pen)), Math.sin(a) * r, y, Math.cos(a) * r, 0, a, 0), 1, i % 4 ? t.mota || '#e0692a' : claro(t.mota || '#e0692a', .4)); }
});
hazSuelto('hoja', [['raiz', -1, 0, 0, 0], ['cuerpo', 0, 0, .5, 0], ['tapaI', 1, .02, 0, 0], ['tapaD', 1, -.02, 0, 0], ['cinta', 1, 0, -.34, -.03]], {
  idle: [1.9, { cuerpo: t => ({ p: [0, ONDA(t) * .03, 0], r: [0, ONDA(t) * .06, 0] }), tapaI: t => ({ r: [0, -.32 - ONDA(t) * .16, 0] }), tapaD: t => ({ r: [0, .32 + ONDA(t) * .16, 0] }), cinta: t => ({ r: [ONDA(t) * .2, 0, ONDA(t) * .14] }) }],
  walk: [.42, { cuerpo: t => ({ p: [0, -ONDA(t) * .07, 0], r: [.22, 0, 0] }), tapaI: t => ({ r: [0, -.3 - ONDA(t) * .55, 0] }), tapaD: t => ({ r: [0, .3 + ONDA(t) * .55, 0] }), cinta: t => ({ r: [.6, 0, 0] }) }],
  attack: [.7, { cuerpo: t => ({ p: [0, 0, t < .4 ? -t * .5 : LOMO(t) * .5], r: [LOMO(t) * .3, 0, 0] }), tapaI: t => ({ r: [0, t < .4 ? .15 : -1.35 * LOMO((t - .4) / .6) - .3, 0] }), tapaD: t => ({ r: [0, t < .4 ? -.15 : 1.35 * LOMO((t - .4) / .6) + .3, 0] }) }],
  cast: [1, { cuerpo: t => ({ p: [0, LOMO(t) * .24, 0], r: [0, t * Math.PI * 2, 0] }), tapaI: t => ({ r: [0, -.32 + LOMO(t) * .4, 0] }), tapaD: t => ({ r: [0, .32 - LOMO(t) * .4, 0] }) }], hit: [.4, { cuerpo: t => ({ r: [-LOMO(t) * .5, 0, 0] }) }], death: [.8, { cuerpo: t => ({ p: [0, -.42 * t * t, 0], r: [-t * 1.4, 0, 0] }) }],
}, 1.02, (put, t) => {
  const T = t.tapa || '#7a3f8f', H = t.hoja || '#fff6df', I = t.tinta || '#ffcf5c', cub = (x, y, z, a, h, b) => mueve(new T3.BoxGeometry(a, h, b), x, y, z); put(mueve(new T3.CylinderGeometry(.045, .045, .78, 8), 0, 0, -.035), 1, oscuro(T, .2)); for (const y of [-.3, 0, .3]) put(mueve(new T3.TorusGeometry(.05, .016, 5, 12).rotateX(Math.PI / 2), 0, y, -.035), 1, I, 1);
  for (const [b, s] of [[2, 1], [3, -1]]) { put(cub(s * .28, 0, -.03, .56, .8, .04), b, T); for (const y of [-.36, .36]) put(cub(s * .5, y, -.03, .1, .07, .056), b, I, 1); for (let i = 0; i < 3; i++) put(cub(s * (.255 - i * .008), 0, .005 + i * .02, .49 - i * .02, .72 - i * .02, .016), b, i < 2 ? oscuro(H, .1) : H, 0, .05);
    for (let i = 0; i < 4; i++) put(cub(s * (.27 - (i % 2) * .03), -.12 - i * .055, .056, .34 - (i % 2) * .07, .017, .006), b, i === 1 ? I : oscuro(T, .1), i === 1 ? 2 : 0, 0); put(mueve(new T3.SphereGeometry(.1, 14, 10).scale(1, 1.12, .45), s * .16, .13, .06), b, '#ffffff', 0, 0); put(mueve(new T3.SphereGeometry(.054, 12, 8).scale(1, 1.15, .5), s * .145, .12, .1), b, '#231733', 0, 0); put(mueve(new T3.SphereGeometry(.016, 6, 5), s * .16, .15, .128), b, '#ffffff', 2, 0); }
  put(mueve(new T3.BoxGeometry(.075, .34, .012).translate(0, -.14, 0), 0, 0, 0), 4, '#d8405c'); put(mueve(new T3.OctahedronGeometry(.05, 0), 0, -.33, 0), 4, I, 1);
});
const HUEVOS = ['#eafff2', '#e6f2d2', '#ffeccf', '#cfc6cf', '#dfe8c4', '#ffe6ae', '#eef8ff', '#dff5e0', '#ffd9c4', '#d9d2ff'], LOOK_HUEVO = id => ({ m: 'huevo', h: .8, t: { base: HUEVOS[MASCOTAS[id].r], mota: FIGURA[id].c[MASCOTAS[id].b ? 2 : 0] || FIGURA[id].c[0], s: ESPECIES.indexOf(id) + 3 }, rim: MASCOTAS[id].b ? 1.6 : .7, key: 'huevo' + id, cria: 'h' + id, alt: { run: 'walk' } });

// ---- En el mundo: camina detrás de su dueño, se pone a su lado en el combate y hace su truco. Va en u.v.mas = { a figura, id, et, clave, x, y, oy, t }, sin ocupar casilla ----
const LADO_MAS = [[-.48, .52], [.52, -.44]]; // en combate, a qué lado se pone según el bando: siempre por delante, para que se vea
const quitaMascota = (u, humo) => { const q = u.v && u.v.mas; if (!q) return; u.v.mas = null; q.ido = 1; if (humo) protege('un efecto', () => { EF.fogonazo(q.x, .35, q.y, 'luz', .5); EF.suben(q.x, q.y, 'luz', 6, 0, .4); }); M3.menos(q.a); };
function traeMascota(u, m) { // le da cuerpo junto a su dueño; si su modelo aún no ha llegado, lo pide y ya aparecerá
  const w = u.v, p = EN_PAQUETE[FIGURA[m.id].m]; if (p && !MODELOS.get(FIGURA[m.id].m)) { if (w.pide !== p) { w.pide = p; traePaquete(p); } return; }
  const v = w.mas, igual = v && v.id === m.id, a = M3.mas(figura(lookCria(m))), s = !!(F && u.buffs) && modo !== 'mundo' ? u.side || 0 : -1, q = w.mas = { a, id: m.id, et: m.et, clave: m.id + m.et + m.c, x: igual ? v.x : w.x + (s < 0 ? -.3 : LADO_MAS[s][0]), y: igual ? v.y : w.y + (s < 0 ? .5 : LADO_MAS[s][1]), oy: 0, t: 3 + Math.random() * 6, k: 1 }; a.rot = a.ang = w.act.rot;
  if (v) { v.ido = 1; M3.menos(v.a); if (igual && m.et > v.et) { protege('un efecto', () => { EF.subeNivel(q); suena('nace', .7); }); q.k = TALLA[v.et] / TALLA[m.et]; tween(1, k => { q.k = Math.max(q.k, TALLA[v.et] / TALLA[m.et] + (1 - TALLA[v.et] / TALLA[m.et]) * k); }); } }
}
function cuidaMascota(u, dt) { // en cada cuadro: que sea la que toca y que esté donde debe
  const w = u.v, m = w.act && !w.fin && !u.dead ? mascotaDe(u.hero) : null, clave = m ? m.id + m.et + m.c : '', q0 = w.mas; if (!m) return void (q0 && quitaMascota(u, 1)); if (!q0 || q0.clave !== clave) traeMascota(u, m); const q = w.mas; if (!q) return;
  const a = q.a, lucha = !!(F && u.buffs) && modo !== 'mundo', ox = w.x + (w.ox || 0), oy = w.y + (w.oz || 0); a.g.visible = w.act.g.visible; if (q.al !== w.al) { q.al = w.al; a.u.uAlfa.value = w.al ?? 1; }
  if (!q.obra) { // si está haciendo algo, la mueve quien se lo mandó
    const va = Math.hypot(ox - (q.ox ?? ox), oy - (q.oy_ ?? oy)) > .004; q.quieto = va ? 0 : (q.quieto || 0) + dt; let tx, ty; if (lucha) { const l = LADO_MAS[u.side || 0]; tx = ox + l[0]; ty = oy + l[1]; } else if (q.quieto < .35) { const r = w.act.ang, s = Math.sin(r), c = Math.cos(r); tx = ox - s * .5 + c * .5; ty = oy - c * .5 - s * .5; } else { tx = ox + .06; ty = oy + .64; }
    const dx = tx - q.x, dy = ty - q.y, D = Math.hypot(dx, dy); if (D > 4) { q.x = tx; q.y = ty; } else if (D > (q.anda ? .05 : .22)) { q.anda = 1; const n = Math.min(D, dt * Math.min(9, 1.4 + D * 6)); q.x += dx / D * n; q.y += dy / D * n; a.rot = Math.atan2(dx, dy); a.base(D > .3 ? 'run' : 'walk', .12); } else if (q.anda) { q.anda = 0; a.base('idle', .16); a.rot = lucha ? w.act.rot : TOPE; } else if (lucha) a.rot = w.act.rot;
    if (!lucha && !q.anda && (q.t -= dt) < 0) { q.t = 6 + Math.random() * 9; retoza(q); }
  } q.ox = ox; q.oy_ = oy; a.g.position.set(q.x, q.oy, q.y); a.g.scale.setScalar((lucha ? .96 : 1) * q.k);
}
const brinca = (q, h = .3, d = .34, n = 1) => tween(d * n, k => { q.oy = Math.abs(Math.sin(k * n * Math.PI)) * h; }, k => k).then(() => { q.oy = 0; });
function retoza(q, n = Math.random() * 3 | 0) { if (q.ido) return; if (n === 1) q.a.una('attack', { v: .9 }); else if (n === 2) { const r = q.a.rot; tween(.6, k => { q.a.rot = q.a.ang = r + k * Math.PI * 2; }).then(() => { q.a.rot = r; }); brinca(q, .22, .3, 2); } else brinca(q, .26, .3, 2); }
const COL_TRUCO = { ace: 't' };
async function haceTruco(e) { // anima lo que el motor ya ha decidido (suceso «masco»)
  const { u, w } = e, T = TRUCOS[e.k], q = u.v && u.v.mas; if (oculto(u)) return; if (T && u.masc) diario(`${escapa(moteDe(u.hero) || MASCOTAS[u.masc.id].n)} ayuda a ${nombreDe(u)}: <i>${T.n}</i>`); if (!q || !w || !w.v) return;
  const a = q.a, c = EF.COL[T.c] ? T.c : COL_TRUCO[T.c] || 'luz', X = w.v.x, Y = w.v.y, x0 = q.x, y0 = q.y, alto = a.alto * .96, meta = w.v.act ? w.v.act.alto * .5 : .6; q.obra = 1; OV.salta({ v: { x: q.x, y: q.y, ox: 0, oy: 0, oz: 0, act: a } }, T.n, { palabra: 1, c: '#fff0c0', t: 15 }); suena('trina', .5);
  try {
    if (w !== u) { a.base('idle', .05); a.rot = Math.atan2(X - x0, Y - y0); }
    if (w !== u && (T.r === 'dano' && e.k !== 'ascua' || e.k === 'lametazo' || e.k === 'limpieza')) { // va de un salto, hace lo suyo y vuelve
      const d = Math.hypot(X - x0, Y - y0) || 1, x1 = X - (X - x0) / d * .55, y1 = Y - (Y - y0) / d * .55; await tween(.17 + d * .03, k => { q.x = x0 + (x1 - x0) * k; q.y = y0 + (y1 - y0) * k; q.oy = Math.sin(k * Math.PI) * (.35 + d * .08); }, k => k); q.oy = 0; a.una('attack', { v: 1.7, f: .04 }); await dormir(.13);
      if (T.r === 'dano') { EF.tajo(X, meta, Y, c, { s: .7, r: Math.random() * 6 }); EF.chispas(X, meta, Y, c, 8, 3); suena('golpe', .5); } else { EF.suben(X, Y, 'vida', 8, 11, .5); EF.onda(X, Y, c, .9, .45); }
      vuelve(q, x0, y0);
    } else if (w !== u) { // lo hace desde donde está
      a.una('cast', { v: 1.6, f: .05 }); await dormir(.16); const C = EF.COL[c]; await tween(.2, k => { const x = x0 + (X - x0) * k, y = y0 + (Y - y0) * k, h = alto * .6 + (meta - alto * .6) * k + Math.sin(k * Math.PI) * .25; EF.p({ x, y: h, z: y, s: .34, s2: .1, d: .3, ti: 0, c: C[0], c2: C[1] }); }, k => k); EF.fogonazo(X, meta, Y, c, .8); EF.chispas(X, meta, Y, c, 9, 3); suena('roce', .4); q.obra = 0;
    } else { a.una('cast', { v: 1.5, f: .05 }); brinca(q, .3, .32); EF.onda(X, Y, c, 1.1, .5); if (e.k === 'vigilia') { EF.columna(X, Y, 'luz', .9, 3.4, .7); EF.suben(X, Y, 'luz', 20, 1, .8); M3.sacude(.4); suena('revive', .7); cartel(`<small>${escapa(moteDe(u.hero) || MASCOTAS[u.masc.id].n)} no lo permite</small>${escapa(u.name)} sigue en pie`, 'oro', 1500 / ritmo()); await dormir(.4); } else EF.suben(X, Y, c, 9, undefined, .45); await dormir(.16); q.obra = 0; }
  } catch (x) { anota(x, 'un truco'); q.obra = 0; }
}
const vuelve = (q, x, y) => tween(.24, k => { q.x += (x - q.x) * k; q.y += (y - q.y) * k; q.oy = Math.sin(k * Math.PI) * .3; }, k => k).then(() => { q.oy = 0; q.obra = 0; });
const moteDe = h => h && h.mas && G && G.mas && G.mas.l[h.mas] && G.heroes.includes(h) ? G.mas.l[h.mas].n : ''; // el nombre solo se sabe de las propias
