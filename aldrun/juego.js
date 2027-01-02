// Juego: arranque, bucle, cámara, ratón, dedos y teclado, calidad gráfica, guardado y nube.

// ---- Guardado: en el navegador y, si el juego se abre desde una cuenta, también en ella ----
const nube = { doc: null, lista: 0, ocupada: 0, sucia: 0, no: 0, otra: null }; // no: veces seguidas que se ha negado a guardar (quien está invitado solo para ver no puede); otra: partida de la cuenta más reciente que la del navegador
function guarda() { if (!G || !G.heroes.length) return; const viejo = G.asp.some(Boolean); for (const [k, t] of apuntaAspectos(G)) if (viejo) aviso(`Aspecto nuevo en el vestidor: <b>${PARTES[k].n} ${SETS[t]}</b>`, 'bien'); protege('los logros', avisaLogros); protege('la cumbre', avisaCumbre); G.ts = Date.now(); const json = JSON.stringify(partidaReal()); try { localStorage.setItem(CLAVE, json); } catch { } if (PUENTE) try { PUENTE.guarda(json); } catch { } nube.sucia = 1; subeNube(); }
// Con la partida viaja un parte breve, que solo ve quien juega: los últimos fallos y cómo va el juego en su aparato. Sin él no hay forma de arreglar lo que no sale en las pruebas
const parte = () => JSON.stringify({ fallos: FALLOS.slice(-8), aparato: { ancho: innerWidth, alto: innerHeight, dpr: devicePixelRatio || 1, gpu: MED.gpu, calidad: M3.calidad, ahorro: M3.ahorro, ms: Math.round(MED.ms) }, sitio: G && MUN ? [G.r, G.mx, G.my, modo] : modo, grafica: { caidas: CAIDA.n, sin: CAIDA.sin, ...M3.ren.info.memory } });
async function subeNube() {
  if (!nube.lista || nube.ocupada || !nube.sucia || !G) return; nube.ocupada = 1; nube.sucia = 0;
  try { await nube.doc.set({ json: JSON.stringify(partidaReal()), ts: G.ts, parte: parte() }); nube.no = 0; } catch (e) { if (negado(e) && ++nube.no > 2) nube.lista = 0; } setTimeout(() => { nube.ocupada = 0; subeNube(); }, 4000);
}
const avance = g => losHeroes(g).reduce((s, h) => s + h.lvl, 0), sueltaOtra = () => { if (!nube.otra) return; nube.otra = null; nube.lista = nube.doc ? 1 : 0; nube.sucia = 1; }; // sueltaOtra: quien juega ha elegido la partida de este aparato
async function iniciaNube() {
  if (!window.claude || !claude.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; protege('la arena', () => iniciaArena(db, user, id));
    nube.doc = db.doc('data/users/' + id + '/save'); let s = await nube.doc.get(); const viejo = () => s.metadata && s.metadata.fromCache; if (viejo()) { await pausa(2500); s = await nube.doc.get(); if (viejo()) return; }
    const d = s.exists ? validaPartida(JSON.parse(s.data().json)) : null, loc = leeLocal();
    if (d && (!loc || d.ts > loc.ts || avance(d) > avance(loc))) { nube.otra = d; if (modo === 'titulo') pintaPortada(); else aviso('En tu cuenta hay otra partida más avanzada: la verás en la portada'); return; } // mientras no se elija una de las dos, la de la cuenta no se toca
    nube.lista = 1; if (G) { nube.sucia = 1; subeNube(); }
  } catch { } finally { if (!MR.db) { MR.est = 'sin'; repintaFeria(); } }
}

