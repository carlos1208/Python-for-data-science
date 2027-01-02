// La mascota en combate, en pantalla: salta con su dueño, hace su truco y su gran truco, se cruza ante un golpe, y todo eso se anuncia (la burbuja de encima, el aro del suelo y su botón). Las reglas están en mascotas.js y las figuras en crias.js.
const PATA = 'paw-heart|f', conMas = u => !!(u && u.masc && u.v && u.v.mas), moteMas = u => escapa(moteDe(u.hero) || formaMas(u.masc.id, u.masc.et)), granDe = u => u.masc && u.spells.find(s => s.masc), vinDe = u => u.v && u.v.mas && u.v.mas.vin !== undefined ? u.v.mas.vin : u.mem.mas.v, mareadaMas = u => !!(u.v && u.v.mas && u.v.mas.mar !== undefined ? u.v.mas.mar : u.mem.mas.mar);
const actorMas = u => { const q = u.v.mas, v = q.v ||= { ox: 0, oy: 0, oz: 0, act: q.a, get x() { return q.x; }, get y() { return q.y; } }; v.act = q.a; return { v, side: u.side, el: u.masc.el, x: q.x, y: q.y, s: .8 }; }; // la mascota como si fuera una unidad, para lanzar los mismos efectos que los demás
const casaMas = u => { const l = LADO_MAS[u.side || 0]; return [u.v.x + l[0], u.v.y + l[1]]; }, junto = (q, x, y, r = .62) => { const d = Math.hypot(x - q.x, y - q.y) || 1; return [x - (x - q.x) / d * r, y - (y - q.y) / d * r]; };
async function saltaMas(q, [x, y], el, { d = .12, h = .4, an = .3 } = {}) { // va de un salto hasta allí y deja en el aire una cinta de su color: se ve de dónde sale y a quién va
  const x0 = q.x, y0 = q.y, C = EF.COL[el] || EF.COL.luz, D = Math.hypot(x - x0, y - y0), m = q.a.alto * .55, f = EF.cinta({ an, du: .42, c: C[0], c2: C[1] }), g = EF.cinta({ an: an * 2.2, du: .3, c: C[1], c2: C[2], a: .45 }); if (D > .05) q.a.rot = Math.atan2(x - x0, y - y0); q.a.base('run', .05); EF.humo(x0, .05, y0, C[3], 3, .35);
  await tween(d + D * .032, k => { q.x = x0 + (x - x0) * k; q.y = y0 + (y - y0) * k; q.oy = Math.sin(k * Math.PI) * (h + D * .07); f(q.x, q.oy + m, q.y); g(q.x, q.oy + m, q.y); }, k => k); q.oy = 0;
}
const rotuloMas = e => { const q = e.mas && e.mas.v && e.mas.v.mas, s = q && q.dice || ''; if (s) q.dice = ''; return s; }; // lo que se lee encima del número de un golpe a una
const crecida = (q, va) => Math.max(1.2, Math.min(1.9, (va ? 1.55 : 1.3) / (q.a.alto * 1.22))); // cuánto crece al hacer su gran truco: las pequeñas más, para que se vean, y las grandes sin tapar a nadie
const vuelveMas = u => { const q = u.v.mas; if (q) { q.a.base('idle'); vuelve(q, ...casaMas(u)).then(() => { q.a.rot = u.v.act ? u.v.act.rot : q.a.rot; }); } };
const diceMas = (u, s, o = {}) => { const q = u.v.mas; if (q) OV.salta({ v: { x: q.x, y: q.y, ox: 0, oy: 0, oz: 0, act: q.a } }, s, { palabra: 1, c: '#fff0c0', t: 17, ...o }); };
function alientaMas(u, q, dt) { // en cada cuadro de combate: con el vínculo lleno le suben chispas doradas
  if (!conMas(u) || vinDe(u) < VINCULO.max || q.obra || modo !== 'lucha') return; if ((q.br = (q.br || 0) - dt) < 0) { q.br = .55; EF.suben(q.x, q.y, 'luz', 2, 1, .35); }
}

