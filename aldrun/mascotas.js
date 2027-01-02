// Mascotas: trucos, lo que hacen en combate, nido, niveles y a quién acompañan. No toca la pantalla: se prueba en Node (tests/mascotas.js). Las especies, las rarezas y los dones están en especies.js.
// G.mas = { l: { especie: { n mote ('' si no lo tiene), x puntos, c pelaje que lleva, cs pelajes conseguidos (bits), t truco principal, b raciones en la barriga, m si ya se la ha acariciado } }, hv: huevos del nido [{ e especie, c pelaje, k victorias que faltan }], n: victorias sin encontrar huevo, pe y pl: jefes vencidos sin que saliera una épica o una legendaria, ini: la que se eligió al empezar, v: 2 }
// Cada héroe lleva como mucho una (h.mas = especie) y todos los de la cuenta comparten las mismas. Quien llega en una carta trae la suya en h.masc. En la arena y en los duelos acompañan, pero no ayudan.
const NIDO = { huevos: 6, calor: 3, k: [4, 7, 10, 14], barriga: 4 }, RACION = { suya: 8, otra: 4, jefe: 30, dulce: [24, 14] }, GANA_MAS = { pelea: 5, jefe: 14, dif: 6, mimo: 2, huevo: 60 };
const SALE = { rara: .22, raraDif: .2, epica: [.06, .15, .25], epicaMas: .03, leg: .07, legMas: .025, ini: .16 }; // de un huevo por jefe vencido; lo que pone «Mas» se suma por cada jefe que no lo dio. ini: de que un huevo común sea de una de las tres primeras
const PELAJES = [{ n: 'Natural', p: 62 }, { n: 'Nevada', p: 16, c: ['#f1f6ff', '#b4cbea', '#7f9fd0'] }, { n: 'Nocturna', p: 14, c: ['#3b3568', '#8f7ae0', '#ff8ad0'] }, { n: 'Dorada', p: 8, c: ['#f6bd34', '#fff1b8', '#c9761c'] }];

