// Pisadas: cada vez que un pie apoya de verdad (lo dice marcha.js) suena según el suelo, levanta lo que haya en él y, donde se marca, deja la huella de ese pie. Quien ha conseguido unas huellas de honor (cumbre.js) deja las suyas en cualquier suelo
const PISADAS = (() => {
  // Por estilo de suelo (est, en paletas.js): son, qué suena; polvo: [color, tamaño, fuerza]; huella: [color, fuerza, segundos]
  const SUELO = [
    { son: 'hierba', polvo: ['#b9cf8a', .13, .22], huella: ['#2f5a1e', .43, 3.5] }, { son: 'hojas', polvo: ['#a08a58', .15, .28], huella: ['#1e3f2a', .49, 4] }, { son: 'arena', polvo: ['#f6e2b0', .2, .42], huella: ['#9a7436', .72, 12] },
    { son: 'piedra', polvo: ['#b8a89a', .17, .3], huella: ['#4a3c3a', .32, 4] }, { son: 'barro', polvo: ['#7a7a48', .12, .4], huella: ['#38402a', .85, 12] }, { son: 'arena', polvo: ['#f2cf98', .23, .46], huella: ['#9a5a28', .72, 12] },
    { son: 'nieve', polvo: ['#ffffff', .2, .6], huella: ['#5a7fb0', .85, 16] }, { son: 'hojas', polvo: ['#c8ffe4', .14, .4], huella: ['#9dffe0', .58, 2.6, 1] }, { son: 'ceniza', polvo: ['#a8968e', .24, .5], huella: ['#1e1618', .85, 12] },
    { son: 'cristal', polvo: ['#d8ccff', .13, .4], huella: ['#cdbcff', .65, 1.8, 1] }, { son: 'losa', polvo: ['#a89cb4', .14, .22], huella: ['#2a2438', .32, 3] }, { son: 'arena', polvo: ['#f0d8a8', .22, .45], huella: ['#8a6436', .72, 10] },
  ], MAX = 110, L = []; let mapa = null;
  const de = () => { const P = M3.P; return SUELO[P && P.ruedo ? 11 : P ? P.est : 0] || SUELO[0]; };
  function pisa(a, x, z, p, vel) {
    if (!M3.actores.has(a) || a.look.y || a.u.uAlfa.value < .5) return; const s = de(), g = a.alto / 2, u = MUN && modo === 'mundo' ? MUN.lider : null, mio = !u || (u.v && u.v.act === a), grande = Math.max(0, Math.min(1, (a.alto - 2.6) / 2)), fu = Math.min(1, .45 + vel * .12);
    if (F && modo === 'lucha' && F.units.some(q => q.v && q.v.act === a && oculto(q))) return; // quien va oculto no deja rastro
    suena(grande > .3 ? 'pisoton' : 'paso_' + s.son, (mio ? .34 : u ? .1 : .2) * fu * (1 + grande)); if (grande > .5 && !u) M3.sacude(.14 * grande);
    const [c, t, f] = s.polvo; if (mio || Math.random() < .6) EF.polvo(x, z, c, t * (.7 + g * .4 + grande) * fu, f * (.5 + fu * .5), 1 + Math.round(grande * 3));
    const hu = a.look.v && a.look.v.hue, [hc, hf, hd, luz] = hu ? [HONORES['p' + hu][4], .95, 5, 1] : s.huella; if (hu) { const [q, sube] = HUELLA_HONOR[hu], C = AURA.pal(hc); EF.p({ x, y: .06, z, vy: sube, f: .5, d: .8, s: .13, s2: .03, r: Math.random() * 6, vr: 1.5, ti: EF.ATLAS[q], c: C[0], c2: C[1], cb: C[1], ad: .8, en: .1, sal: .6 }); } if (L.length >= MAX) L.shift(); L.push({ x, z, r: -a.ang, s: (p.n && a.piernas ? .2 : .17 + .09 * g) * (a.piernas ? g : 1), k: a.piernas ? p.lado : 2, c: hc, f: hf * (a.piernas ? 1 : .8), d: hd, t: 0, luz });
  }
  function cuadro(dt) { if (mapa !== M3.estado.fund) { mapa = M3.estado.fund; L.length = 0; } for (let i = 0; i < L.length; i++) { const h = L[i]; h.t += dt; if (h.t >= h.d) { L.splice(i--, 1); continue; } const q = h.t / h.d; M3.marca(9, h.x, h.z, h.c, h.f * Math.min(1, h.t * 14) * (1 - q * q), h.s * (h.luz ? 1 + q * .5 : 1), h.r, h.k); } }
  MARCHA.alPisar = (...x) => protege('una pisada', () => pisa(...x)); M3.cadaCuadro.push(cuadro);
  return { L, SUELO };
})();
