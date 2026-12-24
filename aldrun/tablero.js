// Tablero: lo que rodea al mundo mientras se juega. Muelle de hechizos con su orbe, orden de turnos, grupo, menú y minimapa.
const puesto_ = {}, ponH = (id, h) => { if (puesto_[id] !== h) { puesto_[id] = h; $(id).innerHTML = h; } };
const MENU = [['pj', 'Personaje', 'C', 'pj'], ['spells', 'Hechizos', 'H', 'spells'], ['tal', 'Senda y talentos', 'N', 'tal'], ['inv', 'Inventario', 'I', 'inv'], ['quests', 'Misiones y crónica', 'M', 'quests'], ['map', 'Mapa del mundo', 'P', 'map'], ['team', 'Grupo', 'G', 'team'], ['cfg', 'Ajustes', 'O', 'cfg']];
const pendiente = { pj: () => grupo().some(h => h.pts > 0), tal: () => grupo().some(h => talentosPorElegir(h) || h.lvl >= LV_SENDA && !h.ele), inv: () => grupo().some(hayMejor), quests: () => misiones().some(q => q.done && !q.got) };

function pintaHud() { // rehace el tablero al cambiar de modo
  const m = modo, lucha = m !== 'mundo'; document.body.dataset.modo = m; $('hud').hidden = !/mundo|previa|lucha|fin/.test(m); if ($('hud').hidden) return;
  if (!lucha) {
    const R = REGIONS[G.r], z = nivelZona(G.r, G.mx, G.my); $('pname').textContent = esCampamento() ? R.camp : R.n; $('psub').textContent = esCampamento() ? R.n : esMazmorra() ? `Guarida ${jefeDe(G.r)}` : `Zona de nivel ${z[0]} a ${z[1]}`;
    const c = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const yo = x === G.mx && y === G.my, k = x === 1 && y === 1 ? 'camp' : x === 2 && y === 0 ? 'dun' : '', q = nivelZona(G.r, x, y); c.push(`<button class="${yo ? 'yo' : ''} ${k}" data-a="paso:${x}:${y}" data-tip="txt:${k === 'camp' ? R.camp : k === 'dun' ? `Guarida ${jefeDe(G.r)}` : `Monstruos de nivel ${q[0]} a ${q[1]}`}" aria-label="Mapa ${x + 1}, ${y + 1}">${k ? icoUi(k) : ''}</button>`); }
    ponH('mapita', `<div class="rej">${c.join('')}</div><div class="oro" data-tip="txt:Coronas">${icoUi('oro')}<b>${cifra(G.gold)}</b></div>`); ponH('turnos', ''); ponH('reto', '');
    ponH('muelle', `<button class="orbeb" data-a="abre:pj" data-tip="xp:"><div class="orbe nivel" id="onivel"></div></button><div id="medio"><nav id="menu">${MENU.map(([p, n, t, i]) => `<button class="men" data-a="abre:${p}" data-tip="txt:<b>${n}</b> (${t})" aria-label="${n}">${icoUi(i)}<kbd>${t}</kbd><span>${n.split(' ')[0]}</span></button>`).join('')}</nav><div id="xp" data-tip="xp:"><i></i><span></span></div></div>`);
  } else {
    $('pname').textContent = LU.sala ? `Guarida ${jefeDe(LU.r)}` : REGIONS[LU.r].n; ponH('mapita', '');
    ponH('muelle', m === 'previa' ? `<div class="orbe" id="ovida"></div><div id="medio" class="prev"><p><b>Coloca a tu grupo</b> Toca a un héroe y después una casilla azul.</p></div><div id="ordenes">${boton('¡Luchar!', 'data-a="luchar"', 'oro gran')}</div>`
      : `<div class="orbe" id="ovida"></div><div id="gemas"><div class="gema pa" data-tip="txt:Puntos de acción: se gastan al lanzar hechizos."><b id="npa"></b><small>PA</small></div><div class="gema pm" data-tip="txt:Puntos de movimiento: uno por casilla."><b id="npm"></b><small>PM</small></div></div><div id="medio"><div id="recu"></div><div id="hechizos"></div></div><div id="ordenes"><button class="bt oro gran" id="fin" data-a="fin">Pasar turno</button><div class="mini"><button data-a="auto" id="bauto" data-tip="txt:Combate automático (A)">${icoUi('auto')}</button><button data-a="ritmo" id="britmo" data-tip="txt:Velocidad de las animaciones">${icoUi('vel')}<b></b></button><button data-a="huir" data-tip="txt:Abandonar el combate">${icoUi('huir')}</button></div></div>
        <button id="bcam" class="bt" data-a="camara" ${CAM.libre ? '' : 'hidden'}>Centrar cámara</button>`);
  }
  refresca();
}
TIP.xp = () => { const h = lider(); return `<div class="ficha"><header><div><b>${escapa(h.name)}</b><small>${CLS[h.cls].n} de nivel ${h.lvl}</small></div></header><p>${h.lvl >= MAXLV ? 'Has llegado al nivel máximo.' : `Experiencia: ${cifra(h.xp)} de ${cifra(xpNeed(h.lvl))}.`}</p></div>`; };
TIP.uni = id => { const u = F && F.units.find(u => u.id === +id); return u ? fichaUnidad(u, F) : ''; };
TIP.hz = i => { const u = LU && LU.u, sp = u && u.spells[i]; if (!sp) return ''; const no = modo === 'lucha' ? porQueNo(u, sp) : ''; return fichaHechizo(sp, u, F, no ? `<p class="no">${no}</p>` : ''); };
const orbeEn = (id, v, m, n, sub) => { const o = $(id); if (!o) return; if (!o.firstChild) o.innerHTML = '<div class="liq"><i></i><i></i></div><b></b><small></small>'; o.style.setProperty('--h', Math.max(0, Math.min(100, v / m * 100)).toFixed(1) + '%'); o.children[1].textContent = n; o.children[2].textContent = sub; };

