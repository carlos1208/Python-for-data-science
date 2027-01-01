// Datos del juego: elementos, características, regiones, monstruos y equipo. Las clases están en clases/.
const MAXLV = 200;
// op: el elemento que le gana. La rueda: el agua apaga el fuego, el fuego quema la tierra y sus plantas, la tierra para el aire y el aire levanta el agua
const ELS = {
  t: { n: 'Tierra', st: 'fue', c: '#d08a3e', op: 'f' },
  f: { n: 'Fuego', st: 'int', c: '#ff6a3d', op: 'a' },
  a: { n: 'Agua', st: 'sue', c: '#3fb4e6', op: 'v' },
  v: { n: 'Aire', st: 'agi', c: '#7ed957', op: 't' },
};
const STATS = {
  vit: { n: 'Vitalidad', d: '+1 punto de vida por punto' },
  sab: { n: 'Sabiduría', d: '+0,2 % de experiencia por punto' },
  fue: { n: 'Fuerza', d: 'Daño de tierra' },
  int: { n: 'Inteligencia', d: 'Daño de fuego y curas' },
  sue: { n: 'Suerte', d: 'Daño de agua y botín' },
  agi: { n: 'Agilidad', d: 'Daño de aire y placaje' },
};

// ---- Roles de monstruo ----
const MSUM = id => ({ k: 'sum', id, mob: 1 });
const ROLES = {
  bruto: { hp: 1.1, du: 1, pa: 6, pm: 4, agi: 1, sp: e => [S('Porrazo', 3, [1, 1], [D(e, 3)])] },
  tirador: { hp: .8, du: .9, pa: 6, pm: 3, agi: .7, sp: e => [S('Disparo', 3, [1, 7], [D(e, 2.6)])] },
  mago: { hp: .75, du: .9, pa: 7, pm: 3, agi: .5, sp: e => [S('Estallido', 4, [1, 5], [D(e, 3.2)], { a: ['x', 1], pt: 1 }), S('Drenaje', 3, [1, 6], [D(e, 1.8), RPA(1)], { pt: 1 })] },
  tanque: { hp: 1.45, du: .8, pa: 6, pm: 3, agi: 1.3, res: 10, sp: e => [S('Aplastar', 4, [1, 1], [D(e, 3.8), PUSH(1)], { pt: 1 }), S('Caparazón', 2, [0, 0], [SH(3, 2, ME)], { cd: 3 })] },
  veloz: { hp: .85, du: .95, pa: 6, pm: 6, agi: 1.6, sp: e => [S('Zarpazo', 3, [1, 1], [D(e, 2.3)], { pt: 1 }), S('Toxina', 3, [1, 2], [DOT(e, 1.4, 2)], { cd: 2 })] },
  sanador: { hp: .8, du: .75, pa: 6, pm: 3, agi: .6, sp: e => [S('Remiendo', 3, [0, 6], [H(4)], { pt: 1, nl: 1 }), S('Pedrada', 3, [1, 5], [D(e, 2.4)])] },
};

