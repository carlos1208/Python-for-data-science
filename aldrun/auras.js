// Auras: lo que le han puesto a cada uno se ve en su figura. Cada poder que mejora y cada maldición tiene su propio dibujo, no solo su icono.
// Lo que ayuda sube y brilla; lo que pesa cae, ata o mancha. Solo mira u.buffs: no cambia ninguna regla del combate.
const AURA = (() => {
  const A = EF.ATLAS, S = EF.SELLO, PI2 = Math.PI * 2, az = (a, b) => a + Math.random() * (b - a), p = o => EF.p(o), cl = EF.cl, lim_ = (v, a, b) => Math.max(a, Math.min(b, v));
  const PAL = new Map(), pal = h => { // de un color salen tres: núcleo claro, medio y borde
    let o = PAL.get(h); if (!o) { const c = new T3.Color(h), q = { h: 0, s: 0, l: 0 }; c.getHSL(q); const f = (s, l, k) => { const x = new T3.Color().setHSL(q.h, Math.min(1, q.s * s), Math.min(.97, l)); return [x.r * k, x.g * k, x.b * k]; }; PAL.set(h, o = [f(1, Math.max(.8, q.l * .4 + .5), 1.9), f(1.05, lim_(q.l, .42, .7), 1.35), f(1.1, lim_(q.l * .62, .18, .42), 1.1)]); } return o;
  };
  // ---- Maneras de soltar cosas. g: { x, y, z, R radio, H alto, C colores, k acumulaciones } ----
  const lado = (g, r = 1) => { const a = az(0, PI2); return [g.x + Math.cos(a) * g.R * r, g.z + Math.sin(a) * g.R * r, Math.cos(a), Math.sin(a)]; };
  const sube = (ti, s = .1, o = {}) => g => { const [x, z] = lado(g, az(.5, 1.25)); p({ x, y: g.y + az(0, .35) * g.H, z, vy: az(.7, 1.5), f: .5, d: az(.7, 1.2), s: s * az(.7, 1.2), s2: s * .3, ti, r: o.recto ? 0 : az(0, 7), vr: o.recto ? 0 : az(-3, 3), c: g.C[0], c2: g.C[1], cb: g.C[1], ...o }); };
  const cae = (ti, s = .1, o = {}) => g => { const [x, z] = lado(g, az(.35, 1)); p({ x, y: g.y + az(.45, 1) * g.H, z, vy: az(-.3, 0), g: 4.5, d: az(.45, .75), s: s * az(.7, 1.2), s2: s * .6, ti, r: o.recto ? 0 : az(0, 7), vr: o.recto ? 0 : az(-3, 3), c: g.C[1], cb: g.C[2], ad: .2, sal: .8, ...o }); };
  const vapor = (c, s = .3, o = {}) => g => { const [x, z] = lado(g, az(.2, 1)); p({ x, y: g.y + az(.05, .5) * g.H, z, vx: az(-.15, .15), vz: az(-.15, .15), vy: az(.3, .7), f: .6, d: az(.9, 1.5), s: s * .5, s2: s * az(1, 1.5), r: az(0, 7), vr: az(-.8, .8), ti: A.humo, c, a: .45, ad: 0, en: .2, ...o }); };
  const pompa = o => g => { const [x, z] = lado(g, az(.2, 1.1)); p({ x, y: g.y + az(.1, .7) * g.H, z, vy: az(.35, .8), vx: az(-.15, .15), d: az(.7, 1.2), s: .02, s2: az(.07, .15), ti: A.burbuja, c: g.C[0], c2: g.C[1], ad: .5, en: .1, sal: .85, ...o }); };
  const fuego = (s = .24, r = .9) => g => { const [x, z] = lado(g, az(.3, r)); p({ x, y: g.y + az(0, .62) * g.H, z, vy: az(.1, .3), d: az(.45, .8), s: s * az(.6, 1), s2: s * az(1.1, 1.6), as: az(1.2, 1.6), ti: A.fuego, c: cl('#ffcb38', 2.2), cb: cl('#ff5c10', 1.35), cb2: EF.COL.f[2], en: .15, sal: .7, er: .9 }); };
  const aros = (o = {}) => g => { const q = p({ x: g.x, y: g.y + (o.alto || .5) * g.H, z: g.z, s: .1, s2: g.R * 2.4, d: .9, ti: A.aro, m: o.m ?? 0, c: g.C[0], c2: g.C[1], cb: g.C[2], a: .7, en: .08, sal: .3, ...o }); return q; };
  const rayito = () => g => { const [x, z, a, b] = lado(g, 1), y = g.y + az(.1, .95) * g.H, l = az(.18, .34); p({ x, y, z, dx: a * l * .5 - b * l * .6, dy: az(-.3, .3), dz: b * l * .5 + a * l * .6, s: .035, s2: .02, d: az(.08, .16), ti: A.trazo, m: 2, c: g.C[0], c2: g.C[1], en: .02 }); p({ x, y, z, s: .05, s2: .16, d: .12, ti: A.destello, r: az(0, 7), c: g.C[0], c2: g.C[1], en: .02 }); };
  const estelas = (ti = A.tajo, o = {}) => g => p({ x: g.x, y: g.y + az(.06, .8) * g.H, z: g.z, s: g.R * 1.1, s2: g.R * 1.9, d: az(.4, .6), ti, m: 1, r: az(0, 7), vr: 9, c: g.C[0], c2: g.C[1], cb: g.C[1], a: .75, en: .2, sal: .4, ...o });
  const adentro = (ti, s, o = {}) => g => { const a = az(0, PI2), r = g.R * 2.4, d = az(.5, .7); p({ x: g.x + Math.cos(a) * r, y: g.y + az(.2, .6) * g.H, z: g.z + Math.sin(a) * r, vx: -Math.cos(a) * r / d, vz: -Math.sin(a) * r / d, d, s, s2: s * .4, ti, r: 0, c: g.C[1], cb: g.C[2], ad: .4, en: .2, sal: .85, ...o }); };
  const varias = (...l) => g => l[Math.random() * l.length | 0](g);

  /* ---- Receta de un aura. Todo es opcional:
     c color · velo [forma, ancho, alto, fuerza, brillo] · suelo [dibujo, tamaño, giro, brillo, opacidad] · luz filo del cuerpo · late cómo palpita ese filo · tinte [color, cuánto]
     orb [{ ti dibujo, n cuántos (o pk: uno por acumulación), s tamaño, r radio, y altura, v vueltas por segundo, gira, sube, fuera: apunta hacia fuera, ad }] · em [veces por segundo, cómo]
     obj [{ n objeto, e tamaño, m cuántos, r radio, y }] · nudo: hilo hasta quien lo puso · quieto: la figura se para · pri quién manda si hay varias */
  const R = (c, o) => ({ hex: c, C: pal(c), pri: 1, luz: .8, ...o });
  const EST_ = { // estados con nombre: comunes, de jefe y de cada clase
    quemado: R('#ff7a2e', { pri: 5, luz: 1.1, late: 'arde', tinte: ['#8a3a1c', .3], em: [11, varias(fuego(.26), fuego(.3), vapor(cl('#3a2f2e'), .34))], pk: 1, suelo: [A.quemado, 1.15, 0, 0, .75, '#120b0c'] }),
    sangrado: R('#ff3b4e', { pri: 4, luz: .9, late: 'corazon', em: [9, cae(A.gota, .1, { recto: 1, ad: .1 })], pk: 1, suelo: [A.salpicon, 1.1, 0, 0, .85, '#7a0a18'], orb: [{ ti: A.garra, n: 1, s: .36, r: .8, y: .52, frente: 1, ad: .5 }] }),
    veneno: R('#9be04a', { pri: 5, luz: .7, tinte: ['#7fd038', .42], velo: ['bruma', 1.7, .85, .8, .35], em: [8, varias(pompa(), pompa({ s2: .2 }), cae(A.gota, .09, { recto: 1 }))], pk: 1, suelo: [A.salpicon, 1.15, .15, .35, .8] }),
    empapado: R('#4fc3ff', { pri: 2, luz: .8, tinte: ['#5aa8e8', .22], em: [12, cae(A.gota, .1, { recto: 1, ad: .5 })], suelo: [A.salpicon, 1.2, 0, .5, .7], orb: [{ ti: A.gota, n: 3, s: .13, r: 1.15, y: .95, v: .25, ad: .5 }] }),
    helado: R('#a6e8ff', { pri: 6, luz: 1, tinte: ['#9fdcff', .62], pkT: 1, em: [6, varias(cae(A.copo, .12, { g: .7, d: 1.1, ad: .7 }), vapor(cl('#d8f2ff'), .34, { vy: .05, y: .05 }))], suelo: [A.copo, 1.35, .12, .6, .9], obj: [{ n: 'hielos', e: .34, m: 3, r: 1.05, pk: 1 }], quieto: .45 }),
    escarcha: R('#c4e4ff', { pri: 6, luz: 1.1, tinte: ['#cfe6ff', .6], pkT: 1, velo: ['bruma', 1.6, .8, .7, .35], orb: [{ ti: A.copo, pk: 1, s: .26, r: 1.3, y: .7, v: .3, gira: 1.2, ad: .8 }], em: [7, cae(A.copo, .13, { g: .7, d: 1.1, ad: .7 })], suelo: [A.estrella, 1.5, -.12, .6, .9], quieto: .4 }),
    expuesto: R('#ffb347', { pri: 3, luz: .6, late: 'parpadea', suelo: [A.grietas, 1.2, 0, .8, .9], orb: [{ ti: A.roto, pk: 1, s: .22, r: 1.35, y: .6, v: -.16, ad: .55 }], em: [3, cae(A.esquirla, .09)] }),
    debilitado: R('#8f7aa8', { pri: 3, luz: .35, tinte: ['#8d84a0', .38], velo: ['pesar', 1.35, 1.05, .8, .1], orb: [{ ti: A.galon, pk: 1, s: .2, r: 1.25, y: .75, v: .12, boca: 1, baja: 1, ad: .5 }], em: [4, cae(A.galon, .11, { recto: 1, r: Math.PI, g: 1.2, d: .9 })] }),
    desgarro: R('#d1476a', { pri: 3, luz: .6, late: 'corazon', orb: [{ ti: A.garra, n: 1, s: .5, r: .85, y: .55, frente: 1, ad: .7 }, { ti: A.cruz, n: 2, s: .16, r: 1.25, y: .85, v: .2, ad: .1, ladea: .78 }], em: [5, cae(A.gota, .09, { recto: 1, ad: .1 })], suelo: [A.salpicon, 1, 0, 0, .6, '#5a0a20'] }),
    marca: R('#ffd34d', { pri: 2, luz: .5, late: 'parpadea', suelo: [A.diana, 1.5, .7, 1, 1], orb: [{ ti: A.diana, n: 1, s: .3, r: 0, y: 1.28, gira: 1.6, ad: 1 }], pk: 1 }),
    enraizado: R('#8fc75a', { pri: 6, luz: .5, tinte: ['#6f8a4a', .22], obj: [{ n: 'raices', e: 1.15, m: 1, r: 0 }], suelo: [A.grietas, 1.25, 0, 0, .8, '#3a2a18'], em: [4, varias(sube(A.hoja, .09, { ad: 0, c: cl('#8fd05a'), cb: cl('#3f7a2e') }), vapor(cl('#8a7258'), .26, { y: .05 }))], quieto: .7 }),
    aturdido: R('#ffe36b', { pri: 8, luz: .7, late: 'parpadea', orb: [{ ti: A.estrella5, n: 5, s: .25, r: 1.05, y: 1.06, v: .85, gira: 3, ad: .7 }, { ti: A.remolino, n: 1, s: .42, r: 0, y: 1.1, gira: -5, ad: .7, plano: 1 }], em: [3, sube(A.destello, .12)], quieto: .25 }),
    provocado: R('#ff6a5c', { pri: 7, luz: 1.1, late: 'corazon', tinte: ['#e05a48', .22], velo: ['chispa', 1.2, 1.15, .8, .8], nudo: 1, orb: [{ ti: A.galon, n: 3, s: .17, r: 1.2, y: .95, v: .5, ad: .8, boca: 1 }], em: [4, sube(A.humo, .2, { c: cl('#ff8a70', 1.2), a: .5 })] }),
    regeneracion: R('#86e88f', { pri: 3, luz: .6, late: 'calma', velo: ['llama', 1.25, 1.2, .5, .7], suelo: [A.flor, 1.3, .3, .5, .9], em: [6, varias(sube(A.cruz, .13, { recto: 1 }), sube(A.hoja, .1, { ad: .2 }))], pk: 1 }),
    protegido: R('#6fb4ff', { pri: 4, luz: .7, nudo: 1, orb: [{ ti: S.baluarte, n: 3, s: .3, r: 1.45, y: .55, v: .3, ad: .9 }], suelo: [S.baluarte, 1.45, .25, 1, .8] }),
    presion: R('#ff8a3d', { pri: 6, luz: 1, late: 'arde', pkL: 1, tinte: ['#ff7a30', .16], pkT: 1, velo: ['llama', 1.3, 1.25, .75, .9], em: [8, varias(vapor(cl('#ffd8b0'), .4, { vy: 1.5 }), sube(A.halo, .08))], pk: 1, suelo: [A.grietas, 1.4, 0, 1, 1] }),
    brumoso: R('#b9c8ff', { pri: 5, luz: .6, velo: ['bruma', 2.1, 1.35, 1, .3], tinte: ['#a8b8e8', .3], em: [5, vapor(cl('#c8d4ff'), .55)], suelo: [A.remolino, 1.6, -.5, .5, .6] }),
    maldito: R('#c79bff', { pri: 7, luz: 1, late: 'parpadea', tinte: ['#7a4fb0', .3], velo: ['pesar', 1.5, 1.3, .95, .25], suelo: [A.circulo, 1.6, -.9, 1, 1], orb: [{ ti: A.calavera, n: 3, s: .23, r: 1.35, y: .75, v: -.35, ad: .8 }], em: [5, vapor(cl('#2a1440'), .4)] }),
    mecha: R('#ffb02e', { pri: 5, luz: .7, late: 'parpadea', obj: [{ n: 'bomba', e: .62, r: 1.05, y: .5, pk: 1, orbita: .22 }], em: [10, g => { const a = g.t * .22 * PI2; p({ x: g.x + Math.cos(a) * g.R * 1.05, y: g.y + .5 * g.H + .2, z: g.z + Math.sin(a) * g.R * 1.05, vx: az(-.6, .6), vz: az(-.6, .6), vy: az(.2, 1), g: 3, d: .3, s: .07, s2: .01, ti: A.destello, c: g.C[0], c2: EF.COL.f[1] }); }], suelo: [A.diana, 1.15, -.5, .9, .7] }),
    presa: R('#9fd8ff', { pri: 4, luz: .9, late: 'calma', velo: ['gloria', 1.7, 1.5, .6, .9], orb: [{ ti: A.luna, n: 1, s: .34, r: 0, y: 1.3, ad: .9 }, { ti: A.destello, n: 3, s: .13, r: 1.3, y: .5, v: .4 }], suelo: [A.luna, 1.35, .3, .9, .9] }),
    acecho: R('#a78bff', { pri: 5, luz: 1.1, late: 'calma', tinte: ['#2f2350', .42], velo: ['bruma', 1.8, 1.1, 1, .12], em: [7, vapor(cl('#1c1230'), .42)], suelo: [S.filo, 1.35, .8, .9, .9], orb: [{ ti: A.ojo, n: 1, s: .3, r: 0, y: 1.24, ad: 1 }] }),
    contrato: R('#ff5d73', { pri: 6, luz: .8, late: 'corazon', suelo: [A.calavera, 1.25, 0, .9, 1], orb: [{ ti: A.espada, n: 1, s: .44, r: 0, y: 1.42, boca: 1, sube: .12, ad: .75 }], velo: ['pesar', 1.2, 1.1, .7, .35], em: [4, cae(A.gota, .09, { recto: 1, ad: .2 })] }),
    pluma: R('#ffb45a', { pri: 7, luz: .9, late: 'arde', alas: [A.pluma, .95], velo: ['llama', 1.2, 1.15, .5, 1], em: [5, varias(sube(A.pluma, .13, { ad: .6 }), sube(A.halo, .06))], suelo: [S.piromante, 1.35, .4, 1, .8] }),
    loto: R('#ffb3d1', { pri: 5, luz: .5, late: 'calma', obj: [{ n: 'loto', e: 1, m: 1, r: 0 }], em: [4, sube(A.petalo, .1, { ad: 0, c: cl('#ffb8d8'), cb: cl('#ff6fa8') })], suelo: [A.halo, 1.5, 0, 1, .6] }),
    parasito: R('#c58bff', { pri: 5, luz: .6, late: 'corazon', tinte: ['#8a6ab0', .25], obj: [{ n: 'brotecito', e: .5, r: .62, y: .42, pk: 1, sale: 1 }], velo: ['bruma', 1.4, .8, .6, .3], em: [4, varias(sube(A.halo, .07), adentro(A.halo, .06))], suelo: [A.grietas, 1.2, 0, .7, .9, '#7a3fc0'] }),
    arbol: R('#9fdc6a', { pri: 8, luz: .5, late: 'calma', tinte: ['#7a5a34', .32], obj: [{ n: 'raices', e: 1.35, m: 1, r: 0 }, { n: 'copa', e: 1, m: 1, r: 0, y: 1.02 }], velo: ['gloria', 2, 1.7, .55, .8], em: [6, g => { const [x, z] = lado(g, az(.4, 1.6)); p({ x, y: g.y + g.H * 1.25, z, vx: az(-.2, .2), vy: -.5, vz: az(-.2, .2), d: az(1, 1.6), s: .1, s2: .08, r: az(0, 7), vr: az(-3, 3), ti: A.hoja, c: cl('#a8e06a'), cb: cl('#3f8a3a'), ad: 0 }); }], suelo: [S.savia, 1.9, .15, .9, .9], quieto: .5 }),
    eco: R('#b79bff', { pri: 5, luz: .7, late: 'eco', em: [1.6, aros({ alto: .55 })], suelo: [S.cronista, 1.35, -.6, 1, .9], orb: [{ ti: A.remolino, n: 2, s: .2, r: 1.25, y: .7, v: -.45, gira: -4, ad: .8 }] }),
    estasis: R('#f6e2a8', { pri: 9, luz: .9, tinte: ['#e8c872', .62], cupula: 1, orb: [{ ti: A.engranaje, n: 3, s: .22, r: 1.5, y: .5, v: .12, gira: .6, ad: .6 }], suelo: [S.cronista, 1.7, 0, 1, 1], em: [3, sube(A.destello, .1, { vy: .2 })], quieto: 0 }),
    deuda: R('#ff6b7a', { pri: 4, luz: .6, late: 'corazon', nudo: 1, orb: [{ ti: A.corazon, n: 2, s: .2, r: 1.2, y: .8, v: .35, ad: .5 }], suelo: [S.sanguino, 1.35, .3, .9, .8] }),
    rojo: R('#ff5a5a', { pri: 6, luz: 1.2, late: 'arde', velo: ['llama', 1.45, 1.35, .85, .95], orb: [{ ti: A.pica, n: 2, s: .2, r: 1.3, y: .85, v: .6, ad: .6 }, { ti: A.corazon, n: 2, s: .2, r: 1.3, y: .85, v: .6, fase: .25, ad: .6 }], suelo: [S.tahur, 1.4, .8, 1, .9], em: [6, sube(A.halo, .07)] }),
    sello: R('#7fe8ff', { pri: 5, luz: .8, late: 'calma', orb: [{ ti: S.runico, pk: 1, s: .34, r: 1.5, y: .6, v: .28, gira: .8, ad: 1 }], suelo: [S.runico, 1.5, -.3, 1, .9], em: [3, sube(A.destello, .1)] }),
  };
  const PODER = { // mejoras que da un poder con nombre: cada una con el dibujo de quien lo lanza
    'Estandarte': R('#ffb52e', { pri: 4, luz: .9, late: 'arde', velo: ['llama', 1.4, 1.35, .7, .95], suelo: [S.baluarte, 1.5, .3, 1, .9], orb: [{ ti: A.espada, n: 3, s: .3, r: 1.4, y: .65, v: .3, ad: .6 }], em: [4, sube(A.halo, .07)] }),
    'Ira justa': R('#ffe08a', { pri: 7, luz: 1.3, late: 'calma', alas: [A.pluma, 1.05], velo: ['gloria', 2, 1.8, .9, 1], suelo: [S.baluarte, 1.7, .5, 1, 1], em: [6, varias(sube(A.pluma, .11, { ad: .5 }), sube(A.destello, .14))] }),
    'Voluntad de hierro': R('#a9c4de', { pri: 4, luz: 1, tinte: ['#9fb4c8', .3], orb: [{ ti: S.baluarte, n: 4, s: .32, r: 1.45, y: .5, v: .22, ad: .7 }], suelo: [S.baluarte, 1.5, -.2, .8, .9], em: [2, sube(A.esquirla, .08)] }),
    'Fortaleza': R('#e8a24a', { pri: 6, luz: .9, tinte: ['#b89468', .34], obj: [{ n: 'losa', e: 1, m: 5, r: 1.35, y: .02, orbita: .06 }], suelo: [A.grietas, 1.6, 0, 1, .9], velo: ['muro', 1.5, .55, .7, .8], em: [3, vapor(cl('#cdb491'), .3, { y: .05 })] }),
    'Respirar hondo': R('#7fe0b0', { pri: 4, luz: .7, late: 'calma', velo: ['viento', 1.35, 1.25, .85, .8], suelo: [S.saeta, 1.4, .4, 1, .8], em: [5, sube(A.hoja, .1, { ad: .2 })] }),
    'Apuntar': R('#c8ff5a', { pri: 5, luz: .9, late: 'parpadea', suelo: [A.diana, 1.5, -.5, 1, 1], orb: [{ ti: A.ojo, n: 1, s: .32, r: 0, y: 1.26, ad: 1 }, { ti: A.destello, n: 3, s: .16, r: 1.25, y: .7, v: .5 }], velo: ['gloria', 1.5, 1.35, .5, 1] }),
    'Vigilia': R('#b8d0ff', { pri: 4, luz: .9, late: 'calma', velo: ['gloria', 1.8, 1.6, .75, .9], orb: [{ ti: A.luna, n: 3, s: .24, r: 1.35, y: .75, v: .25, ad: .9 }], suelo: [A.luna, 1.5, .25, 1, .8], em: [4, sube(A.destello, .1)] }),
    'Contradanza': R('#ff9ad8', { pri: 4, luz: .8, velo: ['viento', 1.4, 1.2, .9, .8], suelo: [S.filo, 1.4, 1.2, 1, .8], em: [5, estelas()], orb: [{ ti: A.tajo, n: 2, s: .32, r: 1.2, y: .55, v: .9, fuera: 1 }] }),
    'Espejismo': R('#c4a0ff', { pri: 5, luz: 1.1, late: 'eco', espectro: 1, velo: ['bruma', 1.7, 1.25, .8, .5], suelo: [S.filo, 1.4, -.8, 1, .8], orb: [{ ti: A.mariposa, n: 3, s: .2, r: 1.35, y: .8, v: .4, ad: .5, aletea: 1 }] }),
    'Vendaval de filos': R('#d8c8ff', { pri: 6, luz: .9, orb: [{ ti: A.espada, n: 6, s: .34, r: 1.45, y: .5, v: 1.1, fuera: 1, ad: .6 }], suelo: [S.filo, 1.6, 2, 1, .9], em: [6, estelas()], velo: ['viento', 1.6, .95, .8, .8] }),
    'Desvanecerse': R('#8f7ad0', { pri: 5, luz: 1.2, late: 'calma', tinte: ['#3a2a60', .4], velo: ['bruma', 1.9, 1.2, .9, .15], suelo: [S.filo, 1.3, .6, .8, .6], em: [7, vapor(cl('#241838'), .4)] }),
    'Avivar': R('#ff8a1f', { pri: 6, luz: 1.3, late: 'arde', velo: ['llama', 1.6, 1.55, 1, 1], suelo: [S.piromante, 1.6, .7, 1, 1], em: [7, varias(sube(A.halo, .08), fuego(.2, 1.3))], orb: [{ ti: A.llama, n: 3, s: .22, r: 1.4, y: .5, v: .6, ad: 1 }] }),
    'Coraza de magma': R('#ff5c1a', { pri: 6, luz: 1.1, late: 'arde', tinte: ['#5a2a1c', .45], orb: [{ ti: A.roca, n: 6, s: .19, r: 1.3, y: .5, v: .3, gira: 1.4, ad: 0, col: '#7a4634' }], suelo: [A.grietas, 1.6, 0, 1, 1], velo: ['muro', 1.35, .6, .8, 1], em: [5, varias(sube(A.halo, .08), fuego(.18, 1.2))] }),
    'Corteza': R('#b98a4e', { pri: 4, luz: .5, tinte: ['#8a6238', .5], orb: [{ ti: A.hoja, n: 5, s: .18, r: 1.2, y: .55, v: .25, ad: .1, col: '#8fd05a', fuera: 1 }], suelo: [S.savia, 1.4, .2, .8, .8], obj: [{ n: 'raices', e: .8, m: 1, r: 0 }] }),
    'Palabra de aliento': R('#8dffb0', { pri: 4, luz: .8, late: 'calma', velo: ['viento', 1.35, 1.3, .85, .7], suelo: [S.savia, 1.5, .5, 1, .9], orb: [{ ti: A.mariposa, n: 3, s: .19, r: 1.3, y: .85, v: .45, ad: .3, aletea: 1, col: '#ffc0e4' }], em: [5, sube(A.petalo, .1, { ad: 0, c: cl('#ffb0d4'), cb: cl('#ff6fa8') })] }),
    'Coraza de espinas': R('#7fc04a', { pri: 5, luz: .6, tinte: ['#5f8a3a', .3], obj: [{ n: 'zarza', e: 1, m: 1, r: 0, y: .05, orbita: .1 }], suelo: [S.savia, 1.45, -.3, .8, .8], orb: [{ ti: A.esquirla, n: 6, s: .2, r: 1.3, y: .62, v: .18, fuera: 1, ad: .2 }] }),
    'Carne fresca': R('#ff9a4a', { pri: 5, luz: 1, late: 'corazon', velo: ['llama', 1.4, 1.3, .75, .85], orb: [{ ti: A.garra, n: 2, s: .3, r: 1.3, y: .6, v: .4, ad: .8 }], suelo: [S.domador, 1.5, .4, 1, .9], em: [3, sube(A.halo, .07)] }),
    'Aullido': R('#ffd27a', { pri: 5, luz: .9, late: 'eco', em: [1.8, aros({ alto: .75 })], velo: ['viento', 1.4, 1.2, .7, .8], orb: [{ ti: A.luna, n: 1, s: .32, r: 0, y: 1.28, ad: .9 }], suelo: [S.domador, 1.55, .4, 1, .9] }),
    'Dar cuerda': R('#ffd86a', { pri: 5, luz: .8, orb: [{ ti: A.engranaje, n: 3, s: .28, r: 1.35, y: .5, v: .45, gira: 5, ad: .6 }, { ti: A.engranaje, n: 1, s: .3, r: 0, y: 1.24, gira: -4, ad: .6 }], suelo: [S.cronista, 1.5, 1, 1, .9], velo: ['llama', 1.25, 1.2, .5, .9] }),
    'Sincronía': R('#8fe0ff', { pri: 5, luz: .9, late: 'eco', suelo: [S.cronista, 1.6, .8, 1, 1], orb: [{ ti: A.destello, n: 4, s: .22, r: 1.4, y: .6, v: .7, gira: 2 }, { ti: S.cronista, n: 1, s: .34, r: 0, y: 1.28, gira: -1.5 }], velo: ['gloria', 1.5, 1.4, .55, 1] }),
    'Acelerar': R('#6fe8ff', { pri: 6, luz: 1.2, late: 'parpadea', velo: ['chispa', 1.4, 1.3, 1, 1], suelo: [A.relampago, 1.2, 1.6, 1, .8], em: [9, varias(rayito(), estelas(A.tajo, { y: .08 }))], orb: [{ ti: A.bota, n: 2, s: .22, r: 1.2, y: .16, v: .9, ad: .8 }] }),
    'Pacto de sangre': R('#ff2a48', { pri: 6, luz: 1.3, late: 'corazon', velo: ['llama', 1.55, 1.45, .95, .8], suelo: [S.sanguino, 1.6, .6, 1, 1], em: [7, sube(A.gota, .1, { recto: 1, r: Math.PI, ad: .3 })] }),
    'Piel de cicatrices': R('#d0705a', { pri: 4, luz: .7, late: 'corazon', tinte: ['#a04a3c', .4], orb: [{ ti: A.garra, n: 3, s: .28, r: 1.2, y: .55, v: .15, ad: .6 }], suelo: [S.sanguino, 1.4, -.2, .8, .8] }),
    'Baño de sangre': R('#e0203c', { pri: 6, luz: 1, late: 'corazon', tinte: ['#a81c30', .4], velo: ['pesar', 1.6, 1.4, 1, .45], suelo: [A.salpicon, 1.7, .1, .2, 1], orb: [{ ti: A.gota, n: 6, s: .17, r: 1.4, y: .7, v: .4, ad: .3 }], em: [5, cae(A.gota, .11, { recto: 1, ad: .2 })] }),
    'Frenesí': R('#ff4a3a', { pri: 7, luz: 1.4, late: 'corazon', velo: ['chispa', 1.5, 1.35, 1, .9], suelo: [S.sanguino, 1.6, 1.6, 1, 1], em: [9, varias(rayito(), adentro(A.gota, .1))], orb: [{ ti: A.garra, n: 2, s: .3, r: 1.25, y: .7, v: .8, ad: .8 }] }),
    'Coágulo': R('#ff5a78', { pri: 4, luz: .7, late: 'corazon', orb: [{ ti: A.corazon, n: 2, s: .24, r: 1.25, y: .7, v: .35, ad: .5 }], em: [8, adentro(A.gota, .11)], suelo: [S.sanguino, 1.45, .3, .9, .8] }),
    'Trébol': R('#6fe07a', { pri: 4, luz: .7, late: 'calma', orb: [{ ti: A.trebol, n: 4, s: .26, r: 1.35, y: .65, v: .35, ad: .3 }], suelo: [A.trebol, 1.4, .4, .8, .9], em: [4, sube(A.destello, .12)] }),
    'As en la manga': R('#ff8ad8', { pri: 5, luz: .8, orb: [{ ti: A.carta, n: 3, s: .24, r: 1.3, y: .6, v: .55, ad: 0, col: '#ffffff' }, { ti: A.pica, n: 1, s: .3, r: 0, y: 1.26, ad: .8 }], suelo: [S.tahur, 1.45, .6, 1, .9], em: [3, sube(A.destello, .12)] }),
    'Repóquer de ases': R('#ffd75e', { pri: 7, luz: 1.2, late: 'calma', orb: [{ ti: A.carta, n: 5, s: .28, r: 1.5, y: .65, v: .5, ad: 0, col: '#ffffff' }], velo: ['gloria', 2, 1.75, .85, 1], suelo: [S.tahur, 1.7, .8, 1, 1], em: [5, sube(A.estrella5, .11)] }),
    'Piedra angular': R('#5fd8e8', { pri: 7, luz: 1, tinte: ['#7ab0b8', .28], obj: [{ n: 'losa', e: 1.1, m: 4, r: 1.5, y: .25, orbita: .1 }], orb: [{ ti: S.runico, n: 4, s: .3, r: 1.52, y: .55, v: .1, fase: .125 }], suelo: [S.runico, 1.8, .2, 1, 1], velo: ['muro', 1.55, .7, .7, 1] }),
  };
  // ---- Lo que no tiene nombre propio (talentos, pasivas, monstruos): según lo que sube o baja y del color de quien lo da ----
  const SUELTA = {
    dp: c => R(c, { pri: 3, luz: .8, late: 'arde', velo: ['llama', 1.3, 1.25, .6, .9], orb: [{ ti: A.espada, n: 2, s: .22, r: 1.25, y: .65, v: .35, ad: .6 }], suelo: [A.circulo, 1.3, .5, 1, .8] }),
    res: c => R(c, { pri: 3, luz: .7, orb: [{ ti: S.baluarte, n: 3, s: .26, r: 1.3, y: .5, v: .2, ad: .7 }], suelo: [S.baluarte, 1.3, .2, .9, .8] }),
    crit: c => R(c, { pri: 3, luz: .8, late: 'parpadea', orb: [{ ti: A.destello, n: 4, s: .2, r: 1.2, y: .7, v: .5, gira: 2 }], suelo: [A.diana, 1.3, -.4, 1, .8] }),
    pa: c => R(c, { pri: 4, luz: 1, late: 'parpadea', velo: ['chispa', 1.3, 1.2, .85, 1], em: [6, rayito()], suelo: [A.circulo, 1.3, 1.2, 1, .8] }),
    pm: c => R(c, { pri: 3, luz: .6, velo: ['viento', 1.25, .9, .7, .8], orb: [{ ti: A.bota, n: 2, s: .2, r: 1.2, y: .14, v: .7, ad: .7 }], em: [4, estelas(A.tajo, { y: .08 })] }),
    ran: c => R(c, { pri: 2, luz: .6, orb: [{ ti: A.ojo, n: 1, s: .28, r: 0, y: 1.24, ad: 1 }], suelo: [S.saeta, 1.4, .4, 1, .8] }),
    eva: c => R(c, { pri: 3, luz: .7, velo: ['viento', 1.35, 1.2, .8, .8], em: [4, estelas()] }),
    esp: c => R(c, { pri: 3, luz: .6, orb: [{ ti: A.esquirla, n: 6, s: .2, r: 1.25, y: .55, v: .2, fuera: 1, ad: .4 }], suelo: [A.estrella, 1.3, .3, .8, .7] }),
    robo: c => R(c, { pri: 3, luz: .7, late: 'corazon', orb: [{ ti: A.corazon, n: 2, s: .2, r: 1.2, y: .7, v: .35, ad: .5 }], em: [6, adentro(A.gota, .1)] }),
    cur: c => R(c, { pri: 2, luz: .6, late: 'calma', orb: [{ ti: A.cruz, n: 3, s: .18, r: 1.25, y: .75, v: .3 }], suelo: [A.flor, 1.3, .3, .5, .8] }),
    esc: c => R(c, { pri: 2, luz: .6, orb: [{ ti: S.baluarte, n: 2, s: .26, r: 1.25, y: .6, v: .3, ad: .9 }], suelo: [S.baluarte, 1.3, .2, 1, .7] }),
    inv: c => R(c, { pri: 5, luz: 1.2, late: 'calma', velo: ['bruma', 1.8, 1.15, .8, .2], em: [5, vapor(cl('#241838'), .36)] }),
    firme: c => R(c, { pri: 2, luz: .4, suelo: [A.grietas, 1.4, 0, .6, .9], obj: [{ n: 'losa', e: .8, m: 3, r: 1.25, y: .02 }] }),
  }; SUELTA.recu = SUELTA.cur;
  const PENA = { // lo mismo, cuando quita
    dp: () => EST_.debilitado, vul: () => EST_.expuesto, res: () => EST_.expuesto, recu: () => EST_.desgarro, cur: () => EST_.desgarro,
    pa: () => PENA_.pa, pm: () => PENA_.pm, ran: () => PENA_.ran, crit: () => EST_.debilitado, eva: () => PENA_.pm, esc: () => EST_.expuesto, esp: () => EST_.expuesto, robo: () => EST_.desgarro,
  }, PENA_ = {
    pa: R('#7a8cff', { pri: 4, luz: .5, late: 'parpadea', tinte: ['#6a74b8', .28], velo: ['pesar', 1.35, 1.1, .8, .3], orb: [{ ti: A.engranaje, n: 3, s: .2, r: 1.2, y: .85, v: -.12, gira: -.6, ad: .3 }], suelo: [S.cronista, 1.3, -.25, .7, .8], em: [4, cae(A.galon, .11, { recto: 1, r: Math.PI, g: 1.2, d: .9 })] }),
    pm: R('#c9b28a', { pri: 4, luz: .35, tinte: ['#8a7a60', .2], obj: [{ n: 'cadena', e: 1, m: 1, r: 0, y: .1, orbita: .05 }], suelo: [A.salpicon, 1.25, 0, 0, .8, '#3a2c1e'], em: [3, vapor(cl('#8a7258'), .28, { y: .05, vy: .15 })], quieto: .6 }),
    ran: R('#8a90a8', { pri: 2, luz: .3, velo: ['bruma', 1.2, 1.25, .7, .1], orb: [{ ti: A.ojo, n: 1, s: .28, r: 0, y: 1.24, ad: .1 }] }),
  };
  const GOTA_ = { // daño por turnos sin nombre, según su elemento
    f: () => EST_.quemado, v: () => EST_.veneno, vida: () => EST_.veneno, san: () => EST_.sangrado, hie: () => EST_.helado,
    a: () => EST_.empapado, t: () => GOTA_T, som: () => EST_.parasito, tie: () => EST_.eco, luz: () => GOTA_L,
  }, GOTA_T = R('#c89a5a', { pri: 4, luz: .4, tinte: ['#a07a4a', .35], velo: ['bruma', 1.6, .9, .9, .1], em: [8, varias(cae(A.roca, .1, { ad: 0 }), vapor(cl('#c8a878'), .34))], suelo: [A.grietas, 1.2, 0, 0, .9, '#5a4028'] }), GOTA_L = R('#ffd76a', { pri: 4, luz: 1.2, late: 'arde', velo: ['gloria', 1.5, 1.3, .7, 1], em: [6, cae(A.destello, .12, { ad: 1 })], suelo: [A.circulo, 1.3, -.8, 1, .9] });
  const deQuien = s => { const q = s && (s.owner || s); return q ? q.hero && CLS[q.hero.cls] ? CLS[q.hero.cls].col : (ELS[q.el] || {}).c || '#ffe08a' : '#ffe08a'; };
  const sueltas = new Map(), una = (k, f) => { let o = sueltas.get(k); if (!o) sueltas.set(k, o = f()); return o; };
  function de(b) { // { k clave, r receta, mal } de una mejora del motor, o nada si no se enseña
    if (b.s === 'sh' || b.s === 'temple' || b.s === 'firme' && b.t > 90) return null; const mal = mejoraMala(b);
    if (b.s === 'est') { const E = EST[b.id]; if (!E || E.oculto) return null; return { k: 'e:' + b.id, r: EST_[b.id] || una('e:' + b.id, () => R(E.c, E.malo ? { pri: 4, luz: .7, late: 'parpadea', velo: ['pesar', 1.3, 1.1, .8, .3], suelo: [A.circulo, 1.3, -.6, .8, .8] } : { pri: 4, luz: .8, velo: ['llama', 1.3, 1.25, .6, .9], suelo: [A.circulo, 1.3, .5, 1, .8] })), mal }; }
    if (b.s === 'dot') return { k: 'd:' + b.e, r: (GOTA_[b.e] || GOTA_.v)(), mal: true };
    if (mal) return { k: 'p:' + b.s, r: (PENA[b.s] || PENA.dp)(), mal }; if (b.n && PODER[b.n]) return { k: 'n:' + b.n, r: PODER[b.n], mal };
    const c = deQuien(b.src), f = SUELTA[b.s] || SUELTA.dp; return { k: 's:' + b.s + c, r: una(b.s + c, () => f(c)), mal };
  }
  function escudo(u) { const b = (u.buffs || []).filter(b => b.s === 'sh').pop(), c = pal(deQuien(b && b.src)); return [c[0].map(v => Math.min(1.1, v * .62)), c[1].map(v => v * .6)]; } // la burbuja, del color de quien la pone

  // ---- Cuerpos que rodean a la figura ----
  const cil = (r, h, c, k) => tinte(new T3.CylinderGeometry(r, r, h, 12), c, k || 0);
  Object.assign(EF.FAB, {
    bomba: () => une([tinte(new T3.IcosahedronGeometry(.17, 2), '#2c2833', 1), tinte(mueve(new T3.CylinderGeometry(.045, .05, .07, 8), 0, .17, 0), '#8a7a5a', 1), tinte(mueve(new T3.CylinderGeometry(.014, .014, .12, 5), .02, .25, 0, 0, 0, -.35), '#ffe0a0', 2)]),
    loto: () => { const l = []; for (const [n, r, i, e, c] of [[8, .52, .5, 1, '#ff9cc8'], [7, .36, .95, .85, '#ffc4de']]) for (let k = 0; k < n; k++) { const a = k / n * PI2 + e; l.push(tinte(mueve(mueve(new T3.SphereGeometry(.2 * e, 7, 5), 0, 0, 0, 0, 0, 0, [.62, .16, 1.3]), Math.sin(a) * r, .1 + (1 - e) * .5, Math.cos(a) * r, -i * .8, a, 0), c, 0, .12)); } return une(l); },
    copa: () => { const l = [], P = [[0, .2, 0, .34], [.3, .08, .06, .24], [-.28, .1, .1, .25], [.08, .06, -.3, .25], [-.1, .08, .3, .23]]; P.forEach(([x, y, z, r], i) => l.push(tinte(plano(mueve(new T3.IcosahedronGeometry(r, 1), x, y, z, 0, 0, 0, [1, .78, 1])), i % 2 ? '#5fb04a' : '#7cc85a', 0, .1))); for (let i = 0; i < 5; i++) { const a = i / 5 * PI2; l.push(tinte(mueve(new T3.SphereGeometry(.05, 6, 5), Math.cos(a) * .34, .16 + i % 2 * .12, Math.sin(a) * .34), '#ffd86a', 2)); } return une(l); },
    losa: () => une([tinte(plano(mueve(new T3.BoxGeometry(.3, .5, .11), 0, .25, 0)), '#b8a48a', 0, .14), tinte(mueve(new T3.BoxGeometry(.2, .3, .02), 0, .27, .06), '#ffc86a', 2), tinte(plano(mueve(new T3.DodecahedronGeometry(.12, 0), .1, .04, .04)), '#8f7c64')]),
    zarza: () => { const l = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const a = i / 9 * PI2 + j * .35, r = .6 - j * .08, y = .16 + j * .34; l.push(tinte(mueve(new T3.TorusGeometry(.22, .032, 5, 7, 2.2), Math.cos(a) * r, y + (i % 2 ? .05 : -.03), Math.sin(a) * r, .4, -a + 1.57, i % 2 ? .3 : 3.4), j ? '#6f9a3e' : '#4f7a34')); l.push(tinte(mueve(new T3.ConeGeometry(.035, .16, 4), Math.cos(a) * (r + .13), y, Math.sin(a) * (r + .13), 0, -a, -1.57), '#e8dca0', 0, .1)); } return une(l); },
    cadena: () => { const l = []; for (let i = 0; i < 14; i++) { const a = i / 14 * PI2; l.push(tinte(mueve(mueve(new T3.TorusGeometry(.085, .026, 5, 9), 0, 0, 0, 0, 0, i % 2 ? 1.57 : 0, [1.35, .85, 1]), Math.cos(a) * .56, .02 + Math.sin(i * 1.9) * .03, Math.sin(a) * .56, i % 2 ? 1.57 : .3, -a + 1.57, 0), i % 2 ? '#8f98a8' : '#b8c2d0', 1, .1)); } for (let i = 0; i < 3; i++) { const a = i / 3 * PI2 + .3; l.push(tinte(mueve(new T3.SphereGeometry(.13, 9, 7), Math.cos(a) * .74, .08, Math.sin(a) * .74), '#4a4f5c', 1)); } return une(l); },
  });

  // ---- Lo que lleva cada figura: u.v.aur = Map de clave a aura viva ----
  const LL = new Set(); let reloj = 0; // unidades con algo puesto
  const PULSO = { arde: t => .78 + .22 * Math.sin(t * 9) * Math.sin(t * 5.3 + 1), corazon: t => { const k = t * 1.25 % 1; return .55 + .6 * Math.exp(-k * 7) + .45 * Math.exp(-Math.abs(k - .24) * 14); }, calma: t => .8 + .2 * Math.sin(t * 2.2), parpadea: t => .62 + .38 * Math.sin(t * 6.5), eco: t => .5 + .6 * Math.exp(-(t * .8 % 1) * 3) };
  const fija = o => p({ ...o, fijo: 1, a: 0, d: 1 }), quita = q => { if (q) { q.fijo = 0; q.t = q.d; } };
  function monta(v) { // crea lo que da vueltas, lo del suelo y los objetos de un aura
    const { r, a } = v, C = r.C; v.pz = []; if (r.suelo) { const [ti, , , ad, , hex] = r.suelo, c = hex ? cl(hex) : null; v.su = fija({ ti, m: 1, ad, c: c || C[1], cb: c || C[2], y: .05 }); }
    v.or = (r.orb || []).map(o => ({ o, l: [] })); v.ob = []; if (r.cupula) v.cu = VELO.saca('cupula', { c: C, k: 0, ad: .7, en: a.g });
    if (r.alas) v.al = Array.from({ length: 12 }, () => fija({ ti: r.alas[0], c: C[0].map(q => Math.min(1.15, q * .62)), cb: C[1].map(q => q * .85), ad: .12 })); if (r.nudo) { v.hi = fija({ ti: A.cinta, m: 2, c: C[0], cb: C[1], ad: .9 }); }
  }
  function suelta(v) { quita(v.su); quita(v.hi); for (const o of v.or || []) o.l.forEach(quita); for (const q of v.al || []) quita(q); for (const o of v.ob || []) EF.deja(o); if (v.ve) VELO.deja(v.ve); if (v.cu) VELO.deja(v.cu); v.su = v.hi = v.al = v.ve = v.cu = null; v.or = v.ob = []; }
  function ajusta(v, l, n, f) { while (l.length > n) f(l.pop()); }
  function grupos(u) { // qué auras tocan ahora, juntando lo que viene del mismo poder. w.ve_: lo que el combate ya ha enseñado
    const o = new Map(), ve = u.v.ve_; for (const b of u.buffs || []) { if (ve && !ve.has(b)) continue; const q = de(b); if (!q) continue; const y = o.get(q.k); if (y) { y.n = Math.max(y.n, b.k || 1); y.b = b; } else o.set(q.k, { ...q, n: b.k || 1, b }); } return o;
  }
  function casa(l = F ? F.units : []) { for (const u of l) if (u.v) u.v.ve_ = new Set(u.buffs); } // la animación ha alcanzado al motor: se ve todo lo que hay
  function nota(u, b) { if (u.v) { (u.v.ve_ ||= new Set()).add(b); } } // esta ya se ha contado
  function sincro(u) {
    const w = u.v, a = w && w.act; if (!a || w.fin || u.dead) return quitaTodo(u, a && !w.fin ? 1 : 0); const g = grupos(u); let m = w.aur; if (!m && !g.size) return; m ||= w.aur = new Map(); LL.add(u);
    if (w.aurA !== a) { for (const v of m.values()) suelta(v); m.clear(); w.aurA = a; } for (const [k, q] of g) { let v = m.get(k); if (v && v.sale) { v.sale = 0; } if (!v) { v = { r: q.r, a, mal: q.mal, t: 0, k: 0, kv: 0, em: Math.random(), f: Math.random() }; monta(v); m.set(k, v); } v.n = q.n; v.b = q.b; } for (const [k, v] of m) if (!g.has(k)) v.sale = 1;
  }
  function quitaTodo(u) { const w = u.v; if (w && w.aur) { for (const v of w.aur.values()) suelta(v); if (w.aurA) { w.aurA.u.uAura.value.w = 0; w.aurA.u.uTinte.value.w = 0; w.aurA.lento = 1; } w.aur = null; w.aurA = null; } LL.delete(u); }
  function limpia() { for (const u of [...LL]) quitaTodo(u); LL.clear(); }

  function cuadro(dt) { // cada cuadro: sigue a la figura, palpita y suelta cosas
    reloj += dt; if (!LL.size && !F) return; if (F) for (const u of F.units) { if (u.v && !ocupado && u.v.ve_ && u.buffs.some(b => !u.v.ve_.has(b))) u.v.ve_ = new Set(u.buffs); if (u.v && (u.buffs.length || u.v.aur)) sincro(u); }
    for (const u of [...LL]) { if (F && !F.units.includes(u)) { quitaTodo(u); continue; } protege('un aura', () => pinta(u, dt)); }
  }
  function pinta(u, dt) {
    const w = u.v, a = w && w.act, m = w && w.aur; if (!a || !m || !a.g.parent) return quitaTodo(u); const G = a.g.position, H = a.alto * a.g.scale.y, R_ = lim_(H * .33, .36, .95), se = a.g.visible, al = se ? (w.al ?? 1) < .5 ? .6 : 1 : 0; const l = [...m.values()].sort((p_, q) => q.r.pri - p_.r.pri), cal = M3.calidad, flojo = (cal === 0 ? .55 : cal === 1 ? .8 : 1) / Math.sqrt(Math.max(1, l.length * .6));
    let T = null, ns = [0, 0], nv = [0, 0], ng = 0; for (const v of l) if (v.r.velo) nv[v.mal ? 1 : 0]++; const ve = [0, 0], luz = [], turno = Math.floor(reloj / 2.2);
    for (const [k_, v] of m) { v.t += dt; v.k += ((v.sale ? 0 : 1) - v.k) * Math.min(1, dt * (v.sale ? 9 : 6)); if (v.sale && v.k < .03) { suelta(v); m.delete(k_); l.splice(l.indexOf(v), 1); } }
    if (!l.length) return quitaTodo(u);
    for (const v of l) {
      const r = v.r, C = r.C, i = v.mal ? 1 : 0, k = v.k * al, n = v.n || 1, x = G.x, y = G.y, z = G.z, gol = v.t < .5 ? 1 + Math.sin(v.t * 2 * Math.PI) * .5 : 1, pul = r.late ? PULSO[r.late](reloj + v.f * 3) : 1;
      if (r.velo) { // varias del mismo signo se turnan
        const mio_ = ve[i]++ === turno % nv[i] ? 1 : 0; v.kv += (mio_ * v.k - v.kv) * Math.min(1, dt * 5); const [tipo, an, h, fu, ad] = r.velo; if (v.kv > .02 && !v.ve) v.ve = VELO.saca(tipo, { c: C, ad, atras: tipo === 'muro' ? 0 : .45, en: a.g }); if (v.ve && v.kv <= .02) { VELO.deja(v.ve); v.ve = null; }
        if (v.ve) { const s = 1 / a.g.scale.y, q = v.ve; q.u.uK.value = fu * v.kv * al * gol * (.86 + .14 * pul) * (r.pk ? .75 + .1 * n : 1); if (tipo === 'muro') { q.scale.set(R_ * an * s, H * h * s, R_ * an * s); q.u.uF.value = .12; } else { q.u.uTam.value.set(R_ * 1.55 * an, H * 1.12 * h); q.position.y = 0; } }
      }
      if (v.cu) { v.cu.scale.setScalar(H * .62 / a.g.scale.y); v.cu.position.y = H * .5 / a.g.scale.y; v.cu.u.uK.value = 1.1 * k; }
      if (v.su) { const [, tam, vr, , op] = r.suelo, j = ns[i]++, q = v.su; q.x = x; q.z = z; q.y = .045 + (i ? 0 : .012) + j * .004; q.s = R_ * tam * (1.12 + (i ? 0 : .1)) * (1 + j * .24) * (.55 + .45 * Math.min(1.25, v.k * gol)) * (.97 + .03 * pul); q.r += vr * dt; q.a = j > 1 ? 0 : op * k * (.8 + .2 * pul); }
      if (r.orb) v.or.forEach(({ o, l: q }) => {
        const nn = o.pk ? Math.min(6, n) : o.n; while (q.length < nn) q.push(fija({ ti: o.ti, m: o.plano ? 1 : 0, c: o.col ? cl(o.col) : C[0], cb: o.col ? cl(o.col, .6) : C[1], ad: o.ad ?? 1 })); ajusta(v, q, nn, quita); const j = ng++, tapa = j > 3 ? 0 : 1;
        q.forEach((e, h) => { if (!e) return; const b = ((h / nn) + (o.fase || 0) + v.f * (o.fase === undefined ? 1 : 0) * 0 + reloj * (o.v || 0)) * PI2, rr = R_ * o.r * (1 + (1 - Math.min(1, v.k)) * 1.2) + (o.r ? j * .05 : 0), sw = Math.sin(reloj * 2.4 + h * 1.9 + v.f * 6);
          if (o.frente) { const d = M3.cam.position, X = d.x - x, Y = d.y - (y + H * o.y), Z = d.z - z, L_ = Math.hypot(X, Y, Z) || 1, g = R_ * o.r; e.x = x + X / L_ * g; e.y = y + H * o.y + Y / L_ * g; e.z = z + Z / L_ * g; } else { e.x = x + Math.cos(b) * rr; e.z = z + Math.sin(b) * rr; e.y = y + H * o.y + sw * (o.sube || .045) - (o.baja ? (reloj * .5 + h * .37) % 1 * .28 * H : 0); }
          e.s = o.s * (H / 1.7) ** .5 * (.4 + .6 * v.k) * (.94 + .06 * sw) * gol; e.as = o.aletea ? .45 + .55 * Math.abs(Math.sin(reloj * 9 + h)) : 1; if (o.aletea) e.as = 1; e.r = o.gira ? e.r + o.gira * dt : o.fuera ? fuera(Math.cos(b), Math.sin(b)) : o.boca ? Math.PI : o.ladea ? o.ladea : Math.sin(b) * .22; e.a = k * tapa * (o.baja ? Math.sin(((reloj * .5 + h * .37) % 1) * Math.PI) : o.frente ? .85 * (.7 + .3 * pul) : 1); });
      });
      if (v.al) { // alas: dos abanicos de plumas a la espalda, abiertos de abajo arriba
        const fx = -Math.sin(a.ang), fz = -Math.cos(a.ang), bate = Math.sin(reloj * 2.6) * .12, ln = r.alas[1] * H * .5; v.al.forEach((e, h) => { if (!e) return; const sg = h < 6 ? 1 : -1, q = h % 6, an = -.6 + q * .3 + bate, L_ = ln * (.6 + .08 * q), c_ = Math.cos(an), s_ = Math.sin(an), dx = fz * sg * c_ + fx * .35, dz = -fx * sg * c_ + fz * .35, g = L_ * .95; e.x = x + fx * R_ * .7 + dx * g; e.z = z + fz * R_ * .7 + dz * g; e.y = y + H * .55 + s_ * g; e.s = L_ * .66 * (.3 + .7 * v.k) * gol; e.r = girar(dx, s_, dz); e.a = k * .9; });
      }
      if (v.hi) { const s = v.b && v.b.src, q = s && s.v && s.v.act && !s.dead && s !== u ? s.v : null; if (q) { const y0 = y + H * .55, y1 = q.act.alto * .55; Object.assign(v.hi, { x, y: y0, z, dx: q.x + (q.ox || 0) - x, dy: y1 - y0, dz: q.y + (q.oz || 0) - z, s: .05 + .025 * pul, a: .5 * k }); if (Math.random() < dt * 9 * al) { const d = Math.hypot(v.hi.dx, v.hi.dz), t = .25 + d * .1; p({ x: q.x, y: y1, z: q.y, vx: -v.hi.dx / t, vy: -v.hi.dy / t, vz: -v.hi.dz / t, d: t, s: .12, s2: .07, ti: A.halo, c: C[0], c2: C[1], en: .1, sal: .85 }); } } else v.hi.a = 0; }
      if (r.obj) { let h = 0; for (const o of r.obj) { const nn = o.pk ? Math.min(o.m || 6, n * (o.m ? 1 : 1)) : o.m; for (let c = 0; c < nn; c++, h++) { let e = v.ob[h]; if (!e || e.userData.n !== o.n) { if (e) EF.deja(e); e = v.ob[h] = EF.obj(o.n); } const b = (c / nn + v.f + reloj * (o.orbita || 0)) * PI2, s = o.e * (H / 1.7) * Math.max(.01, Math.min(1.12, v.k * gol)); e.visible = se; e.scale.setScalar(s); e.position.set(x + Math.cos(b) * R_ * o.r, y + (o.y || 0) * H + (o.y ? 0 : (v.k - 1) * .25), z + Math.sin(b) * R_ * o.r); e.rotation.set(o.sale ? Math.sin(b) * .9 : 0, o.r && !o.sale ? -b + Math.PI / 2 : v.f * 6 + reloj * (o.orbita || 0) * PI2, o.sale ? -Math.cos(b) * .9 : 0); } } while (v.ob.length > h) EF.deja(v.ob.pop()); }
      if (r.em && se && !v.sale) { v.em += dt * r.em[0] * flojo * (r.pk ? .55 + .3 * n : 1); while (v.em > 1) { v.em--; if (EF.vivas < 1300) r.em[1]({ x, y, z, R: R_, H, C, k: n, t: reloj + v.f }); } }
      if (r.tinte) { const q = r.tinte[1] * (r.pkT ? .5 + .5 * Math.min(1, n / 3 + .17) : 1) * v.k; if (!T || q > T[1]) T = [r.tinte[0], q]; } if (r.luz) luz.push([C[1], r.luz * v.k * pul * (r.pkL ? .5 + .3 * n : 1) * gol]);
    }
    const U = a.u.uAura.value; if (luz.length) { const q = luz[turno % luz.length], f = Math.min(1, dt * 6); U.x += (q[0][0] - U.x) * f; U.y += (q[0][1] - U.y) * f; U.z += (q[0][2] - U.z) * f; U.w = q[1] * .62; } else U.w = 0; if (T) { const c = cl(T[0]); a.u.uTinte.value.set(c[0], c[1], c[2], T[1]); } else a.u.uTinte.value.w = 0; a.lento = Math.min(1, ...l.map(v => v.r.quieto ?? 1));
  }
  const girar = (dx, dy, dz) => { const m = M3.cam.matrixWorld.elements; return Math.atan2(dx * m[4] + dy * m[5] + dz * m[6], dx * m[0] + dy * m[1] + dz * m[2]) - Math.PI / 2; }, fuera = (x, z) => girar(x, 0, z);

  // ---- Al recibirla: lo que ayuda estalla hacia arriba; lo que pesa cae y se cierra ----
  function entra(u, b) {
    const w = u.v, a = w && w.act; if (!a) return; nota(u, b); const q = de(b); if (!q || !a.g.visible) return; const { r, mal } = q, C = r.C, x = w.x, z = w.y, H = a.alto * a.g.scale.y, R_ = lim_(H * .33, .36, .95), ti = r.suelo ? r.suelo[0] : A.circulo, dib = (r.orb && r.orb[0] || {}).ti ?? ti, U = a.u.uFlash.value;
    U.set(C[1][0], C[1][1], C[1][2], 1); EF.anima(.42, k => { U.w = .85 * (1 - k) ** 1.5; }, () => { U.w = 0; });
    if (mal) { p({ x, y: .06, z, s: R_ * 4.2, s2: R_ * 1.1, d: .34, ti: A.aro, m: 1, c: C[0], c2: C[1], cb: C[2], en: .25, sal: .8 }); for (let i = 0; i < 9; i++) { const h = i / 9 * PI2; p({ x: x + Math.cos(h) * R_ * 2, y: H * 1.35, z: z + Math.sin(h) * R_ * 2, vx: -Math.cos(h) * R_ * 3.2, vz: -Math.sin(h) * R_ * 3.2, vy: -H * 2.2, d: .42, s: .05, s2: .12, ti: A.halo, c: C[0], c2: C[1], cb: C[2], ad: .7, en: .1, sal: .7 }); } p({ x, y: H * 1.5, z, vy: -1.5, f: 2, s: .75, s2: .42, d: .62, ti: dib, c: C[0], c2: C[1], cb: C[2], ad: .7, en: .12, sal: .55 }); const v = VELO.saca('muro', { c: C, k: 1, ad: .5 }); v.position.set(x, 0, z); EF.anima(.45, k => { const s = R_ * (2.4 - 1.3 * k); v.scale.set(s, H * .7, s); v.u.uF.value = k; }, () => VELO.deja(v)); }
    else { const v = VELO.saca('muro', { c: C, k: 1.1, ad: .9 }); v.position.set(x, 0, z); EF.anima(.6, k => { const s = R_ * (1 + 1.1 * Math.sqrt(k)); v.scale.set(s, H * (.6 + 1.1 * k), s); v.u.uF.value = k; }, () => VELO.deja(v)); p({ x, y: .06, z, s: R_ * .5, s2: R_ * 2.9, d: .5, ti, m: 1, vr: 1.5, c: C[0], c2: C[1], cb: C[2], en: .05, sal: .4 }); for (let i = 0; i < 10; i++) { const h = az(0, PI2); p({ x: x + Math.cos(h) * R_, y: az(0, .3), z: z + Math.sin(h) * R_, vy: az(2, 3.6), f: 1.8, d: az(.5, .9), s: az(.09, .16), s2: .02, r: 0, ti: i % 3 ? A.destello : dib, c: C[0], c2: C[1], cb: C[1], ad: .9 }); } p({ x, y: H * .9, z, vy: 1.1, f: 2, s: .25, s2: .62, d: .75, ti: dib, c: C[0], c2: C[1], cb: C[1], ad: .85, en: .1, sal: .5 }); }
    EF.luz(x, 1.1, z, C[1], mal ? 9 : 13, .45);
  }
  EF.alLimpiar = limpia;
  return { de, escudo, entra, nota, casa, sincro, cuadro, limpia, quita: quitaTodo, pal, EST_, PODER, SUELTA, PENA, GOTA_, get vivas() { let n = 0; for (const u of LL) if (u.v && u.v.aur) n += u.v.aur.size; return n; } };
})();