const refresca = () => protege('el tablero', ponAlDia);
function ponAlDia() { // pone al día las cifras sin rehacer nada
  if ($('hud').hidden) return; if (modo === 'mundo') return refrescaMundo(); if (!F) return;
  const u = LU.u, yo = modo === 'lucha' && !F.over && F.cur === u && !LU.auto; // yo: juega el héroe del muelle, aunque se esté animando algo
  $('psub').textContent = modo === 'previa' ? 'Preparación' : `Ronda ${F.round}${LU.sala ? ` · sala ${LU.sala} de 3` : ''}`;
  orbeEn('ovida', u.v.hp, u.mhp, cifra(u.v.hp), 'de ' + cifra(u.mhp)); pintaTurnos(); pintaTropa(); ponH('reto', `${icoUi('reto')}<div><b>${LU.reto.n}</b><small>${LU.reto.d}: +25 % de recompensas</small></div>`); if (modo !== 'lucha' && modo !== 'fin') return;
  $('npa').textContent = u.pa ?? u.mpa; $('npm').textContent = u.pm ?? u.mpm; pintaRecurso(); $('fin').disabled = !miTurno(); $('fin').textContent = yo ? 'Pasar turno' : F.cur && F.cur.side ? 'Turno rival' : 'Espera…'; $('fin').classList.toggle('ya', yo && !LU.hz && u.pa < 2); $('bauto').classList.toggle('on', !!LU.auto); $('britmo').querySelector('b').textContent = '×' + G.opt.spd; document.body.classList.toggle('mio', !!miTurno());
  $('hechizos').classList.toggle('muchos', u.spells.length > 12); ponH('hechizos', u.spells.map((sp, i) => { const ok = F.usable(u, sp), cd = u.cds[sp.n] || 0, listo = ok && yo && (sp.req || sp.todo && u.rec >= Math.min(u.recMax, sp.todo === true ? u.recMax : sp.todo)); return ranura(sp, u, { n: i, tecla: TECLAS[i].toUpperCase(), cd, pa: F.ap(u, sp), clases: `${ok && yo ? '' : 'no'} ${u.pa < F.ap(u, sp) ? 'caro' : ''} ${LU.hz === sp ? 'sel' : ''} ${listo ? 'listo' : ''} ${sp.esp ? 'esp' : ''}` }).replace('<button', `<button data-a="hz:${i}" data-tip="hz:${i}"`); }).join(''));
}
function pintaRecurso(sube) { // fichas del recurso de la clase
  const u = LU.u, c = CLS[u.cls].rec, e = $('recu'); if (!e || !c) return; const n = u.rec, m = u.recMax; ponH('recu', `<span class="nom" data-tip="rec:${u.cls}" style="--c:${c.c}">${c.n}</span>${m <= 12 ? Array.from({ length: m }, (_, i) => `<span class="pip ${i < n ? 'on' : ''}">${icoRec(u.cls)}</span>`).join('') : `<span class="tira" style="--c:${c.c}"><i style="width:${n / m * 100}%"></i><b>${n} / ${m}</b></span>`}`); if (sube) { e.classList.remove('late'); void e.offsetWidth; e.classList.add('late'); }
}
TIP.rec = c => { const r = CLS[c].rec; return `<div class="ficha"><header>${`<span class="ran">${icoRec(c)}</span>`}<div><b>${r.n}</b><small>Recurso de ${CLS[c].n}</small></div></header><p>${r.d}</p></div>`; };
function pintaTurnos() {
  if (!F.order) return ponH('turnos', ''); const o = F.order, n = o.length, l = []; if (F.extra && !F.extra.dead) l.push(F.extra); for (let i = F.extra ? 1 : 0; i < n + (F.extra ? 1 : 0); i++) { const k = (F.i + i) % n, u = o[k]; if (i && k === 0) l.push(null); if (u && !u.dead) l.push(u); }
  ponH('turnos', l.map((u, i) => u ? `<button class="tur ${u.side ? 'ene' : 'ali'} ${i ? '' : 'cur'} ${u.boss ? 'jefe' : ''} ${blanco(u)}" data-a="uni:${u.id}" data-u="${u.id}" data-tip="uni:${u.id}">${RETRATO.cara(u)}<i><u style="width:${Math.max(0, u.v.hp / u.mhp * 100).toFixed(0)}%"></u></i></button>` : `<span class="ronda" data-tip="txt:Empieza la ronda ${F.round + 1}">${F.round + 1}</span>`).join(''));
}
function pintaTropa() {
  ponH('tropa', F.units.filter(u => u.side === 0).map(u => { const c = u.hero && CLS[u.cls].rec, sh = F.sum(u, 'sh'), v = u.dead ? 0 : u.v.hp; return `<button class="miem ${u.dead ? 'caido' : ''} ${u === F.cur ? 'cur' : ''} ${u.hero ? '' : 'chico'} ${blanco(u)}" data-a="uni:${u.id}" data-u="${u.id}" data-tip="uni:${u.id}">${retratoAro(u)}<span class="dat"><b>${escapa(u.name)}</b><span class="vidita"><i style="width:${v / u.mhp * 100}%"></i>${sh ? `<i class="sh" style="width:${Math.min(100, sh / u.mhp * 100)}%"></i>` : ''}<span>${cifra(v)}</span></span>${c ? `<span class="recm" style="--c:${c.c}"><i style="width:${u.rec / u.recMax * 100}%"></i></span>` : ''}<span class="ests">${mejorasVisibles(u).slice(0, 6).map(icoMejora).join('')}</span></span></button>`; }).join(''));
}
function refrescaMundo() {
  const h = lider(); orbeEn('onivel', barraXp(h), 100, h.lvl, 'nivel'); const x = $('xp'); x.children[0].style.width = barraXp(h) + '%'; x.children[1].textContent = h.lvl >= MAXLV ? 'Nivel máximo' : `${cifra(h.xp)} / ${cifra(xpNeed(h.lvl))} de experiencia`; for (const b of $('menu').children) { const k = b.dataset.a.split(':')[1]; b.classList.toggle('avisa', !!(pendiente[k] && pendiente[k]())); }
  ponH('tropa', grupo().map((h, i) => { const e = sendaDe(h); return `<button class="miem" data-a="abre:pj:${G.party[i]}" data-tip="heroe:${G.party[i]}">${retratoAro(h, '', `<em>${h.lvl}</em>`)}<span class="dat"><b>${escapa(h.name)}</b><small>${CLS[h.cls].n}${e ? ' · ' + e.n : ''}</small><span class="recm xp" style="--c:#ffcf5c"><i style="width:${barraXp(h)}%"></i></span></span></button>`; }).join(''));
}
TIP.heroe = i => { const h = G.heroes[i], e = sendaDe(h), p = []; if (h.pts) p.push(`${h.pts} puntos de característica por repartir`); if (talentosPorElegir(h)) p.push(`${plural(talentosPorElegir(h), 'talento')} por elegir`); if (hayMejor(h)) p.push('mejor equipo en la bolsa'); return `<div class="ficha"><header><div><b>${escapa(h.name)}</b><small>${CLS[h.cls].n} de nivel ${h.lvl}${e ? ' · ' + e.n : ''}</small></div></header>${e ? chipRol(e.rol) : ''}${p.length ? `<p class="si">Tiene ${p.join(', ')}.</p>` : ''}</div>`; };
TIP.pas = (c, k, i) => { const C = CLS[c], q = k === 'pas' ? C.pas : C.esp[i][k]; return `<div class="ficha"><header><span class="ran">${icoHtml(c, q.ico, k === 'esp' || k === 'pas' && i === undefined || k === 'cum' ? 'luz' : C.esp[i].el)}</span><div><b>${q.n}</b><small>${k === 'cum' ? 'Cumbre de nivel 200' : 'Pasiva'}</small></div></header><p>${q.d}</p></div>`; };

