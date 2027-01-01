// Base común de las clases: roles, estados, piezas para escribir hechizos y registro.
// Cada clase vive en su propio archivo de esta carpeta. La guía para escribirlas está en LEEME.md.
const CLASSES = [], CLS = {}, SUMMONS = {}, EST = {};
// Un poder nuevo cada 10 niveles: los de la clase y los de la senda se van turnando, y la senda pone el del 200.
const LV_COMUN = [1, 1, 3, 6, 20, 40, 70, 120, 50, 80, 110, 140, 170, 190]; // nivel de cada hechizo común
const LV_ESP = [10, 30, 90, 150, 60, 100, 130, 160, 180, 200];               // nivel de cada hechizo de la senda elegida
const LV_TAL = [15, 35, 60, 85, 110, 170];       // niveles en los que se elige un talento
const LV_SENDA = 10, LV_CUMBRE = 200;

// ---- Roles: lo que aporta cada senda por el mero hecho de elegirla ----
// hp, dan, cur, esc multiplican vida, daño, curas y escudos; res suma resistencia; ame = cuánto atrae a los monstruos; pla = placa a quien intente irse
const ROL = {
  dano: { n: 'Daño', ico: 'crossed-swords', c: '#ff8a5c', hp: 1, res: 0, dan: 1.1, cur: 1, esc: 1, ame: 1, d: 'Hace el trabajo sucio: tumba enemigos.' },
  tanque: { n: 'Tanque', ico: 'checked-shield', c: '#6fb4ff', hp: 1.35, res: 8, dan: .85, cur: 1, esc: 1.2, ame: 3.5, pla: 1, d: 'Atrae los golpes, los aguanta y protege al grupo.' },
  sanador: { n: 'Sanador', ico: 'healing', c: '#86e88f', hp: 1.05, res: 2, dan: .78, cur: 1.3, esc: 1.1, ame: .8, d: 'Mantiene al grupo en pie.' },
  apoyo: { n: 'Apoyo', ico: 'hourglass', c: '#cfa4ff', hp: 1.05, res: 2, dan: .78, cur: 1.1, esc: 1.1, ame: .9, d: 'Potencia a los suyos y desbarata al rival.' },
};
const SIN_ROL = { hp: 1, res: 0, dan: 1, cur: 1, esc: 1, ame: 1 };

// ---- Piezas de hechizo ----
// p = potencia: el daño real sale de p, del nivel y de la característica del elemento. '*' = el elemento de la senda.
const D = (e, p, x) => ({ k: 'dmg', e, p, ...x });
const H = (p, x) => ({ k: 'heal', p, ...x });
const HV = (pv, x) => ({ k: 'heal', p: 0, pv, ...x });          // cura un % de la vida máxima de quien lanza
const SH = (p, t, x) => ({ k: 'shield', p, t, ...x });
const SHV = (pv, t, x) => ({ k: 'shield', p: 0, pv, t, ...x }); // escudo de un % de la vida máxima de quien lanza
const B = (s, v, t, x) => ({ k: 'buff', s, v, t, ...x });
const DOT = (e, p, t, x) => ({ k: 'dot', e, p, t, ...x });
const PUSH = n => ({ k: 'push', n }), PULL = n => ({ k: 'pull', n });
const RPA = n => ({ k: 'rpa', n }), RPM = n => ({ k: 'rpm', n });
const TP = { k: 'tp' }, SWAP = { k: 'swap' };
const SUM = id => ({ k: 'sum', id });
const ZONE = (z, n, t, fx) => ({ k: 'zone', z, n, t, fx });
const PON = (id, n = 1, t, x) => ({ k: 'est', id, n, t, ...x });    // aplica n acumulaciones de un estado
const QUITA = (id, n = 9, x) => ({ k: 'quita', id, n, ...x });      // 'malos' limpia estados negativos
const GANA = n => ({ k: 'gana', n });                               // recurso para quien lanza
const FN = (f, x) => ({ k: 'fn', f, ...x });                        // efecto a medida: f(fight, u, w, c)
const ME = { self: 1 };
// Rebota en otros n enemigos a r casillas del último golpeado, sin repetir. SALTA_CURA hace lo mismo con los aliados más heridos
const REBOTA = (n, r, p) => FN((f, u, w) => { const ya = [w]; for (let i = 0; i < n && !f.over; i++) { const a = ya[ya.length - 1], q = f.enemigos(u).filter(q => !ya.includes(q) && dist(q, a) <= r).sort((x, y) => dist(x, a) - dist(y, a))[0]; if (!q) return; ya.push(q); f.ev.push({ t: 'rebota', u, a, w: q }); f.pega(u, q, p); } }, { foe: 1, pega: 1, val: (f, u, w) => p * Math.min(n, f.enemigos(u).filter(q => q !== w && dist(q, w) <= r).length) });
const SALTA_CURA = (n, r, p) => FN((f, u, w) => { const l = f.aliados(u).filter(q => q !== w && q.hp < q.mhp && dist(q, w) <= r).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp).slice(0, n); let a = w; for (const q of l) { f.ev.push({ t: 'rebota', u, a, w: q }); f.cura(u, q, p); a = q; } }, { ally: 1, val: (f, u, w) => f.aliados(u).filter(q => q !== w && !q.owner && q.hp < q.mhp * .8 && dist(q, w) <= r).slice(0, n).length * p * u.cur });
// Quien lanza salta a la casilla libre más cercana junto al objetivo. Vale más cuanto menos podría llegar andando
const AL_LADO = () => FN((f, u, w, c) => { const o = c.hit[0]; if (!o || dist(u, o) <= 1) return; const l = DIRS.map(([a, b]) => ({ x: o.x + a, y: o.y + b })).filter(q => !f.solid(q.x, q.y) && !f.at(q.x, q.y)).sort((p, q) => dist(p, u) - dist(q, u))[0]; if (l) f.salta(u, l.x, l.y); }, { val: (f, u, w, c) => c.hit[0] && dist(u, c.hit[0]) > 1 + u.pm ? 1.2 : 0 });
// o: a=[forma,tamaño] cd=recarga pt=usos por turno lin=en línea nl=sin línea de visión free=casilla libre
//    gana / gasta / todo = recurso; val = valor extra para la IA; ico, vfx, d = icono, efecto visual y texto
const S = (n, ap, r, fx, o = {}) => ({ n, ap, r, fx, ...o });
const TAL = (n, d, ico, o = {}) => ({ n, d, ico, ...o });

