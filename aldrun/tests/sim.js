// Simula combates con la IA jugando en ambos bandos, con las 30 sendas a su nivel. Uso: node tests/sim.js [combates] [solo|jefe]
const carga = require('./carga'), X = carga(), O = require('./banco')(X), N = +process.argv[2] || 12, jefe = process.argv[3] === 'jefe', lv = jefe ? [20, 60, 100, 140, 200] : [1, 5, 12, 25, 50, 80, 110, 150, 200];
let sin = 0, todo = 0; console.log((jefe ? 'jefe en trío con Guardián y Floración' : 'grupo a solas') + ': % victorias / rondas\n' + ' '.repeat(16) + lv.map(l => String(l).padStart(9)).join(''));
for (const c of X.CLASSES.filter(c => !/^ref/.test(c.id))) c.esp.forEach((e, i) => {
  const eq = l => () => [carga.heroe(X, c.id, l, { esp: i }), ...(jefe ? [e.rol === 'tanque' ? ['saeta', 0] : ['baluarte', 0], e.rol === 'sanador' ? ['saeta', 0] : ['savia', 0]].map(([k, j]) => carga.heroe(X, k, l, { esp: j })) : [])];
  console.log(e.id.padEnd(16) + lv.map(l => { const o = O.serie(eq(l), l, jefe ? 'jefe' : 'grupo', N, 1); sin += o.sin; todo += N; return (Math.round(o.win * 100) + '/' + o.rondas.toFixed(1)).padStart(9); }).join(''));
});
console.log('sin terminar:', sin, 'de', todo); if (sin > todo * .03) process.exit(1);