// ---- Cámara ----
let nPlano = 0;
function enfoca(p, s = 1) { // lleva la cámara a un plano corto { a, b, z, y, el, az }; enfoca(null) la devuelve a su sitio
  const c = M3.cine, id = ++nPlano, de = { ...c }, hasta = p && { a: 0, b: 0, z: 1, y: 0, el: M3.C.el, az: 0, ...p }; if (hasta && de.k < .01) Object.assign(c, hasta);
  return tween(s, e => { if (id !== nPlano) return; if (!hasta) { c.k = de.k * (1 - e); return; } if (de.k >= .01) for (const q in hasta) c[q] = (de[q] ?? M3.C.el) + (hasta[q] - (de[q] ?? M3.C.el)) * e; c.k = de.k + (1 - de.k) * e; });
}
// En combate la cámara encuadra sola a quienes luchan y las casillas que hay que poder tocar; si alguien la mueve a mano, se queda quieta hasta que pulse el botón de centrar
const CAM = { libre: 0, z: 1, a: 0, b: 0, barra: 0, alto: 0, consejo: 0 };
function mideBarra() { // lo que la interfaz ocupa por abajo: la barra (en el móvil crece con los hechizos) y el consejo que lleve encima. Al irse el consejo no se reencuadra, para no mover el tablero bajo el dedo
  const h = $('muelle').offsetHeight, c = document.querySelector('.consejo'), t = h + (c ? c.offsetHeight + 8 : 0); if (h !== CAM.alto || t > CAM.barra) CAM.u = null; CAM.alto = h; CAM.barra = t; CAM.consejo = !!c; document.documentElement.style.setProperty('--barra', h + 'px');
}
function sigueLucha(dt) {
  if (CAM.libre || M3.cine.k > .01) return; const C = M3.C;
  if (!miTurno() || CAM.u !== F.cur) { // el encuadre no cambia mientras se piensa la jugada
    CAM.u = miTurno() ? F.cur : null; let pts = []; const mete = (v, ...k) => pts.push([(v.x - v.y) * Math.SQRT1_2, (v.x + v.y - 14) * Math.SQRT1_2, ...k]), m = margenes(), [l, ar, ab, tope] = estrecho() ? [4, 14, 6, 2.3] : bajo() ? [16, 6, 2, 2.2] : [235, 30, 14, 1.5];
    const quien = F.cur || LU.u, cerca = quien && modo === 'lucha' && !bajo() && innerWidth < 860 ? CAM.u ? [7, 4] : [6, 3] : null; // en el móvil, quien actúa, los rivales que tiene a tiro y los suyos más próximos; lo demás se ve arrastrando
    const riv = cerca ? F.units.filter(u => !u.dead && u.v && ene(u) !== ene(quien) && !oculto(u)).sort((a, b) => dist(a, quien) - dist(b, quien)) : [], pocos = riv.filter((u, i) => i < 2 || dist(u, quien) <= cerca[0]).length; // siempre se ve a alguien a quien pegar
    const caja = [l, m[0] + ar, innerWidth - l, innerHeight - Math.max(m[1], estrecho() || bajo() || CAM.consejo ? CAM.barra : 0) - ab]; let plano = null; do { pts = [];
    for (const u of F.units) if (!u.dead && u.v && u.v.act && !oculto(u) && (!cerca || riv.includes(u) || ene(u) === ene(quien) && dist(u, quien) <= cerca[1])) mete(u.v, ...u === quien ? [1.7, 3.3, 1.3] : [1.1, 2.8, .8]); for (const c of modo === 'previa' ? F.starts[bando()] : CAM.u ? F.reach(CAM.u).values() : []) mete(c, .9, .9, .8); if (!pts.length) return;
    plano = M3.encaja(pts, caja, tope); } while (plano.z < 1.22 && riv.length > pocos && riv.pop()); // si caben todos sin que la vista se quede pequeña, mejor que se vean todos
    Object.assign(CAM, plano);
  }
  const k = 1 - Math.exp(-dt * 2.4); C.zoom += (CAM.z - C.zoom) * k; C.pa += (CAM.a - C.pa) * k; C.pb += (CAM.b - (C.fb || 0) / C.zoom - C.pb) * k;
}
// En el mapa la cámara va cerca del grupo y lo sigue. Si alguien la mueve a mano se queda donde la ponga hasta que el grupo eche a andar, y el acercamiento que elija se respeta
const cercania = () => G && G.opt.lejos ? 1 : estrecho() ? 1.8 : bajo() ? 1.65 : 1.3;
function sigueMundo(dt) {
  const C = M3.C, L = MUN.lider && MUN.lider.v; if (!L) return; C.baja = G.opt.lejos ? 0 : .13 * (1 - C.alza / ALZAS[0]); const z = CAM.zm || cercania(); if (MUN.camino.length) CAM.quieta = 0; if (CAM.quieta) return;
  const a = (L.x - L.y) * Math.SQRT1_2, b = (L.x + L.y - 14) * Math.SQRT1_2 - .5, k = CAM.salta ? 1 : 1 - Math.exp(-dt * 3.2); CAM.salta = 0; C.zoom += (z - C.zoom) * k; C.pa += (a - C.pa) * k; C.pb += (b - (C.fb || 0) / C.zoom - C.pb) * k; if (k === 1) M3.aplica();
}
const mueveCamara = () => { if (modo === 'mundo') { CAM.quieta = 1; CAM.zm = M3.C.zoom; return; } if (F && modo !== 'mundo' && !CAM.libre) { CAM.libre = 1; const b = $('bcam'); if (b) b.hidden = false; } };
AC.camara = () => { CAM.libre = 0; CAM.u = null; $('bcam').hidden = true; suena('clic'); };
const margenes = () => modo === 'titulo' || modo === 'carga' ? [0, 0] : modo === 'crear' ? [0, estrecho() ? innerHeight * .6 : bajo() ? 130 : 0] : estrecho() ? [92, 196] : bajo() ? [36, 88] : [56, 126];
const ALZAS = [.3, .16, 0]; // altura de la cámara en el mapa y en combate, la que se elige en Ajustes: desde arriba las casillas y las salidas se tocan mejor. La portada y la creación tienen la suya
function talla() { M3.C.alza = G && /mundo|previa|lucha|fin/.test(modo) ? ALZAS[G.opt.cam || 0] : 0; M3.tamano(innerWidth, innerHeight, margenes()); OV.tamano(innerWidth, innerHeight); }