// ---- Lo que hace ella. Cada gesto usa las mismas formas que los hechizos: [forma, elemento o * si es el suyo, opciones, si va hasta donde está el otro] ----
const GESTO_MAS = {
  mordisco: ['golpe', '*', { s: 1.1 }, 1], topetazo: ['golpe', '*', { s: 1.35, k: .3 }, 1], puas: ['golpe', '*', { n: 2, s: .8 }, 1], ascua: ['linea', 'f', {}], escarcha: ['cielo', 'hie', { lluvia: 'lanza', n: 7 }], lametazo: ['cura', 'vida', {}, 1], limpieza: ['cura', 'a', {}, 1],
  zarpazo: ['golpe', 'san', { n: 3, s: 1.1 }, 1], aguijon: ['nova', 'v', {}, 1], descarga: ['cielo', 'tie', {}], cometa: ['cielo', '*', {}], tromba: ['nova', 'a', {}, 1], raices: ['nova', 't', {}, 1], marea: ['cura', 'a', {}, 1], reloj: ['aura', 'tie', {}, 1],
  caparazon: ['escudo', 'hie', {}, 1], grunido: ['rayos', 'som', { recto: 1 }], husmea: ['rayos', '*', { recto: 1 }], animo: ['aura', 'luz', {}, 1], brinco: ['aura', 'v', {}, 1], chispa: ['aura', 'tie', {}, 1], vigilia: ['escudo', 'luz', {}, 1],
};
async function haceTruco(e) { // anima lo que el motor ya ha decidido (suceso «masco»)
  const { u, w, k } = e, T = TRUCOS[k], q = u.v && u.v.mas; if (oculto(u) || !u.masc) return; if (k !== 'cruza') diario(`${moteMas(u)}, con ${nombreDe(u)}: <i>${T ? T.n : k === 'una' ? 'A una' : 'Un lametón'}</i>`); if (!q || !w || !w.v) return; if (k === 'cruza') return paraMas(e);
  const el = u.masc.el, C = EF.COL[el], X = w.v.x, Y = w.v.y, meta = w.v.act ? Math.min(1.1, w.v.act.alto * .5) : .6; q.obra = 1; try {
    if (k === 'una') { // detrás del golpe de su dueño, el suyo
      await saltaMas(q, junto(q, X, Y), el); q.a.una('attack', { v: 2.1, f: .03 }); q.dice = '¡A una!'; q.lado = q.lado === .4 ? -.5 : .4; await dormir(.06);
      const P = EF.alFrente(X, meta, Y, .45); EF.alza(...P, EF.ATLAS.garra, C[0], C[1], .85, { d: .36, r: q.lado, en: .02 }); EF.fogonazo(...P, el, .8); EF.chispas(X, meta, Y, el, 9, 3.4); EF.onda(X, Y, el, .8, .35); suena('golpe', .45); tween(.16, () => { }).then(() => vuelveMas(u));
    } else if (k === 'mimo') { await saltaMas(q, junto(q, X, Y, .5), 'vida'); q.a.una('attack', { v: 1.8, f: .03 }); await dormir(.08); const P = EF.alFrente(X, meta + .2, Y, .5); EF.alza(...P, EF.ATLAS.corazon, EF.cl('#ff8aa6', 1.3), EF.cl('#ff4a72'), .6, { d: .6, vy: .5, en: .06 }); EF.suben(X, Y, 'vida', 8, 11, .5); EF.onda(X, Y, 'vida', .9, .45); suena('mimo', .5); tween(.2, () => { }).then(() => vuelveMas(u));
    } else { // su truco: se crece, lo anuncia y lo hace
      const [f, g, o, va] = GESTO_MAS[k] || ['aura', 'luz', {}, 1], c = g === '*' ? el : g; diceMas(u, T.n, { t: 20, g: `${T.ico}|${T.c}` }); suena('trina', .6); EF.onda(q.x, q.y, c, .9, .4); await tween(.16, k => { q.z = 1 + k * .28; q.oy = Math.sin(k * Math.PI) * .22; }); q.oy = 0;
      if (va) await saltaMas(q, w === u ? [X - .34, Y + .4] : junto(q, X, Y), c); else q.a.rot = Math.atan2(X - q.x, Y - q.y);
      if (k === 'vigilia') { EF.columna(X, Y, 'luz', .9, 3.4, .7); M3.sacude(.4); suena('revive', .7); cartel(`${caraCria(u.masc)}<span><small>${moteMas(u)} no lo permite</small>${escapa(u.name)} sigue en pie</span>`, 'remate', 1500 / ritmo()); }
      const a = actorMas(u); if (va && w.side === u.side) { a.x = Math.round(X); a.y = Math.round(Y); } await EF.lanza(a, { n: T.n, r: [1, 6], fx: [], vfx: [f, c, o] }, Math.round(X), Math.round(Y), [{ x: Math.round(X), y: Math.round(Y) }]); suena(f === 'golpe' ? 'golpe' : f === 'cura' ? 'cura' : 'roce', .5); tween(.25, k => { q.z = 1.28 - k * .28; }); vuelveMas(u);
    }
  } catch (x) { anota(x, 'un truco'); q.obra = q.z = q.oy = 0; }
}
async function haceGrande(e) { // el gran truco: crece, sale su nombre y lo hace con los efectos de los poderes grandes
  const { u, sp, x, y } = e, q = u.v && u.v.mas; if (!q) return EF.lanza(u, sp, x, y, e.cells); const el = u.masc.el, a = actorMas(u), [f, c] = EF.receta(sp, a), C = EF.COL[c], propio = !sp.r[1], Z = crecida(q, f === 'golpe') - 1; q.obra = 1; q.vin = 0; pintaBotonMas(); cartel(`${caraCria(u.masc)}<span><small>${moteMas(u)}, a la orden de ${escapa(u.name)}</small>${sp.n}</span>`, 'remate', 1700 / ritmo()); suena('trina', .9); if (u.v.act) u.v.act.una('cheer', { v: 1.5 });
  try {
    EF.columna(q.x, q.y, 'luz', .7, 3, .6); EF.onda(q.x, q.y, c, 1.5, .5); EF.helice(q.x, q.y, C, { h: 1.6, r: .6, d: .4, v: 1.6, n: 3 }); q.a.una('cast', { v: 1.5, f: .04 }); await tween(.32, k => { q.z = 1 + k * Z; q.oy = Math.sin(k * Math.PI) * .45; }); q.oy = 0;
    if (f === 'golpe') await saltaMas(q, junto(q, x, y, .8), c, { d: .16, h: .9, an: .5 }); else if (f === 'salto') { q.monta = 1; tween(1.15, () => { }).then(() => { q.monta = q.z = 0; q.oy = 0; vuelveMas(u); }); } else if (propio) await saltaMas(q, [u.v.x - .3, u.v.y + .42], c); else q.a.rot = Math.atan2(x - q.x, y - q.y);
    let l = e.cells; if (/cura|escudo|aura/.test(f) && l.length > 1) { l = l.filter(c => { const w = F.at(c.x, c.y); return w && w.side === u.side; }); if (l.length < 2) l = [{ x, y }]; } const b = actorMas(u); if (propio || f === 'salto') { b.x = x; b.y = y; } M3.sacude(.3); await EF.lanza(b, sp, x, y, l); if (q.monta) return;
    if (f === 'golpe') { EF.estallido(x, y, c, .9, .8); M3.congela(.05); if (sp.n === GRANDES.rebusca(1, 't').n) EF.sueltos(x, .7, y, 'luz', 16, 3.6); } tween(.35, k => { q.z = 1 + (1 - k) * Z; }); vuelveMas(u);
  } catch (x) { anota(x, 'un gran truco'); q.obra = q.z = q.oy = q.monta = 0; }
}
// Para un golpe: sale a la vez que el ataque y lo recibe delante de su dueño
const cruzaMas = e => e.sale ||= (async () => { const { u, w } = e, q = u.v.mas, dx = w.v.x - u.v.x, dy = w.v.y - u.v.y, d = Math.hypot(dx, dy) || 1; q.obra = 1; await saltaMas(q, [u.v.x + dx / d * .62, u.v.y + dy / d * .62], u.masc.el, { d: .15, h: .55 }); q.a.rot = Math.atan2(dx, dy); q.a.una('cast', { v: 1.6, f: .04 }); })();
function salenAlPaso(l, e) { for (let i = l.indexOf(e) + 1; i > 0 && i < l.length && !/^(cast|turn)$/.test(l[i].t); i++) { const q = l[i]; if (q.t === 'masco' && q.k === 'cruza' && conMas(q.u) && !oculto(q.u)) protege('un truco', () => { cruzaMas(q); }); } }
async function paraMas(e) {
  const { u } = e, q = u.v.mas; await cruzaMas(e); const P = EF.alFrente(q.x, .7, q.y, .5); EF.domo(q.x, q.y, 'luz', 1, .5, { k: 1.2 }); EF.alza(...P, EF.SELLO.baluarte, EF.COL.luz[0], EF.COL.hie[1], 1, { d: .6, en: .04 }); EF.fogonazo(...P, 'hie', 1.1); EF.chispas(q.x, .7, q.y, 'luz', 14, 4); EF.onda(q.x, q.y, 'hie', 1.3, .45); M3.sacude(.25); suena('escudo', .8); q.a.una('hit', { v: 1.2, f: .03 }); diceMas(u, `¡Para ${cifra(e.v)}!`, { t: 23, c: '#bfe6ff', g: 'shield|hie' }); diario(`${moteMas(u)} se cruza y para <span class="sh">${cifra(e.v)}</span> a ${nombreDe(u)}`); q.mar = 1; tween(.5, () => { }).then(() => vuelveMas(u)); await dormir(.1);
}
function subeVinculo(e) { const q = e.u.v && e.u.v.mas; if (!q || oculto(e.u)) return; q.vin = e.v; pintaBotonMas(1); if (e.v < VINCULO.max) return; diceMas(e.u, '¡Gran truco listo!', { c: '#ffd76a', t: 20 }); EF.columna(q.x, q.y, 'luz', .5, 2.4, .6); EF.onda(q.x, q.y, 'luz', 1.1, .5); if (mio(e.u)) suena('bien', .8); }

