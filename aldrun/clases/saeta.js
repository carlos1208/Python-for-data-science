// Clase saeta
CLASE({ id: 'saeta', n: 'Saeta', els: ['v', 'f'], col: '#4f9e4a', dif: 1,
  d: 'Castiga desde muy lejos y mantiene a raya a quien intente acercarse.',
  pas: { n: 'Ojo de halcón', d: '+3 % de daño por cada casilla que la separa del objetivo.', ico: 'star-swirl', dano: (f, u, c) => c.w ? 3 * dist(u, c.w) : 0 },
  sp: [
    S('Flecha certera', 3, [2, 8], [D('v', 2.9)]),
    S('Flecha ígnea', 4, [2, 7], [D('f', 3.9)], { pt: 2 }),
    S('Flecha de retroceso', 3, [1, 6], [D('v', 1.9), PUSH(3)], { lin: 1, pt: 1 }),
    S('Paso ligero', 2, [0, 0], [B('pm', 2, 2, ME), B('ran', 1, 2, ME)], { cd: 4 }),
    S('Lluvia de flechas', 4, [3, 8], [D('v', 3.1)], { a: ['c', 2], pt: 1, nl: 1 }),
    S('Flecha trabadora', 2, [2, 8], [D('v', 1), RPM(2)], { pt: 2 }),
    S('Ojo del cazador', 2, [0, 0], [B('dp', 30, 3, ME), B('crit', 15, 3, ME)], { cd: 5 }),
    S('Salto evasivo', 2, [1, 4], [TP], { free: 1, nl: 1, cd: 3 }),
    S('Flecha explosiva', 5, [3, 9], [D('f', 5.4)], { a: ['c', 2], pt: 1 }),
    S('Cometa del norte', 6, [4, 14], [D('v', 9.5)], { nl: 1, cd: 2 }),
  ],
});
