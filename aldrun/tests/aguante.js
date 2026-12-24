// Pelea en un navegador, por la interfaz de verdad, con las 30 sendas y en todas las regiones; después rompe cosas a propósito. Ningún combate puede quedarse parado.
// Uso: node tests/aguante.js [sendas|fallos|todo] [semilla] [navegadores a la vez]. Las animaciones se adelantan a mano y no se dibuja, así que tarda alrededor de un minuto.
const { chromium } = require('playwright'), path = require('path'), [, , QUE = 'todo', SEM = 1, VEZ = 4] = process.argv, malos = [], sinLanzar = [], url = 'file://' + path.join(__dirname, '..', 'index.html'), t0 = Date.now();
const azar = s => { let a = s * 7919 + 13 | 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
async function sesion(b, nombre, sem, f, ruta) { // una página recién abierta, para que nada venga cargado de antes
  const cx = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), p = await cx.newPage(), mal = t => malos.push(`${nombre}: ${t}`), st = (g, a) => p.evaluate(g, a); p.setDefaultTimeout(9000);
  const hasta = async (q, g, seg = 25) => { const t = Date.now(); while (Date.now() - t < seg * 1000) { if (await st(g)) return; await st(() => adelanta(30)); } throw Error(`no se llega a: ${q}. ${await st(() => JSON.stringify({ modo, ocupado, ronda: F && F.round, turno: F && F.cur && F.cur.name, ahora: LU && LU.ahora }))}`); };
  p.on('pageerror', e => mal('se escapa un error: ' + e.stack.slice(0, 300))); if (ruta) await ruta(p); await p.addInitScript(azar, sem);
  try { await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__aldrun && __aldrun.s.modo === 'titulo' && !__aldrun.s.ocupado, null, { timeout: 40000 }); await st(() => { __aldrun.quieto = 1; const c = new MessageChannel(); window.adelanta = async n => { while (n--) { __aldrun.cuadro(.05, 0); await new Promise(ok => { c.port1.onmessage = ok; c.port2.postMessage(0); }); } }; }); await f({ p, st, hasta, mal }); } catch (e) { mal(e.message.split('\n')[0].slice(0, 500)); }
  await cx.close();
}
const enMundo = () => __aldrun.s.modo === 'mundo' && !__aldrun.s.ocupado && !document.querySelector('#telon.cae');
const grupo_ = ({ hs, r }) => { G = partidaNueva(); G.r = r; G.mx = Math.random() < .5 ? 0 : 2; G.my = 1; G.opt.spd = 3; G.opt.mus = 0; for (let i = 0; i < 10; i++) G.visto['r' + i] = 1; G.heroes = hs.map(([cls, esp, lvl], i) => { const h = __aldrun.newHero('H' + i, cls, CLS[cls].col, '#5a3825'); h.skin = '#f2c39b'; h.lvl = lvl; h.pts = (lvl - 1) * 5; h.esp = esp; h.ele = 1; h.tal = [0, 0, 0, 0, 0, 0].map(() => Math.random() * 3 | 0); let t = 0; TIERS.forEach((T, i) => { if (T <= lvl) t = i; }); for (const s in SLOTS) h.eq[s] = { t, s, e: sendaDe(h).el, q: 1 }; autoStats(h); return h; }); G.party = hs.map((_, i) => i); empieza(); };
const ataca = n => { const z = nivelZona(G.r, Math.random() * 3 | 0, 2), g = genGroup(G.r, z[0], z[1], n, Math.random); __aldrun.empiezaLucha(g.map(f => mobUnit(G.r, f.i, f.l))); }, previa = () => modo === 'previa' && !ocupado && !document.querySelector('#telon.cae'), mio = () => modo !== 'lucha' || miTurno(), fin = () => !!(PN && PN.id === 'fin'), parte_ = () => FALLOS.map(f => `${f.m} (${f.d}, ×${f.n}) ${f.p}`);