// ---- Regiones: 20 niveles cada una ----
// monstruo: [nombre, dibujo, colorA, colorB, rol, elemento, recurso]
const REGIONS = [
  { n: 'Praderas de Aldrún', camp: 'Aldea de Aldrún', g: ['#8cc152', '#7fb548'], side: '#5b7f34', out: '#6ba03e', liq: '#4aa7c9', dec: ['arbol', 'roca', 'flor'], d: 'Colinas amables, molinos y jalatinas con mal genio.',
    m: [['Jalatín', 'gel', '#5fc9a4', '#c9f7e2', 'bruto', 'a', 'Jalea verde'], ['Zorro pillo', 'bestia', '#e0692a', '#ffe9cf', 'bruto', 't', 'Cola de zorro'], ['Tordo ladrón', 'ave', '#4b6fb5', '#ffd35c', 'tirador', 'v', 'Pluma azul'], ['Setín', 'seta', '#d9483b', '#fff1dc', 'sanador', 'f', 'Espora roja']],
    b: ['Rey Jalatín', 'gel', '#2f9e8a', '#ffe27a', 'a', 'Corona gelatinosa', [S('Salpicón real', 4, [1, 4], [D('a', 3.4)], { a: ['c', 1], pt: 1 }), S('Aplaste', 3, [1, 1], [D('a', 3.2)])]] },
  { n: 'Bosque Susurrante', camp: 'Claro del Tejo', g: ['#4f8f58', '#478350'], side: '#2c5a3a', out: '#35704a', liq: '#2f7f8d', dec: ['pino', 'arbol', 'roca'], d: 'Los árboles hablan bajito. Casi nunca dicen nada bueno.',
    m: [['Lobo de musgo', 'bestia', '#5d7d58', '#cfe3a9', 'veloz', 'v', 'Colmillo verde'], ['Zarzal', 'planta', '#3f8c3a', '#f06a9b', 'tirador', 't', 'Espina larga'], ['Búho sabio', 'ave', '#8b6a4c', '#f8e6b8', 'mago', 'v', 'Pluma parda'], ['Ciervo anciano', 'bestia', '#7a5a3a', '#8fce5a', 'tanque', 't', 'Asta musgosa']],
    b: ['Madre Zarza', 'planta', '#7a2f63', '#ffb04d', 't', 'Semilla madre', [S('Látigo de zarza', 3, [1, 6], [D('t', 2.6), PULL(3)]), S('Bosque hambriento', 4, [0, 0], [D('t', 4)], { a: ['c', 2], pt: 1 }), S('Brotes', 3, [1, 3], [MSUM(1)], { free: 1, cd: 4 }), S('Savia espesa', 2, [0, 0], [H(5, ME)], { cd: 4 })]] },
  { n: 'Costa de Coral', camp: 'Puerto Salobre', g: ['#f0dca4', '#e8d194'], side: '#c3a566', out: '#e3ca8a', liq: '#35b5c8', dec: ['coral', 'palmera', 'roca'], d: 'Arena blanca, mareas raras y cangrejos con deudas.',
    m: [['Pinzón', 'cangrejo', '#e2583e', '#ffd2b0', 'tanque', 'a', 'Pinza dura'], ['Gaviota pirata', 'ave', '#e8eef2', '#e2583e', 'tirador', 'v', 'Pluma salada'], ['Medusina', 'espectro', '#d77ad0', '#ffe3fb', 'mago', 'a', 'Filamento'], ['Grumete ahogado', 'hueso', '#5f98a0', '#e8f3da', 'bruto', 'a', 'Moneda oxidada']],
    b: ['Capitán Percebe', 'cangrejo', '#7b3f8c', '#7ff0d8', 'a', 'Parche de percebe', [S('Tenaza', 3, [1, 1], [D('a', 3.4), RPM(1)]), S('Cañonazo', 4, [2, 8], [D('f', 3.2)], { a: ['c', 1], pt: 1 }), S('¡A cubierta!', 3, [1, 3], [MSUM(3)], { free: 1, cd: 4 }), S('Percebes', 2, [0, 0], [SH(5, 2, ME)], { cd: 3 })]] },
  { n: 'Minas de Hollín', camp: 'Campamento Pico', g: ['#8d7f78', '#82746d'], side: '#544944', out: '#6a5d57', liq: '#3b3430', dec: ['cristal', 'roca', 'viga'], d: 'Cristales que cantan y túneles que nadie recuerda haber cavado.',
    m: [['Trasgo minero', 'bestia', '#8a6a52', '#e8c79a', 'veloz', 't', 'Pico de trasgo'], ['Gólem de escoria', 'golem', '#6c6a70', '#ff8a3d', 'tanque', 'f', 'Escoria'], ['Murciego', 'ave', '#6b3f72', '#f3a6c8', 'veloz', 'v', 'Ala de cuero'], ['Ojo de gema', 'ojo', '#3f8fd0', '#d5f4ff', 'mago', 'a', 'Gema tallada']],
    b: ['Gran Hollín', 'golem', '#3d3840', '#ffb52e', 'f', 'Núcleo de hollín', [S('Puño de carbón', 3, [1, 2], [D('f', 3.2), PUSH(2)]), S('Derrumbe', 4, [1, 7], [D('t', 3)], { a: ['c', 2], pt: 1, nl: 1 }), S('Horno interior', 2, [0, 0], [B('dp', 25, 2, ME), SH(4, 2, ME)], { cd: 3 })]] },
  { n: 'Pantano de Bruma', camp: 'Palafito Viejo', g: ['#7f8f5c', '#748452'], side: '#4b5636', out: '#5d6c45', liq: '#5a7a52', dec: ['seco', 'junco', 'roca'], d: 'Una niebla espesa que siempre huele a sopa.',
    m: [['Mosquitón', 'insecto', '#7b8a3a', '#e8f59a', 'veloz', 'v', 'Aguijón'], ['Fuego fatuo', 'espectro', '#59c9b9', '#eafff8', 'mago', 'f', 'Llama fría'], ['Sapo barón', 'gel', '#6f8f35', '#f0e27a', 'tanque', 'a', 'Verruga noble'], ['Bruja de juncos', 'seta', '#5a3f7a', '#c9f07a', 'sanador', 'a', 'Junco trenzado']],
    b: ['Abuela Bruma', 'espectro', '#4d5f8f', '#e5ffb8', 'a', 'Farol de bruma', [S('Susurro helado', 3, [1, 7], [D('a', 2.7), RPA(1)]), S('Bruma tóxica', 4, [0, 6], [DOT('a', 1.8, 2)], { a: ['c', 2], cd: 2 }), S('Llamar mosquitos', 3, [1, 3], [MSUM(0)], { free: 1, cd: 4 }), S('Caldo', 3, [0, 0], [H(5, ME)], { cd: 3 })]] },
  { n: 'Desierto de Ámbar', camp: 'Oasis de Sal', g: ['#eab765', '#e1ab56'], side: '#ad7631', out: '#d79c49', liq: '#c98235', dec: ['cactus', 'ruina', 'roca'], d: 'Ruinas a medio tragar por dunas que se mueven de noche.',
    m: [['Raptor de dunas', 'bestia', '#c0532f', '#ffd27a', 'veloz', 't', 'Garra de raptor'], ['Momia', 'hueso', '#d8c79c', '#5a8fb0', 'bruto', 't', 'Venda antigua'], ['Djinn menor', 'espectro', '#e08a2e', '#fff0a8', 'mago', 'f', 'Humo embotellado'], ['Tricornio dorado', 'bestia', '#c99a1e', '#fff3b0', 'tanque', 'f', 'Cuerno dorado']],
    b: ['Faraón Nadie', 'hueso', '#d7a928', '#38b0a0', 'f', 'Máscara sin nombre', [S('Cetro solar', 3, [1, 6], [D('f', 2.8)]), S('Tormenta de arena', 4, [0, 0], [D('t', 3.2), RPM(2)], { a: ['c', 4], pt: 1 }), S('Guardia eterna', 3, [1, 3], [MSUM(1)], { free: 1, cd: 4 })]] },
  { n: 'Cumbres Heladas', camp: 'Refugio del Oso', g: ['#e6f0f5', '#d9e7ef'], side: '#9ab4c6', out: '#c6d9e4', liq: '#8fc7e2', dec: ['nevado', 'hielo', 'roca'], d: 'El frío aquí tiene nombre, casa y muy mal carácter.',
    m: [['Lobo blanco', 'bestia', '#dfe8ee', '#6fa8cf', 'veloz', 'a', 'Piel nevada'], ['Gólem de hielo', 'golem', '#8cc8e6', '#ffffff', 'tanque', 'a', 'Hielo perpetuo'], ['Dragoncillo de escarcha', 'draco', '#6fa8e8', '#ffffff', 'tirador', 'v', 'Escama de escarcha'], ['Yeti chamán', 'seta', '#b9d3e2', '#5b6fa8', 'sanador', 't', 'Cuerno de yeti']],
    b: ['Rey Escarcha', 'bestia', '#4fa8e8', '#ffffff', 'a', 'Corona de escarcha', [S('Lanza de hielo', 3, [1, 8], [D('a', 2.8), RPM(1)]), S('Ventisca', 4, [0, 7], [D('a', 3), RPA(1)], { a: ['c', 2], pt: 1, nl: 1 }), S('Corte helada', 3, [1, 3], [MSUM(1)], { free: 1, cd: 5 }), S('Velo', 2, [0, 0], [SH(6, 2, ME)], { cd: 3 })]] },
  { n: 'Selva de Esporas', camp: 'Copa Alta', g: ['#3f9a78', '#38906f'], side: '#1f5a4c', out: '#2a7560', liq: '#a13f8a', dec: ['setagigante', 'palmera', 'flor'], d: 'Todo brilla, todo crece y casi todo muerde.',
    m: [['Setón guerrero', 'seta', '#e0559a', '#fff0b8', 'bruto', 't', 'Sombrero espeso'], ['Planeador esmeralda', 'insecto', '#2fbf72', '#e6ff9a', 'veloz', 'v', 'Ala esmeralda'], ['Flor carnívora', 'planta', '#2d7f4a', '#ff5c5c', 'tirador', 'a', 'Néctar ácido'], ['Ojo de espora', 'ojo', '#b64fc0', '#ffe9ff', 'mago', 'f', 'Pupila densa']],
    b: ['Rex Micelio', 'bestia', '#5b2f8a', '#7fffd0', 'v', 'Hifa primordial', [S('Azote de hifas', 3, [1, 5], [D('v', 3), PULL(2)]), S('Nube de esporas', 4, [0, 7], [D('v', 2.2), DOT('v', 1.3, 2)], { a: ['c', 2], pt: 1, nl: 1 }), S('Brotar', 3, [1, 4], [MSUM(0)], { free: 1, cd: 4 }), S('Simbiosis', 3, [0, 0], [H(5)], { a: ['c', 5], cd: 3 })]] },
  { n: 'Tierras de Ceniza', camp: 'Fortín Brasero', g: ['#6b5450', '#614a47'], side: '#3a2927', out: '#4a3835', liq: '#ff7a2e', dec: ['volcan', 'seco', 'roca'], d: 'Ríos de lava y dragones que no aceptan visitas.',
    m: [['Draco joven', 'draco', '#c7402e', '#ffcf6b', 'bruto', 'f', 'Escama roja'], ['Caballero calcinado', 'hueso', '#4a4550', '#ff8a3d', 'tanque', 'f', 'Placa calcinada'], ['Salamandra', 'bestia', '#e8772e', '#ffe28a', 'veloz', 'f', 'Cola ardiente'], ['Cráneo de magma', 'ojo', '#d8452a', '#fff0b0', 'tirador', 't', 'Lágrima de magma']],
    b: ['Vharok el Viejo', 'draco', '#5f1f2e', '#ffb52e', 'f', 'Corazón de Vharok', [S('Garra', 3, [1, 1], [D('t', 3.5)]), S('Aliento volcánico', 4, [1, 1], [D('f', 4.4)], { a: ['l', 6], lin: 1, pt: 1 }), S('Lluvia de brasas', 4, [2, 9], [D('f', 2.8)], { a: ['c', 2], pt: 1, nl: 1 }), S('Rugido', 2, [0, 0], [B('dp', 30, 2, ME), B('pm', 2, 2, ME)], { cd: 3 })]] },
  { n: 'Ciudadela del Vacío', camp: 'Último Faro', g: ['#8a86a8', '#7f7b9e'], side: '#4b4768', out: '#2c2940', liq: '#1a1530', dec: ['obelisco', 'cristal', 'ruina'], d: 'Donde acaba el mapa empieza la última pelea.',
    m: [['Centinela hueco', 'golem', '#5c5880', '#7ff6ff', 'tanque', 't', 'Placa hueca'], ['Sombra', 'espectro', '#3b2f5a', '#ff7ac2', 'mago', 'a', 'Jirón de sombra'], ['Observador', 'ojo', '#6f3fb0', '#eafcff', 'tirador', 'v', 'Iris estelar'], ['Draco del vacío', 'draco', '#3f3f7a', '#b8f0ff', 'veloz', 'f', 'Escama negra']],
    b: ['El Silencio', 'ojo', '#1f1833', '#ff4f8a', 'v', 'Fragmento de silencio', [S('Mirada', 3, [1, 7], [D('v', 2.1), RPA(1)], { pt: 2 }), S('Colapso', 5, [0, 0], [D('f', 3.6), PUSH(2)], { a: ['c', 3], cd: 2 }), S('Grieta', 4, [1, 7], [D('a', 2.4), RPM(2)], { a: ['x', 2], pt: 1, nl: 1 }), S('Ecos', 3, [1, 4], [MSUM(1)], { free: 1, cd: 4 }), S('Nada', 2, [0, 0], [SH(6, 2, ME)], { cd: 3 })]] },
];
const regLo = r => r * 20 + 1, regHi = r => r * 20 + 20;
const needLv = r => r ? r * 20 - 2 : 1;