// ---- Estados compartidos: los pone una clase y los aprovecha cualquiera ----
// malo = negativo; max = acumulaciones; t = turnos; dot/hot = daño o cura al empezar el turno; mod = lo que suma cada acumulación; val = valor para la IA
const ESTADO = (id, o) => { EST[id] = { id, max: 1, t: 2, ico: 'uncertainty', c: '#ffffff', ...o }; };
ESTADO('quemado', { n: 'Quemado', malo: 1, max: 5, t: 2, dot: '*', p: .42, ico: 'flame', c: '#ff7a2e', d: 'Pierde vida al empezar su turno por cada acumulación.' });
ESTADO('sangrado', { n: 'Sangrado', malo: 1, max: 5, t: 3, dot: '*', p: .4, ico: 'bleeding-wound', c: '#ff3b4e', d: 'Pierde vida al empezar su turno, y otra vez a la mitad si camina.', turno(f, u, c, b) { b.pisa = 0; }, mueve(f, u, c, b) { if (!b.pisa) { b.pisa = 1; f.hurt(u, b.v * b.k * .5, b.e, b.src, 0, { sec: 1, dot: 'sangrado' }); } } });
ESTADO('veneno', { n: 'Veneno', malo: 1, max: 6, t: 3, dot: '*', p: .33, ico: 'poison-bottle', c: '#9be04a', d: 'Pierde vida al empezar su turno por cada acumulación.' });
ESTADO('empapado', { n: 'Empapado', malo: 1, t: 2, ico: 'drop', c: '#4fc3ff', val: .5, d: 'Recibe un 15 % más de daño de agua y de aire.', recibe: (f, u, c) => /[av]/.test(c.e) ? -15 : 0 });
ESTADO('helado', { n: 'Helado', malo: 1, max: 3, t: 2, mod: { pm: -1 }, ico: 'frozen-orb', c: '#a6e8ff', val: .3, d: '−1 PM por acumulación.' });
ESTADO('expuesto', { n: 'Expuesto', malo: 1, max: 4, t: 2, mod: { vul: 6 }, ico: 'cracked-shield', c: '#ffb347', val: .45, d: 'Recibe un 6 % más de daño por acumulación.' });
ESTADO('debilitado', { n: 'Debilitado', malo: 1, max: 3, t: 2, mod: { dp: -10 }, ico: 'broken-arrow', c: '#b9a3c9', val: .45, d: 'Hace un 10 % menos de daño por acumulación.' });
ESTADO('desgarro', { n: 'Herida profunda', malo: 1, t: 2, mod: { recu: -40 }, ico: 'ragged-wound', c: '#d1476a', val: .3, d: 'Recibe un 40 % menos de curas.' });
ESTADO('marca', { n: 'Marcado', malo: 1, max: 3, t: 3, ico: 'on-target', c: '#ffd34d', val: .35, d: 'Señalado: algunos hechizos lo aprovechan.' });
ESTADO('enraizado', { n: 'Enraizado', malo: 1, cc: 1, t: 1, ico: 'root-tip', c: '#8fc75a', val: .8, d: 'No puede andar en su próximo turno. A los jefes solo les quita 2 PM.' });
ESTADO('aturdido', { n: 'Aturdido', malo: 1, cc: 1, t: 1, ico: 'star-swirl', c: '#ffe36b', val: 2.2, d: 'Pierde su próximo turno. A los jefes solo les quita 2 PA. Después no se le puede aturdir en 3 turnos.' });
ESTADO('provocado', { n: 'Provocado', malo: 1, t: 1, ico: 'shouting', c: '#ff6a5c', val: .9, d: 'Solo puede ir a por quien lo ha provocado.' });
ESTADO('tenacidad', { n: 'Tenacidad', t: 3, ico: 'muscle-up', c: '#c9d3c4', oculto: 1, d: 'No se le puede aturdir.' });
ESTADO('regeneracion', { n: 'Regeneración', max: 5, t: 3, hot: 1, p: .6, ico: 'healing', c: '#86e88f', d: 'Recupera vida al empezar su turno por cada acumulación.' });
ESTADO('protegido', { n: 'Protegido', t: 2, v: 30, ico: 'guarded-tower', c: '#6fb4ff', val: .8, d: 'Parte del daño que recibe se lo lleva quien lo protege.' });

