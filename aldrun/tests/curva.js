// Uso: node tests/curva.js <región>  — % de victorias con tríos y solitarios al azar de las sendas reales, según el multiplicador de los monstruos
const carga = require('./carga'), X = carga(), O = require('./banco')(X);
const r = +process.argv[2], hi = X.REGIONS[r] ? 20 * r + 20 : 200, mid = 20 * r + 10, sp = X.CLASSES.filter(c => c.esp && !/^ref/.test(c.id)).flatMap(c => c.esp.map((e, i) => ({ c: c.id, i, rol: e.rol })));
const de = rol => sp.filter(s => rol.includes(s.rol)), T = de(['tanque']), H = de(['sanador']), D = de(['dano', 'apoyo']);
const eq = (l, n) => i => { const R = X.rng32(i * 7919 + r * 31 + 5), p = a => a[R() * a.length | 0]; const l3 = n === 1 ? [sp[i % sp.length]] : n === 2 ? [p(D), p(H.concat(T))] : [p(D), p(T), p(H)]; return l3.map(s => carga.heroe(X, s.c, l, { esp: s.i })); };
const f = (n, l, tipo, N, difs) => difs.map(d => { const o = O.serie(eq(l, n), l, tipo, N, d); return `${Math.round(o.win * 100)}/${o.rondas.toFixed(0)}`.padStart(7); }).join('');
console.log(`r${r} nv${hi}`.padEnd(9), 'jefe3', f(3, hi, 'jefe', 30, [.85, 1, 1.2]), '| grupo3', f(3, mid, 'grupo', 24, [1, 1.4]), '| solo', f(1, mid, 'grupo', 60, [1, 1.25]), '| jefe1', f(1, hi, 'jefe', 30, [.85, 1, 1.2]));
