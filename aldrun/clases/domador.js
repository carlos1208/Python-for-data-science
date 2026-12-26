// Domador: pelea con su manada. Recurso: Vínculo (lo dan los mordiscos de las bestias; se gasta en órdenes y remates).
{
  const bestias = (f, u, r = 99) => f.units.filter(w => !w.dead && w.owner === u && w.mpm > 0 && dist(u, w) <= r); // las que andan: los tótems no cuentan
  const libre = (f, c) => DIRS.map(([x, y]) => ({ x: c.x + x, y: c.y + y })).filter(q => !f.solid(q.x, q.y) && !f.at(q.x, q.y));
  const muerde = (f, b, w, p) => { // la bestia salta junto a la presa y muerde
    if (w.dead || b.dead) return; if (dist(b, w) > 1) { const l = libre(f, w).sort((p, q) => dist(p, b) - dist(q, b)); if (l[0]) f.salta(b, l[0].x, l[0].y); }
    f.pega(b, w, p * (b.owner.mem.jauria || 1));
  };
  const BESTIA = { // todas las bestias comparten instinto
    dano: (f, b, c) => c.w && f.est(c.w, 'marca') ? 15 + (b.owner.mem.presa || 0) : 0,
    golpe(f, b, c) {
      const u = b.owner; if (b.mem.mordio !== f.round) { b.mem.mordio = f.round; f.gana(u, 1); }
      if (u.mem.colmillos) f.pon(b, c.w, 'sangrado', 1, 3); if (u.mem.lazo) f.heal(u, c.d * .2, u, { sec: 1 });
      if (u.esp === 'chaman') { const w = f.masHerido(b, 8); if (w) f.heal(w, c.d * (w === u ? .5 : 1), u, { sec: 1 }); }
    },
  };
  CLASE({
    id: 'domador', n: 'Domador', els: ['t', 'a'], col: '#a9713a', dif: 2,
    d: 'Nunca pelea solo. Llama a su manada, le señala la presa y convierte cada mordisco en una orden nueva.',
    rec: { n: 'Vínculo', max: 5, ico: 'paw-heart', c: '#ffc27a', val: .4, d: 'El primer mordisco de cada bestia en cada ronda da 1. Se gasta en darles órdenes y en los hechizos de tu senda.' },
    pas: { n: 'Uno de los suyos', ico: 'wolf-howl', d: 'Puede tener 3 bestias a la vez. Van a por el enemigo Marcado y le hacen un 15 % más de daño.', stats(s) { s.inv = Math.max(s.inv || 2, 3); }, invoca(f, u, c) { if (u.mem.robusta) c.w.hp = c.w.mhp = Math.round(c.w.mhp * 1.35); } },
    inv: {
      lobo: { n: 'Lobo', look: 'lobo', hp: .28, du: .23, pa: 6, pm: 5, sp: [S('Mordisco', 3, [1, 1], [D('t', 2.6)], { vfx: ['golpe', 'san', { clip: 'slice' }] })], pas: BESTIA },
      halcon: { n: 'Búho', look: 'halcon', hp: .2, du: .2, pa: 6, pm: 4, sp: [S('Picado', 4, [1, 6], [D('v', 3.4), PON('expuesto', 1, 2)], { vfx: ['tiro', 'v'] })], pas: BESTIA },
      oso: { n: 'Tricornio', look: 'oso', hp: .34, du: .2, pa: 6, pm: 4, s: 1.15, ame: 2, pla: 1, sp: [S('Cornada', 3, [1, 1], [D('t', 2.5), PUSH(1)], { pt: 1, vfx: ['golpe', 't'] }), S('Bramido', 3, [0, 0], [PON('provocado'), SHV(5, 1, ME)], { a: ['c', 2], cd: 4, vfx: ['nova', 't'] })], pas: BESTIA },
      totem: { n: 'Tótem de la luna', look: 'totem', hp: .38, du: .56, pa: 6, pm: 0, sp: [S('Luz de luna', 3, [0, 8], [H(2.3)], { nl: 1, pt: 2, vfx: ['cura', 'a'] })] },
      ancestral: { n: 'Bestia ancestral', look: 'ancestral', hp: .45, du: .32, pa: 8, pm: 5, s: 1.2, vida: 4, sp: [S('Aliento ancestral', 4, [1, 4], [D('t', 3.3)], { a: ['x', 1], vfx: ['tiro', 'f'] })], pas: BESTIA },
      espectro: { n: 'Lobo espectral', look: 'lobo', hp: .12, du: .27, pa: 6, pm: 6, vida: 2, sp: [S('Mordisco helado', 3, [1, 1], [D('t', 2.6)], { vfx: ['golpe', 'hie'] })], pas: BESTIA },
      ciervo: { n: 'Gran ciervo', look: '1_3', hp: .5, du: .55, pa: 6, pm: 3, s: 1.2, vida: 3, sp: [S('Claro del bosque', 6, [0, 0], [H(2.6), PON('regeneracion', 1, 2)], { a: ['c', 6], vfx: ['aura', 'vida'] })] },
      zorro: { n: 'Zorro', look: 'zorro', hp: .22, du: .2, pa: 6, pm: 5, sp: [S('Mordisco pillo', 3, [1, 1], [D('t', 2.4), RPA(1)], { pt: 1, vfx: ['golpe', 'f', { clip: 'slice' }] }), S('Zarpazo', 3, [1, 1], [D('t', 2.4)], { vfx: ['golpe', 'san', { clip: 'slice' }] })], pas: BESTIA },
      raptor: { n: 'Raptor', look: 'raptor', hp: .13, du: .26, pa: 6, pm: 6, vida: 2, sp: [S('Garra curva', 3, [1, 1], [D('t', 2.6), PON('sangrado', 1, 3)], { vfx: ['golpe', 'v', { clip: 'slice' }] })], pas: BESTIA },
      cria: { n: 'Tricornio joven', look: 'oso', hp: .18, du: .2, pa: 6, pm: 4, s: .92, ame: 2, pla: 1, vida: 3, sp: [S('Topetazo', 3, [1, 1], [D('t', 2.5)], { vfx: ['golpe', 't'] })], pas: BESTIA },
      abeja: { n: 'Abeja acorazada', look: 'abeja', hp: .3, du: .2, pa: 6, pm: 4, ame: 2, pla: 1, sp: [S('Aguijonazo', 3, [1, 1], [D('t', 2.4), PON('debilitado', 1, 2)], { pt: 1, vfx: ['golpe', 'luz', { clip: 'stab' }] }), S('Zumbido', 3, [0, 0], [PON('provocado'), SHV(5, 1, ME)], { a: ['c', 1], cd: 2, vfx: ['nova', 'luz'] })], pas: BESTIA },
      fatuo: { n: 'Fuego fatuo', look: 'fatuo', hp: .18, du: .42, pa: 6, pm: 4, vida: 3, sp: [S('Lumbre mansa', 3, [0, 6], [H(1.9)], { nl: 1, pt: 1, vfx: ['cura', 'a'] }), S('Chisporroteo', 3, [1, 5], [D('a', 1.8)], { vfx: ['tiro', 'hie'] })], pas: BESTIA },
    },
    sp: [
      S('Latigazo', 3, [1, 3], [D('*', 2.7), PON('marca', 1, 3)], { ico: 'whip', vfx: ['golpe', '*', { s: 1.2, clip: 'slice' }], d: 'Restalla y señala: la manada va a por quien lleva la marca.' }),
      S('Llamar al lobo', 3, [1, 2], [SUM('lobo')], { free: 1, cd: 3, vinv: 6, ico: 'wolf-head', vfx: ['invoca', 'v'], d: 'Rápido y con hambre. Muerde dos veces por turno.' }),
      S('Piedra de honda', 3, [2, 7], [D('*', 2.3, { con: 'marca', mas: 25 })], { pt: 2, ico: 'sling', vfx: ['tiro', '*', { obj: 'piedra' }], d: 'De lejos y al punto débil. Contra un Marcado pega bastante más.' }),
      S('¡Ataca!', 2, [1, 7], [PON('marca', 1, 3), FN((f, u, w) => { for (const b of bestias(f, u)) muerde(f, b, w, 3.6); }, { foe: 1, pega: 1, val: (f, u) => bestias(f, u).reduce((n, b) => n + 3.6 * b.du / (u.du * f.best(u)), 0) })], { gasta: 2, nl: 1, pt: 1, req: (f, u) => bestias(f, u).length > 0, ico: 'whistle', vfx: ['cadena', 'san', { clip: 'taunt' }], d: 'Una orden y todas tus bestias saltan sobre la presa a la vez.' }),
      S('Llamar al búho', 3, [1, 4], [SUM('halcon')], { free: 1, cd: 4, vinv: 5, ico: 'owl', vfx: ['invoca', 'v'], d: 'Pega desde lejos y deja Expuesta a la presa para el resto de la manada.' }),
      S('Estampida', 4, [1, 1], [D('*', 3), PUSH(2)], { a: ['l', 5], lin: 1, pt: 1, cd: 2, gana: 1, ico: 'hoof', vfx: ['linea', 't', { clip: 'cast' }], d: 'Tiembla el suelo y todo lo que hay delante sale rodando.' }),
      S('Carne fresca', 2, [0, 6], [H(2.8), B('dp', 15, 2), FN((f, u, w) => { if (w.owner === u) { f.cura(u, w, 2.8); f.mejora(u, w, 'dp', 15, 2); } }, { ally: 1, val: 0 })], { cd: 1, ico: 'meat', vfx: ['cura', 'san'], d: 'Cura a un aliado y le da fuerzas. Con una de tus bestias hace el doble.' }),
      S('Bestia ancestral', 5, [1, 2], [SUM('ancestral')], { free: 1, cd: 7, vinv: 12, ico: 'spiked-dragon-head', vfx: ['invoca', 'f', { clip: 'summon' }], d: 'Acude 4 turnos y escupe fuego. No es una mascota: es un favor.' }),
      S('Red de cuerda', 2, [1, 6], [D('*', 1.1), PON('marca', 1, 3), RPM(2)], { cd: 2, gana: 1, ico: 'fishing-net', vfx: ['tiro', 't', { obj: 'piedra', piso: 'raices' }], d: 'Lo enredas, lo señalas y la manada hace el resto.' }),
      S('Llamar al zorro', 3, [1, 3], [SUM('zorro')], { free: 1, cd: 4, vinv: 6, ico: 'fox-head', vfx: ['invoca', 'f'], d: 'Pequeño, listo y con las manos largas: cada mordisco le quita PA al enemigo.' }),
      S('Lanzada', 3, [1, 2], [D('*', 3, { con: 'marca', mas: 15 }), PON('expuesto', 1, 2)], { lin: 1, pt: 1, ico: 'spear-feather', vfx: ['golpe', '*', { clip: 'stab', s: 1.3 }], d: 'A media distancia y al costado. Abre el hueco por donde entrará la manada.' }),
      S('Instinto salvaje', 2, [0, 6], [B('crit', 16, 2), B('pa', 1, 1), QUITA('malos', 1)], { cd: 3, ico: 'fluffy-trefoil', vfx: ['aura', 'san', { clip: 'taunt' }], d: 'Que no piense: que huela, que salte y que muerda. Vale para personas y para bestias.' }),
      S('Manada cerrada', 3, [0, 0], [SH(3.4, 2), B('res', 8, 2)], { a: ['c', 3], cd: 3, gana: 1, ico: 'wolf-howl', vfx: ['escudo', 't', { clip: 'cheer' }], d: 'Lomo con lomo y los dientes hacia fuera. Nadie se queda atrás.' }),
      S('Raptores al acecho', 4, [1, 6], [PON('marca', 2, 3), FN((f, u, w) => { for (const l of [...libre(f, w), ...libre(f, u)].slice(0, 2)) f.summon(u, { id: 'raptor' }, l); }, { foe: 1, val: 8 })], { nl: 1, cd: 5, ico: 'velociraptor', vfx: ['invoca', 'v', { clip: 'summon' }], d: 'Dos raptores salen de la maleza junto a la presa y cazan 2 turnos. No cuentan para el límite de bestias.' }),
    ],
    esp: [
      {
        id: 'alfa', n: 'Alfa', rol: 'dano', el: 't', rep: { fue: 3, vit: 1 }, ico: 'fangs', tal: [2, 1, 0, 1, 0, 0],
        d: 'El primero de la manada. Marca una presa y no queda de ella ni el nombre.',
        juego: 'Llama al lobo y al búho en los dos primeros turnos. Marca a la presa con Latigazo y suelta «¡Ataca!» en cuanto tengas 2 de Vínculo. Con 4 o 5, Dentellada remata. Aullido, justo antes del turno en que quieras matar.',
        pas: { n: 'Líder de la manada', ico: 'wolverine-claws', d: 'Sus bestias pegan un 10 % más, y él hace un 3 % más de daño por cada bestia en pie.', invoca(f, u, c) { c.w.du *= 1.1; }, dano: (f, u) => 3 * bestias(f, u).length },
        cum: { n: 'Rey de la manada', ico: 'lion', d: 'Empieza el combate con un lobo a su lado y puede tener 1 bestia más.', stats(s) { s.inv = 4; }, inicio(f, u) { const l = libre(f, u)[0]; if (l) f.summon(u, { id: 'lobo' }, l); } },
        sp: [
          S('Aullido', 2, [0, 0], [B('dp', 16, 2), B('pm', 1, 2)], { a: ['c', 5], cd: 3, gana: 1, ico: 'love-howl', vfx: ['nova', 'san', { clip: 'taunt', carga: 0 }], d: 'Toda la manada, de dos y de cuatro patas, corre y muerde con más ganas.' }),
          S('Dentellada', 3, [1, 4], [D('*', 1.2, { rec: .52, con: 'marca', mas: 15 }), PON('sangrado', 1, 3)], { todo: 5, min: 2, pt: 1, ico: 'croc-jaws', vfx: ['golpe', 'san', { s: 1.6, clip: 'chop2' }], d: 'Remate: gasta todo el Vínculo en un bocado que no suelta.' }),
          S('Rastro de sangre', 3, [1, 6], [D('*', 1.4), PON('sangrado', 3, 3), PON('marca', 2, 3)], { cd: 3, gana: 1, ico: 'velociraptor-tracks', vfx: ['tiro', 'san', { obj: 'daga' }], d: 'Lo deja sangrando y marcado. Da igual adónde corra.' }),
          S('Cacería salvaje', 5, [1, 6], [PON('marca', 3, 3), FN((f, u, w) => { for (const l of [...libre(f, w), ...libre(f, u)].slice(0, 3)) f.summon(u, { id: 'espectro' }, l); }, { foe: 1, val: 9 })], { cd: 6, nl: 1, ico: 'moon-claws', vfx: ['invoca', 'hie', { clip: 'summon' }], d: 'Tres lobos espectrales rodean a la presa durante 2 turnos. No cuentan para el límite de bestias.' }),
          S('Garra y colmillo', 2, [1, 2], [D('*', 1.8), PON('sangrado', 1, 3)], { pt: 1, gana: 1, ico: 'claw-slashes', vfx: ['golpe', 'san', { clip: 'dual', s: .9 }], d: 'Como le enseñó el lobo: primero araña y luego muerde.' }),
          S('Rodear', 2, [1, 7], [D('*', .8), PON('expuesto', 1, 2), FN((f, u, w) => { for (const b of bestias(f, u)) muerde(f, b, w, 1.2); if (!w.dead) f.pon(u, w, 'enraizado'); }, { foe: 1, val: (f, u) => bestias(f, u).reduce((n, b) => n + 1.2 * b.du / (u.du * f.best(u)), .8) })], { gasta: 1, nl: 1, cd: 2, req: (f, u) => bestias(f, u).length > 0, ico: 'paw-print', vfx: ['cadena', 't', { clip: 'taunt' }], d: 'Las bestias le cierran el paso y lo tantean a dentelladas. No puede andar y no sabe a cuál mirar.' }),
          S('Presa fácil', 3, [1, 6], [D('*', 2.9, { con: 'marca', cada: 9 })], { cd: 1, gana: 1, ico: 'deer-track', vfx: ['tiro', '*', { obj: 'lanza' }], d: 'Ha dejado demasiadas huellas. Cada Marca hace más hondo el golpe.' }),
          S('Sed de caza', 2, [0, 0], [B('dp', 12, 2), B('robo', 8, 2)], { a: ['c', 6], cd: 4, gana: 1, ico: 'fangs', vfx: ['nova', 'san', { clip: 'taunt', carga: 0 }], d: 'El olor de la sangre los vuelve a todos un poco lobos: pegan más y beben de cada herida.' }),
          S('Salto del tigre', 4, [2, 6], [AL_LADO(), D('*', 4), PON('sangrado', 1, 3), PON('marca', 1, 3)], { nl: 1, cd: 3, gana: 1, salta: 1, ico: 'tiger-head', vfx: ['salto', 'san'], d: 'Nadie lo oye hasta que lo tiene encima.' }),
          S('Luna de sangre', 6, [0, 0], [B('dp', 15, 2), FN((f, u) => { for (const b of bestias(f, u)) for (let k = 0; k < 2 && !f.over; k++) { const w = f.enemigos(b).sort((p, q) => f.est(q, 'marca') * 4 - dist(q, b) - f.est(p, 'marca') * 4 + dist(p, b))[0]; if (w) muerde(f, b, w, 3); } }, { val: (f, u) => bestias(f, u).reduce((n, b) => n + 6 * b.du / (u.du * f.best(u)), 0) })], { a: ['c', 8], cd: 6, gana: 2, req: (f, u) => bestias(f, u).length > 0, ico: 'evil-moon', vfx: ['nova', 'san', { clip: 'summon', s: 1.5 }], d: 'Sale roja y enorme. Cada bestia muerde dos veces en el acto, y toda la manada queda enardecida.' }),
        ],
      },
      {
        id: 'manada', n: 'Guardián de la manada', rol: 'tanque', el: 't', rep: { vit: 1, fue: 1 }, ico: 'triceratops-head', tal: [0, 0, 2, 0, 1, 0],
        d: 'Él y su tricornio, hombro con hombro. Para llegar al grupo hay que pasar por encima de los dos.',
        juego: 'Llama al tricornio el primer turno: provoca por su cuenta y se lleva parte de tu daño si está a 3 casillas o menos. Rugido junta a los enemigos y Lomo de hierro gasta el Vínculo en un escudo para los dos.',
        pas: { n: 'Hombro con hombro', ico: 'shaking-hands', d: 'La bestia más sana a 3 casillas o menos se lleva un 12 % del daño que él reciba. El primer golpe que recibe cada ronda le da 1 de Vínculo.', turno(f, u) { u.mem.golpeado = 0; const b = bestias(f, u, 3).sort((p, q) => q.hp - p.hp)[0]; if (b) f.pon(b, u, 'protegido', 1, 1, { v: 12 }); }, herido(f, u) { if (!u.mem.golpeado) { u.mem.golpeado = 1; f.gana(u, 1); } } },
        cum: { n: 'Un solo corazón', ico: 'hearts', d: 'Una vez por combate, si fuera a caer, una de sus bestias muere en su lugar y él se levanta con un 14 % de vida.', salva(f, u) { if (u.mem.corazon) return; const b = bestias(f, u).sort((p, q) => p.hp - q.hp)[0]; if (!b) return; u.mem.corazon = 1; u.hp = 1; f.texto(u, 'Un solo corazón', '#ffc27a'); f.kill(b); f.heal(u, u.mhp * .14, null); } },
        sp: [
          S('Llamar al tricornio', 3, [1, 2], [SUM('oso')], { free: 1, cd: 4, vinv: 9, ico: 'triceratops-head', vfx: ['invoca', 't'], d: 'Una mole con tres cuernos. Embiste, provoca a los que tiene cerca y no se aparta.' }),
          S('Rugido', 2, [0, 0], [PON('provocado'), SHV(4, 1, ME)], { a: ['c', 3], cd: 2, gana: 1, ico: 'bear-face', vfx: ['nova', 't', { clip: 'taunt', carga: 0 }], d: 'Más fuerte que el de cualquier bestia. Todos los enemigos cercanos van a por ti.' }),
          S('Lomo de hierro', 2, [0, 0], [SHV(2.5, 2, { recv: .7, self: 1 }), FN((f, u, w, c) => { for (const b of bestias(f, u)) { f.shield(b, b.mhp * (.03 + .015 * c.gastado), 2, u); f.heal(b, b.mhp * .012 * c.gastado, u, { sec: 1 }); } }, { val: (f, u) => bestias(f, u).length * .5 })], { todo: 5, min: 1, cd: 2, ico: 'animal-hide', vfx: ['escudo', 't', { clip: 'block' }], d: 'Gasta el Vínculo en endurecer tu piel y la de tus bestias, y les cura las heridas.' }),
          S('Cuernos por delante', 5, [0, 0], [D('*', 2, { pv: 2.4 }), PON('enraizado'), PON('debilitado', 2, 2), FN((f, u, w, c) => { const l = f.enemigos(u, 3); if (l.length) for (const b of bestias(f, u)) muerde(f, b, l[f.rnd() * l.length | 0], 2.6); }, { val: (f, u) => bestias(f, u).length * .9 })], { a: ['c', 3], cd: 5, ico: 'bull-horns', vfx: ['nova', 't', { clip: 'chop2', sac: .9 }], d: 'Todos a la vez. Los enemigos quedan clavados en el sitio y cada bestia embiste a uno.' }),
          S('Pisotón', 3, [0, 0], [D('*', 1.5, { pv: 1.7 }), PON('provocado'), PON('helado', 1, 1)], { a: ['c', 1], cd: 1, gana: 1, ico: 'boot-stomp', vfx: ['nova', 't', { clip: 'chop2', s: .8 }], d: 'Los que están pegados a ti lo notan en las rodillas.' }),
          S('Testuz', 2, [1, 6], [SH(3.8, 2), PON('protegido', 1, 1, { v: 35 })], { cd: 2, gana: 1, ico: 'bull', vfx: ['escudo', 't'], d: 'Pones la frente por un compañero: recibe un escudo y tú te llevas parte de sus golpes.' }),
          S('Llamar a la abeja', 3, [1, 3], [SUM('abeja')], { free: 1, cd: 5, vinv: 7, ico: 'bee', vfx: ['invoca', 'luz'], d: 'Una abeja acorazada del tamaño de un perro. Se planta delante y pica a quien pase.' }),
          S('Embestida pareja', 3, [2, 6], [AL_LADO(), D('*', 1.5, { pv: 2.2 }), PON('debilitado', 1, 2), FN((f, u, w) => { const b = bestias(f, u).sort((p, q) => q.hp - p.hp)[0]; if (b) muerde(f, b, w, 1.8); }, { foe: 1, val: (f, u) => bestias(f, u).length ? .7 : 0 })], { nl: 1, cd: 2, gana: 1, salta: 1, ico: 'charging-bull', vfx: ['salto', 't'], d: 'Tú por un lado y tu bestia más fuerte por el otro.' }),
          S('Sangre de la manada', 3, [0, 0], [HV(7, ME), QUITA('malos', 1, ME), FN((f, u) => { for (const b of bestias(f, u)) f.heal(b, b.mhp * .25, u, { sec: 1 }); }, { val: (f, u) => bestias(f, u).filter(b => b.hp < b.mhp * .7).length })], { cd: 3, val: (f, u) => u.hp < u.mhp * .7 ? .8 : -2.5, ico: 'paw-heart', vfx: ['cura', 'vida', { clip: 'cheer' }], d: 'Lo que cura a uno cura a todos: tú y tus bestias recuperáis vida.' }),
          S('Estirpe de gigantes', 6, [0, 0], [D('*', 1.8, { pv: 2.2 }), PON('provocado'), SHV(10, 2, ME), FN((f, u) => { for (const l of libre(f, u).slice(0, 2)) f.summon(u, { id: 'cria' }, l); }, { val: 5 })], { a: ['c', 3], cd: 6, ico: 'mammoth', vfx: ['nova', 't', { clip: 'summon', s: 1.5, sac: 1 }], d: 'Tiembla el suelo y llegan dos tricornios más, 3 turnos, a ponerse delante. No cuentan para el límite.' }),
        ],
      },
      {
        id: 'chaman', n: 'Chamán', rol: 'sanador', el: 'a', elc: 'a', rep: { sue: 3, vit: 1 }, ico: 'totem-mask', tal: [1, 0, 1, 2, 1, 1],
        d: 'Habla con los espíritus del bosque. Mientras la manada muerde, sus heridas y las del grupo se cierran.',
        juego: 'Planta el Tótem el primer turno y llama al lobo: cada mordisco cura al aliado más herido. Gasta el Vínculo en Luz ancestral cuando alguien esté mal. Canto de los ancestros cura al grupo entero si está junto.',
        pas: { n: 'Espíritu de la manada', ico: 'spark-spirit', d: 'Cada golpe de sus bestias cura al aliado más herido a 8 casillas por el mismo daño que haya hecho. Sus propios golpes, por un 40 %. Si el más herido es él, la mitad.', golpe(f, u, c) { const w = f.masHerido(u, 8); if (w) f.heal(w, c.d * (w === u ? .2 : .4), u, { sec: 1 }); } },
        cum: { n: 'Luna llena', ico: 'moon-bats', d: 'Cada 3 rondas sale la luna llena: todos los aliados recuperan un 9 % de la vida máxima del chamán y él gana 2 de Vínculo.', turno(f, u) { if (f.round % 3) return; f.texto(u, 'Luna llena', '#bfe8ff'); f.gana(u, 2); for (const w of f.aliados(u)) f.heal(w, u.mhp * .09, u, { sec: 1 }); } },
        sp: [
          S('Tótem de la luna', 3, [1, 4], [SUM('totem')], { free: 1, cd: 4, vinv: 8, ico: 'totem', vfx: ['invoca', 'a'], d: 'Madera tallada que cura dos veces por turno a quien más lo necesite.' }),
          S('Luz ancestral', 3, [0, 6], [H(3.3, { rec: .66 })], { todo: 4, min: 0, pt: 2, ico: 'moon', vfx: ['cura', 'a'], d: 'La luna baja sobre un aliado. Gasta hasta 4 de Vínculo para que brille más.' }),
          S('Canto de los ancestros', 4, [0, 5], [H(2.3), PON('regeneracion', 1, 3), QUITA('malos', 1)], { a: ['c', 2], nl: 1, cd: 2, ico: 'drum', vfx: ['cielo', 'a', { n: 7 }], d: 'Un canto antiguo que cierra heridas y espanta maldiciones.' }),
          S('Gran ciervo', 6, [1, 3], [SUM('ciervo'), FN((f, u) => { for (const w of f.aliados(u, 8)) f.cura(u, w, 2.4); }, { val: (f, u) => f.aliados(u, 8).filter(w => w.hp < w.mhp * .7).length * 1.6 })], { free: 1, cd: 6, vinv: 10, ico: 'deer', vfx: ['invoca', 'vida', { clip: 'summon' }], d: 'El espíritu del bosque acude 3 turnos y cura a todo el grupo solo con estar.' }),
          S('Agua de manantial', 2, [0, 7], [H(1.9), QUITA('malos', 1)], { cd: 1, gana: 1, ico: 'waterfall', vfx: ['cura', 'a'], d: 'Fría y limpia. Se lleva un mal y algo de dolor.' }),
          S('Fuego fatuo', 3, [1, 4], [SUM('fatuo')], { free: 1, cd: 4, vinv: 7, ico: 'spark-spirit', vfx: ['invoca', 'a'], d: 'Una lucecita que flota 3 turnos entre los tuyos: cura a uno y chamusca a quien se acerque.' }),
          S('Espíritu guardián', 2, [0, 6], [SH(3.4, 2), B('res', 10, 2)], { cd: 2, gana: 1, ico: 'totem-head', vfx: ['escudo', 'a'], d: 'Algo antiguo se pone delante de un aliado. No se ve, pero los golpes lo notan.' }),
          S('Lluvia de la selva', 4, [0, 6], [H(2.3), D('*', 1.8), PON('empapado', 1, 2)], { a: ['c', 2], nl: 1, cd: 2, gana: 1, ico: 'heavy-rain', vfx: ['cielo', 'a', { n: 14 }], d: 'Cálida para los tuyos y pesada para los demás, que quedan Empapados.' }),
          S('Trance', 1, [0, 0], [GANA(3), B('cur', 25, 2, ME)], { cd: 4, val: (f, u) => u.rec < 3 && f.aliados(u).some(w => !w.owner && w.hp < w.mhp * .75) ? .8 : -2, ico: 'meditation', vfx: ['aura', 'a', { clip: 'summon' }], d: 'Los ojos en blanco y los pies en otro sitio. Ganas 3 de Vínculo y curas mejor 2 turnos.' }),
          S('Danza de los espíritus', 6, [0, 0], [H(4), PON('regeneracion', 2, 3), FN((f, u) => { for (const b of bestias(f, u)) { const w = f.enemigos(b).sort((p, q) => dist(p, b) - dist(q, b))[0]; if (w) muerde(f, b, w, 2.4); } }, { val: (f, u) => bestias(f, u).length * .6 })], { a: ['c', 7], cd: 6, val: (f, u) => { const n = f.aliados(u, 7).filter(w => !w.owner && w.hp < w.mhp * .65).length; return n > 1 ? 6 : n ? 1 : -6; }, ico: 'three-friends', vfx: ['cura', 'a', { clip: 'summon', gran: 1.5 }], d: 'Los vivos y los que ya no están bailan juntos: el grupo se cura y las bestias muerden con el ritmo.' }),
        ],
      },
    ],
    tal: [
      [ // 15: técnica
        TAL('Látigo largo', 'Latigazo alcanza 2 casillas más y deja 2 marcas.', 'whiplash', { hech: { 'Latigazo': s => ({ ...s, r: [1, 5], fx: [s.fx[0], PON('marca', 2, 3)] }) } }),
        TAL('Honda certera', 'Piedra de honda deja 1 de Debilitado.', 'stone-pile', { hech: { 'Piedra de honda': s => ({ ...s, fx: [...s.fx, PON('debilitado', 1, 2)] }) } }),
        TAL('Colmillos afilados', 'Los golpes de sus bestias dejan 1 de Sangrado.', 'bestial-fangs', { inicio(f, u) { u.mem.colmillos = 1; } }),
      ],
      [ // 35: aguante
        TAL('Cuero de bestia', 'Un 12 % más de vida máxima y 3 % más de resistencia.', 'leather-armor', { stats(s) { s.hp *= 1.12; s.res += 3; } }),
        TAL('Lazo de sangre', 'Los golpes de sus bestias lo curan por un 20 % del daño.', 'bleeding-heart', { inicio(f, u) { u.mem.lazo = 1; } }),
        TAL('Manada robusta', 'Sus bestias tienen un 35 % más de vida.', 'bear-head', { inicio(f, u) { u.mem.robusta = 1; } }),
      ],
      [ // 60: movilidad y control
        TAL('Paso de cazador', '1 PM más, siempre.', 'paw-print', { stats(s) { s.pm += 1; } }),
        TAL('Lazo corredizo', 'Latigazo quita además 1 PM y 1 PA.', 'lasso', { hech: { 'Latigazo': s => ({ ...s, pt: 2, fx: [...s.fx, RPM(1), RPA(1)] }) } }),
        TAL('Suelo que tiembla', 'Estampida enraíza a quien alcanza y recarga 1 turno antes.', 'cracked-disc', { hech: { 'Estampida': s => ({ ...s, cd: 1, fx: [...s.fx, PON('enraizado')] }) } }),
      ],
      [ // 85: vínculo
        TAL('Amigo fiel', 'Empieza cada combate con 3 de Vínculo.', 'sitting-dog', { stats(s) { s.reci += 3; } }),
        TAL('Llamada veloz', 'Llamar a una bestia o plantar un tótem cuesta 1 PA menos.', 'hunting-horn', { coste: (f, u, c) => c.sp.fx.some(q => q.k === 'sum') ? -1 : 0 }),
        TAL('Vínculo hondo', 'Su Vínculo máximo sube en 2 y cada bestia que llama le da 1.', 'paw-front', { stats(s) { s.rec += 2; }, invoca(f, u) { f.gana(u, 1); } }),
      ],
      [ // 110: combinación
        TAL('Presa fácil', 'Sus bestias hacen otro 20 % más de daño a los Marcados.', 'hunter-eyes', { inicio(f, u) { u.mem.presa = 20; } }),
        TAL('Carne para todos', 'Carne fresca alcanza también a los aliados a 2 casillas del objetivo.', 'chicken-leg', { hech: { 'Carne fresca': s => ({ ...s, a: ['c', 2] }) } }),
        TAL('Orden de caza', '«¡Ataca!» adelanta 1 turno la recarga de Estampida y de las llamadas.', 'direction-signs', { lanza(f, u, c) { if (c.sp.n !== '¡Ataca!') return; for (const s of u.spells) if (s.n === 'Estampida' || s.fx.some(q => q.k === 'sum')) f.cd(u, s.n, 1); } }),
      ],
      [ // 170: maestría de cada senda
        { alfa: TAL('Jauría', 'Con «¡Ataca!» sus bestias muerden un 40 % más fuerte.', 'triple-claws', { inicio(f, u) { u.mem.jauria = 1.4; } }),
          manada: TAL('Piel de tres cuernos', 'Lomo de hierro da un 35 % más de escudo.', 'armor-upgrade', { hech: { 'Lomo de hierro': s => ({ ...s, fx: [SHV(3.4, 2, { recv: .95, self: 1 }), s.fx[1]] }) } }),
          chaman: TAL('Tótem mayor', 'Tótem de la luna recarga 2 turnos antes y al plantarlo cura a todo el grupo.', 'totem-head', { hech: { 'Tótem de la luna': s => ({ ...s, cd: 2 }) }, lanza(f, u, c) { if (c.sp.n === 'Tótem de la luna') for (const w of f.aliados(u, 8)) f.cura(u, w, 1.4); } }) },
        { alfa: TAL('Hambre', 'Dentellada devuelve 2 de Vínculo si mata a la presa.', 'neck-bite', { mata(f, u) { if (f.cur === u) f.gana(u, 2); } }),
          manada: TAL('Bramido lejano', 'Rugido alcanza 2 casillas más y da el doble de escudo.', 'mighty-horn', { hech: { 'Rugido': s => ({ ...s, a: ['c', 5], fx: [s.fx[0], SHV(8, 1, ME)] }) } }),
          chaman: TAL('Luna creciente', 'Luz ancestral cura un 25 % más y salta la mitad al segundo aliado más herido.', 'moon-orbit', { hech: { 'Luz ancestral': s => ({ ...s, fx: [H(4.1, { rec: .82 }), FN((f, u, w, c) => { const q = f.aliados(u, 8).filter(a => a !== w && a.hp < a.mhp).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (q) f.cura(u, q, 1.9 + .4 * c.gastado); }, { ally: 1, val: 0 })] }) } }) },
        { alfa: TAL('Luna de caza', 'Cacería salvaje recarga 2 turnos antes.', 'falcon-moon', { hech: { 'Cacería salvaje': s => ({ ...s, cd: 4 }) } }),
          manada: TAL('Cicatrices', 'Un 6 % menos de daño recibido por cada bestia a 3 casillas o menos.', 'claw-slashes', { recibe: (f, u) => 6 * bestias(f, u, 3).length }),
          chaman: TAL('Voces del bosque', 'Canto de los ancestros alcanza a todo el grupo y recarga 1 turno antes.', 'forest', { hech: { 'Canto de los ancestros': s => ({ ...s, a: ['c', 4], cd: 1 }) } }) },
      ],
    ],
  });
}
