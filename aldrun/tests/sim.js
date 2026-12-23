// Simula combates con la IA jugando en ambos bandos. Uso: node tests/sim.js [combates] [solo|jefe|jefesolo]
const carga = require('./carga'), X = carga(), N = +process.argv[2] || 30;
function duel(ids, lvl, seed, boss) {
  const r = X.rng32(seed), reg = Math.min(9, (lvl - 1) / 20 | 0), hs = ids.map(id => carga.heroe(X, id, lvl));
  const foes = boss ? X.bossGroup(reg, ids.length) : X.genGroup(reg, lvl, lvl, ids.length, r).map(g => X.mobUnit(reg, g.i, g.l));
  const f = carga.juega(X, new X.Fight(X.genMap(seed), hs.map(X.heroUnit), foes, r));
  return { win: !!(f.over && f.over.win), stuck: !f.over, round: f.round };
}
const mode = process.argv[3] || 'solo', lv = mode === 'solo' ? [1, 5, 12, 25, 50, 80, 110, 150, 200] : [20, 60, 100, 140, 200];
let stuck = 0, all = 0;
console.log(mode + ': % victorias / rondas\n' + ' '.repeat(12) + lv.map(l => String(l).padStart(9)).join(''));
for (const c of X.CLASSES) {
  const team = mode === 'jefe' ? [c.id, 'baluarte', 'savia'] : [c.id];
  console.log(c.id.padEnd(12) + lv.map(l => { let w = 0, r = 0; for (let i = 0; i < N; i++) { const d = duel(team, l, i * 131 + l, mode !== 'solo'); w += d.win; r += d.round; stuck += d.stuck; all++; } return (Math.round(w / N * 100) + '/' + (r / N).toFixed(1)).padStart(9); }).join(''));
}
console.log('sin terminar:', stuck, 'de', all);
if (stuck > all * .03) process.exit(1);
