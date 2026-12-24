// Juego: arranque, bucle, cámara, ratón, dedos y teclado, calidad gráfica, guardado y nube.

// ---- Guardado: en el navegador y, si el juego se abre desde una cuenta, también en ella ----
const nube = { doc: null, lista: 0, ocupada: 0, sucia: 0, otra: null }; // otra: partida de la cuenta más reciente que la del navegador
function guarda() { if (!G || !G.heroes.length) return; G.ts = Date.now(); try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch { } nube.sucia = 1; subeNube(); }
async function subeNube() {
  if (!nube.lista || nube.ocupada || !nube.sucia || !G) return; nube.ocupada = 1; nube.sucia = 0;
  try { await nube.doc.set({ json: JSON.stringify(G), ts: G.ts }); } catch { } setTimeout(() => { nube.ocupada = 0; subeNube(); }, 4000);
}
async function iniciaNube() {
  if (!window.claude || !claude.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
    nube.doc = db.doc('data/users/' + id + '/save'); let s = await nube.doc.get(); const viejo = () => s.metadata && s.metadata.fromCache; if (viejo()) { await pausa(2500); s = await nube.doc.get(); if (viejo()) return; }
    const d = s.exists ? validaPartida(JSON.parse(s.data().json)) : null, loc = leeLocal();
    if (d && (!loc || d.ts > loc.ts)) { nube.otra = d; if (modo === 'titulo') pintaPortada(); else if (modo !== 'crear') { aviso('En tu cuenta hay una partida más reciente: la verás en la portada'); return; } }
    nube.lista = 1; if (G) { nube.sucia = 1; subeNube(); }
  } catch { }
}

// ---- Cámara ----
let nPlano = 0;
function enfoca(p, s = 1) { // lleva la cámara a un plano corto { a, b, z, y, el, az }; enfoca(null) la devuelve a su sitio
  const c = M3.cine, id = ++nPlano, de = { ...c }, hasta = p && { a: 0, b: 0, z: 1, y: 0, el: M3.C.el, az: 0, ...p }; if (hasta && de.k < .01) Object.assign(c, hasta);
  return tween(s, e => { if (id !== nPlano) return; if (!hasta) { c.k = de.k * (1 - e); return; } if (de.k >= .01) for (const q in hasta) c[q] = (de[q] ?? M3.C.el) + (hasta[q] - (de[q] ?? M3.C.el)) * e; c.k = de.k + (1 - de.k) * e; });
}
// En combate la cámara encuadra sola a quienes luchan y las casillas que hay que poder tocar; si alguien la mueve a mano, se queda quieta hasta que pulse el botón de centrar
const CAM = { libre: 0, z: 1, a: 0, b: 0 };
function sigueLucha(dt) {
  if (CAM.libre || M3.cine.k > .01) return; const C = M3.C;
  if (!miTurno() || CAM.u !== F.cur) { // el encuadre no cambia mientras se piensa la jugada
    CAM.u = miTurno() ? F.cur : null; let a0 = 99, a1 = -99, b0 = 99, b1 = -99; const mete = (v, k) => { const a = (v.x - v.y) * Math.SQRT1_2, b = (v.x + v.y - 14) * Math.SQRT1_2; a0 = Math.min(a0, a - k); a1 = Math.max(a1, a + k); b0 = Math.min(b0, b - k - .8); b1 = Math.max(b1, b + k); }; for (const u of F.units) if (!u.dead && u.v && u.v.act) mete(u.v, u === (F.cur || LU.u) ? 2.9 : 1.5); for (const c of modo === 'previa' ? F.starts[0] : CAM.u ? F.reach(CAM.u).values() : []) mete(c, .9); if (a0 > a1) return;
    const [x0, y0] = M3.pantalla(7, 0, 7), [x1] = M3.pantalla(7.707, 0, 6.293), [, y1] = M3.pantalla(7.707, 0, 7.707), m = margenes(), sw = Math.abs(x1 - x0) / C.zoom, sh = Math.abs(y1 - y0) / C.zoom, W = innerWidth - (estrecho() ? 8 : 470), H = innerHeight - m[0] - m[1] - (estrecho() ? 26 : 64);
    CAM.z = Math.max(.8, Math.min(estrecho() ? 2 : 1.5, W / sw / (a1 - a0), H / sh / (b1 - b0))); CAM.a = (a0 + a1) / 2; CAM.b = (b0 + b1) / 2;
  }
  const k = 1 - Math.exp(-dt * 2.4); C.zoom += (CAM.z - C.zoom) * k; C.pa += (CAM.a - C.pa) * k; C.pb += (CAM.b - (C.fb || 0) / C.zoom - C.pb) * k;
}
const mueveCamara = () => { if (F && modo !== 'mundo' && !CAM.libre) { CAM.libre = 1; const b = $('bcam'); if (b) b.hidden = false; } };
AC.camara = () => { CAM.libre = 0; CAM.u = null; $('bcam').hidden = true; suena('clic'); };
const margenes = () => modo === 'titulo' || modo === 'carga' ? [0, 0] : modo === 'crear' ? [0, estrecho() ? innerHeight * .6 : 0] : estrecho() ? [92, 196] : [56, 126];
function talla() { M3.tamano(innerWidth, innerHeight, margenes()); OV.tamano(innerWidth, innerHeight); }

