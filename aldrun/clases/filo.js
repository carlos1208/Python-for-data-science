// Clase filo
CLASE({ id: 'filo', n: 'Filo', els: ['v', 'a'], col: '#54516e', dif: 3,
  d: 'Invisible, rápido y tramposo. Aísla a su presa y la remata.',
  pas: { n: 'Presa aislada', d: '+25 % de daño si el objetivo no tiene aliados al lado.', ico: 'star-swirl', dano: (f, u, c) => c.w && !f.units.some(q => !q.dead && q !== c.w && q.side === c.w.side && dist(q, c.w) === 1) ? 25 : 0 },
  sp: [
    S('Puñalada', 3, [1, 1], [D('v', 3.6)]),
    S('Daga arrojadiza', 3, [2, 5], [D('a', 2.9)], { pt: 2 }),
    S('Trampa dentada', 3, [1, 5], [ZONE('trap', 1, 9, [D('v', 3.8), RPM(1)])], { free: 1, nl: 1, pt: 2 }),
    S('Paso sombrío', 2, [1, 4], [TP], { free: 1, nl: 1, cd: 2 }),
    S('Veneno lento', 3, [1, 4], [DOT('a', 2.1, 3)], { cd: 2 }),
    S('Desvanecerse', 2, [0, 0], [B('inv', 1, 1, ME), B('pm', 1, 1, ME)], { cd: 5 }),
    S('Cuchillada doble', 4, [1, 1], [D('v', 2.7), D('a', 2.7)], { pt: 2 }),
    S('Trampa del abismo', 4, [1, 6], [ZONE('trap', 2, 9, [D('a', 5.5)])], { free: 1, nl: 1, cd: 2 }),
    S('Abanico de cuchillos', 5, [0, 0], [D('v', 6)], { a: ['c', 3], cd: 2 }),
    S('Sentencia', 6, [1, 1], [D('v', 12.5)], { cd: 3 }),
  ],
});
