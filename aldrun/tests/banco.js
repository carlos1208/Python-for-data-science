// Mediciones comunes para equilibrar clases. Los muñecos tienen PA de sobra: quitarles PA no cuenta aquí, sino en los combates contra jefes.
// Todo se compara con lo que se espera de un héroe normal de ese nivel:
//   daño 1,00 = expDmg(nivel) por ronda; aguante 1,00 = expHp(nivel) de golpes brutos; curas 1,00 = un 10 % de expHp(nivel) por ronda.
const carga = require('./carga');
module.exports = X => {
  const { S, D, H, HV, SH, SHV, B, PON, ME, TP, ZONE, RPM, Fight, mkUnit, CELLS, dist } = X;
  // Compañeros de referencia: sencillos y estables, para que el resultado no dependa de otras clases a medio hacer.
  const ref = (id, rol, el, rep, sp) => { if (!X.CLS[id]) X.CLASE({ id, n: id, els: [el], col: '#888888', dif: 1, d: '', pas: { n: '', d: '' }, sp: sp.slice(0, 8), esp: [{ id: id + '1', n: id, rol, el, rep, d: '', pas: { n: '', d: '' }, sp: sp.slice(8) }] }); };
  ref('refD', 'dano', 't', { fue: 3, vit: 1 }, [S('a1', 3, [1, 6], [D('*', 3)]), S('a2', 4, [1, 6], [D('*', 4.3)], { pt: 1 }), S('a3', 4, [1, 6], [D('*', 3)], { a: ['x', 1], pt: 1 }), S('a4', 2, [0, 0], [B('dp', 30, 2, ME)], { cd: 4 }), S('a5', 5, [1, 6], [D('*', 7)], { cd: 2 }), S('a6', 4, [1, 7], [D('*', 3.4)], { a: ['c', 2], cd: 2 })]);
  ref('refM', 'dano', 't', { fue: 3, vit: 1 }, [S('m1', 3, [1, 1], [D('*', 3.3)]), S('m2', 4, [1, 1], [D('*', 4.8)], { pt: 1 }), S('m3', 4, [0, 0], [D('*', 3.1)], { a: ['c', 1], pt: 1 }), S('m4', 2, [0, 0], [B('dp', 30, 2, ME)], { cd: 4 }), S('m5', 3, [1, 4], [TP, D('*', 2.4)], { a: ['c', 1], free: 1, nl: 1, cd: 3 }), S('m6', 5, [1, 1], [D('*', 7.6)], { cd: 2 })]); X.CLS.refM.esp[0].cerca = 1; // cuerpo a cuerpo
  ref('refT', 'tanque', 't', { vit: 2, fue: 1 }, [S('b1', 3, [1, 1], [D('*', 3.2)]), S('b2', 2, [1, 5], [PON('provocado')], { pt: 1, a: ['x', 1], cd: 2 }), S('b3', 2, [0, 0], [SHV(14, 2, ME)], { cd: 3 }), S('b4', 3, [0, 0], [D('*', 2.2), RPM(1)], { a: ['c', 1], pt: 1 }), S('b5', 2, [0, 0], [B('res', 20, 2, ME)], { cd: 4 }), S('b6', 3, [0, 0], [SHV(8, 2)], { a: ['c', 3], cd: 3 })]);
  ref('refS', 'sanador', 'f', { int: 3, vit: 1 }, [S('c1', 3, [1, 6], [D('*', 2.8)]), S('c2', 3, [0, 6], [H(3.4)], { pt: 2 }), S('c3', 4, [0, 5], [H(3)], { a: ['c', 2], cd: 2 }), S('c4', 3, [0, 6], [SH(6, 2)], { cd: 2 }), S('c5', 2, [0, 6], [B('dp', 20, 2)], { cd: 3 }), S('c6', 5, [0, 6], [H(8)], { cd: 3 })]);

  const libre = new Map(), poner = (f, u, x, y) => { u.x = x; u.y = y; };
  const muneco = (l, pega, r = 20, o = {}) => mkUnit({ name: 'muñeco', side: 1, lvl: l, hp: 1e9, mhp: 1e9, mpa: 12, mpm: 0, du: pega, ini: 1, ame: 1, buffs: [{ s: 'firme', v: 1, t: 1e9 }], spells: [S('golpe', 3, [1, r], [D('t', 1, { w: .1 })], { nl: 1, pt: 1 })], ...o });
  const rondas = (f, n, vivo) => { f.start(); let g = 0; while (!f.over && f.round <= n && !(vivo && vivo()) && g++ < 6000) { const u = f.cur; let k = 0; while (!f.over && f.cur === u && !u.dead && k++ < 25 && f.auto(u)); if (!f.over) f.next(); f.take(); } };
  const media = (n, fn) => { let s = 0; for (let i = 0; i < n; i++) s += fn(i); return s / n; };
  const O = {
    // Daño por ronda contra 1 o 3 muñecos juntos durante 8 rondas, recibiendo golpes suaves
    dano(mk, l, n = 1, N = 8) { return media(N, i => { const u = X.heroUnit(mk(l)), m = Array.from({ length: n }, () => muneco(l, X.expHp(l) * .07 / n)), f = new Fight(libre, [u], m, X.rng32(i * 77 + l)); u.x = -99; m.forEach((q, j) => { q.x = -99; }); [[9, 5], [9, 6], [10, 5]].slice(0, n).forEach(([x, y], j) => poner(f, m[j], x, y)); poner(f, u, 5, 8); rondas(f, 8, () => u.dead); return u.log.dano / Math.min(8, f.round) / X.expDmg(l); }); },
    // Golpes brutos que aguanta solo hasta caer, con tres atacantes (dos a su lado, uno lejos) que pegan un 10 % más cada ronda
    aguante(mk, l, N = 8) { return media(N, i => { const u = X.heroUnit(mk(l)), g = X.expHp(l) * .11, m = [muneco(l, g), muneco(l, g), muneco(l, g)], f = new Fight(libre, [u], m, X.rng32(i * 91 + l)); [[8, 6], [7, 5], [11, 3]].forEach(([x, y], j) => poner(f, m[j], x, y)); poner(f, u, 7, 6); let tot = 0; const c0 = f.cast.bind(f); f.cast = (a, ...r) => { const e = c0(a, ...r); if (a.side && e.length) tot += a.du; return e; }; rondas(f, 40, () => { for (const q of m) q.du = g * Math.pow(1.1, f.round - 1); return u.dead; }); return tot / X.expHp(l); }); },
    // Curas y escudos útiles por ronda con dos compañeros castigados (uno mucho, otro poco) durante 10 rondas; 1,00 = 10 % de expHp por ronda
    cura(mk, l, N = 8) { return media(N, i => { const u = X.heroUnit(mk(l)), e = X.expHp(l), al = (hp, x, y) => { const a = mkUnit({ name: 'aliado', side: 0, lvl: l, hp, mhp: hp, mpa: 0, mpm: 0, ini: 2, spells: [], buffs: [{ s: 'firme', v: 1, t: 1e9 }], rol: x === 7 ? 'tanque' : null }); a.px = x; a.py = y; return a; }; const t = al(e * 1.7, 7, 6), d = al(e, 5, 7);
      const m = [muneco(l, e * .3, 1), muneco(l, e * .12, 20, { mem: { a: 1 } })], f = new Fight(libre, [u, t, d], m, X.rng32(i * 53 + l)); poner(f, t, 7, 6); poner(f, d, 5, 7); poner(f, u, 4, 9); poner(f, m[0], 8, 6); poner(f, m[1], 11, 1); u.ame = .01; rondas(f, 10, () => t.dead || d.dead); return (u.log.cura + u.log.escudo) / Math.min(10, f.round) / (e * .1); }); },
    // Combate real. eq: lista de héroes; tipo: 'grupo' | 'jefe'; dif multiplica vida y daño de los monstruos
    combate(eq, l, tipo, seed, dif = 1) {
      const r = X.rng32(seed), reg = Math.min(9, (l - 1) / 20 | 0), us = eq.map(X.heroUnit), foes = tipo === 'jefe' ? X.bossGroup(reg, us.length) : X.genGroup(reg, l, l, us.length, r).map(g => X.mobUnit(reg, g.i, g.l));
      for (const m of foes) { m.hp = m.mhp = Math.round(m.mhp * dif); m.du *= dif; }
      const f = carga.juega(X, new Fight(X.genMap(seed), us, foes, r)); return { f, us, foes, win: !!(f.over && f.over.win), rondas: f.round, vida: us.reduce((s, u) => s + Math.max(0, u.hp) / u.mhp, 0) / us.length };
    },
    serie(eqs, l, tipo, N, dif) { let w = 0, r = 0, v = 0, s = 0; for (let i = 0; i < N; i++) { const c = O.combate(eqs(i), l, tipo, i * 131 + l, dif); w += c.win; r += c.rondas; v += c.win ? c.vida : 0; s += !c.f.over; } return { win: w / N, rondas: r / N, vida: w ? v / w : 0, sin: s }; },
  };
  return O;
};
