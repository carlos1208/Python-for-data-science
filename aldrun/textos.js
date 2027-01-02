// Textos del juego: convierte las reglas (hechizos, estados, objetos, unidades) en fichas legibles.
const escapa = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const cifra = n => Math.round(n).toLocaleString('es');
const turnos = t => t >= 90 ? 'todo el combate' : `${t} turno${t > 1 ? 's' : ''}`, plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;
const conSigno = v => (v > 0 ? '+' : '−') + cifra(Math.abs(v));
const elDe = (e, u) => e === '*' ? u.el : e, elHtml = (e, u) => { const k = ELS[elDe(e, u)]; return `<b style="color:${k.c}">${k.n.toLowerCase()}</b>`; };
// Mejoras sueltas: qué suman y con qué icono se ven
const MEJORAS = {
  dp: ['% de daño', 'pow'], res: ['% de resistencia', 'res'], crit: ['% de crítico', 'crit'], pa: [' PA', 'pa'], pm: [' PM', 'pm'], ran: [' de alcance', 'ran'], eva: ['% de esquiva', 'agi'], esp: ['% de daño devuelto', 'arma'],
  robo: ['% de vida robada', 'vida'], cur: ['% a las curas que hace', 'cura'], esc: ['% a los escudos que pone', 'escudo'], recu: ['% de curas recibidas', 'cura'], vul: ['% de daño recibido', 'fl'], firme: ['', 'candado'], inv: ['', 'huir'],
};
const textoMejora = (s, v) => s === 'inv' ? 'Invisible' : s === 'firme' ? 'Firme: nadie puede moverlo ni retenerlo' : conSigno(v) + (MEJORAS[s] ? MEJORAS[s][0] : ' ' + s);
const mejoraMala = b => b.s === 'dot' || b.s === 'est' && EST[b.id].malo || b.s !== 'est' && b.s !== 'sh' && (b.s === 'vul' ? b.v > 0 : b.v < 0);

