// Leyes de la semana y favores del público: lo que cambia un combate de arena sin tocar a los héroes. No toca la pantalla: se prueba en Node (tests/cumbre.js).
// La ley cambia cada lunes y vale para los dos bandos, así que cada semana conviene otro grupo. Los favores se eligen durante un torneo y solo ayudan a quien los tiene. En el combate van en la mesa (m.ley y m.fav) y llegan a cada héroe en h.ley y h.fav.
const heroesDeF = (f, u) => f.units.filter(w => w.side === u.side && w.hero && !w.dead);
const LEYES = [ // [nombre, icono, paleta, texto, ganchos]
  ['Sangre caliente', 'burning-passion', 'f', 'Todos hacen un 25 % más de daño.', { dano: () => 25 }],
  ['Tierra yerma', 'dead-wood', 'san', 'Las curas y los escudos valen un 35 % menos.', { cura: () => -35, escudo: () => -35 }],
  ['Viento a favor', 'wind-slap', 'v', 'Todos tienen 1 PM más y esquivan uno de cada doce golpes.', { stats(s) { s.pm += 1; }, esquiva: () => 8 }],
  ['Tormenta de elementos', 'lightning-storm', 'tie', 'Las reacciones entre elementos hacen un 60 % más de daño.', { stats(s) { s.chis += .6; } }],
  ['Compás vivo', 'drum', 'som', 'Cada paso del ritmo da 4 puntos más: encadenar poderes distintos vale mucho más.', { stats(s) { s.comp += 4; } }],
  ['Marea creciente', 'big-wave', 'a', 'Desde la ronda 3, todos hacen un 8 % más de daño por cada ronda que pasa.', { dano: f => Math.max(0, f.round - 2) * 8 }],
  ['Cara a cara', 'crossed-swords', 'ace', 'Los golpes a 1 o 2 casillas hacen un 20 % más; a más de 5, un 10 % menos.', { dano: (f, u, c) => !c.w ? 0 : dist(u, c.w) < 3 ? 20 : dist(u, c.w) > 5 ? -10 : 0 }],
  ['Juramento', 'three-friends', 'luz', 'Cuando cae un héroe, los suyos recuperan un 10 % de vida y hacen un 20 % más de daño durante 3 turnos.', { cae(f, u) { for (const w of heroesDeF(f, u)) { f.heal(w, w.mhp * .1, null, { sec: 1 }); f.mejora(w, w, 'dp', 20, 3); } } }],
  ['Sed de gloria', 'laurel-crown', 'luz', 'Quien derriba a un héroe rival recupera un 25 % de su vida.', { mata(f, u, c) { if (c.w && c.w.hero) f.heal(u, u.mhp * .25, null, { sec: 1 }); } }],
  ['Salida rápida', 'sprint', 'v', 'En su primer turno, todos tienen 2 PA y 1 PM más.', { turno(f, u) { if (u.mem.leySal) return; u.mem.leySal = 1; f.pa(u, 2); f.pm(u, 1); } }],
  ['Ojo por ojo', 'spiked-armor', 'san', 'Todos devuelven un 12 % del daño que reciben.', { inicio(f, u) { f.mejora(u, u, 'esp', 12, 99); } }],
].map(([n, ico, pal, d, g]) => ({ n, ico, pal, d, ...g }));
const semanaDe = (t = Date.now()) => Math.floor((Math.floor(t / 864e5) + 3) / 7), finSemana = w => ((w + 1) * 7 - 3) * 864e5, leySemana = (t = Date.now()) => semanaDe(t) * 4 % LEYES.length; // las semanas empiezan en lunes, con el calendario de la hora universal. De una a otra se salta de cuatro en cuatro: no se repite ninguna en once semanas

