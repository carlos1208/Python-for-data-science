// Clase tahur
CLASE({ id: 'tahur', n: 'Tahúr', els: ['a', 'v'], col: '#d0a22c', dif: 2,
  d: 'Daños que bailan entre lo ridículo y lo glorioso. Vive del golpe crítico.',
  pas: { n: 'Mano caliente', d: '+12 % de crítico, y sus críticos hacen un 70 % más de daño en vez de un 40 %.', ico: 'star-swirl', stats(s) { s.crit += 12; s.mcrit = 1.7; } },
  sp: [
    S('Carta marcada', 3, [1, 6], [D('a', 3, { w: .6 })]),
    S('Cara o cruz', 4, [1, 3], [D('v', 4.7, { w: .9 })], { pt: 2 }),
    S('Trébol', 2, [0, 5], [B('crit', 20, 3)], { cd: 3 }),
    S('Zarpazo de suerte', 3, [1, 1], [D('a', 3.6, { w: .4 })]),
    S('Cambio de asiento', 2, [1, 5], [SWAP], { cd: 3 }),
    S('Dados cargados', 4, [1, 6], [D('a', 3.4, { w: .7 })], { a: ['c', 1], pt: 2 }),
    S('Farol', 2, [1, 6], [B('dp', -25, 2, { foe: 1 }), RPM(1)], { cd: 2 }),
    S('Todo al rojo', 2, [0, 0], [B('dp', 45, 1, ME)], { cd: 4 }),
    S('Póquer', 5, [1, 6], [D('a', 1.6, { w: .7 }), D('v', 1.6, { w: .7 }), D('a', 1.6, { w: .7 }), D('v', 1.6, { w: .7 })], { pt: 1 }),
    S('Bote final', 6, [1, 8], [D('a', 11, { w: .95 })], { cd: 2 }),
  ],
});