// ---- Lo que se lee sin tocar nada: el aro del suelo y la burbuja con su truco, los turnos que le faltan y el vínculo ----
function marcasMas() { for (const u of F.units) if (conMas(u) && u.v.act && !u.dead && !u.v.fin && !oculto(u) && modo !== 'fin') { const q = u.v.mas, ll = vinDe(u) >= VINCULO.max; M3.marca(2, q.x, q.y, ll ? '#ffcf3f' : ELS[u.masc.el].c, .95, ll ? .4 : .34, 0, ll ? 1 : 0); } }
function rotulosMas(l) {
  if (modo !== 'lucha') return; for (const u of l) { if (!conMas(u) || u.dead) continue; const q = u.v.mas; if (q.obra || !q.a.g.visible) continue; const T = TRUCOS[u.masc.tr], G = granDe(u), v = vinDe(u), ll = v >= VINCULO.max, mar = mareadaMas(u), f = faltaTruco(u), [px, py] = M3.pantalla(q.x, (q.a.alto + (q.a.look.y || 0)) * q.a.g.scale.y + .12, q.y), late = ll || f === 0 && !mar;
    const bx = Math.max(21, Math.min(innerWidth - 21, px + (u.side ? 15 : -15))), by = py - 8; OV.burbuja(bx, by, { g: ll ? `${G.ico}|${G.vfx[1]}` : `${T.ico}|${T.c}`, m: VINCULO.max, v, n: ll || !f ? '' : f, late: late && !mar, gris: mar }); if (mar) { const t = performance.now() / 420; for (let i = 0; i < 3; i++) { const a = t + i * 2.1; OV.texto('★', px + Math.cos(a) * 15, py + 22 + Math.sin(a) * 5, 13, '#ffe36b', { borde: 3 }); } }
  }
}

