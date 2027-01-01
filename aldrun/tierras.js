// Las tierras lejanas: alrededor de los nueve mapas de siempre hay un anillo de dieciséis más, y en cada uno, un sitio propio. No toca la pantalla: se prueba en Node (tests/tierras.js). Las figuras y las ventanas están en parajes.js.
// Las casillas del mundo van de −1 a 3 en los dos ejes: las de dentro conservan sus números, así que las partidas, la historia y los logros de antes valen igual (partida.js, MUNDO).
// Cuando todo el grupo llega al nivel 200, las tierras lejanas de las diez regiones despiertan: sus monstruos suben al 200 y dan lo que corresponde a ese nivel.
// G.ti = { l [por región, qué ruinas se han leído], c { mapa: semana en la que se abrió su cofre }, b { mapa: victorias que llevaba la partida al vencer a su bestia }, s { mapa: día en el que se rezó }, z bendición { k, n victorias que le quedan } o null }
const ANILLO = [[-1, -1], [0, -1], [1, -1], [2, -1], [3, -1], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [-1, 3], [-1, 2], [-1, 1], [-1, 0]], puestoAnillo = (x, y) => ANILLO.findIndex(c => c[0] === x && c[1] === y);
const TIERRAS = { brota: 12, prodigio: 2, bendice: 8 }; // brota: victorias hasta que vuelve una bestia; prodigio: yacimientos de más en los valles; bendice: victorias que dura una bendición
// Qué hay en cada mapa del anillo: r ruina que se lee, s santuario, c cofre, b bestia con nombre, a valle con más que recoger, d cruce donde espera un duelista
const REPARTO_T = 'rscbrscabrscdrba', LUGAR = {
  r: { n: 'Ruinas', ico: ['oficios', 'stone-tablet', 't'], d: 'Una piedra con algo escrito.' }, s: { n: 'Santuario', ico: ['leyenda', 'sunrise', 'luz'], d: 'Una bendición al día para todo el grupo.' }, c: { n: 'Cofre escondido', ico: ['leyenda', 'locked-chest', 't'], d: 'Se llena otra vez cada lunes.' },
  b: { n: 'Guarida de una bestia', ico: ['leyenda', 'fangs', 'san'], d: 'Un monstruo con nombre, más fuerte que los demás y mejor pagado.' }, a: { n: 'Valle fértil', ico: ['leyenda', 'sprout', 'vida'], d: 'Más que recoger que en ningún otro sitio.' }, d: { n: 'Cruce de duelistas', ico: ['leyenda', 'crossed-swords', 'f'], d: 'Alguien espera para medirse contigo.' },
};
const lugarDe = (r, x, y) => { const i = puestoAnillo(x, y); return i < 0 ? '' : REPARTO_T[(r % 2 ? 16 - i : i) + r * 5 & 15]; }, lugaresDe = (r, k) => ANILLO.filter(([x, y]) => lugarDe(r, x, y) === k), cualEs = (r, x, y) => lugaresDe(r, lugarDe(r, x, y)).findIndex(c => c[0] === x && c[1] === y);
const claveMapa = (r, x, y) => `${r}${cifraMapa(x)}${cifraMapa(y)}`, rumbo = (x, y) => { const v = y < 0 ? 'norte' : y > 2 ? 'sur' : '', h = x < 0 ? 'oeste' : x > 2 ? 'este' : ''; return v && h ? { norteeste: 'nordeste', norteoeste: 'noroeste', sureste: 'sudeste', suroeste: 'sudoeste' }[v + h] : v || h; };

// ---- Lo mío ----
const tiNueva = () => ({ l: REGIONS.map(() => 0), c: {}, b: {}, s: {}, z: null }), tierras = () => G.ti ||= tiNueva(), ES_MAPA = /^\d[0-4][0-4]$/;
function validaTi(o) {
  if (!o || typeof o !== 'object') return null; const t = tiNueva(), n = (v, m) => entre(Math.floor(aNum(v)), 0, m); t.l = t.l.map((_, r) => n(o.l && o.l[r], 15)); for (const k of ['c', 'b', 's']) for (const m in o[k] && typeof o[k] === 'object' ? o[k] : {}) if (ES_MAPA.test(m)) t[k][m] = n(o[k][m], 1e9);
  if (o.z && Object.hasOwn(BENDICIONES, o.z.k) && n(o.z.n, TIERRAS.bendice)) t.z = { k: o.z.k, n: n(o.z.n, TIERRAS.bendice) }; return t;
}