// ---- Calidad: automática según lo que tarde cada cuadro, o la que elija quien juega ----
const MED = { n: 0, t: 0, malos: 0 };
function calInicial() { // sin tarjeta gráfica, lo más ligero; en lo demás se empieza por la mitad y se mide
  try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n) ? 0 : 1; } catch { return 1; }
}
function ponGraficos() { const c = G.opt.gfx ? G.opt.gfx - 1 : MED.auto ?? calInicial(); MED.n = MED.t = MED.malos = 0; if (c !== M3.calidad) { M3.ponCalidad(c); talla(); } }
function mide(ms) {
  if (G && G.opt.gfx || document.hidden || ms > 400) return; MED.t += ms; if (++MED.n < 70) return; const m = MED.t / MED.n, c = M3.calidad; MED.n = MED.t = 0;
  if (m > 30 && c) { if (++MED.malos > 1) { MED.auto = c - 1; MED.tope = 1; MED.malos = 0; M3.ponCalidad(c - 1); talla(); } } else { MED.malos = 0; if (m < 17.6 && c === 1 && !MED.tope && !estrecho()) { MED.auto = 2; MED.tope = 1; M3.ponCalidad(2); talla(); } }
}

// ---- Bucle ----
let antes = 0;
const presentes = () => modo === 'titulo' || modo === 'crear' ? ESC || [] : F && modo !== 'mundo' ? F.units : MUN && MUN.lider ? [MUN.lider, ...MUN.siguen, ...MUN.vecinos, ...MUN.grupos.flatMap(g => g.cuerpos)] : [];
function cuadro(dt, pinta = 1) { // pinta = 0 avanza sin dibujar (lo usan las pruebas)
  const v = /previa|lucha|fin/.test(modo) ? ritmo() : 1; EF.vel = v; for (const f of [...tareas]) if (f(dt * v)) tareas.delete(f);
  if (modo === 'mundo' && MUN) cuadroMundo(dt); if (modo === 'mundo' && MUN) marcasMundo(dt); else if (F && LU && /previa|lucha|fin/.test(modo)) { sigueLucha(dt); marcasLucha(); }
  const vivos = []; for (const u of presentes()) {
    const w = u.v, a = w && w.act; if (!a) continue; a.g.position.set(w.x + w.ox, w.oy || 0, w.y + w.oz); if (!w.fin) vivos.push({ x: a.g.position.x, z: a.g.position.z, h: a.alto });
    if (F && u.buffs && !w.fin) { const sh = F.sum(u, 'sh') > 0, inv = F.sum(u, 'inv') > 0; if (sh !== !!w.bur) EF.burbuja(u, sh); w.inv = inv; const al = inv ? .42 : LU && LU.paso && LU.paso.u === u ? .34 : 1; if (al !== (w.al ?? 1)) { w.al = al; a.u.uAlfa.value = al; } }
  }
  if (pinta) RETRATO.cuadro(dt); M3.cuadro(dt, vivos, v, pinta); OV.limpia(); if ($('velo').hidden) { if (modo === 'mundo' && MUN) rotulosMundo(); else if (F && LU && /previa|lucha/.test(modo)) rotulosLucha(); } OV.numeros(dt * v);
}
function bucle(t) { requestAnimationFrame(bucle); const ms = t - antes; antes = t; if (modo === 'carga' || __aldrun.quieto) return; cuadro(Math.min(.05, Math.max(0, ms / 1000))); mide(ms); }

