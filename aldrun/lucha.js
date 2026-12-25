// Lucha: une el motor de combate con el mundo 3D. Colocación, turnos, apuntado, animación de los sucesos y recompensas.
let F = null, LU = null; // F = combate del motor; LU = lo que añade la pantalla: { foes, reto, r, sala, dif, auto, hz, alc, casillas, u, vivo, bando, duelo, ido (ya se ha dejado y se vuelve al mapa) }
// En compañía (LU.vivo, ver sala.js) puedo estar en cualquiera de los dos bandos y llevar solo a algunos héroes. En un duelo, un rival invisible no se ve
const bando = () => LU && LU.bando || 0, ene = u => u.side !== bando(), mio = u => !!u && !!u.hero && !u.k && (LU && LU.vivo ? u.amo === LU.vivo.yo : u.side === 0), oculto = u => !!(LU && LU.duelo && !LU.rep) && ene(u) && !u.dead && F.sum(u, 'inv') > 0;
const miTurno = () => modo === 'lucha' && !ocupado && F && !F.over && mio(F.cur);
const PERFIL = [1.75, -.2]; // hacia dónde mira cada bando al empezar

async function empiezaLucha(foes, o = {}) {
  try { await montaLucha(foes, o); } catch (e) { anota(e, 'el comienzo del combate'); if (o.vivo) EV.no = o.vivo.x.s; document.body.classList.remove('cine'); await interrumpe(); }
}
async function interrumpe() { ocupado = true; if (LU) LU.ido = 1; if (LU && LU.arena && !LU.rep) protege('la arena', anulaPista); aviso('El combate se ha parado por un fallo del juego. No pierdes nada: inténtalo otra vez.', 'mal'); await llega(); }
async function montaLucha(foes, o) { // o.vivo: combate en compañía, que ya trae a los suyos y a los enemigos
  const V = o.vivo, tarde = V && V.x.p, azar = V ? V.x.s : Math.random() * 1e6 | 0; ocupado = true; cierra(1); suena('cuerno'); await telon(1); await cargaRegion(o.r ?? G.r, V ? V.gente : undefined); vacia(); if (o.arena) escenarioArena(V.x.s); else if (o.sala || V) escenario(o.r, ...(V ? V.sitio : [0, 0]), o.sala); M3.rejilla.value = o.sala ? 0 : .6; CAM.libre = 0; CAM.u = null;
  F = V ? montaCombate(V.m, V.x) : o.hist ? preparaHist(new Fight(mapa, conElixir(tropa(grupo()), o.r ?? G.r).concat(o.hist.ali), foes), o.hist) : new Fight(mapa, conElixir(tropa(grupo()), o.r ?? G.r), foes); if (o.arena && V.x.p) ponSitios(F, V.x.p); if (V) foes = F.units.filter(u => !u.hero); LU = { r: G.r, sala: 0, dif: 0, ...o, foes, reto: o.duelo || o.hist ? null : CHALLENGES[azar % CHALLENGES.length], auto: 0, hz: null, alc: null, jefe: foes.find(u => u.boss), r0: G.r, hilo: 0, quieto: 0, ahora: '' }; LU.u = F.units.find(mio) || F.units.find(u => !ene(u)) || F.units[0];
  for (const u of F.units) planta(u); $('diario').innerHTML = $('diario').className = ''; modo = 'previa'; pintaHud(); ponMusica(LU.jefe ? 'jefe' : 'lucha', LU.r); if (o.arena) return salidaArena(); await telon(0);
  if (tarde) cartel('Vuelves al combate'); else if (LU.jefe) await presenta(LU.jefe, o.dif ? 'Mazmorra ' + DIFICULTAD[o.dif].n.toLowerCase() : 'Jefe de mazmorra'); else if (o.hist) cartel(`<small>${o.hist.L.n}</small>${o.hist.L.o}`, 'mision', 3200); else cartel(o.duelo ? '<small>Duelo</small>Coloca a los tuyos' : V ? 'Coloca a los tuyos' : 'Coloca a tu grupo');
  ocupado = false; if (V) colocaVivo(); if (!LU.jefe || tarde || !consejoJefe(LU.jefe)) aConsejo('coloca');
}
async function presenta(u, t) { // plano de cine del jefe, sin tablero y con bandas negras
  const v = u.v; LU.cine = 1; document.body.classList.add('cine'); await dormir(.15); cartel(`<small>${t}</small>${u.name}<em>${mecDe(u).n}</em>`, 'jefe', 2600 / ritmo()); suena('jefe'); await enfoca({ a: (v.x - v.y) * Math.SQRT1_2 - .2, b: (v.x + v.y - 14) * Math.SQRT1_2, z: estrecho() ? 3.2 : 2.7, y: v.act.alto * .56, el: .24 }, .9); if (v.act) v.act.una('cast'); M3.sacude(.7); await dormir(1.2); document.body.classList.remove('cine'); await enfoca(null, .8); if (LU) LU.cine = 0;
}
function comienza() { if (modo !== 'previa' || ocupado) return; if (LU.vivo) return listoVivo(); modo = 'lucha'; for (const u of F.units) { u.v.x = u.x; u.v.y = u.y; } suena('confirma'); quitaConsejo(); hilo(async () => { const e = F.start(); pintaHud(); cartel('¡A luchar!', 'oro', 900); await dormir(.5); await juega(e); aConsejo('hechizo'); }); }

