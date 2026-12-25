// Saeta: arquera. Recurso: Concentración (se gana con distancia y puntería; la gastan los disparos maestros).
{
  // Hace estallar las cargas de w: a él le da de lleno y salpica a los enemigos de alrededor.
  const estalla = (f, u, w, k, m = 1) => {
    const cum = w.dead && u.mem.cadena; f.ev.push({ t: 'boom', x: w.x, y: w.y, n: u.mem.onda ? 2 : 1, e: 'f' }); if (!w.dead) f.pega(u, w, 1.25 * k * m);
    for (const q of f.enemigos(u).filter(q => q !== w && dist(q, w) <= (u.mem.onda ? 2 : 1))) { f.pega(u, q, .5 * k * m * (cum ? 2 : 1)); f.pon(u, q, 'quemado', 1, 2); if (cum) f.pon(u, q, 'mecha', 1, 3); }
  };
  CLASE({
    id: 'saeta', n: 'Saeta', els: ['v', 'f'], col: '#4f9e4a', dif: 1,
    d: 'Arquera de ojo fino. Señala a su presa, guarda las distancias y convierte la calma en disparos imposibles.',
    rec: { n: 'Concentración', max: 6, ico: 'archery-target', c: '#b6f27a', val: .4, d: 'Se gana con Flecha certera y al empezar el turno sin enemigos cerca. La gastan los disparos maestros de cada senda.' },
    pas: {
      n: 'Ojo de halcón', ico: 'hawk-emblem', d: 'Hace un 2 % más de daño por cada casilla que la separa del objetivo, hasta un 16 %. Si empieza su turno sin enemigos a 2 casillas o menos, gana 1 de Concentración.',
      dano: (f, u, c) => c.w ? Math.min(16, 2 * dist(u, c.w)) : 0, turno(f, u) { if (!f.enemigos(u, 2).length) f.gana(u, 1); },
    },
    estados: {
      mecha: { n: 'Carga explosiva', ico: 'unlit-bomb', c: '#ffb02e', malo: 1, max: 4, t: 3, val: 1.5, d: 'Lleva explosivos pegados. Estallan al detonarlos, al acabarse la mecha o si cae.', expira(f, u, c, b) { estalla(f, b.src, u, b.k, .8); }, cae(f, u, c, b) { if (b.src && !b.src.dead) estalla(f, b.src, u, b.k); } },
      presa: { n: 'Presa de la luna', ico: 'moon', c: '#9fd8ff', malo: 1, t: 3, v: 1, val: 1.6, d: 'Quien la golpee recupera vida.', herido(f, u, c, b) { if (c.src && c.src !== u && b.src && !b.src.dead) f.heal(c.src, (c.d + c.abs) * .25 * b.v, b.src, { sec: 1 }); } },
    },
    sp: [
      S('Flecha certera', 3, [2, 8], [D('*', 2.8, { con: 'marca', cada: 6 })], { gana: 1, ico: 'bow-arrow', vfx: ['tiro', '*', { obj: 'flecha' }], d: 'Da Concentración, y pega más cuanto más Marcada esté la presa.' }),
      S('Señalar presa', 2, [1, 9], [D('*', 1.2), PON('marca', 2, 3)], { pt: 1, ico: 'targeting', vfx: ['tiro', 'luz', { obj: 'flecha', esc: .8 }], d: 'Marca a un enemigo para ti y para todo tu grupo.' }),
      S('Flecha de retroceso', 3, [1, 5], [D('*', 1.9), PUSH(3)], { lin: 1, pt: 1, ico: 'fast-arrow', vfx: ['tiro', 'v', { obj: 'flecha', gran: 1.2 }], d: 'Para cuando alguien se acerca demasiado. Contra un muro duele más.' }),
      S('Flecha trabadora', 2, [2, 8], [D('*', .9), PON('helado', 2, 1), FN((f, u, w) => { if (f.est(w, 'marca') > 1) f.pon(u, w, 'enraizado'); }, { foe: 1, val: (f, u, w) => f.est(w, 'marca') > 1 && dist(u, w) < 6 ? .7 : 0 })], { cd: 2, ico: 'chained-arrow-heads', vfx: ['tiro', 't', { obj: 'flecha', piso: 'raices' }], d: 'Le quita PM. Si la presa tenía 2 Marcas o más, queda clavada en el sitio.' }),
      S('Lluvia de flechas', 4, [3, 8], [D('*', 2.3), PON('marca', 1, 3)], { a: ['c', 2], nl: 1, pt: 1, ico: 'arrow-cluster', vfx: ['cielo', '*', { lluvia: 'flecha', n: 12 }], d: 'Cae por encima de los muros y marca a todos los que pilla.' }),
      S('Salto evasivo', 2, [1, 4], [TP], { free: 1, nl: 1, cd: 3, gana: 1, ico: 'dodge', vfx: ['salto', 'v'], d: 'Un brinco lejos del peligro, y la calma que da la distancia.' }),
      S('Respirar hondo', 2, [0, 0], [B('dp', 15, 2, ME), B('ran', 1, 2, ME)], { cd: 4, gana: 2, ico: 'concentration-orb', vfx: ['aura', 'v'], d: 'Baja el arco, suelta el aire y vuelve a subirlo.' }),
      S('Flecha perforante', 4, [1, 1], [D('*', 3.2), PON('expuesto', 1, 2)], { a: ['l', 8], lin: 1, pt: 1, gana: 1, ico: 'heavy-arrow', vfx: ['linea', '*', { obj: 'flecha' }], d: 'Atraviesa a todos los que estén en fila y les abre la guardia.' }),
      S('Red de caza', 3, [2, 7], [D('*', 1.3), PON('marca', 1, 3), RPM(2)], { a: ['c', 1], cd: 3, gana: 1, ico: 'fishing-net', vfx: ['tiro', 't', { obj: 'piedra', piso: 'raices' }], d: 'Cae abierta sobre el grupo: los señala y casi no pueden andar.' }),
      S('Doble disparo', 3, [2, 7], [D('*', 1.6), D('*', 1.6, { con: 'marca', mas: 25 })], { pt: 1, gana: 1, ico: 'striking-arrows', vfx: ['tiro', '*', { obj: 'flecha', n: 2 }], d: 'La segunda sigue el camino de la primera, y entra mejor si la presa está Marcada.' }),
      S('Capa del bosque', 2, [0, 0], [B('eva', 22, 1, ME), B('pm', 1, 1, ME), QUITA('malos', 1, ME)], { cd: 4, gana: 1, ico: 'cape', vfx: ['aura', 'vida', { clip: 'cast' }], d: 'Entre hojas cuesta mucho verla, y más todavía acertarle.' }),
      S('Flecha rebotante', 3, [2, 8], [D('*', 2), REBOTA(3, 3, 1.4)], { cd: 2, ico: 'arrowed', vfx: ['cadena', '*', { clip: 'shoot' }], d: 'Rebota en el primero y busca a otros tres. Un solo tiro y cuatro quejas.' }),
      S('Ojo de águila', 1, [1, 12], [PON('marca', 3, 3), PON('expuesto', 1, 2)], { nl: 1, cd: 3, ico: 'eagle-head', vfx: ['aura', 'luz', { clip: 'shoot' }], d: 'Lo ha visto. Lo deja con 3 Marcas y la guardia abierta, esté donde esté.' }),
      S('Diluvio de acero', 5, [3, 9], [D('*', 3.4, { con: 'marca', cada: 5 }), PON('sangrado', 1, 3)], { a: ['c', 3], nl: 1, cd: 4, gana: 1, ico: 'arrows-shield', vfx: ['cielo', '*', { lluvia: 'flecha', n: 22 }], d: 'El cielo se oscurece un instante. Luego vuelve a aclararse, y ya es tarde.' }),
    ],
    esp: [
      {
        id: 'francotiradora', n: 'Francotiradora', rol: 'dano', el: 'v', rep: { agi: 3, vit: 1 }, ico: 'crosshair-arrow', tal: [2, 0, 0, 2, 1, 0],
        d: 'Un disparo vale por diez. Se planta, apunta y parte a su presa desde la otra punta del mapa.',
        juego: 'Señala a la presa y llena la Concentración con Flecha certera. Con 5 o 6 puntos y 2 Marcas, Disparo al corazón lo gasta todo. Quieta pegas más: usa Apuntar para cambiar los PM que te sobren por Concentración.',
        pas: { n: 'Pulso firme', ico: 'bowman', d: 'Mientras no ande en su turno, hace un 14 % más de daño y tiene un 8 % más de crítico.', dano: (f, u) => u.pasos ? 0 : 14, critico: (f, u) => u.pasos ? 0 : 8 },
        cum: { n: 'Un tiro, una vida', ico: 'crowned-skull', d: 'Al matar a un enemigo Marcado recupera 4 PA y llena su Concentración. Una vez por turno.', turno(f, u) { u.mem.vida = 0; }, mata(f, u, c) { if (u.mem.vida || !f.est(c.w, 'marca')) return; u.mem.vida = 1; f.gana(u, 9); if (f.cur === u) f.pa(u, 4); f.texto(u, 'Un tiro, una vida'); } },
        sp: [
          S('Disparo al corazón', 4, [3, 10], [D('*', 2.3, { rec: .62, con: 'marca', cada: 10, come: 1 })], { todo: 8, min: 2, pt: 1, ico: 'cupidon-arrow', vfx: ['tiro', 'luz', { obj: 'flecha', esc: 1.4, gran: 1.4 }], d: 'El remate: gasta toda la Concentración y consume las Marcas.' }),
          S('Apuntar', 1, [0, 0], [FN((f, u) => { const n = Math.min(3, u.pm); f.pm(u, -u.pm); f.gana(u, n); }, { val: (f, u) => Math.min(3, u.pm, u.recMax - u.rec) * .4 }), B('crit', 20, 1, ME)], { cd: 3, ico: 'arrow-scope', vfx: ['aura', 'luz', { clip: 'shoot' }], d: 'Clava los pies: cambia todos sus PM por Concentración, hasta 3.' }),
          S('Flecha fantasma', 3, [2, 9], [D('*', 3), PON('marca', 1, 3)], { nl: 1, pt: 1, gana: 1, ico: 'energy-arrow', vfx: ['tiro', 'som', { obj: 'flecha' }], d: 'No hay muro ni cuerpo que la pare.' }),
          S('Cometa del norte', 6, [4, 14], [D('*', 8.3, { rem: [35, 50] })], { nl: 1, cd: 4, ico: 'comet-spark', vfx: ['cielo', 'v', { obj: 'cometa', gran: 1.7 }], d: 'Cruza el cielo entero. Quien esté en las últimas no se levanta.' }),
          S('Tiro al tobillo', 2, [3, 10], [D('*', 1.7), PON('helado', 1, 2), RPA(1)], { cd: 2, ico: 'foot-trip', vfx: ['tiro', 'v', { obj: 'flecha', esc: .8 }], d: 'No lo tumba, pero llegará tarde y cansado.' }),
          S('Flecha del vendaval', 3, [2, 9], [D('*', 3.1), PUSH(2)], { lin: 1, cd: 2, gana: 1, ico: 'wind-slap', vfx: ['tiro', 'v', { obj: 'flecha', gran: 1.5 }], d: 'Lleva el viento detrás: atraviesa y empuja. Cuanto más lejos esté el enemigo, mejor para ti.' }),
          S('Punto débil', 2, [2, 12], [D('*', .8), PON('expuesto', 2, 2), PON('marca', 1, 3)], { nl: 1, cd: 2, ico: 'target-arrows', vfx: ['tiro', 'luz', { obj: 'flecha', esc: .7 }], d: 'Todas las corazas tienen un hueco. Este ya no es un secreto.' }),
          S('Tiro imposible', 4, [3, 12], [D('*', 2.6), FN((f, u, w) => { f.pega(u, w, .22 * Math.min(10, dist(u, w))); }, { foe: 1, pega: 1, val: (f, u, w) => .22 * Math.min(10, dist(u, w)) })], { nl: 1, cd: 2, ico: 'on-target', vfx: ['tiro', 'v', { obj: 'flecha', esc: 1.2, h: 2 }], d: 'Cada casilla de distancia lo hace más fuerte, hasta 10. Desde la otra punta es una barbaridad.' }),
          S('Pulso de hielo', 2, [0, 0], [B('crit', 35, 1, ME), B('dp', 10, 1, ME)], { cd: 4, gana: 3, ico: 'frozen-arrow', vfx: ['aura', 'hie', { clip: 'shoot' }], d: 'Ni un temblor. Ganas 3 de Concentración y este turno casi todo es crítico.' }),
          S('Estrella polar', 6, [4, 16], [D('*', 7), FN((f, u, w) => { for (const q of f.enemigos(u)) if (q !== w && f.quita(q, 'marca')) f.pega(u, q, 3); }, { foe: 1, val: (f, u, w) => f.enemigos(u).filter(q => q !== w && f.est(q, 'marca')).length * 2.6 })], { nl: 1, cd: 6, gana: 2, ico: 'polar-star', vfx: ['cielo', 'luz', { obj: 'cometa', gran: 2.2 }], d: 'Una sola flecha y todas las estrellas apuntando. A los demás enemigos Marcados les cae otra.' }),
        ],
      },
      {
        id: 'artificiera', n: 'Artificiera', rol: 'dano', el: 'f', rep: { int: 3, vit: 1 }, ico: 'bolt-bomb', tal: [0, 0, 1, 0, 0, 1],
        d: 'Pega explosivos a los enemigos y los hace volar a todos de una vez. Cuanto más juntos estén, mejor.',
        juego: 'Reparte Cargas con Flecha bomba y el Campo de pólvora, y no gastes la Concentración: Detonar la usa toda para que cada explosión sea mayor. Lo que estalla salpica a los de al lado, así que empújalos unos contra otros.',
        pas: { n: 'Pólvora en las venas', ico: 'powder', d: 'Sus explosiones salpican a los enemigos de al lado y les dejan 1 de Quemado. Hace un 12 % más de daño a quien esté Quemado o lleve una Carga.', dano: (f, u, c) => c.w && (f.est(c.w, 'quemado') || f.est(c.w, 'mecha')) ? 12 : 0 },
        cum: { n: 'Reacción en cadena', ico: 'mine-explosion', d: 'Cuando cae un enemigo con Cargas, su explosión hace el doble de daño a los demás y les pega 1 Carga nueva.', inicio(f, u) { u.mem.cadena = 1; } },
        sp: [
          S('Flecha bomba', 3, [2, 8], [D('*', 2.1), PON('mecha', 1, 3)], { pt: 2, gana: 1, ico: 'fire-bomb', vfx: ['tiro', 'f', { obj: 'flecha', gran: .9 }], d: 'Deja una Carga pegada al enemigo.' }),
          S('Detonar', 2, [0, 0], [FN((f, u, w, c) => { for (const q of f.enemigos(u)) { const k = f.quita(q, 'mecha'); if (k) estalla(f, u, q, k, 1 + .1 * c.gastado); } }, { val: (f, u, w, c) => f.enemigos(u).reduce((v, q) => { const k = f.est(q, 'mecha'); return v + k * (1.25 + .5 * f.enemigos(u).filter(o => o !== q && dist(o, q) < 2).length) * (1 + .1 * c.gastado) * (k > 1 ? 1 : .55); }, 0) })], { todo: 8, min: 0, pt: 1, ico: 'explosion-rays', vfx: ['nova', 'f', { clip: 'taunt', s: .6 }], d: 'Vuelan todas las Cargas a la vez. Cada punto de Concentración agranda la explosión un 10 %.' }),
          S('Campo de pólvora', 3, [1, 7], [ZONE('glyph', 2, 2, [D('*', 1.3), PON('mecha', 1, 3), PON('quemado', 1, 2)])], { nl: 1, cd: 3, ico: 'minefield', vfx: ['zona', 'f'], d: 'Quien empiece ahí su turno se lleva una Carga y sale ardiendo.' }),
          S('Flecha del dragón', 6, [3, 10], [D('*', 3.8), PON('mecha', 1, 3), PON('quemado', 2, 2)], { a: ['c', 3], nl: 1, cd: 4, ico: 'dragon-breath', vfx: ['cielo', 'f', { obj: 'cometa', gran: 2 }], d: 'Arrasa medio mapa y deja a todos cargados y ardiendo.' }),
          S('Flecha de brea', 2, [2, 8], [D('*', .8), PON('quemado', 1, 2), PON('helado', 1, 2)], { a: ['c', 1], cd: 2, gana: 1, ico: 'oil-drum', vfx: ['tiro', 'som', { obj: 'flecha', gran: 1.2 }], d: 'Pringosa e inflamable. Andan mal y arden bien.' }),
          S('Onda expansiva', 3, [0, 0], [D('*', 1.9), PON('mecha', 1, 3), PUSH(3)], { a: ['c', 2], cd: 3, ico: 'sonic-boom', vfx: ['nova', 'f', { clip: 'taunt', s: .9 }], d: 'Demasiado cerca. Los aparta a todos y, de regalo, les deja una Carga encima.' }),
          S('Mina de contacto', 2, [1, 6], [ZONE('trap', 1, 5, [D('*', 2.2), PON('mecha', 2, 3)])], { free: 1, nl: 1, cd: 2, ico: 'land-mine', vfx: ['zona', 'f'], d: 'Invisible para el enemigo. Quien la pise se lleva el susto y 2 Cargas.' }),
          S('Mecha corta', 3, [2, 8], [D('*', 1.4), FN((f, u, w) => { const k = f.quita(w, 'mecha'); if (k) { estalla(f, u, w, k, 1.35); f.pon(u, w, 'mecha', 1, 3); } }, { foe: 1, val: (f, u, w) => { const k = f.est(w, 'mecha'); return k > 1 ? k * 1.5 : 0; } })], { cd: 2, gana: 1, ico: 'match-head', vfx: ['tiro', 'f', { obj: 'flecha' }], d: 'Hace estallar ya las Cargas del objetivo, un 35 % más fuerte, y le deja otra para la próxima.' }),
          S('Salva incendiaria', 4, [3, 9], [D('*', 2.4), PON('mecha', 1, 3), PON('quemado', 1, 2)], { a: ['c', 2], nl: 1, cd: 2, gana: 1, ico: 'missile-swarm', vfx: ['cielo', 'f', { lluvia: 'bola', n: 12 }], d: 'Un puñado de flechas encendidas, cada una con su Carga.' }),
          S('Arsenal completo', 6, [2, 10], [D('*', 3), PON('mecha', 3, 3), PON('quemado', 1, 2)], { a: ['c', 2], nl: 1, cd: 6, gana: 3, ico: 'rocket', vfx: ['cielo', 'f', { obj: 'meteoro', gran: 2 }], d: 'Todo lo que llevaba en el carcaj, de una vez: 3 Cargas para cada uno. Solo falta la chispa.' }),
        ],
      },
      {
        id: 'vigia', n: 'Vigía', rol: 'sanador', el: 'a', elc: 'a', rep: { sue: 3, vit: 1 }, ico: 'falcon-moon', tal: [2, 1, 0, 1, 1, 0],
        d: 'Vela por los suyos desde lejos. Sus flechas curan, y la presa que señala alimenta a quien la golpee.',
        juego: 'Pon la Presa de la luna en el enemigo que vaya a recibir más golpes: todos se curarán al pegarle. Guarda 3 de Concentración para que Flecha de rocío cure de verdad, y suelta la Lluvia de luna donde se mezclen amigos y enemigos.',
        pas: { n: 'Vela nocturna', ico: 'owl', d: 'La primera vez en cada ronda que hieren a un aliado a 8 casillas o menos, le dispara una flecha de rocío que lo cura, y gana 1 de Concentración.', turno(f, u) { u.mem.vela = 0; }, aliado(f, u, c) { if (u.mem.vela || c.w.owner || dist(u, c.w) > 8) return; u.mem.vela = 1; f.cura(u, c.w, 2.4); f.gana(u, 1); } },
        cum: { n: 'Luna llena', ico: 'moon-orbit', d: 'Su primera cura de cada turno cuesta 2 PA menos.', turno(f, u) { u.mem.luna = 0; }, coste: (f, u, c) => !u.mem.luna && c.sp.fx.some(q => q.k === 'heal') ? -2 : 0, lanza(f, u, c) { if (c.sp.fx.some(q => q.k === 'heal')) u.mem.luna = 1; } },
        sp: [
          S('Flecha de rocío', 3, [0, 8], [H(3.4, { rec: .8 })], { todo: 3, min: 0, pt: 2, ico: 'dew', vfx: ['cura', 'a', { obj: 'flecha' }], d: 'Cura desde lejos. Gasta hasta 3 de Concentración para curar mucho más.' }),
          S('Presa de la luna', 2, [1, 9], [PON('presa', 1, 3), PON('marca', 1, 3)], { cd: 2, gana: 1, ico: 'evil-moon', vfx: ['tiro', 'hie', { obj: 'flecha' }], d: 'Quien golpee a la presa recupera un 25 % del daño que haga.' }),
          S('Lluvia de luna', 4, [0, 8], [H(2.6), PON('regeneracion', 1, 3), D('*', 1.6)], { a: ['c', 2], nl: 1, cd: 2, ico: 'raining', vfx: ['cielo', 'hie', { lluvia: 'flecha', n: 10 }], d: 'Cura a los tuyos y hiere a los demás, todos en la misma lluvia.' }),
          S('Vigilia', 5, [0, 0], [H(5), B('eva', 25, 1), QUITA('malos', 1)], { a: ['c', 7], cd: 5, val: (f, u) => { const n = f.aliados(u, 7).filter(w => !w.owner && w.hp < w.mhp * .65).length; return n > 1 ? 6 : n ? 2 : -4; }, ico: 'star-formation', vfx: ['cura', 'hie', { clip: 'summon' }], d: 'Una noche clara para todo el grupo: cura, limpia y cuesta mucho más acertarles.' }),
          S('Flecha balsámica', 2, [1, 9], [H(2), QUITA('malos', 1)], { cd: 1, gana: 1, ico: 'medicine-pills', vfx: ['cura', 'vida', { obj: 'flecha' }], d: 'Duele un poco al entrar y nada al salir. Quita también un mal.' }),
          S('Luz de guardia', 3, [0, 7], [SH(3.4, 2), PON('regeneracion', 1, 3)], { a: ['c', 1], cd: 2, gana: 1, ico: 'lantern-flame', vfx: ['escudo', 'hie'], d: 'Un farol en la noche: cubre a los que estén juntos y les va cerrando las heridas.' }),
          S('Flecha de escarcha', 3, [2, 8], [D('*', 2.3), PON('empapado', 1, 2), PON('helado', 1, 2), PON('debilitado', 1, 2)], { cd: 1, gana: 1, ico: 'ice-spear', vfx: ['tiro', 'hie', { obj: 'flecha' }], d: 'Deja al enemigo empapado, tieso de frío y con menos fuerza en los brazos.' }),
          S('Canción de la luna', 4, [0, 0], [FN((f, u, w, c) => { const l = f.aliados(u, 8).filter(q => q.hp < q.mhp).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp).slice(0, 3); for (const q of l) f.cura(u, q, 1.7 + .4 * c.gastado); }, { val: (f, u, w, c) => f.aliados(u, 8).filter(q => !q.owner && q.hp < q.mhp * .75).slice(0, 3).length * (1.7 + .4 * c.gastado) * u.cur * 1.2 })], { todo: 6, min: 1, cd: 2, ico: 'music-spell', vfx: ['cura', 'hie', { clip: 'summon' }], d: 'Cura a los 3 aliados más heridos a 8 casillas, más cuanta más Concentración gastes.' }),
          S('Velo de plata', 2, [0, 7], [SH(3.2, 2), B('eva', 20, 1)], { cd: 3, ico: 'wing-cloak', vfx: ['aura', 'hie'], d: 'La luna se pone delante de un aliado, y a los enemigos les cuesta encontrarlo.' }),
          S('Plenilunio', 6, [0, 8], [H(4.4), PON('regeneracion', 2, 3), D('*', 2.4), PON('presa', 1, 2)], { a: ['c', 3], nl: 1, cd: 6, val: (f, u) => f.aliados(u).filter(w => !w.owner && w.hp < w.mhp * .65).length > 1 ? 5 : -2, ico: 'moon-claws', vfx: ['cielo', 'hie', { obj: 'sol', gran: 2.2 }], d: 'La luna llena baja al campo: cura a los tuyos y convierte en Presa a cada enemigo que toque.' }),
        ],
      },
    ],
    tal: [
      [ // 15: técnica
        TAL('Punta de sierra', 'Flecha certera y Flecha bomba dejan 1 de Sangrado.', 'barbed-arrow', { hech: Object.fromEntries(['Flecha certera', 'Flecha bomba'].map(n => [n, s => ({ ...s, fx: [...s.fx, PON('sangrado', 1, 3)] })])) }),
        TAL('Cuerda tensa', 'Flecha certera llega 2 casillas más lejos y pega un 10 % más.', 'bow-string', { hech: { 'Flecha certera': s => ({ ...s, r: [2, 10], fx: [{ ...s.fx[0], p: s.fx[0].p * 1.1 }] }) } }),
        TAL('Rastreadora', 'Señalar presa cuesta 1 PA menos y pone 1 Marca más.', 'deer-track', { hech: { 'Señalar presa': s => ({ ...s, ap: 1, fx: [s.fx[0], PON('marca', 3, 3)] }) } }),
      ],
      [ // 35: aguante
        TAL('Capa de hojas', 'Esquiva un 12 % de los golpes.', 'leaf-swirl', { esquiva: () => 12 }),
        TAL('Alto en el camino', 'Si empieza su turno sin enemigos a 3 casillas o menos, se cura un 5 % de su vida.', 'campfire', { turno(f, u) { if (!f.enemigos(u, 3).length) f.heal(u, u.mhp * .05, u, { sec: 1 }); } }),
        TAL('Coraza de cuero', 'Un 12 % más de vida máxima y 2 % más de resistencia.', 'leather-armor', { stats(s) { s.hp *= 1.12; s.res += 2; } }),
      ],
      [ // 60: movilidad y control
        TAL('Pies de gata', 'Salto evasivo recarga 1 turno antes y da 1 PM durante 2 turnos.', 'paw-print', { hech: { 'Salto evasivo': s => ({ ...s, cd: 2, fx: [...s.fx, B('pm', 1, 1, ME)] }) } }),
        TAL('Red de caza', 'Flecha trabadora afecta también a los enemigos de alrededor.', 'fishing-net', { hech: { 'Flecha trabadora': s => ({ ...s, a: ['c', 1] }) } }),
        TAL('Viento a favor', 'Flecha de retroceso empuja 2 casillas más y deja 1 de Expuesto.', 'windy-stripes', { hech: { 'Flecha de retroceso': s => ({ ...s, fx: [s.fx[0], PON('expuesto', 1, 2), PUSH(5)] }) } }),
      ],
      [ // 85: concentración
        TAL('Mente clara', 'Empieza cada combate con 3 de Concentración.', 'meditation', { stats(s) { s.reci += 3; } }),
        TAL('Carcaj hondo', 'Su Concentración máxima sube a 8.', 'quiver', { stats(s) { s.rec += 2; } }),
        TAL('Sangre fría', 'Sus golpes críticos le dan 1 de Concentración, hasta 2 por turno.', 'cold-heart', { turno(f, u) { u.mem.fria = 0; }, golpe(f, u, c) { if (c.crit && (u.mem.fria || 0) < 2) { u.mem.fria = (u.mem.fria || 0) + 1; f.gana(u, 1); } } }),
      ],
      [ // 110: combinación
        TAL('Cielo negro', 'Lluvia de flechas deja además 1 de Expuesto y otro de Sangrado.', 'heavy-rain', { hech: { 'Lluvia de flechas': s => ({ ...s, fx: [...s.fx, PON('expuesto', 1, 2), PON('sangrado', 1, 3)] }) } }),
        TAL('Flecha gemela', 'Después de Respirar hondo, su siguiente Flecha certera se dispara dos veces.', 'arrow-flights', { lanza(f, u, c) { if (c.sp.n === 'Respirar hondo') u.mem.gemela = 1; else if (c.sp.n === 'Flecha certera' && u.mem.gemela) { u.mem.gemela = 0; const w = c.hit[0]; if (w && !w.dead) f.pega(u, w, 2.8); } } }),
        TAL('Tiro en fila', 'Flecha perforante cuesta 2 PA menos si tiene 4 o más de Concentración.', 'triple-corn', { coste: (f, u, c) => c.sp.n === 'Flecha perforante' && u.rec >= 4 ? -2 : 0 }),
      ],
      [ // 170: maestría de cada senda
        { francotiradora: TAL('Doble latido', 'Si Disparo al corazón gasta 5 o más de Concentración, devuelve 2 PA.', 'heart-beats', { lanza(f, u, c) { if (c.sp.n === 'Disparo al corazón' && c.gastado >= 5) f.pa(u, 2); } }),
          artificiera: TAL('Doble mecha', 'La primera Flecha bomba de cada turno deja 2 Cargas.', 'candle-flame', { lanza(f, u, c) { if (c.sp.n === 'Flecha bomba' && !u.hechos.includes('Flecha bomba')) for (const w of c.hit) if (!w.dead && w.side !== u.side) f.pon(u, w, 'mecha', 1, 3); } }),
          vigia: TAL('Agua bendita', 'Flecha de rocío quita además 1 mal y deja un escudo.', 'holy-water', { hech: { 'Flecha de rocío': s => ({ ...s, fx: [...s.fx, QUITA('malos', 1), SH(1.6, 2)] }) } }) },
        { francotiradora: TAL('Sin escapatoria', 'Disparo al corazón pega un 40 % más a quien tenga menos del 40 % de la vida.', 'dead-eye', { hech: { 'Disparo al corazón': s => ({ ...s, fx: [{ ...s.fx[0], rem: [40, 40] }] }) } }),
          artificiera: TAL('Onda expansiva', 'Sus explosiones salpican a 2 casillas en vez de a 1.', 'bright-explosion', { inicio(f, u) { u.mem.onda = 1; } }),
          vigia: TAL('Luna de sangre', 'La Presa de la luna cura un 60 % más a quien la golpee.', 'moon-claws', { hech: { 'Presa de la luna': s => ({ ...s, fx: [PON('presa', 1, 3, { v: 1.6 }), s.fx[1]] }) } }) },
        { francotiradora: TAL('Eco del arco', 'Flecha fantasma puede lanzarse 2 veces por turno.', 'arrow-wings', { hech: { 'Flecha fantasma': s => ({ ...s, pt: 2 }) } }),
          artificiera: TAL('Gatillo fácil', 'Detonar cuesta 1 PA y puede usarse 2 veces por turno.', 'time-bomb', { hech: { 'Detonar': s => ({ ...s, ap: 1, pt: 2 }) } }),
          vigia: TAL('Aguacero', 'Lluvia de luna recarga 1 turno antes y alcanza 1 casilla más.', 'droplet-splash', { hech: { 'Lluvia de luna': s => ({ ...s, cd: 1, a: ['c', 3] }) } }) },
      ],
    ],
  });
}