// ---- Remate básico ----
// Nadie debería tener la barra de recurso llena sin nada en qué gastarla. Mientras la senda no enseñe un hechizo propio que la gaste, cada clase tiene uno prestado desde el nivel 1: daño, y además escudo si es un tanque; o cura, si es sanador. El de la senda siempre es mejor.
// Las clases que no están aquí (Piromante y Savia) ya gastan lo suyo desde los primeros niveles.
const FUERZA_REMATE = { dano: [1.5, 2.7], tanque: [1.1, 1.6, 2, 3], sanador: [2, 2.9] }; // potencia de salida y la que suma la barra entera; en el tanque, además, el escudo en % de su vida
const REMATES = { // golpe: [nombre, alcance, icono, efecto, texto]; cura: lo mismo, para las clases con sanador que la necesita
  baluarte: { golpe: ['Honor desatado', [1, 1], 'sword-clash', ['golpe', 'luz', { clip: 'chop2', s: 1.6 }], 'Todo lo que has aguantado, de una vez y en la cara.'] },
  saeta: { golpe: ['Flecha contenida', [2, 7], 'charged-arrow', ['tiro', 'v', { obj: 'flecha', esc: 1.2 }], 'La cuerda tensa un segundo más de la cuenta.'] },
  filo: { golpe: ['Última puntada', [1, 1], 'quick-slash', ['golpe', 'ace', { clip: 'dual2', s: 1.4 }], 'Todos los tajos de antes eran para llegar a este.'] },
  domador: { golpe: ['A dentelladas', [1, 2], 'claw-slashes', ['golpe', 'san', { clip: 'chop2', s: 1.5 }], 'Dejas de pensar y muerdes primero.'], cura: ['Lametón', [0, 5], 'tongue', ['cura', 'vida'], 'No es muy fino, pero funciona.'] },
  cronista: { golpe: ['Vaciar el reloj', [1, 5], 'sands-of-time', ['tiro', 'luz', { obj: 'bola' }], 'Toda la arena cae a la vez, y cae encima de alguien.'], cura: ['Minuto de oro', [0, 6], 'stopwatch', ['cura', 'tie'], 'Los sesenta segundos que salvan una vida.'] },
  sanguino: { golpe: ['Furia suelta', [1, 1], 'enrage', ['golpe', 'san', { clip: 'chop2', s: 1.6 }], 'Cuanto más la aguantas, peor sale.'], cura: ['Pulso prestado', [0, 5], 'heart-drop', ['cura', 'san'], 'Tu corazón late un rato por los dos.'] },
  tahur: { golpe: ['Enseñar las cartas', [1, 4], 'card-play', ['tiro', 'luz', { obj: 'carta' }], 'Se acabó el farol: esto es lo que tenías.'], cura: ['Suerte prestada', [0, 5], 'shamrock', ['cura', 'vida'], 'Por una vez, la buena racha es para otro.'] },
  runico: { golpe: ['Borrón', [1, 5], 'ink-swirl', ['tiro', 'som', { clip: 'cast' }], 'El tintero entero de una vez. No es elegante, pero mancha.'] },
};
// El que le toca a quien sabe los hechizos l, o nada si ya tiene en qué gastar
function remateBasico(c, e, l) {
  const R = REMATES[c.id]; if (!R || !c.rec || l.some(s => s.todo || s.gasta && s.esp)) return null;
  const m = c.rec.max, rol = e ? e.rol : 'dano', q = rol === 'sanador' && R.cura || R.golpe, f = q === R.cura ? FUERZA_REMATE.sanador : rol === 'tanque' ? FUERZA_REMATE.tanque : FUERZA_REMATE.dano, por = v => Math.round(v / m * 1e3) / 1e3;
  return S(q[0], 3, q[1], q === R.cura ? [H(f[0], { rec: por(f[1]) })] : [D('*', f[0], { rec: por(f[1]) }), ...(rol === 'tanque' ? [SHV(f[2], 2, { recv: por(f[3]), self: 1 })] : [])], { todo: m, min: Math.ceil(m / 2), pt: 1, base: 1, lv: 1, cod: 'o', ico: q[2], vfx: q[3], d: q[4] });
}

