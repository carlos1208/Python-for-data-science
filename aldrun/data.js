// Datos del juego: elementos, clases, hechizos, regiones, monstruos y equipo.
const MAXLV = 200;
const ELS = {
  t: { n: 'Tierra', st: 'fue', c: '#d08a3e', op: 'v' },
  f: { n: 'Fuego', st: 'int', c: '#ff6a3d', op: 'a' },
  a: { n: 'Agua', st: 'sue', c: '#3fb4e6', op: 'f' },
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

// ---- Efectos (constructores) ----
// p = potencia. El daño real sale de p, del nivel y de las características.
const D = (e, p, x) => ({ k: 'dmg', e, p, ...x });
const H = (p, x) => ({ k: 'heal', p, ...x });
const SH = (p, t, x) => ({ k: 'shield', p, t, ...x });
const B = (s, v, t, x) => ({ k: 'buff', s, v, t, ...x });
const DOT = (e, p, t, x) => ({ k: 'dot', e, p, t, ...x });
const PUSH = n => ({ k: 'push', n }), PULL = n => ({ k: 'pull', n });
const RPA = n => ({ k: 'rpa', n }), RPM = n => ({ k: 'rpm', n });
const TP = { k: 'tp' }, SWAP = { k: 'swap' };
const SUM = id => ({ k: 'sum', id });
const ZONE = (z, n, t, fx) => ({ k: 'zone', z, n, t, fx });
const ME = { self: 1 };
// o: a=[forma,tamaño] cd=recarga pt=usos por turno lin=en línea nl=sin línea de visión free=casilla libre
const S = (n, ap, r, fx, o = {}) => ({ n, ap, r, fx, ...o });

const SPELL_LV = [1, 1, 3, 10, 25, 45, 70, 100, 150, 200];

const CLASSES = [
  { id: 'baluarte', n: 'Baluarte', rol: 'Protector', els: ['t', 'f'], col: '#c9503c', dif: 1,
    d: 'Aguanta en primera línea, empuja a los enemigos y levanta escudos para todo el grupo.',
    pas: ['Guardia eterna', 'Al empezar su turno gana un escudo igual al 5 % de su vida.'],
    sp: [
      S('Golpe de escudo', 3, [1, 1], [D('t', 3.6)]),
      S('Tajo ardiente', 4, [1, 2], [D('f', 4.6)], { lin: 1, pt: 2 }),
      S('Muralla', 2, [0, 0], [SH(7, 2, ME)], { cd: 3 }),
      S('Embestida', 3, [1, 1], [D('t', 2.8), PUSH(3)], { pt: 1 }),
      S('Cadena del guardián', 3, [2, 6], [D('t', 2.2), PULL(5)], { lin: 1, pt: 1 }),
      S('Estandarte', 3, [0, 0], [SH(6, 2), B('dp', 15, 2)], { a: ['c', 3], cd: 4 }),
      S('Terremoto', 4, [0, 0], [D('t', 4.2), RPM(1)], { a: ['c', 2], pt: 2 }),
      S('Salto de titán', 4, [1, 5], [TP, D('t', 3.2)], { a: ['c', 1], free: 1, nl: 1, cd: 2 }),
      S('Voluntad de hierro', 2, [0, 0], [B('res', 25, 2, ME), B('pa', 1, 2, ME)], { cd: 4 }),
      S('Juicio de la montaña', 6, [1, 3], [D('t', 10.5), RPM(3)], { a: ['x', 1], cd: 3 }),
    ] },
  { id: 'saeta', n: 'Saeta', rol: 'Tiradora', els: ['v', 'f'], col: '#4f9e4a', dif: 1,
    d: 'Castiga desde muy lejos y mantiene a raya a quien intente acercarse.',
    pas: ['Ojo de halcón', '+3 % de daño por cada casilla que la separa del objetivo.'],
    sp: [
      S('Flecha certera', 3, [2, 8], [D('v', 2.9)]),
      S('Flecha ígnea', 4, [2, 7], [D('f', 3.9)], { pt: 2 }),
      S('Flecha de retroceso', 3, [1, 6], [D('v', 1.9), PUSH(3)], { lin: 1, pt: 1 }),
      S('Paso ligero', 2, [0, 0], [B('pm', 2, 2, ME), B('ran', 1, 2, ME)], { cd: 4 }),
      S('Lluvia de flechas', 4, [3, 8], [D('v', 3.1)], { a: ['c', 2], pt: 1, nl: 1 }),
      S('Flecha trabadora', 2, [2, 8], [D('v', 1), RPM(2)], { pt: 2 }),
      S('Ojo del cazador', 2, [0, 0], [B('dp', 30, 3, ME), B('crit', 15, 3, ME)], { cd: 5 }),
      S('Salto evasivo', 2, [1, 4], [TP], { free: 1, nl: 1, cd: 3 }),
      S('Flecha explosiva', 5, [3, 9], [D('f', 5.4)], { a: ['c', 2], pt: 1 }),
      S('Cometa del norte', 6, [4, 14], [D('v', 9.5)], { nl: 1, cd: 2 }),
    ] },
  { id: 'filo', n: 'Filo', rol: 'Asesino', els: ['v', 'a'], col: '#54516e', dif: 3,
    d: 'Invisible, rápido y tramposo. Aísla a su presa y la remata.',
    pas: ['Presa aislada', '+25 % de daño si el objetivo no tiene aliados al lado.'],
    sp: [
      S('Puñalada', 3, [1, 1], [D('v', 3.6)]),
      S('Daga arrojadiza', 3, [2, 5], [D('a', 2.9)], { pt: 2 }),
      S('Trampa dentada', 3, [1, 5], [ZONE('trap', 1, 9, [D('v', 3.8), RPM(1)])], { free: 1, nl: 1, pt: 2 }),
      S('Paso sombrío', 2, [1, 4], [TP], { free: 1, nl: 1, cd: 2 }),
      S('Veneno lento', 3, [1, 4], [DOT('a', 2.1, 3)], { cd: 2 }),
      S('Desvanecerse', 2, [0, 0], [B('inv', 1, 1, ME), B('pm', 1, 1, ME)], { cd: 5 }),
      S('Cuchillada doble', 4, [1, 1], [D('v', 2.7), D('a', 2.7)], { pt: 2 }),
      S('Trampa del abismo', 4, [1, 6], [ZONE('trap', 2, 9, [D('a', 5.5)])], { free: 1, nl: 1, cd: 2 }),
      S('Abanico de cuchillos', 5, [0, 0], [D('v', 6)], { a: ['c', 3], cd: 2 }),
      S('Sentencia', 6, [1, 1], [D('v', 12.5)], { cd: 3 }),
    ] },
  { id: 'piromante', n: 'Piromante', rol: 'Artillero', els: ['f', 't'], col: '#e2612d', dif: 1,
    d: 'Áreas enormes de fuego. Pega muchísimo, pero se rompe con facilidad.',
    pas: ['Brasas', 'Sus golpes de fuego queman otro 20 % del daño en el turno siguiente.'],
    sp: [
      S('Chispa', 3, [1, 6], [D('f', 2.9)]),
      S('Escoria fundida', 4, [1, 4], [D('t', 4.4)], { pt: 2 }),
      S('Llamarada', 4, [1, 5], [D('f', 3.3)], { a: ['x', 1], pt: 2 }),
      S('Capa de humo', 2, [0, 0], [SH(5, 2, ME), PUSH(2)], { a: ['c', 1], cd: 3 }),
      S('Círculo ígneo', 3, [1, 6], [ZONE('glyph', 2, 3, [D('f', 2.6)])], { cd: 3, nl: 1 }),
      S('Combustión', 2, [0, 0], [B('dp', 35, 2, ME)], { cd: 4 }),
      S('Lengua de dragón', 4, [1, 1], [D('f', 4.8)], { a: ['l', 4], pt: 1, lin: 1 }),
      S('Erupción', 4, [1, 6], [D('t', 3.9), RPM(1)], { a: ['c', 1], pt: 1, nl: 1 }),
      S('Meteoro', 5, [2, 8], [D('f', 5.8)], { a: ['c', 3], cd: 2, nl: 1 }),
      S('Corazón del sol', 6, [0, 7], [D('f', 8.6), DOT('f', 2, 2)], { a: ['c', 3], cd: 3 }),
    ] },
  { id: 'savia', n: 'Savia', rol: 'Sanadora', els: ['f', 'a'], col: '#e0799c', dif: 2,
    d: 'Cura, protege y potencia. En grupo es la diferencia entre ganar o caer.',
    pas: ['Raíz viva', 'Al empezar su turno se cura el 4 % de su vida, y también a los aliados cercanos.'],
    sp: [
      S('Espina solar', 3, [1, 6], [D('f', 2.8)]),
      S('Rocío', 3, [0, 6], [H(3.4)], { pt: 2 }),
      S('Gota pesada', 3, [1, 5], [D('a', 3)], { pt: 2 }),
      S('Palabra de aliento', 2, [0, 6], [B('dp', 25, 3)], { cd: 3 }),
      S('Raíces', 3, [1, 7], [D('f', 1.6), RPM(3)], { pt: 1 }),
      S('Manantial', 4, [0, 5], [H(3.6)], { a: ['c', 2], cd: 2 }),
      S('Corteza', 3, [0, 6], [SH(8, 2)], { cd: 2 }),
      S('Pétalos cortantes', 4, [1, 6], [D('f', 3.8, { ls: .4 })], { a: ['x', 1], pt: 2 }),
      S('Hora del alba', 3, [0, 6], [B('pa', 2, 2), B('pm', 1, 2)], { cd: 5 }),
      S('Primavera eterna', 6, [0, 0], [H(9), SH(5, 2), D('f', 5)], { a: ['c', 6], cd: 4 }),
    ] },
  { id: 'domador', n: 'Domador', rol: 'Invocador', els: ['t', 'a'], col: '#a9713a', dif: 2,
    d: 'Pelea con su manada: lobos, osos y espíritus que ocupan el tablero.',
    pas: ['Vínculo salvaje', 'Sus invocaciones tienen un 30 % más de vida y daño. Puede mantener tres.'],
    sp: [
      S('Latigazo', 3, [1, 3], [D('t', 3.1)]),
      S('Lobo', 3, [1, 2], [SUM('lobo')], { free: 1, cd: 3 }),
      S('Piedra de honda', 3, [2, 7], [D('a', 2.7)], { pt: 2 }),
      S('Rugido', 2, [0, 0], [B('dp', 20, 2), B('pm', 1, 2)], { a: ['c', 4], cd: 4 }),
      S('Halcón', 3, [1, 4], [SUM('halcon')], { free: 1, cd: 4 }),
      S('Zarpa', 4, [1, 1], [D('t', 5.2, { ls: .35 })], { pt: 2 }),
      S('Oso', 4, [1, 2], [SUM('oso')], { free: 1, cd: 5 }),
      S('Estampida', 4, [1, 1], [D('t', 4.6), PUSH(2)], { a: ['l', 5], lin: 1, pt: 1 }),
      S('Tótem de la luna', 4, [1, 4], [SUM('totem')], { free: 1, cd: 5 }),
      S('Bestia ancestral', 6, [1, 2], [SUM('ancestral')], { free: 1, cd: 7 }),
    ] },
  { id: 'cronista', n: 'Cronista', rol: 'Controlador', els: ['a', 'f'], col: '#3c78b8', dif: 3,
    d: 'Roba puntos de acción, se teletransporta y decide a qué ritmo se juega.',
    pas: ['Desfase', '+20 % de daño contra objetivos con PA o PM reducidos.'],
    sp: [
      S('Aguja', 3, [1, 5], [D('a', 2.8), RPA(1)]),
      S('Arena ardiente', 4, [1, 5], [D('f', 4.1)], { pt: 2 }),
      S('Salto temporal', 2, [1, 4], [TP], { free: 1, nl: 1, cd: 2 }),
      S('Ralentizar', 2, [1, 7], [D('a', .9), RPA(2)], { pt: 2 }),
      S('Permuta', 2, [1, 6], [SWAP], { cd: 2, nl: 1 }),
      S('Péndulo', 4, [1, 4], [D('a', 3.6), RPA(1)], { a: ['x', 2], pt: 1 }),
      S('Acelerar', 2, [0, 5], [B('pa', 2, 2)], { cd: 4 }),
      S('Reloj de arena', 3, [1, 6], [ZONE('glyph', 2, 3, [D('a', 2.4), RPA(2)])], { cd: 3, nl: 1 }),
      S('Paradoja', 5, [1, 5], [D('a', 6.5), RPA(2), RPM(1)], { a: ['c', 1], cd: 2 }),
      S('Hora cero', 6, [0, 0], [D('a', 7), RPA(4), RPM(2)], { a: ['c', 4], cd: 4 }),
    ] },
  { id: 'sanguino', n: 'Sanguino', rol: 'Berserker', els: ['t', 'v'], col: '#8f2436', dif: 2,
    d: 'Cuanto más herido está, más duele. Cambia su propia sangre por poder.',
    pas: ['Furia roja', 'Hasta un 50 % más de daño según la vida que le falte.'],
    sp: [
      S('Hachazo', 3, [1, 1], [D('t', 3.6)]),
      S('Sed', 3, [1, 1], [D('v', 2.9, { ls: .5 })], { pt: 2 }),
      S('Pacto', 1, [0, 0], [{ k: 'cost', v: 8, self: 1 }, B('dp', 25, 2, ME)], { cd: 2 }),
      S('Gancho de carne', 3, [2, 6], [D('t', 2), PULL(6)], { lin: 1, pt: 1 }),
      S('Remolino', 4, [0, 0], [D('v', 4)], { a: ['c', 1], pt: 2 }),
      S('Carga', 3, [2, 5], [TP, D('t', 2.4)], { a: ['c', 1], free: 1, lin: 1, cd: 2 }),
      S('Festín', 4, [1, 1], [D('t', 4.6, { ls: .6 })], { pt: 1 }),
      S('Piel de cicatrices', 2, [0, 0], [B('res', 20, 3, ME), SH(5, 2, ME)], { cd: 4 }),
      S('Marea roja', 5, [0, 0], [D('t', 5.8, { ls: .4 })], { a: ['c', 2], cd: 2 }),
      S('Ejecución', 6, [1, 1], [D('t', 12, { ls: .3 })], { cd: 3 }),
    ] },
  { id: 'tahur', n: 'Tahúr', rol: 'Apostador', els: ['a', 'v'], col: '#d0a22c', dif: 2,
    d: 'Daños que bailan entre lo ridículo y lo glorioso. Vive del golpe crítico.',
    pas: ['Mano caliente', '+12 % de crítico, y sus críticos hacen un 70 % más de daño en vez de un 40 %.'],
    sp: [
      S('Carta marcada', 3, [1, 6], [D('a', 3, { w: .6 })]),
      S('Cara o cruz', 4, [1, 3], [D('v', 4.7, { w: .9 })], { pt: 2 }),
      S('Trébol', 2, [0, 5], [B('crit', 20, 3)], { cd: 3 }),
      S('Zarpazo de suerte', 3, [1, 1], [D('a', 3.6, { w: .4 })]),
      S('Cambio de asiento', 2, [1, 5], [SWAP], { cd: 3 }),
      S('Dados cargados', 4, [1, 6], [D('a', 3.4, { w: .7 })], { a: ['c', 1], pt: 2 }),
      S('Farol', 2, [1, 6], [B('dp', -25, 2, { foe: 1 }), RPM(1)], { cd: 2 }),
      S('Todo al rojo', 2, [0, 0], [B('dp', 45, 1, ME)], { cd: 4 }),
      S('Póquer', 5, [1, 6], [D('a', 1.6, { w: .7 }), D('v', 1.6, { w: .7 }), D('a', 1.6, { w: .7 }), D('v', 1.6, { w: .7 })], { pt: 1 }),
      S('Bote final', 6, [1, 8], [D('a', 11, { w: .95 })], { cd: 2 }),
    ] },
  { id: 'runico', n: 'Rúnico', rol: 'Estratega', els: ['f', 't'], col: '#2f9c93', dif: 3,
    d: 'Llena el suelo de glifos y defiende el terreno que él mismo dibuja.',
    pas: ['Tinta viva', 'Sus glifos hacen un 35 % más de daño.'],
    sp: [
      S('Trazo', 3, [1, 5], [D('f', 2.9)]),
      S('Losa', 4, [1, 3], [D('t', 4.5)], { pt: 2 }),
      S('Glifo ardiente', 3, [0, 6], [ZONE('glyph', 2, 3, [D('f', 2.8)])], { cd: 2, nl: 1 }),
      S('Sello protector', 3, [0, 4], [SH(5.5, 2)], { a: ['c', 1], cd: 3 }),
      S('Runa de rechazo', 3, [1, 4], [D('t', 2.4), PUSH(3)], { pt: 1 }),
      S('Glifo de plomo', 3, [0, 6], [ZONE('glyph', 2, 3, [D('t', 1.6), RPM(2)])], { cd: 3, nl: 1 }),
      S('Escritura rápida', 2, [0, 0], [B('pa', 2, 2, ME)], { cd: 5 }),
      S('Columna rúnica', 4, [1, 6], [D('f', 4)], { a: ['x', 2], pt: 1 }),
      S('Gran glifo', 5, [0, 7], [ZONE('glyph', 3, 3, [D('f', 4.8)])], { cd: 3, nl: 1 }),
      S('Última palabra', 6, [1, 7], [D('f', 7.5), RPA(2)], { a: ['c', 2], cd: 3 }),
    ] },
];
const CLS = Object.fromEntries(CLASSES.map(c => [c.id, c]));

// ---- Invocaciones: vida y daño relativos al invocador ----
const SUMMONS = {
  lobo: { n: 'Lobo', art: 'bestia', c: ['#8a8f9c', '#d6dae2'], hp: .3, du: .5, pa: 6, pm: 5, sp: [S('Mordisco', 3, [1, 1], [D('t', 2.6)])] },
  halcon: { n: 'Halcón', art: 'ave', c: ['#b06a32', '#f3d9a4'], hp: .2, du: .5, pa: 6, pm: 4, sp: [S('Picado', 3, [1, 6], [D('a', 2.3)])] },
  oso: { n: 'Oso', art: 'bestia', c: ['#6b4327', '#c99a66'], hp: .6, du: .5, pa: 6, pm: 3, s: 1.25, sp: [S('Zarpa brutal', 3, [1, 1], [D('t', 2.6), RPM(1)])] },
  totem: { n: 'Tótem', art: 'golem', c: ['#4c7c86', '#bfeef2'], hp: .4, du: .5, pa: 6, pm: 0, sp: [S('Luz de luna', 3, [0, 8], [H(2.4)], { nl: 1, pt: 1 }), S('Rayo lunar', 3, [1, 8], [D('a', 2)], { nl: 1, pt: 1 })] },
  ancestral: { n: 'Ancestral', art: 'draco', c: ['#2f7d5b', '#d7f59a'], hp: .9, du: .75, pa: 8, pm: 5, s: 1.3, sp: [S('Aliento ancestral', 4, [1, 3], [D('t', 3.6)], { a: ['x', 1] })] },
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
    m: [['Jalatín', 'gel', '#5fc9a4', '#c9f7e2', 'bruto', 'a', 'Jalea verde'], ['Jabato bravo', 'bestia', '#9a6a45', '#e9c79b', 'bruto', 't', 'Cerda áspera'], ['Tordo ladrón', 'ave', '#4b6fb5', '#ffd35c', 'tirador', 'v', 'Pluma azul'], ['Setín', 'seta', '#d9483b', '#fff1dc', 'sanador', 'f', 'Espora roja']],
    b: ['Rey Jalatín', 'gel', '#2f9e8a', '#ffe27a', 'a', 'Corona gelatinosa', [S('Salpicón real', 4, [1, 4], [D('a', 3.4)], { a: ['c', 1], pt: 1 }), S('Aplaste', 3, [1, 1], [D('a', 3.2)]), S('Dividirse', 3, [1, 2], [MSUM(0)], { free: 1, cd: 4 })]] },
  { n: 'Bosque Susurrante', camp: 'Claro del Tejo', g: ['#4f8f58', '#478350'], side: '#2c5a3a', out: '#35704a', liq: '#2f7f8d', dec: ['pino', 'arbol', 'roca'], d: 'Los árboles hablan bajito. Casi nunca dicen nada bueno.',
    m: [['Lobo de musgo', 'bestia', '#5d7d58', '#cfe3a9', 'veloz', 'v', 'Colmillo verde'], ['Zarzal', 'planta', '#3f8c3a', '#f06a9b', 'tirador', 't', 'Espina larga'], ['Búho sabio', 'ave', '#8b6a4c', '#f8e6b8', 'mago', 'v', 'Pluma parda'], ['Tronco andante', 'golem', '#7a5a3a', '#8fce5a', 'tanque', 't', 'Corteza viva']],
    b: ['Madre Zarza', 'planta', '#7a2f63', '#ffb04d', 't', 'Semilla madre', [S('Látigo de zarza', 3, [1, 6], [D('t', 2.6), PULL(3)]), S('Bosque hambriento', 4, [0, 0], [D('t', 4)], { a: ['c', 2], pt: 1 }), S('Brotes', 3, [1, 3], [MSUM(1)], { free: 1, cd: 4 }), S('Savia espesa', 2, [0, 0], [H(5, ME)], { cd: 4 })]] },
  { n: 'Costa de Coral', camp: 'Puerto Salobre', g: ['#f0dca4', '#e8d194'], side: '#c3a566', out: '#e3ca8a', liq: '#35b5c8', dec: ['coral', 'palmera', 'roca'], d: 'Arena blanca, mareas raras y cangrejos con deudas.',
    m: [['Pinzón', 'cangrejo', '#e2583e', '#ffd2b0', 'tanque', 'a', 'Pinza dura'], ['Gaviota pirata', 'ave', '#e8eef2', '#e2583e', 'tirador', 'v', 'Pluma salada'], ['Medusina', 'espectro', '#d77ad0', '#ffe3fb', 'mago', 'a', 'Filamento'], ['Grumete ahogado', 'hueso', '#5f98a0', '#e8f3da', 'bruto', 'a', 'Moneda oxidada']],
    b: ['Capitán Percebe', 'cangrejo', '#7b3f8c', '#7ff0d8', 'a', 'Parche de percebe', [S('Tenaza', 3, [1, 1], [D('a', 3.4), RPM(1)]), S('Cañonazo', 4, [2, 8], [D('f', 3.2)], { a: ['c', 1], pt: 1 }), S('¡A cubierta!', 3, [1, 3], [MSUM(3)], { free: 1, cd: 4 }), S('Percebes', 2, [0, 0], [SH(5, 2, ME)], { cd: 3 })]] },
  { n: 'Minas de Hollín', camp: 'Campamento Pico', g: ['#8d7f78', '#82746d'], side: '#544944', out: '#6a5d57', liq: '#3b3430', dec: ['cristal', 'roca', 'viga'], d: 'Cristales que cantan y túneles que nadie recuerda haber cavado.',
    m: [['Topo minero', 'bestia', '#5a4a55', '#f2b6a0', 'veloz', 't', 'Garra de topo'], ['Gólem de escoria', 'golem', '#6c6a70', '#ff8a3d', 'tanque', 'f', 'Escoria'], ['Murciego', 'ave', '#6b3f72', '#f3a6c8', 'veloz', 'v', 'Ala de cuero'], ['Ojo de gema', 'ojo', '#3f8fd0', '#d5f4ff', 'mago', 'a', 'Gema tallada']],
    b: ['Gran Hollín', 'golem', '#3d3840', '#ffb52e', 'f', 'Núcleo de hollín', [S('Puño de carbón', 3, [1, 2], [D('f', 3.2), PUSH(2)]), S('Derrumbe', 4, [1, 7], [D('t', 3)], { a: ['c', 2], pt: 1, nl: 1 }), S('Horno interior', 2, [0, 0], [B('dp', 25, 2, ME), SH(4, 2, ME)], { cd: 3 })]] },
  { n: 'Pantano de Bruma', camp: 'Palafito Viejo', g: ['#7f8f5c', '#748452'], side: '#4b5636', out: '#5d6c45', liq: '#5a7a52', dec: ['seco', 'junco', 'roca'], d: 'Una niebla espesa que siempre huele a sopa.',
    m: [['Mosquitón', 'insecto', '#7b8a3a', '#e8f59a', 'veloz', 'v', 'Aguijón'], ['Fuego fatuo', 'espectro', '#59c9b9', '#eafff8', 'mago', 'f', 'Llama fría'], ['Sapo barón', 'gel', '#6f8f35', '#f0e27a', 'tanque', 'a', 'Verruga noble'], ['Bruja de juncos', 'seta', '#5a3f7a', '#c9f07a', 'sanador', 'a', 'Junco trenzado']],
    b: ['Abuela Bruma', 'espectro', '#4d5f8f', '#e5ffb8', 'a', 'Farol de bruma', [S('Susurro helado', 3, [1, 7], [D('a', 2.7), RPA(1)]), S('Bruma tóxica', 4, [0, 6], [DOT('a', 1.8, 2)], { a: ['c', 2], cd: 2 }), S('Llamar fuegos', 3, [1, 3], [MSUM(1)], { free: 1, cd: 4 }), S('Caldo', 3, [0, 0], [H(5, ME)], { cd: 3 })]] },
  { n: 'Desierto de Ámbar', camp: 'Oasis de Sal', g: ['#eab765', '#e1ab56'], side: '#ad7631', out: '#d79c49', liq: '#c98235', dec: ['cactus', 'ruina', 'roca'], d: 'Ruinas a medio tragar por dunas que se mueven de noche.',
    m: [['Escorpión rojo', 'cangrejo', '#b8412f', '#ffc56a', 'veloz', 't', 'Cola curva'], ['Momia', 'hueso', '#d8c79c', '#5a8fb0', 'bruto', 't', 'Venda antigua'], ['Djinn menor', 'espectro', '#e08a2e', '#fff0a8', 'mago', 'f', 'Humo embotellado'], ['Escarabajo dorado', 'insecto', '#c99a1e', '#fff3b0', 'tanque', 'f', 'Élitro dorado']],
    b: ['Faraón Nadie', 'hueso', '#d7a928', '#38b0a0', 'f', 'Máscara sin nombre', [S('Cetro solar', 3, [1, 6], [D('f', 2.8)]), S('Tormenta de arena', 4, [0, 0], [D('t', 3.2), RPM(2)], { a: ['c', 4], pt: 1 }), S('Guardia eterna', 3, [1, 3], [MSUM(1)], { free: 1, cd: 4 }), S('Maldición', 2, [1, 8], [B('dp', -25, 2, { foe: 1 })], { cd: 3, nl: 1 })]] },
  { n: 'Cumbres Heladas', camp: 'Refugio del Oso', g: ['#e6f0f5', '#d9e7ef'], side: '#9ab4c6', out: '#c6d9e4', liq: '#8fc7e2', dec: ['nevado', 'hielo', 'roca'], d: 'El frío aquí tiene nombre, casa y muy mal carácter.',
    m: [['Lobo blanco', 'bestia', '#dfe8ee', '#6fa8cf', 'veloz', 'a', 'Piel nevada'], ['Gólem de hielo', 'golem', '#8cc8e6', '#ffffff', 'tanque', 'a', 'Hielo perpetuo'], ['Arpía gélida', 'ave', '#7a93c9', '#ffffff', 'tirador', 'v', 'Pluma de escarcha'], ['Yeti chamán', 'seta', '#b9d3e2', '#5b6fa8', 'sanador', 't', 'Cuerno de yeti']],
    b: ['Reina Escarcha', 'espectro', '#5fa3dc', '#ffffff', 'a', 'Tiara de escarcha', [S('Lanza de hielo', 3, [1, 8], [D('a', 2.8), RPM(1)]), S('Ventisca', 4, [0, 7], [D('a', 3), RPA(1)], { a: ['c', 2], pt: 1, nl: 1 }), S('Corte helada', 3, [1, 3], [MSUM(1)], { free: 1, cd: 5 }), S('Velo', 2, [0, 0], [SH(6, 2, ME)], { cd: 3 })]] },
  { n: 'Selva de Esporas', camp: 'Copa Alta', g: ['#3f9a78', '#38906f'], side: '#1f5a4c', out: '#2a7560', liq: '#a13f8a', dec: ['setagigante', 'palmera', 'flor'], d: 'Todo brilla, todo crece y casi todo muerde.',
    m: [['Setón guerrero', 'seta', '#e0559a', '#fff0b8', 'bruto', 't', 'Sombrero espeso'], ['Mantis esmeralda', 'insecto', '#2fae6a', '#e6ff9a', 'veloz', 'v', 'Hoja de mantis'], ['Flor carnívora', 'planta', '#2d7f4a', '#ff5c5c', 'tirador', 'a', 'Néctar ácido'], ['Ojo de espora', 'ojo', '#b64fc0', '#ffe9ff', 'mago', 'f', 'Pupila densa']],
    b: ['Micelio Primigenio', 'seta', '#5b2f8a', '#7fffd0', 'v', 'Hifa primordial', [S('Azote de hifas', 3, [1, 5], [D('v', 3), PULL(2)]), S('Nube de esporas', 4, [0, 7], [D('v', 2.2), DOT('v', 1.3, 2)], { a: ['c', 2], pt: 1, nl: 1 }), S('Brotar', 3, [1, 4], [MSUM(0)], { free: 1, cd: 4 }), S('Simbiosis', 3, [0, 0], [H(5)], { a: ['c', 5], cd: 3 })]] },
  { n: 'Tierras de Ceniza', camp: 'Fortín Brasero', g: ['#6b5450', '#614a47'], side: '#3a2927', out: '#4a3835', liq: '#ff7a2e', dec: ['volcan', 'seco', 'roca'], d: 'Ríos de lava y dragones que no aceptan visitas.',
    m: [['Draco joven', 'draco', '#c7402e', '#ffcf6b', 'bruto', 'f', 'Escama roja'], ['Caballero calcinado', 'hueso', '#4a4550', '#ff8a3d', 'tanque', 'f', 'Placa calcinada'], ['Salamandra', 'bestia', '#e8772e', '#ffe28a', 'veloz', 'f', 'Cola ardiente'], ['Ojo de magma', 'ojo', '#d8452a', '#fff0b0', 'tirador', 't', 'Lágrima de magma']],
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
const SETS = ['del Novato', 'del Jabato', 'del Molino', 'del Musgo', 'del Tejo', 'de la Marea', 'del Capitán', 'del Pico', 'del Hollín', 'de la Bruma', 'del Junco', 'de las Dunas', 'del Faraón', 'de la Nieve', 'de la Escarcha', 'de la Espora', 'del Micelio', 'de la Ceniza', 'de Vharok', 'del Vacío', 'del Silencio'];
const QUAL = [{ n: 'Común', c: '#c9d3c4', m: 1 }, { n: 'Raro', c: '#6fc3ff', m: 1.15 }, { n: 'Épico', c: '#e08bff', m: 1.3 }, { n: 'Legendario', c: '#ffc23d', m: 1.5 }];
const IEL = { t: 'de tierra', f: 'de fuego', a: 'de agua', v: 'de aire', x: 'equilibrado' };
const SN = { vit: 'Vitalidad', sab: 'Sabiduría', fue: 'Fuerza', int: 'Inteligencia', sue: 'Suerte', agi: 'Agilidad', pow: 'Potencia', fl: 'Daños', crit: '% crítico', res: '% resistencia', pa: 'PA', pm: 'PM', ran: 'Alcance', ini: 'Iniciativa' };

function itemStats(it) {
  const T = TIERS[it.t], m = QUAL[it.q].m, o = {}, a = (k, v) => { v = Math.round(v); if (v) o[k] = (o[k] || 0) + v; };
  const main = (T * .27 + 3) * m;
  a('vit', (T * .5 + 4) * m * (it.s === 'cinto' ? 1.8 : 1));
  if (it.e === 'x') a('pow', main * .8); else a(ELS[it.e].st, main);
  if (it.s === 'arma') a('fl', (T * .06 + 1) * m);
  if (it.s === 'casco') a('crit', 2 + T / 50 + it.q);
  if (it.s === 'capa') a('res', 2 + T / 40 + it.q);
  if (it.s === 'amuleto') { a('sab', (T * .15 + 2) * m); if (T >= 60) a('pa', 1); }
  if (it.s === 'anillo') { a('sab', (T * .15 + 2) * m); if (T >= 80) a('ran', 1); }
  if (it.s === 'botas') { a('ini', T + 10); if (T >= 40) a('pm', 1); }
  if (it.s === 'reliquia') a('pow', (T * .15 + 2) * m);
  if (it.s === 'capa' && T >= 140) a('pa', 1);
  return o;
}
const itemName = it => `${SLOTS[it.s].w} ${SETS[it.t]}`;
const itemPrice = it => Math.round((15 + TIERS[it.t] * 14) * [1, 2.2, 4, 8][it.q]);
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
const resName = id => { const [r, i] = id.split('_'); return i === 'b' ? REGIONS[r].b[5] : REGIONS[r].m[i][6]; };

// ---- Progresión ----
const mobXp = l => 10 * Math.pow(l, 1.6);
const xpNeed = l => l >= MAXLV ? Infinity : Math.round(mobXp(l) * 2.1 * (1.2 + l / 85));
const statCost = v => v < 200 ? 1 : v < 400 ? 2 : 3;
const CHALLENGES = [
  { id: 'rapido', n: 'Relámpago', d: 'Gana en 5 rondas o menos' },
  { id: 'sano', n: 'Intocable', d: 'Acaba con más del 60 % de la vida total' },
  { id: 'ahorro', n: 'Paso medido', d: 'Que ningún héroe caiga y gana en 8 rondas' },
];