// ---- Consejos para quien empieza: cada uno se ve una vez ----
const CONSEJOS = {
  camina: 'Toca el suelo para caminar. Los vecinos con letrero te atienden, y las flechas doradas llevan a otros mapas. Prueba a salir por el oeste: es la zona más tranquila.', grupos: 'Cada círculo rojo es un grupo de monstruos con su nivel total. Tócalo para ver quiénes son antes de atacar.',
  coloca: 'Toca una casilla azul para recolocar a tu héroe. Los tanques, delante; quien dispara o cura, detrás.', hechizo: 'Elige un hechizo de la barra y toca a quién se lo lanzas. Sin hechizo elegido, toca una casilla verde para moverte.', propio: 'Este hechizo se lanza sobre ti: toca a tu personaje.', retrato: 'También puedes lanzar el hechizo pulsando el retrato de alguien. Viene muy bien para curar.',
};
let consejoT = 0; const quitaConsejo = () => { clearTimeout(consejoT); const l = document.querySelectorAll('.consejo'); for (const q of l) q.remove(); if (l.length) mideBarra(); };
function aConsejo(k) { // sale una sola vez, encima de la barra: la cámara encuadra por encima de él, los toques lo atraviesan y se va en cuanto se juega
  if (G.visto['c_' + k]) return; G.visto['c_' + k] = 1; quitaConsejo(); const d = document.createElement('div'); d.className = 'consejo'; d.innerHTML = `${RETRATO.cara({ k: 'misiones' })}<p>${CONSEJOS[k]}</p><button class="bt" aria-label="Entendido"><span>Entendido</span></button>`; document.body.append(d); d.querySelector('button').onclick = () => { suena('clic'); quitaConsejo(); }; consejoT = setTimeout(quitaConsejo, 16000); mideBarra();
}
