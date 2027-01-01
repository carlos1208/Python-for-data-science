// La arena en pantalla: el combate en el coliseo, las repeticiones, la ventana y lo que se comparte con los demás. Las reglas están en arena.js.
// Un combate de arena es uno en compañía (sala.js) para una sola persona: en vez de una mesa lleva una Pista, que vive entera en este aparato. LU.arena lo marca, LU.rep dice si es una repetición y LU.rival, contra quién va.
const CLAVE_PISTA = 'aldrun-pista', CLAVE_LUCHAS = 'aldrun-luchas', OBSTACULOS = [['columna'], ['columna', 'columnaRota'], ['columna'], ['columna'], ['muroRoto', 'columnaRota'], ['columnaRota']]; // lo que se levanta en cada pista, en el orden de PISTAS
const arcon = { lee: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, pon: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { } } }; // lo que dura aunque se cierre el juego: el combate a medias y las últimas grabaciones
const AR = { yo: '', db: null, dueno: 0, est: 'sin', puede: null, fichas: [], mia: null, cruda: null, giro: 0, visto: 0, ova: 0, va: 0, otra: 0, reloj: 0, malos: 0, sube: 0, traidas: new Map(), paq: null, dice: 0, ad: 0 }; // est: sin (aquí no hay datos compartidos) · busca · lista · corta
const yoArena = () => AR.yo || 'yo', tablaArena = () => clasificacion(AR.fichas, yoArena(), arena()), puestoMio = () => tablaArena().findIndex(r => r.mia) + 1, enTabla = id => tablaArena().find(r => r.id === id), signo = n => (n < 0 ? '−' : '+') + Math.abs(n);

// ---- Grabaciones guardadas en este aparato: las mías son «yo/número» y las de quien me ha retado, «quién/número». f: 1 si falta por compartir ----
const grabadas = () => { const l = arcon.lee(CLAVE_LUCHAS); return Array.isArray(l) ? l.filter(q => q && typeof q.k === 'string' && q.o) : []; }, grabada = k => { const q = grabadas().find(q => q.k === k); return q ? leeLucha(q.o) : null; };
function guardaGrabada(k, o, m = {}) { // caben unas cuantas: se va antes lo más viejo de lo que ya está compartido, y lo que ocupaba el mismo hueco
  const l = [{ k, o, ...m }, ...grabadas().filter(q => q.k !== k && !(m.f && q.f === 1 && q.u === m.u))]; while (l.length > ARENA.guarda * 2) { const i = l.map(q => q.f !== 1).lastIndexOf(true); l.splice(i < 0 ? l.length - 1 : i, 1); } arcon.pon(CLAVE_LUCHAS, l);
}

