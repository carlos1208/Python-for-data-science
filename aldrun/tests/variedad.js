// El modo automático no puede vivir de los mismos dos o tres hechizos. Uso: node tests/variedad.js [nivel=200] [combates por senda=6] [clase]
// Cada senda pelea con dos compañeros, contra grupos y contra jefes duros. Se mira cuánto pesan sus tres hechizos más usados, cuántas veces repite hechizo en un turno, cuántas repite el turno anterior entero, y que quien se cura a sí mismo se cure de verdad.
const carga = require('./carga'), X = carga(), { heroe } = carga, [, , NV = 200, N = 6, CL] = process.argv, l = +NV, T = { t3: 0, dis: 0, rep: 0, ig: 0, n: 0 }, malos = [];
for (const c of X.CLASSES) if (!CL || c.id === CL) c.esp.forEach((e, k) => {
  const usa = {}; let turnos = 0, tiros = 0, rep = 0, igual = 0, dis = 0, vacias = 0;
  for (let n = 0; n < +N; n++) {
    const R = X.rng32(n * 977 + l * 31 + k), r = Math.min(9, (l - 1) / 20 | 0), con = e.rol === 'tanque' ? [['saeta', 0], ['savia', 0]] : e.rol === 'sanador' ? [['baluarte', 0], ['saeta', 0]] : [['baluarte', 0], ['savia', 0]];
    const us = X.tropa([[c.id, k], ...con].map(([q, i]) => heroe(X, q, l, { esp: i }))), foes = n % 2 ? X.bossGroup(r, 3, 1.4) : X.genGroup(r, l, l, 3, R).map(g => X.mobUnit(r, g.i, g.l)), f = new X.Fight(X.genMap(n * 13 + 5), us, foes, R), yo = us[0], vistos = new Set(), cast = f.cast; let antes = '';
    f.cast = function (u, sp, x, y) { if (this === f && u === yo && sp.r[1] && !sp.a && sp.fx[0].k === 'heal' && !this.at(x, y)) vacias++; return cast.call(this, u, sp, x, y); }; f.start();
    for (let g = 0; !f.over && f.round < 60 && g < 6000; g++) { const u = f.cur; for (let i = 0; !f.over && f.cur === u && !u.dead && i < 25 && f.auto(u); i++); if (u === yo && u.hechos.length) { const h = u.hechos, t = [...h].sort().join(); turnos++; tiros += h.length; rep += h.length > new Set(h).size ? 1 : 0; igual += t === antes ? 1 : 0; antes = t; for (const s of h) { usa[s] = (usa[s] || 0) + 1; vistos.add(s); } } if (!f.over && f.cur === u) f.next(); f.take(); }
    dis += vistos.size;
  }
  const t3 = Object.values(usa).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / tiros, q = { t3, dis: dis / N, rep: rep / turnos, ig: igual / turnos }; for (const s in q) T[s] += q[s]; T.n++;
  if (t3 > .7 || /* con ocho en la barra, tres son ya el 38 % aunque se usen todos por igual */ q.ig > .2 || vacias) malos.push(`${e.n}: sus tres más usados son el ${Math.round(t3 * 100)} %, repite el turno entero el ${Math.round(q.ig * 100)} % de las veces${vacias ? ` y tira ${vacias} curas al suelo` : ''}`);
});
const p = v => Math.round(v / T.n * 100); console.log(`Nivel ${l}: ${(T.dis / T.n).toFixed(1)} hechizos distintos por combate; los tres más usados son el ${p(T.t3)} %; repite hechizo en el ${p(T.rep)} % de los turnos y el turno entero en el ${p(T.ig)} %`);
console.log(malos.length ? 'DEMASIADO REPETITIVO\n - ' + malos.join('\n - ') : 'Automático variado'); process.exitCode = malos.length ? 1 : 0;
