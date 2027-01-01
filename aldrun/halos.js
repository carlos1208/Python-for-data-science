// Halos: el aro de luz que un héroe lleva bajo los pies si lo ha conseguido (cumbre.js, HONORES). Se ve en el mapa y en combate, y lo ven también los demás porque viaja en el aspecto.
// Son dibujos fijos del mismo lote que los demás efectos: no añaden ni un objeto más que pintar.
const HALOS = (() => {
  const A = EF.ATLAS, PI2 = Math.PI * 2, az = (a, b) => a + Math.random() * (b - a), LLEVAN = new Map(); let reloj = 0;
  // Por letra: aros [[dibujo, tamaño, giro, brillo, opacidad]], orb [dibujo, cuántos, tamaño, altura, vueltas por segundo, plano], em [veces por segundo, dibujo, tamaño, cuánto sube]
  const TIPOS = {
    a: { aros: [[A.circulo, 1.5, .25, 1, .8], [A.quemado, 1.25, 0, .1, .5]], orb: [A.llama, 3, .15, .12, .22], em: [5, A.destello, .07, 1] },
    b: { aros: [[A.copo, 1.55, .15, .9, .85], [A.aro, 1.6, 0, 1, .4]], orb: [A.copo, 4, .11, .16, .14], em: [4, A.copo, .08, .35] },
    c: { aros: [[A.aro, 1.5, 0, .7, .55]], orb: [A.hoja, 6, .14, .14, .2], em: [3, A.hoja, .09, .6] },
    d: { aros: [[A.estrella, 1.6, -.2, 1, .7], [A.aro, 1.5, 0, 1, .5]], orb: [A.relampago, 3, .16, .2, .5], em: [7, A.destello, .08, .4], late: 1 },
    e: { aros: [[A.remolino, 1.75, -.7, .45, .85], [A.aro, 1.5, 0, .5, .5]], orb: [A.luna, 3, .13, .22, .12], em: [4, A.humo, .22, .5] },
    f: { aros: [[A.circulo, 1.6, .12, 1, .75]], orb: [A.estrella5, 5, .11, .2, .12], em: [5, A.destello, .1, .5] },
    g: { aros: [[A.aro, 1.6, 0, 1, .75], [A.circulo, 1.2, -.12, 1, .45]], orb: [A.hoja, 12, .17, .06, .05, 1], em: [2, A.destello, .1, .7] },
    h: { aros: [[A.diana, 1.75, .3, 1, .8], [A.estrella, 1.4, -.3, 1, .6]], orb: [A.estrella5, 6, .14, .18, .22], em: [6, A.destello, .11, 1.1], late: 1 },
    i: { aros: [[A.quemado, 1.7, .1, .1, .7], [A.remolino, 1.8, .5, 1, .8]], orb: [A.llama, 7, .19, .1, .16], em: [8, A.destello, .08, 1.5], late: 1 },
  };
  const quita = l => { for (const q of l) if (q) { q.fijo = 0; q.t = q.d; } }, deja = a => { const v = LLEVAN.get(a); if (v) { quita(v.a); quita(v.o); LLEVAN.delete(a); } };
  function pon(a, k) { const T = TIPOS[k], C = AURA.pal(HONORES['h' + k][4]), f = (ti, m, ad) => EF.p({ ti, m, c: m ? C[1] : C[0], c2: C[1], cb: C[2], ad: ad * .6, fijo: 1, a: 0, d: 1, y: .05 }), v = { k, C, T, em: 0, f: Math.random() * PI2, a: T.aros.map(q => f(q[0], 1, q[3])), o: Array.from({ length: T.orb[1] }, () => f(T.orb[0], T.orb[5] ? 1 : 0, .8)) }; LLEVAN.set(a, v); return v; }
  function cuadro(dt) {
    reloj += dt; for (const a of LLEVAN.keys()) if (!M3.actores.has(a) || !a.look.v || a.look.v.halo !== LLEVAN.get(a).k) deja(a);
    for (const a of M3.actores) {
      const k = a.look.v && a.look.v.halo; if (!k || !TIPOS[k]) continue; const v = LLEVAN.get(a) || pon(a, k), T = v.T, g = a.g.position, u = F && modo === 'lucha' ? F.units.find(q => q.v && q.v.act === a) : null, se = a.g.visible && !(u && u.dead) ? a.u.uAlfa.value : 0, R = Math.max(.36, Math.min(.95, a.alto * a.g.scale.y * .33)), pul = T.late ? .82 + .18 * Math.sin(reloj * 3.4 + v.f) : .93 + .07 * Math.sin(reloj * 1.6 + v.f);
      v.a.forEach((q, i) => { if (!q) return; const [, s, r, , op] = T.aros[i]; q.x = g.x; q.z = g.z; q.y = .034 + i * .004; q.s = R * s; q.r = (q.r || 0) + r * dt; q.a = op * se * pul; });
      const [, n, s, y, w, plano] = T.orb; v.o.forEach((q, i) => { if (!q) return; const b = (i / n + reloj * w) * PI2 + v.f; q.x = g.x + Math.cos(b) * R * 1.42; q.z = g.z + Math.sin(b) * R * 1.42; q.y = plano ? .05 : y + Math.sin(reloj * 2.2 + i * 1.7) * .05; q.s = s; q.r = plano ? -b + Math.PI * .1 : Math.sin(b * 2) * .4; q.a = se * pul; });
      v.em += dt * T.em[0]; while (v.em > 1) { v.em--; if (se > .5 && EF.vivas < 900) { const b = az(0, PI2); EF.p({ x: g.x + Math.cos(b) * R * az(1, 1.5), y: az(.03, .15), z: g.z + Math.sin(b) * R * az(1, 1.5), vy: T.em[3] * az(.5, 1), d: az(.7, 1.2), s: T.em[2], s2: T.em[2] * .3, r: az(0, 7), vr: az(-2, 2), ti: T.em[1], c: v.C[0], c2: v.C[1], cb: v.C[1], ad: .8, en: .15, sal: .6 }); } }
    }
  }
  const antes = EF.alLimpiar; EF.alLimpiar = () => { if (antes) antes(); LLEVAN.clear(); }; M3.cadaCuadro.push(dt => protege('los halos', () => cuadro(dt)));
  return { TIPOS, LLEVAN };
})();
const HUELLA_HONOR = { a: ['llama', .9], b: ['copo', .3], c: ['hoja', .5], d: ['humo', .4], e: ['destello', .8] }; // lo que salta de cada huella: dibujo y cuánto sube
