// Pensar no puede tocar nada: la IA ensaya turnos en una copia, y el combate de verdad tiene que quedar idéntico. Si no, dos pantallas del mismo combate acaban viendo cosas distintas. Uso: node tests/ensayo.js [combates=20] [semilla=1]. Pasa por las diez regiones
const carga = require('./carga'), X = carga(), { heroe } = carga, [, , N = 20, S0 = 1] = process.argv, fugas = {}, SUYO = new Set(['plan', 'aim', 'lejos']); let n = 0; // plan, aim y lejos son apuntes de la propia IA: no salen en la huella ni cambian lo que pasa
function foto(f) { const ids = new Map(), m = new Map(), v = (q, r) => { if (q === null || typeof q !== 'object') { if (typeof q !== 'function') m.set(r, q); return; } if (ids.has(q)) { m.set(r, '#' + ids.get(q)); return; } ids.set(q, r); if (q instanceof Map) { let i = 0; for (const [a, b] of q) { v(a, `${r}.${i}c`); v(b, `${r}.${i++}`); } } else if (q instanceof Set) { let i = 0; for (const a of q) v(a, `${r}.${i++}`); } else for (const k of Object.keys(q)) if (!SUYO.has(k)) v(q[k], r + '.' + k); }; v(f.units, 'u'); v(f, 'f'); return m; }
for (let s = +S0; s < +S0 + +N; s++) {
  const R = X.rng32(s * 77), l = 20 + s % 10 * 20, h = () => heroe(X, X.CLASSES[R() * X.CLASSES.length | 0].id, l, { esp: R() * 3 | 0 }), r = Math.min(9, (l - 1) / 20 | 0), us = X.tropa([h(), h(), h()]), f = new X.Fight(X.genMap(s * 13 + 5), us, X.bossGroup(r, 3, 1.2), R); f.start();
  for (let g = 0; !f.over && f.round < 14 && g < 4000; g++) {
    const u = f.cur; for (let i = 0; !f.over && f.cur === u && !u.dead && i < 25; i++) {
      const A = foto(f), o = f.ai(u), B = foto(f); n++; for (const [k, q] of new Map([...A, ...B])) if (!Object.is(A.get(k), B.get(k))) { const c = k.replace(/\.\d+/g, '.n'); (fugas[c] ||= [0, u.name, `${k}: ${A.get(k)} → ${B.get(k)}`])[0]++; void q; }
      if (!o || !(o.move ? f.move(u, o.move) : f.cast(u, o.sp, o.x, o.y)).length) break;
    } if (!f.over && f.cur === u) f.next(); f.take();
  }
}
const l = Object.entries(fugas).sort((a, b) => b[1][0] - a[1][0]); console.log(l.length ? `MAL: pensar cambia el combate (${l.length} sitios)\n` + l.slice(0, 12).map(([k, q]) => ` - ${k} ×${q[0]} (${q[1]}) ${q[2]}`).join('\n') : `Bien: ${n} decisiones sin tocar el combate`); process.exitCode = l.length ? 1 : 0;
