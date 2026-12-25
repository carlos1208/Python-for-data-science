// Examen de una clase: formato, textos, ganchos, uso de hechizos y equilibrio frente a héroes de referencia.
// Uso: node tests/clase.js <clase> [--formato] [--talentos] [--esp=0|1|2] [--n=combates]
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), carga = require('./carga');
const id = process.argv[2], op = k => { const a = process.argv.find(x => x.startsWith('--' + k)); return a ? a.split('=')[1] || true : null; };
const X = carga(id), O = require('./banco')(X), C = X.CLS[id], fallos = [], avisos = []; let N = +(op('n') || 24);
const mal = (...a) => fallos.push(a.join(' ')), ojo = (...a) => avisos.push(a.join(' ')), pct = v => Math.round(v * 100) + '%';

// ---- 1. Formato y textos ----
const FX = ['dmg', 'heal', 'shield', 'buff', 'dot', 'push', 'pull', 'rpa', 'rpm', 'tp', 'swap', 'sum', 'zone', 'est', 'quita', 'gana', 'fn', 'cost'], BUFS = ['pa', 'pm', 'ran', 'dp', 'res', 'crit', 'vul', 'recu', 'cur', 'esc', 'eva', 'esp', 'robo', 'firme', 'inv', 'ame'];
const FORMAS = ['golpe', 'tiro', 'cielo', 'nova', 'linea', 'cadena', 'rayos', 'aura', 'cura', 'escudo', 'zona', 'permuta', 'invoca', 'salto', 'humareda', 'brote', 'nube'], PAL = ['t', 'f', 'a', 'v', 'luz', 'vida', 'som', 'san', 'hie', 'tie'];
const OBJ = ['flecha', 'daga', 'carta', 'piedra', 'bola', 'lanza', 'meteoro', 'dado', 'espadon', 'estandarte', 'pincho', 'hielos', 'raices', 'sol', 'cometa', 'moneda'];
const listaIco = [path.join(__dirname, '../tools/iconos.txt')].find(f => fs.existsSync(f)), ICO = listaIco ? new Set(fs.readFileSync(listaIco, 'utf8').split('\n')) : null;
const texto = (q, d, max) => { if (!d || typeof d !== 'string') return mal(q, 'sin texto'); if (d.length > max) mal(q, `texto de ${d.length} caracteres (máx. ${max})`); if (/undefined|NaN|\*\*|—|\s-\s/.test(d)) mal(q, 'texto con marcas o guiones raros:', d); };
const icono = (q, i) => { if (!i) return mal(q, 'sin icono (ico)'); if (ICO && !ICO.has(i)) mal(q, 'icono inexistente:', i); };
const usados = new Map(), usaIco = (q, i) => { if (usados.has(i)) ojo('icono repetido', i, 'en', q, 'y', usados.get(i)); usados.set(i, q); };
const pieza = (q, f) => { if (!FX.includes(f.k)) return mal(q, 'efecto desconocido', f.k); if (f.k === 'est' && !X.EST[f.id]) mal(q, 'estado desconocido', f.id); if (f.con && !X.EST[f.con]) mal(q, 'con: estado desconocido', f.con); if (f.yo && !X.EST[f.yo]) mal(q, 'yo: estado desconocido', f.yo); if (f.k === 'buff' && !BUFS.includes(f.s)) mal(q, 'mejora desconocida', f.s); if (f.k === 'sum' && !X.SUMMONS[f.id]) mal(q, 'invocación desconocida', f.id); if (f.k === 'zone') f.fx.forEach(g => pieza(q, g)); };
const hechizo = (q, s) => { q += ' › ' + s.n; if (!(s.ap >= 0 && s.ap <= 7)) mal(q, 'coste de PA fuera de 0–7'); if (!s.fx.length) mal(q, 'sin efectos'); s.fx.forEach(f => pieza(q, f)); icono(q, s.ico); usaIco(q, s.ico); texto(q, s.d, 170); if (!s.vfx || !FORMAS.includes(s.vfx[0]) || !(PAL.includes(s.vfx[1]) || s.vfx[1] === '*')) mal(q, 'vfx no válido', JSON.stringify(s.vfx)); else { const o = s.vfx[2] || {}; for (const k of ['obj', 'lluvia']) if (o[k] && !OBJ.includes(o[k])) mal(q, 'vfx: objeto desconocido', o[k]); } if (s.n.length > 24) mal(q, 'nombre demasiado largo'); };
const gancho = (q, p) => { for (const k in p) if (typeof p[k] === 'function' && !X.HOOKS.includes(k) && k !== 'stats') mal(q, 'gancho desconocido', k); };
const nombres = new Set();
if (!C.esp || C.esp.length !== 3) mal('hacen falta 3 sendas'); else {
  if (C.sp.length !== X.LV_COMUN.length) mal(`hacen falta ${X.LV_COMUN.length} hechizos comunes, hay`, C.sp.length);
  texto('clase', C.d, 200); icono('pasiva', C.pas.ico); texto('pasiva', C.pas.d, 220); gancho('pasiva', C.pas);
  if (!C.rec) mal('falta el recurso (rec)'); else { icono('recurso', C.rec.ico); texto('recurso', C.rec.d, 200); if (!(C.rec.max >= 3 && C.rec.max <= 10)) mal('recurso: max entre 3 y 10'); if (!C.rec.n || !C.rec.c) mal('recurso sin nombre o color'); }
  for (const s of C.sp) { hechizo('común', s); nombres.add(s.n); }
  for (const e of C.esp) {
    if (!X.ROL[e.rol]) mal(e.id, 'rol desconocido', e.rol); if (!X.ELS[e.el]) mal(e.id, 'elemento desconocido', e.el); if (!e.rep) mal(e.id, 'falta el reparto recomendado (rep)'); if (e.sp.length !== X.LV_ESP.length) mal(e.id, `hacen falta ${X.LV_ESP.length} hechizos de senda, hay`, e.sp.length); if (!Array.isArray(e.tal) || e.tal.length !== 6) mal(e.id, 'falta tal: los 6 talentos recomendados (índices 0–2)');
    icono(e.id, e.ico); texto(e.id, e.d, 220); texto(e.id + ' juego', e.juego, 320); for (const k of ['pas', 'cum']) { if (!e[k] || !e[k].n) { mal(e.id, 'falta', k); continue; } icono(e.id + ' ' + k, e[k].ico); texto(e.id + ' ' + k, e[k].d, 220); gancho(e.id + ' ' + k, e[k]); }
    for (const s of e.sp) { hechizo(e.id, s); if (nombres.has(s.n)) mal('nombre repetido', s.n); nombres.add(s.n); }
  }
  if (new Set(C.esp.map(e => e.rol)).size < 2) mal('las tres sendas tienen el mismo rol'); if (new Set(C.esp.map(e => Object.entries(e.rep || {}).sort((a, b) => b[1] - a[1])[0]?.[0])).size < 2) mal('las sendas deberían armarse con características distintas');
  if (!C.tal || C.tal.length !== 6 || C.tal.some(t => t.length !== 3)) mal('hacen falta 6 filas de 3 talentos'); else C.tal.forEach((t, i) => t.forEach((o, j) => { for (const e of o.n ? [null] : C.esp) { const a = X.opcion(o, e), q = `talento ${i + 1}.${j + 1}${e ? ' ' + e.id : ''}`; if (!a || !a.n) { mal(q, 'vacío'); continue; } icono(q, a.ico); texto(q + ' ' + a.n, a.d, 190); gancho(q, a); for (const n in a.hech || {}) if (![...C.sp, ...C.esp.flatMap(e => e.sp)].some(s => s.n === n)) mal(q, 'cambia un hechizo que no existe:', n); } }));
  for (const k in C.estados || {}) { const E = X.EST[k]; icono('estado ' + k, E.ico); texto('estado ' + k, E.d, 170); }
}

