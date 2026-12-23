// Simula combates con la IA jugando en ambos bandos. Uso: node tests/sim.js [combates] [solo|jefe|jefesolo]
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['data.js', 'engine.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
vm.runInThisContext(src + ';Object.assign(globalThis,{CLASSES,CLS,REGIONS,TIERS,SLOTS,Fight,genMap,bossGroup,genGroup,heroUnit,mobUnit,rng32,autoStats,newHero,xpNeed,fightXp,gainXp,ELS,SPELL_LV,CELLS,EXITS,heroStats})');
const N = +process.argv[2] || 30;
const gear = (h, q = 0) => { let t = 0; TIERS.forEach((T, i) => { if (T <= h.lvl) t = i; }); if (h.lvl > 1) for (const s in SLOTS) h.eq[s] = { t, s, e: CLS[h.cls].els[0], q }; };
function duel(ids, lvl, seed, boss) {
  const r = rng32(seed), reg = Math.min(9, (lvl - 1) / 20 | 0);
  const hs = ids.map(id => { const h = newHero(id, id); h.lvl = lvl; h.pts = (lvl - 1) * 5; autoStats(h); gear(h); return h; });
  const foes = boss ? bossGroup(reg, ids.length) : genGroup(reg, lvl, lvl, ids.length, r).map(g => mobUnit(reg, g.i, g.l));
  const f = new Fight(genMap(seed), hs.map(heroUnit), foes, r); f.start();
  let g = 0; while (!f.over && f.round < 60 && g++ < 8000) { const u = f.cur; let n = 0; while (!f.over && f.cur === u && !u.dead && n++ < 25 && f.auto(u)); if (!f.over) { f.next(); f.take(); } }
  const xp = f.over && f.over.win ? fightXp(foes, lvl, heroStats(hs[0]).sab) : 0;
  return { win: !!(f.over && f.over.win), stuck: !f.over, round: f.round, xp };
}
const mode = process.argv[3] || 'solo', lv = mode === 'solo' ? [1, 5, 12, 25, 50, 80, 110, 150, 200] : [20, 60, 100, 140, 200];
let stuck = 0, all = 0;
console.log(mode + ': % victorias / rondas\n' + ' '.repeat(12) + lv.map(l => String(l).padStart(9)).join(''));
for (const c of CLASSES) {
  const team = mode === 'jefe' ? [c.id, 'baluarte', 'savia'] : [c.id];
  console.log(c.id.padEnd(12) + lv.map(l => { let w = 0, r = 0; for (let i = 0; i < N; i++) { const d = duel(team, l, i * 131 + l, mode !== 'solo'); w += d.win; r += d.round; stuck += d.stuck; all++; } return (Math.round(w / N * 100) + '/' + (r / N).toFixed(1)).padStart(9); }).join(''));
}
console.log('sin terminar:', stuck, 'de', all);
if (stuck > all * .03) process.exit(1);
