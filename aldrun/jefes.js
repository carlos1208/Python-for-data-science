// Jefes: lo que hace distinto a cada uno. Todos avisan con un turno de margen y todos tienen respuesta.
// Una mecánica es un juego de ganchos (los mismos de las clases, ver HOOKS en engine.js) más sus textos: d = qué hace; c = cómo se responde; f = qué cambia cuando se enfurece;
// a(f, u, h) = lo que conviene recordar ahora mismo (u es el jefe; h, el héroe propio al que le toca, si es el caso), o nada.
// Aquí no hay azar propio ni reloj: todo sale de f.rnd, porque en una mazmorra en compañía cada aparato repite el combate por su cuenta.
const FURIA = .4, SIEMPRE = 999;                                                   // fracción de vida a la que se enfurece un jefe; duración de lo que no caduca
const rivales = (f, u) => f.units.filter(w => !w.dead && w.side !== u.side && !w.owner);
const avisoDe = (f, u) => f.zones.find(z => z.z === 'aviso' && z.owner === u);
const avisa = (f, u, cells, e, s) => { f.zones.push({ z: 'aviso', x: u.x, y: u.y, n: 0, t: 2, fx: [], owner: u, e, cells, k: new Set(cells.map(c => K(c.x, c.y))) }); f.ev.push({ t: 'aviso', u, s }); }; // casillas señaladas: lo que sea llega al empezar el próximo turno de u
const libera = (f, z) => { f.zones = f.zones.filter(q => q !== z); };
const libres = (f, u, a, b) => CELLS.filter(c => { const d = dist(c, u); return d >= a && d <= b && !f.solid(c.x, c.y) && !f.at(c.x, c.y) && !f.zones.some(z => z.z === 'brote' && z.x === c.x && z.y === c.y); });
const saca = (f, l) => l.splice(f.rnd() * l.length | 0, 1)[0];                      // una casilla al azar, que deja de estar disponible
const estalla = (f, u, sp, x, y, cells) => f.ev.push({ t: 'cast', u, sp, x, y, cells, mec: 1 });
const cadaDos = u => (u.mem.vez = (u.mem.vez || 0) + 1) % 2 === 1;
function furia(f, u) { if (u.mem.furia || u.hp <= 0 || u.hp >= u.mhp * FURIA) return; u.mem.furia = 1; f.ev.push({ t: 'furia', u }); f.addBuff(u, { s: 'dp', v: 15, t: SIEMPRE, src: u, n: 'Furia' }); }
const MEC = (n, d, c, fu, o) => ({ n, d, c, f: fu, ...o, herido(f, u, q) { if (o.herido) o.herido(f, u, q); furia(f, u); }, turno(f, u, q) { furia(f, u); if (o.turno) o.turno(f, u, q); } });

// ---- Estados que solo ponen los jefes ----
ESTADO('presion', { n: 'Presión', max: 3, t: SIEMPRE, ico: 'heat-haze', c: '#ff8a3d', d: 'Con 3 revienta. Cada golpe de agua le quita una.' });
ESTADO('brumoso', { n: 'Entre brumas', t: SIEMPRE, mod: { vul: -80 }, ico: 'fog', c: '#b9c8ff', d: 'Recibe un 80 % menos de daño mientras arda algún farol.' });
ESTADO('maldito', { n: 'Maldición', malo: 1, t: 3, ico: 'cursed-star', c: '#c79bff', d: 'Estalla a dos casillas a la redonda cuando le toque al Faraón. También daña a los monstruos.' });
ESTADO('escarcha', { n: 'Escarcha', malo: 1, max: 2, t: 3, ico: 'icicles-aura', c: '#a6e8ff', d: 'Con 2 se congela y pierde un turno. Se va andando.' });
ESTADO('ventisca', { n: 'Ventisca', t: SIEMPRE, oculto: 1, d: 'Quien no anda se congela.',
  fin(f, u, c, b) {
    if (u.mem.hielo) { u.mem.hielo = 0; return; } if (!b.src || b.src.dead || f.est(u, 'enraizado')) return;
    if (u.pasos >= (b.src.mem.furia ? 2 : 1)) { f.quita(u, 'escarcha'); return; } if (f.pon(b.src, u, 'escarcha', 1) < 2) return;
    f.quita(u, 'escarcha'); f.ev.push({ t: 'boom', x: u.x, y: u.y, n: 0, e: 'a' }); f.pega(b.src, u, 2, 'a'); if (!u.dead && !f.over && f.pon(b.src, u, 'aturdido', 1, 2)) u.mem.hielo = 1;
  } });