// ---- Calidad: automática según lo que tarde cada cuadro, o la que elija quien juega ----
const MED = { n: 0, t: 0, malos: 0, ms: 0, gpu: '' };
function calInicial() { // sin tarjeta gráfica, lo más ligero; en lo demás se empieza por la mitad y se mide
  try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = MED.gpu = String((x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '') || ''); g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n) ? 0 : 1; } catch { return 1; }
}
function ponGraficos() { const c = G.opt.gfx ? G.opt.gfx - 1 : MED.auto ?? calInicial(); MED.n = MED.t = MED.malos = 0; if (c !== M3.calidad) { if (c > M3.calidad) ponTestigo('ajuste'); M3.ponCalidad(c); talla(); } }
function mide(ms) { // cada 70 cuadros, o cada 2,5 segundos si van lentos. Dos medidas malas seguidas bajan un escalón: primero la calidad y al final la resolución
  if (document.hidden || ms > 400 && !MED.lentos++) return; if (ms <= 400) MED.lentos = 0; MED.t += Math.min(ms, 2000); if (++MED.n < 4 || MED.n < 70 && MED.t < 2500) return; const m = MED.ms = MED.t / MED.n, c = M3.calidad; MED.n = MED.t = 0; if (G && G.opt.gfx) { MED.malos = m > 50 ? MED.malos + 1 : 0; if (MED.malos > 1 && M3.ahorro > .75) { MED.malos = 0; M3.ahorra(M3.ahorro > .9 ? .85 : .7); } return; } // si los ha elegido quien juega se respetan, pero a menos de 20 cuadros por segundo se afloja la resolución
  if (m > 38) { // algunos móviles van fijos a 30 cuadros por segundo para ahorrar batería: eso no es ir mal
    if (++MED.malos < 2) return; MED.malos = 0; MED.tope = 1; if (c) { MED.auto = c - 1; M3.ponCalidad(c - 1); talla(); } else if (M3.ahorro > .6) M3.ahorra(M3.ahorro > .8 ? .75 : .55);
  } else { MED.malos = 0; if (m < 17.6 && c === 1 && !MED.tope && !estrecho() && !bajo()) { MED.auto = 2; MED.tope = 1; M3.ponCalidad(2); talla(); } }
}