// ---- Santuarios: una bendición al día en cada uno. Dura unas cuantas victorias y solo sirve contra monstruos ----
const BENDICIONES = {
  f: { n: 'Mano de la brasa', ico: ['burning-passion', 'f'], d: 'El grupo hace un 8 % más de daño.', g: { dano: () => 8 } },
  g: { n: 'Corteza del tejo', ico: ['leather-armor', 'hie'], d: 'El grupo recibe un 8 % menos de daño.', g: { recibe: () => 8 } },
  l: { n: 'Ojo de la urraca', ico: ['coins', 'luz'], d: 'Un 25 % más de oro y de experiencia.', mas: .25 },
};
const rezado = (k, t = Date.now()) => tierras().s[k] === diaDe(t), puedeRezar = (k, t) => lugarDe(...deClave(k)) === 's' && !rezado(k, t), deClave = k => [+k[0], +k[1] - 1, +k[2] - 1];
function reza(k, b, t = Date.now()) { if (!puedeRezar(k, t) || !Object.hasOwn(BENDICIONES, b)) return null; tierras().s[k] = diaDe(t); return tierras().z = { k: b, n: TIERRAS.bendice }; }
const bendicion = () => { const z = G && G.ti && G.ti.z; return z && z.n > 0 ? BENDICIONES[z.k] : null; }, masBendito = () => { const b = bendicion(); return b && b.mas || 0; };
const conBendicion = us => { const b = bendicion(); if (b && b.g) for (const u of us) if (u.hero && !u.k) colgar(u, b.g); return us; }, gastaBendicion = () => { const z = G.ti && G.ti.z; if (!z) return null; if (!--z.n) G.ti.z = null; return { k: z.k, n: z.n }; };

// ---- Cofres escondidos ----
const cofreLleno = (k, w = semanaDe()) => lugarDe(...deClave(k)) === 'c' && tierras().c[k] !== w, nivelLejos = k => { const [r, x, y] = deClave(k); return nivelZona(r, x, y)[1]; };
function abreEscondido(k, w = semanaDe(), rnd = Math.random) { // oro, chatarra, materiales de la región y una pieza épica del nivel de la zona
  if (!cofreLleno(k, w)) return null; const r = +k[0], l = nivelLejos(k), p = { oro: Math.round((40 + l * 9) * (1 + rnd() * .3)), ch: Math.round(8 + l * .5), res: {}, loot: [conArma(rollItem(l, rnd, 2), grupo())] }; tierras().c[k] = w; suma('esc');
  for (const m of ['m', 'l', 'h', 'z']) p.res[r + '_' + m] = 4 + rnd() * 4 | 0; p.res[r + '_g'] = 2; G.gold += p.oro; G.ch = (G.ch | 0) + p.ch; for (const m in p.res) mete(m, p.res[m]); for (const it of p.loot) if (G.inv.length < MAX_BOLSA) G.inv.push(it); else G.gold += Math.round(itemPrice(it) / 4); return p;
}

