// Juega la campaña entera, del nivel 1 al 200, con la economía real: el héroe empieza sin nada y solo lleva lo que gana, compra o forja.
// Uso: node tests/campana.js [clase:senda,clase:senda…] [héroes 1|3] [semilla]     — p. ej. node tests/campana.js piromante:0 1
const carga = require('./carga'), X = carga(), quienes = (process.argv[2] || 'piromante:0').split(',').map(s => s.split(':')), n = +(process.argv[3] || 1), rnd = X.rng32(+(process.argv[4] || 1)); Math.random = rnd;
const g = X.partidaNueva(); X.G = g; const nuevo = ([c, e], l = 1) => { const h = X.newHero(c, c); h.lvl = l; h.pts = (l - 1) * 5; h.quiere = +e || 0; g.heroes.push(h); if (g.party.length < 3) g.party.push(g.heroes.length - 1); return h; }; nuevo(quienes[0]);
const grupo = () => g.party.map(i => g.heroes[i]), lv = () => grupo()[0].lvl, banda = {}, mira = l => banda[Math.min(9, (l - 1) / 20 | 0)] ||= { com: 0, der: 0, ron: 0, comp: 0, forj: 0, jef: 0, intentos: 0 };
function arregla() { // lo que haría cualquiera entre combates: elegir senda, repartir puntos, vestirse, cobrar misiones, forjar y comprar
  for (const h of grupo()) { if (h.lvl >= 10 && !h.ele) X.eligeSenda(h, h.quiere, 1); X.armadoRecomendado(h); }
  for (let r = 0; r <= Math.min(9, (lv() - 1) / 20 | 0); r++) for (const q of X.misiones(r)) if (q.done && !q.got) X.cobraMision(q);
  for (const h of grupo()) { const w = X.pesos(h), el = h.lvl >= 10 ? X.sendaDe(h).el : X.CLS[h.cls].els[0]; let t = 0; X.TIERS.forEach((v, i) => { if (v <= h.lvl) t = i; });
    for (const s in X.SLOTS) for (const [k, q] of [['forj', 1], ['comp', 0]]) { const it = { t, s, e: el, q }, tiene = h.eq[s] ? X.valorObjeto(h.eq[s], w) : 0; if (X.valorObjeto(it, w) <= tiene * 1.12 + 1) continue; if (k === 'forj') { if (!X.puedeForjar(t, s)) continue; X.forja(t, s, el); } else { if (g.gold < X.itemPrice(it)) continue; g.gold -= X.itemPrice(it); g.inv.push(it); } mira(h.lvl)[k]++; X.mejorEquipo(h); } }
  for (let i = 0; i < 4; i++) { const a = X.vitrina()[i]; if (!a.ido && a.p < g.gold * .7 && grupo().some(h => X.TIERS[a.it.t] <= h.lvl && X.valorObjeto(a.it, X.pesos(h)) > (h.eq[a.it.s] ? X.valorObjeto(h.eq[a.it.s], X.pesos(h)) : 0) * 1.1)) { X.compraVitrina(i); mira(lv()).vit = (mira(lv()).vit || 0) + 1; for (const h of grupo()) X.mejorEquipo(h); } }
  for (const h of grupo()) for (const it of Object.values(h.eq)) if (X.TIERS[it.t] > h.lvl - 10 || h.lvl === 200) while (X.mejorable(it) && X.costeMejora(it).gold < g.gold * .5) { X.mejora(it); mira(h.lvl).mej = (mira(h.lvl).mej || 0) + 1; }
  g.inv = g.inv.filter(it => { if (X.TIERS[it.t] > lv() - 12) return true; g.gold += Math.round(X.itemPrice(it) / 4); return false; }).slice(0, 150);
}
function pelea(foes, mapa) { const f = new X.Fight(mapa, X.tropa(grupo()), foes, rnd); carga.juega(X, f, 45); return f; }
let total = 0, tope = 9000; const jefes = [], maz = { n: 0, ok: 0, cae: [0, 0, 0], queda: 0 };
while (lv() < 200 && total < tope) {
  if (n > 1 && g.heroes.length < n && lv() >= [0, 6, 12][g.heroes.length]) nuevo(quienes[g.heroes.length] || quienes[0], Math.max(1, lv() / 2 | 0)); arregla(); const l = lv(), r = Math.min(9, (l - 1) / 20 | 0), b = mira(l); g.r = r;
  const zonas = X.ORDEN.map(([x, y]) => [x, y, X.nivelZona(r, x, y)]).filter(z => z[2]), z = zonas.filter(z => z[2][1] <= l + 1).pop() || zonas[0]; g.mx = z[0]; g.my = z[1];
  const f = pelea(X.genGroup(r, z[2][0], z[2][1], g.party.length, rnd).map(q => X.mobUnit(r, q.i, q.l)), X.genMap(X.semillaDe(r, z[0], z[1]) + (rnd() * 50 | 0))); total++; b.com++; b.ron += f.round;
  if (f.over && f.over.win) X.cobra(f.units.filter(u => u.side && !u.owner), {}); else b.der++;
  if (l >= X.regHi(r) - 1 && !g.maz[r] && total % 4 === 0) { b.intentos++; maz.n++; let ok = 1; for (let s = 1; s < 4 && ok; s++) { const q = pelea(X.enemigosSala(r, s, 0), X.genMap(5000 + r * 11 + s, true)); total++; b.ron += q.round; b.com++; ok = q.over && q.over.win; if (ok) X.cobra(q.units.filter(u => u.side && !u.owner), {}); else { b.der++; maz.cae[s - 1]++; if (s === 3) { const j = q.units.find(u => u.boss); maz.queda += j && !j.dead ? j.hp / j.mhp : 0; } } } if (ok) { maz.ok++; b.jef = 1; jefes.push(`${X.REGIONS[r].b[0]} al ${lv()}`); } }
}
const s = b => `${String(b.com).padStart(4)} combates, ${String(Math.round(b.der / b.com * 100)).padStart(3)} % perdidos, ${(b.ron / b.com).toFixed(1)} rondas, ${b.comp} compras, ${b.vit || 0} de vitrina, ${b.forj} forjas, ${b.mej || 0} mejoras, jefe ${b.jef ? 'vencido' : 'no'} (${b.intentos} intentos)`;
console.log(`${quienes.slice(0, n).map(q => q.join(':')).join(' + ')}: nivel ${lv()} en ${total} combates, ${g.gold} de oro`); console.log(`  Mazmorras en normal: ${maz.ok} ganadas en ${maz.n} intentos; cae en la sala 1, 2 y 3: ${maz.cae.join(', ')}; al jefe le queda de media un ${Math.round(maz.queda / (maz.cae[2] || 1) * 100)} % de vida`); if (!process.argv[5]) for (const k in banda) console.log(`  ${String(k * 20 + 1).padStart(3)}–${k * 20 + 20}: ${s(banda[k])}`);