// ---- Cuando el móvil retira la gráfica ----
// Pasa al volver de segundo plano, y también si le falta memoria. Sin esto el mundo se queda congelado o en negro mientras lo demás sigue, y nadie sabe por qué
const CAIDA = { n: 0, sin: 0, baja: 0 }; // veces que ha pasado; si ahora mismo no hay; y si ha sido con el juego a la vista, que es cuando conviene bajar la calidad
async function seCae(e) {
  e.preventDefault(); const id = ++CAIDA.n; CAIDA.sin = 1; if (!document.hidden) { CAIDA.baja = 1; ponTestigo('caida'); anota(Error('El móvil ha retirado la gráfica'), 'los gráficos'); if (G && modo !== 'titulo' && modo !== 'crear') guarda(); }
  const sigue = () => CAIDA.n === id && CAIDA.sin; while (document.hidden && sigue()) await pausa(300); await pausa(400); if (!sigue()) return; $('caida').innerHTML = '<b>Un momento…</b><p>El móvil ha parado los gráficos. Los estoy volviendo a encender.</p>'; $('caida').hidden = false;
  for (let i = 0; i < 12 && sigue(); i++) await pausa(250); if (sigue()) otroLienzo();
}
function otroLienzo() { // no ha vuelto sola: se empieza en un lienzo nuevo
  const v = $('cv'), n = v.cloneNode(); v.replaceWith(n); ponLienzo(n);
  try { M3.rehace(n); if (M3.ren.getContext().isContextLost()) throw Error('Tampoco hay gráfica en un lienzo nuevo'); vuelveGrafica(); } catch (e) { anota(e, 'los gráficos'); if (G) guarda(); $('caida').innerHTML = `<b>El móvil no deja encender los gráficos</b><p>Tu partida está guardada. Cierra el juego del todo y vuelve a abrirlo. Si se repite, entra en modo seguro desde la portada.</p>${boton('Volver a abrir', 'data-a="reabre"', 'oro')}`; $('caida').hidden = false; }
}
AC.reabre = () => location.reload();
function vuelveGrafica() {
  CAIDA.sin = 0; $('caida').hidden = true; CAM.u = null; if (!CAIDA.baja) return talla(); CAIDA.baja = 0; const c = M3.calidad;
  if (!c) M3.ahorra(Math.max(.55, M3.ahorro - .2)); else if (G) { G.opt.gfx = c; ponGraficos(); } else { MED.auto = c - 1; MED.tope = 1; M3.ponCalidad(c - 1); talla(); }
  if (G) { guarda(); aviso(c ? 'El móvil había parado los gráficos. Los he bajado un punto para que no se repita: están en Ajustes' : 'El móvil había parado los gráficos. Ya están de vuelta'); }
}

// ---- Bucle ----
let antes = 0;
const presentes = () => modo === 'titulo' || modo === 'crear' ? ESC || [] : F && modo !== 'mundo' ? F.units : MUN && MUN.lider ? [MUN.lider, ...MUN.siguen, ...MUN.vecinos, ...cuerposAmigos(), ...MUN.grupos.flatMap(g => g.cuerpos)] : [];
function avanza(dt, v) { // adelanta el juego un paso corto, sin dibujar
  for (const f of [...tareas]) { let fin = 1; try { fin = f(dt * v); } catch (e) { anota(e, 'una animación'); } if (fin) tareas.delete(f); }
  if (modo === 'mundo' && MUN) cuadroMundo(dt); vigila(dt);
}
function cuadro(dt, pinta = 1) { // pinta = 0 avanza sin dibujar (lo usan las pruebas). Cada parte va por su cuenta: si una falla, las demás siguen
  const v = /previa|lucha|fin/.test(modo) ? ritmo() : 1, vivos = []; EF.vel = v; for (let q = dt; q > 0; q -= .05) protege('el paso del juego', () => avanza(Math.min(.05, q), v)); // un cuadro largo se reparte: en un aparato lento se ve a saltos, pero no a cámara lenta
  protege('las marcas', () => { M3.C.sigue = modo === 'mundo' ? 1 : 0; if (modo !== 'mundo') M3.C.baja = .04; if (modo === 'mundo' && MUN) { sigueMundo(dt); marcasMundo(dt); } else if (F && LU && /previa|lucha|fin/.test(modo)) { sigueLucha(dt); marcasLucha(); } }); protege('las figuras', () => coloca(vivos, dt * v));
  if (pinta) protege('los retratos', () => RETRATO.cuadro(dt)); protege('el dibujo', () => M3.cuadro(dt, vivos, v, pinta));
  protege('los rótulos', () => { OV.limpia(); if ($('velo').hidden && !CH) { if (modo === 'mundo' && MUN) rotulosMundo(); else if (F && LU && /previa|lucha/.test(modo)) rotulosLucha(); } OV.numeros(dt * v); });
}
function coloca(vivos, dt = 0) { // lleva cada figura a su sitio
  for (const u of presentes()) {
    const w = u.v, a = w && w.act; if (!a) { if (w && w.mas) quitaMascota(u, 1); continue; } const oc = !!(F && u.buffs) && oculto(u); a.g.visible = !oc; a.g.position.set(w.x + w.ox, w.oy || 0, w.y + w.oz); if (!w.fin && !oc) vivos.push({ x: a.g.position.x, z: a.g.position.z, h: a.alto });
    if (F && u.buffs && !w.fin) { const sh = F.sum(u, 'sh') > 0, inv = F.sum(u, 'inv') > 0; if (sh !== !!w.bur) EF.burbuja(u, sh); w.inv = inv; const al = inv ? .42 : LU && LU.paso && LU.paso.u === u ? .34 : 1; if (al !== (w.al ?? 1)) { w.al = al; a.u.uAlfa.value = al; } }
    if (u.hero && !u.k && !u.owner && modo !== 'titulo' && modo !== 'crear') protege('una mascota', () => cuidaMascota(u, dt));
  }
}
function bucle(t) { requestAnimationFrame(bucle); const ms = t - antes; antes = t; if (modo === 'carga' || __aldrun.quieto || M3.prepara || CINE) return; miraTestigo(); protege('la medida', () => mide(ms)); cuadro(Math.min(.3, Math.max(0, ms / 1000))); } // primero se mide: cambiar de calidad borra el lienzo y, al revés, ese cuadro saldría en negro