// ---- El combate en el coliseo ----
function escenarioArena(s) { // el público va llenando las gradas según se sube de liga
  mapa = mapaArena(s); M3.C.zoom = 1; M3.C.pa = M3.C.pb = 0; EF.limpia(); M3.mapa(mapa, { region: 5, arena: 1, semilla: s % 9973, obst: OBSTACULOS[s % PISTAS.length], gente: Math.min(1, .4 + ligaDe(arena().p) * .12) });
}
function ponSitios(f, p) { for (const u of f.units) { const c = u.num === undefined ? null : deCasilla(p.slice(u.num * 2, u.num * 2 + 2)); if (c) { u.x = c.x; u.y = c.y; } } }
function lanzaPista(z, rival, { rep = 0, bando: b = 0, L }) { return empiezaLucha([], { r: G.r, sala: 0, dif: 0, duelo: 1, arena: 1, rep, bando: b, rival, vivo: { m: z.m, x: z.x, yo: rep ? 9 : 0, comp: null, n: 0, ver: 0, prisa: 1, nt: -1, t: 0, q: 0, pas: 0, oc: 0, ya: 0, tc: 0, fuera: 0, sitio: [0, 0], gente: z.x.h.map(l => deCarta(l.slice(4))), quien: [], pista: z, L } }); }
async function salidaArena() { // la entrada: de las gradas al tablero. Quien sigue un combate a medias va directo
  const l = LU, V = l.vivo; if (V.x.p && !l.rep) { await telon(0); cartel('Vuelves al combate'); ocupado = false; return arrancaVivo(V.pista.comp); }
  const corta = AR.visto++, k = estrecho() ? 1 : 1.12; l.cine = 1; document.body.classList.add('cine'); enfoca({ a: 0, b: -7.4, z: 1.5 * k, y: 1.7, el: .2, az: .5 }, 0); await telon(0); OLA.value = 1; suena('ovacion');
  cartel(`<small>${PISTAS[V.x.s % PISTAS.length].n}. Ley: ${LEYES[V.m.ley].n.toLowerCase()}</small>${l.rep ? 'Repetición' : escapa(l.rival.n)}`, 'jefe', (corta ? 1500 : 2500) / ritmo()); await enfoca({ a: 0, b: -1.5, z: 1.24 * k, y: .5, el: .42, az: -.16 }, corta ? 1 : 2.1); document.body.classList.remove('cine'); await enfoca(null, corta ? .6 : .9); if (LU !== l) return; l.cine = 0; ocupado = false; if (l.rep) return arrancaVivo(V.pista.comp); colocaVivo(); aConsejo('coloca');
}
const seLlevan = n => /^(Los|Las) /.test(n) ? 'se llevan' : 'se lleva', rivalDe = (id, n, p) => ({ id, n, p, casa: esCasa(id) ? 1 : 0 }), guardaPista = (z, rival, L) => arcon.pon(CLAVE_PISTA, { p: rival.p, l: grabaLucha({ ...L, m: z.m, x: z.x, g: z.comp.guion }) });
async function retar(r, mas = {}) { // mas.camino: el cruce de las tierras lejanas en el que esperaba
  r = comoLlega(r); const a = arena(), listo = () => modo === 'mundo' && !ocupado; if (!r || r.mia || !listo()) return; suena('clic'); if (a.en) return aviso('Antes tienes que acabar el combate que dejaste a medias', 'mal'); if (vencidoHoy(a, r.id)) return aviso('Hoy ya le has ganado. Mañana podrás volver a retarle', 'mal');
  if (!r.casa && !a.pub) { if (!await pregunta('Ponte a la vista', `Para retar a otras personas, ellas también tienen que poder retarte a ti. ${QUE_SE_VE}`, 'De acuerdo', 'Ahora no') || !listo() || G.ar !== a) return; a.pub = 1; guarda(); mandaFicha(); }
  const rival = { ...rivalDe(r.id, r.n, r.p), plaza: PN && PN.id === 'trono', ...mas }, L = { s: a.s + 1, y: yoArena(), r: r.id, t: a.t, n: [nombreGrupo(a), r.n], w: 0, ts: 0 }, { m, x } = retoArena(grupo(), r, { yo: L.y, s: L.s, t: a.t }); return lanzaPista(new Pista({ m, x, guarda: z => guardaPista(z, rival, L) }), rival, { L });
}
function saleArena() { // hasta aquí se podía dar la vuelta sin más; desde ahora el combate cuenta, aunque se cierre el juego
  const V = LU.vivo, a = arena(), s = V.L.s; a.s = Math.max(a.s, s); a.en = s; V.pista.coloca(F.units.filter(mio).map(u => aCasilla(u.x, u.y)).join(''), 1); guarda(); arrancaVivo(V.pista.comp);
}
function pistaPendiente() { const a = arena(), q = a.en && arcon.lee(CLAVE_PISTA), L = q && leeLucha(q.l); return L && L.s === a.en && L.v === reglasArena() ? { L, rival: rivalDe(L.r, L.n[1], entre(aNum(q.p, ARENA.base) | 0, 0, 9999)) } : null; }
const pistaDe = ({ L, rival }) => new Pista({ m: L.m, x: L.x, g: L.g, guarda: z => guardaPista(z, rival, L) });
function siguePista() { if (modo !== 'mundo' || ocupado) return; const q = pistaPendiente(); return q ? lanzaPista(pistaDe(q), q.rival, { L: q.L }) : anulaPista(1); }
function anulaPista(avisa) { if (!G || !G.ar) return; G.ar.en = 0; arcon.pon(CLAVE_PISTA, null); guarda(); if (avisa === 1) { aviso('El combate que dejaste a medias ya no se puede seguir aquí. No pierdes nada'); repintaArena(); } }
function apuntaPista(z, L, rival, gana) { // el combate ha acabado: puntos, historial y grabación. Uno de torneo (lleva favores) solo mueve el torneo
  const a = arena(); if (a.en !== L.s) return null; a.en = 0; arcon.pon(CLAVE_PISTA, null); if (z.m.fav) { const t = vaTorneo(); return t ? { d: 0, va: { w: t.w + (gana ? 1 : 0), q: t.q + (gana ? 0 : 1) }, fin: apuntaTorneo(gana) } : null; } const ts = Date.now(), real = !rival.casa; if (real) a.u = (a.u + 1) % ARENA.guarda; const u = real ? a.u : -1, e = apuntaAtaque(a, rival, gana, { s: L.s, ts, u });
  guardaGrabada('yo/' + L.s, grabaLucha({ ...L, w: gana ? 1 : 0, ts, m: z.m, x: z.x, g: z.comp.guion.slice(0, z.comp.n * 3) }), real ? { u, f: 1 } : {}); return e;
}
function cobraArena(win) {
  if (LU.rep) return null; const V = LU.vivo, a = arena(), foto = () => ({ p: a.p, l: ligaDe(a.p), pos: puestoMio() }), antes = foto(), s = rivalTrono(tablaArena()), era = s && s.id === LU.rival.id ? s : null, rondas = F.round, e = apuntaPista(V.pista, V.L, LU.rival, win); if (!e) return null; if (e.va) return { oro: 0, res: {}, loot: [], filas: [], ...e.fin, fin: !!e.fin, va: e.va }; const hs = heroesDe(V), q = hs.length ? premiaArena(a, win, hs) : { oro: 0, res: {}, loot: [], filas: [], ya: 1 }, cru = win ? ganaCruce(LU.rival.camino) : null, tr = apuntaTrono(era, win, rondas); mandaFicha(); return { ...q, e, tr, cru, antes, ahora: foto() };
}
async function huyeArena() {
  const l = LU, V = l.vivo; if (modo === 'previa' && ocupado) return; if (l.rep || modo === 'previa') { suena('clic'); return dejaArena(); }
  if (!await pregunta('¿Rendirte?', 'El combate cuenta como perdido. Si lo que quieres es seguir en otro momento, cierra el juego sin más: se queda guardado tal como está.', 'Rendirme', 'Seguir luchando')) return; if (LU !== l || !F || F.over || modo !== 'lucha') return; V.rinde = 1; V.pista.abandona(); if (!ocupado) hilo();
}
async function dejaArena() { const l = LU, v = l.rep ? 3 : l.vivo.m.fav ? 4 : 0; l.vivo.fuera = l.ido = 1; l.hilo++; ocupado = true; quitaConsejo(); quitaFicha(); $('cartel').className = ''; await llega(); trasReto(l, v); }
async function trasArena() { const l = LU, v = l.rep ? 3 : l.vivo.m.fav ? 4 : 0; l.vivo.fuera = 1; cierra(1); await llega(); trasReto(l, v); }
const enPuntos = d => Math.abs(d) === 1 ? 'punto' : 'puntos', trasReto = (l, v) => { if (modo === 'mundo' && !PN && !(l.rival && l.rival.camino)) l.rival && l.rival.plaza ? abre('trono') : abre('arena', v); }; // quien retó desde la estatua vuelve a la estatua
const OVACION = { die: 1, revive: .8, cansa: .6, fin: 1 }; function publico(e) { // las gradas responden a lo que pasa en el tablero
  const k = e.t === 'dmg' ? e.crit ? .6 : 0 : e.t === 'die' && !e.u.hero ? .3 : OVACION[e.t] || 0, t = performance.now(); if (!k) return; OLA.value = Math.max(OLA.value, k); if (t - AR.ova > 1300 || k === 1 && t - AR.ova > 500) { AR.ova = t; suena('ovacion', k * .8); }
}
M3.cadaCuadro.push(dt => { if (OLA.value) OLA.value = Math.max(0, OLA.value - dt * .42); });
const retoHtml = () => { const m = LU.vivo.m; return `<span class="gl-reto" data-tip="ley:">${icoLeyS(m.ley)}<div><b>${escapa(LU.rival.n)}</b><small>${LU.rep ? 'Repetición' : m.fav && vaTorneo() ? `Torneo, combate ${luchaTorneo(vaTorneo()) + 1}` : LEYES[m.ley].n}</small></div></span>`; };
async function vuelveArena() { // al entrar en el mundo: el combate que se quedó a medias y lo que hayan hecho los demás
  protege('la arena', ponAlDiaArena); if (!G.ar || !G.ar.en) return; const q = pistaPendiente(); if (!q) return anulaPista(1); if (modo !== 'mundo' || PN || EV.mesa || EV.va) return; if (await pregunta('Tienes un combate a medias', `Dejaste sin acabar el de la arena contra <b>${escapa(q.rival.n)}</b>.`, 'Seguir', 'Ahora no') && !PN) siguePista();
}