// ---- Turnos ----
// Un combate es un hilo de pasos que se esperan unos a otros, y LU.hilo lo numera. Si un paso falla, se apunta y se sigue con el siguiente. Si alguno no acaba nunca, vigila() abre otro hilo desde lo que dice el motor y el viejo se para en cuanto despierta.
const manda = u => mio(u) && !LU.auto; // a este lo maneja quien juega
async function hilo(paso, apuntando) { // paso: lo que hay que hacer antes de ver a quién le toca
  if (LU.vivo) return hiloVivo(paso, apuntando);
  const f = F, l = LU, id = ++l.hilo, vivo = () => F === f && LU === l && l.hilo === id && modo === 'lucha'; let malos = 0; ocupado = true; l.hz = l.alc = l.casillas = l.vista = null; foco = null;
  const hace = async p => { l.quieto = 0; try { await p(); } catch (e) { anota(e, 'un turno'); } l.quieto = 0; return vivo(); }; if (paso && !await hace(paso)) return;
  for (;;) {
    if (f.over) return acaba(); const u = f.cur; if (!u || malos > 2) return interrumpe(); if (u.hero && !u.k) l.u = u;
    if (!u.dead && manda(u)) { ocupado = false; if (!apuntando && f.round > 1 && f.units.filter(q => q.hero && !q.k).length > 1) protege('un consejo', () => aConsejo('retrato')); if (!apuntando) protege('un consejo', () => consejoMas(u)); protege('las casillas', calcula); refresca(); if (apuntando) protege('el puntero', apunta); return; }
    refresca(); if (!await hace(() => dormir(.12))) return;
    for (let n = 0, e = 1; e && n < 40 && !f.over && !u.dead && !manda(u); n++) { e = 0; if (!await hace(async () => { e = f.auto(u); if (e) { await juega(e); await dormir(.07); } })) return; }
    if (f.over || !u.dead && manda(u)) continue; let ok = 0; if (!await hace(() => cambiaTurno(() => { ok = 1; }))) return; malos = ok ? 0 : malos + 1;
  }
}
async function cambiaTurno(hecho = () => { }) { F.next(); hecho(); await juega(F.take()); await dormir(.1); }
const finDeTurno = () => { if (!miTurno()) return; suena('clic'); if (LU.vivo) ordenaVivo(PASA); else hilo(cambiaTurno); };
const ATASCO = { s: 0, t: 0 }; function vigila(dt) { // ocho segundos sin que pase nada en un turno que no es de quien juega: algo se ha quedado esperando
  const t = performance.now(), real = Math.min(1, (t - ATASCO.t) / 1000); ATASCO.t = t; // en el mapa lo que puede tardar es la red, así que se cuentan cuarenta segundos de reloj
  if (!ocupado || modo !== 'mundo' || CH) ATASCO.s = 0; else if ((ATASCO.s += real) > 40) { ATASCO.s = 0; devuelveMando(Error('Mapa atascado')); }
  if (!LU || !F || LU.ido || modo !== 'lucha' || !ocupado) return; if ((LU.quieto += dt) < 8) return; anota(Error('Combate parado en ' + (LU.ahora || 'el turno')), 'un turno'); asienta(); hilo();
}
function calcula() { // casillas a las que puede ir o lanzar quien juega
  const u = F.cur, sp = LU.hz; LU.paso = null; LU.alc = sp ? null : F.reach(u); LU.casillas = sp ? CELLS.filter(c => F.inRange(u, sp, c.x, c.y)).map(c => ({ ...c, ok: F.canCast(u, sp, c.x, c.y) })) : null; LU.vista = null;
}
// Con más de 14 hechizos la barra tiene dos hojas: los de la clase, y los de la senda con el golpe de arma. En pantalla grande se ven las dos a la vez, una fila cada una; en el móvil se pasa de una a otra
const enBarra = u => u.masc && u.propios || u.spells, dosHojas = u => enBarra(u).length > 14, hojaDe = sp => sp.esp || sp.arma ? 1 : 0, hojaVista = u => LU && LU.hojas && LU.hojas[u.id] || 0;
const teclaDe = (u, i) => u.spells[i].masc ? '' : (dosHojas(u) ? hojaDe(u.spells[i]) ? 'qwertyuiops'[u.spells.slice(0, i).filter(hojaDe).length] : '1234567890zxcv'[u.spells.slice(0, i).filter(s => !hojaDe(s)).length] : '1234567890qwer'[i]) || '';
function ponHoja(n, callado) { const u = LU && LU.u; if (!u || !dosHojas(u) || hojaVista(u) === n) return; (LU.hojas ||= {})[u.id] = n; if (!callado) suena('clic'); refresca(); }
{ let de = null; // deslizar el dedo por la barra también pasa de hoja
  document.addEventListener('touchstart', e => { const t = e.touches[0]; de = e.touches.length === 1 && e.target.closest && e.target.closest('#hechizos, #recu') ? [t.clientX, t.clientY] : null; }, { passive: true });
  document.addEventListener('touchend', e => { if (!de) return; const t = e.changedTouches[0], x = t.clientX - de[0], y = t.clientY - de[1]; de = null; if (Math.abs(x) > 42 && Math.abs(x) > 2 * Math.abs(y)) { largo = 1; quitaFicha(); ponHoja(x < 0 ? 1 : 0); } }, { passive: true }); }
