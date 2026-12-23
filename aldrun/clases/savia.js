// Clase savia
CLASE({ id: 'savia', n: 'Savia', els: ['f', 'a'], col: '#e0799c', dif: 2,
  d: 'Cura, protege y potencia. En grupo es la diferencia entre ganar o caer.',
  pas: { n: 'Raíz viva', d: 'Al empezar su turno se cura el 4 % de su vida, y también a los aliados cercanos.', ico: 'star-swirl', turno(f, u) { for (const w of f.aliados(u, 2)) f.heal(w, u.mhp * .04, u); } },
  sp: [
    S('Espina solar', 3, [1, 6], [D('f', 2.8)]),
    S('Rocío', 3, [0, 6], [H(3.4)], { pt: 2 }),
    S('Gota pesada', 3, [1, 5], [D('a', 3)], { pt: 2 }),
    S('Palabra de aliento', 2, [0, 6], [B('dp', 25, 3)], { cd: 3 }),
    S('Raíces', 3, [1, 7], [D('f', 1.6), RPM(3)], { pt: 1 }),
    S('Manantial', 4, [0, 5], [H(3.6)], { a: ['c', 2], cd: 2 }),
    S('Corteza', 3, [0, 6], [SH(8, 2)], { cd: 2 }),
    S('Pétalos cortantes', 4, [1, 6], [D('f', 3.8, { ls: .4 })], { a: ['x', 1], pt: 2 }),
    S('Hora del alba', 3, [0, 6], [B('pa', 2, 2), B('pm', 1, 2)], { cd: 5 }),
    S('Primavera eterna', 6, [0, 0], [H(9), SH(5, 2), D('f', 5)], { a: ['c', 6], cd: 4 }),
  ],
});
