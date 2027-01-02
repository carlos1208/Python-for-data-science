// Viaje: explorar el mundo. Monta cada mapa, mueve al grupo, a los vecinos y a los monstruos, y pasa de un mapa a otro.
let mapa = new Map(), MUN = null, foco = null; // MUN = lo que hay en el mapa; foco = lo que hay bajo el puntero
const PUESTOS = { portal: ['Portal', 'map'], tienda: ['Mercado', 'tienda'], forja: ['Forja', 'forja'], misiones: ['Misiones', 'quests'], mazmorra: ['Mazmorra', 'dun'], trono: ['Estatua', 'trono'], infierno: ['Infierno', 'infierno'] };
const ABRE = [[1.5, -.3], [1.5, .35], [1.2, -.9], [1.9, 0], [.9, -1.3]]; // dónde se ponen los compañeros al pararse, a los lados de quien guía: el primer sitio libre
const HUECO = [[0, 0], [1.25, .1], [.1, 1.25], [-1.05, .75]]; // sitio de cada monstruo dentro de su grupo

const traePaquete = p => MODELOS.carga(p).catch(e => anota(e, 'la carga de modelos')), LENTOS = new Set();
async function cargaRegion(r, hs = grupo()) { // si algo no llega a tiempo se juega con figuras de repuesto; sigue bajando, pero no se le vuelve a esperar
  const faltan = new Set(paquetesDe(r, hs).filter(p => !LENTOS.has(p))), b = $('telon').querySelector('b'); await ponTestigo('mapa'); const t = setTimeout(() => { b.textContent = `Trayendo a los habitantes de ${REGIONS[r].n}… La primera vez tarda un poco`; }, 5000);
  await Promise.race([Promise.all([...faltan].map(p => traePaquete(p).then(() => faltan.delete(p)))), pausa(30000)]); clearTimeout(t); setTimeout(() => { b.textContent = 'Cargando…'; }, 600);
  for (const p of faltan) { LENTOS.add(p); anota(Error(`El paquete ${p} tarda más de 30 segundos`), 'la carga de modelos'); }
}
function escenario(r, mx, my, sala = 0, m = r) { // terreno y decorado de un mapa o de una sala de la mazmorra m
  const camp = !sala && mx === 1 && my === 1, maz = !sala && mazEn(r, mx, my) !== null, esp = camp ? campamento(r) : maz ? entradaMazmorra(r) : { objs: [], casas: [] };
  mapa = genMap(sala ? 5000 + m * 11 + sala : semillaDe(r, mx, my), camp || maz || !!sala); if (camp) mapa.clear(); if (esp.objs.length) for (const c of tapadas(esp)) mapa.set(K(c.x, c.y), 3);
  M3.C.zoom = 1; M3.C.pa = M3.C.pb = 0; CAM.salta = 1; CAM.quieta = 0; EF.limpia(); M3.mapa(mapa, { region: r, dentro: !!sala, otra: m > 9, semilla: sala ? m * 9 + sala : lejana(mx, my) ? 120 + r * 16 + puestoAnillo(mx, my) : r * 9 + mx * 3 + my + 1, trono: sala === 3, ...esp, salidas: sala ? {} : salidasDe(mx, my) }); return esp;
}
const libre = (x, y) => inGrid(x, y) && !mapa.get(K(x, y)), cercana = (p, vale = () => true) => CELLS.filter(c => libre(c.x, c.y) && vale(c)).sort((a, b) => dist(a, p) - dist(b, p))[0];
function vacia() { sueltaAmigos(); cierraCharla(); quitaYacimientos(); quitaParaje(); for (const a of [...M3.actores]) M3.menos(a); MUN = null; foco = null; OV.borra(); }
const DENTRO = { oeste: [1, -1], este: [-1, 1], norte: [1, 1], sur: [-1, -1] };

