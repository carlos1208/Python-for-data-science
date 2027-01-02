// La historia en el mapa: quién aparece y dónde, qué se puede coger, adónde hay que ir, y la ventana con los capítulos y los logros.
let guia = null; // región a cuyo objetivo se va andando solo, de mapa en mapa, o { en: [x, y] }, el mapa de esta al que se va
const LIMPIO = c => c.x + c.y > 4 && c.x + c.y < 24 && Math.abs(c.x - c.y) < 7 && Object.values(EXITS).every(e => dist(e, c) > 2);
const capActual = () => capAbierto(G.r) && !capHecho(G.r) ? G.r : CAPITULOS.findIndex((_, r) => capAbierto(r) && !capHecho(r)); // el de la región en la que se está o, si ya está cerrado, el primero que quede
function aquiVa() { const o = capAbierto(G.r) && objetivo(G.r); return o && o.en && o.en[0] === G.mx && o.en[1] === G.my ? o : null; } // lo que la historia pide en este mapa

// ---- Montar y rehacer ----
function ponHistoria(p) { // coloca lo que falte y retira a quien ya no toca; p: por dónde entra el grupo. Se puede llamar otra vez cuando la historia avanza
  const r = G.r, o = aquiVa(), s = o && o.p, q = capAbierto(r) ? pasoDe(r) : null, lejos = c => dist(c, p) > 2 && MUN.vecinos.every(v => dist(v, c) > 2);
  if (esCampamento()) {
    const fuera = q && q.t === 'vence' ? q.con : '', van = new Set([vecinoDe(r)]); if (s && s.t === 'habla') van.add(s.con); if (s && s.todos) CAPITULOS.forEach((c, i) => i < 9 && van.add(c.q)); van.delete(null); van.delete('olmo'); van.delete(fuera);
    MUN.vecinos = MUN.vecinos.filter(v => { const id = idDe(v); if (id !== fuera || !id) return true; if (v.hist) mapa.delete(K(v.x, v.y)); protege('un efecto', () => EF.desaparece(v)); desencarna(v); return false; });
    for (const id of van) if (!MUN.vecinos.some(v => idDe(v) === id)) { const c = cercana(s && s.todos ? { x: 8, y: 9 } : { x: 10, y: 6 }, lejos); if (c) { mapa.set(K(c.x, c.y), 3); ponVecino(id, c); } }
  } else if (s && s.t === 'busca' && !MUN.cosas.length) {
    const R = rng32(semillaDe(r, G.mx, G.my) + 7), l = CELLS.filter(c => libre(c.x, c.y) && LIMPIO(c)), van = []; s.d.forEach((_, i) => { const m = l.filter(c => van.every(v => dist(v, c) > 4)), c = (m.length ? m : l)[R() * (m.length || l.length) | 0]; van.push(c); if (!(hist().n[r] >> i & 1)) MUN.cosas.push({ cosa: s.cosa, i, x: c.x, y: c.y }); });
  } else if (s && s.t === 'vence' && !MUN.vecinos.some(v => v.hist)) {
    const c = cercana({ x: 7, y: 6 }, c => LIMPIO(c) && dist(c, p) > 3) || cercana({ x: 7, y: 7 }), u = ponVecino(s.con, c); if (ganada(r)) return;
    const sem = semillaDe(r, G.mx, G.my) + G.wins * 13, h = luchaHist(r, grupo().length, rng32(sem)); MUN.pelea = { r, sem, u }; if (h.L.duelo) return; const e = cercana({ x: c.x + 2, y: c.y - 2 }, q => LIMPIO(q) && dist(q, c) > 2 && dist(q, c) < 5) || c, g = nuevoGrupo([], e); g.t = 1e9; g.hist = h.L.n;
    [...h.foes].sort((a, b) => (b.clave || 0) - (a.clave || 0)).slice(0, 4).forEach((f, i) => { const m = { mob: f.mob, x: e.x, y: e.y, grupo: g }; encarna(m, TOPE + 1).g.scale.setScalar(f.clave ? f.s * .8 : .85); [m.v.ox, m.v.oz] = HUECO[i]; g.cuerpos.push(m); }); mira_(u, e.x, e.y);
  }
}
const ladoDe = u => { const l = [[1, -1], [-1, 1], [1, 0], [0, 1]].map(([a, b], i) => ({ x: u.x + a, y: u.y + b, k: i > 1 })).filter(c => libre(c.x, c.y)); const g = MUN.grupos.find(g => g.hist), d = c => g ? -dist(c, g) : dist(c, MUN.lider); return l.sort((a, b) => a.k - b.k || d(a) - d(b))[0] || cercana(u); }; // para hablar se pone a un lado: delante taparía a quien habla
const idDe = v => v.k === 'misiones' ? 'olmo' : v.hist ? v.k : '';
function ponVecino(id, c) { const u = { k: id, x: c.x, y: c.y, hist: 1, name: nombreGente(id) }; encarna(u, TOPE); MUN.vecinos.push(u); return u; }
function cazaAqui(g) { const q = capAbierto(G.r) && pasoDe(G.r); return !!q && q.t === 'caza' && g.foes.some(f => f.i === q.i); }
const quiereAlgo = u => { const q = capAbierto(G.r) && pasoDe(G.r), id = idDe(u); return !!q && (id ? q.con === id && (q.t === 'habla' || q.t === 'vence') : q.t === 'jefe' && u.k === 'mazmorra' && mazAqui() < 10); };

