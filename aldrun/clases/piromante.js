// Clase piromante
CLASE({ id: 'piromante', n: 'Piromante', els: ['f', 't'], col: '#e2612d', dif: 1,
  d: 'Áreas enormes de fuego. Pega muchísimo, pero se rompe con facilidad.',
  pas: { n: 'Brasas', d: 'Sus golpes de fuego queman otro 20 % del daño en el turno siguiente.', ico: 'star-swirl', golpe(f, u, c) { if (c.e === 'f' && !c.w.dead) f.pon(u, c.w, 'quemado', 1, 1, { v: (c.d + c.abs) * .2 }); } },
  sp: [
    S('Chispa', 3, [1, 6], [D('f', 2.9)]),
    S('Escoria fundida', 4, [1, 4], [D('t', 4.4)], { pt: 2 }),
    S('Llamarada', 4, [1, 5], [D('f', 3.3)], { a: ['x', 1], pt: 2 }),
    S('Capa de humo', 2, [0, 0], [SH(5, 2, ME), PUSH(2)], { a: ['c', 1], cd: 3 }),
    S('Círculo ígneo', 3, [1, 6], [ZONE('glyph', 2, 3, [D('f', 2.6)])], { cd: 3, nl: 1 }),
    S('Combustión', 2, [0, 0], [B('dp', 35, 2, ME)], { cd: 4 }),
    S('Lengua de dragón', 4, [1, 1], [D('f', 4.8)], { a: ['l', 4], pt: 1, lin: 1 }),
    S('Erupción', 4, [1, 6], [D('t', 3.9), RPM(1)], { a: ['c', 1], pt: 1, nl: 1 }),
    S('Meteoro', 5, [2, 8], [D('f', 5.8)], { a: ['c', 3], cd: 2, nl: 1 }),
    S('Corazón del sol', 6, [0, 7], [D('f', 8.6), DOT('f', 2, 2)], { a: ['c', 3], cd: 3 }),
  ],
});