async function llega(desde, o = {}) { // si un mapa no se puede montar, se vuelve al campamento
  try { await montaMapa(desde, o); } catch (e) { anota(e, 'el viaje'); if (o.otra) { ocupado = false; await telon(0); return aviso('No se ha podido montar el mapa. Vuelve a abrir la página.', 'mal'); } G.mx = G.my = 1; G.x = 8; G.y = 10; return llega(null, { ...o, otra: 1 }); }
  const r = G.r, id = 'r' + r, camp = esCampamento(); if (camp && !G.visto[id]) { G.visto[id] = 1; guarda(); await dormir(.5); protege('el relato', () => relato(r, 0)); } else guarda(); protege('la estatua', cuidaTrono);
  if (!cuentaCierre() && !sigueCamino(o)) protege('un consejo', () => aConsejo(lejana(G.mx, G.my) && !G.visto.c_lejos ? 'lejos' : tocaReparto() ? 'reparte' : camp ? tocaVocacion() && G.visto.c_camina && G.wins > 0 ? 'vocacion' : 'camina' : tocaVocacion() && G.visto.c_grupos && !G.visto.c_vocacion ? 'vocacion' : tocaClase() ? 'clase' : tocaRango() ? 'rango' : tocaParagon() ? 'paragon' : tocaGemas() ? 'gemas' : !G.visto.c_libro && grupo().some(h => h.lvl >= 8) ? 'libro' : G.visto.c_grupos ? MUN.yac.length ? 'cosecha' : 'grupos' : 'grupos'));
}
function sigueCamino(o) { if (guia === null || o.callado) return false; dormir(.25).then(() => conRed(sigueGuia)); return true; } // iba siguiendo la historia de mapa en mapa
async function montaMapa(desde, { sinTelon } = {}) { // monta el mapa actual de la partida y pone al grupo en él
  ocupado = true; if (!sinTelon) await telon(1); const due = protege('el duelista', rivalAqui); await cargaRegion(G.r, due ? [...grupo(), due.hs[0]] : undefined); vacia(); F = null; M3.rejilla.value = 0; const r = G.r, esp = escenario(r, G.mx, G.my), camp = esCampamento(), rnd = Math.random, nz = nivelZona(r, G.mx, G.my), yac = protege('los yacimientos', ponYacimientos) || [];
  let p = desde ? EXITS[desde] : { x: G.x, y: G.y }; if (!libre(p.x, p.y)) p = cercana({ x: 8, y: 10 }); MUN = { vecinos: [], grupos: [], cosas: [], yac, pelea: null, camino: [], rastro: [], alLlegar: null, t: 0 }; const hs = grupo();
  const cuerpo = (h, i) => { const u = { hero: h, x: p.x, y: p.y }; encarna(u); return u; }; MUN.lider = cuerpo(hs[0]); MUN.siguen = hs.slice(1).map(cuerpo); const [dx, dy] = desde ? DENTRO[desde] : [-1, 1]; for (let i = 40; i >= 0; i--) MUN.rastro.push([p.x - dx * i * .06, p.y - dy * i * .06]); MUN.lider.v.act.rot = MUN.lider.v.act.ang = desde ? Math.atan2(dx, dy) : TOPE;
  for (const o of esp.objs) { const u = { ...o, name: o.k === 'mazmorra' ? SITIOS_MAZ[mazAqui()] : PUESTOS[o.k][0] }; encarna(u, TOPE); MUN.vecinos.push(u); }
  protege('la estatua', ponEstatua); pisaMapa(); protege('los logros', avisaLogros); protege('la historia', () => ponHistoria(p)); protege('el paraje', () => ponParaje(p)); protege('el atril', ponAtril); protege('el campo', ponPoste); protege('un aviso', avisaCro);
  if (!camp) { const n = esMazmorra() ? 1 : (MUN.pelea || MUN.grupos.length ? 2 : 3) + (rnd() < .5), puestos = MUN.grupos.slice(); for (let i = 0; i < n; i++) { const c = CELLS.filter(c => libre(c.x, c.y) && dist(c, p) > 4 && c.x + c.y > 3 && c.x + c.y < 25 && Math.abs(c.x - c.y) < 7 && Object.values(EXITS).every(e => dist(e, c) > 3) && MUN.vecinos.every(v => dist(v, c) > 3) && MUN.cosas.every(z => dist(z, c) > 1) && lejosDeYac(c, 2) && puestos.every(q => dist(q, c) > 4)); if (!c.length) break; const q = c[rnd() * c.length | 0]; puestos.push(q); nuevoGrupo(genGroup(r, nz[0], nz[1], G.party.length, rnd), q); } hayCaza(nz); }
  await M3.listo(); modo = 'mundo'; pintaHud(); ponMusica('mundo', r); if (!sinTelon) await telon(0); ocupado = false; protege('la posada', avisaMesas); const c0 = cercana({ x: p.x + dx * 2, y: p.y + dy * 2 }); if (desde && c0) camina(c0.x, c0.y);
}
function revisteGrupo() { // tras cambiar de equipo o de aspecto, las figuras del mapa se visten igual
  if (!MUN || !MUN.lider) return; for (const u of [MUN.lider, ...MUN.siguen]) { const a = u.v && u.v.act; if (!a || !G.heroes.includes(u.hero)) continue; const L = lookHeroe(u.hero); if (a.look.key === L.key) { a.look.v = L.v; continue; } const { x, y, ox, oz, mas } = u.v, rot = a.rot; u.v.mas = null; desencarna(u); encarna(u, rot); Object.assign(u.v, { x, y, ox, oz, mas }); }
}
function hayCaza([lo, hi]) { // si la historia pide un bicho, en cada mapa hay al menos un grupo que lo lleva
  const q = capAbierto(G.r) && pasoDe(G.r); if (!q || q.t !== 'caza' || esMazmorra() || MUN.grupos.some(cazaAqui)) return; const g = MUN.grupos.find(g => !g.hist); if (!g) return; for (const u of g.cuerpos) desencarna(u); MUN.grupos = MUN.grupos.filter(x => x !== g); const foes = g.foes.slice(); foes[0] = { i: q.i, l: Math.max(lo, Math.min(hi, foes[0].l)) }; nuevoGrupo(foes, g);
}
function nuevoGrupo(foes, c) {
  const g = { foes, x: c.x, y: c.y, t: 3 + Math.random() * 7, nv: foes.reduce((a, f) => a + f.l, 0), cuerpos: [] }; [...foes].sort((a, b) => b.l - a.l).slice(0, 4).forEach((f, i) => { const u = { mob: G.r + '_' + f.i, x: c.x, y: c.y, grupo: g }; encarna(u, Math.random() * 6.3).g.scale.setScalar(.92); [u.v.ox, u.v.oz] = HUECO[i]; g.cuerpos.push(u); }); MUN.grupos.push(g); return g;
}