// ---- 2. Los ganchos numéricos no pueden cambiar nada ----
const huella = f => f.units.map(u => [u.hp, u.pa, u.pm, u.rec, u.x, u.y, u.buffs.map(b => [b.s, b.id, b.k, b.v, b.t].join(':')).join(), JSON.stringify(u.mem, (k, v) => v && v.buffs ? v.id : v), JSON.stringify(u.cds)].join('|')).join('/');
const num0 = X.Fight.prototype.num; let vez = 0, sucio = null; X.Fight.prototype.num = function (u, k, c) { if (++vez % 211) return num0.call(this, u, k, c); const a = huella(this), v = num0.call(this, u, k, c); if (huella(this) !== a) sucio = k; if (!Number.isFinite(v)) sucio = k + ' (devuelve ' + v + ')'; return v; };

// ---- 3. Equilibrio ----
const LV = [20, 60, 100, 140, 200], fila = (n, v, f = x => x.toFixed(2)) => console.log('  ' + n.padEnd(30) + v.map(x => f(x).padStart(8)).join('')), mk = (c, e, tal) => l => carga.heroe(X, c, l, { esp: e, tal });
const DIF = { 20: 1.07, 60: 1, 100: 1.05, 140: 1, 200: .76 }; // con esto el trío de referencia gana cerca del 70 %
// objetivos en proporción a la referencia: daño = 60 % un objetivo + 40 % tres objetivos. Los muñecos ni se mueven ni caen: a quien siembra el suelo, salpica o roba vida lo dejan mejor de lo que es, y a quien aguanta esquivando, peor. Por eso salirse de la meta solo avisa, y falla lo disparatado; quien juzga si una senda está bien es tests/balance.js, con combates de verdad
const META = { dano: { dano: [1.05, 1.4], aguante: [.8, 1.7] }, tanque: { dano: [.45, .85], aguante: [.95, 1.8] }, sanador: { dano: [.4, .8], cura: [.95, 1.4], aguante: [.5, 2] }, apoyo: { dano: [.65, 1.05], aguante: [.9, 2] } };
META.cerca = { dano: [1.1, 1.5], aguante: [1.1, 2] }; // los atacantes cuerpo a cuerpo se exponen más: pegan y aguantan algo más
if ([...C.sp, ...C.esp.flatMap(e => e.sp)].filter(s => s.fx.some(f => f.k === 'zone' && f.fx.some(q => q.k === 'dmg'))).length > 3) for (const k in META) META[k].dano[1] *= 1.3; // ni se apartan de los glifos
if (C.inv) for (const k in META) for (const q of ['dano', 'aguante']) META[k][q][1] *= 1.3; // los muñecos no matan a las bestias: con ellas las medidas salen infladas
const uso = {}, cast0 = X.Fight.prototype.cast; let quien = null; X.Fight.prototype.cast = function (u, sp, x, y) { const r = cast0.call(this, u, sp, x, y); if (r.length && quien && u.cls === id && u.lvl === 200) (uso[quien] = uso[quien] || {})[sp.n] = (uso[quien][sp.n] || 0) + 1; return r; };
const med = v => v.reduce((a, b) => a + b, 0) / v.length;
function mide(e, tal, n = 5, lv = LV) { const q = mk(id, e, tal); return { d1: lv.map(l => O.dano(q, l, 1, n)), d3: lv.map(l => O.dano(q, l, 3, n)), ag: lv.map(l => O.aguante(q, l, n)), cu: lv.map(l => O.cura(q, l, n)) }; }
// Las referencias solo cambian con el motor: se guardan entre ejecuciones
const RAIZ = path.join(__dirname, '..'), firma = crypto.createHash('md5').update(['engine.js', 'data.js', 'clases/comun.js', 'tests/banco.js', 'tests/carga.js'].map(f => fs.readFileSync(path.join(RAIZ, f), 'utf8')).join('')).digest('hex').slice(0, 10), CACHE = path.join(os.tmpdir(), `aldrun-ref-${firma}.json`);
let cache = {}; try { cache = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { }
const guarda = (k, f) => { if (!(k in cache)) { cache[k] = f(); let v = {}; try { v = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { } cache = { ...v, ...cache }; const t = CACHE + process.pid; fs.writeFileSync(t, JSON.stringify(cache)); fs.renameSync(t, CACHE); } return cache[k]; };
if (!fallos.length && !op('formato')) {
  try {
    const refs = guarda('refs', () => ({ d1: LV.map(l => O.dano(mk('refD'), l, 1, 8)), d3: LV.map(l => O.dano(mk('refD'), l, 3, 8)), agD: LV.map(l => O.aguante(mk('refD'), l, 8)), agT: LV.map(l => O.aguante(mk('refT'), l, 8)), agS: LV.map(l => O.aguante(mk('refS'), l, 8)), cu: LV.map(l => O.cura(mk('refS'), l, 8)) }));
    C.esp.forEach((e, i) => {
      if (op('esp') && +op('esp') !== i) return; quien = e.id; const m = mide(i), M = META[e.cerca && e.rol === 'dano' ? 'cerca' : e.rol], agR = { tanque: refs.agT, sanador: refs.agS }[e.rol] || refs.agD;
      console.log(`\n${e.n} · ${X.ROL[e.rol].n} · ${JSON.stringify(e.rep)}`.padEnd(33) + LV.map(l => ('nv ' + l).padStart(8)).join(''));
      const da = LV.map((_, k) => .6 * m.d1[k] / refs.d1[k] + .4 * m.d3[k] / refs.d3[k]), ag = LV.map((_, k) => m.ag[k] / agR[k]), cu = LV.map((_, k) => m.cu[k] / refs.cu[k]);
      const juzga = (n, v, r) => { fila(n + ` (meta ${r[0]}–${+r[1].toFixed(2)})`, v); const a = med(v); const t = `${r[0]}–${+r[1].toFixed(2)}`; if (a < r[0] || a > r[1]) (a < r[0] * .6 || a > r[1] * 1.6 ? mal : ojo)(e.id, n, `media ${a.toFixed(2)}, meta ${t}`); v.forEach((x, k) => { if (x < r[0] * .72 || x > r[1] * 1.35) (x < r[0] * .4 || x > r[1] * 2.2 ? mal : ojo)(e.id, n, `nivel ${LV[k]}: ${x.toFixed(2)}, meta ${t}`); }); };
      fila('daño a 1 objetivo', LV.map((_, k) => m.d1[k] / refs.d1[k])); fila('daño a 3 objetivos', LV.map((_, k) => m.d3[k] / refs.d3[k])); juzga('daño', da, M.dano); juzga('aguante', ag, M.aguante); if (M.cura) juzga('curas', cu, M.cura); else fila('curas y escudos al grupo', cu);
      const socios = { dano: ['refT', 'refS'], tanque: ['refS', 'refD'], sanador: ['refT', 'refD'], apoyo: ['refT', 'refD'] }[e.rol], igual = { dano: e.cerca ? 'refM' : 'refD', tanque: 'refT', sanador: 'refS', apoyo: 'refS' }[e.rol];
      const eq = c => l => () => [c === id ? mk(id, i)(l) : mk(c)(l), ...socios.map(s => mk(s)(l))], jefe = LV.map(l => O.serie(eq(id)(l), l, 'jefe', N, DIF[l])), jref = guarda('jefe-' + igual + socios + Object.values(DIF), () => LV.map(l => O.serie(eq(igual)(l), l, 'jefe', 40, DIF[l])));
      fila('trío contra jefe', jefe.map(s => pct(s.win) + '/' + s.rondas.toFixed(0)), x => x); fila('  con la referencia', jref.map(s => pct(s.win) + '/' + s.rondas.toFixed(0)), x => x);
      const solo = LV.map(l => O.serie(() => [mk(id, i)(l)], l, 'grupo', N, 1)); fila('solo contra un grupo', solo.map(s => pct(s.win) + '/' + s.rondas.toFixed(1)), x => x);
      const wj = med(jefe.map(s => s.win)), wr = med(jref.map(s => s.win)), ws = med(solo.map(s => s.win)); if (wj < wr - .12) mal(e.id, `el trío gana ${pct(wj)} y con la referencia ${pct(wr)}`); if (wj > .97 && wr < .75) ojo(e.id, `el trío gana ${pct(wj)}: puede ir sobrado`); if (ws < .8) mal(e.id, `solo gana ${pct(ws)} (mínimo 80%)`); if (jefe.concat(solo).some(s => s.sin > 1)) mal(e.id, 'hay combates que no terminan');
      const todos = X.heroSpells(mk(id, i)(200)).filter(s => !s.arma), t = Object.values(uso[e.id] || {}).reduce((a, b) => a + b, 0); console.log('  uso a nivel 200: ' + todos.map(s => `${s.n} ${((uso[e.id]?.[s.n] || 0) / t * 100).toFixed(0)}%`).join(' · ')); for (const s of todos) if (!((uso[e.id]?.[s.n] || 0) / t > .004) && !s.fx.some(f => f.k === 'swap') && !(s.fx.length === 1 && s.fx[0].k === 'tp')) ojo(e.id, 'la IA casi nunca usa', s.n, '(revisa val o su utilidad)');
      if (op('talentos')) { const lvT = [200], b = mide(i, e.tal, 6, lvT), nota = r => ({ dano: .7 * (.6 * r.d1[0] / refs.d1[4] + .4 * r.d3[0] / refs.d3[4]) + .3 * r.ag[0] / refs.agD[4], tanque: .35 * r.d1[0] / refs.d1[4] + .65 * r.ag[0] / refs.agT[4], sanador: .3 * r.d1[0] / refs.d1[4] + .7 * r.cu[0] / refs.cu[4], apoyo: .7 * r.d1[0] / refs.d1[4] + .3 * r.ag[0] / refs.agD[4] })[e.rol], n0 = nota(b);
        console.log('  talentos (variación de la nota de su rol frente al recomendado):'); C.tal.forEach((f, k) => console.log('    ' + X.LV_TAL[k] + ': ' + f.map((o, j) => { const T = e.tal.slice(); T[k] = j; const v = nota(mide(i, T, 6, lvT)) / n0 - 1; if (Math.abs(v) > .25) ojo(e.id, `talento ${k + 1}.${j + 1} cambia la nota un ${pct(v)}`); return `${X.opcion(o, e).n} ${j === e.tal[k] ? '(rec.)' : (v >= 0 ? '+' : '') + pct(v)}`; }).join(' · '))); }
      quien = null;
    });
    if (sucio) mal('un gancho numérico modifica el combate o no devuelve un número:', sucio);
  } catch (e) { mal('error en combate:', e.stack.split('\n').slice(0, 5).join('\n   ')); }
}
if (avisos.length) console.log('\nAVISOS\n - ' + avisos.join('\n - '));
console.log(fallos.length ? '\nFALLOS\n - ' + fallos.join('\n - ') : '\nTODO CORRECTO');
process.exit(fallos.length ? 1 : 0);