// ---- Registro ----
// c: id n d col dif els rec pas estados inv sp[14] esp[3]{id n rol el st d ico pas cum sp[10]} tal[6][3]
function CLASE(c) {
  for (const k in c.estados || {}) ESTADO(k, { cls: c.id, ...c.estados[k] });
  for (const k in c.inv || {}) SUMMONS[k] = { cls: c.id, ...c.inv[k] };
  c.sp.forEach((s, i) => { s.lv = LV_COMUN[i]; s.cod = i.toString(36); }); // cod: la letra con la que se guarda (poderes.js)
  (c.esp || []).forEach((e, i) => { e.i = i; e.cls = c.id; e.sp.forEach((s, j) => { s.lv = LV_ESP[j]; s.esp = e.id; s.cod = (14 + j).toString(36); }); });
  CLASSES.push(c); CLS[c.id] = c;
}
const sendaDe = h => { const c = CLS[h.cls]; return c.esp && h.lvl >= LV_SENDA ? c.esp[h.esp] || c.esp[0] : null; };
// Una opción de talento puede cambiar con la senda: en vez de un TAL, un objeto { idDeSenda: TAL }
const opcion = (o, e) => o && !o.n && e ? o[e.id] : o;
const talentosDe = h => { const c = CLS[h.cls], e = sendaDe(h); return (c.tal || []).map((t, i) => ({ lv: LV_TAL[i], abierto: h.lvl >= LV_TAL[i], ops: t.map(o => opcion(o, e)), sel: h.tal && h.tal[i] != null ? h.tal[i] : -1 })); };
function partesDe(h) { // todo lo que puede llevar ganchos: pasiva de clase, senda, cumbre y talentos elegidos
  const c = CLS[h.cls], e = sendaDe(h), l = [c.pas];
  if (e) { l.push(e.pas); if (h.lvl >= LV_CUMBRE && e.cum) l.push(e.cum); }
  for (const t of talentosDe(h)) if (t.abierto && t.ops[t.sel]) l.push(t.ops[t.sel]);
  return l.concat(poderesDe(h), poderesJefe(h), poderesGema(h), poderesEsencia(h), poderesRango(h), poderesParagon(h), poderArma(h), poderesFavor(h), h.du ? poderesLiza(h) : []).filter(Boolean); // y los poderes de los objetos únicos (obras.js), de las piezas de jefe (tesoros.js), de las gemas (gemas.js) y de las piezas de clase (esencias.js) que lleve, los atributos de rango (rangos.js) su árbol de Paragón (paragon.js) el don de su arma (armas.js) y, en la arena, la ley de la semana, los favores (favores.js) y la armadura de duelo (liza.js)
}
const fijaEl = (o, el) => Array.isArray(o) ? o.map(q => fijaEl(q, el)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === '*' ? el : fijaEl(v, el)])) : o;