// ---- Su botón, encima de la barra: con el vínculo lleno manda el gran truco; si no, cuenta qué va a hacer ----
const faltaVinculo = u => { const m = u.mem.mas, n = VINCULO.max - m.v; return m.mar ? `${moteMas(u)} está recuperándose del golpe: estará lista en tu próximo turno.` : `A ${moteMas(u)} le ${n === 1 ? 'falta 1 punto' : `faltan ${n} puntos`} de vínculo para su gran truco.`; };
const AROMAS = n => { const P = Math.PI * 2, c = (f, r) => `${(36 + Math.sin(f * P) * r).toFixed(1)} ${(36 - Math.cos(f * P) * r).toFixed(1)}`; return `<svg viewBox="0 0 72 72" aria-hidden="true">${Array.from({ length: VINCULO.max }, (_, i) => `<path d="M${c((i + .08) / VINCULO.max, 32)}A32 32 0 0 1 ${c((i + .92) / VINCULO.max, 32)}" class="${i < n ? 'on' : ''}"/>`).join('')}</svg>`; };
function pintaBotonMas(sube) {
  const b = $('bmas'), u = LU && LU.u; if (!b) return; const si = modo === 'lucha' && !!(u && u.masc && u.mem.mas) && !u.dead && !LU.rep; b.hidden = !si; document.body.classList.toggle('conmas', si); if (!si) return void document.body.classList.remove('masdice'); const v = vinDe(u), mar = mareadaMas(u), ll = v >= VINCULO.max, sp = granDe(u), yo = miTurno() && F.cur === u, sel = yo && LU.hz === sp, T = TRUCOS[u.masc.tr], f = faltaTruco(u);
  b.className = `${ll && !mar ? 'lleno' : ''} ${ll && yo && !mar ? 'ya' : ''} ${sel ? 'sel' : ''} ${mar ? 'mareada' : ''}`; b.setAttribute('aria-label', ll ? `Gran truco: ${sp.n}` : `Mascota: vínculo ${v} de ${VINCULO.max}`); ponH('bmas', `${AROMAS(v)}${caraCria(u.masc)}<em>${ll ? icoHtml('comun', sp.ico, sp.vfx[1]) : icoTruco(T)}${ll || !f ? '' : `<b>${f}</b>`}</em>${sel ? `<span>${sp.r[1] ? 'Elige objetivo' : 'Toca otra vez'}</span>` : ll && yo && !mar ? `<span>${sp.n}</span>` : ''}`); document.body.classList.toggle('masdice', !!b.querySelector('span')); if (sube) { b.classList.remove('late'); void b.offsetWidth; b.classList.add('late'); }
}
AC.gran = () => { const u = LU && LU.u, b = $('bmas'), sp = u && granDe(u); if (!sp || !b || b.hidden) return; if (miTurno() && F.cur === u && (LU.hz === sp || conVinculo(u))) { quitaFicha(); if (LU.hz === sp && !sp.r[1]) return void lanza(sp, u.x, u.y); return eligeHechizo(u.spells.indexOf(sp)); } if ($('fichilla').hidden || matchMedia('(hover: hover)').matches) { suena('clic'); ponFicha(TIP.masc(), b); anclaTip = b; } else quitaFicha(); };
const lineasMas = (h, m, u, corto) => { // qué hace en combate: vale para la ficha y para la ventana de mascotas. u: la unidad, si se está luchando. corto: sin los trucos ni el don, que allí ya se cuentan aparte
  const q = u && u.mem.mas, cz = q ? CRUZA.cada - (q.n - q.cz) : 0, n = cifra(valorMas(h, AUNA * poMas(h, m), m.el)), l = [];
  const truco = (tr, i) => { const T = TRUCOS[tr], f = u && !i ? faltaTruco(u) : ''; return [icoTruco(T), `<b>${T.n}</b>${f === '' ? '' : f ? `, dentro de ${turnos(f)}` : ', en este turno'}. ${textoTruco(h, tr, m)}`]; };
  l.push([icoUi('duelo'), `<b>A una.</b> Cuando su dueño ataca, salta sobre el mismo enemigo: ${n} de daño, ${cuantasUna(m.et) > 1 ? 'dos veces' : 'una vez'} por turno. Si cura, lame a quien peor haya quedado.`]);
  if (!corto) { l.push(truco(m.tr, 0)); if (m.et > 1) l.push(truco(m.tr2, 1)); l.push([icoTruco(DON_MAS[m.don]), `<b>${DON_MAS[m.don].n}</b>, su don. ${ayudaHtml(h, m)}`]); }
  l.push([icoUi('escudo'), `<b>Se cruza</b>${q ? q.mar ? ', pero ahora está mareada' : cz > 0 ? `, dentro de ${turnos(cz)}` : ', lista' : ''}. Si un golpe le quita a su dueño más del ${CRUZA.de * 100} % de la vida, para un ${Math.round(CRUZA.para[m.et] * 100)} % y se queda mareada un turno.`]);
  if (!corto) { const sp = granTruco(m); l.push([icoHtml('comun', sp.ico, sp.vfx[1]), `<b>${sp.n}</b>, su gran truco. ${sp.d}`]); } return l.map(([i, t]) => `<li>${i}<span>${t}</span></li>`).join('');
};
TIP.masc = () => { const u = LU && LU.u; if (!u || !u.masc || !u.mem.mas) return ''; const m = u.masc, v = vinDe(u); return `<div class="ficha f-mas"><header>${caraCria(m)}<div><b>${moteMas(u)}</b><small>Nivel ${m.nv} · ${ETAPAS[m.et]} · acompaña a ${escapa(u.name)}</small></div></header><ul class="fx">${lineasMas(u.hero, m, u)}</ul><p class="${v >= VINCULO.max ? 'si' : 'mut'}">Vínculo ${v} de ${VINCULO.max}. ${v >= VINCULO.max ? 'En tu turno, toca su retrato y elige a quién.' : 'Sube cada turno, al atacar a una y al parar un golpe. Lleno, permite el gran truco, que no gasta PA.'}</p></div>`; };
Object.assign(CONSEJOS, { mascota: 'Tu mascota pelea contigo: salta sobre quien golpees, hace su truco sola y se cruza ante los golpes fuertes. Toca su retrato, aquí al lado, para ver qué prepara.', vinculo: '¡Vínculo lleno! Toca el retrato de tu mascota, elige a quién y hará su gran truco. No gasta PA.' });
function consejoMas(u) { if (!u.masc || !u.mem.mas || document.querySelector('.consejo')) return; if (conVinculo(u)) aConsejo('vinculo'); else if (F.round < 4) aConsejo('mascota'); }
function finManada(hs) { // al acabar: lo que ha aportado cada una
  const l = hs.filter(u => u.masc && u.mem.mas).map(u => { const m = u.mem.mas, q = [m.d && `<b>${cifra(m.d)}</b> de daño`, m.c && `<b>${cifra(m.c)}</b> en curas y escudos`, m.z && `${plural(m.z, 'golpe parado', 'golpes parados')} (<b>${cifra(m.p)}</b>)`, m.g && plural(m.g, 'gran truco', 'grandes trucos')].filter(Boolean); return q.length ? `<li>${caraCria(u.masc)}<span><b>${moteMas(u)}</b>${q.join(' · ')}</span></li>` : ''; }).join(''); return l ? `<ul class="manada">${l}</ul>` : '';
}
