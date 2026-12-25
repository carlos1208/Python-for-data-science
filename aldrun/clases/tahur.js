// Tahúr: jugador profesional. Recurso: Mano (cartas que roba con cada crítico y cada apuesta; se juegan todas de golpe).
{
  const azarCrit = (f, u, c) => f.prob(u.crit + f.sum(u, 'crit') + f.num(u, 'critico', c || {}));
  const naipe = (f, u, w, p, c) => { const cr = azarCrit(f, u, c); f.hurt(w, f.calc(u, { k: 'dmg', e: '*', p }, w, c) * (cr ? u.mcrit : 1), u.el, u, cr, { sec: 1 }); return cr; };
  const sigue = (f, u, w) => !w.dead ? w : f.enemigos(u).filter(q => dist(q, w) <= 3).sort((a, b) => dist(a, w) - dist(b, w))[0]; // las cartas que sobran van a otro
  const espera = u => 1 + Math.min(100, u.crit) / 100 * (u.mcrit - 1); // lo que vale de media una carta, contando el crítico
  const senuelos = (f, u) => f.units.filter(w => !w.dead && w.owner === u);
  const hueco = (f, c) => DIRS.map(([x, y]) => ({ x: c.x + x, y: c.y + y })).filter(q => !f.solid(q.x, q.y) && !f.at(q.x, q.y));
  const peor = (f, u, no = []) => f.aliados(u).filter(w => w.hp < w.mhp && !no.includes(w)).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0];
  CLASE({
    id: 'tahur', n: 'Tahúr', els: ['a', 'v'], col: '#d0a22c', dif: 2,
    d: 'Convierte cada turno en una partida. Marca cartas, carga dados y siempre guarda algo en la manga.',
    rec: { n: 'Mano', max: 5, ico: 'poker-hand', c: '#ffd75e', val: .5, d: 'Cartas en la mano. Roba una con cada golpe crítico, hasta 2 por turno, y otras con sus apuestas. Se juegan todas a la vez.' },
    pas: { n: 'Mano caliente', ico: 'card-ace-spades', d: 'Tiene un 10 % más de crítico y sus críticos hacen un 65 % más de daño en vez de un 40 %.', stats(s) { s.crit += 10; s.mcrit = 1.65; }, turno(f, u) { u.mem.robadas = 0; }, golpe(f, u, c) { if (c.crit && (u.mem.robadas || 0) < 2) { u.mem.robadas = (u.mem.robadas || 0) + 1; f.gana(u, 1); if (u.mem.cobra) f.heal(u, u.mhp * .03, u, { sec: 1 }); } } },
    estados: {
      rojo: { n: 'Todo al rojo', ico: 'dice-fire', c: '#ff5a5a', t: 2, val: 1.5, d: 'Su próximo ataque será crítico seguro.', critico: () => 100, lanza(f, u, c) { if (c.sp.fx.some(q => q.k === 'dmg' || q.carta)) f.quita(u, 'rojo'); } },
      comodin: { n: 'Comodín', oculto: 1, t: 999, ico: 'card-joker', c: '#ffd75e', d: 'La primera vez que baje del 35 % de vida, el comodín lo cura.', herido(f, u, c, b) { if (u.hp > u.mhp * .35 || !b.src || b.src.dead) return; f.quita(u, 'comodin'); f.texto(u, '¡Comodín!', '#ffd75e'); f.heal(u, u.mhp * .25, b.src, { sec: 1 }); } },
    },
    inv: {
      senuelo: { n: 'Señuelo', look: 'copia', hp: .2, du: .3, pa: 6, pm: 3, ame: 3, vida: 3, sp: [S('Mueca', 3, [0, 0], [PON('provocado')], { a: ['c', 2], cd: 2, vfx: ['nova', 'luz'] }), S('Naipe', 3, [1, 4], [D('v', 1.6)], { vfx: ['tiro', 'luz', { obj: 'carta' }] })], pas: { cae(f, w) { const u = w.owner; if (!u || u.dead) return; f.ev.push({ t: 'boom', x: w.x, y: w.y, n: 1, e: 'v' }); for (const q of f.enemigos(w, 1)) { f.pega(u, q, u.mem.truco ? 2.6 : 1.3); f.pon(u, q, 'debilitado', 1, 2); } f.gana(u, 1); } } },
    },
    sp: [
      S('Carta marcada', 3, [1, 6], [D('*', 2.8, { w: .3 }), PON('marca', 1, 3)], { gana: 1, ico: 'card-ace-clubs', vfx: ['tiro', '*', { obj: 'carta' }], d: 'Vuela recta, corta y deja una señal que solo tú sabes leer.' }),
      S('Cara o cruz', 3, [1, 4], [D('*', 1.5, { w: .1 }), FN((f, u, w) => { if (f.prob(u.mem.moneda || 50)) { f.texto(w, 'Cara', '#ffd75e'); f.pega(u, w, 3.4); } else { f.texto(u, 'Cruz', '#d8dce8'); f.gana(u, 2); f.pa(u, 1); } }, { foe: 1, pega: 1, val: (f, u) => { const p = (u.mem.moneda || 50) / 100; return p * 3.4 + (1 - p) * 1.8; } })], { pt: 1, ico: 'coinflip', vfx: ['tiro', 'luz', { obj: 'piedra', gira: 1 }], d: 'Si sale cara, el golpe es enorme. Si sale cruz, robas 2 cartas y recuperas 1 PA.' }),
      S('Trébol', 2, [0, 5], [B('crit', 18, 2)], { cd: 3, gana: 1, ico: 'clover', vfx: ['aura', 'vida', { clip: 'cast' }], d: 'Le pasas tu suerte a alguien. Tú tienes de sobra.' }),
      S('Farol', 2, [1, 6], [PON('debilitado', 2, 2), RPM(1)], { cd: 2, gana: 1, val: (f, u) => u.rol === 'dano' ? .3 : .9, ico: 'double-face-mask', vfx: ['aura', 'som', { clip: 'taunt' }], d: 'Una mirada, una media sonrisa y el rival ya no sabe qué tiene en la mano.' }),
      S('Dados cargados', 4, [1, 6], [FN((f, u, w, c) => { const tira = () => 1 + Math.floor(f.rnd() * 6), mano = () => [tira(), tira()]; let d = mano(); if (u.mem.plomo) { const e = mano(); if (e[0] + e[1] > d[0] + d[1]) d = e; } const doble = d[0] === d[1]; f.ev.push({ t: 'txt', u, s: doble ? `¡Dobles de ${d[0]}!` : `${d[0]} y ${d[1]}`, c: '#ffd75e' }); const l = c.hit.filter(q => q.side !== u.side); for (let k = 0; k < (doble ? 2 : 1); k++) for (const q of l) if (!q.dead) { const cr = azarCrit(f, u, c); f.hurt(q, f.calc(u, { k: 'dmg', e: '*', p: 1.2 + .3 * (d[0] + d[1]) }, q, c) * (cr ? u.mcrit : 1), u.el, u, cr, { c }); } }, { carta: 1, val: (f, u, w, c) => c.hit.filter(q => q.side !== u.side).reduce((s, q) => s + Math.min(q.hp, f.calc(u, { k: 'dmg', e: '*', p: 3.8 * espera(u) }, q, c)), 0) / (u.du * f.best(u)) })], { a: ['c', 1], pt: 1, gana: 1, ico: 'rolling-dices', vfx: ['tiro', '*', { obj: 'dado', gira: 1 }], d: 'Dos dados: cuanto más saques, más fuerte pegan. Los dobles golpean dos veces.' }),
      S('Cambio de asiento', 2, [1, 5], [SWAP], { cd: 3, nl: 1, ico: 'magic-hat', vfx: ['permuta', 'luz'], d: 'Donde estabas tú ahora hay otro. Nadie ha visto nada.' }),
      S('Todo al rojo', 2, [0, 0], [PON('rojo', 1, 2, ME)], { cd: 3, gana: 1, ico: 'dice-fire', vfx: ['aura', 'san', { clip: 'cheer' }], d: 'Tu próximo ataque será crítico. Sin trampa. Bueno, con un poco.' }),
      S('Póquer', 5, [1, 6], [FN((f, u, w, c) => { for (let i = 0; i < (u.mem.repoquer ? 5 : 4) && !f.over; i++) { w = sigue(f, u, w); if (!w) break; naipe(f, u, w, 1.5, c); } }, { foe: 1, carta: 1, pega: 1, val: (f, u) => (u.mem.repoquer ? 5 : 4) * 1.5 * espera(u) })], { cd: 2, ico: 'poker-hand', vfx: ['tiro', '*', { obj: 'carta', n: 4 }], d: 'Cuatro cartas, cuatro golpes, y cada una puede ser crítica. Si el objetivo cae, las que queden van al enemigo más cercano.' }),
    ],
    esp: [
      {
        id: 'fullero', n: 'Fullero', rol: 'dano', el: 'a', rep: { sue: 3, vit: 1 }, ico: 'card-joker', tal: [0, 0, 0, 2, 0, 0],
        d: 'No cree en la suerte: la fabrica. Encadena críticos y suelta la mano entera cuando el rival ya ha perdido.',
        juego: 'Marca al objetivo con tus cartas y cambia esas marcas por cartas con Mano sucia. Con 4 o 5 en la mano juega Escalera de color. As en la manga te la vuelve a llenar, y Todo al rojo asegura el crítico de Bote final.',
        pas: { n: 'Tramposo', ico: 'robber-hand', d: 'Tiene un 4 % más de crítico y hace un 5 % más de daño por cada marca que lleve el objetivo. Cada enemigo que tumba le da 2 cartas y le cura un 10 % de su vida.', mata(f, u) { f.gana(u, 2); f.heal(u, u.mhp * .1, u, { sec: 1 }); }, critico: (f, u, c) => c.hit && c.hit[0] ? 4 * f.est(c.hit[0], 'marca') : 0, dano: (f, u, c) => c.w ? 5 * f.est(c.w, 'marca') : 0 },
        cum: { n: 'La banca pierde', ico: 'coins-pile', d: 'La primera vez en cada turno que hace 2 críticos, recupera 2 PA y roba 1 carta.', turno(f, u) { u.mem.banca = 0; }, golpe(f, u, c) { if (c.crit && ++u.mem.banca === 2 && f.cur === u) { f.texto(u, 'La banca pierde', '#ffd75e'); f.pa(u, 2); f.gana(u, 1); } } },
        sp: [
          S('Escalera de color', 3, [1, 6], [FN((f, u, w, c) => { let p = u.mem.real ? 1.4 : 1.25; for (let i = 0; i < c.gastado && !f.over; i++) { w = sigue(f, u, w); if (!w) break; if (naipe(f, u, w, p, c)) p *= 1.12; } }, { foe: 1, carta: 1, pega: 1, val: (f, u, w, c) => c.gastado * 1.35 * espera(u) })], { todo: 9, min: 2, pt: 1, ico: 'card-king-spades', vfx: ['tiro', '*', { obj: 'carta', n: 5 }], d: 'Juega toda tu Mano: un golpe por carta. Cada crítico hace más fuerte a las siguientes. Si el objetivo cae, las que queden van al más cercano.' }),
          S('As en la manga', 1, [0, 0], [GANA(3), B('crit', 15, 1, ME)], { cd: 3, val: (f, u) => u.rec < 3 ? 2 : u.rec < 4 ? .8 : -3, ico: 'ace', vfx: ['aura', 'luz', { clip: 'cast' }], d: 'Robas 3 cartas de golpe y te crece la suerte. ¿De dónde han salido? No preguntes.' }),
          S('Mano sucia', 3, [1, 5], [D('*', 2.9), PON('expuesto', 2, 2), FN((f, u, w) => { const n = f.quita(w, 'marca', 9); if (n) f.gana(u, n); }, { foe: 1, val: (f, u, w) => Math.min(f.est(w, 'marca'), u.recMax - u.rec) * .55 - f.est(w, 'marca') * .25 })], { cd: 2, ico: 'cloak-dagger', vfx: ['tiro', 'som', { obj: 'daga' }], d: 'Le quita las marcas al objetivo y roba una carta por cada una. Lo deja con la guardia abierta.' }),
          S('Bote final', 6, [1, 8], [D('*', 7, { w: .4 }), FN((f, u, w, c) => { if (!c.crit) return; f.texto(u, '¡Bote!', '#ffd75e'); f.gana(u, 3); for (const q of [w, ...f.enemigos(u).filter(q => q !== w && dist(q, w) <= 2)]) f.pega(u, q, q === w ? 3.2 : 2); }, { foe: 1, val: (f, u, w, c) => f.est(u, 'rojo') ? 4 : 1.2 })], { cd: 4, ico: 'two-coins', vfx: ['cielo', 'luz', { lluvia: 'moneda', n: 24, gran: 1.4 }], d: 'La apuesta más grande de la noche. Si es crítico, robas 3 cartas y cae otra lluvia de monedas, también sobre los enemigos a 2 casillas.' }),
        ],
      },
      {
        id: 'farolero', n: 'Farolero', rol: 'tanque', el: 'v', rep: { agi: 1, vit: 1 }, ico: 'magick-trick', tal: [1, 0, 0, 0, 0, 1],
        d: 'Pégale, si sabes cuál es. Llena la mesa de señuelos y hace que todos los golpes caigan en el sitio equivocado.',
        juego: 'Ten siempre un Señuelo en pie: provoca, se lleva los golpes y al romperse debilita. ¡Aquí estoy! junta a los enemigos y Doblar la apuesta convierte tu Mano en escudo. Cambio de asiento te saca de cualquier esquina.',
        pas: { n: 'Nada por aquí', ico: 'mirror-mirror', d: 'Esquiva un 8 % de los golpes y otro 7 % por cada señuelo en pie. Cada golpe que esquiva le da 1 carta.', esquiva: (f, u) => 8 + 7 * senuelos(f, u).length, esquivo(f, u) { f.gana(u, 1); } },
        cum: { n: 'Nunca estuvo ahí', ico: 'domino-mask', d: 'Una vez por combate, el golpe mortal resulta haberle dado a un señuelo: vuelve con un 18 % de vida y dos copias a su lado.', salva(f, u) { if (u.mem.nunca) return; u.mem.nunca = 1; u.hp = 1; f.texto(u, 'Nunca estuvo ahí', '#ffd75e'); f.heal(u, u.mhp * .18, null); for (const l of hueco(f, u).slice(0, 2)) f.summon(u, { id: 'senuelo' }, l); } },
        sp: [
          S('Señuelo', 2, [1, 3], [SUM('senuelo')], { free: 1, cd: 2, gana: 1, vinv: 4.5, ico: 'cloaked-figure-on-horseback', vfx: ['invoca', 'luz', { clip: 'cast' }], d: 'Una copia tuya con muy mala educación. Dura 3 turnos y estalla al romperse.' }),
          S('¡Aquí estoy!', 2, [0, 0], [PON('provocado'), SHV(4, 1, ME)], { a: ['c', 3], cd: 2, gana: 1, ico: 'jester-hat', vfx: ['nova', 'luz', { clip: 'taunt', carga: 0 }], d: 'Reverencia, burla y a correr. Todos los enemigos cercanos van a por él.' }),
          S('Doblar la apuesta', 2, [0, 0], [FN((f, u, w, c) => { const cara = f.prob(u.mem.segura ? 75 : 50); f.texto(u, cara ? '¡Doble!' : 'Sencillo', '#ffd75e'); f.shield(u, u.mhp * (2.3 + c.gastado) / 100 * (cara ? 2 : 1), 2, u); }, { val: (f, u, w, c) => f.enemigos(u, 6).length && f.sum(u, 'sh') < u.mhp * .08 ? (2.3 + c.gastado) * 1.5 * u.mhp / 100 / (u.du * f.best(u)) : 0 })], { todo: 5, min: 1, cd: 2, ico: 'coins', vfx: ['escudo', 'luz', { clip: 'block' }], d: 'Un escudo que crece con cada carta. La mitad de las veces, además, sale doble.' }),
          S('Casa llena', 5, [0, 0], [PON('provocado'), SHV(6, 2, ME), FN((f, u) => { for (const l of hueco(f, u).slice(0, 3)) f.summon(u, { id: 'senuelo' }, l); }, { val: (f, u) => 3 * hueco(f, u).slice(0, 3).length })], { a: ['c', 3], cd: 6, ico: 'three-friends', vfx: ['nova', 'luz', { clip: 'summon' }], d: 'De pronto hay cuatro como él, y los cuatro se ríen igual.' }),
        ],
      },
      {
        id: 'crupier', n: 'Crupier', rol: 'sanador', el: 'f', rep: { int: 3, vit: 1 }, ico: 'card-queen-hearts', tal: [0, 0, 1, 0, 2, 0],
        d: 'Reparte cartas a los suyos y todas son buenas. Lo que le sobra a uno le toca al siguiente.',
        juego: 'Carta de corazones es tu cura de diario y además roba. Con la Mano llena, Mano de corazones reparte una cura por carta a quien peor esté. Reparto da a cada aliado algo distinto: útil siempre, nunca lo mismo.',
        pas: { n: 'Reparto justo', ico: 'card-10-hearts', d: 'Sus curas directas rebotan al siguiente aliado más herido con un 35 % de su fuerza. Sus críticos curan un 65 % más.', curado(f, u, c) { if (!c.w || c.hot) return; const w = peor(f, u, [c.w]); if (w) f.heal(w, (c.v + c.sobra) * (u.mem.rebote ? .55 : .35), u, { sec: 1 }); } },
        cum: { n: 'Comodín', ico: 'card-joker', d: 'Cada aliado empieza el combate con un comodín: la primera vez que baje del 35 % de vida, se cura un 25 %.', inicio(f, u) { for (const w of f.aliados(u)) if (!w.owner) f.pon(u, w, 'comodin', 1, 999); } },
        sp: [
          S('Carta de corazones', 3, [0, 6], [H(3.5)], { pt: 2, gana: 1, ico: 'card-ace-hearts', vfx: ['tiro', 'vida', { obj: 'carta' }], d: 'Llega justo a la mano que más la necesita.' }),
          S('Mano de corazones', 3, [0, 0], [FN((f, u, w, c) => { for (let i = 0; i < c.gastado; i++) { const q = peor(f, u); if (q) f.cura(u, q, u.mem.sobra ? 2.2 : 1.85); } }, { val: (f, u, w, c) => { const m = f.aliados(u).reduce((n, q) => n + (q.owner ? 0 : q.mhp - q.hp), 0) / (u.du * f.best(u)); return Math.min(m, c.gastado * 1.85 * u.cur) * 1.3; } })], { todo: 9, min: 2, pt: 1, ico: 'card-10-hearts', vfx: ['cura', 'vida', { clip: 'cast' }], d: 'Juega toda tu Mano: una cura por carta, siempre para el aliado que peor esté, a cualquier distancia.' }),
          S('Reparto', 4, [0, 0], [FN((f, u, w) => { const n = u.mem.mesa ? 2 : 1; for (let i = 0; i < n; i++) { const k = f.rnd() * 4 | 0; if (k === 0) { f.texto(w, 'Corazones', '#ff8fa3'); f.cura(u, w, 3.4); } else if (k === 1) { f.texto(w, 'Picas', '#c9d3e8'); f.escuda(u, w, 4.6, 2); } else if (k === 2) { f.texto(w, 'Tréboles', '#9fe08a'); f.mejora(u, w, 'crit', 20, 2); f.cura(u, w, 1.4); } else { f.texto(w, 'Diamantes', '#8fd8ff'); f.mejora(u, w, 'pa', 1, 1); f.cura(u, w, 1.4); } } }, { ally: 1, val: (f, u, w) => (w.owner ? .3 : 1) * (w.hp < w.mhp * .8 ? 2.6 : 1.4) * (u.mem.mesa ? 2 : 1) })], { a: ['c', 6], cd: 2, gana: 1, ico: 'card-play', vfx: ['aura', 'luz', { clip: 'cast' }], d: 'Una carta para cada aliado: corazones curan, picas protegen, tréboles dan suerte y diamantes, 1 PA.' }),
          S('Repóquer de ases', 6, [0, 0], [H(4.8), B('crit', 20, 2), GANA(5)], { a: ['c', 6], cd: 5, val: (f, u) => { const n = f.aliados(u, 6).filter(w => !w.owner && w.hp < w.mhp * .6).length; return n > 1 ? 7 : n ? 2 : -7; }, ico: 'card-ace-diamonds', vfx: ['cura', 'luz', { clip: 'summon' }], d: 'La jugada imposible. Cura a todo el grupo, le da suerte y te deja la Mano llena.' }),
        ],
      },
    ],
    tal: [
      [ // 15: técnica
        TAL('Baraja trucada', 'Carta marcada deja 2 marcas y alcanza 1 casilla más.', 'card-random', { hech: { 'Carta marcada': s => ({ ...s, r: [1, 7], fx: [s.fx[0], PON('marca', 2, 3)] }) } }),
        TAL('Moneda de dos caras', 'Cara o cruz sale cara el 75 % de las veces.', 'crown-coin', { inicio(f, u) { u.mem.moneda = 75; } }),
        TAL('Dados de plomo', 'Dados cargados se tira dos veces y se queda con la mejor.', 'inverted-dice-6', { inicio(f, u) { u.mem.plomo = 1; } }),
      ],
      [ // 35: aguante
        TAL('Chaleco doble', 'Un 12 % más de vida máxima y 3 % más de resistencia.', 'leather-vest', { stats(s) { s.hp *= 1.12; s.res += 3; } }),
        TAL('Suerte del tonto', 'Esquiva un 9 % de los golpes por pura casualidad.', 'banana-peel', { esquiva: () => 9 }),
        TAL('Cobrar la apuesta', 'Cada carta que roba con un crítico le cura un 3 % de su vida.', 'receive-money', { inicio(f, u) { u.mem.cobra = 1; } }),
      ],
      [ // 60: movilidad y control
        TAL('Pies ligeros', '1 PM más, siempre.', 'wingfoot', { stats(s) { s.pm += 1; } }),
        TAL('Juego de manos', 'Cambio de asiento cuesta 1 PA menos, recarga 1 turno antes y da 1 carta.', 'juggler', { hech: { 'Cambio de asiento': s => ({ ...s, ap: 1, cd: 2, gana: 1 }) } }),
        TAL('Farol redondo', 'Farol afecta también a los enemigos que el objetivo tenga al lado.', 'drama-masks', { hech: { 'Farol': s => ({ ...s, a: ['c', 1] }) } }),
      ],
      [ // 85: mano
        TAL('Mano inicial', 'Empieza cada combate con 4 cartas.', 'card-draw', { stats(s) { s.reci += 4; } }),
        TAL('Sexta carta', 'Su Mano máxima sube en 2.', 'card-pickup', { stats(s) { s.rec += 2; } }),
        TAL('Descarte', 'Al jugar 4 cartas o más de una vez, recupera 1 PA y roba 1 carta.', 'card-discard', { lanza(f, u, c) { if (c.gastado >= 4) { f.pa(u, 1); f.gana(u, 1); } } }),
      ],
      [ // 110: combinación
        TAL('Rojo y negro', 'Todo al rojo recarga 1 turno antes y da 1 carta más.', 'suits', { hech: { 'Todo al rojo': s => ({ ...s, cd: 2, gana: 2 }) } }),
        TAL('Quinta carta', 'Póquer lanza una carta más.', 'card-exchange', { inicio(f, u) { u.mem.repoquer = 1; } }),
        TAL('Trébol de cuatro hojas', 'Trébol dura 1 turno más y cura un poco a quien lo recibe.', 'shamrock', { hech: { 'Trébol': s => ({ ...s, fx: [B('crit', 18, 3), H(2)] }) } }),
      ],
      [ // 170: maestría de cada senda
        { fullero: TAL('Escalera real', 'Las cartas de Escalera de color pegan un 12 % más.', 'card-queen-spades', { inicio(f, u) { u.mem.real = 1; } }),
          farolero: TAL('Truco final', 'Los señuelos estallan con el doble de fuerza.', 'firework-rocket', { inicio(f, u) { u.mem.truco = 1; } }),
          crupier: TAL('Corazones de sobra', 'Las cartas de Mano de corazones curan un 20 % más.', 'nested-hearts', { inicio(f, u) { u.mem.sobra = 1; } }) },
        { fullero: TAL('Contar cartas', 'As en la manga recarga 1 turno antes y da 1 carta más.', 'abacus', { hech: { 'As en la manga': s => ({ ...s, cd: 2, fx: [GANA(4), s.fx[1]] }) } }),
          farolero: TAL('Apuesta segura', 'Doblar la apuesta sale doble el 75 % de las veces.', 'dice-shield', { inicio(f, u) { u.mem.segura = 1; } }),
          crupier: TAL('Rebote largo', 'Sus curas rebotan con un 55 % de su fuerza en vez de un 35 %.', 'bouncing-spring', { inicio(f, u) { u.mem.rebote = 1; } }) },
        { fullero: TAL('Bote acumulado', 'Bote final recarga 1 turno antes y roba 1 carta aunque no sea crítico.', 'open-treasure-chest', { hech: { 'Bote final': s => ({ ...s, cd: 3, gana: 1 }) } }),
          farolero: TAL('Doble o nada', 'Señuelo recarga 1 turno antes.', 'backup', { hech: { 'Señuelo': s => ({ ...s, cd: 1 }) } }),
          crupier: TAL('Todo sobre la mesa', 'Reparto da dos cartas a cada aliado y recarga 1 turno después.', 'round-table', { inicio(f, u) { u.mem.mesa = 1; }, hech: { 'Reparto': s => ({ ...s, cd: 3 }) } }) },
      ],
    ],
  });
}