// ---- Paseo ----
function camina(x, y, alLlegar) { // lleva al líder a esa casilla o a la más cercana a la que se pueda llegar
  const L = MUN.lider, de = MUN.camino[0] || { x: Math.round(L.v.x), y: Math.round(L.v.y) }, m = bfs(de, (a, b) => !libre(a, b)); let n = m.get(K(x, y)); if (!n) { let d = 1e9; for (const q of m.values()) { const e = dist(q, { x, y }) + q.d * .01; if (e < d) { d = e; n = q; } } }
  MUN.camino = MUN.camino.length ? [MUN.camino[0], ...pathTo(n)] : pathTo(n); MUN.alLlegar = alLlegar || null; MUN.meta = n; if (!MUN.camino.length) alPie();
}
function alPie() { const f = MUN.alLlegar; MUN.alLlegar = null; G.x = MUN.lider.x; G.y = MUN.lider.y; if (f) f(); }
async function cambiaMapa(d) { const [a, b, por] = LADOS[d]; G.mx += a; G.my += b; const e = EXITS[por]; G.x = e.x; G.y = e.y; suena('viento', .5); await llega(por); }
async function viaja(r) { if (ocupado) return; cierra(1); suena('portal'); const L = MUN && MUN.lider; if (L) { ocupado = true; protege('un efecto', () => EF.desaparece(L)); await dormir(.35); } G.r = r; G.mx = G.my = 1; G.x = 4; G.y = 5; await llega(); if (MUN) protege('un efecto', () => EF.aparece(MUN.lider)); }
const sale = d => camina(EXITS[d].x, EXITS[d].y, () => cambiaMapa(d));

