// Savia: jardinera del bosque. Recurso: Semillas (brotan solas cada turno; se gastan en regenerar, brotar escudos y rematar).
{
  const regen = (f, w) => f.est(w, 'regeneracion'), infectados = (f, u) => f.enemigos(u).filter(w => f.est(w, 'parasito')).length;
  CLASE({
    id: 'savia', n: 'Savia', els: ['f', 'a'], col: '#e0799c', dif: 2,
    d: 'Donde pisa, brota algo. Siembra vida en los suyos y espinas en los demás, y recoge la cosecha en el momento justo.',
    rec: { n: 'Semillas', max: 5, ico: 'plant-seed', c: '#b6e36b', val: .45, d: 'Brota una al empezar cada turno, y otras con Espina solar y Raíces. Se gastan en Brote, Corteza y en los hechizos de tu senda.' },
    pas: {
      n: 'Raíz viva', ico: 'plant-roots', d: 'Al empezar su turno gana 1 Semilla y cura un poco a los aliados a 2 casillas o menos, incluida ella.',
      turno(f, u) { f.gana(u, 1); for (const w of f.aliados(u, 2)) f.cura(u, w, u.mem.polen ? 1.1 : .6); },
    },
    estados: {
      loto: { n: 'Loto dormido', ico: 'lotus-flower', c: '#ffb3d1', t: 3, val: 1.6, d: 'Se abre y lo cura mucho cuando baja de la mitad de su vida.', herido(f, u, c, b) { if (u.hp > u.mhp * .5 || !b.src) return; f.quita(u, 'loto'); f.texto(u, 'Loto', '#ffb3d1'); f.cura(b.src, u, 4.2); f.pon(b.src, u, 'regeneracion', 2, 3); } },
      parasito: { n: 'Parásito', malo: 1, max: 3, t: 3, dot: '*', p: .5, ico: 'evil-bud', c: '#c58bff', d: 'Una semilla que crece dentro: pierde vida al empezar su turno por cada acumulación.' },
      arbol: { n: 'Árbol madre', ico: 'tree-face', c: '#9fdc6a', t: 2, mod: { res: 15, firme: 1 }, val: 3, d: 'Echa raíces: recibe un 15 % menos de daño, nadie lo mueve y cura a los aliados a 3 casillas al empezar su turno.', turno(f, u) { for (const w of f.aliados(u, 3)) f.heal(w, u.mhp * .035, u, { sec: 1 }); } },
    },
    sp: [
      S('Espina solar', 3, [1, 6], [D('*', 2.7)], { gana: 1, ico: 'thorned-arrow', vfx: ['tiro', '*', { obj: 'pincho' }], d: 'Tu ataque de siempre. Cada espina deja caer una Semilla.' }),
      S('Rocío', 3, [0, 6], [H(2.9), PON('regeneracion', 1, 3)], { pt: 2, ico: 'dew', vfx: ['cura', 'vida'], d: 'Cura ahora y deja la herida regenerándose.' }),
      S('Raíces', 3, [1, 6], [D('*', 1.9), PON('enraizado')], { cd: 3, gana: 1, ico: 'tree-roots', vfx: ['brote', 'vida', { obj: 'raices' }], d: 'El suelo lo agarra por los pies y no lo suelta en un turno.' }),
      S('Brote', 2, [0, 6], [PON('regeneracion', 3, 3)], { gasta: 1, pt: 2, ico: 'sprout', vfx: ['brote', 'vida'], d: 'Una Semilla bien plantada: mucha vida, poco a poco.' }),
      S('Corteza', 2, [0, 6], [SH(3.2, 2, { rec: .7 }), B('res', 8, 2)], { todo: 2, min: 0, cd: 2, ico: 'oak-leaf', vfx: ['escudo', 'vida', { muro: 1 }], d: 'Piel de roble. Gasta hasta 2 Semillas para que sea más gruesa.' }),
      S('Pétalos cortantes', 4, [1, 6], [D('*', 2.7), H(1.7)], { a: ['x', 1], pt: 1, gana: 1, ico: 'flower-twirl', vfx: ['cielo', '*', { lluvia: 'daga', n: 9 }], d: 'Cortan a los enemigos y acarician a los tuyos.' }),
      S('Palabra de aliento', 2, [0, 6], [B('dp', 18, 2), B('pm', 1, 2)], { cd: 3, ico: 'windy-stripes', vfx: ['aura', 'vida', { clip: 'cast' }], d: 'Unas palabras al oído y el aliado pega más y corre más.' }),
      S('Enredadera', 3, [1, 6], [ZONE('glyph', 2, 3, [D('*', 1.6), RPM(2), H(1.5)])], { nl: 1, cd: 3, ico: 'curling-vines', vfx: ['zona', 'vida', { piso: 'raices' }], d: 'Un jardín salvaje: a los tuyos los cura y a los demás los frena y los araña.' }),
    ],
    esp: [
      {
        id: 'floracion', n: 'Floración', rol: 'sanador', el: 'f', rep: { int: 3, vit: 1 }, ico: 'spiral-bloom', tal: [1, 2, 1, 0, 0, 0],
        d: 'Siembra Regeneración en todo el grupo y la hace florecer de golpe cuando alguien lo necesita.',
        juego: 'Mantén a los heridos con Regeneración usando Brote, Rocío y Jardín: tus curas les sientan mejor. Si alguien se hunde, Florecer convierte toda su Regeneración en vida inmediata. Pon el Loto a quien vaya a recibir lo gordo.',
        pas: { n: 'Jardín interior', ico: 'flowers', d: 'Todas sus curas, también la propia Regeneración, curan un 6 % más por cada acumulación de Regeneración que tenga el objetivo.', cura: (f, u, c) => c.w ? 6 * regen(f, c.w) : 0 },
        cum: { n: 'Árbol de la vida', ico: 'fruit-tree', d: 'Todo el grupo empieza el combate con 3 de Regeneración, y Florecer cuesta 1 PA menos.', inicio(f, u) { for (const w of f.aliados(u)) f.pon(u, w, 'regeneracion', 3, 4); }, coste: (f, u, c) => c.sp.n === 'Florecer' ? -1 : 0 },
        sp: [
          S('Florecer', 2, [0, 7], [H(1.5), FN((f, u, w) => { const k = f.quita(w, 'regeneracion'); if (k) { f.texto(w, '¡Florece!', '#ffb3d1'); f.cura(u, w, k * .95); } if (u.mem.polinizar && k > 2) for (const q of f.aliados(u)) if (q !== w && dist(q, w) <= 2) f.pon(u, q, 'regeneracion', 2, 3); }, { ally: 1, val: (f, u, w) => { const k = regen(f, w), m = (w.mhp - w.hp) / (u.du * f.sana(u) * u.cur); return w.hp < w.mhp * .7 ? Math.min(m, k * (.95 + .06 * k)) * 1.2 - k * .4 : -3; } })], { pt: 2, nl: 1, ico: 'lotus', vfx: ['cura', 'vida', { gran: 1.4 }], d: 'Toda la Regeneración del aliado se abre a la vez y lo cura de golpe.' }),
          S('Jardín', 4, [0, 6], [PON('regeneracion', 2, 3), H(1.6)], { a: ['c', 2], nl: 1, cd: 2, gana: 1, val: (f, u, c) => c.hit.filter(w => w.side === u.side && w.hp < w.mhp * .85).length > 1 ? 3 : 0, ico: 'butterfly-flower', vfx: ['cielo', 'vida', { n: 10 }], d: 'Flores para todos los que quepan debajo.' }),
          S('Loto dormido', 2, [0, 6], [PON('loto', 1, 3)], { cd: 3, ico: 'lotus-flower', vfx: ['aura', 'vida'], d: 'Espera cerrado sobre el pecho del aliado. Si baja de la mitad de su vida, se abre y lo cura.' }),
          S('Primavera eterna', 6, [0, 0], [H(4.6), PON('regeneracion', 3, 3), GANA(5)], { a: ['c', 6], cd: 5, val: (f, u) => { const n = f.aliados(u, 6).filter(w => !w.owner && w.hp < w.mhp * .65).length; return n > 1 ? 7 : n ? 2 : -6; }, ico: 'sunflower', vfx: ['cura', 'vida', { clip: 'summon' }], d: 'Llega la primavera de golpe: cura a todo el grupo, lo deja regenerándose y te llena de Semillas.' }),
        ],
      },
      {
        id: 'zarzal', n: 'Zarzal', rol: 'tanque', el: 't', rep: { vit: 1, fue: 1 }, ico: 'thorny-vine', tal: [0, 0, 1, 2, 2, 1],
        d: 'Un matorral que anda. Atrapa a los enemigos entre espinas y se regenera más cuantos más lo rodean.',
        juego: 'Abrazo de zarzas los provoca y los hace sangrar. Rodéate de enemigos: cada uno te da Regeneración. Coraza de espinas gasta tus Semillas en un escudo que pincha, y Tirón de raíces trae y sujeta a quien se escape.',
        pas: { n: 'Matorral', ico: 'crown-of-thorns', d: 'Al empezar su turno gana 1 de Regeneración por cada enemigo a 2 casillas, hasta 2. Quien lo golpea cuerpo a cuerpo se pincha, hasta 2 veces por ronda, y el primer golpe de cada una le da 1 Semilla.', turno(f, u) { u.mem.pincho = u.mem.pinchos = 0; const n = Math.min(2, f.enemigos(u, 2).length); if (n) f.pon(u, u, 'regeneracion', n, 2); }, herido(f, u, c) { if (c.src && !c.src.dead && dist(u, c.src) === 1 && (u.mem.pinchos || 0) < 2) { u.mem.pinchos = (u.mem.pinchos || 0) + 1; f.pega(u, c.src, 1); } if (!u.mem.pincho) { u.mem.pincho = 1; f.gana(u, 1); } } },
        cum: { n: 'Raíces profundas', ico: 'deku-tree', d: 'Mientras tenga Regeneración nadie puede moverlo, y cada turno sus espinas arañan a los enemigos que tenga pegados.', turno(f, u) { if (!regen(f, u)) return; f.mejora(u, u, 'firme', 1, 1); for (const w of f.enemigos(u, 1)) f.pega(u, w, .9); } },
        sp: [
          S('Abrazo de zarzas', 2, [0, 0], [PON('provocado'), PON('sangrado', 1, 3)], { a: ['c', 3], cd: 2, gana: 1, ico: 'thorn-helix', vfx: ['nova', 'vida', { clip: 'taunt', carga: 0 }], d: 'Las zarzas agarran a todos los enemigos cercanos: sangran y solo pueden ir a por ti.' }),
          S('Coraza de espinas', 2, [0, 0], [SHV(3.4, 2, { recv: 1.25, self: 1 }), B('esp', 18, 2, ME)], { todo: 4, min: 0, cd: 2, ico: 'spiked-armor', vfx: ['escudo', 'vida', { clip: 'block' }], d: 'Cada Semilla, hasta 4, hace el escudo más grueso. Parte de cada golpe vuelve a quien lo da.' }),
          S('Tirón de raíces', 3, [1, 6], [D('*', 2.3, { pv: 1.8 }), PULL(5), PON('enraizado')], { lin: 1, pt: 1, cd: 2, ico: 'vine-whip', vfx: ['cadena', 'vida'], d: 'Una liana trae al enemigo a tus pies y lo deja clavado. Pega según tu vida máxima.' }),
          S('Árbol madre', 5, [0, 0], [PON('arbol', 1, 2, ME), SHV(4, 2), PON('provocado')], { a: ['c', 3], cd: 6, val: (f, u) => f.enemigos(u, 3).length > 1 || u.hp < u.mhp * .5 ? 3 : -4, ico: 'tree-face', vfx: ['aura', 'vida', { clip: 'summon', piso: 'raices' }], d: 'Echa raíces y se hace árbol: cubre a los suyos, los cura cada turno y nadie pasa por encima.' }),
        ],
      },
      {
        id: 'marchitar', n: 'Marchitadora', rol: 'dano', el: 'a', rep: { sue: 3, vit: 1 }, ico: 'evil-tree', tal: [0, 0, 0, 0, 2, 2],
        d: 'Planta semillas dentro de los enemigos y espera. Lo que ellos pierden, ella lo gana.',
        juego: 'Siembra Parásitos en todos los que puedas: te curan mientras los consumen. Con 3 o más Semillas, Marchitar golpea más fuerte a quien lleve más Parásitos. Cuando todos estén sembrados, Cosecha los arranca a la vez.',
        pas: { n: 'Savia ajena', ico: 'chalice-drops', d: 'Su Parásito la cura un 20 % del daño que hace. Por cada enemigo infectado hace un 5 % más de daño, hasta un 15 %, y a partir del segundo recibe un 12 % menos por cada uno, hasta un 24 %.', tic(f, u, c) { if (c.id === 'parasito') f.heal(u, c.d * .2, u, { sec: 1 }); }, dano: (f, u) => Math.min(15, 5 * infectados(f, u)), recibe: (f, u) => Math.max(0, Math.min(24, 12 * infectados(f, u) - 12)) },
        cum: { n: 'Raíz podrida', ico: 'dead-wood', d: 'Al empezar su turno, los enemigos con 3 Parásitos pierden 1 PA y 1 PM, y ella gana 1 Semilla por cada uno.', turno(f, u) { for (const w of f.enemigos(u)) if (f.est(w, 'parasito') >= 3) { f.mejora(u, w, 'pa', -1, 1); f.mejora(u, w, 'pm', -1, 1); f.gana(u, 1); } } },
        sp: [
          S('Semilla parásita', 2, [1, 7], [D('*', .5), PON('parasito', 1, 3)], { pt: 2, ico: 'evil-bud', vfx: ['tiro', 'som', { obj: 'piedra' }], d: 'Entra por la piel y echa raíces. Crece hasta 3 veces.' }),
          S('Marchitar', 3, [1, 6], [D('*', 1.2, { rec: .47, con: 'parasito', cada: 10 }), PON('debilitado', 1, 2)], { todo: 5, min: 2, pt: 1, ico: 'leaf-skeleton', vfx: ['cadena', 'som'], d: 'Gasta todas tus Semillas para secarlo por dentro. Duele más cuantos más Parásitos lleve.' }),
          S('Esporas', 4, [1, 6], [D('*', 3.3), PON('parasito', 1, 3)], { a: ['c', 2], nl: 1, cd: 2, gana: 1, ico: 'pollen-dust', vfx: ['nube', 'som'], d: 'Una nube que siembra a todos los que la respiran.' }),
          S('Cosecha', 5, [0, 0], [FN((f, u, w) => { const k = f.quita(w, 'parasito'); if (!k) return; f.ev.push({ t: 'boom', x: w.x, y: w.y, n: 0, e: 'a' }); f.pega(u, w, 1.75 * k); f.gana(u, 1); u.mem.siega = (u.mem.siega || 0) + k; }, { foe: 1, pega: 1, val: (f, u, w) => { const k = f.est(w, 'parasito'); return k > 1 ? 1.75 * k - k * .6 : 0; } }), FN((f, u) => { if (u.mem.siega) f.cura(u, u, .5 * u.mem.siega); u.mem.siega = 0; }, { val: 0 })], { a: ['c', 8], cd: 4, val: (f, u) => f.enemigos(u, 8).reduce((n, w) => n + f.est(w, 'parasito'), 0) > 3 ? 0 : -9, ico: 'reaper-scythe', vfx: ['nova', 'som', { clip: 'spin' }], d: 'Arranca de golpe todos los Parásitos a 8 casillas. Cada uno estalla en su enemigo y te devuelve vida.' }),
        ],
      },
    ],
    tal: [
      [ // 15: técnica
        TAL('Espina clavada', 'Espina solar deja 1 de Sangrado.', 'thorny-tentacle', { hech: { 'Espina solar': s => ({ ...s, fx: [...s.fx, PON('sangrado', 1, 3)] }) } }),
        TAL('Rocío del alba', 'Rocío limpia además 1 estado negativo y cura un 10 % más.', 'droplets', { hech: { 'Rocío': s => ({ ...s, fx: [H(3.2), s.fx[1], QUITA('malos', 1)] }) } }),
        TAL('Tallo largo', 'Espina solar, Raíces y Rocío alcanzan 2 casillas más.', 'bamboo', { alcance: (f, u, c) => /^(Espina solar|Raíces|Rocío)$/.test(c.sp.n) ? 2 : 0 }),
      ],
      [ // 35: aguante
        TAL('Madera noble', 'Un 12 % más de vida máxima y 3 % más de resistencia.', 'oak', { stats(s) { s.hp *= 1.12; s.res += 3; } }),
        TAL('Resina', 'Corteza dura 1 turno más y recarga 1 turno antes.', 'amber-mosquito', { hech: { 'Corteza': s => ({ ...s, cd: 1, fx: [{ ...s.fx[0], t: 3 }, { ...s.fx[1], t: 3 }] }) } }),
        TAL('Polen dulce', 'Raíz viva cura casi el doble.', 'dandelion-flower', { inicio(f, u) { u.mem.polen = 1; } }),
      ],
      [ // 60: movilidad y control
        TAL('Paso del bosque', '1 PM más, siempre.', 'forest', { stats(s) { s.pm += 1; } }),
        TAL('Raíces hondas', 'Raíces recarga 1 turno antes y quita además 1 PA.', 'root-tip', { hech: { 'Raíces': s => ({ ...s, cd: 2, fx: [...s.fx, RPA(1)] }) } }),
        TAL('Selva', 'Enredadera ocupa 1 casilla más de radio y dura 1 turno más.', 'high-grass', { hech: { 'Enredadera': s => ({ ...s, fx: [{ ...s.fx[0], n: 3, t: 4 }] }) } }),
      ],
      [ // 85: semillas
        TAL('Semillero', 'Empieza cada combate con 3 Semillas y su máximo sube en 1.', 'seedling', { stats(s) { s.reci += 3; s.rec += 1; } }),
        TAL('Abono', 'Al gastar 3 Semillas o más de una vez, recupera 1 PA.', 'plant-watering', { lanza(f, u, c) { if (c.gastado >= 3) f.pa(u, 1); } }),
        TAL('Rebrote', 'Al gastar Semillas hay un 35 % de probabilidad de recuperar 1.', 'sprout-disc', { lanza(f, u, c) { if (c.gastado && f.prob(35)) f.gana(u, 1); } }),
      ],
      [ // 110: combinación
        TAL('Lluvia de flores', 'Pétalos cortantes deja 2 de Regeneración a los aliados que toca.', 'falling-leaf', { hech: { 'Pétalos cortantes': s => ({ ...s, fx: [...s.fx, PON('regeneracion', 2, 3)] }) } }),
        TAL('Ciclo natural', 'Raíces adelanta 1 turno la recarga de Corteza y Enredadera.', 'cycle', { lanza(f, u, c) { if (c.sp.n === 'Raíces') { f.cd(u, 'Corteza', 1); f.cd(u, 'Enredadera', 1); } } }),
        TAL('Zarzamora', 'Hace un 14 % más de daño a los enemigos que sangran o están enraizados.', 'elderberry', { dano: (f, u, c) => c.w && (f.est(c.w, 'sangrado') || f.est(c.w, 'enraizado')) ? 14 : 0 }),
      ],
      [ // 170: maestría de cada senda
        { floracion: TAL('Polinizar', 'Si Florecer consume 3 o más de Regeneración, deja 2 a los aliados a 2 casillas.', 'tree-beehive', { inicio(f, u) { u.mem.polinizar = 1; } }),
          zarzal: TAL('Savia espesa', 'Coraza de espinas cura además un 1 % de su vida por cada Semilla gastada.', 'drop', { lanza(f, u, c) { if (c.sp.n === 'Coraza de espinas' && c.gastado) f.heal(u, u.mhp * .01 * c.gastado, u, { sec: 1 }); } }),
          marchitar: TAL('Siembra doble', 'Semilla parásita puede usarse 3 veces por turno.', 'apple-seeds', { hech: { 'Semilla parásita': s => ({ ...s, pt: 3 }) } }) },
        { floracion: TAL('Loto real', 'Loto dormido recarga 1 turno antes y dura 2 turnos más.', 'lily-pads', { hech: { 'Loto dormido': s => ({ ...s, cd: 2, fx: [PON('loto', 1, 5)] }) } }),
          zarzal: TAL('Espinas largas', 'Coraza de espinas devuelve un 14 % más de daño.', 'spiked-shell', { hech: { 'Coraza de espinas': s => ({ ...s, fx: [s.fx[0], B('esp', 32, 2, ME)] }) } }),
          marchitar: TAL('Podredumbre', 'Marchitar deja además 1 Parásito y quita la mitad de las curas al objetivo.', 'mushrooms', { hech: { 'Marchitar': s => ({ ...s, fx: [...s.fx, PON('parasito', 1, 3), PON('desgarro')] }) } }) },
        { floracion: TAL('Jardín eterno', 'Jardín alcanza 1 casilla más y recarga 1 turno antes.', 'vanilla-flower', { hech: { 'Jardín': s => ({ ...s, a: ['c', 3], cd: 1 }) } }),
          zarzal: TAL('Bosque andante', 'Árbol madre dura 1 turno más y recarga 1 turno antes.', 'willow-tree', { hech: { 'Árbol madre': s => ({ ...s, cd: 5, fx: [PON('arbol', 1, 3, ME), ...s.fx.slice(1)] }) } }),
          marchitar: TAL('Segunda cosecha', 'Cosecha recarga 1 turno antes y, al matar, ella recupera 2 Semillas.', 'wheat', { hech: { 'Cosecha': s => ({ ...s, cd: 3 }) }, mata(f, u) { f.gana(u, 2); } }) },
      ],
    ],
  });
}