// ---- Efectos: cada uno da una línea; los que son a medida (fn) se cuentan en la descripción del hechizo ----
function textoEfecto(f, u, F, sp, dentro) {
  const g = sp && F !== SIN_COMBATE ? F.gasto(u, sp) : 0, para = f.self ? ' para ti' : '', c = { sp, gastado: g }, rec = CLS[u.cls] && CLS[u.cls].rec, nr = rec ? rec.n : 'recurso';
  switch (f.k) {
    case 'dmg': {
      const d = F.calc(u, f, undefined, c), w = f.w ?? .12, x = [];
      if (f.rec) x.push(`más ${cifra(F.calc(u, { ...f, rec: 0, p: f.rec }))} por punto de ${nr} gastado`);
      if (f.con) { const n = EST[f.con].n; if (f.mas) x.push(`${conSigno(f.mas)} % si tiene ${n}`); if (f.cada) x.push(`${conSigno(f.cada)} % por acumulación de ${n}`); if (f.come) x.push(`y consume ${n}`); }
      if (f.yo) { const n = EST[f.yo].n; if (f.yoMas) x.push(`${conSigno(f.yoMas)} % si tienes ${n}`); if (f.yoCada) x.push(`${conSigno(f.yoCada)} % por cada ${n} que tengas`); }
      if (f.rem) x.push(`${conSigno(f.rem[1])} % si le queda menos del ${f.rem[0]} % de vida`);
      if (f.pv) x.push(`incluye un ${f.pv} % de tu vida máxima`);
      if (f.ls) x.push(`recuperas el ${Math.round(f.ls * 100)} % en vida`);
      return [elDe(f.e, u), `<b class="n">${cifra(d * (1 - w))}–${cifra(d * (1 + w))}</b> de daño de ${elHtml(f.e, u)}${x.length ? `<small>${x.join(' · ')}</small>` : ''}`];
    }
    case 'dot': return [elDe(f.e, u), `<b class="n">${cifra(F.calc(u, f))}</b> de daño de ${elHtml(f.e, u)} por turno, ${turnos(f.t)}`];
    case 'heal': case 'shield': {
      const cura = f.k === 'heal', k0 = cura ? u.cur * (1 + (F.sum(u, 'cur') + F.num(u, 'cura', { sp, o: {} })) / 100) : u.esc * (1 + (F.sum(u, 'esc') + F.num(u, 'escudo', {})) / 100), k = k0 * (sp ? 1 + F.compas(u, sp) / 100 : 1), v = F.bruto(u, f, g) * k, x = [];
      if (f.rec || f.recv) x.push(`más ${cifra(F.bruto(u, { ...f, p: f.rec || 0, pv: f.recv || 0, rec: 0, recv: 0 }) * k)} por punto de ${nr} gastado`);
      return [cura ? 'cura' : 'escudo', `${cura ? 'Cura' : 'Escudo de'} <b class="n">${cifra(v)}</b>${para}${cura ? '' : `, ${turnos(f.t)}`}${x.length ? `<small>${x.join(' · ')}</small>` : ''}`];
    }
    case 'buff': return [(MEJORAS[f.s] || [0, 'pow'])[1], `${textoMejora(f.s, f.v)}${f.foe ? ' al enemigo' : para}, ${turnos(f.t)}`];
    case 'est': {
      const E = EST[f.id]; if (!E || E.oculto) return null; let x = E.d;
      if (E.dot) x = `${cifra(F.calc(u, { k: 'dot', e: E.dot === '*' ? u.el : E.dot, p: f.p || E.p }))} de daño por turno y acumulación.`; else if (E.hot) x = `Cura ${cifra((f.p || E.p) * u.du * F.sana(u) * u.cur)} por turno y acumulación.`;
      return ['est:' + f.id, `${E.malo ? 'Pone' : 'Da'} <b>${E.n}</b>${f.n > 1 ? ` ×${f.n}` : ''}${para}, ${turnos(f.t || E.t)}<small>${x}</small>`];
    }
    case 'quita': return ['cura', f.id === 'malos' ? `Limpia ${f.n > 5 ? 'todos los estados negativos' : plural(f.n, 'estado negativo', 'estados negativos')}` : `Quita ${EST[f.id].n}`];
    case 'gana': return ['rec', `Da ${f.n} de ${nr}`];
    case 'zone': { const l = f.fx.map(q => textoEfecto(q, u, F, null, 1)).filter(Boolean).map(q => q[1]); return [f.z === 'trap' ? 'reto' : 'dun', `${f.z === 'trap' ? 'Trampa: salta cuando la pisa un enemigo' : `Glifo de ${turnos(f.t)}: actúa sobre quien empiece ahí su turno`}, radio ${f.n}${l.length ? `<small>${l.join(' · ')}</small>` : ''}`]; }
    case 'sum': { if (f.mob) return ['team', 'Llama a un aliado']; const d = SUMMONS[f.id]; return ['team', `Invoca a <b>${d.n}</b>: ${cifra(u.mhp * d.hp)} de vida, ${d.pa} PA y ${d.pm} PM${d.vida ? `, durante ${turnos(d.vida)}` : ''}${d.sp.length ? `<small>${d.sp.map(s => s.n).join(' · ')}</small>` : ''}`]; }
    case 'push': return ['ini', `Empuja ${plural(f.n, 'casilla')}${dentro ? '' : '<small>Si choca contra algo, recibe daño extra</small>'}`];
    case 'pull': return ['ini', `Atrae ${plural(f.n, 'casilla')}`];
    case 'rpa': return ['pa', `Quita ${f.n} PA en su próximo turno`]; case 'rpm': return ['pm', `Quita ${f.n} PM en su próximo turno`];
    case 'tp': return ['ini', 'Te lleva a la casilla elegida']; case 'swap': return ['ini', 'Cambias de sitio con el objetivo'];
    case 'cost': return ['vida', `Te cuesta un ${f.v} % de tu vida`];
  }
  return null;
}
// Dibujo de la forma de un hechizo sobre la cuadrícula
function dibujoArea(a) {
  if (!a) return ''; const [t, n] = a, l = []; if (t === 'l') for (let i = 0; i < n; i++) l.push([i - (n - 1) / 2, 0]); else for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.abs(i) + Math.abs(j) <= n && (t !== 'x' || !i || !j)) l.push([i, j]);
  const m = t === 'l' ? n / 2 + .5 : n + .5, r = m * 1.42;
  return `<svg class="area" viewBox="${-r * 1.02} ${-r * .56} ${r * 2.04} ${r * 1.12}" aria-hidden="true">${l.map(([x, y]) => { const X = (x - y) * .707, Y = (x + y) * .36; return `<path d="M${X.toFixed(2)} ${(Y - .3).toFixed(2)}l.6.3-.6.3-.6-.3z" fill="${x || y || t === 'l' ? '#ff9a5c' : '#ffe08a'}"/>`; }).join('')}</svg>`;
}
const ZONAS = { c: n => `Área: rombo de ${n}`, x: n => `Área: cruz de ${n}`, l: n => `Área: línea de ${n}` };
const icoRec = cls => icoHtml(cls, CLS[cls].rec.ico, CLS[cls].rec.c);
const icoLinea = (k, u) => k === 'rec' ? icoRec(u.cls) : k.startsWith('est:') ? icoEstado(k.slice(4)) : icoUi(k);
// Datos de cabecera de un hechizo: coste, alcance, recarga…
function datosHechizo(sp, u, F = SIN_COMBATE) {
  const rec = CLS[u.cls] && CLS[u.cls].rec, r1 = F.range(u, sp), l = [sp.masc ? '<span class="rc">Gasta el vínculo</span>' : `<span class="pa">${F.ap(u, sp)} PA</span>`, r1 ? `<span>Alcance ${sp.r[0] === r1 ? r1 : `${sp.r[0]}–${r1}`}</span>` : '<span>Sobre ti</span>'];
  if (rec && sp.gasta) l.push(`<span class="rc">Gasta ${sp.gasta} de ${rec.n}</span>`); if (rec && sp.todo) l.push(`<span class="rc">Gasta ${sp.todo === true ? `todo tu ${rec.n}` : `hasta ${sp.todo} de ${rec.n}`}</span>`); if (rec && sp.gana) l.push(`<span class="rg">+${sp.gana} de ${rec.n}</span>`);
  if (sp.cd) l.push(`<span>Recarga ${turnos(sp.cd)}</span>`); if (sp.pt && !sp.masc) l.push(`<span>${sp.pt === 1 ? 'Una vez' : sp.pt + ' veces'} por turno</span>`); if (sp.lin) l.push('<span>En línea recta</span>'); if (sp.nl && !sp.masc) l.push('<span>Sin línea de visión</span>'); if (sp.a) l.push(`<span>${ZONAS[sp.a[0]](sp.a[1])}</span>`);
  return l.join('');
}
const efectosHechizo = (sp, u, F = SIN_COMBATE) => sp.fx.map(f => textoEfecto(f, u, F, sp)).filter(Boolean).map(([k, h]) => `<li>${icoLinea(k, u)}<span>${h}</span></li>`).join('');
// Hasta cuándo se tiene el remate básico: hasta que la senda enseñe algo propio en lo que gastar el recurso
const hastaRemate = u => { const c = CLS[u.cls], e = c.esp.find(q => q.id === u.esp), l = (e ? e.sp : c.esp.flatMap(q => q.sp)).filter(s => s.todo || s.gasta).map(s => s.lv); return `Lo tendrás hasta que ${e ? 'tu senda' : 'la senda que elijas'} te enseñe el suyo${e ? `, al nivel ${Math.min(...l)}` : ''}.`; };
function fichaHechizo(sp, u, F = SIN_COMBATE, pie = '') {
  const c = CLS[u.cls], de = sp.masc ? 'Gran truco de su mascota' : sp.arma ? 'Ataque básico' : sp.base ? 'Remate básico' : sp.esp ? 'Hechizo de senda' : 'Hechizo de clase', fx = efectosHechizo(sp, u, F);
  return `<div class="ficha"><header>${ranura(sp, u, { suelta: 1 })}<div><b>${sp.n}</b><small>${c ? de : ''}</small></div>${dibujoArea(sp.a)}</header><div class="datos">${datosHechizo(sp, u, F)}</div>${fx ? `<ul class="fx">${fx}</ul>` : ''}${sp.d ? `<p>${sp.d}</p>` : ''}${sp.ese ? textoPotencia(u.hero, sp.n) : ''}${sp.base && c ? `<p class="mut">${hastaRemate(u)}</p>` : ''}${pie}</div>`;
}
// Icono de un hechizo dentro de su marco. o: suelta (sin botón), tecla, n (índice), clases, cd, pa
function ranura(sp, u, o = {}) {
  const cls = u.cls, ico = sp.arma ? icoObjeto({ s: 'arma', t: 0, e: u.el, ...(u.hero && u.hero.eq.arma), ...(u.hero && formasDe(u.hero)[0] ? { w: formaArma(u.hero) } : {}) }) : sp.ico ? icoHechizo(sp, cls, u.el) : icoUi(elDe((sp.fx.find(f => f.e) || {}).e || 'pow', u));
  const den = `${ico}${sp.niv > 1 ? `<i class="nv">${sp.niv}</i>` : ''}${sp.ese ? '<i class="pot"></i>' : ''}${o.cd ? `<em>${o.cd}</em>` : ''}${o.tecla ? `<kbd>${o.tecla}</kbd>` : ''}${o.suelta ? '' : `<u>${o.pa ?? sp.ap}</u>`}`;
  return o.suelta ? `<span class="ran">${den}</span>` : `<button class="ran ${o.clases || ''}" data-s="${o.n}" aria-label="${sp.n}, ${o.pa ?? sp.ap} PA">${den}</button>`;
}

