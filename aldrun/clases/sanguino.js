// Clase sanguino
CLASE({ id: 'sanguino', n: 'Sanguino', els: ['t', 'v'], col: '#8f2436', dif: 2,
  d: 'Cuanto más herido está, más duele. Cambia su propia sangre por poder.',
  pas: { n: 'Furia roja', d: 'Hasta un 50 % más de daño según la vida que le falte.', ico: 'star-swirl', dano: (f, u) => 50 * (1 - u.hp / u.mhp) },
  sp: [
    S('Hachazo', 3, [1, 1], [D('t', 3.6)]),
    S('Sed', 3, [1, 1], [D('v', 2.9, { ls: .5 })], { pt: 2 }),
    S('Pacto', 1, [0, 0], [{ k: 'cost', v: 8, self: 1 }, B('dp', 25, 2, ME)], { cd: 2 }),
    S('Gancho de carne', 3, [2, 6], [D('t', 2), PULL(6)], { lin: 1, pt: 1 }),
    S('Remolino', 4, [0, 0], [D('v', 4)], { a: ['c', 1], pt: 2 }),
    S('Carga', 3, [2, 5], [TP, D('t', 2.4)], { a: ['c', 1], free: 1, lin: 1, cd: 2 }),
    S('Festín', 4, [1, 1], [D('t', 4.6, { ls: .6 })], { pt: 1 }),
    S('Piel de cicatrices', 2, [0, 0], [B('res', 20, 3, ME), SH(5, 2, ME)], { cd: 4 }),
    S('Marea roja', 5, [0, 0], [D('t', 5.8, { ls: .4 })], { a: ['c', 2], cd: 2 }),
    S('Ejecución', 6, [1, 1], [D('t', 12, { ls: .3 })], { cd: 3 }),
  ],
});