// ---- Hablar, coger y luchar ----
async function hablaCon(u) { // u: vecino. Si la historia lo espera, sigue por ahí; si no, cada cual tiene algo que decir
  const id = idDe(u), r = G.r, q = capAbierto(r) && pasoDe(r); if (q && q.con === id) { if (q.t === 'habla') return cumplePaso(r, u); if (q.t === 'vence' && aquiVa()) return ganada(r) ? cumplePaso(r, u) : aPelea(u); }
  if (id === 'olmo') { abre('quests'); PN.v = 1; return pintaPanel(); } const g = GENTE[id], n = CAPITULOS.findIndex(c => c.q === id); let l;
  if (n >= 0 && capHecho(n)) l = g.charla(elegido()).map(s => [id, s]); else if (!q) l = [[id, 'Vuelve cuando hayas cerrado las otras historias. Esta se lee la última.']]; else if (q.rec) l = [[id, q.rec]]; else { const o = objetivo(r).o; l = [[id, `Primero ${o[0].toLowerCase()}${o.slice(1)}. Después hablamos con calma.`]]; }
  await conversa(l, { u });
}
async function cumplePaso(r, u) { // lo que se dice al cumplir el paso y, si se escucha hasta el final, al siguiente
  if (!hist().p[r]) { cartel(`<small>Capítulo ${r + 1}</small>${CAPITULOS[r].n}`, 'capitulo', 2400); suena('pagina'); } if (!await conversa(charlaPaso(r), { u })) return; avanzaHist(r); pasoHecho(r);
}
function pasoHecho(r) {
  if (MUN && MUN.lider && G.r === r) protege('la historia', () => ponHistoria(MUN.lider)); if (!capHecho(r)) { guarda(); suena('confirma'); avisaObjetivo(r); return refresca(); }
  const premio = cierraCap(r); guarda(); if (MUN && MUN.lider) protege('un efecto', () => { for (const u of [MUN.lider, ...MUN.siguen]) { EF.subeNivel(u.v); u.v.act.una('cheer'); } }); suena('nivel'); refresca(); abre('capitulo', { r, premio });
}
const PORDECIR = []; // avisos que esperan a que no haya ventana ni conversación delante
const avisaObjetivo = r => { const o = objetivo(r); if (o) PORDECIR.push([`${icoUi('quests')}<span><small>Nuevo objetivo</small>${o.o}</span>`]); };
function sueltaAvisos() { if (!PORDECIR.length || ocupado) return; const l = PORDECIR.splice(0); if (l.some(q => q[1])) suena('logro', .8); for (const [h] of l.slice(-4)) aviso(h, 'logro'); }
async function cogeCosa(z) {
  if (z.atril) return abre('cronica'); if (z.poste) return entraCampo(); if (z.sitio) return usaParaje(z);
  const r = G.r, q = recogeHist(r, z.i); if (!q) return; MUN.cosas = MUN.cosas.filter(c => c !== z); MUN.lider.v.act.una('use'); suena('equipa'); protege('un efecto', () => { EF.suben(z.x, z.y, 'luz', 18, 1, .7); EF.onda(z.x, z.y, 'luz', 1.2, .6); }); if (!q.fin) guarda(); refresca();
  if (await conversa(q.d, { u: MUN.lider }) && q.fin) { avanzaHist(r); pasoHecho(r); } else if (q.fin) hist().n[r] &= ~(1 << z.i); // si se corta en la última, se puede volver a coger
}
async function aPelea(u) { // antes de la primera vez se cuenta de qué va; después se pasa directamente a la propuesta
  const r = G.r, q = pasoDe(r), m = MUN.pelea; if (!m) return; if (!G.visto['ha' + r]) { if (!await conversa(q.a, { u: u || m.u })) return; G.visto['ha' + r] = 1; guarda(); } if (MUN && MUN.pelea === m) abre('pelea', { r, q: luchaHist(r, grupo().length, rng32(m.sem)) });
}
P.pelea = { t: st => st.arg.q.L.n, chica: 1, h(st) {
  const { q } = st.arg, m = q.foes.filter(u => u.mob), [n, c] = q.L.duelo ? ['Igualado', '#ffe08a'] : peligro(m.map(u => ({ l: u.lvl })), [...grupo(), ...q.ali.filter(u => u.spells.length)]); return `<p class="meta-l">${icoUi('reto')}<b>${q.L.o}</b></p>
  <div class="bandos"><div>${q.ali.length ? q.ali.map(u => `<div class="bicho">${RETRATO.cara(u)}<b>${escapa(u.name)}</b><small>${u.clave ? 'Hay que proteger' : 'Lucha contigo'}</small></div>`).join('') : grupo().map(h => `<div class="bicho">${RETRATO.cara(h)}<b>${escapa(h.name)}</b><small>Nivel ${h.lvl}</small></div>`).join('')}</div><i>contra</i><div>${q.foes.slice(0, 5).map(u => `<div class="bicho">${RETRATO.cara(u)}<b>${escapa(u.name)}</b><small>Nivel ${u.lvl}</small></div>`).join('')}</div></div>
  ${q.meta.olas.length ? `<p class="mut">Llegarán más durante el combate.</p>` : ''}<p class="lema">Para ti, combate <b style="color:${c}">${n.toLowerCase()}</b>.</p><div class="fila fin">${boton('Todavía no', 'data-a="cierra"')}${boton('¡Vamos!', 'data-a="pelea"', 'oro gran')}</div>`;
} };
AC.pelea = () => { const { q } = PN.arg; cierra(1); empiezaLucha(q.foes, { hist: q }); };
async function trasHist(win) { // de vuelta en el mapa después de un combate de la historia
  if (win && MUN) { const u = MUN.vecinos.find(v => v.hist); if (u) { const c = ladoDe(u); if (c) { MUN.rastro = []; for (let i = 60; i >= 0; i--) MUN.rastro.push([c.x + (c.x - u.x) * i * .05, c.y + (c.y - u.y) * i * .05]); [MUN.lider, ...MUN.siguen].forEach((q, i) => { q.v.x = q.x = c.x + (c.x - u.x) * i * .75; q.v.y = q.y = c.y + (c.y - u.y) * i * .75; mira_(q, u.x, u.y); }); G.x = MUN.lider.x = c.x; G.y = MUN.lider.y = c.y; mira_(MUN.lider, u.x, u.y); mira_(u, c.x, c.y); } await cumplePaso(G.r, u); } }
}
function miraHistoria() { // tras cada combate: capítulos a los que ya no les falta ninguna baja
  const l = revisaHist(); for (const r of l) avisaObjetivo(r); return l;
}