// ---- Estados, unidades y objetos ----
function icoMejora(b) { // icono con su número para barras de vida y fichas
  if (b.s === 'est') return `<span class="mej">${icoEstado(b.id)}${b.k > 1 ? `<i>${b.k}</i>` : ''}</span>`;
  return `<span class="mej ${mejoraMala(b) ? 'mala' : ''}">${icoUi(b.s === 'dot' ? b.e : (MEJORAS[b.s] || [0, 'pow'])[1])}</span>`;
}
const mejorasVisibles = u => (u.buffs || []).filter(b => b.s !== 'sh' && b.s !== 'huella' && b.s !== 'temple' && !(b.s === 'est' && EST[b.id].oculto) && !(b.s === 'firme' && b.t > 90));
const textoEstado = b => b.s === 'est' ? `<b style="color:${EST[b.id].c}">${EST[b.id].n}${b.k > 1 ? ' ×' + b.k : ''}</b> ${EST[b.id].dot ? `${cifra(b.v * b.k)} de daño por turno.` : EST[b.id].hot ? `Cura ${cifra(b.v * b.k)} por turno.` : EST[b.id].d}` : b.s === 'dot' ? `<b>${b.n}</b> ${cifra(b.v)} de daño por turno.` : `${b.n ? `<b>${b.n}.</b> ` : ''}${textoMejora(b.s, b.v)}`;
const nomEl = k => `${k === 't' ? 'la' : 'el'} <b style="color:${ELS[k].c}">${ELS[k].n.toLowerCase()}</b>`, elementoHtml = (e, tu) => `<p class="elem">${icoUi(e)}<span>${tu ? 'Elemento' : 'Es de'} <b style="color:${ELS[e].c}">${ELS[e].n.toLowerCase()}</b>. Le hace más daño ${nomEl(ELS[e].op)} y menos ${nomEl(venceA(e))}.</span></p>`;
const ruedaHtml = () => `<div class="rueda">${['a', 'f', 't', 'v', 'a'].map(k => `<span style="color:${ELS[k].c}">${icoUi(k)}${ELS[k].n}</span>`).join('<i>▸</i>')}</div>`;
const mecHtml = u => { const M = mecDe(u); return M ? `${u.ras ? `<div class="mec"><b>${icoUi('muerte')}${RASGOS[u.ras][0]}</b><p>${RASGOS[u.ras][1]}</p></div>` : ''}<div class="mec"><b>${icoUi('peligro')}${M.n}</b><p>${M.d}</p><p class="si">${M.c}</p><p class="${u.mem && u.mem.furia ? 'no' : 'mut'}">${u.mem && u.mem.furia ? 'Enfurecido' : `Con menos del ${FURIA * 100} % de vida se enfurece`}: ${M.f[0].toLowerCase() + M.f.slice(1)}</p></div>` : ''; };
function fichaUnidad(u, F, extra = '') {
  const e = u.hero && sendaDe(u.hero), sh = F ? F.sum(u, 'sh') : 0, vis = mejorasVisibles(u), hp = u.v && F ? u.v.hp : u.hp, rol = { bruto: 'Bruto', tirador: 'Tirador', mago: 'Mago', tanque: 'Coloso', veloz: 'Veloz', sanador: 'Sanador', boss: 'Jefe' }[u.role];
  return `<div class="ficha"><header><div><b>${escapa(u.name)}</b><small>Nivel ${u.lvl}${u.hero ? ` · ${CLS[u.cls].n}${e ? `, ${e.n}` : ''}` : rol ? ` · ${rol}` : u.owner ? ' · Invocación' : ''}</small></div></header>
    <div class="vidita"><i style="width:${Math.max(0, hp / u.mhp * 100)}%"></i>${sh ? `<i class="sh" style="width:${Math.min(100, sh / u.mhp * 100)}%"></i>` : ''}<span>${cifra(hp)} / ${cifra(u.mhp)}${sh ? ` · ${cifra(sh)} de escudo` : ''}</span></div>
    ${extra}<div class="datos"><span class="pa">${u.mpa} PA</span><span class="pm">${u.mpm} PM</span><span title="Resistencia">${icoUi('res')}${Math.round(Math.min(75, u.res[u.el] + (F ? F.sum(u, 'res') : 0)))} %</span></div>${elementoHtml(u.el)}${mecHtml(u)}${fichaMascota(u)}${textoHuella(u, F)}
    ${vis.length ? `<ul class="fx">${vis.map(b => `<li>${icoMejora(b)}<span>${textoEstado(b)} <small class="t">${b.t >= 90 ? '' : turnos(b.t)}</small></span></li>`).join('')}</ul>` : ''}</div>`;
}
const lineasObjeto = (it, comp) => { const a = itemStats(it), b = comp ? itemStats(comp) : {}; return [...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => { const d = (a[k] || 0) - (b[k] || 0); return `<li>${icoUi({ pow: 'pow', fl: 'fl', crit: 'crit', res: 'res', pa: 'pa', pm: 'pm', ran: 'ran', ini: 'ini' }[k] || k)}<span><b class="n">+${a[k] || 0}</b> ${SN[k]}${comp && d ? ` <b class="${d > 0 ? 'sube' : 'baja'}">${conSigno(d)}</b>` : ''}</span></li>`; }).join(''); };
const casillaObjeto = (it, atr = '', cl = '', caras = '') => `<button class="obj ${brilloObj(it)} ${cl}" style="--q:${QUAL[it.q].c}" ${atr} aria-label="${itemName(it)}, ${QUAL[it.q].n}, nivel ${TIERS[it.t]}">${icoObjeto(it)}<small>${TIERS[it.t]}</small>${caras}</button>`;
// A quién le viene bien una pieza, de un vistazo: la cara de cada uno del grupo con cuánto gana o pierde si se la pone
const cuantoMejora = q => q.puesta ? 'Puesta' : q.no ? 'No la usa' : q.sin ? 'Nueva' : Math.abs(q.d) < .005 ? 'Igual' : q.d >= 1 ? `×${(1 + q.d).toLocaleString('es', { maximumFractionDigits: 1 })}` : `${q.d > 0 ? '+' : '−'}${Math.max(1, Math.min(q.d < 0 ? 99 : 1e9, Math.round(Math.abs(q.d) * 100)))} %`;
const claseMejora = q => q.puesta ? 'pu' : q.no ? 'lv ig' : (q.lv ? 'lv ' : '') + (q.dv > .01 ? 'si' : q.dv < -.01 ? 'no' : 'ig'), diceMejora = q => `${q.h.name}: ${q.no ? 'su clase no lleva esa arma' : q.lv ? `le falta nivel, pide el ${q.lv}` : q.puesta ? 'la lleva puesta' : q.sin ? 'no lleva nada en ese sitio' : q.dv > .01 ? `le mejora un ${cuantoMejora(q)}` : q.dv < -.01 ? 'lleva algo mejor' : 'le da igual'}`;
const paraQuien = it => `<span class="sirve">${aQuien(it).map(q => `<i class="${claseMejora(q)}" role="img" aria-label="${escapa(diceMejora(q))}">${RETRATO.cara(q.h)}<b>${q.no ? 'No' : q.lv ? `Nv. ${q.lv}` : cuantoMejora(q)}</b></i>`).join('')}</span>`;
const carasMejora = it => { const l = sirveA(it); return l.length ? `<span class="le-va">${l.map(q => RETRATO.cara(q.h)).join('')}</span>` : ''; }; // en las casillas pequeñas, solo la cara de quien gana con ella
const filasMejora = (it, acc) => `<div class="gana">${aQuien(it).map(q => `<div class="${claseMejora(q)}">${RETRATO.cara(q.h)}<span><b>${escapa(q.h.name)}</b><small>${q.no ? `${CLS[q.h.cls].n}: lleva ${listaO(formasDe(q.h).map(w => ARMAS[w].n.toLowerCase()))}` : q.lv ? `Nivel ${q.h.lvl}: pide el ${q.lv}` : q.puesta ? 'La lleva puesta' : q.sin ? 'No lleva nada aquí' : `Lleva ${itemName(q.h.eq[it.s])}`}${q.conj && !q.no ? `. ${q.conj < 0 ? 'Rompe un conjunto' : 'Suma para un conjunto'}` : ''}</small></span><u>${cuantoMejora(q)}</u>${acc ? acc(q) : ''}</div>`).join('')}</div>`;
// Las armas: qué forma se enseña, lo que da y quién la lleva. Las que se adaptan toman la de su dueño o, si están sueltas, la del héroe elegido
const listaO = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' o ' + l[l.length - 1] : l[0] || '', formaVista = it => { if (ARMAS[it.w]) return it.w; if (!G || !G.heroes.length) return ''; const c = it.z && esencia(it.z), h = G.heroes.find(h => h.eq.arma === it) || c && G.heroes.find(h => h.cls === c.cls) || heroeP(); return h ? formaLibre(h) : ''; };
const alcanceArma = A => A.alc[1] < 2 ? 'cuerpo a cuerpo' : `de ${A.alc[0]} a ${A.alc[1]} casillas`, rindeArma = A => A.va.split(' ').map(r => ROL[r].n.toLowerCase()).join(' y ');
function formaHtml(it) { const w = it.s === 'arma' && formaVista(it), A = ARMAS[w]; if (!A) return ''; const c = CLASSES.filter(k => ARMAS_DE[k.id] && ARMAS_DE[k.id].includes(w)).map(k => k.n); return `<div class="forma-a">${icoForma(w, it.t, it.e)}<span><b>${A.n}</b><small>${A.d} Golpe ${alcanceArma(A)}.</small><small class="mut">${formaFija(it) ? `La llevan ${listaY(c)}.` : 'Se adapta a quien la lleva: toma la forma que elija en la forja.'}</small></span></div>`; }
const brilloObj = it => (it.q === UNICO ? 'unico' : it.q === ANCESTRAL ? 'ancestral' : especial(it) ? especial(it).cls : '') + (it.z ? ` declase cl${it.z[0]}` : '');
const poderHtml = it => { const a = esAncestral(it), z = especial(it); if (!a && !z && !esUnico(it)) return ''; const p = z ? z.p(it) : a ? poderTesoro(it) : poderDe(it.t, it.s); return `<div class="poder-u ${a ? 'anc' : z ? z.cls : ''}">${z && z.icp ? z.icp(it) : icoHtml('comun', p.ico, QUAL[it.q].c)}<span><b>${p.n}</b><small>${p.d}</small></span></div>`; };
function fichaObjeto(it, h) { // con comparación frente a lo que lleva puesto h
  const puesto = h && h.eq[it.s], comp = puesto && puesto !== it ? puesto : null, n = h ? Object.values(h.eq).filter(x => x && x.t === it.t).length : 0;
  return `<div class="ficha"><header><span class="obj ${brilloObj(it)}" style="--q:${QUAL[it.q].c}">${icoObjeto(it)}</span><div><b style="color:${QUAL[it.q].c}">${itemName(it)}</b><small>${QUAL[it.q].n} ${IEL[it.e]} · nivel ${TIERS[it.t]}${esAncestral(it) ? ` · temple ${it.k}` : especial(it) ? especial(it).det(it) : ''}</small></div></header>${formaHtml(it)}${poderHtml(it)}${eseHtml(it, h)}<ul class="fx">${lineasObjeto(it, h && !(puesto === it) ? comp : null)}</ul>${puesto === it ? rangoFicha(h, it.s) : ''}${gemasFicha(it, puesto === it)}${comp ? `<p class="mut">Los números de color, comparados con lo que lleva ${escapa(h.name)}.</p>` : ''}${esAncestral(it) ? legadoHtml(tesoroDe(it), h ? Object.values(h.eq).filter(x => x && esAncestral(x) && mazDePieza(x) === mazDePieza(it)).length : undefined) : especial(it) && especial(it).html ? especial(it).html(it, h) : ''}${h ? `<p>Conjunto ${SETS[it.t]}: ${escapa(h.name)} lleva ${n} de 8.</p>` : ''}</div>`;
}
const chipRol = r => { const R = ROL[r]; return R ? `<span class="rol" style="--c:${R.c}">${icoHtml('comun', R.ico, R.c)}${R.n}</span>` : ''; };