// ---- Ratón y dedos sobre el mundo ----
const dedos = new Map(); let toque = null, pinza = 0, fichaT = 0;
const enJuego = () => /mundo|previa|lucha/.test(modo) && $('velo').hidden && !CH;
function senala(px, py) { // actualiza lo que hay bajo el puntero
  if (modo === 'mundo') { if (MUN) foco = apuntaMundo(px, py); $('cv').style.cursor = foco && foco.t !== 'suelo' ? 'pointer' : ''; return; }
  const u0 = foco && foco.u; apunta(px, py); if (LU && LU.paso && (!foco || foco.u !== LU.paso.u)) LU.paso = null; const u = foco && foco.u; $('cv').style.cursor = LU && LU.hz ? 'crosshair' : u ? 'pointer' : ''; if (u !== u0) { clearTimeout(fichaT); if (!anclaTip) quitaFicha(); if (u && !(LU && LU.hz)) fichaT = setTimeout(() => { if (foco && foco.u === u && !u.dead && enJuego()) { ponFicha(fichaFoco(foco, 'dos veces'), OV.caja(u)); } }, 420); }
}
function ponLienzo(cv) { // lo que se oye en el lienzo del mundo
  const pos = e => [e.clientX, e.clientY]; cv.addEventListener('webglcontextlost', seCae); cv.addEventListener('webglcontextrestored', () => { protege('los gráficos', () => M3.rehace()); vuelveGrafica(); });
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
    const [x, y] = pos(e); clearTimeout(fichaT); quitaFicha(); conRed(() => { if (modo === 'mundo') { if (MUN && !ocupado) clicMundo(x, y); } else clicLucha(x, y); }); if (!t.raton) { if (modo === 'mundo' || !(LU && LU.hz)) foco = null; }
  };
  cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta); cv.addEventListener('pointerleave', () => { if (!dedos.size) { ultPX = -1; foco = null; clearTimeout(fichaT); } });
  cv.addEventListener('wheel', e => { if (!enJuego()) return; e.preventDefault(); M3.acerca(Math.exp(-e.deltaY * .0012), e.clientX, e.clientY); mueveCamara(); }, { passive: false });
}
function ponEntrada() {
  ponLienzo($('cv'));
  $('pclose').onclick = () => cierra(); $('velo').addEventListener('pointerdown', e => { if (e.target === $('velo') && PN && !P[PN.id].fijo) cierra(); }); document.addEventListener('pointerdown', despiertaSonido, true);
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), q = !$('duda').hidden; if (CINE) { if (/^(escape|enter| )$/.test(k)) { e.preventDefault(); CINE.salta(); } return; } despiertaSonido();
    if (q) { if (k === 'escape') $('duda').querySelector('[data-no]').click(); else if (k === 'enter') { e.preventDefault(); $('duda').querySelector('[data-yes]').click(); } return; }
    if (CH && !PN) { e.preventDefault(); return teclaCharla(k); }
    if (PN) { if (k === 'escape') cierra(); else if ((modo === 'mundo' || enCampo()) && !P[PN.id].fijo) { const m = (enCampo() ? MENU_E : MENU).find(m => m[2].toLowerCase() === k); if (m) m[0] === PN.id ? cierra() : abre(m[0]); } else if (PN.id === 'fin' && (k === ' ' || k === 'enter')) { e.preventDefault(); AC.sigue(); } return; }
    if (modo === 'mundo') { const m = MENU.find(m => m[2].toLowerCase() === k), d = { arrowleft: 'oeste', arrowup: 'norte', arrowright: 'este', arrowdown: 'sur' }[k]; if (m) abre(m[0]); else if (d && haySalida(d) && !ocupado) sale(d); }
    else if (modo === 'previa') { const m = enCampo() && MENU_E.find(m => m[2] && m[2].toLowerCase() === k); if (m) abre(m[0]); else if (k === ' ' || k === 'enter') { e.preventDefault(); comienza(); } }
    else if (modo === 'lucha') { const i = LU && LU.u ? LU.u.spells.findIndex((s, i) => teclaDe(LU.u, i) === k) : -1; if (k === ' ') { e.preventDefault(); finDeTurno(); } else if (k === 'escape') { if (LU.hz) { LU.hz = null; calcula(); refresca(); } else abre('cfg'); } else if (k === 'a') ponAuto(); else if (k === 'g') AC.gran(); else if (i >= 0) eligeHechizo(i); }
  });
  new ResizeObserver(mideBarra).observe($('muelle'));
  addEventListener('resize', () => { talla(); CAM.u = null; if (modo === 'titulo' || modo === 'crear') reforma(); }); addEventListener('pagehide', () => { quitaTestigo(); if (modo !== 'titulo' && modo !== 'crear') guarda(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { quitaTestigo(); callaSonido(1); if (modo !== 'titulo' && modo !== 'crear') guarda(); } else if (!CINE) callaSonido(0); });
}