// Cada senda: carga lo que invoca, lanza a mano todos sus hechizos con el dedo y acaba el combate en automático
const senda = (cls, esp, i) => (b, sem) => sesion(b, `${cls} ${esp + 1}`, sem, async ({ p, st, hasta, mal }) => {
  const r = (i * 7 + sem) % 10; await st(grupo_, { hs: [[cls, esp, 15 + r * 20]], r }); await hasta('el mundo', enMundo); await st(ataca, 1 + i % 2); await hasta('la colocación', previa);
  const falta = await st(() => Object.values(CLS[grupo()[0].cls].inv || {}).filter(s => s.look !== 'copia' && paqueteDe(s) && !MODELOS.get(lookDe(s).m)).map(s => s.n)); if (falta.length) mal('sin cargar antes del combate: ' + falta); await p.tap('[data-a=luchar]'); await hasta('mi turno', mio); let n = 0; const todos = await st(() => { const u = F.units[0]; for (const w of F.units) w.hp = w.mhp *= 40; return u.spells.length; });
  const motivo = {}; let quedan = [...Array(todos).keys()]; for (let vuelta = 0; vuelta < 2 && quedan.length; vuelta++) for (const k of [...quedan]) { // los que tienen condición se prueban otra vez al final
    await hasta('mi turno', mio, 40); const c = await st(k => { const u = F.units[0], s = u.spells[k], r = CLS[u.cls].rec; if (modo !== 'lucha' || F.cur !== u) return null; u.pa = 30; u.pm = 6; u.cds = {}; u.uses = {}; if (r) u.rec = r.max || 10; LU.hz = null; if (s.r[1] === 1 && s.r[0] && !s.free) { const c = F.units.filter(w => w.side && !w.dead).flatMap(w => DIRS.map(d => ({ x: w.x + d[0], y: w.y + d[1] }))).find(c => !F.solid(c.x, c.y) && (!F.at(c.x, c.y) || F.at(c.x, c.y) === u)); if (c) { u.x = u.v.x = c.x; u.y = u.v.y = c.y; __aldrun.cuadro(.05, 0); } } /* a los de cuerpo a cuerpo se les acerca */ calcula(); refresca(); const v = [...F.units.filter(w => !w.dead), ...CELLS].map(w => ({ x: w.x, y: w.y })).filter(c => F.canCast(u, s, c.x, c.y)).find(c => { const e = document.elementFromPoint(...__aldrun.casilla(c.x, c.y)); return e && e.id === 'cv'; }); return { ...v, n: s.n, no: porQueNo(u, s) || (v ? '' : 'sin blanco a la vista') }; }, k); if (!c) break; motivo[k] = c.no;
    if (c.no) { if (c.x !== undefined) { await p.tap(`[data-a="hz:${k}"]`); if (!await st(n => $('avisos').textContent.includes(n), c.no)) mal(`${c.n} no se puede lanzar y no dice por qué`); } continue; } const toca = async () => p.touchscreen.tap(...await st(c => __aldrun.casilla(c.x, c.y), c)), pa = await st(() => F.units[0].pa);
    await p.tap(`[data-a="hz:${k}"]`); if (await st(() => LU.hz && LU.hz.n) !== c.n) { mal(`el botón de ${c.n} no lo elige`); continue; } await toca(); if (await st(() => miTurno())) await toca(); /* con el dedo, a veces el primer toque solo enseña lo que va a pasar */ if (await st(pa => miTurno() && F.units[0].pa === pa, pa)) { mal(`${c.n} no se lanza al tocar su casilla`); continue; } quedan = quedan.filter(q => q !== k);
  }
  await hasta('mi turno', mio, 40); if (quedan.length) sinLanzar.push(...await st(([l, m]) => l.map(k => `${CLS[F.units[0].cls].n}, ${F.units[0].spells[k].n}: ${m[k]}`), [quedan, motivo])); await st(() => { for (const w of F.units) if (w.side) { w.mhp /= 40; w.hp = Math.min(w.hp, w.mhp); } }); if (await st(() => modo === 'lucha')) await p.tap('[data-a=auto]'); await hasta('el final', fin, 40); await st(() => { AC.sigue(); }); await hasta('volver al mapa', enMundo);
  for (const f of await st(parte_)) mal('fallo apuntado: ' + f);
});