// ---- Objetivo a la vista ----
function metaHtml() {
  const r = capActual(), cm = r < 0 && pasoCro(); if (cm) { const q = cronica(), Q = laCronica(); return `${icoCro(Q.ico, Q.pal)}<div><b>${Q.a[q.a][0]}</b><span>Crónica del mes: está en la página</span></div>${cm.k === 'c' && q.c ? `<em>${q.c}/${cm.n}</em>` : ''}`; } if (r < 0 && hayCofre()) { const n = llenas(cumbre().sem), e = cofreEspera(); return `${icoLey(e ? 'open-treasure-chest' : 'locked-chest', e ? 'luz' : 't')}<div><b>Cofre de la semana</b><span>${e ? 'El de la semana pasada te espera' : 'Arena, guaridas y caza llenan sus casillas'}</span></div><em>${n}/9</em>`; } if (r < 0) { const n = capitulosHechos(); return n >= 10 || G.r === 9 && regionAbierta(9) ? '' : `${icoUi('quests')}<div><b>Sigue subiendo</b><span>${siguienteCap()}</span></div>`; }
  const o = objetivo(r), aqui = r === G.r; return `${icoUi('quests')}<div><b>${CAPITULOS[r].n}</b><span>${aqui ? o.o : `En ${REGIONS[r].n}: ${o.o[0].toLowerCase()}${o.o.slice(1)}`}</span></div>${o.de > 1 ? `<em>${o.va}/${o.de}</em>` : ''}`;
}
function siguienteCap() { const r = CAPITULOS.findIndex((_, r) => !capHecho(r) && !regionAbierta(r)); return r < 0 ? 'Cierra los nueve primeros capítulos para leer el último' : `«${CAPITULOS[r].n}» se abre al nivel ${needLv(r)}, en ${REGIONS[r].n}`; }
const ladoHacia = ([x, y]) => x > G.mx ? 'este' : x < G.mx ? 'oeste' : y > G.my ? 'sur' : y < G.my ? 'norte' : null;
const ladoMeta = () => { const o = capAbierto(G.r) && objetivo(G.r); return o && o.en ? ladoHacia(o.en) : null; };
AC.meta = () => { if (modo !== 'mundo' || ocupado) return; const r = capActual(); suena('clic'); if (r < 0 && pasoCro()) return abre('cronica'); if (r < 0 && hayCofre()) return AC.quests(4); if (r < 0) return abre('quests'); if (r !== G.r) return abre('map', 'mundo'); guia = r; sigueGuia(); };
function sigueGuia() { // anda hasta el objetivo; si está en otro mapa, sale por donde toca y sigue al llegar
  if (PN) guia = null; if (guia === null || modo !== 'mundo' || ocupado || !MUN) return; if (guia && guia.en) { const d = ladoHacia(guia.en); if (d) return void sale(d); guia = null; return; } if (guia !== G.r || capHecho(G.r)) { guia = null; return; } const o = objetivo(G.r), q = o.p;
  if (q.t === 'caza') { const g = MUN.grupos.filter(cazaAqui).sort((a, b) => dist(a, MUN.lider) - dist(b, MUN.lider))[0]; if (g) { guia = null; return abre('grupo', g); } const l = Object.keys(LADOS).filter(d => { const x = G.mx + LADOS[d][0], y = G.my + LADOS[d][1]; return !lejana(x, y) && !(x === 2 && y === 0) && !(x === 1 && y === 1); }); return void sale(l[Math.random() * l.length | 0] || ladoHacia([entre(G.mx, 0, 2), entre(G.my, 0, 2)])); }
  const d = ladoHacia(o.en); if (d) return void sale(d); guia = null; if (q.t === 'busca') { const z = [...MUN.cosas].sort((a, b) => dist(a, MUN.lider) - dist(b, MUN.lider))[0]; return z && void aCosa(z); } const u = MUN.vecinos.find(quiereAlgo); if (u) vaVecino(u);
}
const aCosa = z => { const c = cercana(z); camina(c.x, c.y, () => { mira_(MUN.lider, z.x, z.y); conRed(() => cogeCosa(z)); }); };
function marcasHist() {
  EF.huerto([...MUN.cosas || [], ...MUN.yac || []]); for (const z of MUN.cosas || []) { const on = foco && foco.t === 'cosa' && foco.z === z, k = .5 + .5 * Math.sin(performance.now() / 260 + z.i); M3.marca(2, z.x, z.y, '#ffe08a', on ? 1 : .55 + k * .3, .62 + k * .07, 0, on ? 1 : 0); }
  for (const u of MUN.vecinos) if (quiereAlgo(u) && u.hist) M3.marca(2, u.v.x, u.v.y, '#ffd23f', .85, .58, 0, 1);
}
let bajoHud = 130; // lo que ocupa el marco de abajo, para no esconder detrás la flecha de salida
const cosaEn = (px, py) => { let m = null, D = 40; for (const z of MUN.cosas || []) { const [x, y] = M3.pantalla(z.x, .55, z.y), d = Math.hypot(px - x, py - y); if (d < D) { D = d; m = z; } } return m; };
const bota = (x, y, t = 30) => OV.texto('!', x, y + Math.sin(performance.now() / 180) * 3, t, '#ffd23f'); // la llamada de atención que da saltitos
function rotulosHist() {
  sueltaAvisos();
  for (const z of MUN.cosas || []) { if (z.sitio) { rotuloParaje(z); continue; } if (z.atril) { rotuloAtril(z); continue; } if (z.poste) { rotuloPoste(z); continue; } const [x, y] = M3.pantalla(z.x, z.cosa === 'tronco' || z.cosa === 'estela' ? 2.3 : 1.35, z.y); bota(x, y, 24); }
  const d = ladoMeta(); if (d && !(foco && foco.t === 'salida' && foco.d === d)) { const e = EXITS[d], [x, y] = M3.pantalla(e.x, .8, e.y); bota(Math.max(22, Math.min(OV.W - 22, x)), Math.max(estrecho() ? 192 : 150, Math.min(OV.H - bajoHud - 12, y)), 32); }
  const t = titulo(); if (t && !foco) { const [x, y] = OV.copa(MUN.lider); OV.texto(t, x, y - 4, 13, '#ffd76a'); }
}