// ---- Bestias con nombre: tres por región, cada una con su rasgo ----
const RASGOS = {
  san: ['Sangre hirviendo', 'Con menos de media vida hace un 35 % más de daño.', { dano: (f, u) => u.hp < u.mhp / 2 ? 35 : 0 }],
  pie: ['Piel de piedra', 'En las dos primeras rondas recibe un 45 % menos de daño.', { recibe: f => f.round < 3 ? 45 : 0 }],
  ham: ['Hambre vieja', 'Recupera de vida un 30 % del daño que hace.', { golpe(f, u, c) { if (c.d > 0 && u.hp < u.mhp) f.heal(u, c.d * .3, null, { sec: 1 }); } }],
  cos: ['Costra cambiante', 'Recibe un 30 % menos de daño del último elemento que la ha herido.', { herido(f, u, c) { if (c.e) u.mem.costra = c.e; }, recibe: (f, u, c) => c.e && u.mem.costra === c.e ? 30 : 0 }],
  jau: ['Cabeza de manada', 'Mientras le quede compañía recibe un 40 % menos de daño.', { recibe: (f, u) => f.units.some(w => w !== u && !w.dead && w.side === u.side && !w.owner) ? 40 : 0 }],
  cre: ['Crecida', 'Hace un 10 % más de daño en cada ronda que pasa, hasta un 60 %.', { dano: f => Math.min(6, f.round - 1) * 10 }],
};
const BESTIAS = [ // por región: [nombre, monstruo, rasgo]
  [['Marqués de Gelatina', 0, 'cos'], ['Colarroja la Cuentera', 1, 'san'], ['Don Setín de la Umbría', 3, 'ham']],
  [['Colmillo de Liquen', 0, 'jau'], ['La Zarza que Espera', 1, 'cre'], ['Abuelo Asta', 3, 'pie']],
  [['Pinza de Aduana', 0, 'pie'], ['La Medusa del Espejo', 2, 'cos'], ['Contramaestre Sal', 3, 'ham']],
  [['Mellado, el del Pico', 0, 'jau'], ['Escoria Mayor', 1, 'pie'], ['La Gema que Mira', 3, 'cos']],
  [['Zumbido', 0, 'ham'], ['El Barón de la Verruga', 2, 'pie'], ['Juncal la Tuerta', 3, 'cre']],
  [['Garra de Mediodía', 0, 'san'], ['Vendas de Nadie', 1, 'ham'], ['Cuerno del Alba', 3, 'pie']],
  [['Aullido Blanco', 0, 'jau'], ['Muralla', 1, 'pie'], ['Escama de Enero', 2, 'cre']],
  [['Sombrero de Duque', 0, 'san'], ['Filo Esmeralda', 1, 'jau'], ['La Flor de las Nueve', 2, 'ham']],
  [['Brasa Mayor', 0, 'san'], ['Caballero sin Castillo', 1, 'pie'], ['Lengua de Lava', 2, 'cre']],
  [['El Portero Hueco', 0, 'pie'], ['La Sombra de Alguien', 1, 'cos'], ['El que Cuenta Estrellas', 2, 'cre']],
];
const bestiaDe = (r, x, y) => lugarDe(r, x, y) === 'b' ? BESTIAS[r][cualEs(r, x, y)] : null, faltaBestia = k => { const v = tierras().b[k]; return v === undefined ? 0 : Math.max(0, TIERRAS.brota - (G.wins - v)); };
function enemigosBestia(r, x, y, n = grupo().length, rnd = Math.random) { // ella y su compañía
  const [nom, i, ras] = bestiaDe(r, x, y), [lo, hi] = nivelZona(r, x, y), l = Math.min(MAXLV, hi + 1), u = mobUnit(r, i, l, dureza(l) * (1.2 + .7 * (n - 1)) * (despiertas() ? 1.35 : 1)); u.name = nom; u.s = 1.45; u.bestia = 1; u.hp = u.mhp = Math.round(u.mhp * (1.6 + .7 * (n - 1))); u.mpa += 2; colgar(u, RASGOS[ras][2]);
  return [u, ...Array.from({ length: n * 2 - 1 }, () => mobUnit(r, rnd() * 4 | 0, lo + Math.round(rnd() * (hi - lo))))];
}
function cobraBestia(p, k, rnd = Math.random) { // sobre el botín del combate: una pieza épica o legendaria, el doble de oro y una gema
  const r = +k[0], l = nivelLejos(k), it = conArma(rollItem(l, rnd, rnd() < .25 ? 3 : 2), grupo()); tierras().b[k] = G.wins; suma('bes'); p.loot.unshift(it); if (G.inv.length < MAX_BOLSA) G.inv.push(it); else G.gold += Math.round(itemPrice(it) / 4);
  G.gold += p.oro; p.oro *= 2; p.ch += 6 + Math.round(l / 10); G.ch += 6 + Math.round(l / 10); p.res[r + '_g'] = (p.res[r + '_g'] || 0) + 1; mete(r + '_g', 1); return p;
}

