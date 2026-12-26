// Qué ocho poderes le convienen a cada senda: la tabla RINDE de poderes.js, que es la barra recomendada. Uso: node tests/barras.js [clase:senda,…|todas] [combates=14] [procesos=4] [semilla=1]
// Se le dan todos los que sabe y se mira cuánto aporta cada uno cuando juega solo; se le quita lo que menos aporta y se vuelve a medir, hasta que le caben. Lo que salió antes va al final de la lista.
// Aportar es lo que valía cada lanzamiento cuando lo hizo (la cuenta de la IA), en combates de grupo y contra jefes, a solas y con compañeros. Escribe una línea por senda, lista para pegar.
const { fork } = require('child_process'), carga = require('./carga'), X = carga(), O = require('./banco')(X), TOPES = X.TRAMOS_HZ;
const ruta = (c, i, l, n, sem) => {
  const mk = () => { const h = carga.heroe(X, c, l, { esp: i }); h.hz = { [i]: { n: '-' } }; return h; }, sabe = X.heroSpells(mk()), rol = X.CLS[c].esp[i].rol, eq = { tanque: ['refS', 'refD'], sanador: ['refT', 'refD'], dano: ['refT', 'refS'], apoyo: ['refT', 'refD'] }[rol].map(id => carga.heroe(X, id, l)); let quedan = sabe.map(s => s.cod); const fuera = [];
  const mide = cods => { const v = Object.fromEntries(cods.map(c => [c, 0])); for (let k = 0; k < n; k++) {
    const solo = k % 2, r = X.rng32(k * 131 + l + sem * 7919), reg = Math.min(9, (l - 1) / 20 | 0), us = X.tropa(solo ? [mk()] : [mk(), ...eq]), u = us[0], foes = k % 4 < 2 ? X.genGroup(reg, l, l, us.length, r).map(g => X.mobUnit(reg, g.i, g.l)) : X.bossGroup(reg, us.length, solo ? .8 : 1.15); u.spells = X.heroSpells(mk()).filter(s => cods.includes(s.cod)); u.lejos = undefined;
    const f = new X.Fight(X.genMap(k * 77 + l + sem), us, foes, r), c0 = f.cast; let total = 0; const w = {}; f.cast = function (a, sp, x, y) { if (this === f && a === u && sp.cod) { const q = Math.max(0, this.value(a, sp, x, y, a)); w[sp.cod] = (w[sp.cod] || 0) + q; total += q; } return c0.call(this, a, sp, x, y); }; carga.juega(X, f, 40); for (const q in w) v[q] += w[q] / (total || 1);
  } return cods.slice().sort((a, b) => v[b] - v[a]); };
  for (;;) { const o = mide(quedan); if (quedan.length <= X.BARRA) return o.concat(fuera).join(''); const q = Math.min(quedan.length - X.BARRA, Math.max(1, (quedan.length - X.BARRA) / 3 | 0)); const gasta = c => { const s = sabe.find(s => s.cod === c); return s.gasta || s.todo; }, salvo = o.filter(gasta).length ? o.find(gasta) : '', van = o.filter(c => c !== salvo).slice(-q); fuera.unshift(...van); quedan = quedan.filter(c => !van.includes(c)); } // el que mejor gasta el recurso no sale nunca
};
if (process.send) process.on('message', m => { process.send(ruta(...m)); });
else (async () => {
  const [, , que = 'todas', n = 14, pro = 4, sem = 1] = process.argv, L = X.CLASSES.filter(c => X.IDS.includes(c.id)).flatMap(c => c.esp.map((e, i) => [c.id, i, e.id])).filter(q => que === 'todas' || que.split(',').includes(q[0] + ':' + q[1])), res = {}, tareas = L.flatMap(q => TOPES.map((l, t) => [q, t, l])).sort((a, b) => b[2] - a[2]), t0 = Date.now();
  await Promise.all(Array.from({ length: +pro }, () => new Promise((ok, mal) => { const h = fork(__filename); let q; const da = () => { q = tareas.shift(); if (!q) { h.kill(); return ok(); } h.send([q[0][0], q[0][1], q[2], +n, +sem]); }; h.on('message', r => { (res[q[0][2]] ||= [])[q[1]] = r; da(); }); h.on('error', mal); h.on('exit', c => c && mal(Error('se ha caído ' + q))); da(); })));
  for (const [, , id] of L) console.log(`  ${id}: [${res[id].map(s => `'${s}'`).join(', ')}],`); console.log(`// ${((Date.now() - t0) / 1000).toFixed(0)} s`);
})();
