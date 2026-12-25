// Sanguino: guerrero de sangre. Recurso: Furia (la da herir, ser herido y pagar con su propia vida).
{
  const falta = u => 1 - u.hp / u.mhp;
  const paga = (f, u, pct) => { const v = Math.min(u.hp - 1, Math.round(u.mhp * pct / 100)); if (v <= 0) return 0; u.hp -= v; f.ev.push({ t: 'dmg', u, v, e: 't', hp: u.hp, propio: 1 }); return v; };
  CLASE({
    id: 'sanguino', n: 'Sanguino', els: ['t', 'v'], col: '#8f2436', dif: 2,
    d: 'Su vida es su arma. La gasta, la roba y la recupera, y cuanto más cerca está del final, más miedo da.',
    rec: { n: 'Furia', max: 10, ico: 'enrage', c: '#ff4b4b', val: .13, d: 'La dan sus golpes, los que recibe y el Pacto de sangre. Se gasta en los hechizos de tu senda.' },
    pas: { n: 'Sangre caliente', ico: 'bleeding-heart', d: 'Hace hasta un 30 % más de daño según la vida que le falte. Gana 1 de Furia con cada golpe que recibe, hasta 3 por ronda.', dano: (f, u) => 30 * falta(u), turno(f, u) { u.mem.golpes = 0; }, herido(f, u) { if ((u.mem.golpes || 0) < 3) { u.mem.golpes = (u.mem.golpes || 0) + 1; f.gana(u, 1); } } },
    estados: {
      deuda: { n: 'Hermano de sangre', ico: 'linked-rings', c: '#ff6b7a', t: 3, val: 1.8, d: 'Cuando el Sanguino hiere a un enemigo, este aliado se cura por una parte del daño.' },
    },
    sp: [
      S('Hachazo', 3, [1, 1], [D('*', 3.5)], { gana: 2, ico: 'battle-axe', vfx: ['golpe', '*', { s: 1.2 }], d: 'Sencillo, directo y lleno de rabia.' }),
      S('Sed', 3, [1, 1], [D('*', 2.7, { ls: .45 })], { pt: 1, gana: 1, ico: 'fangs', vfx: ['golpe', 'san', { clip: 'stab' }], d: 'Bebe de la herida: recuperas casi la mitad de lo que quitas.' }),
      S('Pacto de sangre', 1, [0, 0], [{ k: 'cost', v: 7, self: 1 }, B('dp', 18, 1, ME)], { cd: 2, gana: 4, val: (f, u) => u.hp > u.mhp * (u.rol === 'sanador' ? .85 : .55) ? .4 : -4, ico: 'sacrificial-dagger', vfx: ['aura', 'san', { clip: 'taunt' }], d: 'Un corte en la palma. Duele, y eso es justo lo que buscas.' }),
      S('Gancho de carne', 3, [2, 6], [D('*', 1.9), PULL(6), PON('sangrado', 1, 3)], { lin: 1, pt: 1, cd: 1, gana: 1, ico: 'meat-hook', vfx: ['cadena', 'san'], d: 'Nadie se queda lejos mucho tiempo.' }),
      S('Remolino', 4, [0, 0], [D('*', 3), PON('sangrado', 1, 3)], { a: ['c', 1], pt: 1, gana: 2, ico: 'spinning-blades', vfx: ['golpe', '*', { s: 1.8, clip: 'spin', n: 3 }], d: 'Gira con el hacha por delante y abre a todos los que tenga cerca.' }),
      S('Salto feroz', 3, [1, 5], [TP, D('*', 2.2)], { a: ['c', 1], free: 1, nl: 1, cd: 3, gana: 1, ico: 'jump-across', vfx: ['salto', 'san'], d: 'Cae en medio y pregunta después.' }),
      S('Piel de cicatrices', 2, [0, 0], [B('res', 11, 2, ME), SHV(4.5, 2, ME), QUITA('malos', 1, ME)], { cd: 3, ico: 'scar-wound', vfx: ['escudo', 'san', { clip: 'block' }], d: 'Cada cicatriz es un sitio donde ya no duele.' }),
      S('Festín', 4, [1, 1], [D('*', 4.2, { con: 'sangrado', cada: 9, ls: .12 })], { cd: 2, gana: 1, ico: 'shark-bite', vfx: ['golpe', 'san', { s: 1.6, clip: 'chop2' }], d: 'Un bocado enorme. Sabe mejor cuanto más sangre el enemigo.' }),
    ],
    esp: [
      {
        id: 'berserker', n: 'Berserker', rol: 'dano', cerca: 1, el: 't', rep: { fue: 3, vit: 1 }, ico: 'viking-head', tal: [0, 1, 0, 1, 0, 0],
        d: 'Vive en el filo. Con la vida a tope es un guerrero más; a punto de caer, un desastre natural.',
        juego: 'Usa Pacto de sangre sin miedo: te da Furia y te acerca a la zona peligrosa. Con 6 o más de Furia, Ejecución remata; por debajo del 35 % de vida pega como dos. Sed y Festín te sacan del apuro si te pasas.',
        pas: { n: 'Al límite', ico: 'half-dead', d: 'Por debajo de la mitad de su vida hace un 18 % más de daño y roba un 6 % de la vida que quita.', dano: (f, u) => u.hp < u.mhp * .5 ? 18 : 0, golpe(f, u, c) { if (u.hp < u.mhp * .5) f.heal(u, c.d * .06, u, { sec: 1 }); } },
        cum: { n: 'No tan pronto', ico: 'skull-crack', d: 'Una vez por combate, el golpe mortal lo deja con 1 de vida, la Furia llena, 3 PA más y un 40 % más de daño en su próximo turno.', salva(f, u) { if (u.mem.pronto) return; u.mem.pronto = 1; u.hp = 1; f.texto(u, '¡No tan pronto!', '#ff4b4b'); f.shield(u, u.mhp * .08, 1, u); f.gana(u, 10); f.mejora(u, u, 'pa', 3, 1); f.mejora(u, u, 'dp', 40, 1); } },
        sp: [
          S('Ejecución', 4, [1, 1], [D('*', 2.2, { rec: .46, rem: [35, 40] })], { todo: 10, min: 3, pt: 1, ico: 'executioner-hood', vfx: ['golpe', 'san', { s: 1.9, clip: 'chop2', k: .5 }], d: 'Gasta toda la Furia. Si al enemigo le queda poca vida, no le queda ninguna.' }),
          S('Sangría', 3, [1, 1], [D('*', 1.6), PON('sangrado', 2, 3), PON('desgarro')], { pt: 1, gana: 1, ico: 'open-wound', vfx: ['golpe', 'san', { n: 2 }], d: 'Dos tajos donde más sangra. La herida no se cierra ni con magia.' }),
          S('Frenesí', 2, [0, 0], [{ k: 'cost', v: 6, self: 1 }, B('pa', 2, 0, ME), B('robo', 10, 2, ME)], { gasta: 3, cd: 4, val: (f, u) => u.hp > u.mhp * .4 && f.enemigos(u, 3).length ? .5 : -6, ico: 'totem-mask', vfx: ['aura', 'san', { clip: 'taunt' }], d: 'Fuera de sí: 2 PA para este turno y dos turnos robando vida con cada golpe.' }),
          S('Marea roja', 6, [0, 0], [D('*', 4.4, { ls: .12 }), PON('sangrado', 2, 3)], { a: ['c', 2], cd: 4, gana: 3, ico: 'big-wave', vfx: ['nova', 'san', { clip: 'spin', sac: .9 }], d: 'Una ola que sale de él y vuelve a él cargada de vida ajena.' }),
        ],
      },
      {
        id: 'carmesi', n: 'Carmesí', rol: 'tanque', el: 't', rep: { vit: 2, fue: 1 }, ico: 'vampire-dracula', tal: [1, 2, 0, 2, 2, 2],
        d: 'No para los golpes: los cobra. Bebe de quien lo rodea y su sangre se cuaja en una armadura.',
        juego: 'Provoca con Reto de sangre y rodéate. Lo que robes de más se convierte en escudo, así que Sed y Festín sirven hasta con la vida llena. Guarda Furia para Coágulo cuando se acerque un golpe grande.',
        pas: { n: 'Sangre cuajada', ico: 'blood', d: 'Cada golpe suyo le devuelve un 30 % del daño como vida. Con la vida llena, lo que sobra se convierte en escudo.', golpe(f, u, c) { const v = (c.d + c.abs) * (u.mem.densa ? .39 : .3), r = f.heal(u, v, u, { sec: 1 }); if (v - r > 1) f.shield(u, Math.min(v - r, u.mhp * .03), 2, u); } },
        cum: { n: 'Señor de la sangre', ico: 'crowned-heart', d: 'Al empezar su turno roba un 0,8 % de su propia vida máxima a cada enemigo a 2 casillas o menos.', turno(f, u) { for (const w of f.enemigos(u, 2)) { const v = f.hurt(w, u.mhp * .008, u.el, u, 0, { sec: 1 }); f.heal(u, v, u, { sec: 1 }); } } },
        sp: [
          S('Reto de sangre', 2, [0, 0], [PON('provocado'), PON('sangrado', 1, 3), SHV(5, 1, ME)], { a: ['c', 3], cd: 2, gana: 2, ico: 'bleeding-eye', vfx: ['nova', 'san', { clip: 'taunt', carga: 0 }], d: 'Se corta el brazo y se ríe. Todos los enemigos cercanos van a por él.' }),
          S('Coágulo', 2, [0, 0], [SHV(3, 2, { recv: .72, self: 1 }), B('robo', 5, 2, ME)], { todo: 8, min: 2, cd: 2, ico: 'heart-armor', vfx: ['escudo', 'san', { clip: 'block' }], d: 'La Furia se enfría y se hace costra: un escudo que crece con cada punto gastado.' }),
          S('Transfusión forzada', 3, [1, 4], [D('*', 2.4, { pv: 2.8, ls: .4 }), PON('debilitado', 1, 2)], { pt: 1, gana: 1, ico: 'chalice-drops', vfx: ['cadena', 'san'], d: 'Le saca la sangre a distancia. Pega según tu vida máxima y te cura buena parte.' }),
          S('Baño de sangre', 5, [0, 0], [D('*', 2.2, { pv: 2, ls: .25 }), PON('provocado'), B('res', 10, 2, ME)], { a: ['c', 3], cd: 5, ico: 'blood', vfx: ['nova', 'san', { clip: 'summon' }], d: 'Todos sangran y él bebe de todos a la vez.' }),
        ],
      },
      {
        id: 'hemomante', n: 'Hemomante', rol: 'sanador', cerca: 1, el: 'f', rep: { int: 3, vit: 2 }, ico: 'heart-organ', tal: [2, 1, 1, 0, 1, 0],
        d: 'Da su sangre por los demás, y no es una forma de hablar. Luego se la cobra al enemigo.',
        juego: 'Donar sangre cura muchísimo por casi nada, pero lo pagas con tu vida. Recupérala pegando: Sed, Festín y tus golpes te curan. Enlaza a quien más sufra con Hermano de sangre y tus golpes también lo curarán a él.',
        pas: { n: 'Donante universal', ico: 'chalice-drops', d: 'Cuando paga con su vida, el aliado más herido se cura el doble. Sus golpes lo curan por un 60 % del daño y a sus Hermanos de sangre por un 80 %. Recibe un 12 % menos de daño, y otro 7 % por cada Hermano (hasta 2).', recibe: (f, u) => 12 + 7 * Math.min(2, f.aliados(u).filter(w => w !== u && !w.owner && f.est(w, 'deuda')).length), lanza(f, u, c) { if (!c.sp.fx.some(q => q.k === 'cost')) return; const q = c.sp.fx.find(q => q.k === 'cost'), w = f.aliados(u).filter(w => w !== u && w.hp < w.mhp).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (w) f.heal(w, u.mhp * q.v / 100 * 2, u, { sec: 1 }); }, golpe(f, u, c) { f.heal(u, c.d * .6, u, { sec: 1 }); for (const w of f.aliados(u)) if (f.est(w, 'deuda')) f.heal(w, (c.d + c.abs) * .8, u, { sec: 1 }); } },
        cum: { n: 'Corazón compartido', ico: 'nested-hearts', d: 'Cada vez que se cura a sí mismo robando vida, el aliado más herido recibe la mitad. Empieza el combate con todo el grupo enlazado.', inicio(f, u) { for (const w of f.aliados(u)) if (w !== u && !w.owner) f.pon(u, w, 'deuda', 1, 3); }, golpe(f, u, c) { const ls = c.fx && c.fx.ls; if (!ls) return; const w = f.aliados(u).filter(w => w !== u && w.hp < w.mhp).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (w) f.heal(w, c.d * ls * .5, u, { sec: 1 }); } },
        sp: [
          S('Donar sangre', 2, [1, 6], [H(6), FN((f, u) => { paga(f, u, u.mem.generoso ? 2.5 : 4); }, { val: 0 })], { pt: 2, val: (f, u) => u.hp < u.mhp * .4 ? -9 : -.3, ico: 'heart-organ', vfx: ['cadena', 'vida', { clip: 'cast' }], d: 'Una cura enorme y barata. Te cuesta un 4 % de tu vida.' }),
          S('Hermano de sangre', 2, [1, 6], [PON('deuda', 1, 3), H(2.4)], { pt: 1, cd: 1, gana: 1, ico: 'linked-rings', vfx: ['cadena', 'san', { clip: 'cast' }], d: 'Enlaza a un aliado 3 turnos: cada golpe tuyo lo curará.' }),
          S('Lluvia carmesí', 4, [0, 5], [H(2.3, { rec: .2 }), D('*', 1.7, { ls: .35 })], { a: ['c', 2], nl: 1, todo: 6, min: 0, cd: 2, ico: 'raining', vfx: ['cielo', 'san', { n: 10 }], d: 'Cura a los tuyos, hiere a los demás y te devuelve parte. La Furia la hace más densa.' }),
          S('Último latido', 5, [0, 0], [H(5.5), PON('regeneracion', 2, 3), FN((f, u) => { paga(f, u, 15); }, { val: 0 })], { a: ['c', 6], cd: 6, val: (f, u) => { const n = f.aliados(u, 6).filter(w => !w.owner && w.hp < w.mhp * .55).length; return u.hp < u.mhp * .3 ? -9 : n > 1 ? 7 : n ? 2 : -7; }, ico: 'heart-beats', vfx: ['cura', 'san', { clip: 'summon' }], d: 'Reparte casi todo lo que le queda. Le cuesta un 15 % de su vida y salva a los demás.' }),
        ],
      },
    ],
    tal: [
      [ // 15: técnica
        TAL('Filo mellado', 'Hachazo deja 1 de Sangrado.', 'sharp-axe', { hech: { 'Hachazo': s => ({ ...s, fx: [...s.fx, PON('sangrado', 1, 3)] }) } }),
        TAL('Sed insaciable', 'Sed puede usarse 2 veces por turno.', 'vampire-cape', { hech: { 'Sed': s => ({ ...s, pt: 2 }) } }),
        TAL('Hoja de palma', 'Sed y Hachazo alcanzan 1 casilla más.', 'axe-swing', { hech: { 'Sed': s => ({ ...s, r: [1, 2] }), 'Hachazo': s => ({ ...s, r: [1, 2] }) } }),
      ],
      [ // 35: aguante
        TAL('Corpulento', 'Un 12 % más de vida máxima y 3 % más de resistencia.', 'muscle-up', { stats(s) { s.hp *= 1.12; s.res += 3; } }),
        TAL('Sangre espesa', 'Recibe hasta un 15 % menos de daño según la vida que le falte.', 'grouped-drops', { recibe: (f, u) => 15 * falta(u) }),
        TAL('Costras', 'Piel de cicatrices recarga 1 turno antes y le cura un 3 % de su vida.', 'stitched-wound', { hech: { 'Piel de cicatrices': s => ({ ...s, cd: 2, fx: [...s.fx, HV(3, ME)] }) } }),
      ],
      [ // 60: movilidad y control
        TAL('Olor a sangre', 'Empieza el turno con 1 PM más si algún enemigo sangra, y otro más si está por debajo de media vida.', 'hound', { turno(f, u) { const n = (f.enemigos(u).some(w => f.est(w, 'sangrado')) ? 1 : 0) + (u.hp < u.mhp / 2 ? 1 : 0); if (n) f.pm(u, n); } }),
        TAL('Garfio dentado', 'Gancho de carne enraíza a quien trae y no tiene recarga.', 'harpoon-chain', { hech: { 'Gancho de carne': s => ({ ...s, cd: 0, fx: [...s.fx, PON('enraizado')] }) } }),
        TAL('Aterrizaje brutal', 'Salto feroz deja 2 de Expuesto y recarga 1 turno antes.', 'falling-boulder', { hech: { 'Salto feroz': s => ({ ...s, cd: 2, fx: [...s.fx, PON('expuesto', 2, 2)] }) } }),
      ],
      [ // 85: furia
        TAL('Cólera', 'Empieza cada combate con 5 de Furia.', 'angry-eyes', { stats(s) { s.reci += 5; } }),
        TAL('Rabia ciega', 'Al gastar 6 de Furia o más de una vez, recupera 2 PA.', 'blindfold', { lanza(f, u, c) { if (c.gastado >= 6) f.pa(u, 2); } }),
        TAL('Masoquista', 'Pacto de sangre cuesta la mitad de vida y recarga 1 turno antes.', 'nails', { hech: { 'Pacto de sangre': s => ({ ...s, cd: 1, fx: [{ k: 'cost', v: 3.5, self: 1 }, s.fx[1]] }) } }),
      ],
      [ // 110: combinación
        TAL('Carnicería', 'Festín recarga 1 turno antes y cada Sangrado del objetivo suma otro 6 % de daño.', 'meat-cleaver', { hech: { 'Festín': s => ({ ...s, cd: 1, fx: [{ ...s.fx[0], cada: 15 }] }) } }),
        TAL('Hemorragia', 'Remolino deja 1 de Sangrado más y le cura un 2 % de su vida por enemigo alcanzado.', 'spinning-wheel', { hech: { 'Remolino': s => ({ ...s, fx: [s.fx[0], PON('sangrado', 2, 3)] }) }, lanza(f, u, c) { if (c.sp.n === 'Remolino') f.heal(u, u.mhp * .02 * c.hit.filter(w => w.side !== u.side).length, u, { sec: 1 }); } }),
        TAL('Todo o nada', 'Después de un Pacto de sangre, el robo de vida sube un 10 % durante 2 turnos.', 'card-ace-hearts', { hech: { 'Pacto de sangre': s => ({ ...s, fx: [...s.fx, B('robo', 10, 2, ME)] }) } }),
      ],
      [ // 170: maestría de cada senda
        { berserker: TAL('Verdugo rojo', 'Si Ejecución mata, recupera 5 de Furia y 2 PA.', 'guillotine', { mata(f, u) { if (f.cur === u && !u.hechos.includes('Ejecución') && u.uses['Ejecución']) { f.gana(u, 5); f.pa(u, 2); } } }),
          carmesi: TAL('Sangre densa', 'Sangre cuajada devuelve un 39 % del daño en vez de un 30 %.', 'droplets', { inicio(f, u) { u.mem.densa = 1; } }),
          hemomante: TAL('Generoso', 'Donar sangre cuesta un 2,5 % de su vida en vez de un 4 %.', 'heart-plus', { inicio(f, u) { u.mem.generoso = 1; } }) },
        { berserker: TAL('Sin freno', 'Frenesí recarga 1 turno antes y no cuesta vida.', 'fire-dash', { hech: { 'Frenesí': s => ({ ...s, cd: 3, fx: s.fx.slice(1) }) } }),
          carmesi: TAL('Costra dura', 'Coágulo recarga 1 turno antes.', 'cracked-shield', { hech: { 'Coágulo': s => ({ ...s, cd: 1 }) } }),
          hemomante: TAL('Lazos de familia', 'Hermano de sangre enlaza también a los aliados a 2 casillas del objetivo.', 'three-friends', { hech: { 'Hermano de sangre': s => ({ ...s, a: ['c', 2] }) } }) },
        { berserker: TAL('Tormenta roja', 'Marea roja alcanza 1 casilla más y recarga 1 turno antes.', 'whirlwind', { hech: { 'Marea roja': s => ({ ...s, a: ['c', 3], cd: 3 }) } }),
          carmesi: TAL('Hambre antigua', 'Transfusión forzada puede usarse 2 veces por turno.', 'female-vampire', { hech: { 'Transfusión forzada': s => ({ ...s, pt: 2 }) } }),
          hemomante: TAL('Tormenta carmesí', 'Lluvia carmesí recarga 1 turno antes y deja 1 de Regeneración.', 'chalice-drops', { hech: { 'Lluvia carmesí': s => ({ ...s, cd: 1, fx: [...s.fx, PON('regeneracion', 1, 3)] }) } }) },
      ],
    ],
  });
}