// ---- Arranque ----
async function empieza() { // entra en el mundo con la partida G
  ocupado = true; await telon(1); trasCierre(); $('portada').hidden = $('crear').hidden = true; vacia(); ESC = null; M3.cine.k = 0; nPlano++; modo = 'mundo'; quien = G.party[0]; talla(); ponGraficos(); ajustaSonido(); await llega(null, { sinTelon: 1 }); await telon(0); pideSenda(); entraEnLinea(); vuelveMesa(); vuelveArena();
}
async function arranca(d) {
  const L = leeLocal(), barra = $('carga').querySelector('i'), di = (k, t) => { barra.style.width = k * 100 + '%'; if (t) $('carga').querySelector('p').textContent = t; }; if (d && d.s) nube.otra = validaPartida(d.s); if (nube.otra && L && L.ts >= nube.otra.ts) nube.otra = null;
  const lento = setTimeout(() => di(.1, 'Tarda más de lo normal. Comprueba la conexión y espera un poco…'), 20000);
  try {
    di(.08); MED.auto = calInicial(); if (await leeTestigo()) { MED.auto = 0; MED.tope = 1; } const flojo = MED.tope; let n = 0; const va = p => p.then(() => di(.1 + .3 * ++n)); for (const w of [700, 800]) document.fonts.load(w + ' 20px "Texto Aldrun"').catch(() => { }); await Promise.all([va(MODELOS.carga('heroes')), va(MODELOS.carga('decorado'))]); clearTimeout(lento); di(.75, 'Levantando el campamento…'); await pausa(30);
    M3.inicia($('cv'), L && L.opt.gfx && !flojo ? L.opt.gfx - 1 : MED.auto); await ponTestigo('portada'); OV.inicia(); talla(); ponEntrada(); await portada(1); await M3.listo(); EF.inicia(); EF.en = (x, y) => F ? F.at(x, y) : null; di(1); cuadro(.016); await pausa(60); $('carga').classList.add('fuera'); setTimeout(() => $('carga').remove(), 700); antes = performance.now(); requestAnimationFrame(bucle); iniciaNube(); iniciaSala();
  } catch (e) { clearTimeout(lento); console.error(e); di(1, /webgl/i.test(e.message) || !document.createElement('canvas').getContext('webgl2') ? 'Este juego necesita WebGL 2 y tu navegador no lo tiene activado. Prueba con otro navegador o activa la aceleración gráfica.' : 'No se ha podido cargar el juego. Vuelve a abrir la página.'); }
}
const cal = window.claude && window.claude.hot; // al actualizarse la página se conserva la partida
if (cal && cal.snapshot) cal.snapshot(() => ({ s: G })); if (cal && cal.ready) cal.ready(arranca); else arranca(cal && cal.data);
window.__aldrun = { get s() { return { modo: $('carga') ? 'carga' : modo, G, F, LU, MUN, ocupado, PN, foco }; }, set G(v) { G = v; }, casilla: (x, y) => M3.pantalla(x, 0, y), empiezaLucha, mobUnit, viaja, entraMazmorra, abre, cierra, eligeHechizo, empieza, guarda, validaPartida, cuadro, partidaNueva, newHero }; // para las pruebas