function eligeHechizo(i) { // apuntando no sale ningún consejo: recolocaría la cámara justo cuando se va a tocar
  if (!miTurno()) return; const u = F.cur, sp = u.spells[i]; if (!sp) return; if (LU.hz === sp) { LU.hz = null; suena('clic'); } else { const no = porQueNo(u, sp); if (no) { aviso(no, 'mal'); suena('no'); return; } LU.hz = sp; suena('elige'); if (sp.masc) { calcula(); return refresca(); } ponHoja(hojaDe(sp), 1); if (!F.range(u, sp) && !G.visto.c_propio) { G.visto.c_propio = 1; aviso(CONSEJOS.propio); } else if (G.visto.c_hechizo) { const ea = elGolpe(sp, u); if (ea && F.units.some(w => !w.dead && ene(w) && eficacia(ea, w.el) !== 1)) aConsejo('elementos'); } } calcula(); refresca();
}
function porQueNo(u, sp) { // motivo por el que no se puede lanzar ahora, o ''
  if (sp.masc && !conVinculo(u)) return faltaVinculo(u); const r = CLS[u.cls].rec, n = sp.gasta || (sp.todo ? sp.min ?? 1 : 0); if (u.cds[sp.n] > 0) return `Recargando: ${turnos(u.cds[sp.n])}.`; if (u.pa < F.ap(u, sp)) return `Faltan PA: cuesta ${F.ap(u, sp)}.`; if (sp.pt && (u.uses[sp.n] || 0) >= sp.pt) return 'Ya no puedes repetirlo en este turno.'; if (u.rec < n) return `Necesitas ${n} de ${r.n}.`; if (!F.usable(u, sp)) return sp.fx.some(f => f.k === 'sum') ? 'No puedes tener más invocaciones a la vez.' : 'Todavía no se cumple su condición.'; return '';
}
function mueveA(n) { const u = F.cur, c = pathTo(n); quitaConsejo(); if (c.length && LU.vivo) ordenaVivo(ordenAnda(n.x, n.y)); else if (c.length) hilo(async () => { await juega(F.move(u, c)); }, 1); }
function lanza(sp, x, y) { const u = F.cur; quitaFicha(); quitaConsejo(); if (LU.vivo) ordenaVivo(ordenLanza(u, sp, x, y)); else hilo(async () => { const e = F.cast(u, sp, x, y); refresca(); await juega(e); }, 1); }
function ponAuto() { if (!LU || LU.rep) return; LU.auto = LU.auto ? 0 : 1; suena('clic'); quitaConsejo(); aviso(LU.auto ? 'Combate automático' : 'Vuelves a tener el mando'); if (LU.auto && miTurno()) hilo(); else refresca(); }
async function huye() { if (!F || F.over || modo === 'fin') return; if (LU.vivo) return huyeVivo(); if (!await pregunta('¿Abandonar el combate?', 'Volverás al campamento sin recompensas.', 'Abandonar', 'Seguir luchando')) return; if (!F || F.over || modo === 'fin') return; F.over = { win: false, huida: 1 }; if (!ocupado) acaba(); }

