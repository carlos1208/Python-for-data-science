// Piromante: mago de fuego. Recurso: Calor (lo dan sus llamas; lo gastan los hechizos grandes y, si se llena, entra en ignición).
{
  const arde = (f, u, w, k = 1) => f.pon(u, w, 'quemado', k, 2);
  CLASE({
    id: 'piromante', n: 'Piromante', els: ['f', 't'], col: '#e2612d', dif: 2,
    d: 'Juega con el fuego y con su propio Calor. Prende a los enemigos, los hace estallar y camina siempre al borde de la ignición.',
    rec: { n: 'Calor', max: 8, ico: 'burning-embers', c: '#ff8a3c', val: .28, d: 'Se gana al lanzar fuego. Lo gastan los hechizos grandes. Si empiezas el turno con el Calor lleno entras en ignición y lo pierdes todo.' },
    pas: {
      n: 'Sangre ardiente', ico: 'burning-passion', d: 'Sus golpes dejan 1 de Quemado, y hace un 2 % más de daño por cada punto de Calor. Si empieza su turno con el Calor lleno entra en ignición: lo pierde todo y estalla sobre los enemigos a 2 casillas.',
      dano: (f, u, c) => 2 * Math.max(u.rec, c.gastado || 0), golpe(f, u, c) { arde(f, u, c.w); },
      turno(f, u) {
        if (!u.recMax || u.rec < u.recMax) return; f.gasta(u, 99); u.mem.ignicion = f.round; f.texto(u, '¡Ignición!', '#ffa94d'); f.ev.push({ t: 'boom', x: u.x, y: u.y, n: 2, e: 'f' });
        for (const w of f.enemigos(u, 2)) { f.pega(u, w, 2.6); arde(f, u, w, 2); }
        if (u.esp === 'magma') f.shield(u, u.mhp * .12, 2, u); else if (u.esp === 'fenix') for (const w of f.aliados(u, 4)) f.cura(u, w, 2.4);
      },
    },
    estados: {
      pluma: { n: 'Pluma de fénix', ico: 'feather', c: '#ffb45a', t: 3, v: 25, val: 1.4, d: 'Si un golpe fuera a matarlo, la pluma arde y lo levanta con parte de su vida.', salva(f, u, c, b) { f.quita(u, 'pluma'); u.hp = 1; f.texto(u, '¡Pluma de fénix!', '#ffb45a'); f.heal(u, u.mhp * b.v / 100, b.src, { sec: 1 }); } },
    },
    sp: [
      S('Chispa', 3, [1, 6], [D('*', 2.4)], { gana: 1, ico: 'fireball', vfx: ['tiro', '*', { obj: 'bola' }], d: 'La llama más pequeña enciende el bosque.' }),
      S('Llamarada', 4, [1, 5], [D('*', 2.6)], { a: ['x', 1], pt: 1, gana: 2, ico: 'fire-wave', vfx: ['tiro', '*', { obj: 'bola', gran: 1.5 }], d: 'Da mucho Calor y prende a todos los que pilla en cruz.' }),
      S('Cortina de humo', 2, [0, 0], [SH(3.4, 2, { self: 1, rec: .6 }), PUSH(2)], { a: ['c', 1], todo: 3, min: 0, cd: 3, val: (f, u) => f.enemigos(u, 1).length ? .6 : 0, ico: 'heat-haze', vfx: ['humareda', 't'], d: 'Suelta hasta 3 de Calor en forma de humo: te cubre y aparta a quien tengas pegado.' }),
      S('Círculo ígneo', 3, [1, 6], [ZONE('glyph', 2, 3, [D('*', 1.5), PON('quemado', 1, 2)])], { nl: 1, cd: 3, gana: 1, ico: 'fire-ring', vfx: ['zona', '*'], d: 'Un corro de llamas en el suelo. Quien empiece ahí su turno sale ardiendo.' }),
      S('Combustión', 2, [1, 7], [FN((f, u, w) => { const k = f.quita(w, 'quemado'); if (!k) return; f.ev.push({ t: 'boom', x: w.x, y: w.y, n: 1, e: 'f' }); f.pega(u, w, .9 * k); for (const q of f.enemigos(u)) if (q !== w && dist(q, w) === 1) f.pega(u, q, .4 * k); if (u.mem.cauteriza) f.heal(u, u.mhp * .015 * k, u, { sec: 1 }); }, { foe: 1, pega: 1, val: (f, u, w) => { const k = f.est(w, 'quemado'); return k < 2 ? 0 : k * (.7 + .4 * f.enemigos(u).filter(q => q !== w && dist(q, w) === 1).length); } })], { pt: 1, ico: 'spiky-explosion', vfx: ['brote', '*', { gran: 1.2 }], d: 'Todo el Quemado del objetivo estalla de golpe y salpica a los que tenga al lado.' }),
      S('Lengua de dragón', 4, [1, 1], [D('*', 2.8, { con: 'quemado', cada: 6 })], { a: ['l', 5], lin: 1, pt: 1, gana: 1, ico: 'dragon-breath', vfx: ['linea', '*', { clip: 'cast' }], d: 'Un aliento en línea recta. Duele más a quien ya arde.' }),
      S('Erupción', 4, [1, 6], [D('*', 2.6), PUSH(2)], { a: ['c', 1], nl: 1, cd: 2, gana: 1, ico: 'volcano', vfx: ['brote', '*', { gran: 1.5 }], d: 'El suelo revienta y lanza a los enemigos hacia fuera.' }),
      S('Meteoro', 5, [2, 8], [D('*', 3, { rec: .32 }), PON('quemado', 1, 2)], { a: ['c', 2], nl: 1, cd: 3, todo: 4, min: 0, ico: 'burning-meteor', vfx: ['cielo', '*', { obj: 'meteoro', gran: 1.8 }], d: 'Cae donde quieras. Gasta hasta 4 de Calor para que caiga más grande.' }),
      S('Estela de fuego', 2, [1, 5], [TP, FN((f, u, w, c) => { f.zona(u, { z: 'glyph', x: c.sale.x, y: c.sale.y, n: 1, t: 2, sp: c.sp, fx: [D(u.el, 1.6), PON('quemado', 1, 2)] }); }, { val: (f, u) => 1.4 * f.enemigos(u, 1).length })], { free: 1, nl: 1, cd: 3, gana: 1, ico: 'fire-dash', vfx: ['salto', 'f'], d: 'Desaparece en una llamarada y deja ardiendo el sitio donde estaba.' }),
      S('Golpe de calor', 2, [1, 1], [D('*', 1.9), PUSH(2)], { cd: 1, gana: 1, ico: 'fire-punch', vfx: ['golpe', 'f', { clip: 'punch', s: 1.1 }], d: 'La mano al rojo y en el pecho. Nadie se queda cerca después de esto.' }),
      S('Lluvia de ascuas', 3, [2, 8], [D('*', 1.9), PON('quemado', 1, 2)], { a: ['x', 2], nl: 1, cd: 2, gana: 1, ico: 'fire-shrine', vfx: ['cielo', '*', { lluvia: 'bola', n: 9 }], d: 'Brasas en cruz, por encima de los muros. Todo lo que tocan se queda encendido.' }),
      S('Escudo ígneo', 2, [0, 5], [SH(3.6, 2), B('esp', 20, 2)], { cd: 3, gana: 1, ico: 'fire-shield', vfx: ['escudo', 'f'], d: 'Un muro de llamas alrededor de un aliado. Quien lo golpee se quema los nudillos.' }),
      S('Válvula de presión', 1, [0, 0], [B('pa', 2, 0, ME), HV(4, ME)], { gasta: 4, cd: 3, val: (f, u) => u.rec > 5 ? 1 : -2.5, ico: 'pressure-cooker', vfx: ['humareda', 'f', { s: .7 }], d: 'Suelta 4 de Calor antes de reventar: ganas 2 PA para este turno y recuperas un poco de vida.' }),
      S('Tormenta de fuego', 5, [2, 8], [D('*', 3.1), ZONE('glyph', 2, 2, [D('*', 1.4), PON('quemado', 1, 2)])], { a: ['c', 2], nl: 1, cd: 4, gana: 2, ico: 'fire-tail', vfx: ['cielo', '*', { lluvia: 'meteoro', n: 7, gran: 1.6 }], d: 'Quema al caer y se queda ardiendo 2 turnos. Mejor que no tengan por dónde salir.' }),
    ],
    esp: [
      {
        id: 'incendiario', n: 'Incendiario', rol: 'dano', el: 'f', rep: { int: 3, vit: 1 }, ico: 'wildfires', tal: [2, 0, 1, 0, 0, 0],
        d: 'Enciende a uno y deja que el fuego haga amigos. A su lado ningún enemigo arde solo.',
        juego: 'Prende con Chispa y Llamarada, pasa el fuego a todo el grupo con Propagar y hazlo estallar con Combustión. Con 6 o más de Calor lanza Sol en miniatura. Llegar a 8 y entrar en ignición solo compensa si estás rodeado.',
        pas: { n: 'Fuego hambriento', ico: 'burning-forest', d: 'Hace un 4 % más de daño por cada acumulación de Quemado que tenga el objetivo.', dano: (f, u, c) => c.w ? 4 * f.est(c.w, 'quemado') : 0 },
        cum: { n: 'Mundo en llamas', ico: 'burning-tree', d: 'Cuando cae un enemigo que ardía, estalla sobre los que tenga a 2 casillas y les pasa todo su Quemado.', mata(f, u, c) { const k = f.est(c.w, 'quemado'); if (!k) return; f.ev.push({ t: 'boom', x: c.w.x, y: c.w.y, n: 2, e: 'f' }); for (const q of f.enemigos(u)) if (dist(q, c.w) <= 2) { f.pega(u, q, .6 * k); arde(f, u, q, k); } } },
        sp: [
          S('Propagar', 2, [1, 6], [D('*', .8), FN((f, u, w) => { const k = f.est(w, 'quemado') + (u.mem.piromano || 0); for (const q of f.enemigos(u)) if (q !== w && dist(q, w) <= 2) f.pon(u, q, 'quemado', k, 2); }, { foe: 1, val: (f, u, w) => f.enemigos(u).filter(q => q !== w && dist(q, w) <= 2).reduce((v, q) => v + Math.max(0, Math.min(5, f.est(w, 'quemado') + 1) - f.est(q, 'quemado')) * .7, 0) })], { pt: 1, gana: 1, ico: 'flame-spin', vfx: ['cadena', 'f'], d: 'El fuego salta: los enemigos a 2 casillas del objetivo arden tanto como él.' }),
          S('Sol en miniatura', 4, [1, 6], [D('*', 1.8, { rec: .37 })], { a: ['c', 1], todo: 10, min: 3, pt: 1, ico: 'sun', vfx: ['tiro', 'f', { obj: 'sol', gran: 1.9 }], d: 'Todo tu Calor en una esfera. Cuanto más hayas guardado, más grande revienta.' }),
          S('Avivar', 1, [0, 0], [B('dp', 15, 2, ME)], { cd: 4, gana: 3, ico: 'small-fire', vfx: ['aura', 'f', { clip: 'taunt' }], d: 'Sopla sobre las brasas: Calor de golpe y dos turnos pegando más.' }),
          S('Corazón del sol', 6, [0, 7], [D('*', 4.2), PON('quemado', 2, 2)], { a: ['c', 3], nl: 1, cd: 4, ico: 'heraldic-sun', vfx: ['cielo', 'f', { obj: 'sol', gran: 2.4 }], d: 'Baja el sol a la tierra. No queda nadie sin quemar.' }),
          S('Dardo ardiente', 2, [1, 8], [D('*', 1.5, { con: 'quemado', cada: 9 })], { pt: 1, gana: 1, ico: 'flaming-arrow', vfx: ['tiro', 'f', { obj: 'lanza', esc: .7 }], d: 'Barato y muy largo. Busca a quien ya está ardiendo.' }),
          S('Cerco de llamas', 3, [1, 6], [ZONE('glyph', 1, 3, [D('*', 2.3), PON('quemado', 2, 2)])], { nl: 1, cd: 2, gana: 1, ico: 'fireplace', vfx: ['zona', 'f', { gran: 1.2 }], d: 'Más pequeño que el Círculo ígneo y mucho más caliente. Tres turnos ardiendo.' }),
          S('Llamarada solar', 4, [0, 0], [D('*', 3.4), PUSH(2)], { a: ['c', 2], cd: 2, gana: 2, ico: 'sun-radiations', vfx: ['nova', 'f', { clip: 'summon', s: 1.2 }], d: '¿Te han rodeado? Peor para ellos.' }),
          S('Yesca', 1, [1, 7], [PON('quemado', 3, 2)], { cd: 2, gana: 1, ico: 'matchbox', vfx: ['tiro', 'f', { obj: 'piedra', esc: .6 }], d: 'Un chasquido y ya arde a base de bien. Pide Propagar o Combustión a gritos.' }),
          S('Cadena de incendios', 3, [1, 7], [D('*', 2.3), FN((f, u, w) => { for (const q of f.enemigos(u)) if (q !== w && dist(q, w) <= 5 && f.est(q, 'quemado')) f.pega(u, q, 1.6); }, { foe: 1, val: (f, u, w) => f.enemigos(u).filter(q => q !== w && dist(q, w) <= 5 && f.est(q, 'quemado')).length * 1.5 })], { cd: 2, gana: 1, ico: 'fire-spell-cast', vfx: ['cadena', 'f'], d: 'El fuego llama al fuego: golpea también a todos los que ya ardían a 5 casillas del objetivo.' }),
          S('Supernova', 6, [1, 7], [D('*', 3.4, { rec: .4 }), PON('quemado', 2, 2)], { a: ['c', 3], nl: 1, todo: 8, min: 4, cd: 5, ico: 'eclipse-flare', vfx: ['cielo', 'f', { obj: 'sol', gran: 2.6 }], d: 'Todo el Calor que hayas podido juntar, en un punto. Primero hay silencio.' }),
        ],
      },
      {
        id: 'magma', n: 'Corazón de magma', rol: 'tanque', el: 't', rep: { vit: 1, fue: 1 }, ico: 'smoking-volcano', tal: [2, 0, 0, 2, 1, 0],
        d: 'Roca fundida por dentro y por fuera. Quien lo toca se quema, y cuanto más le pegan más se calienta.',
        juego: 'Rugido del volcán para atraerlos a todos y Coraza de magma antes de que peguen. Los golpes te dan Calor: al llenarse, la ignición te da un escudo. Si necesitas vida ya, Colada la recupera a cambio de ese Calor.',
        pas: { n: 'Piel de magma', ico: 'lava', d: 'Recibe un 8 % menos de daño y quien lo golpea cuerpo a cuerpo queda Quemado. Gana 1 de Calor por golpe recibido, hasta 2 por ronda, y la ignición le da un escudo del 12 % de su vida.', recibe: () => 8, turno(f, u) { u.mem.golpes = 0; }, herido(f, u, c) { if (c.src && !c.src.dead && dist(u, c.src) === 1) arde(f, u, c.src); if ((u.mem.golpes || 0) < 2) { u.mem.golpes = (u.mem.golpes || 0) + 1; f.gana(u, 1); } } },
        cum: { n: 'Corazón eterno', ico: 'heart-battery', d: 'Una vez por combate, al bajar del 30 % de vida se cura un 22 % y clava en el sitio a todos los enemigos a 3 casillas.', herido(f, u) { if (u.mem.eterno || u.hp > u.mhp * .3) return; u.mem.eterno = 1; f.texto(u, 'Corazón eterno', '#ffa94d'); f.heal(u, u.mhp * .22, u, { sec: 1 }); for (const w of f.enemigos(u, 3)) f.pon(u, w, 'enraizado'); } },
        sp: [
          S('Rugido del volcán', 2, [0, 0], [PON('provocado'), PON('quemado', 1, 2)], { a: ['c', 3], cd: 2, gana: 1, ico: 'fire-breath', vfx: ['nova', 'f', { clip: 'taunt', carga: 0 }], d: 'Tiembla el suelo y todos los enemigos cercanos van a por ti, ya chamuscados.' }),
          S('Coraza de magma', 2, [0, 0], [SHV(8.2, 2, ME), B('esp', 20, 2, ME)], { cd: 3, ico: 'layered-armor', vfx: ['escudo', 'f', { clip: 'block' }], d: 'Roca que se enfría sobre la piel: para los golpes y devuelve una parte.' }),
          S('Colada', 3, [1, 1], [D('*', 1.9, { pv: 3.4 }), { k: 'heal', p: 0, recv: 1.8, self: 1 }], { todo: 6, min: 2, pt: 1, ico: 'melting-metal', vfx: ['golpe', 'f', { s: 1.4, clip: 'chop2' }], d: 'Pega según tu vida máxima, y cada punto de Calor que gastes, hasta 6, te cura un 1,8 %.' }),
          S('Despertar', 6, [0, 0], [D('*', 2.6, { pv: 2.5 }), PON('quemado', 2, 2), PON('enraizado'), SHV(8, 2, ME)], { a: ['c', 3], cd: 5, ico: 'fire-zone', vfx: ['nova', 'f', { clip: 'chop2', s: 1.4, sac: .9 }], d: 'La montaña abre los ojos. Los enemigos quedan clavados en la lava y tú, cubierto de roca.' }),
          S('Puño de lava', 3, [1, 1], [D('*', 1.7, { pv: 2.6 }), PON('provocado'), PON('debilitado', 1, 2)], { pt: 1, gana: 1, ico: 'hammer-drop', vfx: ['golpe', 'f', { clip: 'punch', s: 1.3 }], d: 'Lento y pesado. A quien le da se le quitan las ganas de pegar a otro, y las fuerzas.' }),
          S('Suelo fundido', 3, [0, 0], [ZONE('glyph', 2, 3, [D('*', 1.1, { pv: 1 }), PON('quemado', 1, 2), RPM(1)])], { cd: 3, gana: 1, ico: 'lava', vfx: ['zona', 'f', { gran: 1.2 }], d: 'La roca se ablanda a tu alrededor. Quien empiece ahí su turno se quema y anda como puede.' }),
          S('Costra', 2, [0, 0], [SHV(3, 2, { recv: 1.2, self: 1 })], { todo: 5, min: 2, cd: 2, ico: 'cracked-shield', vfx: ['escudo', 't', { clip: 'block' }], d: 'Deja que se enfríe por fuera. Cada punto de Calor hace la costra más gruesa.' }),
          S('Cadena de obsidiana', 3, [2, 6], [D('*', 1.4, { pv: 1.8 }), PULL(5), PON('provocado'), PON('quemado', 1, 2)], { lin: 1, cd: 2, gana: 1, ico: 'crossed-chains', vfx: ['cadena', 'f'], d: 'Eslabones de cristal negro al rojo vivo. Ven aquí.' }),
          S('Roca viva', 3, [0, 0], [HV(9, ME), B('res', 12, 2, ME), QUITA('malos', 1, ME)], { cd: 4, val: (f, u) => u.hp < u.mhp * .65 ? 1 : -3, ico: 'rock-golem', vfx: ['cura', 't', { clip: 'block' }], d: 'Las grietas se cierran solas y la piel se endurece.' }),
          S('Volcán interior', 6, [0, 0], [PULL(2), D('*', 2.4, { pv: 3 }), PON('provocado'), PON('quemado', 2, 2), SHV(9, 2, ME)], { a: ['c', 3], cd: 6, gana: 4, ico: 'explosive-materials', vfx: ['nova', 'f', { clip: 'chop2', s: 1.6, sac: 1 }], d: 'Lo que llevas dentro sale entero. Los atrae, los quema y te deja cubierto de roca y lleno de Calor.' }),
        ],
      },
      {
        id: 'fenix', n: 'Fénix', rol: 'sanador', el: 'f', rep: { int: 3, vit: 1 }, ico: 'eagle-emblem', tal: [1, 1, 1, 1, 2, 0],
        d: 'El mismo fuego que consume al enemigo cura a los suyos. Y si alguien cae, sabe cómo devolverlo.',
        juego: 'Quema a los enemigos: su dolor cura solo a los tuyos. Llama tibia es para las urgencias, Ascuas de vida para el grupo y la Pluma para quien vaya a recibir lo peor. Reserva Renacer para levantar a un caído.',
        pas: { n: 'Fuego que cura', ico: 'candle-light', d: 'Cada vez que su Quemado hace daño, cura un 50 % más que eso al aliado más herido a 8 casillas. Su ignición cura también a los aliados a 4 casillas o menos.', tic(f, u, c) { if (c.id !== 'quemado') return; const l = f.aliados(u, 8).filter(w => w.hp < w.mhp).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp); if (l[0]) f.heal(l[0], c.d * 1.5, u, { sec: 1 }); if (l[1] && u.mem.hogar) f.heal(l[1], c.d * .75, u, { sec: 1 }); } },
        cum: { n: 'Ave inmortal', ico: 'fire-tail', d: 'Una vez por combate, si cae en combate renace al instante con un 40 % de vida y prende a todos los enemigos a 3 casillas.', salva(f, u) { if (u.mem.ave) return; u.mem.ave = 1; u.hp = 1; f.texto(u, '¡Renace!', '#ffb45a'); f.heal(u, u.mhp * .4, null); for (const w of f.enemigos(u, 3)) arde(f, u, w, 3); } },
        sp: [
          S('Llama tibia', 3, [0, 6], [H(4, { rec: .6 })], { todo: 4, min: 0, pt: 2, ico: 'candlebright', vfx: ['cura', 'f'], d: 'Una llama que no quema. Gasta hasta 4 de Calor para curar mucho más.' }),
          S('Ascuas de vida', 4, [0, 6], [H(3.1), PON('regeneracion', 1, 3), D('*', 1.3)], { a: ['c', 3], nl: 1, cd: 2, gana: 1, ico: 'fire-flower', vfx: ['cielo', 'f', { lluvia: 'bola', n: 8 }], d: 'Llueven brasas: a los tuyos los calientan y a los demás los queman.' }),
          S('Pluma de fénix', 2, [0, 6], [SH(5, 2), PON('pluma', 1, 3)], { cd: 3, ico: 'feather', vfx: ['escudo', 'f'], d: 'Quien la lleve no muere al primer golpe mortal: se levanta con un 25 % de vida.' }),
          S('Renacer', 5, [0, 0], [FN((f, u) => { const w = f.caidos(u)[0]; if (w && f.revive(u, w, 35)) { f.texto(w, 'Renacer', '#ffb45a'); f.escuda(u, w, 3, 2); } }, { val: (f, u) => f.caidos(u).length ? 16 : 0 }), H(3.6)], { a: ['c', 6], cd: 6, val: (f, u) => f.caidos(u).length || f.aliados(u, 6).filter(w => !w.owner && w.hp < w.mhp * .65).length > 1 ? 3 : -9, ico: 'ankh', vfx: ['cura', 'f', { clip: 'summon' }], d: 'Levanta a un compañero caído con un 35 % de vida, y cura a todos los demás.' }),
          S('Soplo cálido', 2, [0, 7], [H(1.8), PON('regeneracion', 1, 3)], { cd: 1, gana: 1, ico: 'energy-breath', vfx: ['cura', 'f', { esc: .7 }], d: 'Un aliento tibio en la nuca. Barato, y da Calor.' }),
          S('Ala protectora', 3, [0, 6], [SH(3.4, 2), QUITA('malos', 1)], { a: ['c', 1], cd: 2, gana: 1, ico: 'feathered-wing', vfx: ['escudo', 'f'], d: 'Un ala enorme se cierra sobre los que estén juntos: los cubre y les quita un mal.' }),
          S('Fuego purificador', 3, [0, 6], [H(2.4), FN((f, u, w) => { const n = f.limpia(w, 3), q = f.enemigos(u).sort((a, b) => dist(a, w) - dist(b, w))[0]; if (n && q) { f.pega(u, q, .9 * n); arde(f, u, q, n); } }, { ally: 1, val: (f, u, w) => Math.min(3, w.buffs.filter(b => b.s === 'est' && EST[b.id].malo).length) * 1.3 })], { cd: 2, gana: 1, ico: 'fire-bowl', vfx: ['cura', 'f', { gran: 1.3 }], d: 'Quema hasta 3 males de un aliado y se los tira ardiendo al enemigo que tenga más cerca.' }),
          S('Vuelo del ave', 3, [1, 6], [TP, H(2.4), D('*', 1.6)], { a: ['c', 2], free: 1, nl: 1, cd: 3, gana: 1, ico: 'eagle-emblem', vfx: ['salto', 'f'], d: 'Cruza el campo y aterriza con las alas abiertas: cura a los suyos y quema a los demás.' }),
          S('Hoguera del hogar', 3, [0, 6], [ZONE('glyph', 2, 3, [H(2.1), D('*', 1.2), PON('quemado', 1, 2)])], { nl: 1, cd: 3, gana: 1, ico: 'campfire', vfx: ['zona', 'f'], d: 'Un fuego de campamento. Los tuyos descansan alrededor. Los demás se acercan demasiado.' }),
          S('Amanecer', 6, [0, 0], [H(3.6, { rec: .2 }), SH(3, 2), PON('quemado', 2, 2)], { a: ['c', 7], todo: 8, min: 0, cd: 6, val: (f, u) => { const n = f.aliados(u, 7).filter(w => !w.owner && w.hp < w.mhp * .65).length; return n > 1 ? 6 : n ? 1 : -6; }, ico: 'sunrise', vfx: ['cura', 'f', { clip: 'summon', gran: 1.6 }], d: 'Sale el sol para todos: a los tuyos los cura y los cubre, y a los enemigos los prende.' }),
        ],
      },
    ],
    tal: [
      [ // 15: técnica
        TAL('Chispa saltarina', 'Chispa salta a otro enemigo a 2 casillas y le hace la mitad de daño.', 'ember-shot', { golpe(f, u, c) { if (!c.sp || c.sp.n !== 'Chispa') return; const q = f.enemigos(u).filter(q => q !== c.w && dist(q, c.w) <= 2)[0]; if (q) { f.pega(u, q, 1.3); arde(f, u, q); } } }),
        TAL('Yesca', 'Chispa deja 1 de Quemado más.', 'flint-spark', { hech: { 'Chispa': s => ({ ...s, fx: [...s.fx, PON('quemado', 1, 2)] }) } }),
        TAL('Dos fuegos', 'Llamarada puede usarse 2 veces por turno.', 'double-dragon', { hech: { 'Llamarada': s => ({ ...s, pt: 2 }) } }),
      ],
      [ // 35: aguante
        TAL('Curtido al fuego', 'Un 12 % más de vida máxima y 3 % más de resistencia.', 'fire-shield', { stats(s) { s.hp *= 1.12; s.res += 3; } }),
        TAL('Humo espeso', 'Cortina de humo da además un 25 % de esquiva hasta el final de su próximo turno.', 'dust-cloud', { hech: { 'Cortina de humo': s => ({ ...s, fx: [...s.fx, B('eva', 25, 1, ME)] }) } }),
        TAL('Cauterizar', 'Combustión le cura un 1,5 % de su vida por cada acumulación que consume.', 'burning-dot', { inicio(f, u) { u.mem.cauteriza = 1; } }),
      ],
      [ // 60: movilidad y control
        TAL('Paso de brasa', 'Cortina de humo da 2 PM para ese turno.', 'fire-dash', { hech: { 'Cortina de humo': s => ({ ...s, fx: [...s.fx, B('pm', 2, 0, ME)] }) } }),
        TAL('Suelo de ceniza', 'Círculo ígneo quita además 2 PM a quien empiece en él.', 'flame-tunnel', { hech: { 'Círculo ígneo': s => ({ ...s, fx: [{ ...s.fx[0], fx: [...s.fx[0].fx, RPM(2)] }] }) } }),
        TAL('Onda de calor', 'Erupción empuja 2 casillas más y recarga 1 turno antes.', 'explosion-rays', { hech: { 'Erupción': s => ({ ...s, cd: 1, fx: [s.fx[0], PUSH(4)] }) } }),
      ],
      [ // 85: calor
        TAL('Horno encendido', 'Empieza cada combate con 4 de Calor.', 'furnace', { stats(s) { s.reci += 4; } }),
        TAL('Golpe de vapor', 'Cada vez que entra en ignición gana 3 PA para ese turno.', 'steam-blast', { turno(f, u) { if (u.mem.ignicion === f.round) f.pa(u, 3); } }),
        TAL('Caldera honda', 'Su Calor máximo sube a 10.', 'fire-bowl', { stats(s) { s.rec += 2; } }),
      ],
      [ // 110: combinación
        TAL('Reacción violenta', 'Combustión da 2 de Calor y adelanta 1 turno la recarga de Meteoro.', 'bright-explosion', { lanza(f, u, c) { if (c.sp.n === 'Combustión') { f.gana(u, 2); f.cd(u, 'Meteoro', 1); } } }),
        TAL('Aliento largo', 'Lengua de dragón alcanza 2 casillas más y deja 1 de Quemado más.', 'dragon-spiral', { hech: { 'Lengua de dragón': s => ({ ...s, a: ['l', 7], fx: [...s.fx, PON('quemado', 1, 2)] }) } }),
        TAL('Cráter', 'Donde cae Meteoro queda un corro de llamas durante 2 turnos.', 'meteor-impact', { lanza(f, u, c) { if (c.sp.n === 'Meteoro') f.zona(u, { z: 'glyph', x: c.x, y: c.y, n: 2, t: 2, sp: c.sp, fx: [D(u.el, 1.5), PON('quemado', 1, 2)] }); } }),
      ],
      [ // 170: maestría de cada senda
        { incendiario: TAL('Pirómano', 'Propagar reparte además 1 de Quemado extra a cada enemigo.', 'fire-silhouette', { inicio(f, u) { u.mem.piromano = 1; } }),
          magma: TAL('Obsidiana', 'El escudo de Coraza de magma es un 30 % mayor y recarga 1 turno antes.', 'crystal-growth', { hech: { 'Coraza de magma': s => ({ ...s, cd: 2, fx: s.fx.map(q => q.k === 'shield' ? { ...q, pv: q.pv * 1.3 } : q) }) } }),
          fenix: TAL('Nido de brasas', 'Pluma de fénix recarga 1 turno antes y levanta con un 40 % de vida.', 'nest-eggs', { hech: { 'Pluma de fénix': s => ({ ...s, cd: 2, fx: [s.fx[0], PON('pluma', 1, 3, { v: 40 })] }) } }) },
        { incendiario: TAL('Supernova', 'Sol en miniatura alcanza 1 casilla más.', 'barbed-sun', { hech: { 'Sol en miniatura': s => ({ ...s, a: ['c', 2] }) } }),
          magma: TAL('Tierra hirviente', 'Rugido del volcán alcanza 2 casillas más y deja 2 de Quemado.', 'earth-spit', { hech: { 'Rugido del volcán': s => ({ ...s, a: ['c', 5], fx: [s.fx[0], PON('quemado', 2, 2)] }) } }),
          fenix: TAL('Calor de hogar', 'Su Quemado cura además al segundo aliado más herido, la mitad.', 'fireplace', { inicio(f, u) { u.mem.hogar = 1; } }) },
        { incendiario: TAL('Fiebre', 'Avivar recarga 1 turno antes y da 2 de Calor más.', 'burning-eye', { hech: { 'Avivar': s => ({ ...s, cd: 3, gana: 5 }) } }),
          magma: TAL('Río de lava', 'Colada cura un 35 % más y puede gastar hasta 8 de Calor.', 'river', { hech: { 'Colada': s => ({ ...s, todo: 8, fx: [s.fx[0], { ...s.fx[1], recv: s.fx[1].recv * 1.35 }] }) } }),
          fenix: TAL('Hoguera sagrada', 'Ascuas de vida recarga 1 turno antes y deja 2 de Regeneración.', 'campfire', { hech: { 'Ascuas de vida': s => ({ ...s, cd: 1, fx: [s.fx[0], PON('regeneracion', 2, 3), s.fx[2]] }) } }) },
      ],
    ],
  });
}
