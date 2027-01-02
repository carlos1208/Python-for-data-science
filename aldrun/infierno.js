// El Infierno: una bajada sin fondo para quien ya ha llegado arriba. No toca la pantalla: se prueba en Node (tests/infierno.js). La grieta de la aldea y las ventanas están en abismo.js.
// Va por círculos de cinco pisos. En cada uno viven los monstruos de una región y el quinto piso lo guarda su jefe. Cada piso es más duro que el anterior y no hay último.
// Todo sale de la semana: los mismos círculos, castigos y pactos para cualquiera, de lunes a lunes. Por eso se puede comparar quién llega más abajo, y por eso perder enseña: el piso sigue siendo el mismo.
// G.inf = { x el piso más hondo que se ha limpiado nunca, s el de esta semana, w semana, c [círculos con el cofre ya cobrado esta semana], d bajada en marcha o null: { n piso que toca, v pactos hechos, o los que se ofrecen, f los que faltan por hacer, l si hay un piso empezado, k los que se han dejado a medias }, t pisos limpiados, g guardianes vencidos, l lo que se cobró de más por batir la marca, en círculos }
const INFIERNO = { nivel: 100, cada: 5, base: .9, paso: 1.045, castigos: [6, 16, 26], grupo: 1.32, tope: 1e4, medias: 2 }; // base: fuerza del piso 1; paso: lo que se multiplica en cada piso; castigos: el piso en el que empieza cada uno; grupo: lo que se añade a los pisos sin guardián, que son más fáciles; medias: combates que se pueden dejar a medias en una bajada

const circuloDe = n => Math.ceil(n / INFIERNO.cada), esGuardian = n => n % INFIERNO.cada === 0, primerPiso = c => (c - 1) * INFIERNO.cada + 1, fuerzaPiso = n => INFIERNO.base * Math.pow(INFIERNO.paso, n - 1) * (esGuardian(n) ? 1 : INFIERNO.grupo);
const colgar = (u, parte) => { const h = ganchos([parte]); for (const k in h) u.hk[k] = [...(u.hk[k] || []), ...h[k]]; }; // le añade ganchos a una unidad ya hecha, sin tocar los de nadie más