// Cada favor lleva una letra; repetida, es el mismo favor más fuerte. [nombre, icono, paleta, cuántas veces se puede tomar, z => texto, z => ganchos]
const FAVORES = {
  a: ['Rugido de la grada', 'lion', 'f', 3, z => `Todo el grupo hace un ${z * 6} % más de daño.`, z => ({ dano: () => z * 6 })],
  b: ['Olor a sangre', 'bleeding-wound', 'san', 3, z => `Hacéis un ${z * 9} % más de daño a quien tenga menos de media vida.`, z => ({ dano: (f, u, c) => c.w && c.w.hp < c.w.mhp / 2 ? z * 9 : 0 })],
  c: ['Primer acto', 'thunder-blade', 'luz', 3, z => `El primer poder de cada turno hace un ${z * 10} % más de daño.`, z => ({ dano: (f, u) => u.hechos.length ? 0 : z * 10 })],
  d: ['Doble filo', 'crossed-swords', 'f', 2, z => `Hacéis un ${z * 12} % más de daño y recibís un ${z * 5} % más.`, z => ({ dano: () => z * 12, recibe: () => -z * 5 })],
  e: ['Ojo de halcón', 'archery-target', 'luz', 3, z => `Tenéis un ${z * 5} % más de crítico, y vuestros críticos hacen un ${z * 6} % más.`, z => ({ stats(s) { s.crit += z * 5; s.mcrit *= 1 + z * .06; } })],
  g: ['Chispas', 'power-lightning', 'tie', 2, z => `Vuestras reacciones entre elementos hacen un ${z * 30} % más de daño.`, z => ({ stats(s) { s.chis += z * .3; } })],
  h: ['Tambores', 'drum', 'som', 2, z => `Cada paso del ritmo os da ${z * 2} puntos más.`, z => ({ stats(s) { s.comp += z * 2; } })],
  i: ['Gran final', 'bloody-sword', 'san', 2, z => `Al derribar a un rival, ganáis 2 PA (una vez por turno) y un ${z * 10} % más de daño durante 2 turnos.`, z => ({ turno(f, u) { u.mem.favFin = 0; }, mata(f, u, c) { if (!c.w || !c.w.hero) return; if (f.cur === u && !u.mem.favFin) { u.mem.favFin = 1; f.pa(u, 2); } f.mejora(u, u, 'dp', z * 10, 2); } })],
  j: ['Piel de toro', 'leather-armor', 'hie', 3, z => `Todo el grupo tiene un ${z * 7} % más de vida.`, z => ({ stats(s) { s.hp *= 1 + z * .07; } })],
  k: ['Escudo de honor', 'templar-shield', 'hie', 3, z => `Empezáis el combate con un escudo del ${z * 11} % de vuestra vida, durante 3 turnos.`, z => ({ inicio(f, u) { f.shield(u, u.mhp * z * .11, 3, null); } })],
  l: ['Vendas limpias', 'heart-beats', 'vida', 2, z => `Vuestras curas y vuestros escudos valen un ${z * 12} % más.`, z => ({ cura: () => z * 12, escudo: () => z * 12 })],
  m: ['Sanguijuela', 'fangs', 'san', 3, z => `Recuperáis de vida un ${z * 5} % del daño que hacéis con cada golpe.`, z => ({ golpe(f, u, c) { if (c.d > 0 && u.hp < u.mhp) f.heal(u, c.d * z * .05, null, { sec: 1 }); } })],
  n: ['Contra las cuerdas', 'muscular-torso', 'ace', 2, z => `Con menos de un 40 % de vida recibís un ${z * 12} % menos de daño.`, z => ({ recibe: (f, u) => u.hp < u.mhp * .4 ? z * 12 : 0 })],
  o: ['Última palabra', 'half-dead', 'luz', 1, () => 'Una vez por combate, a cada uno el golpe que lo tumbaría lo deja en pie con un 10 % de vida.', () => ({ salva(f, u) { if (u.mem.favSalva) return; u.mem.favSalva = 1; u.hp = 1; f.texto(u, '¡Todavía no!'); f.heal(u, u.mhp * .1, null, { sec: 1 }); } })],
  p: ['Hermandad', 'three-friends', 'tie', 2, z => `Cuando cae uno de los vuestros, los demás recuperan un ${z * 12} % de vida y hacen un ${z * 12} % más de daño durante 3 turnos.`, z => ({ cae(f, u) { for (const w of heroesDeF(f, u)) { f.heal(w, w.mhp * z * .12, null, { sec: 1 }); f.mejora(w, w, 'dp', z * 12, 3); } } })],
  q: ['Pies ligeros', 'boots', 'v', 1, () => 'Todo el grupo tiene 1 PM más.', () => ({ stats(s) { s.pm += 1; } })],
  r: ['Brazo largo', 'targeting', 'v', 1, () => 'Vuestros poderes a distancia llegan 1 casilla más lejos.', () => ({ stats(s) { s.ran += 1; } })],
  s: ['Buen comienzo', 'sunrise', 'luz', 2, z => `En vuestro primer turno tenéis ${z} PA más, y empezáis con ${z} más de recurso.`, z => ({ stats(s) { s.reci += z; }, turno(f, u) { if (u.mem.favIni) return; u.mem.favIni = 1; f.pa(u, z); } })],
  t: ['Segundo viento', 'lungs', 'vida', 2, z => `Cada 3 rondas ganáis 1 PA y recuperáis un ${z * 5} % de vida.`, z => ({ turno(f, u) { if (f.round % 3 || !unaVez(u, 'favAire', f.round)) return; f.pa(u, 1); if (u.hp < u.mhp) f.heal(u, u.mhp * z * .05, null, { sec: 1 }); } })],
  u: ['Espinas', 'thorn-helix', 'som', 2, z => `Devolvéis un ${z * 9} % del daño que os hacen.`, z => ({ inicio(f, u) { f.mejora(u, u, 'esp', z * 9, 99); } })],
};
const MAX_FAVORES = 14, cuentaFav = (s, k) => [...s].filter(c => c === k).length, okFavores = s => typeof s === 'string' && s.length <= MAX_FAVORES && [...s].every(k => Object.hasOwn(FAVORES, k)) && Object.keys(FAVORES).every(k => cuentaFav(s, k) <= FAVORES[k][3]);
const listaFavores = s => [...new Set(s)].map(k => { const [n, ico, pal, tope, d] = FAVORES[k], z = cuentaFav(s, k); return { k, n, ico, pal, z, tope, d: d(z) }; }), ofreceFavores = (s, rnd, n = 3) => { const l = Object.keys(FAVORES).filter(k => cuentaFav(s, k) < FAVORES[k][3]), o = []; while (o.length < n && l.length) o.push(l.splice(rnd() * l.length | 0, 1)[0]); return o.join(''); }; // tres distintos, que todavía quepan
const poderesFavor = h => [...(h.ley >= 0 && LEYES[h.ley] ? [LEYES[h.ley]] : []), ...(h.fav ? listaFavores(h.fav).map(q => ({ n: q.n, d: '', ...FAVORES[q.k][5](q.z) })) : [])];
const REGLAS_FAVOR = () => [LEYES.map(({ n, d, ico, pal, ...g }) => Object.values(g).map(String)), Object.values(FAVORES).map(f => [f[3], String(f[5])]), String(poderesFavor), String(heroesDeF)].join();
