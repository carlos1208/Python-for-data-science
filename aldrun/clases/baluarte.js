// Baluarte: caballero de la montaña. Recurso: Honor (se gana golpeando y parando, se gasta en remates y protección).
CLASE({
  id: 'baluarte', n: 'Baluarte', els: ['t', 'f'], col: '#c9503c', dif: 1,
  d: 'Caballero de escudo y acero. Para golpes, gana Honor con cada parada y lo gasta en proteger, curar o rematar.',
  rec: { n: 'Honor', max: 5, ico: 'laurel-crown', c: '#ffcf4d', val: .4, d: 'Se gana al golpear con el escudo y cuando tus escudos paran un ataque. Lo gastan tus mejores hechizos.' },
  pas: {
    n: 'Escudo en alto', ico: 'shield-reflect', d: 'Al empezar su turno gana un escudo del 3 % de su vida. La primera vez que un escudo suyo para un golpe en cada ronda, gana 1 de Honor.',
    turno(f, u) { u.mem.paro = 0; f.shield(u, u.mhp * .03, 1, u); },
    herido(f, u, c) { if (c.abs > 0 && !u.mem.paro) { u.mem.paro = 1; f.gana(u, 1); } },
  },
  sp: [
    S('Golpe de escudo', 3, [1, 1], [D('*', 3.3)], { gana: 1, ico: 'shield-bash', vfx: ['golpe', '*', { clip: 'block', k: .3, s: 1.1 }], d: 'Tu golpe de siempre: barato y da Honor.' }),
    S('Tajo de montaña', 4, [1, 2], [D('*', 4.3, { con: 'expuesto', cada: 10 })], { lin: 1, pt: 2, ico: 'broadsword', vfx: ['golpe', '*', { s: 1.5 }], d: 'Cuanto más Expuesto esté el objetivo, más hondo corta.' }),
    S('Muralla', 2, [0, 0], [SHV(8, 2, ME)], { cd: 3, ico: 'stone-wall', vfx: ['escudo', 't', { muro: 1, clip: 'block' }], d: 'Escudo grande. Cada golpe que pare te acerca al siguiente remate.' }),
    S('Embestida', 3, [1, 1], [D('*', 2.4), PON('expuesto', 2, 2), PUSH(3)], { pt: 1, ico: 'shield-impact', vfx: ['golpe', '*', { s: 1.35, clip: 'chop' }], d: 'Abre la guardia del enemigo y lo lanza lejos. Contra un muro duele más.' }),
    S('Cadena del guardián', 3, [2, 6], [D('*', 1.8), PULL(5), PON('provocado')], { lin: 1, pt: 1, cd: 2, ico: 'crossed-chains', vfx: ['cadena', 'luz'], d: 'Trae al enemigo a tus pies y lo obliga a pelear contigo.' }),
    S('Estandarte', 3, [0, 0], [SH(4.5, 2), B('dp', 15, 2)], { a: ['c', 3], cd: 4, ico: 'rally-the-troops', vfx: ['aura', 'luz', { obj: 'estandarte', clip: 'cheer' }], d: 'Todos los que luchen a su lado pegan más y aguantan mejor.' }),
    S('Salto de titán', 4, [1, 5], [TP, D('*', 2.9), PON('expuesto', 1, 2)], { a: ['c', 1], free: 1, nl: 1, cd: 3, ico: 'jump-across', vfx: ['salto', 't'], d: 'Cae en mitad de la pelea y deja a todos con la guardia abierta.' }),
    S('Voluntad de hierro', 2, [0, 0], [QUITA('malos', 3, ME), B('res', 18, 2, ME)], { cd: 5, gana: 2, ico: 'iron-mask', vfx: ['aura', 'luz', { clip: 'taunt' }], d: 'Se sacude lo malo de encima y vuelve a plantarse.' }),
  ],
  esp: [
    {
      id: 'guardian', n: 'Guardián', rol: 'tanque', el: 't', rep: { vit: 1, fue: 1 }, ico: 'guarded-tower', tal: [2, 0, 0, 2, 2, 0],
      d: 'El muro del grupo. Provoca, se lleva los golpes de los demás y convierte su propia vida en daño.',
      juego: 'Entra el primero y provoca con el Grito. Mantén Muralla para ganar Honor sin gastar nada y suéltalo en Represalia, que pega según tu vida máxima. Quédate cerca de los tuyos: a 2 casillas te llevas parte de su daño.',
      pas: {
        n: 'Muro viviente', ico: 'rosa-shield', d: 'Al empezar su turno protege a los aliados a 2 casillas o menos: un 25 % del daño que reciban se lo lleva él. Cada punto de Honor que gana le cura un 1 % de su vida.',
        turno(f, u) { for (const w of f.aliados(u, 2)) if (w !== u) f.pon(u, w, 'protegido', 1, 1, { v: 25 }); },
        gano(f, u, c) { f.heal(u, u.mhp * .01 * c.n, u, { sec: 1 }); },
      },
      cum: {
        n: 'Último bastión', ico: 'mountaintop', d: 'Una vez por combate, el golpe que iba a matarlo lo deja en pie con un 15 % de vida, un escudo y el Honor lleno.',
        salva(f, u) { if (u.mem.bastion) return; u.mem.bastion = 1; u.hp = 1; f.texto(u, '¡Último bastión!'); f.heal(u, u.mhp * .15, null); f.shield(u, u.mhp * .06, 2, u); f.gana(u, 9); },
      },
      sp: [
        S('Grito de guerra', 2, [0, 0], [PON('provocado'), PON('debilitado', 1, 2)], { a: ['c', 3], cd: 2, gana: 1, ico: 'shouting', vfx: ['nova', 'luz', { clip: 'taunt', carga: 0 }], d: 'Todos los enemigos cercanos van a por ti, y además pegan peor.' }),
        S('Represalia', 3, [1, 1], [D('*', 1.8, { pv: 4.2 }), SHV(2.5, 1, ME)], { gasta: 2, pt: 2, val: (f, u) => u.rec >= 4 ? 1.5 : 0, ico: 'shield-echoes', vfx: ['golpe', 'luz', { s: 1.5, clip: 'chop2' }], d: 'Devuelve el golpe con todo su peso: pega según tu vida máxima.' }),
        S('Terremoto', 4, [0, 0], [D('*', 3), PON('helado', 1, 1), FN((f, u, w) => { if (f.est(w, 'provocado')) f.pon(u, w, 'enraizado'); }, { foe: 1, val: (f, u, w) => f.est(w, 'provocado') ? .6 : 0 })], { a: ['c', 2], cd: 2, ico: 'earth-crack', vfx: ['nova', 't', { clip: 'chop2', sac: .9 }], d: 'Sacude el suelo. Los enemigos provocados quedan enraizados.' }),
        S('Fortaleza', 5, [0, 0], [SHV(16, 2), B('firme', 1, 2), B('res', 12, 2)], { a: ['c', 3], cd: 6, val: (f, u) => f.enemigos(u, 3).length > 1 ? 3 : 0, ico: 'white-tower', vfx: ['escudo', 't', { muro: 1, clip: 'summon' }], d: 'Levanta una fortaleza para todo el grupo: nadie los mueve y los golpes rebotan.' }),
      ],
    },
    {
      id: 'templario', n: 'Templario', rol: 'sanador', el: 'f', rep: { int: 4, vit: 1 }, ico: 'holy-symbol', tal: [1, 0, 0, 1, 1, 0],
      d: 'Cura peleando. Cada golpe suyo sana al aliado más herido, y el Honor se convierte en luz.',
      juego: 'No te quedes atrás: cada golpe cura. Junta Honor con el Golpe de escudo y descárgalo en Luz guardiana cuando alguien esté mal. Consagración en el centro de la pelea cura a los tuyos y quema al resto.',
      pas: {
        n: 'Luz de la fe', ico: 'sunbeams', d: 'Cada golpe suyo cura al aliado más herido a 6 casillas o menos por un 80 % del daño hecho.',
        golpe(f, u, c) { const w = f.masHerido(u, 6); if (w) f.heal(w, (c.d + c.abs) * .8, u, { sec: 1 }); },
      },
      cum: {
        n: 'Llama eterna', ico: 'eternal-love', d: 'La mitad de las curas que sobran se convierte en un escudo de 2 turnos.',
        curado(f, u, c) { if (c.sobra > 0 && c.w) f.shield(c.w, c.sobra * .5, 2); },
      },
      sp: [
        S('Luz guardiana', 3, [0, 6], [H(4.6, { rec: 1.1 })], { todo: 5, min: 1, pt: 2, ico: 'hand-of-god', vfx: ['cura', 'luz'], d: 'Gasta todo tu Honor: cada punto hace la cura mucho mayor.' }),
        S('Consagración', 3, [0, 4], [ZONE('glyph', 2, 3, [H(2), D('*', 1.5)])], { nl: 1, cd: 3, ico: 'sun-radiations', vfx: ['zona', 'luz'], d: 'Tierra sagrada: cura a quien empiece ahí su turno si es de los tuyos, y quema a los demás.' }),
        S('Escudo de fe', 2, [0, 6], [SH(3.6, 2), PON('regeneracion', 2, 3)], { cd: 2, gana: 1, ico: 'healing-shield', vfx: ['escudo', 'luz'], d: 'Escudo ahora y vida poco a poco después.' }),
        S('Milagro', 6, [0, 0], [H(6.5), QUITA('malos', 3), SH(4, 2)], { a: ['c', 6], cd: 5, val: (f, u) => { const n = f.aliados(u, 6).filter(w => !w.owner && w.hp < w.mhp * .6).length; return n > 1 ? 9 : n ? 4 : -4; }, ico: 'angel-wings', vfx: ['cura', 'luz', { clip: 'summon' }], d: 'Cura a todo el grupo, lo limpia de males y lo cubre de luz.' }),
      ],
    },
    {
      id: 'campeon', n: 'Campeón', rol: 'dano', cerca: 1, el: 't', rep: { fue: 3, vit: 1 }, ico: 'crowned-skull', tal: [0, 0, 1, 2, 0, 1],
      d: 'Guarda el Honor para el momento justo. Abre la guardia del rival y lo parte de un solo remate.',
      juego: 'Embestida u Ola de piedra dejan Expuesto al enemigo; el Golpe de escudo llena el Honor. Con 4 o 5 puntos, Juicio lo gasta todo y consume Expuesto. Guarda Ira justa para enlazar dos Juicios seguidos.',
      pas: {
        n: 'Orgullo del campeón', ico: 'champions', d: 'Hace un 5 % más de daño por cada punto de Honor que tenga guardado.',
        dano: (f, u, c) => 5 * Math.max(u.rec, c.gastado || 0),
      },
      cum: {
        n: 'Verdugo', ico: 'executioner-hood', d: 'Al matar a un enemigo recupera 3 de Honor y 3 PA (una vez por turno).',
        turno(f, u) { u.mem.verdugo = 0; }, mata(f, u) { if (u.mem.verdugo) return; u.mem.verdugo = 1; f.gana(u, 3); if (f.cur === u) f.pa(u, 3); f.texto(u, 'Verdugo'); },
      },
      sp: [
        S('Juicio', 4, [1, 1], [D('*', 2.4, { rec: .9, con: 'expuesto', cada: 9, come: 1 })], { todo: 5, min: 2, pt: 1, ico: 'gavel', vfx: ['golpe', 'luz', { s: 1.7, clip: 'chop2', k: .5 }], d: 'El remate: gasta todo el Honor y se come el Expuesto del objetivo.' }),
        S('Ola de piedra', 3, [1, 1], [D('*', 2.6), PON('expuesto', 1, 2)], { a: ['l', 4], lin: 1, pt: 1, gana: 1, ico: 'stone-spear', vfx: ['linea', 't', { clip: 'chop' }], d: 'Una grieta que corre por el suelo y desarma a todos los que pilla.' }),
        S('Ira justa', 2, [0, 0], [B('dp', 25, 2, ME), B('crit', 15, 2, ME)], { gana: 3, cd: 4, ico: 'fire-dash', vfx: ['aura', 'f', { clip: 'taunt', ti: 3 }], d: 'Honor de golpe y dos turnos de furia: el momento de rematar.' }),
        S('Juicio de la montaña', 6, [1, 4], [D('*', 8.5, { rem: [35, 40] }), PON('aturdido')], { a: ['x', 1], cd: 4, ico: 'mountain-road', vfx: ['cielo', 't', { obj: 'espadon', gira: 0, gran: 1.6 }], d: 'La montaña entera cae del cielo y deja aturdido a quien sobreviva.' }),
      ],
    },
  ],
  tal: [
    [ // 15: técnica
      TAL('Escudo dentado', 'Golpe de escudo deja además 1 de Sangrado.', 'spiked-shield', { hech: { 'Golpe de escudo': s => ({ ...s, fx: [...s.fx, PON('sangrado', 1, 3)] }) } }),
      TAL('Luz en el acero', 'Golpe de escudo cura un 30 % del daño que hace.', 'shining-sword', { hech: { 'Golpe de escudo': s => ({ ...s, fx: s.fx.map(f => f.k === 'dmg' ? { ...f, ls: .3 } : f) }) } }),
      TAL('Paso al frente', 'Embestida cuesta 1 PA menos y da 1 de Honor.', 'charging-bull', { hech: { 'Embestida': s => ({ ...s, ap: 2, gana: 1 }) } }),
    ],
    [ // 35: aguante
      TAL('Piel de roca', 'Un 10 % más de vida máxima y 3 % más de resistencia.', 'stone-pile', { stats(s) { s.hp *= 1.1; s.res += 3; } }),
      TAL('Segundo aliento', 'Si empieza su turno con menos del 35 % de vida, se cura un 14 %. Cada 3 turnos.', 'heart-beats', { turno(f, u) { if (u.hp < u.mhp * .35 && !(u.mem.alientoEn > f.round)) { u.mem.alientoEn = f.round + 3; f.heal(u, u.mhp * .14, u, { sec: 1 }); f.texto(u, 'Segundo aliento'); } } }),
      TAL('Muralla de púas', 'Mientras dure Muralla, devuelve un 25 % del daño que reciba.', 'spiked-wall', { hech: { 'Muralla': s => ({ ...s, fx: [...s.fx, B('esp', 25, 2, ME)] }) } }),
    ],
    [ // 60: movilidad y control
      TAL('Paso firme', 'Mientras tenga un escudo al empezar su turno, nadie puede placarlo, empujarlo ni atraerlo.', 'boot-stomp', { turno(f, u) { if (f.sum(u, 'sh') > 0) f.mejora(u, u, 'firme', 1, 1); } }),
      TAL('Titán alado', 'Salto de titán llega 2 casillas más lejos y recarga 1 turno antes.', 'feathered-wing', { hech: { 'Salto de titán': s => ({ ...s, r: [1, 7], cd: 2 }) } }),
      TAL('Eslabones de plomo', 'Cadena del guardián deja Helado 2 al enemigo y cuesta 1 PA menos.', 'manacles', { hech: { 'Cadena del guardián': s => ({ ...s, ap: 2, fx: [...s.fx, PON('helado', 2, 1)] }) } }),
    ],
    [ // 85: honor
      TAL('Linaje', 'Empieza cada combate con 3 de Honor.', 'family-tree', { stats(s) { s.reci += 3; } }),
      TAL('Juramento', 'Su Honor máximo sube a 7.', 'scroll-unfurled', { stats(s) { s.rec += 2; } }),
      TAL('Honra devuelta', 'Al gastar 2 o más de Honor de una vez, recupera 1 PA. Una vez por turno.', 'medal', { turno(f, u) { u.mem.honra = 0; }, lanza(f, u, c) { if (c.gastado >= 2 && !u.mem.honra) { u.mem.honra = 1; f.pa(u, 1); } } }),
    ],
    [ // 110: combinación
      TAL('Brecha', 'Tajo de montaña da 1 de Honor si el objetivo está Expuesto, y pega un 10 % más.', 'cracked-disc', { hech: { 'Tajo de montaña': s => ({ ...s, fx: [{ ...s.fx[0], p: s.fx[0].p * 1.1 }] }) }, golpe(f, u, c) { if (c.sp && c.sp.n === 'Tajo de montaña' && f.est(c.w, 'expuesto')) f.gana(u, 1); } }),
      TAL('Bandera sagrada', 'Estandarte deja además 2 de Regeneración y recarga 1 turno antes.', 'flying-flag', { hech: { 'Estandarte': s => ({ ...s, cd: 3, fx: [...s.fx, PON('regeneracion', 2, 3)] }) } }),
      TAL('Contragolpe', 'Cuando un escudo suyo para un golpe cuerpo a cuerpo, contesta con otro. Hasta 2 por ronda.', 'sword-clash', { turno(f, u) { u.mem.contra = 0; }, herido(f, u, c) { if (c.abs > 0 && c.src && !c.src.dead && dist(u, c.src) === 1 && (u.mem.contra || 0) < 2) { u.mem.contra = (u.mem.contra || 0) + 1; f.pega(u, c.src, 1.3); } } }),
    ],
    [ // 170: maestría de cada senda
      { guardian: TAL('Coloso', 'Represalia usa un 25 % más de tu vida máxima y su escudo dura 1 turno más.', 'giant', { hech: { 'Represalia': s => ({ ...s, fx: [{ ...s.fx[0], pv: s.fx[0].pv * 1.25 }, { ...s.fx[1], t: 2 }] }) } }),
        templario: TAL('Manos de luz', 'Luz guardiana cura además un 40 % a otro aliado herido a 4 casillas o menos.', 'healing', { curado(f, u, c) { if (c.sp && c.sp.n === 'Luz guardiana') { const w = f.aliados(c.w, 4).filter(w => w !== c.w && w.hp < w.mhp).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (w) f.heal(w, (c.v + c.sobra) * .4, u, { sec: 1 }); } } }),
        campeon: TAL('Doble sentencia', 'Juicio puede lanzarse 2 veces por turno.', 'crossed-swords', { hech: { 'Juicio': s => ({ ...s, pt: 2 }) } }) },
      { guardian: TAL('Voz de trueno', 'Grito de guerra alcanza 2 casillas más y da 2 de Honor.', 'sonic-shout', { hech: { 'Grito de guerra': s => ({ ...s, a: ['c', 5], gana: 2 }) } }),
        templario: TAL('Fe ciega', 'Luz de la fe pasa a curar un 20 % más de lo que pega.', 'prayer', { golpe(f, u, c) { const w = f.masHerido(u, 6); if (w) f.heal(w, (c.d + c.abs) * .2, u, { sec: 1 }); } }),
        campeon: TAL('Sin piedad', 'Juicio pega un 45 % más a quien tenga menos de la mitad de la vida.', 'decapitation', { hech: { 'Juicio': s => ({ ...s, fx: [{ ...s.fx[0], rem: [50, 45] }] }) } }) },
      { guardian: TAL('Ciudadela', 'Fortaleza recarga 2 turnos antes y cura un 8 % de su vida a cada aliado.', 'castle', { hech: { 'Fortaleza': s => ({ ...s, cd: 4, fx: [...s.fx, HV(8)] }) } }),
        templario: TAL('Cruzada', 'Milagro recarga 2 turnos antes y golpea a los enemigos con fuego.', 'holy-grail', { hech: { 'Milagro': s => ({ ...s, cd: 3, fx: [...s.fx, D('f', 3)] }) } }),
        campeon: TAL('Avalancha', 'Ola de piedra puede lanzarse 2 veces por turno y llega 2 casillas más lejos.', 'falling-boulder', { hech: { 'Ola de piedra': s => ({ ...s, pt: 2, a: ['l', 6] }) } }) },
    ],
  ],
});