// ---- Ventana de misiones: historia, encargos, logros y crónica ----
const cuantos = n => n ? `<i class="num">${n}</i>` : '', encargosPorCobrar = () => misiones().filter(q => q.done && !q.got).length;
P.quests = { t: 'Misiones y crónica', h: st => `${pestanasP(st, [[0, 'Historia'], [1, `Encargos${cuantos(encargosPorCobrar())}`], [2, `Logros${cuantos(logrosPendientes())}`], [3, 'Crónica'], ...(hayCofre() ? [[4, `Cofre${cofreEspera() ? '<i class="num">1</i>' : ''}`]] : [])])}${[vHistoria, vEncargos, vLogros, vCronica, vSemana][st.v || 0](st)}`, alCerrar: pideSenda };
AC.quests = v => { abre('quests'); PN.v = +v; pintaPanel(); };
function estadoCap(r) { return capHecho(r) ? ['Cerrado', 'hecho'] : !regionAbierta(r) ? [`Nivel ${needLv(r)}`, 'cerrada'] : !capAbierto(r) ? ['Falta cerrar los otros', 'cerrada'] : G.hist && G.hist.p[r] ? [`Paso ${G.hist.p[r] + 1} de ${CAPITULOS[r].p.length}`, 'marcha'] : ['Sin empezar', '']; }
function vHistoria(st) {
  const act = capActual(), r = st.c ?? (act < 0 ? Math.max(0, CAPITULOS.findLastIndex((_, r) => capHecho(r))) : act), C = CAPITULOS[r], va = G.hist ? G.hist.p[r] : 0, ab = capAbierto(r), o = ab && objetivo(r), L = letrasVistas(), aqui = r === G.r;
  return `${hayCronica() ? entradaCro() : ''}<div class="capitulos"><div class="lista" data-sc="caps">${CAPITULOS.map((c, i) => { const [e, cl] = estadoCap(i); return `<button data-a="capi:${i}" class="${cl} ${i === r ? 'on' : ''}"><i class="cap-n">${capHecho(i) ? '✓' : i + 1}</i><span><b>${regionAbierta(i) ? c.n : 'Capítulo ' + (i + 1)}</b><small>${e}</small></span></button>`; }).join('')}</div>
  <div class="hoja-c"><i class="vista" style="${fondoRegion(r)}"></i><h3><small>Capítulo ${r + 1} · ${REGIONS[r].n}</small>${regionAbierta(r) ? C.n : 'Todavía no se puede leer'}</h3><p>${regionAbierta(r) ? C.d : `Esta región se abre cuando un héroe llega al nivel ${needLv(r)}.`}</p>
  ${ab ? `<ol class="pasos">${C.p.map((p, i) => i > va ? i === va + 1 ? '<li class="luego">…</li>' : '' : i < va ? `<li class="ya">${conNombres(p.o)}</li>` : `<li class="va">${o.o}${o.de > 1 ? `<div class="prog"><i style="width:${o.va / o.de * 100}%"></i><span>${o.va} / ${o.de}</span></div>` : ''}</li>`).join('')}</ol>${capHecho(r) ? '<p class="si">Capítulo cerrado.</p>' : `<p class="prem">Al cerrarlo: ${icoUi('xp')}${cifra(premioCap(r).xp)} ${icoUi('oro')}${cifra(premioCap(r).gold)} <b style="color:${QUAL[2].c}">${itemName(premioCap(r).item)}</b></p><div class="fila">${aqui ? boton('Ir al objetivo', 'data-a="guia"', 'oro') : boton(`Viajar a ${REGIONS[r].n}`, `data-a="viaja:${r}"`, 'oro')}</div>`}` : regionAbierta(r) ? '<p class="mut">La última página no se puede leer mientras queden otras a medias: cierra antes los nueve primeros capítulos.</p>' : ''}
  ${L.some(Boolean) ? `<div class="letras" data-tip="txt:Letras que alguien va dejando al margen de las páginas">${L.map(l => `<b class="${l ? '' : 'no'}">${l || '?'}</b>`).join('')}<span>Las letras del margen</span></div>` : ''}</div></div>`;
}
AC.capi = r => { PN.c = +r; suena('clic'); pintaPanel(); if (estrecho()) { const h = $('pbody').querySelector('.hoja-c'); if (h) h.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }; AC.guia = () => { cierra(); if (!PN) AC.meta(); };
function vEncargos(st) {
  const r = st.r ?? G.r, L = misiones(r); return `<div class="selec regs">${REGIONS.map((R, i) => `<button data-a="mreg:${i}" class="${i === r ? 'on' : ''}" ${regionAbierta(i) ? '' : 'disabled'} data-tip="txt:${R.n}" aria-label="${R.n}">${i + 1}</button>`).join('')}</div><h3>${REGIONS[r].n}</h3><div class="misiones">${L.map((q, i) => `<div class="mision ${q.got ? 'hecha' : q.done ? 'lista' : ''}">${RETRATO.cara({ mob: q.mob, boss: esMobJefe(q.mob) })}<div><b>${q.n}</b><small>${q.d}</small><div class="prog"><i style="width:${Math.min(100, q.c / q.g * 100)}%"></i><span>${Math.min(q.c, q.g)} / ${q.g}</span></div><span class="prem">${icoUi('xp')}${cifra(q.xp)} ${icoUi('oro')}${cifra(q.gold)} ${q.item ? `<b style="color:${QUAL[q.item.q].c}">${itemName(q.item)}</b>` : ''}</span></div>${q.got ? '<em>Cobrada</em>' : boton('Cobrar', `data-a="cobra:${i}" ${q.done ? '' : 'disabled'}`, q.done ? 'oro' : '')}</div>`).join('')}</div>`;
}
AC.mreg = r => { PN.r = +r; suena('clic'); pintaPanel(); }; AC.cobra = i => { const up = cobraMision(misiones(PN.r ?? G.r)[i]); if (!up) return; aviso('Misión cobrada', 'bien'); for (const h of up) aviso(`${escapa(h.name)} sube al nivel ${h.lvl}`, 'bien'); hecho(up.length ? 'nivel' : 'oro'); };
const vCronica = () => `<h3>La Crónica: ${paginas()} de 10 páginas</h3><div class="paginas">${REGIONS.map((R, i) => { const a = G.visto['r' + i] || i === 0, b = G.kills[i + '_b']; return `<button data-a="lee:${i}" class="${b ? 'on' : ''}" ${a ? '' : 'disabled'}><b>${i + 1}</b><span>${a ? R.n : '…'}</span></button>`; }).join('')}</div><p class="mut">Cada jefe guarda una página. Las que ya tienes se leen enteras.</p>`; AC.lee = r => relato(+r, G.kills[r + '_b'] ? 1 : 0, 1);

// ---- Logros ----
const ROMANOS = ['I', 'II', 'III', 'IV'];
function vLogros(st) {
  const rama = st.l || (RAMAS_LOGRO.find(([k]) => LOGROS.some(l => l.c === k && porCobrar(l))) || RAMAS_LOGRO[0])[0], pts = puntosLogro(), c = COFRES[lg().k], antes = lg().k ? COFRES[lg().k - 1].p : 0, T = titulosTengo(); st.l = rama;
  return `<div class="cofre-l ${cofreListo() ? 'lista' : ''}"><b class="puntos">${pts}<small>puntos</small></b><div>${c ? `<b>Cofre ${lg().k + 1} de ${COFRES.length}</b><small>Una pieza ${QUAL[c.q].n.toLowerCase().replace(/o$/, 'a')} y el vestuario ${SETS[c.asp]} completo</small><div class="prog"><i style="width:${Math.min(100, (pts - antes) / (c.p - antes) * 100)}%"></i><span>${pts} / ${c.p}</span></div>` : '<b>Todos los cofres abiertos</b><small>No queda ninguno por abrir.</small>'}</div>${c ? boton('Abrir', `data-a="cofre" ${cofreListo() ? '' : 'disabled'}`, cofreListo() ? 'oro' : '') : ''}</div>
  ${T.length ? `<div class="titulos"><span>Título:</span><button data-a="titulo:" class="${titulo() ? '' : 'on'}">Ninguno</button>${T.map(l => `<button data-a="titulo:${l.id}" class="${titulo() === l.t ? 'on' : ''}">${l.t}</button>`).join('')}</div>` : ''}
  <div class="selec ramas">${RAMAS_LOGRO.map(([k, n, i]) => `<button data-a="rama:${k}" class="${k === rama ? 'on' : ''}">${icoUi(i)}<small>${n}</small>${cuantos(LOGROS.reduce((a, l) => a + (l.c === k ? porCobrar(l) : 0), 0))}</button>`).join('')}</div>
  <div class="logros">${LOGROS.filter(l => l.c === rama).sort((a, b) => (porCobrar(b) > 0) - (porCobrar(a) > 0)).map(l => { const g = lg().g[l.id] || 0, fin = g >= l.g.length, i = Math.min(g, l.g.length - 1), v = l.v(), m = l.g[i], sale = porCobrar(l) > 0; return `<div class="logro ${sale ? 'lista' : fin ? 'hecha' : ''}"><span class="medallas">${l.g.map((_, k) => `<i class="${k < g ? 'on' : k < (lg().v[l.id] || 0) ? 'ya' : ''}"></i>`).join('')}</span><div><b>${l.n}${l.g.length > 1 ? ' ' + ROMANOS[i] : ''}</b><small>${textoLogro(l, i)}</small>${l.g.length > 1 || m > 1 ? `<div class="prog"><i style="width:${Math.min(100, v / m * 100)}%"></i><span>${l.id === 'a_lig' ? `${LIGAS[Math.min(v, 5)].n}` : `${cifra(Math.min(v, fin ? v : m))} / ${cifra(m)}`}</span></div>` : ''}${fin ? l.t ? `<small class="tit">Título: ${l.t}</small>` : '' : `<span class="prem">${icoUi('reto')}${l.p[i]} puntos ${icoUi('oro')}${cifra(oroLogro(l.p[i]))}${l.t && i === l.g.length - 1 ? ` <b class="tit">«${l.t}»</b>` : ''}</span>`}</div>${sale ? boton('Cobrar', `data-a="logro:${l.id}"`, 'oro') : fin ? '<em>Completo</em>' : ''}</div>`; }).join('')}</div>`;
}
AC.rama = k => { PN.l = k; suena('clic'); pintaPanel(); $('pbody').scrollTop = 0; }; AC.titulo = id => { ponTitulo(id); hecho('elige'); };
AC.logro = id => { const q = cobraLogro(id); if (!q) return; aviso(`+${q.p} puntos y ${cifra(q.oro)} de oro`, 'bien'); if (q.t) aviso(`Título nuevo: <b>${q.t}</b>`, 'logro'); hecho('oro'); };
AC.cofre = () => { const q = cobraCofre(); if (!q) return; guarda(); abre('cofre', { premio: { loot: [q.it], oro: 0 }, asp: q.asp }); suena('nivel'); };
P.cofre = { t: 'Cofre de logros', chica: 1, h: st => `${cartaPremio(st.arg.premio.loot[0])}<p class="lema">Y el vestuario <b>${SETS[st.arg.asp]}</b> completo te espera en el vestidor.</p><div class="fila fin">${boton('Ir al vestidor', 'data-a="abre:ves"')}${boton('Seguir', 'data-a="quests:2"', 'oro')}</div>` };
const cartaPremio = it => `<div class="cartas"><div class="carta q${it.q}" style="--q:${QUAL[it.q].c};--i:0" data-tip="lot:0"><span class="obj" style="--q:${QUAL[it.q].c}">${icoObjeto(it)}</span><b>${itemName(it)}</b><small>${QUAL[it.q].n}, nivel ${TIERS[it.t]}</small>${paraQuien(it)}</div></div>`;
function avisaLogros() { // se mira cada vez que se guarda la partida
  const { antes, l } = revisaLogros(); if (antes) return void PORDECIR.push([`${icoUi('arena')}<span><small>Hay logros nuevos</small>Ya tienes ${plural(antes, 'conseguido')}: cóbralos en Misiones</span>`, 1]); if (!l.length) return;
  for (const q of l.slice(0, 2)) PORDECIR.push([`${icoUi('arena')}<span><small>Logro conseguido</small>${q.l.n}${q.l.g.length > 1 ? ' ' + ROMANOS[q.i] : ''}</span>`, 1]); if (l.length > 2) PORDECIR.push([`${icoUi('arena')}<span>Y ${plural(l.length - 2, 'logro')} más</span>`, 1]);
}

// ---- Fin de un capítulo ----
P.capitulo = { t: st => st.arg.r === 9 ? 'Fin de la Crónica' : 'Capítulo cerrado', chica: 1, h(st) {
  const { r, premio: q } = st.arg; st.arg.premio.loot = [q.item]; return `<div class="cierre"><i class="vista" style="${fondoRegion(r)}"></i><h3><small>Capítulo ${r + 1}</small>${CAPITULOS[r].n}</h3></div>${subidasHtml({ filas: q.filas })}<div class="botin"><span class="rec">${icoUi('oro')}<b>${cifra(q.gold)}</b></span></div>${cartaPremio(q.item)}
  <p class="lema">${r === 9 ? 'Las diez páginas están en su sitio. Las mazmorras heroicas y míticas, la arena y los logros siguen esperándote.' : siguientePaso()}</p><div class="fila fin">${boton('Continuar', 'data-a="cierra"', 'oro gran')}</div>`;
}, alCerrar: () => pideSenda() };
function siguientePaso() { const a = CAPITULOS.findIndex((_, r) => capAbierto(r) && !capHecho(r)); return a >= 0 ? `Te esperan en ${REGIONS[a].n}: «${CAPITULOS[a].n}».` : siguienteCap() + '.'; }
function finHist(lu) { // en la ventana de recompensas, cómo va la historia
  if (lu.avance && lu.avance.length) { const o = objetivo(lu.avance[0]); return `<p class="oro">Historia: objetivo cumplido.${o ? ` Ahora, ${o.o[0].toLowerCase()}${o.o.slice(1)}.` : ''}</p>`; } if (lu.vivo || lu.hist) return ''; const o = capAbierto(lu.r) && objetivo(lu.r); return o && o.p.t === 'caza' ? `<p class="mut">Historia: ${o.o[0].toLowerCase()}${o.o.slice(1)} (${o.va} de ${o.de}).</p>` : '';
}
