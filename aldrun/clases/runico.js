// Clase runico
CLASE({ id: 'runico', n: 'Rúnico', els: ['f', 't'], col: '#2f9c93', dif: 3,
  d: 'Llena el suelo de glifos y defiende el terreno que él mismo dibuja.',
  pas: { n: 'Tinta viva', d: 'Sus glifos hacen un 35 % más de daño.', ico: 'star-swirl', dano: (f, u, c) => c.zona ? 35 : 0 },
  sp: [
    S('Trazo', 3, [1, 5], [D('f', 2.9)]),
    S('Losa', 4, [1, 3], [D('t', 4.5)], { pt: 2 }),
    S('Glifo ardiente', 3, [0, 6], [ZONE('glyph', 2, 3, [D('f', 2.8)])], { cd: 2, nl: 1 }),
    S('Sello protector', 3, [0, 4], [SH(5.5, 2)], { a: ['c', 1], cd: 3 }),
    S('Runa de rechazo', 3, [1, 4], [D('t', 2.4), PUSH(3)], { pt: 1 }),
    S('Glifo de plomo', 3, [0, 6], [ZONE('glyph', 2, 3, [D('t', 1.6), RPM(2)])], { cd: 3, nl: 1 }),
    S('Escritura rápida', 2, [0, 0], [B('pa', 2, 2, ME)], { cd: 5 }),
    S('Columna rúnica', 4, [1, 6], [D('f', 4)], { a: ['x', 2], pt: 1 }),
    S('Gran glifo', 5, [0, 7], [ZONE('glyph', 3, 3, [D('f', 4.8)])], { cd: 3, nl: 1 }),
    S('Última palabra', 6, [1, 7], [D('f', 7.5), RPA(2)], { a: ['c', 2], cd: 3 }),
  ],
});