// ---- Lo que se ve al estallar cada cosa (no se lanzan de verdad: solo dan nombre y dibujo) ----
const RAICES = S('Raíces hambrientas', 0, [0, 99], [D('t', 4.4)], { a: ['c', 1], vfx: ['brote', 't', { obj: 'raices' }] });
const REVENTON = S('Reventón', 0, [0, 0], [D('f', 6)], { a: ['c', 2], vfx: ['nova', 'f', {}] });
const RELEVO = S('Maldición sin nombre', 0, [0, 99], [D('f', 4)], { a: ['c', 2], vfx: ['brote', 'som', {}] });
const LLAMARADA = S('Gran llamarada', 0, [0, 99], [D('f', 6)], { a: ['c', 3], vfx: ['llamarada', 'f', {}] });

// ---- Una por región, en el mismo orden ----
const MECANICAS = [
  MEC('Se parte en pedazos', 'Cada vez que pierde un quinto de su vida suelta un Jalatín. Si al empezar su turno tiene alguno pegado, se lo come y se cura.', 'Acaba con los pedazos o apártalos de su lado antes de que le toque.', 'Suelta los pedazos de dos en dos.', {
    a: (f, u) => f.units.some(w => !w.dead && w.trozo) && 'Acaba con los pedazos antes de que se los coma',
    herido(f, u) { while ((u.mem.trozos || 0) < 4 && u.hp > 0 && u.hp < u.mhp * (.8 - .2 * (u.mem.trozos || 0))) { u.mem.trozos = (u.mem.trozos || 0) + 1; for (let i = u.hp < u.mhp * FURIA ? 2 : 1; i--;) { const l = libres(f, u, 1, 3); if (!l.length) return; const d = Math.min(...l.map(c => dist(c, u))), c = saca(f, l.filter(q => dist(q, u) === d)), w = f.summon(u, { mob: 1, id: 0 }, c); w.trozo = 1; w.presa = 4; w.hp = w.mhp = Math.max(1, Math.round(u.mhp * .04)); } } },
    turno(f, u) { for (const w of f.units.filter(w => !w.dead && w.trozo && w.owner === u && dist(u, w) === 1)) { f.ev.push({ t: 'come', u, w }); f.kill(w); f.heal(u, u.mhp * .07); } },
  }),
  MEC('Raíces bajo el suelo', 'Cada dos turnos señala el suelo que pisa cada héroe. En su turno siguiente salen raíces que hieren y dejan en el sitio.', 'Sal de las casillas rojas antes de que le toque.', 'Las raíces ocupan también las casillas de alrededor.', {
    a: (f, u) => avisoDe(f, u) && 'Sal de las casillas rojas',
    turno(f, u) { const z = avisoDe(f, u); if (!z) return; libera(f, z); estalla(f, u, RAICES, z.cells[0].x, z.cells[0].y, z.cells); for (const w of f.enemigos(u)) if (z.k.has(K(w.x, w.y))) { f.pega(u, w, 4.4, 't'); if (!w.dead) f.pon(u, w, 'enraizado', 1, 1); } },
    fin(f, u) { if (!cadaDos(u)) return; const m = new Map(); for (const w of rivales(f, u)) for (const c of areaCells(['c', u.mem.furia ? 1 : 0], w.x, w.y, u)) if (!f.solid(c.x, c.y)) m.set(K(c.x, c.y), c); if (m.size) avisa(f, u, [...m.values()], 't', '¡Algo se mueve ahí abajo!'); },
  }),
  MEC('Coraza por delante', 'De frente recibe un 45 % menos de daño; por la espalda, un 30 % más. Mira hacia donde ha dado su último golpe.', 'Que uno aguante delante mientras los demás le pegan por detrás. A solas, rodéalo antes de atacar.', 'Se vuelve una vez por ronda hacia quien le pegue por la espalda.', {
    a: () => 'Azul, de frente: resiste más. Dorado, por la espalda: le duele más',
    inicio(f, u) { u.mira = { x: -1, y: 0 }; const l = rivales(f, u); if (l.length) f.gira(u, l.reduce((a, b) => dist(u, b) < dist(u, a) ? b : a)); },
    recibe(f, u, c) { const l = f.lado(u, c.from || c.src); return l > 0 ? 45 : l < 0 ? -30 : 0; },
    herido(f, u, c) { if (c.src && c.src !== u) { const l = f.lado(u, c.src), k = l > 0 ? 'frente' : l < 0 ? 'espalda' : ''; if (k) f.hitos[k] = (f.hitos[k] || 0) + 1; } if (u.mem.furia && c.src && c.src !== u && u.mem.vuelta !== f.round && f.lado(u, c.src) < 0) { u.mem.vuelta = f.round; f.gira(u, c.src); } },
  }),
  MEC('Horno a presión', 'Gana 1 de presión por turno. Con 3 señala lo que tiene alrededor y, en su turno siguiente, revienta.', 'Aléjate de las casillas rojas. Cada golpe de agua le baja la presión: si la pierde a tiempo, se apaga.', 'Gana la presión el doble de rápido.', {
    a: (f, u) => avisoDe(f, u) ? 'Sal de las casillas rojas o enfríalo con agua' : f.est(u, 'presion') === 2 && 'Está a punto: no te quedes a su lado',
    valora: (f, u, c) => c.e === 'a' && f.est(u, 'presion') ? 1 + f.est(u, 'presion') * .5 : 0,
    herido(f, u, c) { if (c.e !== 'a' || !f.est(u, 'presion')) return; f.quita(u, 'presion', 1); const z = avisoDe(f, u); if (z) { libera(f, z); f.ev.push({ t: 'apaga', u }); f.texto(u, '¡Se apaga!', '#8fd8ff'); } },
    turno(f, u) { const z = avisoDe(f, u); if (!z) { f.pon(u, u, 'presion', u.mem.furia ? 2 : 1); return; } libera(f, z); f.quita(u, 'presion'); estalla(f, u, REVENTON, u.x, u.y, z.cells); for (const w of f.enemigos(u)) if (z.k.has(K(w.x, w.y))) f.pega(u, w, 6, 'f'); },
    fin(f, u) { if (f.est(u, 'presion') >= 3 && !avisoDe(f, u)) avisa(f, u, areaCells(['c', 2], u.x, u.y, u).filter(c => !f.solid(c.x, c.y)), 'f', '¡Va a reventar!'); },
  }),
  MEC('Faroles en la niebla', 'Al empezar y cuando pierde la mitad de la vida enciende dos faroles, o uno si vas a solas. Mientras arda alguno, recibe un 80 % menos de daño.', 'Olvídate de ella y apaga los faroles, uno por uno.', 'Se cura un poco por cada farol encendido.', {
    a: (f, u) => f.est(u, 'brumoso') && 'Apaga los faroles: mientras ardan, apenas la hieres',
    inicio(f, u) { FAROLES(f, u); }, turno(f, u) { const n = f.units.filter(w => !w.dead && w.farol && w.owner === u).length; if (!n && !u.mem.media && u.hp < u.mhp * .5) { u.mem.media = 1; FAROLES(f, u); } else if (n && u.mem.furia) f.heal(u, u.mhp * .02 * n); },
  }),
  MEC('Maldición sin nombre', 'Cada dos turnos maldice a un héroe. En su turno siguiente la maldición estalla a dos casillas a la redonda y daña a todos, también a los monstruos.', 'Si la llevas, apártate de los tuyos y arrímate a los monstruos: al Faraón le quita un 7 % de su vida, y a sus guardias, un 35 %.', 'Maldice a dos héroes a la vez.', {
    a: f => { const w = f.units.find(w => !w.dead && f.est(w, 'maldito')); return w && `Lejos de los tuyos y junto a los monstruos: ${w.name} lleva la maldición`; },
    turno(f, u) {
      for (const w of f.enemigos(u)) { if (!f.est(w, 'maldito') || f.over || u.dead) continue; f.quita(w, 'maldito'); const x = w.x, y = w.y; estalla(f, u, RELEVO, x, y, areaCells(['c', 2], x, y, u).filter(c => !f.solid(c.x, c.y)));
        for (const q of f.units.filter(q => !q.dead && Math.abs(q.x - x) + Math.abs(q.y - y) <= 2)) if (q.side !== u.side) f.pega(u, q, 4, 'f'); else { f.hitos.rebote = (f.hitos.rebote || 0) + 1; f.hurt(q, q.mhp * (q === u ? .07 : .35), 'f', w, 0, { sec: 1 }); } }
    },
    fin(f, u) { if (!cadaDos(u)) return; const l = rivales(f, u).filter(w => !f.est(w, 'maldito')); for (let i = u.mem.furia ? 2 : 1; i-- && l.length;) f.pon(u, saca(f, l), 'maldito', 1, 3); },
  }),
  MEC('El frío cala los huesos', 'Quien acaba su turno sin haber andado gana escarcha. Con dos, se congela y pierde el turno siguiente.', 'Da al menos un paso cada turno, aunque sea a la casilla de al lado: la escarcha se va.', 'Hay que andar dos casillas.', {
    a: (f, u, h) => h && f.est(h, 'ventisca') && h.pasos < (u.mem.furia ? 2 : 1) ? u.mem.furia ? 'Anda dos casillas antes de acabar el turno' : 'Da un paso antes de acabar el turno' : '',
    inicio(f, u) { for (const w of rivales(f, u)) f.pon(u, w, 'ventisca', 1); }, turno(f, u) { for (const w of rivales(f, u)) if (!f.est(w, 'ventisca')) f.pon(u, w, 'ventisca', 1); },
  }),
  MEC('Siembra de brotes', 'Al acabar su turno planta dos brotes. Cada uno que siga ahí cuando vuelva a tocarle le cura un 1,5 % de su vida.', 'Pisa los brotes: se arrancan y curan un poco a quien los pisa.', 'Planta tres.', {
    a: f => f.zones.some(z => z.z === 'brote') && 'Pisa los brotes antes de que lo curen',
    turno(f, u) { const n = f.zones.filter(z => z.z === 'brote' && z.owner === u).length; if (n && u.hp < u.mhp) { f.ev.push({ t: 'brotan', u }); f.heal(u, u.mhp * .015 * n); } },
    fin(f, u) { const l = libres(f, u, 2, 5); let n = u.mem.furia ? 3 : 2; for (; n-- && l.length && f.zones.filter(z => z.z === 'brote').length < 6;) { const c = saca(f, l); f.zones.push({ z: 'brote', x: c.x, y: c.y, n: 0, t: SIEMPRE, fx: [], owner: u, e: 'v' }); f.ev.push({ t: 'planta', u, x: c.x, y: c.y }); } },
  }),
  MEC('Gran llamarada', 'Cada dos turnos toma aire y señala un abanico entero delante de él. En su turno siguiente lo abrasa.', 'Sal del abanico o ponte detrás de una roca: lo que tapa la vista también tapa el fuego.', 'El abanico es el doble de ancho.', {
    a: (f, u) => avisoDe(f, u) && 'Sal del abanico o cúbrete detrás de una roca',
    turno(f, u) { const z = avisoDe(f, u); if (!z) return; libera(f, z); const m = z.cells[z.cells.length >> 1]; estalla(f, u, LLAMARADA, m.x, m.y, z.cells); for (const w of f.enemigos(u)) if (z.k.has(K(w.x, w.y))) { f.hitos.abrasa = (f.hitos.abrasa || 0) + 1; f.pega(u, w, 6, 'f'); if (!w.dead) f.pon(u, w, 'quemado', 1, 2); } },
    fin(f, u) {
      if (!cadaDos(u)) return; let sale = null, mas = 0; for (const [dx, dy] of DIRS) { const l = []; for (let a = 1; a < 9; a++) { const m = u.mem.furia ? a : a + 1 >> 1; for (let b = -m; b <= m; b++) { const c = { x: u.x + dx * a + dy * b, y: u.y + dy * a + dx * b }; if (inGrid(c.x, c.y) && !f.solid(c.x, c.y) && f.los(u, c, 1)) l.push(c); } }
        const k = new Set(l.map(c => K(c.x, c.y))), v = rivales(f, u).filter(w => k.has(K(w.x, w.y))).reduce((s, w) => s + 10 + w.ame, 0); if (v > mas) { mas = v; sale = l; } } if (sale) avisa(f, u, sale, 'f', 'Toma aire…');
    },
  }),
  MEC('Se queda con tus palabras', 'Al empezar su turno le quita a cada héroe el último hechizo que ha lanzado: en su próximo turno no lo podrá usar.', 'Acaba siempre con el hechizo que menos falta te haga.', 'Se queda con los dos últimos.', {
    a: () => 'Acaba el turno con el hechizo que menos falta te haga',
    turno(f, u) { for (const w of rivales(f, u)) { const l = [...new Set(w.hechos.slice().reverse())].filter(n => w.spells.some(s => s.n === n && !s.arma && !s.masc)).slice(0, u.mem.furia ? 2 : 1); for (const n of l) w.cds[n] = Math.max(w.cds[n] || 0, 2); if (l.length) f.ev.push({ t: 'calla', u: w, src: u, l }); } },
  }),
];
function FAROLES(f, u) { // llamas quietas y frágiles, separadas entre sí (una sola para quien va a solas); cuando cae la última, se va la niebla
  const l = libres(f, u, 3, 5), puestos = []; for (let i = Math.min(2, rivales(f, u).length); i-- && l.length;) {
    const lejos = l.filter(c => puestos.every(p => dist(p, c) > 3)), c = saca(f, lejos.length ? lejos : l), w = f.summon(u, { mob: 1, id: 1 }, c); puestos.push(c); Object.assign(w, { name: 'Farol de bruma', look: 'farol', farol: 1, presa: 3, mpm: 0, pm: 0, spells: [], role: null }); w.hp = w.mhp = Math.max(1, Math.round(u.mhp * (rivales(f, u).length > 1 ? .06 : .04))); for (const e in w.res) w.res[e] = 0;
    w.hk = { cae: [(f, w) => { const u = w.owner; /* el de este combate: la IA ensaya en una copia */ if (!u.dead && !f.units.some(q => !q.dead && q.farol && q.owner === u)) { f.quita(u, 'brumoso'); f.texto(u, '¡Se levanta la niebla!', '#e5ffb8'); } }] };
  }
  if (puestos.length) f.pon(u, u, 'brumoso', 1);
}
const mecDe = u => u && u.boss ? MECANICAS[mazDe(u.mob)] : null;
// Lo que un jefe pide hacer con los pies, para la IA: cuánto conviene (menos) o no (más) acabar el turno de u en la casilla c. Se mide en casillas
function molestia(f, u, c) {
  let v = 0; const j = f.jefe; for (const z of f.zones) if (z.owner.side !== u.side) { if (z.cubre) v += z.k.has(K(c.x, c.y)) ? f.units.some(w => w !== u && !w.dead && w.hero && w.side === u.side && z.k.has(K(w.x, w.y))) ? -2 : -9 : 0; else if (z.z === 'aviso' && z.k.has(K(c.x, c.y))) v += 9; else if (z.z === 'brote' && z.x === c.x && z.y === c.y) v -= 4; }
  if (f.est(u, 'enganchado')) v += Math.max(0, dist(j, c) - (j.mem.furia ? 2 : 3)) * 3; // que el cable no llegue tirante
  if (f.est(u, 'ventisca') && u.pasos + c.d < (j.mem.furia ? 2 : 1)) v += 6;
  if (f.est(u, 'maldito')) { for (const w of f.units) if (!w.dead && w !== u && dist(w, c) <= 2) v += w.side === u.side ? w.owner ? 1 : 5 : w === j ? -7 : -3; } else for (const w of f.units) if (w !== u && !w.dead && w.side === u.side && f.est(w, 'maldito') && dist(w, c) <= 2) v += 3;
  return v;
}
