// Clase cronista
CLASE({ id: 'cronista', n: 'Cronista', els: ['a', 'f'], col: '#3c78b8', dif: 3,
  d: 'Roba puntos de acción, se teletransporta y decide a qué ritmo se juega.',
  pas: { n: 'Desfase', d: '+20 % de daño contra objetivos con PA o PM reducidos.', ico: 'star-swirl', dano: (f, u, c) => c.w && (f.sum(c.w, 'pa') < 0 || f.sum(c.w, 'pm') < 0) ? 20 : 0 },
  sp: [
    S('Aguja', 3, [1, 5], [D('a', 2.8), RPA(1)]),
    S('Arena ardiente', 4, [1, 5], [D('f', 4.1)], { pt: 2 }),
    S('Salto temporal', 2, [1, 4], [TP], { free: 1, nl: 1, cd: 2 }),
    S('Ralentizar', 2, [1, 7], [D('a', .9), RPA(2)], { pt: 2 }),
    S('Permuta', 2, [1, 6], [SWAP], { cd: 2, nl: 1 }),
    S('Péndulo', 4, [1, 4], [D('a', 3.6), RPA(1)], { a: ['x', 2], pt: 1 }),
    S('Acelerar', 2, [0, 5], [B('pa', 2, 2)], { cd: 4 }),
    S('Reloj de arena', 3, [1, 6], [ZONE('glyph', 2, 3, [D('a', 2.4), RPA(2)])], { cd: 3, nl: 1 }),
    S('Paradoja', 5, [1, 5], [D('a', 6.5), RPA(2), RPM(1)], { a: ['c', 1], cd: 2 }),
    S('Hora cero', 6, [0, 0], [D('a', 7), RPA(4), RPM(2)], { a: ['c', 4], cd: 4 }),
  ],
});
