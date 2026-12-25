// Rúnico: dibuja glifos en el suelo y pelea alrededor de ellos. Recurso: Tinta (la dan sus trazos y cada glifo que hace efecto).
{
  const dentro = (z, w) => Math.abs(z.x - w.x) + Math.abs(z.y - w.y) <= z.n;
  const mios = (f, u) => f.zones.filter(z => z.owner === u && z.z === 'glyph');
  const pisa = (f, u, w) => f.zones.some(z => z.owner === u && z.z === 'glyph' && dentro(z, w));
  // Lo que valdría que el glifo hiciera efecto ahora mismo, en puntos de potencia
  const rinde = (f, u, z) => z.fx.reduce((s, q) => s + (q.k === 'dmg' ? f.enemigos(u).filter(w => dentro(z, w)).length * q.p
    : q.k === 'heal' ? f.aliados(u).filter(w => !w.owner && w.hp < w.mhp * .75 && dentro(z, w)).length * q.p * 1.5 : 0), 0);
  const estalla = (f, u) => {
    const l = mios(f, u), m = u.mem.cadena && l.length > 2 ? 1.95 : 1.5; f.zones = f.zones.filter(z => !l.includes(z));
    for (const z of l) { if (f.over) return; f.detona(z, m); if (u.mem.indeleble && !z.eco) f.zona(u, { z: 'glyph', x: z.x, y: z.y, n: z.n, t: 2, sp: z.sp, eco: 1, fx: z.fx.map(q => q.p ? { ...q, p: q.p / 2 } : q) }); }
    f.gana(u, l.length); if (u.mem.recicla) f.pa(u, Math.min(2, l.length)); u.mem.posdata = 1;
  };
  const vida = p => [H(p)];
  CLASE({
    id: 'runico', n: 'Rúnico', els: ['f', 't'], col: '#2f9c93', dif: 3,
    d: 'Llena el suelo de glifos y pelea en el terreno que él mismo dibuja. Quien pisa sus trazos, juega con sus reglas.',
    rec: { n: 'Tinta', max: 6, ico: 'quill-ink', c: '#5fe0d2', val: .3, d: 'La dan sus trazos y cada glifo que hace efecto sobre alguien, hasta 3 por ronda. Se gasta en los hechizos de tu senda.' },
    pas: { n: 'Terreno propio', ico: 'rune-stone', d: 'Hace un 12 % más de daño directo a quien pise uno de sus glifos. Cada vez que un glifo suyo hace efecto gana 1 de Tinta, hasta 3 por ronda.', dano: (f, u, c) => !c.zona && c.w && pisa(f, u, c.w) ? 12 : 0, turno(f, u) { u.mem.moja = 0; }, antes(f, u) { u.mem.desde = { x: u.x, y: u.y }; }, golpe(f, u, c) { if (c.zona && (u.mem.moja = (u.mem.moja || 0) + 1) < 4) f.gana(u, 1); }, curado(f, u, c) { if (c.zona && (u.mem.moja = (u.mem.moja || 0) + 1) < 4) f.gana(u, 1); } },
    estados: {
      sello: { n: 'Sello', ico: 'wax-seal', c: '#7fe8ff', max: 3, t: 3, val: 1, d: 'Cada vez que lo golpean gasta un sello y recupera vida.', herido(f, u, c, b) { const s = b.src; f.quita(u, 'sello', 1); if (s && !s.dead) f.cura(s, u, s.mem.dorada ? 2.5 : 1.8); } },
    },
    sp: [
      S('Trazo', 3, [1, 6], [D('*', 2.8)], { gana: 1, ico: 'quill', vfx: ['tiro', '*', { clip: 'cast' }], d: 'Una línea de tinta que corta el aire. Más fuerte si el objetivo pisa uno de tus glifos.' }),
      S('Glifo de poder', 3, [0, 6], [ZONE('glyph', 2, 3, [D('*', 2.1)])], { nl: 1, pt: 1, cd: 1, gana: 1, ico: 'magic-swirl', vfx: ['zona', '*', { clip: 'cast' }], d: 'Un círculo que quema a cada enemigo que empiece su turno dentro.' }),
      S('Runa de rechazo', 3, [1, 5], [D('*', 2.2), PUSH(3)], { pt: 1, gana: 1, ico: 'wind-hole', vfx: ['rayos', '*', { clip: 'cast' }], d: 'Aparta al enemigo. Lo suyo es apartarlo hacia donde ya has dibujado algo.' }),
      S('Sello protector', 2, [0, 5], [SH(4.4, 2), FN((f, u, w) => { if (pisa(f, u, w)) f.escuda(u, w, 1.8, 2); }, { ally: 1, val: (f, u, w) => pisa(f, u, w) ? .8 : 0 })], { cd: 2, ico: 'magic-shield', vfx: ['escudo', '*', { clip: 'cast' }], d: 'Un escudo escrito a mano. Mucho mejor si quien lo recibe está sobre uno de tus glifos.' }),
      S('Punto final', 2, [0, 0], [FN((f, u) => estalla(f, u), { val: (f, u) => mios(f, u).reduce((s, z) => s + rinde(f, u, z) * (1.5 - .3 * (z.t - 1)), 0) })], { cd: 2, req: (f, u) => mios(f, u).length > 0, ico: 'explosion-rays', vfx: ['nova', '*', { clip: 'summon', gran: .6 }], d: 'Todos tus glifos estallan a la vez: hacen su efecto con un 50 % más de fuerza y desaparecen. Ganas 1 de Tinta por cada uno.' }),
      S('Paso de tinta', 2, [1, 5], [TP, FN((f, u) => { const p = u.mem.desde; if (p) f.zona(u, { z: 'glyph', x: p.x, y: p.y, n: 1, t: 2, fx: [D('*', 1.6)].map(q => ({ ...q, e: u.el })) }); }, { val: .6 })], { free: 1, nl: 1, cd: 3, gana: 1, ico: 'ink-swirl', vfx: ['permuta', '*'], d: 'Te disuelves y reapareces en otro sitio. Donde estabas queda un glifo pequeño.' }),
      S('Glifo de plomo', 3, [0, 6], [ZONE('glyph', 2, 2, [D('*', 1.4), RPM(2)])], { nl: 1, cd: 3, gana: 1, ico: 'heavy-fall', vfx: ['zona', 'som', { clip: 'cast' }], d: 'El suelo pesa. Quien empiece su turno dentro pierde 2 PM y se queda donde te conviene.' }),
      S('Gran glifo', 5, [0, 7], [ZONE('glyph', 3, 3, [D('*', 3.4)])], { nl: 1, cd: 4, gana: 1, ico: 'aztec-calendar-sun', vfx: ['zona', '*', { clip: 'summon', gran: .8 }], d: 'Media sala cubierta de escritura. No hay forma de rodearlo.' }),
      S('Tilde', 1, [1, 6], [D('*', .9), FN((f, u, w) => { if (pisa(f, u, w)) f.pega(u, w, .8); }, { foe: 1, pega: 1, val: (f, u, w) => pisa(f, u, w) ? .8 : 0 })], { pt: 1, ico: 'fountain-pen', vfx: ['tiro', '*', { obj: 'pincho', esc: .7 }], d: 'Pequeña, pero cambia el sentido de todo. Pega casi el doble a quien pise un glifo tuyo.' }),
      S('Runa de arrastre', 3, [2, 7], [D('*', 2.2), PULL(3)], { cd: 1, gana: 1, ico: 'magnet', vfx: ['cadena', '*', { clip: 'cast' }], d: 'Lo contrario de la de rechazo. Entre las dos, nadie se queda fuera de tus glifos.' }),
      S('Glifo de silencio', 3, [0, 6], [ZONE('glyph', 1, 3, [D('*', 1.8), RPA(2)])], { nl: 1, cd: 3, gana: 1, ico: 'silence', vfx: ['zona', 'som', { clip: 'cast' }], d: 'Dentro no se oye nada, ni las propias ideas. Quien empiece ahí su turno pierde 2 PA.' }),
      S('Tachón', 3, [1, 1], [D('*', 2.5), PON('debilitado', 1, 2)], { a: ['l', 4], lin: 1, cd: 1, gana: 1, ico: 'pencil-ruler', vfx: ['linea', '*', { clip: 'chop' }], d: 'Una raya encima y ya no cuentan. Toda la línea pega con menos fuerza.' }),
      S('Mover la página', 1, [1, 8], [FN((f, u, w, c) => { const z = mios(f, u).filter(z => z.x !== c.x || z.y !== c.y).sort((a, b) => dist(b, c) - dist(a, c))[0]; if (!z) return; z.x = c.x; z.y = c.y; z.t++; f.ev.push({ t: 'zone' }); }, { val: (f, u, w, c) => { const z = mios(f, u).filter(z => z.x !== c.x || z.y !== c.y).sort((a, b) => dist(b, c) - dist(a, c))[0]; return z ? .8 * (rinde(f, u, { ...z, x: c.x, y: c.y }) - rinde(f, u, z)) : 0; } })], { nl: 1, cd: 2, req: (f, u) => mios(f, u).length > 0, ico: 'move', vfx: ['permuta', '*'], d: 'Coge tu glifo más lejano, con todo lo que tenga escrito, y lo pone donde señales. Dura 1 turno más.' }),
      S('Runa mayor', 5, [1, 7], [D('*', 3.3), PON('expuesto', 1, 2), ZONE('glyph', 2, 2, [D('*', 1.5)])], { a: ['c', 2], nl: 1, cd: 4, gana: 2, ico: 'hieroglyph-y', vfx: ['cielo', '*', { obj: 'sol', gran: 1.8 }], d: 'Cae como una losa y se queda escrita: golpea ahora, y otra vez a quien siga ahí.' }),
    ],
    esp: [
      {
        id: 'glifomante', n: 'Glifomante', rol: 'dano', el: 'f', rep: { int: 3, vit: 1 }, ico: 'burning-book', tal: [1, 0, 1, 2, 0, 0],
        d: 'Escribe despacio y firma con una explosión. Cuantos más glifos se crucen bajo el enemigo, peor día tiene.',
        juego: 'Amontona glifos en la misma zona: Glifo de poder, dos Glifos encadenados y, si puedes, el Gran glifo. Gasta la Tinta en Subrayar para reforzarlos y hazlos estallar con Punto final. Runa de rechazo devuelve dentro a quien se salga.',
        pas: { n: 'Tinta inflamable', ico: 'fire-ring', d: 'Sus glifos hacen un 10 % más de daño y dejan 1 de Quemado.', dano: (f, u, c) => c.zona ? 10 : 0, golpe(f, u, c) { if (c.zona && !c.w.dead) f.pon(u, c.w, 'quemado', u.mem.arde ? 2 : 1, 2); } },
        cum: { n: 'Tinta indeleble', ico: 'burning-embers', d: 'Los glifos que hace estallar con Punto final se vuelven a dibujar solos, con la mitad de fuerza, durante 2 turnos.', inicio(f, u) { u.mem.indeleble = 1; } },
        sp: [
          S('Glifo encadenado', 2, [1, 7], [ZONE('glyph', 1, 3, [D('*', 1.35)])], { nl: 1, pt: 2, gana: 1, ico: 'wavy-chains', vfx: ['zona', '*', { clip: 'cast' }], d: 'Pequeño, barato y mejor en compañía. Puedes poner varios en el mismo sitio.' }),
          S('Columna rúnica', 4, [1, 6], [D('*', 3), PON('expuesto', 1, 2)], { a: ['x', 2], pt: 1, gana: 1, ico: 'obelisk', vfx: ['brote', '*', { clip: 'cast' }], d: 'Cuatro pilares escritos salen del suelo en cruz.' }),
          S('Subrayar', 1, [0, 0], [FN((f, u, w, c) => { const m = 1 + (u.mem.doble ? .13 : .09) * c.gastado; for (const z of mios(f, u)) { z.fx = z.fx.map(q => q.p ? { ...q, p: q.p * m } : q); z.t++; } f.ev.push({ t: 'zone' }); }, { val: (f, u, w, c) => mios(f, u).reduce((s, z) => s + rinde(f, u, z), 0) * (.09 * c.gastado + .35) })], { todo: 6, min: 2, cd: 2, req: (f, u) => mios(f, u).length > 0, ico: 'quill-ink', vfx: ['aura', '*', { clip: 'cast' }], d: 'Gasta tu Tinta en repasar todos tus glifos: un 9 % más de fuerza por punto y 1 turno más de vida.' }),
          S('Última palabra', 6, [1, 7], [D('*', 4.9), FN((f, u, w, c) => { for (const z of mios(f, u)) if (!f.over && dist(z, c) <= z.n + 2) f.detona(z, .8); }, { val: (f, u, w, c) => mios(f, u).filter(z => dist(z, c) <= z.n + 2).reduce((s, z) => s + rinde(f, u, z), 0) * .6 })], { a: ['c', 2], cd: 4, ico: 'burning-book', vfx: ['cielo', '*', { obj: 'cometa', clip: 'summon', gran: 1.2 }], d: 'La frase que nadie quiere oír. Los glifos que toca hacen efecto al momento y no se gastan.' }),
          S('Chispa escrita', 2, [1, 7], [D('*', 1.7, { con: 'quemado', mas: 25 })], { pt: 1, gana: 1, ico: 'match-tip', vfx: ['tiro', 'f', { obj: 'bola', esc: .7 }], d: 'Tinta y lumbre son mala mezcla. Para el otro.' }),
          S('Glifo voraz', 3, [1, 6], [ZONE('glyph', 1, 3, [D('*', 2.3), PON('expuesto', 1, 2)])], { nl: 1, cd: 2, gana: 1, ico: 'divided-spiral', vfx: ['zona', 'f', { clip: 'cast', gran: .9 }], d: 'Pequeño y con mucha hambre. Muerde y deja la guardia abierta para el siguiente.' }),
          S('Nota al pie', 2, [0, 0], [FN((f, u) => { for (const z of mios(f, u)) if (!f.over) f.detona(z, .75); }, { val: (f, u) => mios(f, u).reduce((s, z) => s + rinde(f, u, z), 0) * .75 })], { gasta: 2, cd: 2, req: (f, u) => mios(f, u).length > 0, ico: 'papers', vfx: ['nova', '*', { clip: 'cast', gran: .5 }], d: 'Todos tus glifos hacen efecto ahora mismo, con tres cuartos de su fuerza, y siguen ahí.' }),
          S('Firma de fuego', 4, [1, 6], [D('*', 2.8), PON('quemado', 2, 2)], { a: ['c', 2], nl: 1, cd: 2, gana: 1, ico: 'fire-gem', vfx: ['brote', 'f', { clip: 'cast', gran: 1.4 }], d: 'Un garabato en el aire que cae ardiendo. Nadie ha podido falsificarlo.' }),
          S('Tinta viva', 1, [0, 0], [GANA(3), B('dp', 14, 2, ME)], { cd: 4, ico: 'octopus', vfx: ['aura', '*', { clip: 'cast' }], d: 'La pluma escribe sola. Ganas 3 de Tinta y pegas más durante 2 turnos.' }),
          S('Enciclopedia', 6, [1, 8], [ZONE('glyph', 3, 3, [D('*', 3)]), FN((f, u) => { for (const z of mios(f, u)) if (!f.over) f.detona(z, 1.15); }, { val: (f, u, w, c) => (mios(f, u).reduce((s, z) => s + rinde(f, u, z), 0) + f.enemigos(u).filter(w => dist(w, c) <= 3).length * 3) * 1.1 })], { nl: 1, cd: 6, gana: 2, ico: 'white-book', vfx: ['cielo', '*', { obj: 'sol', clip: 'summon', gran: 2.4 }], d: 'Todo lo que sabe, de la A a la Z: un glifo enorme, y en el acto hacen efecto él y todos los demás.' }),
        ],
      },
      {
        id: 'custodio', n: 'Custodio', rol: 'tanque', el: 't', rep: { vit: 2, fue: 1 }, ico: 'stone-tower', tal: [2, 0, 0, 0, 2, 0],
        d: 'Elige un trozo de suelo y no lo suelta. Dentro de sus círculos él manda, los suyos aguantan y el resto obedece.',
        juego: 'Planta el Círculo de guardia y quédate dentro: allí aguantas más, tus aliados reciben escudos y los enemigos solo te ven a ti. Runa de desafío los arrastra al círculo. Gasta la Tinta en Muro de runas antes del golpe grande.',
        pas: { n: 'Suelo sagrado', ico: 'stone-throne', d: 'Sobre uno de sus glifos recibe un 12 % menos de daño y nadie puede moverlo. Los enemigos a los que alcanzan sus glifos quedan provocados.', recibe: (f, u) => pisa(f, u, u) ? (u.mem.firme ? 18 : 12) : 0, turno(f, u) { if (pisa(f, u, u)) f.mejora(u, u, 'firme', 1, 1); }, golpe(f, u, c) { if (c.zona && !c.w.dead) f.pon(u, c.w, 'provocado'); } },
        cum: { n: 'Piedra que no cae', ico: 'menhir', d: 'Una vez por combate, al bajar del 40 % de vida, el suelo responde: un glifo de guardia bajo sus pies, un escudo del 12 % de su vida y la Tinta llena.', herido(f, u) { if (u.mem.piedra || u.hp > u.mhp * .4) return; u.mem.piedra = 1; f.texto(u, 'Piedra que no cae', '#5fe0d2'); f.zona(u, { z: 'glyph', x: u.x, y: u.y, n: 2, t: 3, fx: [{ ...D(u.el, 1.2) }, SHV(2, 1)] }); f.shield(u, u.mhp * .12, 2, u); f.gana(u, 9); } },
        sp: [
          S('Círculo de guardia', 3, [0, 4], [ZONE('glyph', 2, 3, [D('*', 1.6), SHV(1.8, 1)])], { nl: 1, cd: 2, gana: 1, val: (f, u, c) => mios(f, u).some(z => z.sp && z.sp.n === 'Círculo de guardia') ? -1 : Math.abs(c.x - c.from.x) + Math.abs(c.y - c.from.y) <= 2 && f.enemigos(u, 5).length ? 3.4 : .5, ico: 'stone-tablet', vfx: ['zona', '*', { clip: 'cast' }], d: 'Daña y provoca a los enemigos que empiecen dentro su turno, y da un escudo a tus aliados.' }),
          S('Runa de desafío', 2, [0, 0], [PULL(2), PON('provocado'), SHV(4.5, 1, ME)], { a: ['c', 4], cd: 2, gana: 1, ico: 'magnet-blast', vfx: ['nova', '*', { clip: 'taunt', carga: 0 }], d: 'Arrastra hacia ti a todos los enemigos cercanos. De ahí en adelante solo existes tú.' }),
          S('Muro de runas', 2, [0, 0], [SHV(2.5, 2, { recv: 1, self: 1 }), FN((f, u, w, c) => { for (const q of f.aliados(u)) if (q !== u && pisa(f, u, q)) f.shield(q, u.mhp * (2.5 + c.gastado) / 100 * (u.mem.muralla ? .8 : .45), 2, u); }, { val: (f, u) => f.aliados(u).filter(q => q !== u && !q.owner && pisa(f, u, q)).length * .8 })], { todo: 6, min: 2, cd: 2, ico: 'stone-wall', vfx: ['escudo', '*', { clip: 'block' }], d: 'Gasta tu Tinta en un escudo. Los aliados que pisen tus glifos reciben casi la mitad.' }),
          S('Piedra angular', 5, [0, 0], [PON('provocado'), SHV(6, 2, ME), B('res', 10, 2, ME), ZONE('glyph', 3, 3, [D('*', 1.8), SHV(2, 1)])], { a: ['c', 3], cd: 6, ico: 'menhir', vfx: ['nova', '*', { clip: 'summon', gran: 1 }], d: 'Clava la piedra maestra y dibuja a su alrededor el círculo más grande que sabe hacer.' }),
          S('Golpe de losa', 3, [1, 1], [D('*', 1.7, { pv: 2.4 }), PON('provocado')], { pt: 1, gana: 1, ico: 'broken-tablet', vfx: ['golpe', 't', { clip: 'chop2', s: 1.2 }], d: 'La ley, escrita en piedra y a dos manos. Pega según tu vida máxima.' }),
          S('Piedra de sostén', 2, [1, 6], [SH(3.8, 2), PON('protegido', 1, 1, { v: 35 })], { cd: 2, gana: 1, ico: 'stone-bridge', vfx: ['escudo', 't', { clip: 'cast' }], d: 'Un aliado se apoya en ti: escudo para él y parte de sus golpes para ti.' }),
          S('Runa de anclaje', 3, [0, 3], [ZONE('glyph', 2, 2, [D('*', 1.2, { pv: .8 }), RPM(2), PON('debilitado', 1, 2)])], { nl: 1, cd: 3, gana: 1, ico: 'anchor', vfx: ['zona', 't', { clip: 'cast' }], d: 'El suelo los agarra. No salen, pegan flojo y, como todo glifo tuyo, solo te ven a ti.' }),
          S('Grabar en piedra', 2, [0, 0], [HV(2.5, { recv: 1.5, self: 1 })], { todo: 6, min: 2, cd: 2, val: (f, u) => u.hp < u.mhp * .75 ? .3 : -2, ico: 'stone-crafting', vfx: ['cura', 't', { clip: 'block' }], d: 'Lo que se rompe se vuelve a tallar: cada punto de Tinta cura un 1,5 % de tu vida.' }),
          S('Monolito', 4, [0, 0], [D('*', 2, { pv: 2.2 }), RPA(1), PON('enraizado')], { a: ['c', 2], cd: 3, gana: 1, ico: 'stone-pile', vfx: ['brote', 't', { clip: 'chop2', gran: 1.5 }], d: 'Un bloque de piedra sale del suelo en mitad del corro y los deja a todos clavados.' }),
          S('Templo eterno', 6, [0, 0], [PON('provocado'), SHV(9, 2), B('res', 12, 2), ZONE('glyph', 3, 3, [D('*', 2.2), SHV(2.2, 1)])], { a: ['c', 3], cd: 6, gana: 3, ico: 'greek-temple', vfx: ['nova', '*', { clip: 'summon', gran: 1.2, s: 1.5 }], d: 'Columnas, techo y silencio. Todo el grupo queda bajo tu protección, y los demás están en tu casa.' }),
        ],
      },
      {
        id: 'escriba', n: 'Escriba', rol: 'sanador', el: 'a', elc: 'a', rep: { sue: 3, vit: 1 }, ico: 'scroll-quill', tal: [1, 0, 0, 0, 2, 1],
        d: 'Corrige las heridas como quien corrige una errata. Donde escribe, la gente deja de morirse.',
        juego: 'Dibuja un Glifo de vida donde vaya a estar el grupo: cura a quien empiece el turno dentro y mejora tus otras curas allí. Verso reparador gasta Tinta para salvar a uno, y Punto final convierte los glifos en una cura inmediata.',
        pas: { n: 'Buena letra', ico: 'secret-book', d: 'Sus glifos curan un 25 % más, y sus curas directas otro 25 % más a quien esté pisando uno.', cura: (f, u, c) => c.zona ? 25 : c.w && pisa(f, u, c.w) ? 25 : 0 },
        cum: { n: 'Edición definitiva', ico: 'spell-book', d: 'Al empezar su turno, todos sus Glifos de vida vuelven a curar a quien esté dentro con el 60 % de su fuerza.', turno(f, u) { for (const z of mios(f, u)) if (z.fx.some(q => q.k === 'heal')) f.detona(z, .6); } },
        sp: [
          S('Verso reparador', 3, [0, 6], [H(3.9, { rec: .6 })], { todo: 4, min: 0, pt: 2, ico: 'scroll-unfurled', vfx: ['tiro', 'vida', { clip: 'cast' }], d: 'Una estrofa que cierra heridas. La Tinta la hace más larga.' }),
          S('Glifo de vida', 3, [0, 6], [ZONE('glyph', 2, 3, [...vida(2.4), B('res', 10, 1)])], { nl: 1, pt: 1, cd: 1, gana: 1, val: (f, u, c) => f.enemigos(u, 9).length ? f.aliados(u).filter(w => !w.owner && Math.abs(w.x - c.x) + Math.abs(w.y - c.y) <= 2 && !mios(f, u).some(z => z.fx[0].k === 'heal' && dentro(z, w))).length * 1.5 : 0, ico: 'flower-emblem', vfx: ['zona', 'vida', { clip: 'cast' }], d: 'Cura a cada aliado que empiece su turno dentro y le da un 10 % de resistencia hasta el siguiente.' }),
          S('Sello de tinta', 2, [0, 6], [PON('sello', 2, 3), H(1.7)], { pt: 2, gana: 1, ico: 'stamper', vfx: ['aura', 'vida', { clip: 'cast' }], d: 'Dos sellos que esperan su momento: se abren solos cuando golpean al aliado.' }),
          S('Última página', 5, [0, 0], [H(4.6), QUITA('malos', 2), FN((f, u, w) => { if (!w.owner) f.zona(u, { z: 'glyph', x: w.x, y: w.y, n: 1, t: 2, fx: vida(2) }); }, { ally: 1, val: 0 })], { a: ['c', 6], cd: 6, val: (f, u) => { const n = f.aliados(u, 6).filter(w => !w.owner && w.hp < w.mhp * .55).length; return n > 1 ? 7 : n ? 3 : -6; }, ico: 'open-book', vfx: ['cura', 'vida', { clip: 'summon' }], d: 'Reescribe el final: cura y limpia a todos, y deja un glifo de vida bajo los pies de cada uno.' }),
          S('Nota al margen', 2, [0, 7], [H(1.6), PON('sello', 1, 3)], { pt: 1, gana: 1, ico: 'notebook', vfx: ['tiro', 'vida', { clip: 'cast', esc: .7 }], d: 'Dos palabras y un sello. A veces no hace falta más.' }),
          S('Coro de glifos', 3, [0, 0], [FN((f, u) => { for (const q of f.aliados(u)) if (pisa(f, u, q)) f.cura(u, q, 2.8); }, { val: (f, u) => f.aliados(u).filter(q => !q.owner && q.hp < q.mhp * .8 && pisa(f, u, q)).length * 2.8 * u.cur * 1.2 })], { cd: 2, gana: 1, req: (f, u) => mios(f, u).length > 0, ico: 'love-song', vfx: ['cura', 'vida', { clip: 'summon' }], d: 'Los glifos cantan a la vez y curan a todos los aliados que los estén pisando.' }),
          S('Borrar', 2, [0, 6], [QUITA('malos', 2), SH(3.2, 2)], { cd: 2, gana: 1, ico: 'large-paint-brush', vfx: ['aura', 'vida', { clip: 'cast' }], d: 'Lo malo, fuera, y encima papel nuevo: quita 2 males y deja un escudo.' }),
          S('Párrafo de hielo', 3, [1, 7], [D('*', 2.3), PON('helado', 1, 2), PON('empapado', 1, 2), PON('debilitado', 1, 2)], { cd: 1, gana: 1, ico: 'ice-spell-cast', vfx: ['tiro', 'hie', { clip: 'cast' }], d: 'Un texto largo y muy frío. Quien lo lee se queda de piedra.' }),
          S('Tinta invisible', 2, [0, 6], [B('eva', 18, 1), PON('regeneracion', 2, 3)], { cd: 3, ico: 'invisible-face', vfx: ['aura', 'hie', { clip: 'cast' }], d: 'Escribe su nombre donde no se vea. A los enemigos les cuesta encontrarlo, y él se va curando.' }),
          S('Libro de la vida', 6, [0, 0], [FN((f, u) => { const w = f.caidos(u)[0]; if (w && f.revive(u, w, 30)) f.texto(w, 'Vuelve a la página', '#7fe8ff'); }, { val: (f, u) => f.caidos(u).length ? 16 : 0 }), H(3.8), PON('sello', 2, 3)], { a: ['c', 7], cd: 6, val: (f, u) => { const n = f.aliados(u, 7).filter(w => !w.owner && w.hp < w.mhp * .6).length; return f.caidos(u).length || n > 1 ? 5 : n ? 1 : -7; }, ico: 'enlightenment', vfx: ['cura', 'vida', { clip: 'summon', gran: 1.6 }], d: 'Aquí están escritos todos los nombres. Levanta a un caído con un 30 % de vida, y cura y sella al resto.' }),
        ],
      },
    ],
    tal: [
      [ // 15: técnica
        TAL('Pluma afilada', 'Trazo alcanza 1 casilla más y da 1 de Tinta extra si el objetivo pisa uno de tus glifos.', 'feather', { hech: { 'Trazo': s => ({ ...s, r: [1, 7] }) }, lanza(f, u, c) { if (c.sp.n === 'Trazo' && c.hit[0] && pisa(f, u, c.hit[0])) f.gana(u, 1); } }),
        TAL('Trazo grueso', 'Glifo de poder alcanza 1 casilla más de radio.', 'large-paint-brush', { hech: { 'Glifo de poder': s => ({ ...s, fx: [{ ...s.fx[0], n: 3 }] }) } }),
        TAL('Rechazo doble', 'Runa de rechazo empuja 1 casilla más y deja 2 de Expuesto.', 'push', { hech: { 'Runa de rechazo': s => ({ ...s, fx: [s.fx[0], PON('expuesto', 2, 2), PUSH(4)] }) } }),
      ],
      [ // 35: aguante
        TAL('Piel tatuada', 'Un 12 % más de vida máxima y 3 % más de resistencia.', 'totem-mask', { stats(s) { s.hp *= 1.12; s.res += 3; } }),
        TAL('Refugio', 'Mientras pise uno de sus glifos recibe un 13 % menos de daño.', 'stone-path', { recibe: (f, u) => pisa(f, u, u) ? 13 : 0 }),
        TAL('Contrasello', 'Sello protector también le da a él la mitad del escudo.', 'backup', { hech: { 'Sello protector': s => ({ ...s, fx: [...s.fx, SH(2.2, 2, ME)] }) } }),
      ],
      [ // 60: movilidad y control
        TAL('Paso doble', 'Paso de tinta recarga 1 turno antes y llega 2 casillas más lejos.', 'footsteps', { hech: { 'Paso de tinta': s => ({ ...s, cd: 2, r: [1, 7] }) } }),
        TAL('Letra ligera', 'Si empieza el turno sobre uno de sus glifos, tiene 1 PM y 1 PA más.', 'wingfoot', { turno(f, u) { if (pisa(f, u, u)) { f.pm(u, 1); f.pa(u, 1); } } }),
        TAL('Plomo fundido', 'Glifo de plomo quita 1 PM más y deja 1 de Debilitado.', 'melting-metal', { hech: { 'Glifo de plomo': s => ({ ...s, fx: [{ ...s.fx[0], fx: [s.fx[0].fx[0], RPM(3), PON('debilitado', 1, 2)] }] }) } }),
      ],
      [ // 85: tinta
        TAL('Tintero lleno', 'Empieza cada combate con 4 de Tinta.', 'square-bottle', { stats(s) { s.reci += 4; } }),
        TAL('Pozo hondo', 'Su Tinta máxima sube en 3.', 'well', { stats(s) { s.rec += 3; } }),
        TAL('Nada se pierde', 'Punto final devuelve 1 PA por cada glifo que haga estallar, hasta 2.', 'star-cycle', { inicio(f, u) { u.mem.recicla = 1; } }),
      ],
      [ // 110: combinación
        TAL('Reacción en cadena', 'Si Punto final hace estallar 3 glifos o más, la fuerza extra pasa del 50 % al 95 %.', 'domino-tiles', { inicio(f, u) { u.mem.cadena = 1; } }),
        TAL('Posdata', 'Después de Punto final, el siguiente Glifo de poder o Gran glifo cuesta 2 PA menos.', 'love-letter', { coste: (f, u, c) => u.mem.posdata && /^(Glifo de poder|Gran glifo)$/.test(c.sp.n) ? -2 : 0, lanza(f, u, c) { if (/^(Glifo de poder|Gran glifo)$/.test(c.sp.n)) u.mem.posdata = 0; } }),
        TAL('Gran formato', 'Gran glifo recarga 1 turno antes y Glifo de poder dura 1 turno más.', 'pentagram-rose', { hech: { 'Gran glifo': s => ({ ...s, cd: 3 }), 'Glifo de poder': s => ({ ...s, fx: [{ ...s.fx[0], t: 4 }] }) } }),
      ],
      [ // 170: maestría de cada senda
        { glifomante: TAL('Tinta ardiente', 'Sus glifos dejan 2 de Quemado en vez de 1.', 'fire-bottle', { inicio(f, u) { u.mem.arde = 1; } }),
          custodio: TAL('Cimientos', 'Suelo sagrado reduce el daño un 18 % en vez de un 12 %.', 'stone-block', { inicio(f, u) { u.mem.firme = 1; } }),
          escriba: TAL('Tinta dorada', 'Los sellos curan un 40 % más.', 'gold-stack', { inicio(f, u) { u.mem.dorada = 1; } }) },
        { glifomante: TAL('Doble subrayado', 'Subrayar refuerza un 13 % por punto de Tinta en vez de un 9 %.', 'pencil', { inicio(f, u) { u.mem.doble = 1; } }),
          custodio: TAL('Muralla compartida', 'Muro de runas da a los aliados un 80 % del escudo en vez de un 45 %.', 'brick-wall', { inicio(f, u) { u.mem.muralla = 1; } }),
          escriba: TAL('Letra capitular', 'Glifo de vida alcanza 1 casilla más de radio.', 'flower-star', { hech: { 'Glifo de vida': s => ({ ...s, fx: [{ ...s.fx[0], n: 3 }] }) } }) },
        { glifomante: TAL('Punto y aparte', 'Punto final recarga 1 turno antes.', 'bright-explosion', { hech: { 'Punto final': s => ({ ...s, cd: 1 }) } }),
          custodio: TAL('Desafío grabado', 'Runa de desafío atrae 1 casilla más y recarga 1 turno antes.', 'shouting', { hech: { 'Runa de desafío': s => ({ ...s, cd: 1, fx: [PULL(3), ...s.fx.slice(1)] }) } }),
          escriba: TAL('Fe de erratas', 'Verso reparador quita 1 estado negativo y pone 1 sello.', 'magnifying-glass', { hech: { 'Verso reparador': s => ({ ...s, fx: [...s.fx, QUITA('malos', 1), PON('sello', 1, 3)] }) } }) },
      ],
    ],
  });
}