// Cada avería: el combate tiene que acabar en automático, y antes hay que poder lanzar un hechizo a mano
const averia = (nombre, rompe, { ruta, sin } = {}) => (b, sem) => sesion(b, 'con ' + nombre, sem, async ({ p, st, hasta, mal }) => {
  await st(grupo_, { hs: [['domador', 1, 68], ['savia', 0, 68]], r: 2 }); await hasta('el mundo', enMundo, 60); await st(ataca, 2); await hasta('la colocación', previa, 60); if (rompe) await st(rompe); await p.tap('[data-a=luchar]'); await hasta('mi turno', mio, 40);
  if (await st(() => modo === 'lucha')) { const pa = await st(() => { const u = F.cur, i = u.spells.findIndex(s => CELLS.some(c => F.canCast(u, s, c.x, c.y))), c = CELLS.find(c => F.canCast(u, u.spells[i], c.x, c.y)); eligeHechizo(i); lanza(u.spells[i], c.x, c.y); return u.pa; }); await hasta('recuperar el mando tras lanzar', mio, 40); if (await st(() => modo === 'lucha')) await p.tap('[data-a=auto]'); }
  await hasta('el final', fin, 45); await st(() => { AC.sigue(); }); await hasta('volver al mapa', enMundo, 60); const l = await st(parte_); if (!sin && !l.length) mal('la avería no ha dejado rastro: la prueba no está probando nada');
}, ruta);
const boton = (b, sem) => sesion(b, 'con un botón que falla a medias', sem, async ({ st, hasta, mal }) => { // tiene que devolver el mando con el telón levantado
  await st(grupo_, { hs: [['savia', 0, 68]], r: 2 }); await hasta('el mundo', enMundo, 60); await st(() => { AC.rota = async () => { ocupado = true; await telon(1); throw Error('avería de botón'); }; const b = document.createElement('button'); b.dataset.a = 'rota'; document.body.append(b); b.click(); });
  await hasta('recuperar el mando', enMundo, 10); if (!(await st(parte_)).length) mal('el fallo del botón no queda apuntado');
});
const AVERIAS = [
  averia('una descarga que no acaba nunca', null, { ruta: p => p.route(/bichos\d\.js/, () => { }) }), boton, // la primera, porque espera medio minuto
  averia('los modelos sin llegar', null, { ruta: p => p.route(/bichos\d\.js/, r => r.abort()) }),
  averia('los efectos rotos', () => { for (const k of ['lanza', 'llega', 'muere', 'curado', 'mejora', 'polvo']) EF[k] = () => { throw Error('avería de ' + k); }; }),
  averia('efectos que no acaban nunca', () => { EF.lanza = () => new Promise(() => { }); }, { sin: 1 }),
  averia('el sonido roto', () => { for (const k of ['suena', 'hechizo', 'quiere', 'aplica']) SON[k] = () => { throw Error('avería de sonido'); }; }),
  averia('pasos que no acaban nunca', () => { anda = () => new Promise(() => { }); }),
  averia('una figura rota', () => { F.units[0].v.act.update = () => { throw Error('avería de figura'); }; F.units[2].v.act.una = () => { throw Error('avería de gesto'); }; }),
  averia('un monstruo que hace fallar al motor', () => { const a = F.auto; F.auto = function (u) { if (u.side) throw Error('avería del motor'); return a.call(this, u); }; }),
  averia('los rótulos rotos', () => { OV.salta = () => { throw Error('avería de rótulos'); }; pintaTurnos = () => { throw Error('avería de turnos'); }; }),
];
(async () => {
  const cola = []; if (QUE !== 'fallos') { const { CLASSES } = require('./carga')(); CLASSES.forEach((c, i) => c.esp.forEach((_, k) => cola.push(senda(c.id, k, i * 3 + k)))); } const n = cola.length; if (QUE !== 'sendas') cola.push(...AVERIAS); const total = cola.length, lista = cola.map((f, i) => [f, +SEM + i]);
  await Promise.all(Array.from({ length: +VEZ }, async () => { const b = await chromium.launch(); while (lista.length) { const [f, s] = lista.shift(); await f(b, s); } await b.close(); }));
  console.log(malos.length ? 'FALLOS\n' + malos.join('\n') : `Todo correcto: ${n} sendas y ${total - n} averías en ${((Date.now() - t0) / 1000).toFixed(0)} s`); if (sinLanzar.length) console.log('Sin lanzar porque no se daba su condición:\n  ' + sinLanzar.join('\n  ')); process.exit(malos.length ? 1 : 0);
})();