// ---- Repeticiones ----
async function verLucha(mia, s, id) { // mia: la que hice yo; si no, la que me hizo id
  const a = arena(), e = (mia ? a.l : a.r).find(e => e.s === s && (mia || e.r === id)); if (!e) return; suena('clic'); let L = grabada((mia ? 'yo' : id) + '/' + s); if (!L && !(mia && esCasa(e.r))) { L = leeLucha(await traeLucha(mia ? AR.yo : id, e.u)); if (L && L.s !== s) L = null; }
  if (!L) return aviso('Esa repetición ya no está guardada', 'mal'); if (L.v !== reglasArena()) return aviso('Se jugó con otra versión del juego y ya no se puede repetir', 'mal'); if (modo !== 'mundo' || ocupado) return; return lanzaPista(new Pista({ m: L.m, x: L.x, g: L.g, rep: 1 }), rivalDe(e.r, e.n, mia ? e.b : e.a), { rep: 1, bando: mia ? 0 : 1, L });
}
AC.repe = (m, s, id) => verLucha(m === 'y', +s, id); AC.otravez = () => { const l = LU, V = l && l.vivo; if (!l || !l.rep || modo !== 'fin') return; suena('clic'); return lanzaPista(new Pista({ m: V.m, x: V.x, g: V.pista.todo, rep: 1 }), l.rival, { rep: 1, bando: l.bando, L: V.L }); };