// ---- Animación de lo que cuenta el motor ----
const nombreDe = u => `<b class="${ene(u) ? 'ene' : 'ali'}">${escapa(u.name)}</b>`;
function diario(h) { const d = $('diario'), p = document.createElement('p'); p.innerHTML = h; d.append(p); while (d.children.length > 60) d.firstChild.remove(); d.scrollTop = 1e6; d.classList.toggle('lleno', d.scrollHeight > d.clientHeight + 2); }
const RITMO = { dmg: .07, heal: .07, shield: .06, buff: .09, est: .07, txt: .08, miss: .1, stun: .3 };
const planta = u => { const a = encarna(u, PERFIL[u.side]); u.v.reposo = 'combat'; a.base('combat', 0); return a; }; // figura en guardia
const traeFigura = async u => { const p = paqueteDe(u); if (p && !LENTOS.has(p) && !MODELOS.get(lookDe(u).m)) await Promise.race([traePaquete(p), pausa(5000)]); }; // lo normal es que ya esté: la carga cargaRegion()
function asienta() { // pone cada figura como dice el motor
  for (const u of F.units) protege('una figura', () => { if (u.dead) { if (u.v && u.v.act && !u.v.fin) muere(u); return; } if (!u.v || !u.v.act || u.v.fin) { if (u.v) desencarna(u); planta(u); } Object.assign(u.v, { hp: u.hp, x: u.x, y: u.y, oy: 0, mira: u.mira }); if (conMas(u)) Object.assign(u.v.mas, { vin: u.mem.mas.v, mar: u.mem.mas.mar }); }); AURA.casa(F.units); miraZonas();
}
const sinAviso = u => { if (LU && LU.zon) LU.zon = LU.zon.filter(z => z.owner !== u); }; // se retira lo que tenía señalado o plantado
const miraZonas = () => { if (LU) LU.zon = F.zones.filter(z => z.z === 'aviso' || z.z === 'brote' || z.z === 'pista'); }; // lo que un jefe ha dejado en el suelo, tal como se está viendo: el motor va por delante de la animación
async function juega(l) { // enseña lo que el motor ya ha decidido; un suceso que no se pueda animar se apunta y se salta
  const f = F, lu = LU, id = lu.hilo, vivo = () => F === f && LU === lu && lu.hilo === id;
  for (let i = 0; i < l.length && vivo(); i++) { const e = l[i]; lu.quieto = 0; lu.ahora = e.t + (e.sp ? ' ' + e.sp.n : ''); if (lu.arena) protege('el público', () => publico(e)); try { await suceso(e, l[i + 1], l); } catch (x) { anota(x, lu.ahora); } }
  if (!vivo()) return; asienta(); refresca(); await dormir(l.some(e => e.t === 'cast' || e.t === 'dmg') ? .24 : .04);
}
async function suceso(e, sig, l) {
  const u = e.u;
  if (u && oculto(u) && /^(cast|tp|buff|est|shield|heal|miss|txt)$/.test(e.t)) { if (e.t === 'cast') { diario(`${nombreDe(u)} lanza <i>${e.sp.n}</i>`); if (e.sp.fx.some(f => f.s === 'inv')) EF.desaparece(u); } return; } // nada que delate dónde está
  if (e.t === 'move') { suena('paso', .3); await anda(u, e.path, 5.6); }
  else if (e.t === 'aviso') { miraZonas(); if (u.v.act) u.v.act.una('cast'); OV.salta(u, e.s, { palabra: 1, c: '#ff9a7a', t: 19 }); diario(`${nombreDe(u)}: ${e.s}`); suena('mal', .9); M3.sacude(.3); refresca(); await dormir(.55); return; }
  else if (e.t === 'furia') { const M = mecDe(u); if (u.v.act) u.v.act.una('cast'); EF.columna(u.v.x, u.v.y, 'san', 1.5, 4.5, .9); for (const s of [1.4, 2.6]) EF.onda(u.v.x, u.v.y, 'san', s, .8); EF.suben(u.v.x, u.v.y, 'san', 26, 1, .9); M3.sacude(1); suena('jefe', .8); cartel(`${RETRATO.cara(u)}<span><small>${escapa(u.name)}</small>¡Se enfurece!<em>${M.f}</em></span>`, 'remate' + (ene(u) ? ' rival' : ''), 2600 / ritmo()); diario(`${nombreDe(u)} se enfurece. ${M.f}`); await dormir(1.1); return; }
  else if (e.t === 'come') { const w = e.w; if (w.v.act && u.v.act) { const { x, y } = w.v; u.v.act.una('attack'); await tween(.28, k => { w.v.x = x + (u.v.x - x) * k; w.v.y = y + (u.v.y - y) * k; w.v.oy = Math.sin(k * Math.PI) * .8; }, k => k); } OV.salta(u, '¡Ñam!', { palabra: 1, c: '#9cf58a', t: 24 }); suena('caida', .6); diario(`${nombreDe(u)} se come un pedazo suyo`); return; }
  else if (e.t === 'planta') { miraZonas(); EF.polvo(e.x, e.y); EF.onda(e.x, e.y, 'vida', .8, .5); suena('clic', .5); await dormir(.12); return; }
  else if (e.t === 'arranca') { LU.zon = (LU.zon || []).filter(z => z.x !== e.x || z.y !== e.y); EF.trozos(e.x, e.y, EF.COL.vida[2], 6, 3); EF.suben(e.x, e.y, 'vida', 8, 11, .5); OV.salta(u, 'Arranca un brote', { palabra: 1, c: '#a6ff94', t: 16 }); suena('roce', .7); return; }
  else if (e.t === 'recoge') { LU.zon = (LU.zon || []).filter(z => z.x !== e.x || z.y !== e.y); EF.suben(e.x, e.y, 'luz', 18, 1, .7); EF.onda(e.x, e.y, 'luz', 1.3, .6); OV.salta(u, e.n ? `${e.n === 1 ? 'Queda' : 'Quedan'} ${e.n}` : '¡Ya está todo!', { palabra: 1, c: '#ffe08a', t: 20 }); suena('equipa'); diario(`${nombreDe(u)} recoge ${LU.hist && LU.hist.L.que === 'papel' ? 'un nombre' : 'una semilla'}`); await dormir(.15); return; }
  else if (e.t === 'brotan') { for (const z of LU.zon || []) if (z.z === 'brote') { EF.suben(z.x, z.y, 'vida', 10, 11, .6); EF.onda(z.x, z.y, 'vida', 1, .6); } OV.salta(u, 'Los brotes lo alimentan', { palabra: 1, c: '#9cf58a', t: 18 }); await dormir(.3); return; }
  else if (e.t === 'calla') { EF.mejora(u, 1); OV.salta(u, 'Sin voz: ' + e.l.join(' y '), { palabra: 1, c: '#d9a8ff', t: 17 }); suena('mal', .5); diario(`${nombreDe(e.src)} se queda con <i>${e.l.join('</i> y <i>')}</i> de ${nombreDe(u)}`); await dormir(.18); return; }
  else if (e.t === 'masco') return void await Promise.race([haceTruco(e), dormir(3)]); else if (e.t === 'vinc') return void subeVinculo(e);
  else if (e.t === 'mira') { u.v.mira = u.mira; mira_(u, e.x, e.y); return; }
  else if (e.t === 'cast') { if (e.mec) LU.zon = (LU.zon || []).filter(z => z.owner !== u || z.z !== 'aviso'); u.v.x = u.x; u.v.y = u.y; if (e.x !== u.x || e.y !== u.y) mira_(u, e.x, e.y); if (!u.hero) OV.salta(u, e.sp.n, { palabra: 1, c: '#fff0c0', t: 17 }); diario(`${nombreDe(u)} lanza <i>${e.sp.n}</i>`); LU.ult = EF.receta(e.sp, u); if (sig && sig.t === 'compas') protege('el ritmo', () => marcaCompas(sig)); suenaHechizo(e.sp, u); salenAlPaso(l, e); if (e.sp.masc) return void await Promise.race([haceGrande(e), dormir(5)]); if (EF.esRemate(u, e.sp)) cartel(`${RETRATO.cara(u)}<span><small>${escapa(u.name)}</small>${e.sp.n}</span>`, 'remate' + (ene(u) ? ' rival' : ''), 1600 / ritmo()); await Promise.race([EF.lanza(u, e.sp, e.x, e.y, e.cells), dormir(5)]); }
  else if (e.t === 'dmg') { u.v.hp = e.hp; const c = ELS[e.e] ? claro(ELS[e.e].c, .25) : '#ffb0a0', ef = e.propio || e.sec ? 1 : eficacia(e.e, u.el); if (e.v || !e.abs) OV.salta(u, '−' + cifra(e.v), { c, g: e.mas ? PATA : '', t: (e.crit ? 34 : e.mas ? 23 : e.sec ? 18 : 25) + (ef > 1 ? 4 : ef < 1 ? -4 : 0), sub: ef > 1 ? e.crit ? '¡Crítico y muy eficaz!' : '¡Muy eficaz!' : e.crit ? '¡Crítico!' : ef < 1 ? 'Poco eficaz' : rotuloMas(e), sc: ef > 1 ? '#ffe08a' : ef < 1 && !e.crit ? '#b9c2d8' : '' }); if (e.abs) OV.salta(u, `(${cifra(e.abs)})`, { c: '#9fd8ff', t: 18 }); if (e.dot) EF.veneno(u); if (!e.propio) EF.golpeado(u, e.e, e.crit || ef > 1); suena(e.crit ? 'critico' : e.sec ? 'roce' : 'golpe', e.sec ? .4 : .8); diario(`${nombreDe(u)} pierde <b style="color:${c}">${cifra(e.v)}</b>${e.abs ? ` <span class="sh">(${cifra(e.abs)} al escudo)</span>` : ''}${e.crit ? ' ¡crítico!' : ''}${ef > 1 ? ' <i class="si">muy eficaz</i>' : ef < 1 ? ' <i class="mut">poco eficaz</i>' : ''}`); }
  else if (e.t === 'heal') { u.v.hp = e.hp; OV.salta(u, '+' + cifra(e.v), { g: e.mas ? PATA : '', c: '#9cf58a', t: e.crit ? 32 : 24 }); EF.curado(u); suena('cura', .6); diario(`${nombreDe(u)} recupera <b class="ali">${cifra(e.v)}</b>`); }
  else if (e.t === 'shield') { OV.salta(u, '+' + cifra(e.v), { g: e.mas ? PATA : '', c: '#a8dcff', t: 21 }); suena('escudo', .6); diario(`${nombreDe(u)} gana ${cifra(e.v)} de escudo`); }
  else if (e.t === 'buff') { if (!['temple', 'sh'].includes(e.b.s) && !(e.b.s === 'firme' && e.b.t > 90)) { const m = mejoraMala(e.b); OV.salta(u, e.b.s === 'dot' ? e.b.n : textoMejora(e.b.s, e.b.v), { palabra: 1, c: m ? '#ffab8c' : '#ffe08a', t: 16 }); if (e.b.t) AURA.entra(u, e.b); if (e.b.t) suena(m ? 'mal' : 'bien', .5); } else return; }
  else if (e.t === 'est') { const E = EST[e.id]; if (E.oculto || e.n <= 0) return; OV.salta(u, E.n + (e.k > 1 ? ' ×' + e.k : ''), { palabra: 1, c: claro(E.c, .2), t: 16 }); AURA.entra(u, u.buffs.find(b => b.s === 'est' && b.id === e.id) || { s: 'est', id: e.id, k: e.k, t: 1 }); suena(E.malo ? 'mal' : 'bien', .4); }
  else if (e.t === 'push') { const { x: x0, y: y0 } = e.from; suena('empuje', .7); EF.polvo(x0, y0); await tween(.09 + .06 * dist(e.from, u), k => { u.v.x = x0 + (u.x - x0) * k; u.v.y = y0 + (u.y - y0) * k; }, frena); EF.polvo(u.x, u.y); return; }
  else if (e.t === 'tp') { const { x: x0, y: y0 } = e.from, arco = LU.ult && LU.ult[0] === 'salto' && !/som|tie|luz/.test(LU.ult[1]), x1 = u.x, y1 = u.y; if (arco) { mira_(u, x1, y1); await tween(.42, k => { u.v.x = x0 + (x1 - x0) * k; u.v.y = y0 + (y1 - y0) * k; u.v.oy = Math.sin(k * Math.PI) * 1.9; }, k => k); u.v.oy = 0; EF.onda(x1, y1, LU.ult[1], 1.6, .4); EF.polvo(x1, y1); M3.sacude(.35); suena('caida', .8); } else { EF.desaparece(u); suena('parpadeo', .6); await dormir(.1); u.v.x = x1; u.v.y = y1; EF.aparece(u); await dormir(.1); } return; }
  else if (e.t === 'summon') { if (!u.owner && u.side && !(l[l.indexOf(e) - 1] || {}).llega) { cartel('¡Llegan más!', 'rival', 1100); suena('cuerno', .7); await dormir(.4); } e.llega = 1; await traeFigura(u); planta(u); EF.llega(u); suena('invoca', .8); const g = u.v.act.g, s = g.scale.y; pintaTurnos(); await tween(.3, k => g.scale.setScalar(s * Math.max(.01, k)), frena); diario(`Aparece ${nombreDe(u)}`); return; }
  else if (e.t === 'cansa') { cartel('<small>El combate se alarga demasiado</small>Cansancio', 'jefe', 1600); aviso('Desde esta ronda, cada turno cuesta vida a todos.', 'mal'); suena('jefe', .5); await dormir(.8); return; }
  else if (e.t === 'reac') return muestraReac(e); else if (e.t === 'rayo') return muestraSalto(e); else if (e.t === 'compas') { if (u === LU.u) refresca(); return; } else if (e.t === 'huella') return;
  else if (e.t === 'rebota') { const c = LU.ult && EF.COL[LU.ult[1]] ? LU.ult[1] : 'luz'; if (e.a.v && e.w.v) { suena('roce', .5); await EF.rebota(e.a, e.w, c); } return; }
  else if (e.t === 'boom') { const x = e.x, y = e.y, el = e.e && EF.COL[e.e] ? e.e : 'luz'; EF.estallido(x, y, el, .8 + (e.n || 0) * .6, .9); M3.sacude(.35); suena('explosion', .7); await dormir(.12); return; }
  else if (e.t === 'die') { sinAviso(u); muere(u); } else if (e.t === 'apaga') { sinAviso(u); EF.sueltos(u.v.x, .9, u.v.y, 'a', 14, 4); EF.humo(u.v.x, .8, u.v.y, [.9, .95, 1], 10, .9); suena('roce', .8); }
  else if (e.t === 'revive') { desencarna(u); planta(u); EF.llega(u); suena('revive'); OV.salta(u, '¡En pie!', { palabra: 1, c: '#fff3b0', t: 22 }); diario(`${nombreDe(u)} vuelve a levantarse`); await dormir(.3); return; }
  else if (e.t === 'turn') { if (u.hero) { if (mio(u) || LU.rep && !ene(u)) { LU.u = u; suena('turno', .5); } if (F.units.filter(q => q.hero && !q.k).length > 1 || F.round === 1) cartel(`<small>${LU.vivo && mio(u) ? 'Te toca con' : 'Turno de'}</small>${escapa(u.name)}`, ene(u) ? 'rival' : '', 850); } refresca(); if (sig && sig.t !== 'turn') await dormir(.1); return; }
  else if (e.t === 'miss') { OV.salta(u, 'Esquiva', { palabra: 1, c: '#e8f6ff', t: 19 }); suena('aire', .5); const a = u.v.act; if (a) tween(.3, k => { u.v.ox = Math.sin(k * Math.PI) * .3; u.v.oz = -u.v.ox; }, k => k); }
  else if (e.t === 'stun') OV.salta(u, 'Aturdido', { palabra: 1, c: '#ffe36b', t: 20 }); else if (e.t === 'txt') OV.salta(u, e.s, { palabra: 1, c: e.c, t: 18 }); else if (e.t === 'rec') { if (u === LU.u) pintaRecurso(e.n > 0); return; } else return;
  if (sig && RITMO[e.t]) await dormir(RITMO[e.t]);
}
function muere(u) { const a = u.v.act; u.v.hp = 0; diario(`${nombreDe(u)} cae`); suena(u.boss ? 'cae_jefe' : 'muerte', .8); AURA.quita(u); if (!a) return; EF.burbuja(u, false); u.v.bur = 0; a.una('death', { queda: 1, f: .06, v: 1.2 }); EF.muere(u); u.v.fin = 1; tween(u.boss ? 1.6 : .75, () => { }).then(() => tween(.45, k => { a.u.uAlfa.value = 1 - k; })).then(() => { if (u.v.act === a) u.v.act = null; if (M3.actores.has(a)) M3.menos(a); }); }