// ---- Equipo ----
const SLOTS = {
  arma: { n: 'Arma', w: 'Hoja' }, casco: { n: 'Casco', w: 'Yelmo' }, capa: { n: 'Capa', w: 'Capa' }, amuleto: { n: 'Amuleto', w: 'Amuleto' },
  anillo: { n: 'Anillo', w: 'Anillo' }, cinto: { n: 'Cinturón', w: 'Cinto' }, botas: { n: 'Botas', w: 'Botas' }, reliquia: { n: 'Reliquia', w: 'Reliquia' },
};
const TIERS = Array.from({ length: 21 }, (_, i) => i ? i * 10 : 1);
const SETS = ['del Novato', 'del Zorro', 'del Molino', 'del Musgo', 'del Tejo', 'de la Marea', 'del Capitán', 'del Pico', 'del Hollín', 'de la Bruma', 'del Junco', 'de las Dunas', 'del Faraón', 'de la Nieve', 'de la Escarcha', 'de la Espora', 'del Micelio', 'de la Ceniza', 'de Vharok', 'del Vacío', 'del Silencio'];
const QUAL = [{ n: 'Común', c: '#c9d3c4', m: 1 }, { n: 'Raro', c: '#6fc3ff', m: 1.15 }, { n: 'Épico', c: '#e08bff', m: 1.3 }, { n: 'Legendario', c: '#ffc23d', m: 1.5 }];
const IEL = { t: 'de tierra', f: 'de fuego', a: 'de agua', v: 'de aire', x: 'equilibrado' };
const SN = { vit: 'Vitalidad', sab: 'Sabiduría', fue: 'Fuerza', int: 'Inteligencia', sue: 'Suerte', agi: 'Agilidad', pow: 'Potencia', fl: 'Daños', crit: '% crítico', res: '% resistencia', pa: 'PA', pm: 'PM', ran: 'Alcance', ini: 'Iniciativa' };