// ---- Trucos: lo que hace en combate, siempre por su cuenta. cada: turnos de su dueño entre una vez y la siguiente, en cada forma; cu: al empezar el turno («turno») o al acabarlo («fin»); f devuelve si ha podido. p, q, s y k: lo que vale con fuerza 1 ----
const porEt = (l, et) => l[Math.min(et, l.length - 1)], cercano = (f, u, r) => f.enemigos(u, r).sort((a, b) => dist(u, a) - dist(u, b) || a.hp / a.mhp - b.hp / b.mhp)[0], conMal = w => w.buffs.some(b => b.s === 'est' && EST[b.id].malo || b.s === 'dot' || b.s !== 'est' && b.s !== 'sh' && b.v < 0), hazTruco = (f, u, w, k = u.masc && u.masc.tr) => f.ev.push({ t: 'masco', u, w, k });
const junta_ = (f, u, w, el) => { const m = u.mem.mas; if (w.dead || f.over || el === u.el || m.jun === m.n) return; m.jun = m.n; f.reacciona(u, w, el, Math.min(1, u.masc.po)); }; // una vez por turno, su golpe se junta con el elemento de su dueño: provoca una reacción o deja lista la siguiente
const TRUCOS = {
  mordisco: { n: 'Mordisco', ico: 'fangs', c: 'san', r: 'dano', cada: [2], cu: 'fin', p: 4, d: v => `Muerde al enemigo más cercano, si está a 4 casillas o menos: ${v} de daño de su elemento.`, f(f, u, v, el, k) { const w = cercano(f, u, 4); if (!w) return; hazTruco(f, u, w, k); f.pega(u, w, v, el); junta_(f, u, w, el); return 1; } },
  topetazo: { n: 'Topetazo', ico: 'bull-horns', c: 't', r: 'dano', cada: [2], cu: 'fin', p: 3.6, d: v => `Embiste a un enemigo a 2 casillas o menos y lo aparta una: ${v} de daño, y más si choca.`, f(f, u, v, el, k) { const w = cercano(f, u, 2); if (!w) return; hazTruco(f, u, w, k); f.pega(u, w, v, el); junta_(f, u, w, el); if (!w.dead && !f.over) f.shove(u, w, 1); return 1; } },
  zarpazo: { n: 'Zarpazo', ico: 'claws', c: 'san', r: 'dano', cada: [2], cu: 'fin', p: 2.6, d: v => `Araña al enemigo más cercano, a 4 casillas o menos: ${v} de daño de su elemento y 2 de Sangrado.`, f(f, u, v, el, k) { const w = cercano(f, u, 4); if (!w) return; hazTruco(f, u, w, k); f.pega(u, w, v, el); junta_(f, u, w, el); if (!w.dead && !f.over) f.pon(u, w, 'sangrado', 2, 3); return 1; } },
  ascua: { n: 'Ascua', ico: 'fluffy-flame', c: 'f', r: 'dano', cada: [2], cu: 'fin', p: 2.3, d: v => `Le escupe fuego al enemigo más cercano, a 5 casillas o menos: ${v} de daño de fuego y 2 de Quemado.`, f(f, u, v, el, k) { const w = cercano(f, u, 5); if (!w) return; hazTruco(f, u, w, k); f.pega(u, w, v, 'f'); junta_(f, u, w, 'f'); if (!w.dead && !f.over) f.pon(u, w, 'quemado', 2, 2, { e: 'f' }); return 1; } },
  aguijon: { n: 'Aguijón', ico: 'poison', c: 'v', r: 'dano', cada: [2], cu: 'fin', p: 2.4, d: v => `Pincha al enemigo más cercano, a 5 casillas o menos: ${v} de daño de su elemento y 1 de Veneno.`, f(f, u, v, el, k) { const w = cercano(f, u, 5); if (!w) return; hazTruco(f, u, w, k); f.pega(u, w, v, el); junta_(f, u, w, el); if (!w.dead && !f.over) f.pon(u, w, 'veneno', 1, 3); return 1; } },
  descarga: { n: 'Descarga', ico: 'lightning-arc', c: 'tie', r: 'dano', cada: [2], cu: 'fin', p: 2.2, d: v => `Un calambrazo a los dos enemigos más cercanos, a 5 casillas o menos: ${v} de daño de aire a cada uno.`, f(f, u, v, el, k) { const l = f.enemigos(u, 5).sort((a, b) => dist(u, a) - dist(u, b) || a.hp / a.mhp - b.hp / b.mhp).slice(0, 2); if (!l.length) return; hazTruco(f, u, l[0], k); let a = l[0]; for (const w of l) { if (f.over) break; if (w !== a) f.ev.push({ t: 'rayo', u, a, w }); a = w; f.pega(u, w, v, 'v'); junta_(f, u, w, 'v'); } return 1; } },
  cometa: { n: 'Estrella fugaz', ico: 'comet-spark', c: 'f', r: 'dano', cada: [3, 2], cu: 'fin', p: 2.2, d: v => `Hace caer una estrella sobre el enemigo más cercano, a 7 casillas o menos: ${v} de daño a él y a los que tenga pegados.`, f(f, u, v, el, k) { const w = cercano(f, u, 7); if (!w) return; hazTruco(f, u, w, k); f.ev.push({ t: 'boom', x: w.x, y: w.y, n: 1, e: el }); for (const q of f.enemigos(u).filter(q => dist(q, w) <= 1)) { if (f.over) break; f.pega(u, q, v, el); junta_(f, u, q, el); } return 1; } },
  tromba: { n: 'Tromba', ico: 'wave-strike', c: 'a', r: 'dano', cada: [3, 2], cu: 'fin', p: 2, d: v => `Una ola alrededor de su dueño: ${v} de daño de agua y 1 de Helado a los enemigos a 3 casillas o menos.`, f(f, u, v, el, k) { const l = f.enemigos(u, 3); if (!l.length) return; hazTruco(f, u, l[0], k); f.ev.push({ t: 'boom', x: u.x, y: u.y, n: 3, e: 'a' }); for (const w of l) { if (f.over) break; f.pega(u, w, v, 'a'); junta_(f, u, w, 'a'); if (!w.dead && !f.over) f.pon(u, w, 'helado', 1, 1); } return 1; } },
  raices: { n: 'Raíces', ico: 'plant-roots', c: 't', r: 'apoyo', cada: [3], cu: 'fin', p: 2.6, d: v => `Atrapa los pies del enemigo más cercano, a 5 casillas o menos: ${v} de daño de tierra, y no puede andar en su próximo turno.`, f(f, u, v, el, k) { const w = cercano(f, u, 5); if (!w) return; hazTruco(f, u, w, k); f.pega(u, w, v, 't'); junta_(f, u, w, 't'); if (!w.dead && !f.over) f.pon(u, w, 'enraizado', 1, 1); return 1; } },
  puas: { n: 'Púas', ico: 'spikes', c: 'ace', r: 'dano', p: 1.3, d: v => `Cuando pegan a su dueño desde la casilla de al lado, devuelve ${v} de daño. Hasta 3 veces por ronda.`, x: (v, k) => ({ turno(f, u) { u.mem.pua = 0; }, herido(f, u, c) { if (!c.src || c.src.dead || c.src.side === u.side || dist(u, c.src) !== 1 || (u.mem.pua || 0) > 2) return; u.mem.pua = (u.mem.pua || 0) + 1; porElla(f, u, () => { hazTruco(f, u, c.src, k); f.pega(u, c.src, v, u.masc.el); }); } }) },
  escarcha: { n: 'Escarcha', ico: 'snowflake-1', c: 'hie', r: 'apoyo', cada: [3, 3, 2], cu: 'fin', p: 2.4, d: v => `Sopla frío al enemigo más cercano, a 5 casillas o menos: ${v} de daño de agua y 1 de Helado.`, f(f, u, v, el, k) { const w = cercano(f, u, 5); if (!w) return; hazTruco(f, u, w, k); f.pega(u, w, v, 'a'); junta_(f, u, w, 'a'); if (!w.dead && !f.over) f.pon(u, w, 'helado', 1, 2); return 1; } },
  lametazo: { n: 'Lametazo', ico: 'tongue', c: 'vida', r: 'sanador', cada: [2], cu: 'turno', q: 3.4, d: v => `Cura ${v} de vida a quien peor esté de los tuyos, a 5 casillas o menos.`, f(f, u, v, el, k) { const w = f.masHerido(u, 5); if (!w || w.hp > w.mhp * .88) return; hazTruco(f, u, w, k); f.cura(u, w, v); return 1; } },
  marea: { n: 'Agua fresca', ico: 'droplets', c: 'a', r: 'sanador', cada: [3, 3, 2], cu: 'turno', q: 2.8, d: v => `Cura ${v} de vida a su dueño y a los compañeros a 4 casillas o menos, y les quita una penalización.`, f(f, u, v, el, k) { const l = f.aliados(u, 4).filter(w => w.hp < w.mhp * .9 || conMal(w)); if (!l.length) return; hazTruco(f, u, u, k); for (const w of l) { f.limpia(w, 1); f.cura(u, w, v); } return 1; } },
  caparazon: { n: 'Caparazón', ico: 'turtle-shell', c: 'hie', r: 'tanque', cada: [3], cu: 'turno', s: 6.5, d: v => `Se pone delante: su dueño gana ${v} de escudo durante 2 turnos.`, f(f, u, v, el, k) { hazTruco(f, u, u, k); f.escuda(u, u, v, 2); return 1; } },
  limpieza: { n: 'Limpieza', ico: 'soap', c: 'a', r: 'sanador', cada: [3, 2], cu: 'turno', q: 1.8, d: v => `Quita dos penalizaciones a su dueño o al compañero más cercano que las tenga, a 5 casillas o menos, y le cura ${v}.`, f(f, u, v, el, k) { const w = f.aliados(u, 5).filter(conMal).sort((a, b) => dist(u, a) - dist(u, b))[0]; if (!w) return; hazTruco(f, u, w, k); f.limpia(w, 2); f.cura(u, w, v); return 1; } },
  grunido: { n: 'Gruñido', ico: 'monster-grasp', c: 'som', r: 'tanque', cada: [3], cu: 'fin', k: 18, d: v => `Asusta al enemigo más fuerte a 7 casillas o menos: hace un ${v} % menos de daño durante 2 turnos.`, f(f, u, v, el, k) { const w = f.enemigos(u, 7).sort((a, b) => b.du * b.dan - a.du * a.dan || b.hp - a.hp)[0]; if (!w) return; hazTruco(f, u, w, k); f.mejora(u, w, 'dp', -v, 2); return 1; } },
  husmea: { n: 'Husmea', ico: 'sniffing-dog', c: 'v', r: 'apoyo', cada: [2], cu: 'turno', k: 13, d: v => `Señala el punto débil del enemigo más cercano, a 7 casillas o menos: recibe un ${v} % más de daño hasta que acabe su turno, y queda marcado.`, f(f, u, v, el, k) { const w = cercano(f, u, 7); if (!w) return; hazTruco(f, u, w, k); f.mejora(u, w, 'vul', v, 1); f.pon(u, w, 'marca', 1); return 1; } },
  animo: { n: 'Ánimo', ico: 'sing', c: 'luz', r: 'apoyo', cada: [3], cu: 'turno', k: 12, d: v => `Su dueño y los compañeros a 3 casillas o menos hacen un ${v} % más de daño durante 2 turnos.`, f(f, u, v, el, k) { hazTruco(f, u, u, k); for (const w of f.aliados(u, 3)) if (w.hero || w === u) f.mejora(u, w, 'dp', v, 2); return 1; } },
  brinco: { n: 'Brinco', ico: 'boot-prints', c: 'v', r: 'apoyo', cada: [2, 2, 1], cu: 'turno', k: 9, d: v => `Tira de su dueño: 1 PM más en ese turno, y hace un ${v} % más de daño.`, f(f, u, v, el, k) { hazTruco(f, u, u, k); f.pm(u, 1); f.mejora(u, u, 'dp', v, 1); return 1; } },
  chispa: { n: 'Chispa', ico: 'sparkles', c: 'tie', r: 'apoyo', cada: [2, 2, 1], cu: 'turno', k: 8, d: v => `Su dueño gana 1 punto del recurso de su clase y un ${v} % más de golpe crítico en ese turno.`, f(f, u, v, el, k) { hazTruco(f, u, u, k); if (u.recMax) f.gana(u, 1); f.mejora(u, u, 'crit', v, 1); return 1; } },
  reloj: { n: 'Vuelta de tuerca', ico: 'clockwork', c: 'tie', r: 'apoyo', cada: [3, 3, 2], cu: 'turno', k: 7, d: v => `Atrasa el reloj: todas las recargas de su dueño se adelantan un turno, y hace un ${v} % más de daño.`, f(f, u, v, el, k) { hazTruco(f, u, u, k); for (const s of u.spells) f.cd(u, s.n, 1); f.mejora(u, u, 'dp', v, 1); return 1; } },
  vigilia: { n: 'Vigilia', ico: 'angel-outfit', c: 'luz', r: 'tanque', k: 22, d: v => `Una vez por combate, si su dueño fuera a caer, lo mantiene en pie con un ${v} % de su vida.`, x: (v, k) => ({ salva(f, u) { if (u.mem.vigi || u.hp > 0) return; u.mem.vigi = 1; u.hp = 1; porElla(f, u, () => { hazTruco(f, u, u, k); f.heal(u, u.mhp * v / 100, null); }); } }) },
  rebusca: { n: 'Rebusca', ico: 'swap-bag', c: 'luz', r: 'botin', k: 26, d: v => `Al ganar encuentra un ${v} % más de coronas y, con esa misma probabilidad por monstruo, otro material.` },
};
for (const k in TRUCOS) TRUCOS[k].id = k;
const cadaTexto = (T, et) => T.cada ? porEt(T.cada, et) < 2 ? 'cada turno' : `cada ${porEt(T.cada, et)} turnos` : '', valTruco = (T, po) => T.k ? Math.max(1, Math.round(T.k * po)) : (T.p || T.q || T.s || 0) * po;