// ---- Apuntar y pulsar ----
let ultPX = -1, ultPY = 0; const pisable = c => c && (modo === 'previa' ? F.starts[bando()].some(q => q.x === c.x && q.y === c.y) && !F.at(c.x, c.y) : !!(LU.alc && (LU.alc.get(K(c.x, c.y)) || {}).d));
function ponFoco(c, u, detras) { // foco: { x, y, u, n (nodo del camino), detras (casilla pisable que tapa el cuerpo de u) }
  const d = detras || c, e = foco && (foco.detras || foco); if (foco && foco.x === c.x && foco.y === c.y && foco.u === u && e.x === d.x && e.y === d.y) return; foco = { t: 'casilla', x: c.x, y: c.y, u, detras, n: LU.alc && LU.alc.get(K(c.x, c.y)) }; LU.vista = null;
  if (LU.hz && miTurno() && LU.casillas) { const q = LU.casillas.find(q => q.x === c.x && q.y === c.y); if (q && q.ok) LU.vista = { cells: areaCells(LU.hz.a, c.x, c.y, F.cur), pre: F.preve(F.cur, LU.hz, c.x, c.y).filter(q => !oculto(q.w)) }; } if (u && !LU.hz && u !== F.cur) foco.anda = bfs(u, (x, y) => F.solid(x, y) || !!F.at(x, y), ene(u) || !u.v ? u.mpm : u.pm ?? u.mpm);
}
function apunta(px = ultPX, py = ultPY) { // lo que hay bajo el puntero; un cuerpo manda sobre la casilla que tapa, salvo que esa casilla sea lo que se busca
  ultPX = px; ultPY = py; if (!F) return; const vivos = F.units.filter(u => !u.dead && !oculto(u)); let u = px < 0 ? null : cuerpoEn(px, py, vivos), c = px < 0 ? null : u ? { x: u.x, y: u.y } : casillaEn(px, py), detras = null; if (!c || !inGrid(c.x, c.y)) { foco = null; return; }
  if (u && LU.hz && !(LU.casillas || []).some(q => q.ok && q.x === u.x && q.y === u.y)) { const d = casillaEn(px, py); if (d && (LU.casillas || []).some(q => q.ok && q.x === d.x && q.y === d.y)) { c = d; u = null; } } // con un hechizo en la mano, manda la casilla válida
  else if (u && !LU.hz) { const d = casillaEn(px, py); if (pisable(d)) { if (u === (modo === 'previa' ? LU.u : F.cur) || modo === 'previa' && ene(u)) { c = d; u = null; } else if (modo === 'lucha') detras = d; } } // el cuerpo de quien se mueve no estorba; detrás del de otro se va pulsando dos veces
  u = u || F.at(c.x, c.y); ponFoco(c, u && oculto(u) ? undefined : u, detras);
}
const fichaFoco = (f, t) => fichaUnidad(f.u, F, duenoVivo(f.u) + (f.detras ? `<p class="oro">Pulsa ${t} para ir a la casilla que tapa.</p>` : ''));
function intenta(sp, x, y, u) { // lanza el hechizo elegido o dice por qué no se puede
  const h = F.cur; if (F.canCast(h, sp, x, y)) return void lanza(sp, x, y); if (u || F.inRange(h, sp, x, y)) { aviso(!F.inRange(h, sp, x, y) ? 'Fuera de alcance' : sp.free && F.at(x, y) ? 'Necesita una casilla libre' : 'Sin línea de visión', 'mal'); suena('no'); } else { LU.hz = null; calcula(); refresca(); }
}
function clicLucha(px, py) {
  foco = null; apunta(px, py); if (!foco) { if (LU.hz) { LU.hz = null; calcula(); refresca(); } return; } const { x, y, u, detras: d } = foco;
  if (modo === 'previa') { if (ocupado) return; const h = LU.u; if (u && mio(u)) { LU.u = u; suena('clic'); refresca(); } else if (!u && mio(h) && F.starts[bando()].some(c => c.x === x && c.y === y)) { h.x = h.v.x = x; h.y = h.v.y = y; EF.polvo(x, y); suena('paso', .6); if (LU.vivo) colocaVivo(); } return; }
  if (!miTurno()) return; if (LU.hz) return intenta(LU.hz, x, y, u); const n = LU.alc && LU.alc.get(K(x, y)), paso = LU.paso; LU.paso = null; if (n && n.d) return void mueveA(n); if (!u || u === F.cur) return;
  if (d && paso && paso.x === d.x && paso.y === d.y) { quitaFicha(); return void mueveA(LU.alc.get(K(d.x, d.y))); } LU.paso = d && { x: d.x, y: d.y, u }; ponFicha(fichaFoco(foco, 'otra vez'), OV.caja(u));
}
// Los retratos de la barra de turnos y del grupo valen como blanco: al pasar por encima señalan a su dueño y al pulsarlos le lanzan el hechizo elegido
const deRetrato = e => { const b = F && LU && /previa|lucha/.test(modo) && e.target.closest && e.target.closest('[data-u]'); return b ? F.units.find(u => u.id == b.dataset.u && !u.dead && !oculto(u)) : null; }; let enRetrato = 0;
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const u = deRetrato(e); if (u) { ultPX = -1; ponFoco({ x: u.x, y: u.y }, u); enRetrato = 1; } else if (enRetrato) { enRetrato = 0; foco = null; if (LU) LU.vista = null; } });
function pulsaRetrato(id) { const u = F && enJuego() && F.units.find(u => u.id == id); if (!u || u.dead) return; if (modo === 'previa' && mio(u)) { if (!ocupado) { LU.u = u; suena('clic'); refresca(); } } else if (LU.hz && miTurno() && !oculto(u)) intenta(LU.hz, u.x, u.y, u); else if ($('fichilla').hidden) { const b = document.querySelector(`#turnos [data-u="${u.id}"]`); if (b) { ponFicha(fichaUnidad(u, F, duenoVivo(u)), b); anclaTip = b; } } }
const blanco = u => !LU.hz || !miTurno() || oculto(u) ? '' : F.canCast(F.cur, LU.hz, u.x, u.y) ? 'si' : 'lejos';
function marcasLucha() {
  if (LU.cine) return;
  if (modo === 'previa') { for (const c of F.starts[bando()]) M3.marca(0, c.x, c.y, '#46a6ff', .95); for (const c of F.starts[1 - bando()]) M3.marca(0, c.x, c.y, '#ff5468', .5); }
  for (const z of F.zones) { if (z.z === 'pista') continue; const mala = ene(z.owner); if (z.z === 'trap' && mala) continue; const c = z.e === 'vida' ? '#8df58a' : z.e && ELS[z.e] ? ELS[z.e].c : '#c9a8ff'; if (z.z === 'glyph') { M3.marca(5, z.x, z.y, c, .8, .62 + z.n * .86, 0, mala ? 1 : 0); for (const q of areaCells(['c', z.n], z.x, z.y)) if (!F.solid(q.x, q.y)) M3.marca(0, q.x, q.y, c, .26); } else { M3.marca(5, z.x, z.y, '#ffb84a', .85, .46); if (z.n) for (const q of areaCells(['c', z.n], z.x, z.y)) if (!F.solid(q.x, q.y)) M3.marca(0, q.x, q.y, '#ffb84a', .16); } }
  EF.huerto((LU.zon || []).filter(z => z.z === 'brote' || z.z === 'pista')); for (const z of LU.zon || []) if (z.z === 'pista') { M3.marca(8, z.x, z.y, '#ffd23f', .95, .47); M3.marca(2, z.x, z.y, '#ffe08a', .8, .5, 0, 1); } else if (z.z === 'brote') M3.marca(8, z.x, z.y, '#6dffb0', .9, .47); else for (const c of z.cells) M3.marca(6, c.x, c.y, '#ff3426', 1);
  if (F.jefe && !F.jefe.dead) { const j = F.jefe, m = j.v.mira || j.mira; if (m && j.v.act && !j.v.fin) { const g = Math.atan2(-m.x, m.y); M3.marca(7, j.v.x, j.v.y, '#4aa4ff', 1, 1.85, g, 0); M3.marca(7, j.v.x, j.v.y, '#ffc21a', 1, 1.85, g, 1); } for (const u of F.units) if (!u.dead && F.est(u, 'maldito')) for (const c of areaCells(['c', 2], u.x, u.y)) if (!F.solid(c.x, c.y)) M3.marca(6, c.x, c.y, '#a44dff', .75); }
  const cur = modo === 'lucha' ? F.cur : LU.u; for (const u of F.units) if (!u.dead && u.v.act && !u.v.fin && !oculto(u)) { const yo = u === cur; M3.marca(2, u.v.x + u.v.ox, u.v.y + u.v.oz, u.clave ? '#ffd23f' : ene(u) ? '#ff4a5e' : u.owner ? '#7fe0c0' : mio(u) || LU.rep ? '#58b4ff' : '#c9a2ff', yo ? 1 : .75, u.boss ? .72 : .5, 0, yo ? 1 : 0); }
  marcasMas(); if (!miTurno()) return; if (LU.hz && LU.casillas) { for (const c of LU.casillas) M3.marca(0, c.x, c.y, c.ok ? '#3f9dff' : '#8fa4c8', c.ok ? 1 : .22); if (LU.vista) { const mal = LU.vista.pre.some(q => q.max) || LU.hz.fx.some(contra), c = mal ? '#ff5a3c' : '#7ff07a'; for (const q of LU.vista.cells) if (!F.solid(q.x, q.y)) M3.marca(1, q.x, q.y, c, 1); } else if (foco) M3.marca(0, foco.x, foco.y, '#ffffff', .35); }
  else if (LU.alc) { for (const n of LU.alc.values()) if (n.d) M3.marca(0, n.x, n.y, '#5fe06a', foco && foco.anda && !LU.paso ? .25 : .62); const m = foco && foco.n && foco.n.d ? foco.n : LU.paso && LU.alc.get(K(LU.paso.x, LU.paso.y)); if (m) { const p = pathTo(m); p.forEach((c, i) => M3.marca(i === p.length - 1 ? 1 : 4, c.x, c.y, '#d6ffb0', 1, i === p.length - 1 ? .5 : .34)); } if (foco && foco.anda && !LU.paso) for (const n of foco.anda.values()) if (n.d) M3.marca(0, n.x, n.y, '#ff9a4a', .6); }
}
const elGolpe = (sp, u) => { const f = sp && sp.fx.find(f => f.k === 'dmg'); return f ? f.e === '*' ? u.el : f.e : ''; }; // con qué elemento pega un hechizo
function rotulosLucha() {
  if (LU.cine) return;
  const f = foco && foco.u, cur = modo === 'lucha' ? F.cur : LU.u, ea = modo === 'lucha' && miTurno() ? elGolpe(LU.hz, F.cur) : '', l = F.units.filter(u => u.v && u.v.act && !u.v.fin && !oculto(u)).sort((a, b) => (a === f) - (b === f) || a.v.x + a.v.y - b.v.x - b.v.y); for (const u of l) OV.barra(u, { fuerte: u === cur, ef: ea && ene(u) ? eficacia(ea, u.el) : 1, reac: ea && ene(u) ? F.reaccion(F.cur, u, ea) : '', nombre: f ? (f === u ? u.name : '') : u.boss || u.clave ? u.name : '' }); // el señalado, encima y con el único nombre
  rotulosMas(l);
  if (LU.vista) for (const q of LU.vista.pre) { const [x, y] = OV.copa(q.w), Y = Math.min(y - 28, (q.w.v.techo ?? y) - 7); let k = 0; if (q.max) { OV.texto(`${cifra(q.min)}–${cifra(q.max)}`, x + (q.puede ? 12 : 0), Y, 21, q.mata ? '#ffdf5a' : '#ffb3a0'); if (q.puede) OV.ico('comun', 'skull-crossed-bones|san', x - 62, Y - 18, 22, q.mata ? '#ffdf5a' : '#6a2030'); k++; } if (q.cura) OV.texto('+' + cifra(q.cura), x, Y - 24 * k++, 20, '#a6ff94'); if (q.escudo) OV.texto(`+${cifra(q.escudo)} escudo`, x, Y - 24 * k++, 17, '#a8dcff'); if (q.reac) OV.texto(REAC[q.reac].n, x, Y - 24 * k++, 17, REAC[q.reac].c); }
}

