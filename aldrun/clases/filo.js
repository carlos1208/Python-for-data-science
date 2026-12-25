// Filo: pícaro de dagas. Recurso: Combo (lo dan las puñaladas y caer junto a la presa; lo gastan los remates).
{
  const sola = (f, w) => !f.units.some(q => !q.dead && q !== w && q.side === w.side && dist(q, w) === 1); // presa sin aliados al lado
  CLASE({
    id: 'filo', n: 'Filo', els: ['v', 'a'], col: '#54516e', dif: 3,
    d: 'Rápido, tramposo y casi invisible. Aísla a su presa, encadena golpes y la remata antes de que sepa qué ha pasado.',
    rec: { n: 'Combo', max: 5, ico: 'daggers', c: '#ff5d73', val: .45, d: 'Se gana con Puñalada, con Tajo doble y al caer junto a un enemigo. Lo gastan los remates de cada senda.' },
    pas: {
      n: 'Presa aislada', ico: 'human-target', d: 'Hace un 18 % más de daño a un enemigo sin aliados al lado. La primera vez en cada turno que golpea a uno así, gana 1 de Combo.',
      dano: (f, u, c) => c.w && sola(f, c.w) ? 18 : 0, turno(f, u) { u.mem.sola = 0; }, golpe(f, u, c) { if (!u.mem.sola && sola(f, c.w)) { u.mem.sola = 1; f.gana(u, 1); } },
    },
    estados: {
      acecho: { n: 'Al acecho', ico: 'hooded-assassin', c: '#a78bff', t: 2, val: 1.6, d: 'Su próximo golpe hace un 40 % más de daño.', dano: (f, u) => u.mem.maestro ? 70 : 40, lanza(f, u, c) { if (c.sp.fx.some(q => q.k === 'dmg')) f.quita(u, 'acecho'); } },
      contrato: { n: 'Marca de muerte', ico: 'death-note', c: '#ff5d73', malo: 1, t: 3, mod: { vul: 10 }, val: 1.8, d: 'Recibe un 10 % más de daño. Si cae, quien lo marcó gana 3 de Combo y 2 PA.', cae(f, u, c, b) { if (b.src && !b.src.dead) { f.gana(b.src, 3); if (f.cur === b.src) f.pa(b.src, 2); f.texto(b.src, 'Contrato cumplido'); } } },
    },
    sp: [
      S('Puñalada', 3, [1, 1], [D('*', 3.25)], { gana: 1, ico: 'backstab', vfx: ['golpe', '*', { s: .9, clip: 'stab' }], d: 'Rápida y al hueco. La base de todo.' }),
      S('Daga arrojadiza', 2, [1, 5], [D('*', 1.5), PON('sangrado', 1, 3)], { pt: 2, ico: 'flying-dagger', vfx: ['tiro', '*', { obj: 'daga', gira: 1 }], d: 'Para ir abriendo heridas mientras te acercas.' }),
      S('Paso sombrío', 2, [1, 5], [TP, FN((f, u) => { if (f.enemigos(u, 1).length) f.gana(u, 1); }, { val: (f, u, w, c) => Math.min(...f.enemigos(u).map(q => dist(u, q))) > 1 + u.pm ? 3 : 0 })], { free: 1, nl: 1, cd: 2, ico: 'two-shadows', vfx: ['salto', 'som'], d: 'Atraviesa las sombras. Si apareces junto a un enemigo, ganas 1 de Combo.' }),
      S('Trampa dentada', 3, [1, 5], [ZONE('trap', 1, 6, [D('*', 2.4), PON('sangrado', 2, 3), PON('helado', 2, 1)])], { free: 1, nl: 1, pt: 1, ico: 'wolf-trap', vfx: ['zona', 't'], d: 'Invisible para el enemigo. Empuja a alguien encima y verás.' }),
      S('Golpe bajo', 2, [1, 1], [D('*', 1.3), RPA(1), FN((f, u, w) => { if (f.est(u, 'acecho')) f.pon(u, w, 'aturdido'); else f.pon(u, w, 'debilitado', 1, 2); }, { foe: 1, val: (f, u) => f.est(u, 'acecho') ? 2 : .4 })], { cd: 3, ico: 'foot-trip', vfx: ['golpe', 'som', { s: .8, clip: 'kick' }], d: 'Deja Debilitado al enemigo. Si estabas Al acecho, lo aturde.' }),
      S('Abanico de cuchillos', 4, [0, 0], [D('*', 2.8), PON('sangrado', 1, 3), FN((f, u) => f.gana(u, 1), { foe: 1, val: .45 })], { a: ['c', 2], cd: 2, ico: 'thrown-daggers', vfx: ['nova', '*', { obj: 'daga', clip: 'spin' }], d: 'Un cuchillo para cada uno: ganas 1 de Combo por enemigo alcanzado.' }),
      S('Tajo doble', 4, [1, 1], [D('*', 2.3), D('*', 2.3, { con: 'sangrado', mas: 30 })], { pt: 1, gana: 1, ico: 'crossed-slashes', vfx: ['golpe', '*', { n: 2, clip: 'dual' }], d: 'El segundo corte entra mejor si la presa ya sangra.' }),
      S('Desvanecerse', 2, [0, 0], [B('inv', 1, 1, ME), PON('acecho', 1, 2, ME), B('pm', 1, 1, ME)], { cd: 4, sigilo: 1, val: (f, u) => u.rol === 'tanque' ? -4 : u.hp < u.mhp * .45 ? 1 : f.aliados(u).length > 1 ? -3.5 : -1, ico: 'invisible', vfx: ['humareda', 'som'], d: 'Nadie te ve hasta que ataques, y tu próximo golpe va con todo.' }),
    ],
    esp: [
      {
        id: 'asesino', n: 'Asesino', rol: 'dano', cerca: 1, el: 'v', rep: { agi: 3, vit: 1 }, ico: 'hooded-assassin', tal: [0, 1, 0, 2, 2, 0],
        d: 'Sale de la nada, golpea donde más duele y vuelve a desaparecer.',
        juego: 'Marca de muerte sobre la presa, Paso sombrío o Desvanecerse para ponerte Al acecho, y descarga. Puñalada y Tajo doble llenan el Combo; Degollar lo gasta todo. Reserva Sentencia para quien baje del 40 % de vida.',
        pas: { n: 'Sombra viva', ico: 'shadow-follower', d: 'Paso sombrío y matar a un enemigo lo dejan Al acecho. Después de Paso sombrío o Caída del cuervo esquiva un 20 % de los golpes hasta su próximo turno. Los monstruos se fijan un 25 % menos en él.', stats(s) { s.ame *= .75; }, lanza(f, u, c) { if (c.sp.n === 'Paso sombrío') f.pon(u, u, 'acecho', 1, 1); if (/^(Paso sombrío|Caída del cuervo)$/.test(c.sp.n)) f.mejora(u, u, 'eva', 20, 1); }, mata(f, u) { f.pon(u, u, 'acecho', 1, 1); } },
        cum: { n: 'Fantasma de medianoche', ico: 'ghost', d: 'Al matar a un enemigo se vuelve invisible, y Paso sombrío y Sentencia quedan listos al momento.', mata(f, u) { f.mejora(u, u, 'inv', 1, 1); f.cd(u, 'Paso sombrío'); f.cd(u, 'Sentencia'); f.texto(u, 'Medianoche', '#c9b3ff'); } },
        sp: [
          S('Degollar', 3, [1, 1], [D('*', 1.8, { rec: .82, con: 'sangrado', cada: 7 })], { todo: 9, min: 2, pt: 1, ico: 'bloody-sword', vfx: ['golpe', 'san', { s: 1.5, clip: 'dual2', k: .5 }], d: 'El remate: gasta todo el Combo, y duele más cuanto más sangre la presa.' }),
          S('Marca de muerte', 1, [1, 6], [PON('contrato', 1, 3), PON('marca', 1, 3)], { cd: 3, ico: 'death-note', vfx: ['tiro', 'som', { obj: 'carta' }], d: 'Firma el contrato: si cae mientras dura, cobras en Combo y en PA.' }),
          S('Caída del cuervo', 3, [2, 6], [D('*', 3.3), FN((f, u, w, c) => { const o = c.hit[0]; if (!o) return; const l = DIRS.map(([a, b]) => ({ x: o.x + a, y: o.y + b })).filter(q => !f.solid(q.x, q.y) && !f.at(q.x, q.y)).sort((p, q) => dist(q, u) - dist(p, u)); if (l[0]) f.salta(u, l[0].x, l[0].y); }, { val: .5 })], { cd: 2, nl: 1, gana: 1, salta: 1, ico: 'diving-dagger', vfx: ['salto', 'som'], d: 'Cae sobre la presa desde el aire y aterriza a su espalda.' }),
          S('Sentencia', 6, [1, 1], [D('*', 7.2, { rem: [40, 60] })], { cd: 4, ico: 'guillotine', vfx: ['golpe', 'som', { s: 1.9, clip: 'chop2', k: .6 }], d: 'Un solo golpe, dictado de antemano.' }),
        ],
      },
      {
        id: 'ponzonero', n: 'Ponzoñero', rol: 'dano', cerca: 1, el: 'a', rep: { sue: 3, vit: 1 }, ico: 'poison-bottle', tal: [1, 1, 0, 0, 0, 1],
        d: 'No tiene prisa. Cada corte envenena, y el veneno trabaja mientras él ya va a por el siguiente.',
        juego: 'Todos tus golpes suman Veneno. Súbelo a 5 o 6, pásaselo al resto con Contagio y, con el Combo lleno, Colapso lo hace estallar de golpe. La Nube tóxica mantiene envenenado a quien no pueda salir de ella.',
        pas: { n: 'Filo untado', ico: 'dripping-blade', d: 'Cada golpe directo deja 1 de Veneno. Cuando su Veneno hace daño, tiene un 40 % de probabilidad de ganar 1 de Combo. Quien lleve 3 o más de Veneno le hace un 15 % menos de daño.', recibe: (f, u, c) => c.src && f.est(c.src, 'veneno') > 2 ? 15 : 0, golpe(f, u, c) { f.pon(u, c.w, 'veneno', 1, 3, { p: u.mem.destilado ? .37 : .3 }); }, tic(f, u, c) { if (c.id === 'veneno' && f.prob(40)) f.gana(u, 1); } },
        cum: { n: 'Muerte dulce', ico: 'vial', d: 'Cuando cae un enemigo envenenado, todo su Veneno pasa a los enemigos que estén a 3 casillas o menos.', mata(f, u, c) { const k = f.est(c.w, 'veneno'); if (!k) return; for (const q of f.enemigos(u)) if (dist(q, c.w) <= 3) f.pon(u, q, 'veneno', k, 3, { p: .3 }); f.texto(u, 'Muerte dulce', '#b8f060'); } },
        sp: [
          S('Colapso', 3, [1, 4], [FN((f, u, w, c) => { const k = f.quita(w, 'veneno'); if (k) f.pega(u, w, k * (.75 + .2 * c.gastado)); if (k && u.mem.reaccion && !w.dead) f.pon(u, w, 'veneno', 2, 3, { p: .3 }); }, { foe: 1, pega: 1, val: (f, u, w, c) => { const k = f.est(w, 'veneno'); return k < 3 ? 0 : k * (.75 + .2 * c.gastado) - k * .4; } })], { todo: 9, min: 1, pt: 1, ico: 'chemical-drop', vfx: ['brote', 'v', { gran: 1.3 }], d: 'Todo el Veneno del enemigo estalla de golpe, con más fuerza cuanto más Combo gastes.' }),
          S('Contagio', 2, [1, 5], [D('*', .8), FN((f, u, w) => { const k = f.est(w, 'veneno'), r = u.mem.plaga ? 4 : 2; for (const q of f.enemigos(u)) if (q !== w && dist(q, w) <= r) f.pon(u, q, 'veneno', k, 3, { p: .3 }); }, { foe: 1, val: (f, u, w) => f.enemigos(u).filter(q => q !== w && dist(q, w) <= (u.mem.plaga ? 4 : 2)).reduce((v, q) => v + Math.max(0, Math.min(6, f.est(w, 'veneno')) - f.est(q, 'veneno')) * .6, 0) })], { cd: 2, gana: 1, ico: 'virus', vfx: ['cadena', 'v'], d: 'Reparte el Veneno del objetivo entre los enemigos que tenga a 2 casillas.' }),
          S('Nube tóxica', 3, [1, 6], [ZONE('glyph', 2, 3, [D('*', .9), PON('veneno', 2, 3), PON('debilitado', 1, 1)])], { nl: 1, cd: 3, ico: 'poison-cloud', vfx: ['nube', 'v'], d: 'Quien empiece ahí su turno se envenena y pega con menos fuerza.' }),
          S('Última cena', 5, [0, 6], [D('*', 2.8), PON('veneno', 3, 3), PON('desgarro', 1, 2)], { a: ['c', 2], cd: 4, ico: 'chalice-drops', vfx: ['cielo', 'v', { obj: 'bola', gran: 1.8 }], d: 'Un brindis para todos. Además, durante 2 turnos las curas les entran mucho peor.' }),
        ],
      },
      {
        id: 'danzante', n: 'Danzante', rol: 'tanque', el: 'v', rep: { agi: 2, vit: 1 }, ico: 'ninja-heroic-stance', tal: [2, 0, 0, 1, 0, 1],
        d: 'No para los golpes: simplemente no está donde caen. Provoca a todos, baila entre ellos y les cobra cada fallo.',
        juego: 'Usa Burla y quédate en medio. Cuanto más Combo guardes, más esquivas, y cada golpe esquivado te da más. Gástalo en Contradanza cuando la vida apriete, y pon Espejismo antes de los golpes grandes.',
        pas: { n: 'Baile de aire', ico: 'avoidance', d: 'Esquiva un 8 % de los golpes, y un 3 % más por cada punto de Combo que guarde. Cada vez que esquiva gana 1 de Combo y se cura un 1 % de su vida.', esquiva: (f, u) => 8 + 3 * u.rec, esquivo(f, u) { f.gana(u, 1); f.heal(u, u.mhp * .01, u, { sec: 1 }); } },
        cum: { n: 'Intocable', ico: 'ghost-ally', d: 'Cada vez que esquiva un golpe cuerpo a cuerpo contesta con una puñalada, hasta 3 veces por ronda.', turno(f, u) { u.mem.replica = 0; }, esquivo(f, u, c) { if (c.src && !c.src.dead && dist(u, c.src) === 1 && (u.mem.replica || 0) < 3) { u.mem.replica = (u.mem.replica || 0) + 1; f.pega(u, c.src, 1.7); } } },
        sp: [
          S('Burla', 2, [0, 0], [PON('provocado'), PON('expuesto', 1, 2)], { a: ['c', 3], cd: 2, gana: 1, ico: 'tongue', vfx: ['nova', 'luz', { clip: 'taunt', carga: 0 }], d: 'Una reverencia y un insulto: todos van a por ti, y con la guardia baja.' }),
          S('Contradanza', 3, [1, 1], [D('*', 1.6, { rec: .3 }), { k: 'heal', p: 0, recv: 2, self: 1 }, B('eva', 8, 1, ME)], { todo: 9, min: 2, pt: 1, ico: 'spinning-blades', vfx: ['golpe', 'v', { s: 1.4, clip: 'spin' }], d: 'Gasta todo el Combo: cada punto cura un 2 % de tu vida y afila el golpe.' }),
          S('Espejismo', 2, [0, 0], [B('eva', 20, 1, ME), PON('acecho', 1, 2, ME)], { cd: 3, gana: 1, ico: 'mirror-mirror', vfx: ['aura', 'v', { clip: 'leap' }], d: 'Deja una imagen en su sitio. Hasta su próximo turno casi nada le acierta.' }),
          S('Vendaval de filos', 5, [0, 0], [PULL(2), D('*', 3), PON('provocado'), B('eva', 10, 2, ME)], { a: ['c', 3], cd: 5, gana: 2, ico: 'sword-spin', vfx: ['nova', 'v', { clip: 'spin', obj: 'daga', s: 1.3 }], d: 'Los arrastra a todos hacia ti y baila con el grupo entero.' }),
        ],
      },
    ],
    tal: [
      [ // 15: técnica
        TAL('Hoja dentada', 'Puñalada deja 1 de Sangrado.', 'serrated-slash', { hech: { 'Puñalada': s => ({ ...s, fx: [...s.fx, PON('sangrado', 1, 3)] }) } }),
        TAL('Muñeca rápida', 'La primera Daga arrojadiza de cada turno da 1 de Combo.', 'thrown-knife', { lanza(f, u, c) { if (c.sp.n === 'Daga arrojadiza' && !u.hechos.includes('Daga arrojadiza')) f.gana(u, 1); } }),
        TAL('Punto débil', 'Puñalada tiene un 25 % más de crítico, y sus críticos dejan 1 de Expuesto.', 'armor-punch', { critico: (f, u, c) => c.sp.n === 'Puñalada' ? 25 : 0, golpe(f, u, c) { if (c.crit && c.sp && c.sp.n === 'Puñalada') f.pon(u, c.w, 'expuesto', 1, 2); } }),
      ],
      [ // 35: aguante
        TAL('Piel de gato', 'Esquiva un 10 % de los golpes.', 'hollow-cat', { esquiva: () => 10 }),
        TAL('Sorbo de sangre', 'Se cura un 10 % del daño directo que hace.', 'neck-bite', { golpe(f, u, c) { f.heal(u, (c.d + c.abs) * .1, u, { sec: 1 }); } }),
        TAL('Cuero curtido', 'Un 12 % más de vida máxima y 3 % más de resistencia.', 'leather-vest', { stats(s) { s.hp *= 1.12; s.res += 3; } }),
      ],
      [ // 60: movilidad y control
        TAL('Sombra larga', 'Paso sombrío llega 2 casillas más lejos y recarga 1 turno antes.', 'shadow-grasp', { hech: { 'Paso sombrío': s => ({ ...s, r: [1, 7], cd: 1 }) } }),
        TAL('Cepo de oso', 'Trampa dentada además enraíza a quien la pise.', 'mantrap', { hech: { 'Trampa dentada': s => ({ ...s, fx: [{ ...s.fx[0], fx: [...s.fx[0].fx, PON('enraizado')] }] }) } }),
        TAL('Golpe en la nuca', 'Golpe bajo quita 2 PA en vez de 1 y recarga 1 turno antes.', 'knockout', { hech: { 'Golpe bajo': s => ({ ...s, cd: 2, fx: s.fx.map(q => q.k === 'rpa' ? RPA(2) : q) }) } }),
      ],
      [ // 85: combo
        TAL('Mano lista', 'Empieza cada combate con 3 de Combo.', 'card-draw', { stats(s) { s.reci += 3; } }),
        TAL('Racha larga', 'Su Combo máximo sube a 7.', 'juggler', { stats(s) { s.rec += 2; } }),
        TAL('Sin desperdicio', 'Al gastar 4 o más de Combo de una vez, recupera 1 PA y 1 de Combo.', 'bloody-stash', { lanza(f, u, c) { if (c.gastado >= 4) { f.pa(u, 1); f.gana(u, 1); } } }),
      ],
      [ // 110: combinación
        TAL('Salida en falso', 'Desvanecerse recarga 1 turno antes y da 2 de Combo.', 'smoke-bomb', { hech: { 'Desvanecerse': s => ({ ...s, cd: 3, gana: 2 }) } }),
        TAL('Lluvia de acero', 'Abanico de cuchillos cuesta 1 PA menos y pega un 25 % más a quien sangre.', 'knife-thrust', { hech: { 'Abanico de cuchillos': s => ({ ...s, ap: 3, fx: [{ ...s.fx[0], con: 'sangrado', mas: 25 }, ...s.fx.slice(1)] }) } }),
        TAL('Dos filos', 'Tajo doble puede usarse 2 veces por turno.', 'saber-slash', { hech: { 'Tajo doble': s => ({ ...s, pt: 2 }) } }),
      ],
      [ // 170: maestría de cada senda
        { asesino: TAL('Golpe maestro', 'Al acecho suma un 70 % de daño en vez de un 40 %.', 'executioner-hood', { inicio(f, u) { u.mem.maestro = 1; } }),
          ponzonero: TAL('Destilado puro', 'El Veneno que dejan sus golpes hace un 25 % más de daño.', 'chemical-tank', { inicio(f, u) { u.mem.destilado = 1; } }),
          danzante: TAL('Paso a dos', 'Contradanza cura un 20 % más.', 'ballerina-shoes', { hech: { 'Contradanza': s => ({ ...s, fx: s.fx.map(q => q.k === 'heal' ? { ...q, recv: q.recv * 1.2 } : q) }) } }) },
        { asesino: TAL('Último aliento', 'Degollar pega un 40 % más a quien tenga menos del 40 % de la vida.', 'decapitation', { hech: { 'Degollar': s => ({ ...s, fx: [{ ...s.fx[0], rem: [40, 40] }] }) } }),
          ponzonero: TAL('Plaga', 'Contagio alcanza 2 casillas más y deja 1 de Veneno al objetivo antes de repartirlo.', 'plague-doctor-profile', { inicio(f, u) { u.mem.plaga = 1; }, hech: { 'Contagio': s => ({ ...s, fx: [s.fx[0], PON('veneno', 1, 3), s.fx[1]] }) } }),
          danzante: TAL('Público entregado', 'Burla alcanza 2 casillas más y da 2 de Combo.', 'jester-hat', { hech: { 'Burla': s => ({ ...s, a: ['c', 5], gana: 2 }) } }) },
        { asesino: TAL('Sin testigos', 'Sentencia cuesta 1 PA menos y recarga 1 turno antes.', 'balaclava', { hech: { 'Sentencia': s => ({ ...s, ap: 5, cd: 3 }) } }),
          ponzonero: TAL('Reacción lenta', 'Después de Colapso, el enemigo se queda con 2 de Veneno.', 'biohazard', { inicio(f, u) { u.mem.reaccion = 1; } }),
          danzante: TAL('Reflejo cortante', 'Mientras dura Espejismo devuelve un 25 % del daño que reciba, y recarga 1 turno antes.', 'crystal-shine', { hech: { 'Espejismo': s => ({ ...s, cd: 2, fx: [...s.fx, B('esp', 25, 1, ME)] }) } }) },
      ],
    ],
  });
}