// ---- En combate, además de sus trucos: ataca a una con su dueño, se interpone ante un golpe fuerte y, con el vínculo lleno, puede hacer su gran truco ----
// u.mem.mas = { n turnos de su dueño, y turno del último truco, y2 del segundo, v vínculo, una veces que ha atacado con él en este turno, w a quién, cz turno en que se interpuso, mar mareada, d daño, c curas y escudos, p daño parado, z veces que se interpuso, g grandes trucos }
// Por ser adulta hace los dos trucos, no solo el principal. Por ser ancestral ataca a una dos veces por turno.
const VINCULO = { max: 6, ini: [2, 3, 3, 4] }, AUNA = 1.7, CRUZA = { de: .1, para: [.35, .42, .5, .58], cada: 3 }, cuantasUna = et => et > 2 ? 2 : 1;
const conVinculo = u => u.mem.mas && u.mem.mas.v >= VINCULO.max && !u.mem.mas.mar, ataVinculo = (f, u) => { const m = u.mem.mas; if (!m || m.v >= VINCULO.max) return; m.v++; f.ev.push({ t: 'vinc', u, v: m.v }); };
function firmaMas(f, u, i) { // lo que ha pasado desde el suceso i es cosa suya: se marca para enseñarlo y se le apunta
  const m = u.mem.mas; for (const e of f.ev.slice(i)) if (!e.mas && (e.t === 'dmg' && !e.propio && e.u.side !== u.side || (e.t === 'heal' || e.t === 'shield') && e.u.side === u.side)) { e.mas = u; if (e.t === 'dmg') m.d += e.v + e.abs; else m.c += e.v; }
}
const porElla = (f, u, hace) => { const i = f.ev.length, r = hace(); firmaMas(f, u, i); return r; };
// Un gran truco es un poder más de su dueño: no cuesta PA y gasta todo el vínculo. k: su fuerza; e: el elemento de la mascota, que también da color al icono y al efecto
const GT = (n, r, fx, o) => S(n, 0, r, fx, { masc: 1, lv: 0, pt: 1, nl: 1, val: -1.2, req: (f, u) => conVinculo(u), ...o }), GRANDE_K = 1.5, GRANDES = {
  mordisco: (k, e) => GT('Bocado de fiera', [1, 6], [D(e, 4.6 * k, { ls: .5 }), PON('sangrado', 2)], { ico: 'sharp-lips', vfx: ['golpe', e, { n: 3, s: 1.5 }], d: 'Se lanza a por un enemigo y no lo suelta: lo deja sangrando y la mitad del daño cura a su dueño.' }),
  topetazo: (k, e) => GT('A toda carrera', [1, 5], [D(e, 4 * k), PUSH(3)], { ico: 'charging-bull', vfx: ['golpe', e, { s: 2, k: .3 }], d: 'Coge carrerilla y embiste: aparta al enemigo 3 casillas, y si choca le duele más.' }),
  ascua: (k, e) => GT('Estornudo de fuego', [1, 6], [D('f', 2.6 * k), PON('quemado', 2, 2, { e: 'f' })], { a: ['c', 1], ico: 'dragon-breath', vfx: ['llamarada', 'f'], d: 'Se le escapa una llamarada que quema a todos los enemigos de la zona.' }),
  puas: (k, e) => GT('Hecha una bola', [0, 0], [D(e, 2.8 * k), B('esp', Math.round(30 * k), 2, ME)], { a: ['c', 2], ico: 'spiked-shell', vfx: ['nova', e], d: 'Rueda alrededor de su dueño, pincha a los enemigos cercanos y le presta las púas para devolver parte de los golpes.' }),
  escarcha: (k, e) => GT('Soplo polar', [1, 6], [D('a', 2 * k), PON('helado', 2, 1)], { a: ['c', 2], ico: 'snowing', vfx: ['cielo', 'hie', { lluvia: 'lanza' }], d: 'Un soplo que hiela la zona: daña a los enemigos y casi no los deja andar.' }),
  lametazo: (k, e) => GT('Lametones para todos', [0, 0], [H(2.8 * k)], { a: ['c', 6], ico: 'healing', vfx: ['cura', 'vida'], d: 'Corre de uno a otro y cura a su dueño y a los compañeros que estén a 6 casillas o menos.' }),
  caparazon: (k, e) => GT('Todos a cubierto', [0, 0], [SH(3 * k, 2)], { a: ['c', 5], ico: 'turtle-shell', vfx: ['escudo', 'hie'], d: 'Se hace enorme y tapa a su dueño y a los compañeros cercanos con un escudo.' }),
  limpieza: (k, e) => GT('Baño a fondo', [0, 0], [QUITA('malos', 9, { ally: 1 }), H(1.7 * k)], { a: ['c', 6], ico: 'soap', vfx: ['cura', 'a'], d: 'Deja como nuevos a su dueño y a los compañeros que estén a 6 casillas o menos: quita todas las penalizaciones y cura un poco.' }),
  grunido: (k, e) => GT('El gran gruñido', [0, 0], [B('dp', -Math.round(20 * k), 2, { foe: 1 }), RPM(1)], { a: ['c', 6], ico: 'monster-grasp', vfx: ['nova', 'som'], d: 'Un gruñido que hiela la sangre: los enemigos cercanos pegan menos y se les va un PM.' }),
  husmea: (k, e) => GT('Presa a la vista', [1, 9], [D(e, 2 * k), B('vul', Math.round(26 * k), 2, { foe: 1 })], { ico: 'on-target', vfx: ['rayos', e, { recto: 1 }], d: 'Le clava los ojos a un enemigo y canta todos sus puntos débiles: recibe mucho más daño.' }),
  animo: (k, e) => GT('A coro', [0, 0], [B('dp', Math.round(16 * k), 2), B('crit', Math.round(12 * k), 2)], { a: ['c', 6], ico: 'sing', vfx: ['aura', 'luz'], d: 'Canta a pleno pulmón: su dueño y los compañeros que estén a 6 casillas o menos pegan más y aciertan mejor.' }),
  brinco: (k, e) => GT('A cuestas', [1, 6], [TP, D(e, 2.4 * k), B('eva', Math.round(30 * k), 1, ME)], { a: ['c', 1], free: 1, val: -.6, ico: 'boot-prints', vfx: ['salto', e], d: 'Se echa a su dueño al lomo y lo deja en una casilla libre. Al caer golpea a los enemigos pegados, y su dueño esquiva mejor.' }),
  chispa: (k, e) => GT('Chispazo', [1, 6], [D(e, 2.6 * k), GANA(Math.round(4 * k))], { a: ['c', 1], ico: 'lightning-arc', vfx: ['rayos', e], d: 'Descarga contra los enemigos de la zona todo lo que llevaba dentro, y a su dueño se le llena el recurso.' }),
  vigilia: (k, e) => GT('Ni se te ocurra', [0, 7], [H(4 * k), SH(2.4 * k, 2)], { ico: 'angel-wings', vfx: ['escudo', 'luz'], d: 'Se planta delante de quien peor esté: lo cura mucho y lo envuelve en un escudo.' }),
  rebusca: (k, e) => GT('¡Al ladrón!', [1, 6], [D(e, 3 * k), RPA(1), FN((f, u) => f.pa(u, 1), { val: 1 })], { ico: 'swap-bag', vfx: ['golpe', e, { n: 2, s: 1.2 }], d: 'Le roba a un enemigo delante de sus narices: le quita 1 PA y se lo trae a su dueño.' }),
  aguijon: (k, e) => GT('Nube de esporas', [1, 7], [D(e, 2 * k), PON('veneno', 2, 3)], { a: ['c', 2], ico: 'poison-gas', vfx: ['nova', 'v'], d: 'Suelta una nube espesa que daña y envenena a todos los enemigos de la zona.' }),
  descarga: (k, e) => GT('Tormenta encima', [0, 0], [D('v', 2.4 * k), PON('empapado', 1, 2)], { a: ['c', 6], ico: 'lightning-storm', vfx: ['cielo', 'tie'], d: 'Aúlla y se abre el cielo: caen rayos sobre todos los enemigos que estén a 6 casillas o menos, y los deja empapados.' }),
  raices: (k, e) => GT('El bosque tiene hambre', [1, 7], [D('t', 2 * k), PON('enraizado', 1)], { a: ['c', 2], ico: 'tree-roots', vfx: ['nova', 't'], d: 'Hace brotar un bosque que atrapa a los enemigos de la zona: los daña y no los deja andar.' }),
  zarpazo: (k, e) => GT('Mil zarpazos', [1, 6], [D(e, 4.8 * k), PON('sangrado', 3)], { ico: 'triple-claws', vfx: ['golpe', e, { n: 4, s: 1.5 }], d: 'Un remolino de garras contra un solo enemigo: le hace muchísimo daño y lo deja sangrando.' }),
  cometa: (k, e) => GT('Lluvia de estrellas', [1, 8], [D(e, 2.7 * k), PON('expuesto', 1)], { a: ['c', 2], ico: 'burning-meteor', vfx: ['cielo', e], d: 'Hace caer el cielo sobre la zona: daña a los enemigos y los deja expuestos.' }),
  tromba: (k, e) => GT('Maremoto', [0, 0], [D('a', 2.6 * k), PON('helado', 1, 1)], { a: ['c', 4], ico: 'big-wave', vfx: ['nova', 'a'], d: 'Una ola enorme sale de su dueño, golpea a los enemigos cercanos y los deja calados hasta los huesos.' }),
  reloj: (k, e) => GT('El minuto de oro', [0, 0], [FN((f, u) => { f.pa(u, 2); for (const s of u.spells) f.cd(u, s.n, 1); }, { val: 3.4 }), B('crit', Math.round(12 * k), 1, ME)], { ico: 'hourglass', vfx: ['aura', 'tie'], d: 'Para el tiempo para todos menos para su dueño: le da 2 PA, adelanta un turno todas sus recargas y acierta mejor.' }),
  marea: (k, e) => GT('Ola de vida', [0, 0], [H(2.5 * k), SH(1.8 * k, 2)], { a: ['c', 6], ico: 'droplets', vfx: ['cura', 'a'], d: 'Una ola tibia que cura a su dueño y a los compañeros cercanos, y los deja envueltos en un escudo.' }),
};
for (const t in GRANDES) TRUCOS[t].g = GRANDES[t];
const granTruco = m => TRUCOS[m.tr].g(GRANDE_K * (m.po || m.fu), m.el);
function ganchoTruco(T, m, y) { // convierte un truco en ganchos del motor. y: dónde apunta el turno de la última vez
  const v = valTruco(T, m.po); if (T.x) return T.x(v, T.id); if (!T.f) return {}; const cada = porEt(T.cada, m.et);
  return { [T.cu](f, u) { const q = u.mem.mas; if (q.n - q[y] >= cada && !q.mar && !f.over && porElla(f, u, () => T.f(f, u, v, m.el, T.id))) q[y] = q.n; } };
}
const JUNTOS = { // lo que hacen todas
  turno(f, u) { const m = u.mem.mas; m.n++; m.una = 0; m.w = null; ataVinculo(f, u); },
  antes(f, u, c) { const m = u.mem.mas; m.w = null; m.i = c.sp.masc ? f.ev.length : -1; },
  golpe(f, u, c) { const m = u.mem.mas; if (f.cur === u && c.sp && !c.zona && !m.w) m.w = c.w; },
  lanza(f, u, c) {
    const m = u.mem.mas, M = u.masc; if (c.sp.masc) { firmaMas(f, u, m.i); m.v = 0; m.g++; f.ev.push({ t: 'vinc', u, v: 0 }); return; } let w = m.w; m.w = null; if (m.una >= cuantasUna(M.et) || m.mar || f.cur !== u) return;
    if (w) { if (w.dead) w = f.enemigos(w.side === u.side ? u : { ...w, side: u.side }, 3).sort((a, b) => dist(a, w) - dist(b, w))[0]; if (!w) return; m.una++; porElla(f, u, () => { hazTruco(f, u, w, 'una'); f.pega(u, w, AUNA * M.po, M.el); junta_(f, u, w, M.el); }); }
    else if (c.sp.fx.some(q => q.k === 'heal')) { w = c.hit.filter(q => !q.dead && q.side === u.side && q.hp < q.mhp).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (!w) return; m.una++; porElla(f, u, () => { hazTruco(f, u, w, 'mimo'); f.cura(u, w, AUNA * M.po); }); } else return;
    if (!f.over) ataVinculo(f, u);
  },
  fin(f, u) { u.mem.mas.mar = 0; },
};
const elSenda = h => (sendaDe(h) || { el: CLS[h.cls].els[0] }).el, poMas = (h, m) => m.fu * (h && elSenda(h) === m.el ? 1 + HERMANA : 1); // su fuerza al lado de ese héroe
function acompana(u) { // la mascota de su héroe le ayuda en este combate
  let m = u.hero && mascotaDe(u.hero); if (!m) return u; m = { ...m, po: poMas(u.hero, m) }; const hk = u.hk = { ...u.hk }, D = DON_MAS[m.don], vd = valorDon(D, m.fu), T = TRUCOS[m.tr], T2 = m.et > 1 && TRUCOS[m.tr2];
  for (const h of [{ turno: JUNTOS.turno, antes: JUNTOS.antes, golpe: JUNTOS.golpe }, D.hk ? D.hk(vd) : {}, ganchoTruco(T, m, 'y'), T2 ? ganchoTruco(T2, m, 'y2') : {}, { lanza: JUNTOS.lanza, fin: JUNTOS.fin }]) for (const k in h) hk[k] = [...(hk[k] || []), h[k]];
  u.masc = m; if (D.da) D.da(u, vd); u.mem.mas = { n: 0, y: -9, y2: -9, v: VINCULO.ini[m.et], una: 0, w: null, i: -1, cz: -9, mar: 0, d: 0, c: 0, p: 0, z: 0, g: 0, jun: 0 }; Fight.prototype.peleaLejos.call(null, u); u.propios = u.spells; u.spells = [...u.spells, granTruco(m)]; return u; // si pelea de lejos se decide sin contar el gran truco, que no cuesta PA
}
for (const n of ['value', 'coloca']) { // al valorar una jugada y al colocarse cuenta con lo que alcanzan sus propios hechizos, no con el gran truco
  const hace = Fight.prototype[n]; Fight.prototype[n] = function (u, ...r) { if (!u.propios || u.spells === u.propios) return hace.call(this, u, ...r); const l = u.spells; u.spells = u.propios; try { return hace.call(this, u, ...r); } finally { u.spells = l; } };
}
{ const recibe = Fight.prototype.hurt; // se interpone: para una parte del golpe y queda mareada hasta que acabe el próximo turno de su dueño. Va por fuera del motor para que la arena, donde no ayudan, siga siendo la misma
  Fight.prototype.hurt = function (w, d, e, src, crit, o = {}) {
    const m = w.masc && w.mem.mas; if (!m || o.sec || !src || src.side === w.side || w.dead || this.over || m.mar || m.n - m.cz < CRUZA.cada || d < w.mhp * CRUZA.de) return recibe.call(this, w, d, e, src, crit, o);
    const v = Math.round(d * CRUZA.para[w.masc.et]), b = { s: 'sh', v, t: 9 }, q = { t: 'masco', u: w, w: src, k: 'cruza', v }; this.ev.push(q); w.buffs.unshift(b); const r = recibe.call(this, w, d, e, src, crit, o); w.buffs = w.buffs.filter(a => a !== b);
    if (b.v === v) this.ev = this.ev.filter(a => a !== q); else { q.v = v - b.v; m.cz = m.n; m.mar = 1; m.z++; m.p += q.v; if (!this.over && !w.dead) ataVinculo(this, w); } return r;
  };
}
function faltaTruco(u) { // turnos que le faltan a su dueño para que haga el truco: 0, en este turno. Vacío si no va por turnos
  const m = u.mem.mas, T = TRUCOS[u.masc.tr]; if (!m || !T.cada) return ''; const toca = u.pa !== undefined && m.n > 0, r = porEt(T.cada, u.masc.et) - (m.n - m.y); return T.cu === 'fin' ? Math.max(m.mar ? 1 : 0, r) : toca ? Math.max(1, r) : Math.max(0, r - 1);
}
const valorMas = (h, v, el) => { const u = heroUnit(h), f = Fight.prototype; return Math.max(1, Math.round(v * u.du * f.power.call(f, u, el) * u.dan)); }; // daño de un golpe suyo, con lo que tiene ese héroe
function valorTruco(h, tr, m) { // la cifra que se enseña: con lo que tiene ese héroe. m: la mascota
  const T = TRUCOS[tr], f = Fight.prototype, v = valTruco(T, poMas(h, m)); if (T.k || !h) return v; const u = heroUnit(h), b = f.best.call(f, u), e = { ascua: 'f', descarga: 'v', tromba: 'a', escarcha: 'a', raices: 't' }[tr] || m.el; return Math.max(1, Math.round(T.p ? v * u.du * f.power.call(f, u, e) * u.dan : T.q ? v * u.du * f.sana.call(f, u) * u.cur : v * u.du * b * .62 * u.esc));
}
const textoAyuda = (h, m) => { const D = DON_MAS[m.don], v = valorDon(D, m.fu); return D.d(D.pot && h ? Math.max(1, valorMas(h, v, m.don === 'trueno' ? 'v' : 'f')) : String(v).replace('.', ',')); };
const reacMas = (h, m) => elSenda(h) === m.el ? '' : reacDe(elSenda(h), m.el); // la reacción que hacen entre los dos