// ---- Final ----
async function acaba() { // primero se cobra y se guarda; lo que venga después es solo celebrarlo
  if (modo === 'fin') return; modo = 'fin'; ocupado = true; LU.hilo++; LU.hz = LU.alc = LU.casillas = LU.vista = null; foco = null; quitaFicha(); refresca(); const V = LU.vivo, win = LU.gana = bando() ? !F.over.win : !!F.over.win, hs = F.units.filter(u => u.hero && !u.k), H = LU.hist, reto = win && !!LU.reto && !!protege('el reto', () => cumpleReto(LU.reto.id, F, hs)), premio = LU.arena ? protege('la arena', () => cobraArena(win)) : V ? protege('el botín', () => cobraVivo(win, reto)) : win ? protege('el botín', () => cobra(H ? F.units.filter(u => u.side && u.mob && !u.owner && u.dead) : LU.foes, { reto, dif: LU.dif, prima: H ? nivelZona(LU.r, ...pasoDe(LU.r).en)[1] : 0 })) : null; if (!win && !V) { G.mx = G.my = 1; G.x = 8; G.y = 10; }
  if (win && H) G.visto['hg' + LU.r] = 1; if (!LU.rep && (LU.arena || !LU.duelo && !bando())) protege('los logros', () => apuntaLucha(F, { gana: win, reto, junto: !!V, arena: !!LU.arena })); LU.avance = LU.rep ? [] : protege('la historia', miraHistoria) || []; guarda();
  try {
    ponMusica(win ? 'victoria' : 'derrota'); if (LU.arena) protege('el público', () => publico({ t: 'fin' })); cartel(LU.rep ? 'Fin de la repetición' : win ? '¡Victoria!' : 'Derrota', win ? 'oro' : 'jefe', 1900); for (const u of hs) if (u.v.act && !u.dead && ene(u) !== win) { u.v.act.base('idle'); u.v.act.una('cheer', { v: .9 }); u.v.act.rot = TOPE; if (u.v.mas) retoza(u.v.mas, 2); }
    await dormir(win ? 1.5 : 1.2); if (premio) for (const f of premio.filas) if (f.sube) { const u = hs.find(u => V ? mio(u) && u.cls === f.h.cls && u.name === limpiaNombre(f.h.name) : u.hero === f.h); if (u && u.v.act) EF.subeNivel(u.v); } if (premio && premio.filas.some(f => f.sube)) { suena('nivel'); await dormir(.9); }
  } catch (e) { anota(e, 'el final del combate'); }
  ocupado = false; try { abre('fin', { win, premio, reto, hs, lu: LU, rondas: F.round }); } catch (e) { anota(e, 'las recompensas'); trasLucha(); }
}
async function trasLucha() { // al cerrar la ventana de recompensas
  if (LU.arena) return trasArena(); if (LU.vivo) return trasVivo(); const { sala, r, dif } = LU, win = LU.gana; cierra(1); if (win && sala && sala < 3) return empiezaLucha(enemigosSala(r, sala + 1, dif), { r, dif, sala: sala + 1 });
  const id = 'f' + r, cuenta = win && sala === 3 && !G.visto[id]; if (cuenta) G.visto[id] = 1; const H = LU.hist; await llega(null, { callado: 1 }); if (H) { await trasHist(win); if (!PN) pideSenda(); } else if (cuenta) relato(r, 1); else if (win) pideSenda();
}
const entraMazmorra = (r, dif) => empiezaLucha(enemigosSala(r, 1, dif), { r, dif, sala: 1 });
