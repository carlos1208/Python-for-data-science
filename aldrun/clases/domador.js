// Clase domador
CLASE({ id: 'domador', n: 'Domador', els: ['t', 'a'], col: '#a9713a', dif: 2,
  d: 'Pelea con su manada: lobos, osos y espíritus que ocupan el tablero.',
  pas: { n: 'Vínculo salvaje', d: 'Sus invocaciones tienen un 30 % más de vida y daño. Puede mantener tres.', ico: 'star-swirl', stats(s) { s.inv = 3; }, invoca(f, u, c) { c.w.hp = c.w.mhp = Math.round(c.w.mhp * 1.3); c.w.du *= 1.3; } },
  sp: [
    S('Latigazo', 3, [1, 3], [D('t', 3.1)]),
    S('Lobo', 3, [1, 2], [SUM('lobo')], { free: 1, cd: 3 }),
    S('Piedra de honda', 3, [2, 7], [D('a', 2.7)], { pt: 2 }),
    S('Rugido', 2, [0, 0], [B('dp', 20, 2), B('pm', 1, 2)], { a: ['c', 4], cd: 4 }),
    S('Halcón', 3, [1, 4], [SUM('halcon')], { free: 1, cd: 4 }),
    S('Zarpa', 4, [1, 1], [D('t', 5.2, { ls: .35 })], { pt: 2 }),
    S('Oso', 4, [1, 2], [SUM('oso')], { free: 1, cd: 5 }),
    S('Estampida', 4, [1, 1], [D('t', 4.6), PUSH(2)], { a: ['l', 5], lin: 1, pt: 1 }),
    S('Tótem de la luna', 4, [1, 4], [SUM('totem')], { free: 1, cd: 5 }),
    S('Bestia ancestral', 6, [1, 2], [SUM('ancestral')], { free: 1, cd: 7 }),
  ],
  inv: {
    lobo: { n: 'Lobo', art: 'bestia', c: ['#8a8f9c', '#d6dae2'], hp: .3, du: .5, pa: 6, pm: 5, sp: [S('Mordisco', 3, [1, 1], [D('t', 2.6)])] },
    halcon: { n: 'Halcón', art: 'ave', c: ['#b06a32', '#f3d9a4'], hp: .2, du: .5, pa: 6, pm: 4, sp: [S('Picado', 3, [1, 6], [D('a', 2.3)])] },
    oso: { n: 'Oso', art: 'bestia', c: ['#6b4327', '#c99a66'], hp: .6, du: .5, pa: 6, pm: 3, s: 1.25, sp: [S('Zarpa brutal', 3, [1, 1], [D('t', 2.6), RPM(1)])] },
    totem: { n: 'Tótem', art: 'golem', c: ['#4c7c86', '#bfeef2'], hp: .4, du: .5, pa: 6, pm: 0, sp: [S('Luz de luna', 3, [0, 8], [H(2.4)], { nl: 1, pt: 1 }), S('Rayo lunar', 3, [1, 8], [D('a', 2)], { nl: 1, pt: 1 })] },
    ancestral: { n: 'Ancestral', art: 'draco', c: ['#2f7d5b', '#d7f59a'], hp: .9, du: .75, pa: 8, pm: 5, s: 1.3, sp: [S('Aliento ancestral', 4, [1, 3], [D('t', 3.6)], { a: ['x', 1] })] },
  },
});