// ---- Castigos: lo que los monstruos tienen a su favor. Cada semana salen tres, uno tras otro según se baja ----
// [nombre, icono, paleta, qué hace, cómo se responde, { m: ganchos de cada monstruo, h: ganchos de cada héroe, mas: monstruos de más }]
const CASTIGOS = {
  a: ['Sangre hirviendo', 'enrage', 'san', 'Los monstruos con menos de media vida hacen un 25 % más de daño.', 'Acaba con uno antes de empezar con otro.', { m: { dano: (f, u) => u.hp < u.mhp / 2 ? 25 : 0 } }],
  b: ['Última voluntad', 'heart-wings', 'vida', 'Al caer, cada monstruo cura un 12 % de vida a los suyos que tenga a 3 casillas o menos.', 'Sepáralos, o túmbalos a la vez.', { m: { cae(f, u) { for (const w of f.units) if (w !== u && !w.dead && w.side === u.side && !w.owner && dist(w, u) < 4 && w.hp < w.mhp) f.heal(w, w.mhp * .12, null, { sec: 1 }); } } }],
  c: ['Piel de piedra', 'brick-wall', 't', 'En las dos primeras rondas, los monstruos reciben un 35 % menos de daño.', 'Guarda lo más fuerte para la tercera ronda.', { m: { recibe: f => f.round < 3 ? 35 : 0 } }],
  d: ['Aliento ardiente', 'burning-passion', 'f', 'Quien acabe su turno pegado a un monstruo queda Quemado.', 'Golpea y apártate, o lleva a alguien que quite males.', { h: { fin(f, u) { const w = f.units.find(w => !w.dead && w.side !== u.side && dist(w, u) === 1); if (w) f.pon(w, u, 'quemado', 1); } } }],
  e: ['Hambre vieja', 'fangs', 'san', 'Los monstruos recuperan de vida un 20 % del daño que hacen.', 'Los escudos y las esquivas los dejan sin comer.', { m: { golpe(f, u, c) { if (c.d > 0 && u.hp < u.mhp) f.heal(u, c.d * .2, null, { sec: 1 }); } } }],
  f: ['El último en pie', 'half-dead', 'luz', 'El último monstruo que quede hace un 40 % más de daño y recibe un 20 % menos.', 'Deja para el final al más flojo.', { m: { dano: (f, u) => soloQueda(f, u) ? 40 : 0, recibe: (f, u) => soloQueda(f, u) ? 20 : 0 } }],
  g: ['Costra cambiante', 'scale-mail', 't', 'Cada monstruo recibe un 25 % menos de daño del último elemento que lo ha herido.', 'Alterna elementos: de paso, saltan más reacciones.', { m: { herido(f, u, c) { if (c.e) u.mem.costra = c.e; }, recibe: (f, u, c) => c.e && u.mem.costra === c.e ? 25 : 0 } }],
  h: ['Enjambre', 'three-friends', 'luz', 'En cada piso espera un monstruo más.', 'Los poderes de zona valen el doble.', { mas: 1 }],
};
const soloQueda = (f, u) => !f.units.some(w => w !== u && !w.dead && w.side === u.side && !w.owner);
const orden_ = (l, r) => { l = [...l]; for (let i = l.length; i > 1;) { const j = r() * i-- | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }; // baraja una copia
const castigosSemana = w => orden_(Object.keys(CASTIGOS), rng32(w * 6151 + 11)).slice(0, INFIERNO.castigos.length), castigosDe = (w, n) => castigosSemana(w).filter((_, i) => n >= INFIERNO.castigos[i]);
const pisoInf = (w, n) => { const c = circuloDe(n), v = Math.floor((c - 1) / 10), l = orden_(REGIONS.map((_, i) => i), rng32(w * 7919 + v * 101 + 3)); return { n, c, r: l[(c - 1) % 10], jefe: esGuardian(n), pen: castigosDe(w, n).join('') }; }; // en diez círculos seguidos salen las diez regiones

// ---- Pactos: se ofrecen tres al vencer a cada guardián y duran toda la bajada. Todos dan algo y todos cobran algo ----
// [nombre, icono, paleta, cuántas veces cabe, z => texto, (unidad, z) => lo que cambia en ella, z => ganchos]
const vida_ = (u, k) => { u.hp = u.mhp = Math.max(1, Math.round(u.mhp * k)); };
const PACTOS = {
  a: ['Sangre por fuerza', 'bloody-sword', 'san', 3, z => `Hacéis un ${z * 14} % más de daño, pero tenéis un ${z * 6} % menos de vida.`, (u, z) => vida_(u, 1 - z * .06), z => ({ dano: () => z * 14 })],
  b: ['Huesos de hierro', 'leather-armor', 'hie', 3, z => `Tenéis un ${z * 16} % más de vida, pero hacéis un ${z * 5} % menos de daño.`, (u, z) => vida_(u, 1 + z * .16), z => ({ dano: () => -z * 5 })],
  c: ['Filo hambriento', 'archery-target', 'luz', 2, z => `Tenéis un ${z * 10} % más de crítico y vuestros críticos hacen un ${z * 10} % más, pero recibís un ${z * 4} % más de daño.`, (u, z) => { u.crit = Math.min(75, u.crit + z * 10); u.mcrit *= 1 + z * .1; }, z => ({ recibe: () => -z * 4 })],
  d: ['Prisa de quien huye', 'boots', 'v', 1, () => 'Tenéis 1 PM más, pero un 6 % menos de vida.', u => { u.mpm = Math.min(6, u.mpm + 1); vida_(u, .94); }, null],
  e: ['Caldera interior', 'lungs', 'vida', 1, () => 'Tenéis 1 PA más en cada turno, pero recibís un 10 % más de daño.', u => { u.mpa = Math.min(12, u.mpa + 1); }, () => ({ recibe: () => -10 })],
  f: ['Chispa voraz', 'power-lightning', 'tie', 2, z => `Vuestras reacciones hacen un ${z * 45} % más de daño, pero el primer poder de cada turno hace un ${z * 6} % menos.`, (u, z) => { u.chis += z * .45; }, z => ({ dano: (f, u) => u.hechos.length ? 0 : -z * 6 })],
  g: ['Manto de almas', 'templar-shield', 'hie', 2, z => `Empezáis cada piso con un escudo del ${z * 16} % de vuestra vida durante 4 turnos, pero vuestras curas valen un ${z * 8} % menos.`, null, z => ({ inicio(f, u) { f.shield(u, u.mhp * z * .16, 4, null); }, cura: () => -z * 8 })],
  h: ['Manos de santidad', 'heart-beats', 'vida', 2, z => `Vuestras curas y vuestros escudos valen un ${z * 20} % más, pero hacéis un ${z * 5} % menos de daño.`, null, z => ({ cura: () => z * 20, escudo: () => z * 20, dano: () => -z * 5 })],
  i: ['Festín', 'healing', 'vida', 2, z => `Quien tumba a un monstruo recupera un ${z * 14} % de su vida, pero tenéis un ${z * 4} % menos.`, (u, z) => vida_(u, 1 - z * .04), z => ({ mata(f, u, c) { if (c.w && c.w.side !== u.side && u.hp < u.mhp) f.heal(u, u.mhp * z * .14, null, { sec: 1 }); } })],
  j: ['Sin vuelta atrás', 'big-wave', 'a', 2, z => `Desde la ronda 3 hacéis un ${z * 7} % más de daño por cada ronda, hasta un ${z * 35} %. En las dos primeras, un ${z * 8} % menos.`, null, z => ({ dano: f => f.round < 3 ? -z * 8 : Math.min(5, f.round - 2) * z * 7 })],
  k: ['Último aliento', 'half-dead', 'hie', 1, () => 'Una vez por piso, el golpe que tumbaría a alguien lo deja en pie con un 25 % de vida, pero tenéis un 8 % menos.', u => vida_(u, .92), () => ({ salva(f, u) { if (u.mem.infSalva) return; u.mem.infSalva = 1; u.hp = 1; f.texto(u, '¡Todavía no!'); f.heal(u, u.mhp * .25, null, { sec: 1 }); } })],
  l: ['Espinas negras', 'thorn-helix', 'som', 2, z => `Devolvéis un ${z * 16} % del daño que os hacen, pero esquiváis peor: recibís un ${z * 3} % más.`, null, z => ({ inicio(f, u) { f.mejora(u, u, 'esp', z * 16, 99); }, recibe: () => -z * 3 })],
  m: ['Cazagigantes', 'guillotine', 'f', 2, z => `Hacéis un ${z * 20} % más de daño a los guardianes, pero un ${z * 4} % menos a los demás.`, null, z => ({ dano: (f, u, c) => c.w && c.w.boss ? z * 20 : -z * 4 })],
  n: ['Compás maldito', 'drum', 'som', 2, z => `Cada paso del ritmo os da ${z * 3} puntos más, pero tenéis un ${z * 4} % menos de vida.`, (u, z) => { u.comp += z * 3; vida_(u, 1 - z * .04); }, null],
};
const cuentaPac = (v, k) => [...v].filter(c => c === k).length, okPactos = v => typeof v === 'string' && v.length < 60 && [...v].every(k => Object.hasOwn(PACTOS, k)) && Object.keys(PACTOS).every(k => cuentaPac(v, k) <= PACTOS[k][3]), topePac = Object.values(PACTOS).reduce((a, p) => a + p[3], 0);
const listaPactos = v => [...new Set(v)].map(k => { const [n, ico, pal, tope, d] = PACTOS[k], z = cuentaPac(v, k); return { k, n, ico, pal, tope, z, d: d(z) }; });
const ofrecePactos = (w, v, turno) => orden_(Object.keys(PACTOS), rng32(w * 4801 + turno * 197 + 29)).filter(k => cuentaPac(v, k) < PACTOS[k][3]).slice(0, 3).join(''); // turno: cuántos se han ofrecido ya. A quien vaya por el mismo sitio le salen los mismos
function pacta(u, v) { for (const { k, z } of listaPactos(v)) { const [, , , , , cambia, g] = PACTOS[k]; if (cambia) cambia(u, z); if (g) colgar(u, g(z)); } return u; }

// ---- Quién espera en cada piso, y con quién se baja ----
function enemigosPiso(n, w = semanaDe(), hs = grupo(), rnd = Math.random) {
  const P = pisoInf(w, n), l = Math.max(...hs.map(h => h.lvl)), N = hs.length, k = fuerzaPiso(n), mas = P.pen.includes('h') ? 1 : 0; let foes;
  if (P.jefe) { const K_ = JEFE_INF[P.r] * JEFE_N[N - 1] * (N < 2 && JEFE_SOLO[P.r] || 1) * k, b = mobUnit(P.r, 'b', l, K_); b.hp = b.mhp = Math.round(b.mhp * (.62 + .5 * (N - 1))); foes = [b, ...Array.from({ length: N * 2 - 1 + mas }, (_, i) => mobUnit(P.r, i % 4, Math.max(1, l - 1), K_))]; }
  else { const g = genGroup(P.r, l - 3, l, N, rnd), min = N < 2 ? 2 : N * 2 - 1; while (g.length < min) g.push({ i: rnd() * 4 | 0, l }); foes = g.slice(0, 7).concat(mas ? [{ i: rnd() * 4 | 0, l }] : []).map(q => mobUnit(P.r, q.i, q.l, dureza(q.l) * k)); }
  for (const u of foes) for (const c of P.pen) if (CASTIGOS[c][5].m) colgar(u, CASTIGOS[c][5].m); return foes;
}
const JEFE_INF = [1.76, 1.6, 1.6, 1.6, 1.56, 1.72, 1.62, 1.22, 1.62, 1.36]; // en su región, cada jefe se mide a su nivel; aquí todos llegan al del grupo. Con esto, a la misma hondura cuestan parecido (tests/infierno.js guardianes)
function preparaPiso(us, n, v = '', w = semanaDe()) { const p = castigosDe(w, n); for (const u of us) { if (!u.hero || u.k) continue; pacta(u, v); for (const c of p) if (CASTIGOS[c][5].h) colgar(u, CASTIGOS[c][5].h); } return us; } // us: los héroes, ya hechos para el combate

function mapaInf(w, n) { // el terreno de un piso: el centro libre, y por los bordes, lagos de lava en vez de parte de los pilares
  const m = genMap(9000 + w * 53 % 4001 + n * 17, true), r = rng32(w * 13 + n * 7 + 1); for (const [k, t] of m) if (t === 1 && r() < .55) m.set(k, 2); return m;
}

// ---- La bajada ----
const infNuevo = (t = Date.now()) => ({ x: 0, s: 0, w: semanaDe(t), c: [], d: null, t: 0, g: 0, l: 0 }), infierno = (t = Date.now()) => pasaInf(G.inf = G.inf || infNuevo(t), t), infAbierto = () => nivelMax() >= INFIERNO.nivel;
function pasaInf(q, t = Date.now()) { const w = semanaDe(t); if (q.w !== w) { q.w = w; q.s = 0; q.c = []; q.d = null; } return q; } // el lunes todo cambia de sitio y se empieza de nuevo
const topeCirculo = (q = infierno()) => Math.max(Math.floor(q.x / 2 / INFIERNO.cada), Math.floor(q.s / INFIERNO.cada)) + 1; // hasta qué círculo se puede bajar de golpe: el siguiente al último guardián de esta semana, o la mitad de lo más hondo que se haya llegado
function ofreceInf(d, w) { while (d.f > 0) { d.o = ofrecePactos(w, d.v, d.h++); if (d.o) return d; d.f = 0; } d.o = ''; return d; }
function empiezaBajada(c = 1) { const q = infierno(); if (q.d || !infAbierto() || !esEntero(c, 1, topeCirculo(q))) return null; q.d = ofreceInf({ n: primerPiso(c), v: '', o: '', f: c - 1, h: 0, l: 0, k: 0 }, q.w); return q.d; } // quien baja de golpe hace ahora los pactos de los guardianes que se salta. h: cuántas veces se han ofrecido
function eligePacto(i) { const q = infierno(), d = q.d, k = d && d.o[i]; if (!k || !okPactos(d.v + k)) return null; d.v += k; d.f--; ofreceInf(d, q.w); return k; }
function pasaPacto() { const q = infierno(), d = q.d; if (!d || !d.o) return false; d.f--; ofreceInf(d, q.w); return true; }
function entraPiso() { // se apunta que el combate empieza: si se cierra el juego a mitad, se puede repetir el piso, pero solo dos veces por bajada
  const d = infierno().d; if (!d || d.o) return null; if (d.l && ++d.k > INFIERNO.medias) return null; d.l = 1; return d.n;
}
function dejaBajada() { const q = infierno(); if (!q.d) return false; q.d = null; return true; }

// ---- Lo que se gana. Cada piso paga siempre algo; el cofre de cada guardián, una vez por semana ----
const templeInf = c => c < 3 ? 1 : c < 5 ? 2 : 3, laurelInf = c => 4 + c * 2, regionPremio = l => Math.max(0, Math.min(9, Math.floor(l / 20) - 1)), premioCirculo = c => c % 2 ? 'j' : 'c'; // j: pieza ancestral; c: pieza de clase
function piezaInf(c, l, hs, rnd = Math.random) { // la pieza del cofre. Desde el quinto círculo, el temple pasa del que da cualquier mazmorra, y sube con cada círculo
  if (premioCirculo(c) === 'c') { const p = piezaClase(l - 2, hs, rnd, 1); if (p) { p.q = Math.max(p.q, 3); return conArma(p, hs); } }
  const it = piezaJefe(regionPremio(l), 2, hs.map(h => (sendaDe(h) || { el: CLS[h.cls].els[0] }).el), rnd), [a, b] = TEMPLE[templeInf(c)]; it.k = templeInf(c) < 3 ? a + (rnd() * (b - a + 1) | 0) : Math.min(b, a + Math.floor((c - 5) / 2) + (rnd() < .5 ? 1 : 0)); return conArma(it, hs);
}
function cofreInf(c, hs, l, rnd = Math.random) { // lo que guarda el guardián del círculo c
  const r = regionPremio(l), res = {}, loot = [piezaInf(c, l, hs, rnd)]; for (let i = 0; i < Math.min(4, 1 + Math.floor(c / 2)); i++) { const g = gemaDe(Object.keys(GEMAS)[rnd() * Object.keys(GEMAS).length | 0], entre(nivelTalla(r) + (c > 3 ? 1 : 0) + (c > 7 ? 1 : 0), 1, r + 1)); res[g] = (res[g] || 0) + 1; }
  if (loot[0].q === ANCESTRAL) { const R_ = jefeDePieza(loot[0].t), J = jefG(); J.c[R_] = (J.c[R_] || 0) | 1 << sitiosJefe(R_).indexOf(loot[0].s); } return { loot, res, ch: Math.round((30 + l * .5) * Math.min(6, 1 + c * .4)) };
}
function cobraPiso(n, foes, hs = grupo(), rnd = Math.random, w = infierno().w) { // reparte lo del piso y deja la bajada en el siguiente. Va aparte de cobra(): aquí no cuentan ni la región ni la dificultad de las guaridas. w: la semana en la que se empezó; si el lunes llega a mitad de un combate, se cobra lo normal y nada más
  const q = infierno(), P = pisoInf(w, n), en = q.w === w, donde = regionPremio(Math.max(...hs.map(h => h.lvl))), com = comidaEn(donde), l = Math.max(...hs.map(h => h.lvl)), k = Math.min(3, 1 + n * .04), marca = en && n > q.x; let oro = Math.round(foes.reduce((a, m) => a + (6 + m.lvl * 1.6) * (m.boss ? 6 : 1), 0) * k * (1 + ventaja('oro', hs) + (com.oro || 0))), lau = 0, res = {}, loot = [], ch = Math.round(chatarraCaida(foes, k) * (1 + ventaja('chatarra', hs))), cofre = 0;
  for (const m of foes) if (regionAbierta(P.r)) { G.kills[m.mob] = (G.kills[m.mob] || 0) + 1; if (rnd() < .5 + (com.mat || 0)) res[m.mob] = (res[m.mob] || 0) + 1; }
  if (rnd() < Math.min(.6, .2 + n * .015)) loot.push(conArma(rollItem(l, rnd, n > 15 ? 2 : 1), hs));
  if (P.jefe) { q.g++; cuentaSemana('m'); if (en && !q.c.includes(P.c)) { q.c.push(P.c); cofre = 1; const z = cofreInf(P.c, hs, l, rnd); loot.unshift(...z.loot); for (const i in z.res) res[i] = (res[i] || 0) + z.res[i]; ch += z.ch; lau += laurelInf(P.c); } if (en && P.c > q.l) { q.l = P.c; lau += 5 + P.c; } } else cuentaSemana('z');
  G.wins++; G.gold += oro; G.ch = (G.ch | 0) + ch; for (const i in res) G.res[i] = (G.res[i] || 0) + res[i]; if (lau) ganaLaureles(lau); for (const it of loot) guardaPieza(it);
  q.t++; if (en) { q.s = Math.max(q.s, n); q.x = Math.max(q.x, n); } const d = q.d; if (en && d && d.n === n) { d.l = 0; d.n = Math.min(INFIERNO.tope, n + 1); if (P.jefe) { d.f++; ofreceInf(d, q.w); } }
  const filas = hs.map(h => filaXp(h, fightXp(foes, h.lvl, heroStats(h).sab) * k * (1 + ventaja('xp', hs) + (com.xp || 0)) / (1 + REPARTO * (hs.length - 1)))); return { oro, res, ch, loot, filas, lau, inf: { n, c: P.c, marca, cofre, jefe: P.jefe }, mas: cobraMascotas(foes, hs, 0, 0, rnd, com.nido || 0, 1), com: gastaComida(donde), eli: gastaElixir(donde) };
}
function caeEnPiso() { const q = infierno(), d = q.d; if (!d) return null; q.d = null; return { n: d.n, v: d.v, s: q.s, desde: primerPiso(topeCirculo(q)) }; } // al caer se acaba la bajada, pero se puede volver a empezar desde el último guardián vencido

// ---- Quién ha bajado más esta semana: tú, quien comparte su grupo en la arena y los grupos de la casa, que también bajan, poco a poco, de lunes a domingo ----
const diaSemana = (t = Date.now()) => ((Math.floor(t / 864e5) + 3) % 7 + 7) % 7; // 0, lunes
function pisoCasa(r, i, t = Date.now()) { const w = semanaDe(t), a = rng32(w * 331 + i * 77 + 5), fin = 2 + i * .95 + a() * 6, va = Math.min(1, .3 + diaSemana(t) * (.1 + a() * .06)); return Math.max(1, Math.floor(fin * va)); }
function tablaInf(fichas = [], yo = 'yo', t = Date.now()) {
  const q = infierno(t), casa = rivalesCasa(temporada(t)).map((r, i) => ({ id: r.id, casa: 1, n: r.n, hs: r.hs, p: pisoCasa(r, i, t) })), gente = fichas.filter(f => !f.casa && f.id !== yo && f.z && f.z[0] === q.w && f.z[1] > 0).map(f => ({ id: f.id, n: f.n, hs: f.hs, p: f.z[1] }));
  return [...gente, ...casa, { id: yo, mia: 1, n: nombreGrupo(), hs: grupo(), p: q.s }].sort((a, b) => b.p - a.p || !!b.mia - !!a.mia || !!a.casa - !!b.casa || (a.n < b.n ? -1 : 1));
}
const fichaInf = (t = Date.now()) => { const q = infierno(t); return [q.w, q.s]; }, okFichaInf = z => Array.isArray(z) && esEntero(z[0], 0, 1e5) && esEntero(z[1], 0, 999) ? [z[0], z[1]] : null; // lo que ven los demás: semana y piso

function validaInf(o, t = Date.now()) {
  if (!o || typeof o !== 'object') return null; const q = infNuevo(t), n = (v, m = 1e6) => esEntero(v, 0, m) ? v : 0; q.x = n(o.x, INFIERNO.tope); q.w = n(o.w, 1e5); q.s = Math.min(q.x, n(o.s, INFIERNO.tope)); q.t = n(o.t); q.g = n(o.g); q.l = Math.min(n(o.l, INFIERNO.tope), Math.floor(q.x / INFIERNO.cada)); q.c = Array.isArray(o.c) ? [...new Set(o.c.filter(v => esEntero(v, 1, Math.floor(q.s / INFIERNO.cada))))] : [];
  const D = o.d; if (D && typeof D === 'object' && esEntero(D.n, 1, INFIERNO.tope) && okPactos(D.v) && D.n <= Math.max(q.s + 1, primerPiso(topeCirculo(q)))) { q.d = { n: D.n, v: D.v, o: '', f: n(D.f, topePac), h: n(D.h, 999), l: D.l ? 1 : 0, k: n(D.k, 9) }; if (D.o && okPactos(D.o) && D.o.length <= 3 && new Set(D.o).size === D.o.length && [...D.o].every(k => okPactos(D.v + k))) q.d.o = D.o; if (!q.d.o) ofreceInf(q.d, q.w); } return pasaInf(q, t);
}