// ---- Ratón y dedos sobre el mundo ----
const dedos = new Map(); let toque = null, pinza = 0, fichaT = 0;
const enJuego = () => /mundo|previa|lucha/.test(modo) && $('velo').hidden;
function senala(px, py) { // actualiza lo que hay bajo el puntero
  if (modo === 'mundo') { if (MUN) foco = apuntaMundo(px, py); $('cv').style.cursor = foco && foco.t !== 'suelo' ? 'pointer' : ''; return; }
  const u0 = foco && foco.u; apunta(px, py); if (LU && LU.paso && (!foco || foco.u !== LU.paso.u)) LU.paso = null; const u = foco && foco.u; $('cv').style.cursor = LU && LU.hz ? 'crosshair' : u ? 'pointer' : ''; if (u !== u0) { clearTimeout(fichaT); if (!anclaTip) quitaFicha(); if (u && !(LU && LU.hz)) fichaT = setTimeout(() => { if (foco && foco.u === u && !u.dead && enJuego()) { ponFicha(fichaFoco(foco, 'dos veces'), OV.caja(u)); } }, 420); }
}
function ponEntrada() {
  const cv = $('cv'), pos = e => [e.clientX, e.clientY];
  cv.addEventListener('pointerdown', e => {
    if (!enJuego()) return; despiertaSonido(); const [x, y] = pos(e); try { cv.setPointerCapture(e.pointerId); } catch { } dedos.set(e.pointerId, [x, y]); if (dedos.size > 1) { toque = null; pinza = 1; foco = null; clearTimeout(fichaT); quitaFicha(); return; }
    toque = { x, y, px: x, py: y, raton: e.pointerType === 'mouse', b: e.button, mueve: 0, t: performance.now() }; if (!toque.raton) senala(x, y);
  });
  cv.addEventListener('pointermove', e => {
    if (!enJuego()) return; const [x, y] = pos(e); if (dedos.has(e.pointerId) && dedos.size > 1) { const l0 = [...dedos.values()], d0 = Math.hypot(l0[0][0] - l0[1][0], l0[0][1] - l0[1][1]), m0 = [(l0[0][0] + l0[1][0]) / 2, (l0[0][1] + l0[1][1]) / 2]; dedos.set(e.pointerId, [x, y]); const l = [...dedos.values()], d = Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]), m = [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2]; M3.arrastra(...m0, ...m); if (d0 > 20) M3.acerca(d / d0, ...m); mueveCamara(); return; }
    if (dedos.has(e.pointerId)) dedos.set(e.pointerId, [x, y]); if (toque) { if (Math.hypot(x - toque.x, y - toque.y) > (toque.raton ? 6 : 12)) toque.mueve = 1; const apuntando = !toque.raton && LU && LU.hz && modo === 'lucha'; if (toque.mueve && !apuntando && (toque.raton || M3.C.zoom > 1.02)) { M3.arrastra(toque.px, toque.py, x, y); toque.arrastra = 1; foco = null; mueveCamara(); } toque.px = x; toque.py = y; if (toque.arrastra) return; }
    if (e.pointerType === 'mouse' || toque) senala(x, y);
  });
  const suelta = e => {
    const habia = dedos.delete(e.pointerId); if (pinza) { if (!dedos.size) pinza = 0; toque = null; return; } if (!habia || !toque) return; const t = toque; toque = null; if (t.arrastra || e.type === 'pointercancel' || t.b === 2 || !enJuego()) { if (t.b === 2 && !t.arrastra && LU && LU.hz) { LU.hz = null; calcula(); refresca(); } return; }
    const [x, y] = pos(e); clearTimeout(fichaT); quitaFicha(); if (modo === 'mundo') { if (MUN && !ocupado) clicMundo(x, y); } else clicLucha(x, y); if (!t.raton) { if (modo === 'mundo' || !(LU && LU.hz)) foco = null; }
  };
  cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta); cv.addEventListener('pointerleave', () => { if (!dedos.size) { ultPX = -1; foco = null; clearTimeout(fichaT); } });
  cv.addEventListener('wheel', e => { if (!enJuego()) return; e.preventDefault(); M3.acerca(Math.exp(-e.deltaY * .0012), e.clientX, e.clientY); mueveCamara(); }, { passive: false });
  $('pclose').onclick = () => cierra(); $('velo').addEventListener('pointerdown', e => { if (e.target === $('velo') && PN && !P[PN.id].fijo) cierra(); }); document.addEventListener('pointerdown', despiertaSonido, true);
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), q = !$('duda').hidden; despiertaSonido();
    if (q) { if (k === 'escape') $('duda').querySelector('[data-no]').click(); else if (k === 'enter') { e.preventDefault(); $('duda').querySelector('[data-yes]').click(); } return; }
    if (PN) { if (k === 'escape') cierra(); else if (modo === 'mundo' && !P[PN.id].fijo) { const m = MENU.find(m => m[2].toLowerCase() === k); if (m) m[0] === PN.id ? cierra() : abre(m[0]); } else if (PN.id === 'fin' && (k === ' ' || k === 'enter')) { e.preventDefault(); AC.sigue(); } return; }
    if (modo === 'mundo') { const m = MENU.find(m => m[2].toLowerCase() === k), d = { arrowleft: 'oeste', arrowup: 'norte', arrowright: 'este', arrowdown: 'sur' }[k]; if (m) abre(m[0]); else if (d && haySalida(d) && !ocupado) sale(d); }
    else if (modo === 'previa') { if (k === ' ' || k === 'enter') { e.preventDefault(); comienza(); } }
    else if (modo === 'lucha') { const i = TECLAS.indexOf(k); if (k === ' ') { e.preventDefault(); finDeTurno(); } else if (k === 'escape') { if (LU.hz) { LU.hz = null; calcula(); refresca(); } else abre('cfg'); } else if (k === 'a') ponAuto(); else if (i >= 0 && k.length === 1) eligeHechizo(i); }
  });
  addEventListener('resize', () => { talla(); if (modo === 'titulo' || modo === 'crear') reforma(); }); addEventListener('pagehide', () => { if (modo !== 'titulo' && modo !== 'crear') guarda(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { callaSonido(1); if (modo !== 'titulo' && modo !== 'crear') guarda(); } else callaSonido(0); });
}