// ---- Quién lleva a quién ----
const masG = () => G.mas || (G.mas = { l: {}, hv: [], n: 0, pe: 0, pl: 0, ini: '', v: 2 }), dueno = id => G.heroes.find(h => h.mas === id) || null, nivelDe = id => nivelMas(masG().l[id].x), nombreMas = id => { const p = masG().l[id]; return p && p.n || formaMas(id, p ? etapaDe(nivelMas(p.x)) : 0); };
function mascotaDe(h) { // { id, nv nivel, et forma, ra rareza, c pelaje, t, tr su truco principal, tr2 el otro, don, el, fu fuerza } o null
  if (h.masc !== undefined) return h.masc; const p = h.mas && G && G.mas && G.mas.l[h.mas]; return p ? datosMascota(h.mas, nivelMas(p.x), p.c, p.t) : null;
}
const datosMascota = (id, nv, c, t) => { const M = MASCOTAS[id], et = etapaDe(nv); t = t && et ? 1 : 0; return { id, nv, et, ra: M.ra, c, t, tr: M.tr[t], tr2: M.tr[1 - t], don: M.don, el: M.el, fu: fuerzaMas(nv, M.ra) }; };
function llevaMascota(h, id) { for (const o of G.heroes) if (o.mas === id) delete o.mas; if (id && masG().l[id]) h.mas = id; else delete h.mas; }
// En una carta ocupa seis letras: especie (dos), nivel (dos), pelaje y truco. Las cartas de antes, de cuatro, decían la etapa en vez del nivel
const en36 = n => n.toString(36).padStart(2, '0'), cartaMascota = h => { const m = mascotaDe(h); return m ? en36(ESPECIES.indexOf(m.id)) + en36(m.nv) + m.c + m.t : ''; }, ES_MASCOTA = /^([0-9a-j][0-2]|[0-9a-z]{4})[0-3][01]$/;
function leeMascota(s) { if (!ES_MASCOTA.test(s)) return null; const v = s.length < 5, id = ESPECIES[parseInt(v ? s[0] : s.slice(0, 2), 36)], nv = v ? ETAPA[+s[1]] : parseInt(s.slice(2, 4), 36), [c, t] = s.slice(-2); return id && nv > 0 && nv <= MAXMAS && !(+t && nv < ETAPA[1]) ? datosMascota(id, nv, +c, +t) : null; }
const limpiaMote = s => Array.from(String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} '’.-]/gu, '')).slice(0, 14).join('').trim(), sinMote = (id, n) => MASCOTAS[id].n.includes(n) ? '' : n; // si se llama como su especie, no es un mote: al evolucionar cambia de nombre
const deAntes = x => { const v = [[0, 1], [40, ETAPA[1]], [140, 45]], i = x < 40 ? 0 : 1, [a, na] = v[i], [b, nb] = v[i + 1]; return PUNTOS_MAS[Math.floor(na + (Math.min(x, b) - a) / (b - a) * (nb - na))]; }; // antes crecían de 0 a 140 y no tenían nivel
function validaMas(o, hs) {
  if (!o || typeof o !== 'object') return null; const n = (v, a, b) => entre(aNum(v) | 0, a, b), a = { l: {}, hv: [], n: n(o.n, 0, 999), pe: n(o.pe, 0, 99), pl: n(o.pl, 0, 99), ini: INICIALES.includes(o.ini) ? o.ini : '', v: 2 }, l = o.l && typeof o.l === 'object' ? o.l : {}, viejo = o.v !== 2;
  for (const id of ESPECIES) { const p = l[id]; if (!p || typeof p !== 'object') continue; const cs = aNum(p.cs) & 15 || 1, c = n(p.c, 0, 3), x = n(p.x, 0, viejo ? 140 : PUNTOS_MAS[MAXMAS]); a.l[id] = { n: sinMote(id, limpiaMote(p.n)), x: viejo ? deAntes(x) : x, c: cs >> c & 1 ? c : [0, 1, 2, 3].find(i => cs >> i & 1), cs, t: p.t ? 1 : 0, b: n(p.b, 0, NIDO.barriga), m: p.m ? 1 : 0 }; }
  if (!a.l[a.ini]) a.ini = ''; for (const h of Array.isArray(o.hv) ? o.hv.slice(0, NIDO.huevos * 2) : []) if (h && MASCOTAS[h.e]) a.hv.push({ e: h.e, c: n(h.c, 0, 3), k: n(h.k, 0, 20) });
  const ya = new Set(); for (const h of hs) if (h.mas) { if (!a.l[h.mas] || ya.has(h.mas)) delete h.mas; else ya.add(h.mas); } return a;
}