function cuadroMundo(dt) {
  protege('los amigos', () => cuadroAmigos(dt));
  ascuasSima(dt);
  const L = MUN.lider, v = L.v; let anduvo = 0;
  if (MUN.camino.length && !ocupado) { let q = 0, u = v; for (const c of MUN.camino) { q += Math.hypot(c.x - u.x, c.y - u.y); u = c; } let d = dt * (MUN.vel = Math.min(5, (MUN.vel || 1.2) + dt * 26, .9 + Math.sqrt(q * 40))); while (d > 0 && MUN.camino.length) { const c = MUN.camino[0], dx = c.x - v.x, dy = c.y - v.y, D = Math.hypot(dx, dy); mira_(L, c.x, c.y); if (D <= d) { v.x = c.x; v.y = c.y; L.x = c.x; L.y = c.y; MUN.camino.shift(); } else { v.x += dx / D * d; v.y += dy / D * d; } d -= D; anduvo = 1; } if (!MUN.camino.length) alPie(); if (!MUN) return; }
  if (!anduvo) MUN.vel = 0; v.act.base(anduvo ? 'run' : 'idle'); const R = MUN.rastro, u = R[R.length - 1]; if (!u || Math.hypot(u[0] - v.x, u[1] - v.y) > .05) { R.push([v.x, v.y]); if (R.length > 260) R.shift(); }
  MUN.paro = anduvo ? 0 : (MUN.paro || 0) + dt; MUN.paso = anduvo ? (MUN.paso || 0) + dt : 0; // al pararse, el grupo se abre a los lados de quien lo guía, para que se les vea a todos
  MUN.siguen.forEach((s, i) => { let falta = (i + 1) * 1.45, k = R.length - 1, p = R[k]; while (k > 0 && falta > 0) { const q = R[k - 1], D = Math.hypot(q[0] - p[0], q[1] - p[1]); if (D >= falta) { p = [p[0] + (q[0] - p[0]) * falta / D, p[1] + (q[1] - p[1]) * falta / D]; break; } falta -= D; p = q; k--; } if (MUN.paro > .3) for (const [a, b] of ABRE) { const x = v.x + ((i ? a : -a) + b) * Math.SQRT1_2, y = v.y + (b - (i ? a : -a)) * Math.SQRT1_2, X = Math.round(x), Y = Math.round(y); if (libre(X, Y) && (X !== L.x || Y !== L.y)) { p = [x, y]; break; } } if (s.labor) p = s.labor; const w = s.v, D = Math.hypot(p[0] - w.x, p[1] - w.y); if (D > .02) { mira_(s, p[0], p[1]); const q = Math.min(1, dt * 11, dt * (anduvo ? 5.4 + 5 * Math.min(1, MUN.paso) : 3.6) / D); w.x += (p[0] - w.x) * q; w.y += (p[1] - w.y) * q; } else if (!anduvo && s.labor && MUN.tarea) mira_(s, MUN.tarea.x, MUN.tarea.y); else if (!anduvo && s.abre) mira_(s, w.x + 1, w.y + 1); s.abre = D > .02; s.x = w.x; s.y = w.y; w.act.base(D > .1 ? 'run' : 'idle'); });
  for (const g of MUN.grupos) if (!g.hist && MUN.paro > .8 && dist(g, L) < 4) g.t = Math.min(g.t, .6); // los que han quedado encima del grupo se apartan, que lo tapan
  for (const g of MUN.grupos) if ((g.t -= dt) < 0 && !g.anda) { g.t = 5 + Math.random() * 8; const l = DIRS.map(([a, b]) => ({ x: g.x + a, y: g.y + b })).filter(c => libre(c.x, c.y) && (dist(c, L) > 3 || dist(c, L) > dist(g, L)) && MUN.cosas.every(z => dist(z, c) > 0) && lejosDeYac(c) && c.x + c.y > 3 && c.x + c.y < 25 && Math.abs(c.x - c.y) < 7 && MUN.vecinos.every(q => dist(q, c) > 2) && MUN.grupos.every(q => q === g || dist(q, c) > 3)), c = l[Math.random() * l.length | 0]; if (c) { g.anda = 1; g.x = c.x; g.y = c.y; Promise.all(g.cuerpos.map(u => anda(u, [c], 1.5))).then(() => { g.anda = 0; for (const u of g.cuerpos) { u.x = c.x; u.y = c.y; } }); } }
}
// ---- Qué hay bajo el puntero ----
function cuerpoEn(px, py, l) { let m = null, my = -1; for (const u of l) { if (!u.v || !u.v.act) continue; const [bx, by] = OV.pie(u), [, ty] = OV.copa(u), h = by - ty, w = Math.max(16, h * (u.fino || .4)); if (Math.abs(px - bx) < w && py > ty - 4 && py < by + h * .18 && by > my) { m = u; my = by; } } return m; }
const casillaEn = (px, py) => { const h = M3.suelo3(px, py); return h ? { x: Math.round(h.x), y: Math.round(h.z) } : null; };
function apuntaMundo(px, py) { // la casilla de salida manda sobre el vecino que la tape con el cuerpo
  const f = (MUN.bordes || []).filter(q => Math.hypot(q.x - px, q.y - py) < q.r).sort((p, q) => Math.hypot(p.x - px, p.y - py) - Math.hypot(q.x - px, q.y - py))[0]; if (f) return { t: 'salida', d: f.d };
  const u = cuerpoEn(px, py, [...MUN.vecinos, ...cuerposAmigos(), ...MUN.grupos.flatMap(g => g.cuerpos)]), c = casillaEn(px, py), z = cosaEn(px, py), s = u && u.k && c && Object.keys(EXITS).find(d => haySalida(d) && !dist(c, EXITS[d])); if (z) return { t: 'cosa', z }; if (s) return { t: 'salida', d: s }; if (u) return u.k === 'amigo' ? { t: 'amigo', u } : u.k ? { t: 'vecino', u } : { t: 'grupo', g: u.grupo }; const y = yacEn(px, py); if (y) return { t: 'yac', y }; if (!c) return null;
  for (const d in EXITS) if (haySalida(d) && dist(c, EXITS[d]) <= (inGrid(c.x, c.y) ? 1 : 4)) return { t: 'salida', d }; return inGrid(c.x, c.y) ? { t: 'suelo', ...c } : null;
}
function vaVecino(u) { // se acerca y lo saluda
  const c = u.k === 'trono' ? cercana(MUN.lider.x - MUN.lider.y < 0 ? { x: 6, y: 9 } : { x: 9, y: 6 }) : u.hist || u.k === 'misiones' ? ladoDe(u) : cercana({ x: u.x + .4, y: u.y + .4 }); camina(c.x, c.y, () => { if (!u.v.act) return; mira_(MUN.lider, u.x, u.y); if (u.k === 'trono') return vaAlTrono(); mira_(u, MUN.lider.v.x, MUN.lider.v.y); suena('clic'); if (u.hist || u.k === 'misiones') return conRed(() => hablaCon(u)); u.v.act.una('cheer'); if (u.k === 'duelista') return saludaDuelista(u.sitio); abre(PUESTOS[u.k][1]); });
}
function clicMundo(px, py) {
  const o = apuntaMundo(px, py); if (!o) return; guia = null; if (o.t === 'vecino') vaVecino(o.u); else if (o.t === 'amigo') vaAmigo(o.u); else if (o.t === 'cosa') aCosa(o.z); else if (o.t === 'yac') aYac(o.y);
  else if (o.t === 'grupo') o.g.hist ? vaVecino(MUN.pelea.u) : abre('grupo', o.g); else if (o.t === 'salida') sale(o.d); else { camina(o.x, o.y); MUN.pulso = { x: o.x, y: o.y, t: 0 }; }
}
function marcasMundo(dt) {
  marcasHist(); marcasYac(); marcasAmigos(); const va = ladoMeta(), L = MUN.lider.v; M3.marca(2, L.x, L.y, '#ffd76a', .75, .5); for (const s of MUN.siguen) M3.marca(2, s.v.x, s.v.y, '#8fd0ff', .4, .42);
  for (const d in EXITS) if (haySalida(d)) { const e = EXITS[d], [a, b] = DENTRO[d], on = d === va || foco && foco.t === 'salida' && foco.d === d; M3.marca(3, e.x - a * .3, e.y - b * .3, on ? '#fff3b0' : '#ffc94a', on ? 1 : .75, on ? .95 : .78, Math.atan2(-b, -a)); }
  for (const g of MUN.grupos) { const on = foco && foco.t === 'grupo' && foco.g === g, q = g.cuerpos[0].v; M3.marca(2, q.x + .15, q.y + .35, g.hist || cazaAqui(g) ? '#ffd23f' : on ? '#ff8a5c' : '#ff4f5e', on ? .95 : .38, 1.25, 0, on ? 1 : 0); }
  if (foco && foco.t === 'suelo' && libre(foco.x, foco.y)) M3.marca(0, foco.x, foco.y, '#ffffff', .45); if (MUN.camino.length) for (const c of MUN.camino.slice(0, -1)) M3.marca(4, c.x, c.y, '#fff0b8', .6, .3); if (MUN.camino.length) { const m = MUN.camino[MUN.camino.length - 1]; M3.marca(2, m.x, m.y, '#fff0b8', .9, .4, 0, 1); }
}
let estorbos = [], estorboT = 0; // lo que la interfaz tapa del mapa. Se mide de vez en cuando
function loQueTapa() { const t = performance.now(); if (t - estorboT < 300) return estorbos; estorboT = t; return estorbos = [...['lugar', 'meta', 'mapita', 'tropa', 'corro', 'convite'].map($), document.querySelector('.consejo')].filter(e => e && !e.hidden && e.offsetHeight).map(e => e.getBoundingClientRect()); }
function flechasBorde() { // cada salida lleva siempre su botón: encima de ella si se ve, y si no, en el borde por el que cae. Nunca debajo de la interfaz
  const m = margenes(), va = ladoMeta(), cx = innerWidth / 2, l = 26, t = m[0] + (estrecho() ? 40 : 20), d = innerHeight - Math.max(m[1], $('muelle').offsetHeight) - 42, cy = (t + d) / 2; MUN.bordes = [];
  for (const k in EXITS) {
    if (!haySalida(k)) continue; const e = EXITS[k], [a, b] = DENTRO[k], [x, y] = M3.pantalla(e.x - a * 1.1, .2, e.y - b * 1.1), dentro = x > l && x < innerWidth - l && y > t && y < d, q = dentro ? 1 : Math.min((cx - l) / Math.max(1, Math.abs(x - cx)), (d - cy) / Math.max(1, Math.abs(y - cy))), px = cx + (x - cx) * q; let py = cy + (y - cy) * q;
    for (const c of loQueTapa()) if (px > c.left - 20 && px < c.right + 20 && py > c.top - 38 && py < c.bottom + 24) py = c.top > cy ? c.top - 38 : c.bottom + 24;
    const [i, j] = LADOS[k], z = nivelZona(G.r, G.mx + i, G.my + j); MUN.bordes.push({ d: k, x: px, y: py, r: dentro ? 27 : 33 }); OV.flecha(px, py, dentro ? Math.atan2(...((p, r) => [r[1] - p[1], r[0] - p[0]])(M3.pantalla(e.x, 0, e.y), M3.pantalla(e.x - a, 0, e.y - b))) : Math.atan2(y - cy, x - cx), k === va, foco && foco.t === 'salida' && foco.d === k ? '' : z ? `Nv ${z[0]}–${z[1]}` : 'Aldea');
  }
}
function rotulosMundo() { // nombres de vecinos y nivel de los grupos
  flechasBorde();
  rotulosYac(); rotulosAmigos();
  for (const u of MUN.vecinos) { if (u.k === 'trono') { rotuloTrono(u, foco && foco.u === u); continue; } const [x, y] = OV.copa(u), on = foco && foco.u === u, av = quiereAlgo(u) || u.k === 'misiones' && misiones().some(q => q.done && !q.got); if (!u.hist) OV.ico('comun', INTERFAZ[u.ico || u.k].join('|'), x - 13, y - 44, 26, on ? '#ffd76a' : '#0b0e1a'); OV.texto(u.k === 'misiones' ? 'Olmo' : u.name, x, y - 3, on ? 17 : 15, on ? '#fff3c0' : u.hist ? '#fff3d0' : '#ffe2a0'); if (av) bota(x + (u.hist ? 0 : 24), y - (u.hist ? 21 : 20)); }
  for (const g of MUN.grupos) { const [x, y] = OV.copa(g.cuerpos[0]), on = foco && foco.g === g; OV.texto(g.hist || g.nom || 'Nivel ' + g.nv, x, y, on || g.hist || g.nom ? 17 : 14, g.hist || cazaAqui(g) ? '#ffd23f' : g.nom ? '#ff9a7a' : on ? '#ffd0b0' : '#ffb09a'); } rotulosHist();
  if (foco && foco.t === 'salida') { const [a, b] = LADOS[foco.d], z = nivelZona(G.r, G.mx + a, G.my + b), e = EXITS[foco.d], [x, y] = M3.pantalla(e.x, .9, e.y), cx = Math.max(90, Math.min(OV.W - 90, x)); OV.texto(z ? `Al ${foco.d}: nivel ${z[0]}–${z[1]}` : 'Campamento', cx, Math.max(76, y), 16, '#fff3c0'); }
}