// ---- Arranque ----
async function empieza() { // entra en el mundo con la partida G
  ocupado = true; await telon(1); $('portada').hidden = $('crear').hidden = true; vacia(); ESC = null; M3.cine.k = 0; nPlano++; modo = 'mundo'; quien = G.party[0]; talla(); ponGraficos(); ajustaSonido(); await llega(null, { sinTelon: 1 }); await telon(0); pideSenda();
}
async function arranca(d) {
  const L = leeLocal(), barra = $('carga').querySelector('i'), di = (k, t) => { barra.style.width = k * 100 + '%'; if (t) $('carga').querySelector('p').textContent = t; }; if (d && d.s) nube.otra = validaPartida(d.s); if (nube.otra && L && L.ts >= nube.otra.ts) nube.otra = null;
  try {
    di(.08); MED.auto = calInicial(); let n = 0; const va = p => p.then(() => di(.1 + .3 * ++n)); for (const w of [700, 800]) document.fonts.load(w + ' 20px "Texto Aldrun"').catch(() => { }); await Promise.all([va(MODELOS.carga('heroes')), va(MODELOS.carga('decorado'))]); di(.75, 'Levantando el campamento…'); await pausa(30);
    M3.inicia($('cv'), L && L.opt.gfx ? L.opt.gfx - 1 : MED.auto); OV.inicia(); talla(); ponEntrada(); await portada(1); EF.inicia(); EF.en = (x, y) => F ? F.at(x, y) : null; di(1); cuadro(.016); await pausa(60); $('carga').classList.add('fuera'); setTimeout(() => $('carga').remove(), 700); antes = performance.now(); requestAnimationFrame(bucle); iniciaNube();
  } catch (e) { console.error(e); di(1, /webgl/i.test(e.message) || !document.createElement('canvas').getContext('webgl2') ? 'Este juego necesita WebGL 2 y tu navegador no lo tiene activado. Prueba con otro navegador o activa la aceleración gráfica.' : 'No se ha podido cargar el juego. Vuelve a abrir la página.'); }
}
const cal = window.claude && window.claude.hot; // al actualizarse la página se conserva la partida
if (cal && cal.snapshot) cal.snapshot(() => ({ s: G })); if (cal && cal.ready) cal.ready(arranca); else arranca(cal && cal.data);
window.__aldrun = { get s() { return { modo, G, F, LU, MUN, ocupado, PN, foco }; }, set G(v) { G = v; }, casilla: (x, y) => M3.pantalla(x, 0, y), empiezaLucha, mobUnit, viaja, entraMazmorra, abre, cierra, eligeHechizo, empieza, guarda, validaPartida, cuadro, partidaNueva, newHero }; // para las pruebas