// ---- Ruinas: cuatro piedras por región que, juntas, cuentan lo que había antes de la Crónica ----
const RUINAS = [
  ['El primer molino', 'Aquí hubo un molino antes de que hubiera trigo. Lo levantó una familia que había oído hablar del pan y no quería que la pillara sin nada.', 'Los niños de la familia hacían girar las aspas a mano, por las tardes, para que no se oxidara la esperanza. Lo pone así. Era gente de frases.', 'Un invierno llegó una mujer con un saco de semillas y una libreta. Cambió el saco por la historia del molino. Dijo que salía ganando.', 'Del saco salió el primer campo, y del campo, la aldea. El nombre lo puso la mujer de la libreta: en la lengua vieja, Aldrún quiere decir «por si acaso».'],
  ['El trato de la madera', 'Los leñadores y los árboles se hablaban a gritos, que es como se habla cuando nadie escucha.', 'Una leñadora dejó el hacha en el suelo y preguntó cuál podía cortar. Tardaron tres días en contestarle. Los árboles no tienen prisa ni cuando conviene.', 'El trato fue este: por cada árbol caído, un cuento leído en voz alta al que se quedara. Firmaron con resina y con pulgar.', 'Hace mucho que nadie lee. El trato sigue en pie, y el bosque lleva la cuenta: se le deben cuatro mil y pico cuentos.'],
  ['La campana hundida', 'El puerto tenía una campana tan grande que hubo que hacerle el campanario alrededor.', 'Una noche de temporal la tocaron tanto rato que se cayó al mar. El barco al que avisaban entró a salvo, guiado por el chapuzón.', 'Dicen que aún suena con la marea baja. Quien la oye sueña con un sitio en el que no ha estado, y al despertar sabe llegar.', 'Por eso construyeron el faro: no porque faltara luz, sino porque echaban de menos que alguien avisara.'],
  ['Las cinco linternas', 'Bajaron cinco y subieron cinco. Conviene decirlo al principio, porque esta historia da mucho miedo.', 'Se les apagó la primera linterna al tercer día. A la segunda le quedaba aceite, pero dejó de dar luz por solidaridad.', 'A oscuras, uno se puso a cantar. Los cristales de la pared le contestaron, y cada uno brilló un poco al hacerlo.', 'Salieron cantando por turnos, doce horas. De ahí viene la costumbre, y también que en la mina nadie diga que canta mal: no se sabe cuándo hará falta.'],
  ['La olla de la bienvenida', 'El pantano no tenía caminos. Quien llegaba hasta aquí llegaba perdido, mojado y de mal humor.', 'Una vieja puso una olla al fuego y un farol en la puerta. No preguntaba quién eras hasta el segundo plato.', 'A cada visita le pedía un ingrediente y el nombre. Los ingredientes iban a la olla. Los nombres los bordaba en un mantel.', 'El mantel llegó a medir cuarenta pasos. Cuando la niebla se lo llevó, la vieja salió a buscarlo. Hay quien dice que todavía no ha vuelto, y que por eso la niebla huele a sopa.'],
  ['El rey que firmaba mal', 'El faraón tenía una letra espantosa. Los canteros copiaban su firma como podían, y en cada piedra ponía una cosa distinta.', 'Un día pidió que le leyeran su nombre y cada cual leyó uno. Se rio tanto que lo declaró fiesta.', 'Cuando murió, nadie supo cuál era el bueno. Grabaron todos. Cuarenta y dos nombres, y debajo, una raya para quien se le ocurriera otro.', 'Alguien ha lijado la piedra. Queda la raya. Si tuvieras un cincel, podrías escribir cualquiera, y quizá acertaras.'],
  ['La casa de las mantas', 'En la montaña había una casa sin puerta, para que nadie tuviera que llamar.', 'Dentro, cien mantas. Quien llegaba cogía una. Quien se marchaba dejaba otra, aunque fuera fea. Las feas abrigaban igual.', 'Un rey mandó contarlas para cobrar impuestos. El contable entró, se sentó un momento y estuvo allí diecinueve años. Muy a gusto.', 'El rey subió a buscarlo en persona y se quedó fuera, esperando a que alguien le abriera. No había puerta, pero eso él no lo sabía. Aún hace frío alrededor.'],
  ['El jardín que soñaba', 'Plantaron aquí un jardín para que la gente durmiera bien. Funcionó demasiado.', 'Lo que soñaba uno lo soñaban todos, y por la mañana desayunaban comentándolo. Había quien pedía que le cambiaran el final.', 'Una niña soñó con un dinosaurio amable. Por la mañana había una huella en el huerto. La familia la regó, por educación.', 'Cuando la gente se fue, el jardín siguió soñando solo. Sueña con lo último que le contaron, y con lo que cree que venía después.'],
  ['La forja de las cerillas', 'Esto fue una fábrica de cerillas. La montaña se ofreció a encenderlas gratis y nadie leyó la letra pequeña.', 'El castillo de al lado compraba mil al año, para leer de noche. Tenían la mejor biblioteca del mundo. Te imaginas cómo acaba.', 'Los caballeros sacaron los libros en brazos, uno por uno, y volvieron a entrar a por más. A ellos no los sacó nadie.', 'Los libros los guardó un dragón en lo alto, lejos de las chispas. Los sabe de memoria. Le fastidia que le pregunten por el final.'],
  ['Donde se acaba la tinta', 'Aquí el mapa estaba sin dibujar. Quien lo hacía se quedó sin tinta y escribió: «Continuará».', 'Hubo quien vino a ver qué continuaba. Encontraron una llanura blanca y, en medio, una silla.', 'Se sentaron por turnos a contar lo que querían que hubiera. Y lo que contaban iba estando, pero solo mientras alguien escuchara.', 'Levantaron la ciudadela así, piso a piso, de palabra. La última persona se marchó de noche, sin hacer ruido. Desde entonces todo está igual de alto y no dice nada.'],
];
const piedraDe = (r, x, y) => { const i = cualEs(r, x, y); return lugarDe(r, x, y) === 'r' ? { i, n: RUINAS[r][0], t: RUINAS[r][i + 1], ya: tierras().l[r] >> i & 1 } : null; }, leidas = r => p1s(G.ti ? G.ti.l[r] : 0);
function leePiedra(r, i) { // la primera vez enseña algo: experiencia. Con las cuatro, un premio
  const t = tierras(); if (t.l[r] >> i & 1) return null; t.l[r] |= 1 << i; suma('pie'); const l = regHi(r), filas = grupo().map(h => filaXp(h, Math.min(mobXp(l) * 3, xpNeed(Math.min(MAXLV - 1, h.lvl)) * .5))), fin = t.l[r] === 15; if (!fin) return { filas, n: leidas(r) };
  const it = conArma(rollItem(l, Math.random, 3), grupo()), oro = 200 + l * 25; G.gold += oro; if (G.inv.length < MAX_BOLSA) G.inv.push(it); else G.gold += Math.round(itemPrice(it) / 4); return { filas, n: 4, fin, oro, loot: [it] };
}

// ---- Mapas pisados: los nueve de siempre son los bits 0 a 8 y los del anillo, del 9 al 24 ----
const bitMapa = (x, y) => lejana(x, y) ? 9 + puestoAnillo(x, y) : x + y * 3, pisado = (r, x, y) => !!((lg().c['x' + r] || 0) >> bitMapa(x, y) & 1), lejosPisados = () => REGIONS.reduce((a, _, r) => a + p1s((lg().c['x' + r] || 0) >> 9), 0), piedrasLeidas = () => REGIONS.reduce((a, _, r) => a + leidas(r), 0);