// Las calidades que no siguen la escalera de las demás (las de la Crónica del mes y las de duelo) se apuntan aquí desde su archivo, por su número de calidad:
// m fuerza, n nombre, p poder propio, ok validación, cod y lee cómo van en una carta, poderes lo que dan puestas, vale lo que suma tener varias, det lo que se dice junto al nivel
const ESPECIAL = Object.create(null), especial = it => it && ESPECIAL[it.q], poderesRaros = h => Object.values(ESPECIAL).flatMap(e => e.poderes(h)), valeRaros = (eq, w) => Object.values(ESPECIAL).reduce((a, e) => a + e.vale(eq, w), 0);
function itemStats(it) {
  const T = TIERS[it.t], m = especial(it) ? especial(it).m(it) : esAncestral(it) ? fuerzaTemple(it.k) : QUAL[it.q].m, o = {}, a = (k, v) => { v = Math.round(v); if (v) o[k] = (o[k] || 0) + v; };
  const main = (T * .27 + 3) * m;
  a('vit', (T * .5 + 4) * m * (it.s === 'cinto' ? 1.8 : 1));
  if (it.e === 'x') a('pow', main * .8); else a(ELS[it.e].st, main);
  if (it.s === 'arma') a('fl', (T * .06 + 1) * m);
  if (it.s === 'casco') a('crit', 2 + T / 50 + Math.min(4, it.q));
  if (it.s === 'capa') a('res', 2 + T / 40 + Math.min(4, it.q));
  if (it.s === 'amuleto') { a('sab', (T * .15 + 2) * m); if (T >= 60) a('pa', 1); }
  if (it.s === 'anillo') { a('sab', (T * .15 + 2) * m); if (T >= 80) a('ran', 1); }
  if (it.s === 'botas') { a('ini', T + 10); if (T >= 40) a('pm', 1); }
  if (it.s === 'reliquia') a('pow', (T * .15 + 2) * m);
  if (it.s === 'capa' && T >= 140) a('pa', 1);
  return o;
}
const itemName = it => especial(it) ? especial(it).n(it) : esUnico(it) ? nombreObra(it.t, it.s) : esAncestral(it) ? nombreTesoro(it.t, it.s) : it.z ? nombreClase(it) : `${it.s === 'arma' ? nombreArma(it) : SLOTS[it.s].w} ${SETS[it.t]}`;
const itemPrice = it => Math.round((15 + TIERS[it.t] * 14) * [1, 2.2, 4, 8, 11, 10 + (it.k || 0) * .5, 15 + (it.k || 0) * .5, 4][it.q] * (it.z ? 1.35 : 1));
function setBonus(t, n) {
  const T = TIERS[t];
  if (n < 3) return null;
  const o = { pow: Math.round((T * .05 + 2) * (n - 2)), vit: Math.round((T * .12 + 3) * (n - 2)) };
  if (n >= 6) o.pm = 1;
  if (n >= 8) o.pa = 1;
  return o;
}
function recipe(t, s) {
  const T = TIERS[t], r = Math.min(9, Math.floor((T - 1) / 20)), i = Object.keys(SLOTS).indexOf(s);
  return { gold: 10 + T * 6, res: [[r + '_' + i % 4, 4], [r + '_' + (i + 1 + (i >> 2)) % 4, 3]] };
}
const resName = id => { const [r, i] = id.split('_'); return /[a-z]/i.test(i) && i !== 'b' ? nombreMat(id) : i === 'b' ? REGIONS[r].b[5] : REGIONS[r].m[i][6]; };

// ---- Progresión ----
const mobXp = l => 10 * Math.pow(l, 1.6);
const xpPremio = l => xpNeed(Math.min(MAXLV - 1, l)), xpNeed = l => l >= MAXLV ? Infinity : Math.round(mobXp(l) * 2.1 * (1.2 + l / 85) * (1 + .5 * Math.min(1, l / 40)));
const statCost = v => v < 200 ? 1 : v < 400 ? 2 : 3;
const CHALLENGES = [
  { id: 'rapido', n: 'Relámpago', d: 'Gana en 5 rondas o menos' },
  { id: 'sano', n: 'Intocable', d: 'Acaba con más del 60 % de la vida total' },
  { id: 'ahorro', n: 'Paso medido', d: 'Que ningún héroe caiga y gana en 8 rondas' },
];