// ---- La ventana ----
const QUE_SE_VE = 'Los demás verán el nombre de tu grupo, los héroes que lo defienden, tus puntos, tus últimos combates y cuándo jugaste por última vez.';
const sendaCon = h => CLS[h.cls].esp[h.esp || 0], quienVa = r => r.hs.slice(0, Math.min(3, grupo().length, r.hs.length)); // los que saldrían contra el grupo con el que voy ahora
const carasDe = (r, hs) => `<div class="caras">${hs.map((h, i) => `<span class="aro" data-tip="riv:${r.id}:${i}">${RETRATO.cara(h)}</span>`).join('')}</div>`, ligaIco = p => `<span class="lig" style="--c:${LIGAS[ligaDe(p)].c}">${icoUi('liga' + ligaDe(p))}${cifra(p)}</span>`;
TIP.riv = (id, i) => { const r = enTabla(id), h = r && r.hs[i]; if (!h) return ''; const e = sendaCon(h); return `<div class="ficha"><header><div><b>${escapa(h.name)}</b><small>${CLS[h.cls].n} · ${e.n}</small></div></header>${chipRol(e.rol)}<p>${e.d}</p></div>`; };
function ligaHtml(p, sub, de = p) { // emblema, puntos y lo que falta para la siguiente; la barra va desde de
  const l = ligaDe(p), Q = LIGAS[l + 1], base = Math.max(LIGAS[l].p, ARENA.suelo), q = v => Q ? entre((v - base) / (Q.p - base) * 100, 0, 100) : 100;
  return `<div class="tarjeta liga" style="--c:${LIGAS[l].c}"><span class="ran">${icoUi('liga' + l)}</span><div><b>Liga de ${LIGAS[l].n}</b><small>${sub}</small><div class="prog xp"><i style="--a:${ligaDe(de) === l ? q(de) : de < p ? 0 : 100}%;--b:${q(p)}%"></i><span>${Q ? `Faltan ${plural(Q.p - p, 'punto')} para ${Q.n}` : 'No hay liga más alta'}</span></div></div><div class="cod"><small>Puntos</small><b>${cifra(p)}</b></div></div>`;
}
function haceCuanto(t) { const m = Math.max(0, Date.now() - t) / 6e4; return m < 2 ? 'ahora mismo' : m < 60 ? `hace ${m | 0} min` : m < 1440 ? `hace ${m / 60 | 0} h` : m < 2880 ? 'ayer' : `hace ${m / 1440 | 0} días`; }
const enJuegoHtml = (r, a) => { r = comoLlega(r); const n = a.g + a.q < ARENA.nuevas; return `<span class="juego" data-tip="txt:Los puntos que ganas si vences y los que pierdes si no"><b class="si">${signo(puntosAtaque(a.p, r.p, 1, n))}</b><b class="no">${signo(puntosAtaque(a.p, r.p, 0, n))}</b></span>`; }, quienEs = r => r.casa ? 'Rival del juego' : 'Grupo de otra persona';
function bandasArena(st, a) { // lo que está pendiente, por delante de todo
  const q = a.en ? pistaPendiente() : null, P0 = st.premio; if (a.en && !q) a.en = 0;
  return `${q ? `<div class="mesa banda"><span class="ran">${icoUi('turno')}</span><span><b>Combate a medias</b><small>Contra ${escapa(q.rival.n)}</small></span>${boton('Rendirme', 'data-a="rindepista"')}${boton('Seguir', 'data-a="siguepista"', 'oro')}</div>` : ''}${a.pr ? `<div class="mesa banda"><span class="ran">${icoUi('liga' + a.pr.l)}</span><span><b>Premio de ${nombreTemporada(a.pr.t)}</b><small>Llegaste a la liga de ${LIGAS[a.pr.l].n}</small></span>${boton('Recoger', 'data-a="premioarena"', 'oro')}</div>` : P0 ? `<h3>Premio de ${nombreTemporada(P0.t)}</h3>${botinHtml(P0)}` : ''}`;
}
function vRetar(st, a) {
  const n = Math.max(0, ARENA.premios - a.hoy[1]), l = candidatos(tablaArena(), a, AR.giro);
  return `${leyHtml()}<div class="retos">${l.map(r => `<div class="rival ${r.casa ? '' : 'gente'}" style="--c:${LIGAS[ligaDe(r.p)].c}">${carasDe(r, quienVa(r))}<div class="quien"><b>${escapa(r.n)}</b><small>${quienEs(r)}</small></div><div class="datos-a">${ligaIco(r.p)}${enJuegoHtml(r, a)}</div>${boton('Retar', `data-a="retar:${r.id}" ${a.en ? 'disabled' : ''}`, 'oro')}</div>`).join('')}</div>
    <div class="fila sep"><p class="mut">${n ? `Hoy te ${n > 1 ? 'quedan' : 'queda'} ${plural(n, 'combate')} con recompensa.` : 'Los combates con recompensa de hoy ya están cobrados: los siguientes solo mueven puntos.'}${n && !a.hoy[2].length ? ' La primera victoria del día trae un cofre.' : ''}</p>${boton('Otros rivales', 'data-a="otrosrivales"')}</div>
    <div class="dos"><div class="col"><h3>Con quién vas</h3><div class="con"><div class="caras">${grupo().map(h => retratoAro(h, '', `<em>${h.lvl}</em>`)).join('')}</div>${boton('Cambiar el grupo', 'data-a="abre:team"')}</div></div><div class="col"><h3>Cómo funciona</h3><p>Luchas contra el grupo de otra persona aunque no esté conectada: a los suyos los mueve el juego. Todos llevan el mismo nivel y un equipo parecido, así que deciden las clases, las sendas, los talentos y cómo juegues. Lo único que cada cual trae de casa es su armadura de duelo, que se consigue en la Armería.</p></div></div>`;
}
const comoEsta = () => { const n = AR.fichas.length; return AR.est === 'sin' ? sinEntrar() ? 'Aquí solo hay rivales del juego. Para medirte con tus amigos, entra con tu código de invitación desde Ajustes.' : APP.v ? 'Esta versión de prueba se juega sin conexión: aquí están los rivales del juego.' : 'Aquí solo hay rivales del juego. Para medirte con otras personas, cada una tiene que abrir este mismo juego desde Claude con la sesión iniciada.' : AR.est === 'busca' ? 'Buscando grupos de otras personas…' : AR.est === 'corta' ? 'No se han podido leer los grupos de otras personas. Vuelve a abrir el juego para intentarlo otra vez.' : n ? `Hay ${plural(n, 'grupo')} de otras personas; los demás son rivales del juego.` : 'Todavía no hay grupos de otras personas: aparecerán aquí cuando se pongan a la vista en «Defensa».'; };
function vTabla(st, a) { // al tocar una fila se ve quiénes son
  return `<p class="mut">${comoEsta()}</p><ol class="clasi">${tablaArena().map((r, i) => { const ve = !r.mia && st.sel === r.id, ya = vencidoHoy(a, r.id); return `<li class="${r.mia ? 'yo' : r.casa ? '' : 'gente'}"><button data-a="filarena:${r.id}" ${r.mia ? 'disabled' : `aria-expanded="${ve}"`}><u>${i + 1}</u><b>${escapa(r.n)}</b><small>${r.mia ? 'Tú' : r.casa ? '' : 'Otra persona'}</small>${ligaIco(r.p)}</button>${ve ? `<div class="detalle-a">${carasDe(r, r.hs)}<p>${r.casa ? r.lema : `${plural(r.g, 'ataque ganado', 'ataques ganados')} y ${plural(r.dg, 'defensa aguantada', 'defensas aguantadas')}. Última vez, ${haceCuanto(r.ts)}.`}</p>${ya ? '<p class="si">Vencido hoy</p>' : `${enJuegoHtml(r, a)}${boton('Retar', `data-a="retar:${r.id}" ${a.en ? 'disabled' : ''}`, 'oro')}`}</div>` : ''}</li>`; }).join('')}</ol>`;
}
function vDefensa(st, a) {
  const on = new Set(a.d.length ? a.d : G.party), t = a.dg + a.dq; return `<div class="dos"><div class="col"><h3>Nombre del grupo</h3><input id="nomgrupo" maxlength="22" value="${escapa(a.n)}" placeholder="${escapa(nombreGrupo({ n: '' }))}" aria-label="Nombre del grupo" autocomplete="off" spellcheck="false"><h3>Quién defiende</h3><div class="heroes mios">${G.heroes.map((h, i) => `<button data-a="defiende:${i}" class="${on.has(i) ? 'on' : ''}" aria-pressed="${on.has(i)}">${retratoAro(h, '', `<em>${h.lvl}</em>`)}<span>${escapa(h.name)}</span></button>`).join('')}</div><p class="mut">Hasta tres. Cuando alguien te reta, los mueve el juego según su senda y sus talentos.</p></div>
    <div class="col"><h3>Que te puedan retar</h3><div class="ajuste"><div><b>A la vista de los demás</b><small>${QUE_SE_VE}</small></div><button class="inter ${a.pub ? 'on' : ''}" data-a="alavista" role="switch" aria-checked="${!!a.pub}" aria-label="A la vista de los demás" ${AR.est === 'sin' && !a.pub ? 'disabled' : ''}><i></i></button></div><p class="mut">${estadoFicha(a)}</p><h3>Esta temporada</h3><p>${t ? `Tu defensa ha aguantado ${plural(a.dg, 'vez', 'veces')} y ha caído ${plural(a.dq, 'vez', 'veces')}.` : 'Nadie ha retado todavía a tu defensa.'} ${a.g + a.q ? `Atacando llevas ${plural(a.g, 'victoria')} y ${plural(a.q, 'derrota')}.` : ''}</p></div></div>`;
}
const estadoFicha = a => AR.est === 'sin' ? sinEntrar() ? 'Para que tus amigos puedan retarte, entra con tu código de invitación desde Ajustes.' : APP.v ? 'Esta versión de prueba se juega sin conexión: nadie puede retarte todavía.' : 'Para esto hay que abrir el juego desde Claude con la sesión iniciada.' : !a.pub && AR.puede === false && AR.cruda ? 'Tu grupo dejará de verse cuando coincidas con quien creó el juego.' : !a.pub ? 'Mientras no lo actives, nadie puede retarte ni tú a otras personas.' : AR.puede === false ? AR.mia ? 'Tu grupo está a la vista. Como solo tienes permiso para ver el juego, lo nuevo se guarda cuando coincides con quien lo creó.' : 'Solo tienes permiso para ver el juego: tu grupo se guardará en cuanto coincidas con quien lo creó.' : AR.mia ? 'Tu grupo está a la vista y ya se le puede retar.' : 'Guardando tu grupo…';
function vHistorial(st, a) {
  const l = [...a.l.map(e => ({ ...e, m: 1 })), ...a.r.map(e => ({ ...e, m: 0 }))].sort((x, y) => y.t - x.t), hay = new Set(grabadas().map(q => q.k)); if (a.no) { a.no = 0; guarda(); } if (!l.length) return '<p class="lema">Aquí quedarán tus combates y los de quienes te reten, para verlos otra vez cuando quieras.</p>';
  return l.map(e => { const bien = e.m === e.w, n = escapa(e.n), ve = hay.has((e.m ? 'yo' : e.r) + '/' + e.s) || e.u >= 0 && AR.est === 'lista', rev = !e.m && e.w && !vencidoHoy(a, e.r) && enTabla(e.r); return `<div class="mesa lance ${bien ? 'gana' : 'cae'}"><span class="ran">${icoUi(e.m ? 'duelo' : 'escudo')}</span><span><b>${n}</b><small>${e.m ? e.w ? 'Le ganas' : 'Te gana' : e.w ? 'Te retó y venció a tu defensa' : 'Te retó y tu defensa aguantó'}, ${haceCuanto(e.t)}</small></span><em class="${e.d < 0 ? 'no' : 'si'}">${signo(e.d)}</em>${rev ? boton('Revancha', `data-a="retar:${e.r}" ${a.en ? 'disabled' : ''}`, 'oro') : ''}${ve ? `<button class="ver" data-a="repe:${e.m ? 'y' : 'o'}:${e.s}:${e.r}" data-tip="txt:Ver la repetición" aria-label="Ver la repetición">${icoUi('repe')}</button>` : ''}</div>`; }).join('');
}
P.arena = {
  t: 'Arena', alCerrar: () => pideSenda(), h(st) {
    const a = arena(), d = Math.max(1, Math.ceil((finTemporada(a.t) - Date.now()) / 864e5)); st.v = st.v ?? (st.arg === undefined ? vaTorneo() ? 4 : 0 : +st.arg || 0);
    return `${st.v > 3 ? '' : ligaHtml(a.p, `Temporada de ${nombreTemporada(a.t)}, ${d > 1 ? `quedan ${d} días` : 'último día'}. Vas en el puesto ${puestoMio()}`)}${bandasArena(st, a)}${pestanasP(st, [[4, 'Torneo'], [0, 'Retar'], [1, 'Clasificación'], [2, 'Defensa'], [3, `Historial${a.no ? `<i class="num">${a.no}</i>` : ''}`], [5, `Armería${avisoLiza()}`]])}${[vRetar, vTabla, vDefensa, vHistorial, vTorneo, vArmeria][st.v](st, a)}`;
  },
  tras(b, st) {
    const i = b.querySelector('#nomgrupo'), y = b.querySelector('.clasi .yo'); if (st.v !== 1) st.ido = 0; else if (y && !st.ido) { st.ido = 1; y.scrollIntoView({ block: 'center' }); }
    if (i) { i.oninput = () => { arena().n = limpiaGrupo(i.value); }; i.onchange = () => { i.value = arena().n; guarda(); mandaFicha(); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; }
  },
};
function repintaArena() { if (!PN || PN.id !== 'arena' && PN.id !== 'trono') return; const e = document.activeElement; if (e && e.id === 'nomgrupo') return; pintaPanel(); } // mientras se escribe el nombre no se toca el campo
pendiente.arena = () => !!G.ar && !!(G.ar.no || G.ar.pr || G.ar.en);
AC.retar = id => retar(enTabla(id)); AC.otrosrivales = () => { AR.giro++; suena('clic'); pintaPanel(); }; AC.filarena = id => { PN.sel = PN.sel === id ? '' : id; suena('clic'); pintaPanel(); }; AC.siguepista = () => { suena('clic'); return siguePista(); };
AC.rindepista = async () => { const q = pistaPendiente(); if (!q) return anulaPista(1); if (!await pregunta('¿Darlo por perdido?', `El combate contra <b>${escapa(q.rival.n)}</b> contará como derrota.`, 'Rendirme', 'Todavía no') || modo !== 'mundo' || arena().en !== q.L.s) return; const z = pistaDe(q); z.abandona(); const f = z.comp.f.over, e = f && apuntaPista(z, q.L, q.rival, !!f.win); if (!e) return; guarda(); if (e.va) { if (e.fin) PN.fint = e.fin; return AC.tmodo(4); } mandaFicha(); aviso(`${signo(e.d)} ${enPuntos(e.d)}`, e.d < 0 ? 'mal' : 'bien'); repintaArena(); };
AC.premioarena = () => { const q = premioTemporada(arena()); if (!q) return; PN.premio = q; hecho('nivel'); };
AC.defiende = i => { const a = arena(), l = a.d.length ? a.d.slice() : G.party.slice(); i = +i; if (l.includes(i)) { if (l.length < 2) return aviso('Alguien tiene que defender', 'mal'); l.splice(l.indexOf(i), 1); } else if (l.length > 2) return aviso('Como mucho tres: quita antes a alguien', 'mal'); else l.push(i); a.d = l; hecho('elige'); mandaFicha(); };
AC.alavista = () => { const a = arena(); a.pub = a.pub ? 0 : 1; mandaFicha(a.pub ? 1500 : 200); hecho(a.pub ? 'bien' : 'clic'); };
function tronoHtml(p, lu) { // en la ventana del final: lo que cambia en el trono
  const q = p.tr, y = p.ahora.pos === 1 && p.antes.pos > 1; return (y ? '<p class="lema tr-fin"><b class="oro">¡Primer puesto!</b> La estatua de la plaza ahora es la tuya.</p>' : '') + (q && q.lau ? `<div class="mesa gl-cab"><span class="ran">${icoLau()}</span><span><b>Premio del trono</b><small>Has vencido a quien nadie quería retar esta semana.</small></span>${chipLau(q.lau)}</div>` : q && q.cansa ? `<p class="mut lema">También ${/^(Los|Las) /.test(lu.rival.n) ? 'acaban' : 'acaba'} con cansancio: si le retas otra vez antes del lunes, llegará con el ${q.cansa} % de vuestra fuerza.</p>` : '');
}
function finArena(st, tabla) { // la ventana del final
  if (st.arg.lu.vivo.m.fav) return finLidia(st, tabla); const { win, premio: p, lu, rondas } = st.arg, r = escapa(lu.rival.n), mio_ = lu.bando ? 'tu defensa' : 'tu grupo', pie = (x = '') => `<div class="fila fin">${x}${boton(lu.rival && lu.rival.plaza ? 'Volver a la plaza' : 'Volver a la arena', 'data-a="sigue"', 'oro gran')}</div>`; if (lu.rep) return `<p class="lema">${win ? `Gana ${mio_}` : `Gana ${r}`} en la ronda ${rondas}.</p>${tabla}${pie(boton('Verla otra vez', 'data-a="otravez"'))}`;
  if (!p) return `<p class="lema">Este combate ya estaba apuntado.</p>${tabla}${pie()}`; const { antes: x, ahora: y } = p, sube = y.l - x.l, sub = y.pos < x.pos ? `Subes del puesto ${x.pos} al ${y.pos}.` : y.pos > x.pos ? `Bajas del puesto ${x.pos} al ${y.pos}.` : `Sigues en el puesto ${y.pos}.`;
  return `<p class="lema">${win ? `Ganas a ${r}` : `${r} ${seLlevan(lu.rival.n)} el combate`} en la ronda ${rondas}: <b class="${p.e.d < 0 ? 'no' : 'si'}">${signo(p.e.d)} ${enPuntos(p.e.d)}</b></p>${tronoHtml(p, lu)}${cruceHtml(p.cru)}${ligaHtml(y.p, sube > 0 ? `<b class="oro">¡Subes a ${LIGAS[y.l].n}!</b> ${sub}` : sube < 0 ? `Bajas a ${LIGAS[y.l].n}. ${sub}` : sub, x.p)}${p.ya ? '<p class="mut lema">Los combates con recompensa de hoy ya estaban cobrados.</p>' : `${subidasHtml(p)}${botinHtml(p)}`}${tabla}${pie()}`;
}

// ---- Lo que se comparte. Cada cual escribe solo en arena/<su identificador>: su ficha y, debajo, las grabaciones de sus últimos ataques. Los demás lo leen y lo comprueban en su propio aparato ----
const deServidor = s => !(s.metadata && s.metadata.fromCache), mismaFicha = o => o ? JSON.stringify([o.v, o.n, o.h, o.t, o.p, o.g, o.q, o.dg, o.dq, o.s, o.l, okEstatua(o.e), Object.entries(o.c || {}).sort((a, b) => a[0] < b[0] ? -1 : 1)]) : '', negado = e => /invalid_argument|not_granted|not_permitted|revoked|capability/.test(e && e.code || ''), YALEIDAS = new WeakMap();
function iniciaArena(db, user, id) {
  if (AR.db || !ID_ARENA.test(id) || esCasa(id)) return; Object.assign(AR, { yo: id, db, est: 'busca' }); const pide = (f, h) => Promise.resolve().then(f).then(h).catch(() => { }); pide(() => user.can('data.write'), v => { if (AR.puede === null && v === false) AR.puede = false; repintaArena(); }); pide(() => user.isOwner(), v => { AR.dueno = v ? 1 : 0; });
  miraFichas(); setInterval(pulsoRelevo, 1500); protege('el mercado', () => iniciaMercado(db, id));
}
function miraFichas(n = 0) { AR.db.collection('arena').limit(300).onSnapshot(s => { n = 0; protege('la arena', () => llegaArena(s)); }, e => { if (!negado(e) && n < 4) return void setTimeout(() => miraFichas(n + 1), 5000 * (n + 1)); AR.est = negado(e) ? 'sin' : 'corta'; repintaArena(); }); }
function llegaArena(s) { // las fichas de todos cada vez que cambia alguna; solo se vuelven a leer las nuevas
  if (!deServidor(s) && AR.est !== 'lista' && !s.docs.length) return; const l = []; let mia = null, cruda = null; for (const d of s.docs) { let f = YALEIDAS.get(d); if (f === undefined) { try { f = leeFicha(d.id, d.data()); } catch { f = null; } YALEIDAS.set(d, f); } if (d.id === AR.yo) { mia = f; cruda = d.data(); } else if (f) l.push(f); }
  AR.fichas = l; AR.mia = mia; if (deServidor(s)) { AR.cruda = cruda; AR.est = 'lista'; protege('la arena', ponAlDiaArena); } repintaArena(); protege('la estatua', cuidaTrono);
}
async function traeLucha(id, u) { // undefined si ahora no se puede leer; null si no está
  if (!AR.db || !id || !(u >= 0)) return null; try { const s = await AR.db.doc(`arena/${id}/luchas/${u}`).get(); return s.exists ? s.data() : deServidor(s) ? null : undefined; } catch (e) { return negado(e) ? null : undefined; }
}
async function ponAlDiaArena() { // une lo que guardé desde otro aparato, cuenta los retos que me han hecho mientras no estaba y comparte lo nuevo
  if (AR.est !== 'lista' || !G || /titulo|crear|carga/.test(modo)) return; if (AR.va) { AR.otra = 1; return; } AR.va = 1;
  try {
    do {
      AR.otra = 0; const g = G, a = arena(); if (AR.mia) { a.s = Math.max(a.s, AR.mia.s); for (const [k, v] of AR.mia.c) a.c[k] = Math.max(a.c[k] || 0, v); } const l = await cuentaRetos(a, AR.fichas, AR.yo, { trae: async (id, u) => { const o = await traeLucha(id, u); if (o) AR.traidas.set(id + '/' + o.s, o); return o; }, respira: () => pausa(12) }); if (G !== g) continue;
      for (const e of l) { const k = e.r + '/' + e.s, o = AR.traidas.get(k); if (o) guardaGrabada(k, o); } AR.traidas.clear(); if (l.length) { guarda(); const n = l.filter(e => !e.w).length, d = l.reduce((s, e) => s + e.d, 0); aviso(`${l.length > 1 ? `Te han retado ${l.length} veces en la arena y tu defensa ha aguantado ${n}` : `<b>${escapa(l[0].n)}</b> te ha retado en la arena y ${n ? 'tu defensa ha aguantado' : 'ha vencido a tu defensa'}`}: ${signo(d)} ${enPuntos(d)}`, d < 0 ? 'mal' : 'bien'); if (modo === 'mundo') { if (PN) repintaArena(); else refresca(); } }
    } while (AR.otra);
  } catch (e) { anota(e, 'los retos de la arena'); } AR.va = 0; mandaFicha();
}
const enPortada = () => !G || !G.ar || /titulo|crear|carga/.test(modo), dejaPuerta = () => { clearTimeout(AR.reloj); AR.reloj = 0; };
function mandaFicha(ms = 1500) { if (EN || AR.reloj || AR.est !== 'lista' || enPortada()) return; AR.reloj = setTimeout(() => { AR.reloj = 0; subeFicha().catch(e => anota(e, 'la ficha de la arena')); }, ms); } // se juntan los cambios seguidos en una sola escritura
async function subeFicha() { // deja lo guardado como tiene que estar. ult es lo último que compartió esta página: si no ha cambiado no se vuelve a escribir, y así dos pestañas de la misma persona no se pisan sin fin
  if (EN || AR.sube || AR.est !== 'lista' || enPortada()) return; const a = arena(); if (!a.pub) return AR.cruda ? retiraFicha() : ofrece(null); const f0 = a.f.join(), o = fichaArena(a), j = mismaFicha(o), faltan = () => grabadas().filter(q => q.f === 1 && q.u >= 0); if (a.f.join() !== f0) guarda();
  if (j === mismaFicha(AR.cruda)) { AR.ult = j; if (AR.paq) { for (const k of AR.paq.ks) guardaEntregada(k); ofrece(null); repintaArena(); } return; } if (j === AR.ult) return; if (AR.puede === false) { if (AR.paq && AR.paq.j === j) return; const l = faltan(); return ofrece({ f: o, l: l.map(q => [q.u, q.o]) }, j, l.map(q => q.k)); }
  AR.sube = 1; try { // primero las grabaciones y después la ficha que las nombra: así nadie encuentra un combate sin su prueba
    for (const q of faltan()) { await AR.db.doc(`arena/${AR.yo}/luchas/${q.u}`).set(q.o); guardaEntregada(q.k); } await AR.db.doc('arena/' + AR.yo).set(o); AR.puede = true; AR.malos = 0; AR.ult = j; AR.cruda = o; AR.mia = leeFicha(AR.yo, o);
  } catch (e) { if (negado(e)) AR.puede = false; else if (++AR.malos < 6) setTimeout(mandaFicha, 4000 * AR.malos); } AR.sube = 0; repintaArena(); if (!a.pub || AR.puede === false || !AR.malos && mismaFicha(fichaArena(a)) !== j) mandaFicha();
}
const guardaEntregada = k => arcon.pon(CLAVE_LUCHAS, grabadas().map(q => q.k === k ? { ...q, f: 0 } : q));
async function borraDe(id) { const base = 'arena/' + id; await AR.db.doc(base).delete(); const s = await AR.db.collection(base + '/luchas').get(); for (const d of s.docs) await AR.db.doc(`${base}/luchas/${d.id}`).delete(); }
async function retiraFicha() { // quien deja de estar a la vista se lleva todo lo suyo
  if (AR.est !== 'lista' || AR.sube || !AR.cruda) return; dejaPuerta(); AR.ult = ''; arcon.pon(CLAVE_LUCHAS, grabadas().map(q => q.u >= 0 ? { ...q, f: 1 } : q)); if (AR.puede === false) { if (!AR.paq || AR.paq.j !== 'x') ofrece({ x: 1 }, 'x'); return; }
  AR.sube = 1; try { await borraDe(AR.yo); AR.mia = AR.cruda = null; } catch (e) { if (negado(e)) AR.puede = false; else aviso('No se ha podido retirar tu grupo. Inténtalo otra vez cuando tengas conexión', 'mal'); } AR.sube = 0; repintaArena(); if (arena().pub || AR.puede === false) mandaFicha();
}

// ---- Relevo. A quien entra invitado desde fuera la plataforma le deja leer lo de todos, pero no guardar nada. Su página enseña en la sala, a trozos, lo que quiere guardar; la de quien creó el juego lo comprueba y lo deja en su sitio ----
const TROZO = 900, A_LA_VEZ = 3, TRAEN = new Map(), presencia = o => { try { Promise.resolve(EV.api.presence(o)).catch(() => { }); } catch { } }, otrosEnSala = () => EV.api.peers().filter(p => p.kind === 'viewer' && !p.sameTab);
const trocea = q => { const s = btoa(unescape(encodeURIComponent(JSON.stringify(q)))), t = []; for (let i = 0; i < s.length; i += TROZO) t.push(s.slice(i, i + TROZO)); return { c: cifraTexto(s).toString(36), t, k: 0 }; };
function ofrece(q, j = '', ks = []) { // q: { f: ficha, l: [[hueco, grabación]] }, { x: 1 } para retirarlo todo o null si no queda nada por guardar
  if (!q) { AR.paq = null; callaRelevo(); return; } AR.paq = { ...trocea(q), j, ks }; pulsoRelevo();
}
function callaRelevo() { if (AR.dice && EV.api) presencia({ ar: null, me: null }); AR.dice = 0; }
function pulsoRelevo() { // cada segundo y medio. En una mesa se calla: la presencia hace falta entera para el combate
  if (!EV.api || !enSala()) return; const l = otrosEnSala(), q = MR.paq || AR.paq; if (q) { if (EV.mesa || EV.va || !l.some(p => p.presence.ad === 1 && !p.isMe)) callaRelevo(); else { AR.dice = 1; const z = { c: q.c, n: q.t.length, k: q.k, t: q.t.slice(q.k, q.k + A_LA_VEZ) }; presencia(MR.paq ? { me: z, ar: null } : { ar: z, me: null }); q.k = q.k + A_LA_VEZ >= q.t.length ? 0 : q.k + A_LA_VEZ; } }
  if (!AR.dueno || AR.est !== 'lista') return; const hay = l.some(p => !p.isMe) ? 1 : 0; if (hay !== AR.ad) { AR.ad = hay; presencia({ ad: hay || null }); } const mias = EV.api.peers().filter(p => p.isMe && (p.sameTab || p.presence.ad === 1)).sort((a, b) => a.peer < b.peer ? -1 : 1); if (mias[0] && !mias[0].sameTab) return; for (const p of l) if (!p.isMe) for (const c of ['ar', 'me']) if (p.presence[c]) protege('el relevo', () => recoge(p.by, p.presence[c], c));
}
function recoge(id, a, c) { // junta los trozos de una persona y, cuando están todos, los guarda. c: ar, lo de la arena; me, lo del mercado, que lleva más prisa
  if (typeof id !== 'string' || !ID_ARENA.test(id) || esCasa(id) || id === AR.yo || !esTexto(a.c, 8, /^\w+$/) || !esEntero(a.n, 1, 80) || !esEntero(a.k, 0, a.n - 1) || !Array.isArray(a.t) || a.t.length > A_LA_VEZ || !a.t.every(s => esTexto(s, TROZO, /^[\w+/=]+$/))) return; let m = TRAEN.get(c + id); if (!m && TRAEN.size > 120) return;
  if (!m || m.c !== a.c) TRAEN.set(c + id, m = { c: a.c, t: Array(a.n).fill(''), hecho: 0, ult: m ? m.ult : 0 }); a.t.forEach((s, i) => { if (a.k + i < m.t.length) m.t[a.k + i] = s; }); if (m.hecho || m.t.includes('') || Date.now() - m.ult < (c === 'me' ? 500 : 5000)) return; m.hecho = 1; m.ult = Date.now(); const s = m.t.join(''); if (cifraTexto(s).toString(36) !== m.c) return void (m.hecho = 0);
  let q; try { q = JSON.parse(decodeURIComponent(escape(atob(s)))); } catch { return; } (c === 'me' ? guardaPuestoDe : guardaDe)(id, q).catch(e => { if (!negado(e)) m.hecho = 0; });
}
async function guardaDe(id, q) { // se guarda solo lo que se entiende, y nunca algo más viejo que lo que ya había
  if (!q || typeof q !== 'object') return; if (q.x === 1) return borraDe(id); const f = leeFicha(id, q.f), ya = AR.fichas.find(r => r.id === id); if (!f || ya && f.s < ya.s) return; for (const g of (Array.isArray(q.l) ? q.l : []).slice(0, ARENA.guarda)) { const L = Array.isArray(g) && esEntero(g[0], 0, ARENA.guarda - 1) && leeLucha(g[1]); if (L && L.y === id) await AR.db.doc(`arena/${id}/luchas/${g[0]}`).set({ ...grabaLucha(L), v: L.v }); }
  await AR.db.doc('arena/' + id).set({ v: 1, n: f.n, h: f.cartas, t: f.t, p: f.p, g: f.g, q: f.q, dg: f.dg, dq: f.dq, s: f.s, l: f.l.map(e => [e.s, e.r, e.w, e.a, e.b, e.t, e.u]), c: Object.fromEntries(f.c), e: f.e, ts: Math.min(f.ts, Date.now()) });
}