// ---- Huevos ----
const masDeRegion = (r, f) => ESPECIES.find(e => MASCOTAS[e].r === r && !MASCOTAS[e].ini && f(MASCOTAS[e])), comunDe = r => masDeRegion(r, m => !m.ra), raraDe = r => masDeRegion(r, m => m.ra === 1), epicaDe = r => masDeRegion(r, m => m.ra === 2), legendariasDe = (r, hondo) => ESPECIES.filter(e => MASCOTAS[e].ra === 3 && (MASCOTAS[e].rs.includes(r) || hondo && !MASCOTAS[e].rs.length)); // hondo: en el Infierno y en la crónica del mes también aparece la que no guarda ningún jefe
const enNido = e => masG().hv.some(h => h.e === e), tieneMas = e => !!masG().l[e] || enNido(e), faltanPelajes = e => { const p = masG().l[e], hv = masG().hv.filter(h => h.e === e).map(h => h.c); return PELAJES.map((_, i) => i).filter(i => !(p && p.cs >> i & 1) && !hv.includes(i)); };
function nuevoHuevo(e, rnd = Math.random) { // de una especie que ya se tiene (o que está en camino), trae siempre un pelaje que falta. Los épicos y los legendarios caben aunque el nido esté lleno
  const m = masG(), l = faltanPelajes(e), ra = MASCOTAS[e].ra; if (!l.length || m.hv.length >= NIDO.huevos * (ra > 1 ? 2 : 1)) return null; let t = rnd() * l.reduce((a, i) => a + PELAJES[i].p, 0), c = l[l.length - 1]; for (const i of l) if ((t -= PELAJES[i].p) < 0) { c = i; break; } const h = { e, c, k: NIDO.k[ra] }; m.hv.push(h); return h;
}
const calienta = n => { let listos = 0; for (const h of masG().hv.slice(0, NIDO.calor)) if (h.k > 0 && !(h.k = Math.max(0, h.k - n))) listos++; return listos; }, huevosListos = () => G.mas ? G.mas.hv.filter(h => h.k < 1).length : 0;
function crece(id, n) { const p = masG().l[id], x0 = p.x, n0 = nivelMas(x0), e0 = etapaDe(n0); p.x = Math.min(PUNTOS_MAS[MAXMAS], x0 + Math.round(n)); const n1 = nivelMas(p.x), e1 = etapaDe(n1); return { id, n: p.x - x0, x0, x1: p.x, n0, n1, e0, e1, sube: e1 - e0 }; } // sube: cuántas veces ha evolucionado
const nivelHeroe = () => Math.max(1, ...G.heroes.map(h => h.lvl)), aprisa = (h, id) => nivelDe(id) < h.lvl / 2, nivelCuna = () => 1 + Math.min(13, Math.floor(nivelHeroe() / 15)); // la que va muy por detrás de su héroe aprende el doble de rápido; las que nacen con un héroe de nivel alto ya saben algo
const vaciaNido = () => { const m = masG(); return !m.hv.length && !Object.keys(m.l).some(e => !MASCOTAS[e].ini); };
function buscaHuevo(r, jefe, dif, hondo, rnd) { // qué huevo suelta este combate, si suelta alguno. Solo uno, el mejor que salga
  const m = masG(), sin = l => l.filter(e => faltanPelajes(e).length); let e = null;
  if (jefe) {
    if (dif > 1) { const l = sin(legendariasDe(r, hondo)), nu = l.filter(e => !tieneMas(e)); if (l.length) { m.pl++; if (rnd() < (SALE.leg + SALE.legMas * (m.pl - 1)) * (nu.length ? 1 : .4)) { m.pl = 0; const q = nu.length ? nu : l; return q[rnd() * q.length | 0]; } } }
    const q = sin([epicaDe(r)].filter(Boolean))[0]; if (q) { const nueva = !tieneMas(q); if (nueva) m.pe++; if (rnd() < (SALE.epica[dif] + (nueva ? SALE.epicaMas * (m.pe - 1) : 0)) * (nueva ? 1 : .4)) { if (nueva) m.pe = 0; return q; } }
    const a = raraDe(r); if (!tieneMas(a) || rnd() < SALE.rara + SALE.raraDif * dif) e = a;
  }
  if (!e && (vaciaNido() ? G.wins > 2 : rnd() < (.02 + .012 * m.n) * (tieneMas(comunDe(r)) ? 1 : 2.2))) e = comunDe(r);
  if (e && !MASCOTAS[e].ra && m.ini && !vaciaNido() && rnd() > 1 - SALE.ini) { const l = sin(INICIALES); if (l.length) e = l[rnd() * l.length | 0]; } return e && faltanPelajes(e).length ? e : null;
}
// Después de cada victoria: acompañar da puntos, el nido se calienta y puede aparecer un huevo. Devuelve lo que hay que contar
function cobraMascotas(foes, hs, dif = 0, junto = 0, rnd = Math.random, mimo = 0, hondo = 0) { // mimo: han comido tarta de nido. hondo: en el Infierno, donde los jefes cuentan como los más difíciles
  const m = masG(), jefe = foes.find(f => f.boss), o = { filas: [], crecen: [], listos: 0, huevo: null, lleno: 0 }, d = hondo ? 2 : dif; for (const id in m.l) { m.l[id].b = Math.max(0, m.l[id].b - 1); m.l[id].m = 0; }
  for (const h of hs) if (h.mas && m.l[h.mas]) { const q = crece(h.mas, (jefe ? GANA_MAS.jefe + GANA_MAS.dif * d : GANA_MAS.pelea) * (1 + mimo) * (aprisa(h, h.mas) ? 2 : 1)); o.filas.push(q); if (q.sube) o.crecen.push(h.mas); } o.listos = calienta(1 + mimo); m.n++;
  const r = foes.length ? +(jefe || foes[0]).mob.split('_')[0] : G.r; if (junto && !regionAbierta(r)) return o; const e = buscaHuevo(r, jefe, d, hondo, rnd); if (e) { o.huevo = nuevoHuevo(e, rnd); if (!o.huevo) o.lleno = 1; else if (!MASCOTAS[e].ra) m.n = 0; } return o;
}
function huevoLegendario(rnd = Math.random) { const l = ESPECIES.filter(e => MASCOTAS[e].ra === 3 && faltanPelajes(e).length), nu = l.filter(e => !tieneMas(e)), q = nu.length ? nu : l; return q.length ? nuevoHuevo(q[rnd() * q.length | 0], rnd) : null; } // el premio seguro de terminar la crónica del mes
function nace(i) { // abre un huevo listo: una mascota nueva, o un pelaje nuevo para la que ya se tiene
  const m = masG(), h = m.hv[i]; if (!h || h.k > 0) return null; m.hv.splice(i, 1); const p = m.l[h.e]; suma('nac'); if (p) { p.cs |= 1 << h.c; return { id: h.e, c: h.c, nueva: 0, ...crece(h.e, GANA_MAS.huevo) }; }
  return { id: h.e, c: h.c, nueva: 1, con: estrenaMas(h.e, h.c), sube: 0 };
}
function estrenaMas(id, c = 0) { masG().l[id] = { n: '', x: PUNTOS_MAS[nivelCuna()], c, cs: 1 << c, t: 0, b: 0, m: 0 }; const libre = grupo().find(h => !h.mas); if (libre) llevaMascota(libre, id); return libre || null; }
const eligeMas = () => !masG().ini; function eligeInicial(id) { const m = masG(); if (m.ini || !INICIALES.includes(id)) return null; m.ini = id; suma('nac'); return { id, c: 0, nueva: 1, con: estrenaMas(id), sube: 0 }; } // la primera, una vez por cuenta
// ---- Cuidados ----
const crecida_ = id => masG().l[id].x >= PUNTOS_MAS[MAXMAS], valeRacion = (id, k) => k.endsWith('b') ? RACION.jefe : k.endsWith('d') ? RACION.dulce[+k[0] === MASCOTAS[id].r ? 0 : 1] : +k[0] === MASCOTAS[id].r ? RACION.suya : RACION.otra, tieneHambre = id => masG().l[id].b < NIDO.barriga && !crecida_(id);
function daDeComer(id, k) { // gasta un material; devuelve lo que ha crecido, o null
  if (!masG().l[id] || !tieneHambre(id) || !(G.res[k] > 0) || !SE_COME.test(k)) return null; G.res[k]--; G.mas.l[id].b++; suma('rac'); return crece(id, valeRacion(id, k));
}
function mima(id) { // la primera caricia después de cada victoria también la hace crecer
  const p = masG().l[id]; if (!p) return null; if (p.m) return { n: 0, sube: 0 }; p.m = 1; suma('mim'); return crece(id, GANA_MAS.mimo);
}
const SE_COME = /_[0-3bhd]$/, despensa = id => Object.keys(G.res).filter(k => G.res[k] > 0 && SE_COME.test(k)).sort((a, b) => valeRacion(id, b) % RACION.jefe - valeRacion(id, a) % RACION.jefe || G.res[b] - G.res[a]); // golosinas, lo que sueltan los monstruos y plantas; los trofeos de jefe, al final: sirven para mejorar equipo
const mascotasCon = f => G.mas ? Object.keys(G.mas.l).filter(f).length : 0, cuantasMascotas = () => mascotasCon(() => 1), adultas = () => mascotasCon(id => etapaDe(nivelDe(id)) > 1), mejorNivelMas = () => G.mas ? Math.max(0, ...Object.keys(G.mas.l).map(nivelDe)) : 0, deRareza = ra => mascotasCon(id => MASCOTAS[id].ra >= ra), pelajes = () => G.mas ? Object.values(G.mas.l).reduce((a, p) => a + cuantasDe(p.cs), 0) : 0;
const botinMas = hs => hs.map(mascotaDe).filter(Boolean).reduce((a, m) => Math.max(a, (m.don === 'filon' ? valorDon(DON_MAS.filon, m.fu) : 0) + ([m.tr, m.et > 1 && m.tr2].includes('rebusca') ? valTruco(TRUCOS.rebusca, m.fu) : 0)), 0) / 100; // lo que encuentra de más al ganar
