// Cronista: maestro del tiempo. Recurso: Arena (la dan sus golpes y robar PA; se gasta en paradojas, turnos regalados y rebobinados).
{
  const lento = (f, w) => f.sum(w, 'pa') < 0 || f.sum(w, 'pm') < 0;
  const eco = w => w.buffs.find(b => b.s === 'est' && b.id === 'eco');
  const estalla = (f, u, w, m = 1) => { // el Eco guardado golpea ya
    const b = eco(w); if (!b || w.dead) return 0; const v = b.v * m; f.quita(w, 'eco'); if (v < 1) return 0;
    f.ev.push({ t: 'boom', x: w.x, y: w.y, n: 0, e: u.el }); f.hurt(w, v, u.el, u, 0, { sec: 1, dot: 'eco' }); return v;
  };
  const eras = (f, u, w, pct) => { const v = ((u.mem.antes && u.mem.antes.get(w)) || 0) * (w === u ? .5 : 1); return v ? f.heal(w, v * pct / 100, u, { sec: 1 }) : 0; };
  const revienta = (f, u, w) => { f.ev.push({ t: 'boom', x: w.x, y: w.y, n: 1, e: u.el }); if (!w.dead) f.pega(u, w, 2.8); for (const q of f.enemigos(u).filter(q => q !== w && dist(q, w) <= 1)) f.pega(u, q, 1.7); };
  CLASE({
    id: 'cronista', n: 'Cronista', els: ['a', 'f'], col: '#3c78b8', dif: 3,
    d: 'El tiempo es suyo y lo reparte como quiere: se lo quita a los enemigos, se lo regala a los suyos o le da la vuelta.',
    rec: { n: 'Arena', max: 6, ico: 'sands-of-time', c: '#f2cf7a', val: .32, d: 'Cae con Aguja, Péndulo y al frenar a un enemigo. Se gasta en los hechizos de tu senda.' },
    pas: { n: 'Desfase', ico: 'time-synchronization', d: 'Hace un 15 % más de daño a los enemigos con PA o PM reducidos.', dano: (f, u, c) => c.w && lento(f, c.w) ? 15 + (u.mem.presa || 0) : 0 },
    estados: {
      eco: { n: 'Eco', malo: 1, t: 2, ico: 'echo-ripples', c: '#b79bff', val: 0, d: 'Guarda parte del daño que recibe y lo sufre otra vez cuando se agota.', expira(f, w, c, b) { if (b.v >= 1 && b.src) { f.texto(w, 'Eco', '#b79bff'); f.hurt(w, b.v, b.src.el, b.src, 0, { sec: 1, dot: 'eco' }); } } },
      estasis: { n: 'Estasis', ico: 'time-trap', c: '#f6e2a8', t: 1, mod: { vul: -55, firme: 1 }, val: 2, d: 'Congelado en el tiempo: recibe un 55 % menos de daño y nadie lo mueve.' },
      bomba: { n: 'Bomba de tiempo', malo: 1, ico: 'time-bomb', c: '#ff9d4a', t: 2, val: 2.6, d: 'Cuando se acaba la cuenta atrás, estalla sobre él y los que tenga al lado. Si cae antes, estalla también.', expira(f, w, c, b) { revienta(f, b.src, w); }, cae(f, w, c, b) { if (b.src && !b.src.dead) revienta(f, b.src, w); } },
      ancla: { n: 'Ancla del tiempo', oculto: 1, t: 999, ico: 'anchor', c: '#f6e2a8', d: 'El cronista puede devolverlo atrás si fuera a caer.', salva(f, w, c, b) { const u = b.src; if (!u || u.dead || u.mem.segunda) return; u.mem.segunda = 1; w.hp = 1; f.texto(w, '¡Segunda oportunidad!', '#f6e2a8'); f.heal(w, w.mhp * .4, null); } },
    },
    sp: [
      S('Aguja', 3, [1, 6], [D('*', 2.6), RPA(1)], { gana: 1, ico: 'sewing-needle', vfx: ['tiro', 'tie', { obj: 'lanza', esc: .5 }], d: 'Se clava entre un segundo y el siguiente.' }),
      S('Péndulo', 4, [1, 1], [D('*', 1.75), D('*', 1.75)], { a: ['l', 4], lin: 1, pt: 1, gana: 1, ico: 'pendulum-swing', vfx: ['linea', 'tie', { clip: 'chop' }], d: 'Va y vuelve: golpea dos veces a todo el que pille en línea.' }),
      S('Salto temporal', 2, [1, 4], [TP], { free: 1, nl: 1, cd: 2, ico: 'extra-time', vfx: ['salto', 'tie'], d: 'Estabas ahí. Ya no.' }),
      S('Ralentizar', 2, [1, 7], [D('*', .9), RPA(1), RPM(2)], { pt: 1, gana: 1, ico: 'empty-hourglass', vfx: ['aura', 'tie', { clip: 'cast' }], d: 'Sus segundos pesan el doble. Deja al enemigo listo para sufrir Desfase.' }),
      S('Reloj de arena', 3, [1, 6], [ZONE('glyph', 2, 2, [D('*', 2.2), RPA(1)])], { cd: 3, nl: 1, gana: 1, ico: 'hourglass', vfx: ['zona', 'tie'], d: 'Donde cae, el tiempo se atasca. Quien empiece ahí su turno pierde PA.' }),
      S('Permuta', 2, [1, 6], [SWAP], { cd: 2, nl: 1, ico: 'body-swapping', vfx: ['permuta', 'tie'], d: 'Cambia tu sitio por el de otro, amigo o enemigo.' }),
      S('Acelerar', 2, [0, 5], [B('pa', 2, 1), B('pm', 1, 1)], { cd: 3, ico: 'fast-forward-button', vfx: ['aura', 'tie'], d: 'Un aliado vive su próximo turno más deprisa que los demás.' }),
      S('Déjà vu', 3, [0, 0], [FN((f, u) => { for (const k in u.cds) f.cd(u, k, 2); f.pa(u, 2); if (u.mem.vu) f.gana(u, 2); }, { val: (f, u) => Object.values(u.cds).filter(n => n > 0).length * .9 - 1 })], { cd: 5, ico: 'backward-time', vfx: ['aura', 'tie', { clip: 'summon' }], d: 'Esto ya ha pasado: adelanta 2 turnos todas tus recargas y recuperas 2 PA.' }),
      S('Segundero', 2, [1, 6], [D('*', 1.7), RPM(1)], { pt: 1, gana: 1, ico: 'compass', vfx: ['tiro', 'tie', { obj: 'daga', gira: 1 }], d: 'La manecilla más fina es la que más corre. Y corta.' }),
      S('Arenas movedizas', 3, [1, 6], [ZONE('glyph', 2, 2, [D('*', 1.4), RPM(2), PON('debilitado', 1, 2)])], { nl: 1, cd: 3, gana: 1, ico: 'quicksand', vfx: ['zona', 't'], d: 'Cuanto más se mueven, más se hunden, y con menos fuerza pegan.' }),
      S('Envejecer', 3, [1, 6], [D('*', 1.8), PON('debilitado', 2, 2), PON('desgarro', 1, 2)], { cd: 3, gana: 1, ico: 'beard', vfx: ['aura', 'tie', { clip: 'cast' }], d: 'Veinte años en un segundo: le pesan los brazos y las heridas ya no cierran como antes.' }),
      S('Bomba de tiempo', 2, [1, 6], [PON('bomba', 1, 2)], { cd: 2, gana: 1, ico: 'unlit-bomb', vfx: ['tiro', 'tie', { obj: 'dado' }], d: 'Tic, tac. A los 2 turnos estalla sobre él y sobre los que tenga al lado.' }),
      S('Robar un segundo', 2, [1, 6], [D('*', .9), RPA(2), FN((f, u) => { f.pa(u, 1); }, { val: 1 })], { cd: 2, gana: 1, ico: 'robber-hand', vfx: ['cadena', 'tie', { clip: 'cast' }], d: 'Él pierde 2 PA y uno se queda contigo.' }),
      S('Colapso temporal', 5, [1, 7], [D('*', 3.4), RPM(2), RPA(1)], { a: ['c', 2], nl: 1, cd: 4, gana: 2, ico: 'time-dynamite', vfx: ['cielo', 'tie', { obj: 'bola', gran: 2 }], d: 'Ayer, hoy y mañana en el mismo sitio y a la vez. Salen despacio y mareados.' }),
    ],
    esp: [
      {
        id: 'paradoja', n: 'Paradojista', rol: 'dano', el: 'a', rep: { sue: 3, vit: 1 }, ico: 'infinity', tal: [0, 0, 1, 2, 1, 0],
        d: 'Todo lo que hace pasa dos veces. Carga a los enemigos de Eco y decide cuándo el pasado les alcanza.',
        juego: 'Tus golpes abren un Eco que guarda parte del daño y estalla a los 2 turnos. Mete todo el daño que puedas mientras esté abierto, engórdalo con Bucle y hazlo reventar con Paradoja, que gasta toda tu Arena.',
        pas: { n: 'Dos veces', ico: 'echo-ripples', d: 'Sus golpes directos guardan un 24 % del daño en un Eco sobre el objetivo. A los 2 turnos el Eco lo golpea de nuevo.', golpe(f, u, c) { if (c.w.dead) return; let b = eco(c.w); if (!b) { f.pon(u, c.w, 'eco', 1, 2); b = eco(c.w); } if (b && b.src === u) b.v += (c.d + c.abs) * (u.mem.resuena ? .31 : .24); } },
        cum: { n: 'Hora trece', ico: 'clock-tower', d: 'Cada 3 rondas le toca una hora que no existe: empieza su turno con 3 PA más y la Arena llena.', turno(f, u) { if (f.round % 3) return; f.texto(u, 'Hora trece', '#b79bff'); f.pa(u, 3); f.gana(u, 9); } },
        sp: [
          S('Paradoja', 3, [1, 6], [D('*', 1.3, { rec: .45 }), FN((f, u, w) => { if (estalla(f, u, w, 1.3)) f.texto(w, '¡Paradoja!', '#b79bff'); }, { foe: 1, val: (f, u, w) => { const b = eco(w); return b ? b.v * .55 / (u.du * f.best(u)) : 0; } })], { todo: 6, min: 2, pt: 1, ico: 'moebius-star', vfx: ['cadena', 'tie'], d: 'Gasta toda tu Arena. Si el objetivo tenía Eco, estalla ya y un 30 % más fuerte.' }),
          S('Bucle', 3, [1, 6], [D('*', 2), FN((f, u, w) => { const b = eco(w); if (b) { b.v *= 1.5; b.t = Math.max(b.t, 2); } }, { foe: 1, val: (f, u, w) => { const b = eco(w); return b ? b.v * .5 / (u.du * f.best(u)) : 0; } })], { cd: 2, gana: 1, ico: 'divided-spiral', vfx: ['aura', 'tie', { clip: 'cast' }], d: 'El mismo instante una y otra vez: el Eco que lleve crece la mitad.' }),
          S('Grieta temporal', 4, [1, 6], [D('*', 2.6), RPA(1)], { a: ['c', 2], nl: 1, cd: 2, gana: 1, ico: 'edge-crack', vfx: ['brote', 'tie', { gran: 1.5 }], d: 'Se abre el suelo y se ve otro día debajo. Abre un Eco en todos los que alcanza.' }),
          S('Hora cero', 6, [0, 0], [D('*', 3.6), RPA(3), FN((f, u, w) => { estalla(f, u, w, 1); }, { foe: 1, val: (f, u, w) => { const b = eco(w); return b ? b.v * .2 / (u.du * f.best(u)) : 0; } })], { a: ['c', 5], cd: 5, ico: 'stopwatch', vfx: ['nova', 'tie', { clip: 'summon' }], d: 'Para todos los relojes. Los enemigos pierden 3 PA y sus Ecos revientan a la vez.' }),
          S('Reflejo roto', 2, [1, 6], [D('*', 1.7, { con: 'eco', mas: 25 })], { pt: 1, gana: 1, ico: 'shattered-glass', vfx: ['tiro', 'tie', { obj: 'pincho' }], d: 'Un trozo de otro momento. Corta más a quien ya arrastre un Eco.' }),
          S('Línea paralela', 3, [1, 6], [D('*', 2.3), FN((f, u, w) => { const b = eco(w), q = b && f.enemigos(u).filter(q => q !== w && dist(q, w) <= 4).sort((a, c) => dist(a, w) - dist(c, w))[0]; if (!q) return; f.pon(u, q, 'eco', 1, 2); const e = eco(q); if (e) e.v += b.v * .6; }, { foe: 1, val: (f, u, w) => { const b = eco(w); return b && f.enemigos(u).some(q => q !== w && dist(q, w) <= 4) ? .5 + b.v * .4 / (u.du * f.best(u)) : 0; } })], { cd: 2, gana: 1, ico: 'divergence', vfx: ['cadena', 'tie'], d: 'En otra línea del tiempo le dabas al de al lado. Le copia un 60 % del Eco al enemigo más cercano.' }),
          S('Instante robado', 3, [1, 1], [D('*', 2.7), RPA(1)], { a: ['l', 5], lin: 1, cd: 2, gana: 1, ico: 'laser-precision', vfx: ['linea', 'tie', { clip: 'cast' }], d: 'Borra un segundo de todo lo que tenga delante, en línea recta.' }),
          S('Ayer y mañana', 2, [0, 0], [B('dp', 20, 2, ME), GANA(3)], { cd: 4, ico: 'eclipse', vfx: ['aura', 'tie', { clip: 'summon' }], d: 'Pelea con lo que aprendió ayer y con las fuerzas de mañana. Alguien tendrá que devolverlas.' }),
          S('Desgarro del tiempo', 4, [1, 6], [D('*', 3.4), FN((f, u, w) => { const b = eco(w); if (b && b.v >= 1) { b.t = Math.max(b.t, 2); f.hurt(w, b.v * .5, u.el, u, 0, { sec: 1, dot: 'eco' }); } }, { foe: 1, val: (f, u, w) => { const b = eco(w); return b ? b.v * .5 / (u.du * f.best(u)) : 0; } })], { cd: 3, gana: 1, ico: 'laser-burst', vfx: ['brote', 'tie', { gran: 1.6 }], d: 'Por la grieta se cuela medio Eco: hace daño ya, y el Eco entero sigue esperando su hora.' }),
          S('Fin de los tiempos', 6, [1, 7], [D('*', 4.4), FN((f, u, w) => { const v = estalla(f, u, w, 1.4); if (v && !w.dead) { f.pon(u, w, 'eco', 1, 2); const b = eco(w); if (b) b.v += v * .35; } }, { foe: 1, val: (f, u, w) => { const b = eco(w); return b ? b.v * .7 / (u.du * f.best(u)) : 0; } })], { a: ['c', 3], nl: 1, cd: 6, gana: 2, ico: 'black-hole-bolas', vfx: ['cielo', 'tie', { obj: 'sol', gran: 2.5 }], d: 'El último reloj da la hora. Revientan todos los Ecos, un 40 % más fuertes, y dejan otro detrás.' }),
        ],
      },
      {
        id: 'relojero', n: 'Relojero', rol: 'apoyo', el: 'v', rep: { agi: 2, vit: 1 }, ico: 'gears', tal: [2, 1, 1, 0, 0, 0],
        d: 'Ajusta el combate como una máquina: a los suyos les sobra el tiempo y a los demás les falta.',
        juego: 'Quédate cerca de quien más pega: le das 1 PA cada turno. Dar cuerda le adelanta las recargas y Contratiempo deja vendido al objetivo. Ahorra 4 de Arena para Un turno más, y úsalo justo cuando tu mejor atacante tenga todo listo.',
        pas: { n: 'Engranaje perfecto', ico: 'clockwork', d: 'Al empezar su turno, el atacante aliado más cercano a 5 casillas o menos tendrá 1 PA más en el suyo. Si no hay ninguno, se lo da a otro aliado una ronda de cada dos.', turno(f, u) { const l = f.aliados(u, 5).filter(w => w !== u && !w.owner).sort((a, b) => (a.rol === 'dano' ? 0 : 9) + dist(a, u) - (b.rol === 'dano' ? 0 : 9) - dist(b, u)); if (l[0] && (l[0].rol === 'dano' || f.round % 2)) f.mejora(u, l[0], 'pa', 1, 1); } },
        cum: { n: 'Reloj maestro', ico: 'cuckoo-clock', d: 'Mientras siga en pie, él y todos sus compañeros tienen 1 PA más cada turno.', turno(f, u) { for (const w of f.aliados(u)) if (!w.owner) f.mejora(u, w, 'pa', 1, 1); } },
        sp: [
          S('Dar cuerda', 2, [0, 5], [B('dp', 8, 1), FN((f, u, w) => { for (const k in w.cds) f.cd(w, k, 1); }, { ally: 1, val: (f, u, w) => w === u ? -4 : Object.values(w.cds).filter(n => n > 0).length * .8 })], { gasta: 3, pt: 1, ico: 'pocket-watch', vfx: ['aura', 'tie'], d: 'Adelanta 1 turno todas las recargas de un aliado y lo deja listo para pegar.' }),
          S('Contratiempo', 3, [1, 6], [D('*', 2.6), PON('expuesto', 1, 2), RPA(1)], { cd: 2, gana: 1, ico: 'heavy-timer', vfx: ['tiro', 'tie', { obj: 'dado' }], d: 'Llega tarde a su propia defensa: deja al enemigo Expuesto y con menos PA.' }),
          S('Sincronía', 3, [0, 5], [SH(3, 2), B('eva', 8, 2), B('crit', 8, 2)], { a: ['c', 2], cd: 2, ico: 'time-synchronization', vfx: ['escudo', 'tie'], d: 'Todos los que quepan en la esfera van un segundo por delante: esquivan más y aciertan mejor.' }),
          S('Un turno más', 4, [1, 6], [FN((f, u, w) => { f.otroTurno(w); }, { ally: 1, val: (f, u, w) => w === u || w.owner ? -9 : (w.rol === 'dano' ? 9 : 5) + (f.enemigos(w, 5).length ? 2 : -4) })], { gasta: 4, nl: 1, cd: 6, ico: 'player-time', vfx: ['aura', 'tie', { clip: 'summon' }], d: 'Le regalas a un aliado un turno entero, que jugará en cuanto acabe el tuyo.' }),
          S('Engrasar', 1, [1, 6], [B('pm', 1, 1), B('crit', 10, 2)], { cd: 2, gana: 1, ico: 'oil-can', vfx: ['aura', 'tie', { clip: 'cast' }], d: 'Una gota en cada bisagra. El aliado corre más y afina mejor.' }),
          S('Mazo de péndulo', 3, [1, 6], [D('*', 2.4), PUSH(2), RPA(1)], { cd: 1, gana: 1, ico: 'demolish', vfx: ['tiro', 'tie', { obj: 'bola', gran: 1.2 }], d: 'Diez kilos de bronce que saben muy bien cuándo tienen que pasar.' }),
          S('Piñón fijo', 3, [1, 6], [D('*', 1.7), PON('enraizado'), PON('expuesto', 1, 2)], { cd: 3, gana: 1, ico: 'cog-lock', vfx: ['brote', 'tie', { clip: 'cast' }], d: 'Se le atasca la maquinaria: no puede andar y se cubre tarde.' }),
          S('Sobrecarga', 2, [1, 6], [B('dp', 16, 1), B('crit', 10, 1)], { gasta: 2, cd: 2, ico: 'power-lightning', vfx: ['aura', 'luz', { clip: 'cast' }], d: 'Un turno entero por encima de lo que aguanta la máquina. Elige bien a quién.' }),
          S('Repuestos', 3, [0, 6], [H(2.6), SH(2.6, 2), QUITA('malos', 1)], { a: ['c', 1], cd: 2, gana: 1, ico: 'toolbox', vfx: ['cura', 'tie'], d: 'Siempre lleva piezas de sobra. Arregla y refuerza a los que estén juntos.' }),
          S('Máquina perfecta', 6, [0, 0], [B('pa', 2, 1), B('dp', 12, 2), RPA(1), FN((f, u, w) => { if (w !== u) for (const k in w.cds) f.cd(w, k, 1); }, { ally: 1, val: (f, u, w) => w === u ? 0 : Math.min(3, Object.values(w.cds).filter(n => n > 0).length) * .5 })], { a: ['c', 6], cd: 6, gana: 2, ico: 'gears', vfx: ['nova', 'tie', { clip: 'summon', s: 1.5 }], d: 'Todo encaja. El grupo gana 2 PA, pega más y adelanta sus recargas. A los rivales les sobra una pieza.' }),
        ],
      },
      {
        id: 'restaurador', n: 'Restaurador', rol: 'sanador', el: 'f', rep: { int: 3, vit: 1 }, ico: 'solar-time', tal: [2, 0, 0, 0, 0, 1],
        d: 'No cierra las heridas: las deshace. Devuelve a cada aliado al momento de antes del golpe.',
        juego: 'Tu fuerza depende de lo que haya pasado desde tu último turno: cuanto más daño haya recibido un aliado, más le devuelve Rebobinar. Instante perfecto es tu cura normal, y Estasis protege a quien vaya a llevarse lo peor.',
        pas: { n: 'Memoria del cuerpo', ico: 'aura', d: 'Al empezar su turno, cada aliado recupera un 5 % del daño directo que haya recibido desde el turno anterior del cronista. Él, la mitad.', inicio(f, u) { u.mem.ahora = new Map(); }, turno(f, u) { u.mem.antes = u.mem.ahora || new Map(); u.mem.ahora = new Map(); for (const w of f.aliados(u)) eras(f, u, w, 5); }, aliado(f, u, c) { if (u.mem.ahora) u.mem.ahora.set(c.w, (u.mem.ahora.get(c.w) || 0) + c.d); }, herido(f, u, c) { if (u.mem.ahora) u.mem.ahora.set(u, (u.mem.ahora.get(u) || 0) + c.d); } },
        cum: { n: 'Segunda oportunidad', ico: 'anchor', d: 'Una vez por combate, el primer aliado que fuera a caer vuelve atrás y se queda con un 40 % de vida.', inicio(f, u) { for (const w of f.aliados(u)) if (!w.owner) f.pon(u, w, 'ancla', 1, 999); } },
        sp: [
          S('Rebobinar', 2, [0, 7], [H(1.4), FN((f, u, w) => { if (eras(f, u, w, u.mem.cinta ? 40 : 28)) f.texto(w, 'Rebobinado', '#f6e2a8'); }, { ally: 1, val: (f, u, w) => Math.min(w.mhp - w.hp, ((u.mem.antes && u.mem.antes.get(w)) || 0) * (w === u ? .14 : .28) * u.cur) / (u.du * f.best(u)) * 1.2 })], { nl: 1, cd: 1, ico: 'fast-backward-button', vfx: ['cura', 'tie'], d: 'Deshace un 28 % del daño directo que el aliado haya recibido desde tu turno anterior. En ti mismo, un 14 %.' }),
          S('Instante perfecto', 3, [0, 6], [H(3.2, { rec: .6 })], { todo: 4, min: 0, pt: 2, ico: 'crystal-ball', vfx: ['cura', 'tie'], d: 'El segundo justo en que no dolía. Gasta hasta 4 de Arena para alargarlo.' }),
          S('Estasis', 3, [0, 6], [PON('estasis', 1, 1), H(1.6)], { cd: 3, gana: 1, val: (f, u, c) => c.hit.some(w => w.side === u.side && w.hp < w.mhp * .5) ? 2 : 0, ico: 'time-trap', vfx: ['escudo', 'tie'], d: 'Congela a un aliado en su sitio. Hasta que acabe su próximo turno apenas se le puede hacer daño.' }),
          S('Volver a empezar', 6, [0, 0], [H(4.2), FN((f, u, w) => { eras(f, u, w, 100); }, { ally: 1, val: 0 }), QUITA('malos', 2)], { a: ['c', 6], cd: 6, val: (f, u) => f.aliados(u, 6).filter(w => !w.owner && w.hp < w.mhp * .6).length > 1 ? 8 : -5, ico: 'clockwise-rotation', vfx: ['cura', 'tie', { clip: 'summon' }], d: 'Todo el grupo vuelve a como estaba: deshace el daño desde tu turno anterior y algo más.' }),
          S('Parche', 2, [0, 7], [H(2)], { pt: 2, ico: 'bandage-roll', vfx: ['cura', 'tie', { esc: .7 }], d: 'No es elegante, pero aguanta. Barato y las veces que haga falta.' }),
          S('Burbuja de tiempo', 3, [0, 6], [SH(3.4, 2), B('res', 8, 1)], { a: ['c', 1], cd: 2, gana: 1, ico: 'bubble-field', vfx: ['escudo', 'tie'], d: 'Dentro todo va más despacio, también los golpes.' }),
          S('Reversión', 2, [0, 6], [FN((f, u, w) => { const n = f.limpia(w, 3); f.cura(u, w, 1.2 + 1.1 * n); }, { ally: 1, val: (f, u, w) => (w.hp < w.mhp * .85 ? 1.2 : 0) + Math.min(3, w.buffs.filter(b => b.s === 'est' && EST[b.id].malo).length) * 1.2 })], { cd: 2, gana: 1, ico: 'cycle', vfx: ['cura', 'tie', { gran: 1.2 }], d: 'Deshace hasta 3 males, y cada uno se convierte en vida.' }),
          S('Fuente del ayer', 3, [0, 6], [ZONE('glyph', 2, 3, [H(2.2), B('pm', 1, 1)])], { nl: 1, cd: 3, gana: 1, val: (f, u, c) => f.aliados(u).filter(w => !w.owner && w.hp < w.mhp * .85 && Math.abs(w.x - c.x) + Math.abs(w.y - c.y) <= 2).length, ico: 'fountain', vfx: ['zona', 'tie'], d: 'El agua sube en vez de caer. Quien empiece ahí su turno se cura y sale más ligero.' }),
          S('Herida devuelta', 3, [1, 7], [D('*', 1.6), FN((f, u, w) => { let v = 0; if (u.mem.antes) for (const [q, d] of u.mem.antes) if (!q.owner) v = Math.max(v, d); const p = Math.min(2.6, v / (u.du * f.best(u))); if (p > .1) f.pega(u, w, p); }, { foe: 1, pega: 1, val: 1.2 })], { cd: 2, gana: 2, ico: 'return-arrow', vfx: ['tiro', 'tie', { obj: 'lanza' }], d: 'Le devuelve el golpe más duro que se haya llevado uno de los tuyos desde tu turno anterior.' }),
          S('Edad de oro', 6, [0, 0], [H(4), SH(3.4, 2), FN((f, u, w) => { for (const k in w.cds) f.cd(w, k, 1); }, { ally: 1, val: 0 })], { a: ['c', 7], cd: 6, val: (f, u) => { const n = f.aliados(u, 7).filter(w => !w.owner && w.hp < w.mhp * .65).length; return n > 1 ? 6 : n ? 1 : -6; }, ico: 'crown-coin', vfx: ['cura', 'luz', { clip: 'summon', gran: 1.6 }], d: 'Todos vuelven a su mejor momento: vida, escudo y las recargas un turno más cerca.' }),
        ],
      },
    ],
    tal: [
      [ // 15: técnica
        TAL('Aguja y contraaguja', 'Aguja salta a otro enemigo a 2 casillas y le hace la mitad de daño.', 'sewing-string', { golpe(f, u, c) { if (!c.sp || c.sp.n !== 'Aguja') return; const q = f.enemigos(u).filter(q => q !== c.w && dist(q, c.w) <= 2)[0]; if (q) f.pega(u, q, 1.3); } }),
        TAL('Péndulo largo', 'Péndulo alcanza 2 casillas más y da 1 de Arena más.', 'hammer-drop', { hech: { 'Péndulo': s => ({ ...s, a: ['l', 6], gana: 2 }) } }),
        TAL('Arena en los ojos', 'Aguja deja 1 de Debilitado durante 1 turno.', 'evil-eyes', { hech: { 'Aguja': s => ({ ...s, fx: [...s.fx, PON('debilitado', 1, 1)] }) } }),
      ],
      [ // 35: aguante
        TAL('Cuerpo sin edad', 'Un 12 % más de vida máxima y 3 % más de resistencia.', 'body-balance', { stats(s) { s.hp *= 1.12; s.res += 3; } }),
        TAL('Reflejos de ayer', 'Esquiva un 10 % de los golpes: ya los había visto.', 'dodging', { esquiva: () => 10 }),
        TAL('Paso atrás', 'Salto temporal lo cura un 9 % de su vida.', 'return-arrow', { lanza(f, u, c) { if (c.sp.n === 'Salto temporal') f.heal(u, u.mhp * .09, u, { sec: 1 }); } }),
      ],
      [ // 60: movilidad y control
        TAL('Salto largo', 'Salto temporal alcanza 3 casillas más y recarga 1 turno antes.', 'journey', { hech: { 'Salto temporal': s => ({ ...s, r: [1, 7], cd: 1 }) } }),
        TAL('Arena hasta la rodilla', 'Reloj de arena quita además 2 PM y hace un 25 % más de daño.', 'sandstorm', { hech: { 'Reloj de arena': s => ({ ...s, fx: [{ ...s.fx[0], fx: [...s.fx[0].fx.map(f => f.k === 'dmg' ? { ...f, p: 2.75 } : f), RPM(2)] }] }) } }),
        TAL('Plomo en las botas', 'Ralentizar puede usarse 2 veces por turno.', 'leg-armor', { hech: { 'Ralentizar': s => ({ ...s, pt: 2 }) } }),
      ],
      [ // 85: arena
        TAL('Bolsillo de arena', 'Empieza cada combate con 4 de Arena.', 'powder-bag', { stats(s) { s.reci += 4; } }),
        TAL('Ampolla grande', 'Su Arena máxima sube en 2.', 'round-bottom-flask', { stats(s) { s.rec += 2; } }),
        TAL('Tiempo robado', 'Al gastar 4 de Arena o más de una vez, recupera 2 PA.', 'robber-hand', { lanza(f, u, c) { if (c.gastado >= 4) f.pa(u, 2); } }),
      ],
      [ // 110: combinación
        TAL('Cadena de sucesos', 'Ralentizar adelanta 1 turno la recarga de todos sus demás hechizos.', 'linked-rings', { lanza(f, u, c) { if (c.sp.n === 'Ralentizar') for (const k in u.cds) f.cd(u, k, 1); } }),
        TAL('Presa del reloj', 'Desfase suma otro 14 % de daño.', 'time-bomb', { inicio(f, u) { u.mem.presa = 14; } }),
        TAL('Ya lo sabía', 'Déjà vu recarga 1 turno antes y da 2 de Arena.', 'brain', { hech: { 'Déjà vu': s => ({ ...s, cd: 4 }) }, inicio(f, u) { u.mem.vu = 1; } }),
      ],
      [ // 170: maestría de cada senda
        { paradoja: TAL('Resonancia', 'Sus golpes guardan en el Eco un 31 % del daño en vez de un 24 %.', 'sonic-boom', { inicio(f, u) { u.mem.resuena = 1; } }),
          relojero: TAL('Cuerda para dos', 'Dar cuerda puede usarse 2 veces por turno.', 'gear-hammer', { hech: { 'Dar cuerda': s => ({ ...s, pt: 2 }) } }),
          restaurador: TAL('Cinta sin fin', 'Rebobinar deshace un 40 % del daño en vez de un 28 %.', 'film-spool', { inicio(f, u) { u.mem.cinta = 1; } }) },
        { paradoja: TAL('Bucle cerrado', 'Bucle recarga 1 turno antes y da 2 de Arena.', 'spiral-arrow', { hech: { 'Bucle': s => ({ ...s, cd: 1, gana: 2 }) } }),
          relojero: TAL('Contrarreloj', 'Contratiempo puede usarse 2 veces por turno.', 'alarm-clock', { hech: { 'Contratiempo': s => ({ ...s, pt: 2 }) } }),
          restaurador: TAL('Tiempo de sobra', 'Instante perfecto cura un 15 % más y da además 1 de Regeneración.', 'solar-system', { hech: { 'Instante perfecto': s => ({ ...s, fx: [H(3.7, { rec: .69 }), PON('regeneracion', 1, 3)] }) } }) },
        { paradoja: TAL('Fisura', 'Grieta temporal alcanza 1 casilla más y recarga 1 turno antes.', 'earth-crack', { hech: { 'Grieta temporal': s => ({ ...s, a: ['c', 3], cd: 1 }) } }),
          relojero: TAL('Horas extra', 'Un turno más cuesta 2 de Arena menos y recarga 1 turno antes.', 'calendar', { hech: { 'Un turno más': s => ({ ...s, gasta: 2, cd: 5 }) } }),
          restaurador: TAL('Reloj parado', 'Estasis recarga 1 turno antes y cura el doble.', 'pause-button', { hech: { 'Estasis': s => ({ ...s, cd: 2, fx: [s.fx[0], H(3.2)] }) } }) },
      ],
    ],
  });
}
