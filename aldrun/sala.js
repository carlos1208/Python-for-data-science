// En compañía, la parte con pantalla: conexión, posada, mesas, combates compartidos y recompensas. Las reglas están en vivo.js.
// Lo que hay que hacer se decide mirando cómo está la mesa (concilia), no por los sucesos que llegan: así da igual que alguno se pierda o llegue tarde.
const CLAVE_MESA = 'aldrun-mesa', FRASES = ['¡Hola!', '¡Vamos!', 'Necesito cura', 'Yo aguanto', '¡Todos al jefe!', 'Espera un momento', '¡Bien jugado!', '¡Gracias!'];
const cajon = { lee: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, pon: (k, v) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { } } }; // lo que dura mientras la pestaña esté abierta
const SENAL = (() => { let s = cajon.lee('aldrun-senal'); if (!/^[a-z0-9]{12}$/.test(s || '')) { s = Array.from({ length: 12 }, () => CIFRAS[Math.random() * 36 | 0]).join(''); cajon.pon('aldrun-senal', s); } return s; })(); // reconoce a esta pestaña cuando recarga
const EV = { est: 'nada', api: null, pide: null, prom: null, env: '', vistas: new Set(), mesa: null, turno: 0, va: '', error: '', cod: '', firma: '', sillas: null, dichos: new Map(), sinMesa: 0, sinSitio: 0, no: -1, tm: 0, reloj: 0 }; // est: nada · busca · lista · corta (se puede reintentar) · sin (aquí no se puede)

// ---- Conexión. Todo el que abre el juego está ya en la sala y ve las mesas que hay; no publica nada de lo suyo hasta que abre la ventana de compañía ----
function iniciaSala() {
  if (EV.pide || !(window.claude && claude.use)) return; EV.pide = claude.use('room').then(r => { if (r) { EV.api = r; r.onPeers(() => { if (EV.mesa) pulsoSala(); else protege('la posada', () => { miraPanel(); avisaMesas(); if (G) pintaCorro(); }); }, sinSala); } return r; }).catch(() => null);
}
function sinSala() { EV.api = null; EV.est = 'sin'; if (EV.mesa || EV.va) dejaMesa('Se ha perdido la conexión con la mesa'); repintaSala(); } // la plataforma ha cerrado la puerta: no hay reintento que valga
const enSala = () => !!EV.api && EV.api.connected() && EV.api.peers().some(p => p.sameTab);
function conecta() {
  if (EV.est === 'lista') return Promise.resolve(true); if (EV.est === 'busca') return EV.prom; EV.est = 'busca'; EV.error = '';
  return EV.prom = (async () => {
    iniciaSala(); if (!await EV.pide || !EV.api) EV.est = 'sin'; else { for (let i = 0; i < 120 && EV.api && !enSala(); i++) await pausa(100); if (EV.api) EV.est = enSala() ? 'lista' : 'corta'; if (!EV.reloj) EV.reloj = setInterval(pulsoSala, 200); }
    repintaSala(); return EV.est === 'lista';
  })();
}
function anuncia() { const p = EV.api, z = EV.mesa; if (!p || EV.est !== 'lista') return; const o = { v: VIVO.ver, a: z && z.m && z.soyHost && z.m.o ? anuncioMesa(z) : null }, j = JSON.stringify(o); if (j === EV.env) return; EV.env = j; const no = () => { EV.env = ''; }; try { Promise.resolve(p.presence(o)).catch(no); } catch { no(); } }
const cabe = a => !a.j && a.g < plazas(a) ? 1 : 0, genteEn = () => new Set((EV.api ? EV.api.peers() : []).filter(p => p.kind === 'viewer' && !p.isMe).map(p => p.by || p.peer)).size, otroMio = () => !!EV.api && EV.api.peers().some(p => p.kind === 'viewer' && p.isMe && !p.sameTab);
function mesasAbiertas() { const l = new Map(); for (const p of EV.api ? EV.api.peers() : []) { const a = !p.sameTab && p.kind === 'viewer' && p.presence.v === VIVO.ver && leeAnuncio(p.presence.a); if (a && !l.has(a.c)) l.set(a.c, a); } return [...l.values()].sort((a, b) => cabe(b) - cabe(a)); }
function avisaMesas() { // quien anda por el mapa se entera de que alguien busca compañía, una vez por mesa
  if (!G || modo !== 'mundo' || ocupado || PN || EV.mesa || EV.va) return; for (const a of mesasAbiertas()) if (cabe(a) && !EV.vistas.has(a.c) && !meInvitan(a.c)) { EV.vistas.add(a.c); aviso(`<b>${escapa(a.n)}</b> busca compañía: ${quePlan(a)}`); suena('bien', .5); }
}

// ---- Sentarse a una mesa y dejarla ----
const puedeIr = h => !!h && h.lvl >= VIVO.min, miHeroe = () => G && puedeIr(lider()) ? lider() : null; // con quién juega esta persona: el héroe de ahora. Hace falta nivel 10
const YO = { u: SENAL, get n() { return limpiaNombre((miHeroe() || lider()).name); }, h: () => { const h = miHeroe(); return h ? [aCarta(h)] : []; } };
const sinHeroe = () => { const h = lider(), o = enPosada().filter(v => puedeIr(v.h)).sort((a, b) => b.h.lvl - a.h.lvl)[0]; return `Para jugar con más gente hace falta un héroe de nivel ${VIVO.min}. ${h.name} va por el ${h.lvl}${o ? `. Puedes cambiar a ${o.h.name}, que ya tiene el ${o.h.lvl}` : ''}`; };
async function aLaMesa(codigo, { abre: o, memoria } = {}) { // o: lo que se juega, si la mesa es nueva; memoria: lo guardado antes de recargar
  if (!miHeroe()) { EV.error = sinHeroe(); return repintaSala(); }
  if (EV.mesa || EV.va) dejaMesa(); const id = ++EV.turno; EV.va = codigo; EV.error = ''; EV.no = -1; repintaSala(); if (!await conecta()) { if (id === EV.turno) EV.va = ''; return repintaSala(); } if (id !== EV.turno) return;
  EV.va = ''; EV.sillas = null; EV.sinMesa = EV.sinSitio = 0; EV.dichos.clear(); EV.vistas.add(codigo); callaRelevo(); const z = EV.mesa = new Mesa(new CanalMesa(EV.api, codigo), codigo, YO, { avisa: avisaMesa, memoria, guarda: j => cajon.pon(CLAVE_MESA, j) }); if (o) z.abre(o); pulsoSala(); repintaSala();
}
function dejaMesa(t) { const z = EV.mesa; EV.turno++; EV.va = ''; EV.mesa = null; cajon.pon(CLAVE_MESA, null); if (z) z.vete(); if (t) { EV.error = t; if (!PN || PN.id !== 'sala') aviso(t, 'mal'); } anuncia(); pintaCorro(); repintaSala(); }
const cimaMesa = (k, r) => k === 'maz' && despiertas() && !esCima(+r) ? 1 : 0; // si quien abre la mesa ya ha llegado al 200, la mazmorra va a nivel 200
function creaMesa(k, r = k === 'maz' ? mazAqui() ?? G.r : G.r, d = k === 'maz' ? avanceMaz(+r) : 0) { const n = nivelMax(), o = { k, r: +r, c: cimaMesa(k, r), d: Math.min(2, +d), l: NIVELES_DUELO.find((l, i) => l && (n < l * 1.5 || i === 4)), f: 1, o: 1 }; let c; do c = codigoMesa(); while (mesasAbiertas().some(a => a.c === c)); return aLaMesa(c, { abre: o }); }
function vuelveMesa() { // después de recargar a mitad de una mesa, se vuelve a ella
  if (EV.mesa || EV.va) return; let m = null; try { m = JSON.parse(cajon.lee(CLAVE_MESA)); } catch { } if (m && /^[a-z0-9]{4}$/.test(m.c) && Date.now() - cajon.lee(CLAVE_MESA + '-t') < 18e4) aLaMesa(m.c, { memoria: m });
}

// ---- Latido: varias veces por segundo y cada vez que cambia algo en la mesa ----
function pulsoSala() {
  const t = Date.now(), z = EV.mesa; if (z) protege('la mesa', () => { z.late(); if (EV.mesa === z) miraMesa(z, t); if (EV.mesa && t - EV.tm > 5e3) { EV.tm = t; cajon.pon(CLAVE_MESA + '-t', String(t)); } }); if (G) protege('el combate en compañía', () => concilia(t)); if (LU && LU.vivo && !LU.arena) protege('el reloj del turno', () => relojVivo(t));
  protege('la posada', () => { if (EV.est === 'corta' && enSala()) { EV.est = 'lista'; repintaSala(); } anuncia(); pintaCorro(); avisaMesas(); miraPanel(); }); protege('los amigos', pulsoAmigos);
}
function avisaMesa(q, d) { if (q === 'hereda') { if (modo === 'mundo') aviso('Ahora diriges tú la mesa'); } else if (q === 'distinto') anota(Error('Dos aparatos veían combates distintos desde la orden ' + d), 'el combate en compañía'); }
const dice = (z, p, k) => p === z.mi ? z.mis[k] : (z.de(p) || { presence: {} }).presence[k], juntaNombres = l => l.length < 2 ? l[0] || '' : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
function miraMesa(z, t) { // quién llega, quién se va y qué dice
  if (!z.m) { EV.sinMesa = EV.sinMesa || t; if (t - EV.sinMesa > 9e3 && !z.corte) dejaMesa(`No hay ninguna mesa con el código ${z.codigo.toUpperCase()}`); return; } EV.sinMesa = 0;
  const s = z.m.s, a = EV.sillas; EV.sillas = s; if (a && a.join() !== s.join()) { const n = (x, y) => x.filter(p => !y.includes(p) && p !== z.mi).map(p => z.nombre(p)), entran = n(s, a), salen = n(a, s); for (const q of entran) if (!salen.includes(q)) { aviso(`<b>${escapa(q)}</b> se sienta a la mesa`, 'bien'); suena('bien'); } for (const q of salen) if (!entran.includes(q)) aviso(`<b>${escapa(q)}</b> deja la mesa`); }
  if (z.asiento >= 0 || z.enJuego || z.corte || s.length >= plazas(z.m)) EV.sinSitio = 0; else { EV.sinSitio = EV.sinSitio || t; if (t - EV.sinSitio > 7e3) return dejaMesa('Te has quedado sin sitio en la mesa'); }
  if (LU && LU.vivo && !LU.ido && modo === 'lucha' && !F.over && !z.corte && valeVivo() === z) miraAusentes(z);
  for (const p of z.gente) { const k = p.presence.k, d = EV.dichos.get(p.peer), va = Array.isArray(k) && esEntero(k[0], 0, 1e6) && esEntero(k[1], 0, FRASES.length - 1); if (p.sameTab) continue; if (!d) EV.dichos.set(p.peer, { n: va ? k[0] : -1, t: 0 }); else if (va && k[0] !== d.n && t - d.t > 1200) { d.n = k[0]; d.t = t; if (s.includes(p.peer)) ensenaFrase(z, p.peer, k[1]); } }
}
function miraAusentes(z) { // en combate, quién ha dejado de dar señales y qué pasa con lo suyo
  const V = LU.vivo; V.idos = V.idos || new Set(); for (let k = 0; k < z.m.s.length; k++) { const p = z.m.s[k]; if (k === V.yo || !V.x.h.some(l => +l[0] === k)) continue; const f = z.falta(p) > VIVO.fuera * 1e3, n = `<b>${escapa(z.nombre(p))}</b>`; if (f === V.idos.has(k)) continue; if (f) { V.idos.add(k); aviso(LU.duelo && z.m.f === 1 ? `${n} no está. Si no vuelve en ${VIVO.abandono} segundos, ganas tú` : `${n} no está: su héroe sigue en automático`, 'mal'); } else { V.idos.delete(k); aviso(`${n} ha vuelto`, 'bien'); } }
}
function ensenaFrase(z, p, i) { // en combate, sobre la cabeza de su héroe
  const s = FRASES[i], n = `<b>${escapa(z.nombre(p))}</b>: ${s}`, k = z.m.s.indexOf(p); if (!LU || !LU.vivo || LU.arena || !F || !/previa|lucha/.test(modo)) return aviso(n); const u = F.units.find(u => u.hero && u.amo === k && !u.dead && u.v && u.v.act); if (u && !oculto(u)) OV.salta(u, s, { palabra: 1, c: '#ffffff', t: 19, d: 2.6 }); else aviso(n); diario(n);
}

// ---- Qué toca hacer: compara lo que pasa en la mesa con lo que hay en pantalla ----
const valeVivo = () => { const z = EV.mesa, V = LU && LU.vivo, x = z && z.m && z.x; return V && V.pista || (V && x && x.i === V.x.i && x.s === V.x.s ? z : null); };
function concilia(t) {
  const z = EV.mesa, x = z && z.m ? z.x : null, V = LU && !LU.arena && LU.vivo, en = !!V && !V.fuera && /previa|lucha|fin/.test(modo), mismo = en && !!valeVivo();
  if (en && !ocupado && modo === 'previa' && (!mismo || x.z && !z.comp) || en && modo === 'lucha' && !mismo && !(V.comp && V.comp.f.over)) return void sacaVivo('El combate se ha interrumpido');
  if (en && modo === 'fin' && PN && PN.id === 'fin') { const f = firmaFin(); if (f !== PN.firma) { PN.firma = f; pintaPanel(); } }
  if (!z || !z.m) return; const yo = z.asiento, mia = !!x && yo >= 0 && x.h.some(l => +l[0] === yo);
  if (mia && CH && !x.z && !mismo && x.s !== EV.no && !(G.co || []).includes(x.s)) cortaCharla();
  if (mia && !x.z && !mismo && !ocupado && x.s !== EV.no && !(G.co || []).includes(x.s) && (modo === 'mundo' || modo === 'fin' && en)) return void entraVivo(z, x);
  if (mismo && modo === 'previa' && !ocupado) { if (z.comp) return arrancaVivo(z.comp); ensenaSitios(z); pintaEspera(t); }
  if (mismo && modo === 'lucha' && !ocupado && z.comp && (z.comp !== V.comp || z.comp.n > V.n || z.comp.ver !== V.ver)) hilo();
  if (mia && modo === 'mundo' && !ocupado && z.sigueMaz && z.mis.f !== x.i) z.continua(); if (modo !== 'mundo' && !en && z.listo >= 0) z.preparado(false); // quien se va a luchar por su cuenta deja de estar listo
}
function entraVivo(z, x) {
  const m = z.m, yo = z.asiento, q = $('duda'), due = m.k === 'due'; if (!q.hidden) q.querySelector('[data-no]').click(); if (PN) cierra(1); if (x.q > 1 || due) quitaConsejo();
  return empiezaLucha([], { r: due ? m.r : regMaz(m.r), ...(due ? {} : { maz: m.r, cima: m.c }), sala: x.q, dif: due ? 0 : m.d, duelo: due ? 1 : 0, bando: +x.h.find(l => +l[0] === yo)[2], vivo: { m, x, yo, comp: null, n: 0, ver: 0, prisa: 1, nt: -1, t: 0, q: 0, pas: 0, oc: 0, ya: 0, tc: 0, fuera: 0, sitio: tableroMesa(m, x).slice(0, 2), gente: x.h.map(l => deCarta(l.slice(4))), quien: m.s.map(p => z.nombre(p)) } });
}
async function sacaVivo(t) { const l = LU; l.vivo.fuera = l.ido = 1; l.hilo++; ocupado = true; if (PN) cierra(1); if (t) aviso(t, 'mal'); await llega(); if (EV.mesa) abre('sala'); }

// ---- Colocación: cada cual mueve a los suyos y ve lo que eligen los demás ----
function colocaVivo(ya = LU.vivo.ya) { const V = LU.vivo, z = valeVivo(); V.ya = ya; if (z) z.coloca(F.units.filter(mio).map(u => aCasilla(u.x, u.y)).join(''), ya); pintaEspera(Date.now()); }
function listoVivo() { if (LU.arena) return saleArena(); suena(LU.vivo.ya ? 'clic' : 'confirma'); quitaConsejo(); colocaVivo(LU.vivo.ya ? 0 : 1); }
function ensenaSitios(z) { for (const u of F.units) if (u.num !== undefined && !mio(u)) { const c = z.sitioPedido(u); if (c && (c.x !== u.x || c.y !== u.y) && F.starts[u.side].some(q => q.x === c.x && q.y === c.y) && !F.at(c.x, c.y)) { u.x = u.v.x = c.x; u.y = u.v.y = c.y; } } }
function pintaEspera(t) {
  if (LU.arena) return; const V = LU.vivo, z = valeVivo(), e = $('espera'), b = document.querySelector('[data-a=luchar]'); if (!z || !e || !b) return; const hay = z.m.s.filter((p, k) => V.x.h.some(l => +l[0] === k) && z.falta(p) === 0), c = p => { const q = dice(z, p, 'c'); return Array.isArray(q) && q[0] === V.x.i ? q : null; }, n = l => juntaNombres(l.filter(p => p !== z.mi).map(p => z.nombre(p))), cargan = hay.filter(p => !c(p)); if (!cargan.length) V.tc = V.tc || t;
  const s = V.tc ? Math.max(0, Math.ceil(VIVO.coloca - (t - V.tc) / 1e3)) : 0, faltan = hay.filter(p => c(p) && c(p)[2] !== 1), h = cargan.length ? `Entrando: ${n(cargan)}…` : V.ya ? faltan.length ? `Esperando a ${n(faltan)}. Quedan ${s} s.` : 'Ya estáis todos.' : `Toca a tu héroe y después una casilla azul. Quedan ${s} s.`; if (e.textContent !== h) e.textContent = h; const q = V.ya ? 'Cambiar' : '¡Luchar!'; if (b.textContent !== q) { b.textContent = q; b.classList.toggle('oro', !V.ya); }
}

// ---- El combate: la pantalla enseña el guion a su ritmo y, cuando toca, pide la jugada ----
function arrancaVivo(c) {
  const V = LU.vivo; V.comp = c; V.ver = c.ver; modo = 'lucha'; suena('confirma'); quitaConsejo(); CAM.u = null; for (const u of F.units) { u.v.x = u.x; u.v.y = u.y; }
  hilo(async () => { if (c.n > 2 || c.f.over) return rehaz(); const e = arrancaCombate(F, c.x.p); for (const u of F.units) { u.v.x = u.x; u.v.y = u.y; } pintaHud(); cartel('¡A luchar!', 'oro', 900); await dormir(.5); await juega(e); if (!LU.duelo) aConsejo('hechizo'); }); // quien llega tarde, porque ha recargado, va directo al momento actual
}
async function hiloVivo(paso, apuntando) {
  const l = LU, V = l.vivo, id = ++l.hilo, vivo = () => LU === l && l.hilo === id && modo === 'lucha'; let malos = 0; ocupado = true; l.hz = l.alc = l.casillas = l.vista = null; foco = null;
  const hace = async p => { l.quieto = 0; try { await p(); } catch (e) { anota(e, 'un turno en compañía'); } l.quieto = 0; return vivo(); }; if (paso && !await hace(paso)) return;
  for (;;) {
    const z = valeVivo(), c = V.comp = z && z.comp || V.comp, q = esperaA(F), atras = c.n - V.n;
    if (V.ver !== c.ver || atras > 25 || atras < 0 || q >= 0 && c.huellas[V.n] !== undefined && c.huellas[V.n] !== huella(F)) { V.ver = c.ver; if (malos++ > 3) { EV.no = V.x.s; V.fuera = 1; return interrumpe(); } if (!await hace(rehaz)) return; continue; } // lo que se ve no es lo que hay: se vuelve a montar
    if (q === -2) return acaba(); V.prisa = V.rinde || atras > 8 || !z ? 4 : atras > 3 ? 2 : 1; if (q === -1) { if (!await hace(async () => { await juega(juegaSolo(F)); await dormir(.07); })) return; continue; }
    if (z) z.voy(V.n); if (atras > 0) { malos = 0; if (!await hace(() => juega(juegaOrden(F, c.orden(V.n++))))) return; continue; }
    if (q === V.yo && c.n === c.largo) {
      if (!l.auto) { l.u = F.cur; ocupado = false; if (V.nt !== F.nt) { V.nt = F.nt; V.t = Date.now(); V.q = VIVO.turno; } protege('las casillas', calcula); refresca(); if (apuntando) protege('el puntero', apunta); return; }
      if (!await hace(() => dormir(.12))) return; if (l.auto && z && V.n === c.largo && esperaA(F) === V.yo) z.ordena(piensa(F)); continue;
    }
    refresca(); if (!await hace(() => dormir(.12))) return;
  }
}
async function rehaz() { // monta otra vez lo que se ve, siguiendo el guion desde el principio y sin animarlo
  const l = LU, V = l.vivo, c = V.comp, hasta = c.n, f = montaCombate(c.m, c.x), k = f.units.length; let n = 0; arrancaCombate(f, c.x.p); for (;;) { const q = esperaA(f); if (q === -1) juegaSolo(f); else if (q >= 0 && n < hasta) juegaOrden(f, c.orden(n++)); else break; }
  await Promise.all(f.units.filter(u => !u.dead).map(traeFigura)); if (LU !== l || modo !== 'lucha') return; const de = F.units, i = de.indexOf(l.u);
  f.units.forEach((u, j) => { const a = de[j]; if (a && a.v && a.v.act && !a.v.fin && !u.dead && a.name === u.name && (a.mob || a.cls) === (u.mob || u.cls)) { u.v = a.v; a.v = null; } else u.v = { x: u.x, y: u.y, hp: u.hp, ox: 0, oy: 0, oz: 0, act: null, fin: 1, al: 1 }; }); for (const a of de) if (a.v) desencarna(a);
  F = f; V.n = n; l.u = mio(f.units[i]) ? f.units[i] : f.units.find(mio) || f.units.find(u => !ene(u)); l.foes = f.units.slice(0, k).filter(u => !u.hero); l.jefe = l.foes.find(u => u.boss); CAM.u = null; asienta(); if ($('npa')) refresca(); else pintaHud();
}
function ordenaVivo(o, solo) { // una jugada mía se ve enseguida, sin esperar a los demás
  const V = LU.vivo, z = valeVivo(); if (!solo) V.pas = 0; if (z && miTurno() && z.comp && z.comp.n === V.n && z.ordena(o)) return void hilo(null, o !== PASA); aviso(z && !z.corte ? 'Un momento…' : 'Sin conexión: en cuanto vuelva podrás seguir', 'mal'); suena('no');
}
function relojVivo(t) { // cada turno dura un minuto; los últimos segundos se ven en el botón
  const V = LU.vivo, z = valeVivo(), c = V.comp; if (modo !== 'lucha' || V.fuera || !c || !z || F.over) return;
  if (document.hidden) { if (esperaA(c.f) !== V.yo) { V.oc = 0; return; } V.oc = V.oc || t; if (LU.auto || t - V.oc > VIVO.turno * 1e3) { V.oc = 0; z.ordena(LU.auto ? piensa(c.f) : PASA); } return; } V.oc = 0; // con la pestaña tapada no hay dibujo que esperar: se juega directamente en el guion
  if (!miTurno() || V.nt !== F.nt) return; const q = Math.max(0, Math.ceil(VIVO.turno - (t - V.t) / 1e3)); if (q === V.q) return; V.q = q; if (q) { if (q <= 20) { if (q === 10) suena('turno', .5); refresca(); } return; }
  if (++V.pas > 1) { LU.auto = 1; aviso('Dos turnos sin jugar: sigue el combate automático', 'mal'); hilo(); } else { aviso('Se te ha acabado el tiempo', 'mal'); ordenaVivo(PASA, 1); }
}
function textoFin(yo) { const u = F.cur, V = LU.vivo; if (LU.arena) return LU.rep ? 'Repetición' : yo ? 'Pasar turno' : u && ene(u) ? 'Turno rival' : 'Espera…'; return yo ? V.q > 0 && V.q <= 20 ? `Pasar turno (${V.q})` : 'Pasar turno' : EV.mesa && EV.mesa.corte && Date.now() - EV.mesa.corte > 2e3 ? 'Reconectando…' : u && u.hero && !mio(u) ? 'Juega ' + V.quien[u.amo] : u && ene(u) ? 'Turno rival' : 'Espera…'; }
const duenoVivo = u => LU && LU.vivo && !LU.arena && u.hero && !mio(u) ? `<p class="mut">Lo lleva ${escapa(LU.vivo.quien[u.amo] || 'otra persona')}.</p>` : '', deQuien = u => { const n = LU.vivo && u.hero && !mio(u) && LU.vivo.quien[u.amo]; return n && n !== limpiaNombre(u.name) ? `<small>de ${escapa(n)}</small>` : ''; };
async function huyeVivo() {
  if (LU.arena) return huyeArena(); const due = LU.duelo, l = LU, z = valeVivo(); if (!await pregunta(due ? '¿Rendirte?' : '¿Dejar a los demás?', due ? LU.vivo.m.f > 1 ? 'Tu héroe caerá y tu pareja seguirá sin ti. Podrás ver cómo acaba.' : 'Perderás este duelo.' : 'Tu héroe seguirá luchando en automático y no te llevarás la recompensa. Mientras dure, puedes volver con el código de la mesa.', due ? 'Rendirme' : 'Irme', 'Seguir luchando')) return; if (LU !== l || !F || F.over || modo === 'fin') return;
  if (!due) { l.vivo.fuera = l.ido = 1; l.hilo++; ocupado = true; dejaMesa(); return llega(); } if (z && !z.corte && modo === 'lucha') return z.abandona(); l.vivo.fuera = 1; dejaMesa(); F.over = { win: !!l.bando }; l.hilo++; modo = 'lucha'; return acaba(); // sin conexión no hay a quién decírselo: se cuenta como derrota y ya está
}

// ---- Recompensas y vuelta a la mesa ----
const heroesDe = V => { const libres = G.heroes.slice(); return V.x.h.filter(l => +l[0] === V.yo).map(l => { const h = deCarta(l.slice(4)), i = libres.findIndex(q => q.cls === h.cls && limpiaNombre(q.name) === h.name); return i < 0 ? null : libres.splice(i, 1)[0]; }).filter(Boolean); }; // los míos que han luchado, tal como están en la partida
function cobraVivo(win, reto) { // cada aparato cobra lo suyo, y cada combate solo una vez
  const V = LU.vivo, s = V.x.s, ya = G.co || []; if (ya.includes(s)) return null; G.co = [...ya, s].slice(-8); if (LU.duelo) { const d = G.due = G.due || { g: 0, p: 0 }; if (win) { d.g++; const n = laurelDuelo(), q = marcasVivo(); if (n || q) PORDECIR.push([`${icoLau()}<span><small>Duelo ganado</small>+${n} laureles y ${q} marcas</span>`, 1]); } else d.p++; return null; } if (!win) return null;
  return cobra(LU.foes, { reto, dif: LU.dif, hs: heroesDe(V), junto: { n: V.x.h.length, tope: V.x.q === 3 ? 2 : 1 } });
}
const siguenVivo = () => { const z = valeVivo(), x = LU.vivo.x; return z ? z.m.s.filter((p, k) => p !== z.mi && z.falta(p) === 0 && x.h.some(l => +l[0] === k) && dice(z, p, 'f') !== x.i).map(p => z.nombre(p)) : []; }, haySala = () => !!LU.gana && !LU.duelo && LU.vivo.x.q < 3, firmaFin = () => [PN.va, !!EV.mesa, haySala() ? siguenVivo() : ''].join('|');
function lemaVivo(win, rondas) { const V = LU.vivo, d = G.due || { g: 0, p: 0 }, yo = V.x.h.find(l => +l[0] === V.yo), otros = V.quien.filter((n, k) => V.x.h.some(l => +l[0] === k && l[2] !== yo[2])), otro = escapa(juntaNombres(otros)), par = otros.length > 1; return LU.duelo ? `${win ? `${par ? 'Ganáis' : 'Ganas'} a ${otro}` : `${par ? 'Ganan' : 'Gana'} ${otro}`} en la ronda ${rondas}. Llevas ${plural(d.g, 'duelo ganado', 'duelos ganados')} y ${plural(d.p, 'perdido')}.` : win ? 'Esta sala ya estaba cobrada.' : `El grupo cae en la ronda ${rondas}. No perdéis nada: podéis intentarlo otra vez desde la mesa.`; }
function pieVivo(st) {
  if (!haySala()) return boton(EV.mesa ? 'Volver a la mesa' : 'Continuar', 'data-a="sigue"', 'oro gran'); if (!EV.mesa) return `<p class="mut">La mesa se ha cerrado.</p>${boton('Volver al mapa', 'data-a="dejamaz"', 'oro gran')}`; const l = siguenVivo();
  return `${boton('Dejar la mazmorra', 'data-a="dejamaz"')}${st.va ? `<p class="mut">${l.length ? `Esperando a ${escapa(juntaNombres(l))}…` : 'Entrando en la siguiente sala…'}</p>` : boton(`Pasar a la sala ${LU.vivo.x.q + 1}`, 'data-a="sigue"', 'oro gran')}`;
}
async function trasVivo() { // al cerrar la ventana de recompensas
  const V = LU.vivo, z = EV.mesa; if (PN && PN.va) return; if (haySala() && PN && z) { PN.va = 1; if (valeVivo()) z.continua(); PN.firma = firmaFin(); return pintaPanel(); }
  const r = V.m.r, id = 'f' + r, cuenta = LU.gana && !LU.duelo && V.x.q === 3 && r < 10 && regionAbierta(r) && !G.visto[id]; if (cuenta) G.visto[id] = 1; V.fuera = 1; cierra(1); await llega(); if (cuenta) relato(r, 1); else if (EV.mesa) abre('sala'); else pideSenda();
}
AC.dejamaz = () => { suena('clic'); LU.vivo.fuera = 1; dejaMesa(); cierra(1); return llega(); };

// ---- Ventana: la posada y la mesa ----
const quePlan = a => a.k === 'maz' ? SITIOS_MAZ[a.r] : `Duelo ${a.f} contra ${a.f}`, queNivel = a => a.k === 'maz' ? `${DIFICULTAD[a.d].n}, nivel ${nivelMaz(a.r, a.m ?? a.c)}` : a.l ? `Todos con nivel ${a.l}` : 'Cada cual con su nivel';
function listaMesas() {
  const l = mesasAbiertas(), n = genteEn(), pie = `<p class="mut">${n ? `Hay ${plural(n, 'persona más', 'personas más')} con el juego abierto.` : otroMio() ? 'Tienes el juego abierto en otro aparato: con él puedes probar un duelo contra ti o una mazmorra a medias.' : 'Ahora mismo no hay nadie más con el juego abierto. Quien vaya a jugar contigo tiene que abrir este mismo juego en su aparato.'}</p>`; if (!l.length) return `<p>Todavía no hay ninguna. Abre la tuya y pásale el código a quien quieras.</p>${pie}`;
  return l.slice(0, 20).map(a => `<button class="mesa" data-a="sientate:${a.c}" ${cabe(a) ? '' : 'disabled'}>${a.k === 'maz' ? `<i class="vista" style="${fondoRegion(regMaz(a.r))}"></i>` : `<span class="ran">${icoUi('duelo')}</span>`}<span><b>${quePlan(a)}</b><small>${queNivel(a)} · mesa de ${escapa(a.n)}</small></span><em>${a.j ? 'Jugando' : `${a.g} de ${plazas(a)}`}</em></button>`).join('') + pie;
}
function tuHeroe() { // cada persona juega con su héroe de ahora; para ir con otro hay que cambiar antes de sentarse
  const h = lider(), otros = enPosada().length; return `<h3>Tu héroe</h3>${miHeroe() ? '' : `<p class="lema no">${escapa(sinHeroe())}.</p>`}<div class="tarjeta yo-voy">${retratoAro(h, '', `<em>${h.lvl}</em>`)}<div><b>${escapa(h.name)}</b><small>${CLS[h.cls].n}, nivel ${h.lvl}</small></div>${otros && !EV.mesa ? boton('Ir con otro', 'data-a="abre:team"') : ''}</div>`;
}
function posadaHtml() {
  if (sinEntrar()) return entradaHtml(); if (EV.est === 'sin') return APP.v ? '<p class="lema">Esta versión de prueba se juega sin conexión. Las mazmorras entre varios y los duelos en directo todavía no están en la app.</p>' : '<p class="lema">Para jugar con más gente hay que abrir el juego desde Claude con la sesión iniciada.</p><p class="lema mut">Si el juego es de otra persona, tiene que haberte invitado: con un enlace público se puede jugar, pero cada cual por su lado.</p>'; if (EV.est === 'corta') return `<p class="lema">No se ha podido conectar con los demás.</p><div class="fila fin">${boton('Intentarlo otra vez', 'data-a="reconecta"', 'oro')}</div>`; if (EV.est !== 'lista') return '<p class="lema">Buscando a otros jugadores…</p>'; const d = G.due, no = miHeroe() ? '' : 'disabled';
  return `${EV.error ? `<p class="lema no">${escapa(EV.error)}</p>` : ''}${tuHeroe()}${amigosHtml()}<div class="dos"><div class="col"><h3>Abrir una mesa</h3><button class="mesa" data-a="mesa:maz" ${no}><span class="ran">${icoUi('dun')}</span><span><b>Mazmorra</b><small>De dos a cuatro personas contra tres salas y un jefe. Cada cual se lleva su botín.</small></span></button><button class="mesa" data-a="mesa:due" ${no}><span class="ran">${icoUi('duelo')}</span><span><b>Duelo</b><small>Uno contra uno, o dos contra dos en parejas.${d ? ` Llevas ${plural(d.g, 'ganado')} y ${plural(d.p, 'perdido')}.` : ''}</small></span></button>
    <h3>Entrar con un código</h3><div class="codigo"><input id="codmesa" maxlength="8" value="${escapa(EV.cod)}" placeholder="Cuatro letras o cifras" aria-label="Código de la mesa" autocomplete="off" autocapitalize="characters" spellcheck="false">${boton('Entrar', `data-a="codmesa" ${no}`, 'oro')}</div></div><div class="col"><h3>Mesas abiertas</h3><div id="mesas">${listaMesas()}</div></div></div>`;
}
function sillaHtml(z, k) {
  const p = z.m.s[k]; const bn = z.m.k === 'due' && z.m.f > 1 ? ` b${bandoDe(z.m, k)}` : ''; if (!p) return `<div class="silla libre${bn}"><span>+</span><small>Sitio libre</small></div>`; const c = z.carta(p), hs = c ? [deCarta(c)] : [], falta = z.falta(p) > 0, host = p === z.host, l = z.estaListo(p), yo = p === z.mi;
  return `<div class="silla ${yo ? 'yo' : ''} ${falta ? 'ida' : ''}${bn}"><div class="caras">${hs.map(h => retratoAro(h, '', `<em>${h.lvl}</em>`)).join('')}</div><b>${escapa(z.nombre(p))}${yo ? ' (tú)' : ''}</b><small>${hs.map(h => CLS[h.cls].n).join(', ')}</small><span class="${falta ? 'no' : host || l ? 'si' : 'mut'}">${falta ? 'Sin conexión' : host ? 'Dirige la mesa' : l ? 'Listo' : 'Preparándose'}</span>${z.soyHost && !yo && !z.enJuego ? `<button class="quita" data-a="echa:${k}" aria-label="Quitar de la mesa" data-tip="txt:Quitar de la mesa">×</button>` : ''}</div>`;
}
function ajustesMesa(z) { // lo que elige quien dirige; los demás lo ven escrito
  const m = z.m, op = (k, l, on) => `<div class="selec">${l.map(([v, n, no]) => `<button data-a="ajmesa:${k}:${v}" class="${v === on ? 'on' : ''}" ${no ? 'disabled' : ''}>${n}</button>`).join('')}</div>`; if (!z.soyHost || z.enJuego) return m.k === 'maz' ? `<p>${DIFICULTAD[m.d].d}</p>` : '';
  return op('k', [['maz', 'Mazmorra'], ['due', 'Duelo']], m.k) + (m.k === 'maz' ? `<h3>Mazmorra</h3><div class="selec regs">${REGIONS.map((R, i) => `<button data-a="ajmesa:r:${i + 10 * (m.r > 9)}" class="${i === regMaz(m.r) ? 'on' : ''}" ${regionAbierta(i) ? '' : 'disabled'} data-tip="txt:${R.n}" aria-label="${R.n}">${i + 1}</button>`).join('')}</div>${op('r', mazDeRegion(regMaz(m.r)).map(q => [q, `${SITIOS_MAZ[q]} <small>${nivelMaz(q, cimaMesa('maz', q))}</small>`]), m.r)}<h3>Dificultad</h3>${op('d', DIFICULTAD.map((q, i) => [i, q.n, i > avanceMaz(m.r, m.c)]), m.d)}<p class="mut">${DIFICULTAD[m.d].d}</p>`
    : `<h3>Nivel</h3>${op('l', NIVELES_DUELO.map(l => [l, l || 'El de cada cual']), m.l)}<h3>Cuántos sois</h3>${op('f', [[1, 'Uno contra uno'], [2, 'Dos contra dos']], m.f)}`) + `<div class="ajuste"><div><b>A la vista de todos</b><small>Si la ocultas, solo se entra con el código</small></div><button class="inter ${m.o ? 'on' : ''}" data-a="ajmesa:o:${m.o ? 0 : 1}" role="switch" aria-checked="${!!m.o}" aria-label="A la vista de todos"><i></i></button></div>`;
}
function mesaHtml(z) {
  const m = z.m, n = plazas(m), par = m.k === 'due' && m.f > 1, host = z.soyHost, listo = z.estaListo(z.mi), fuera = z.asiento < 0, faltan = m.s.filter(p => p !== z.mi && (z.falta(p) || !z.estaListo(p) || !z.carta(p))).map(p => escapa(z.nombre(p)));
  const pie = z.enJuego ? `<p class="mut">${fuera ? 'Están jugando. Podrás sentarte cuando acaben.' : 'Volviendo a la partida…'}</p>` : fuera ? `<p class="mut">${m.s.length >= n ? 'La mesa está llena.' : 'Buscando sitio…'}</p>` : host ? `${boton('¡Empezar!', `data-a="vamos" ${z.puede() ? '' : 'disabled'}`, 'oro gran')}<p class="mut">${m.s.length < 2 ? par ? 'Hacen falta tres personas más.' : 'Hace falta al menos otra persona.' : par && m.s.length < 4 ? `${m.s.length < 3 ? 'Faltan dos personas' : 'Falta una persona'} para jugar en parejas.` : faltan.length ? `Falta que ${juntaNombres(faltan)} ${faltan.length > 1 ? 'estén listos' : 'esté listo'}.` : 'Ya podéis empezar.'}</p>` : `${boton(listo ? 'Esperad un poco' : '¡Listo!', 'data-a="listo"', listo ? '' : 'oro gran')}<p class="mut">${listo ? `Empieza cuando ${escapa(z.nombre(z.host))} quiera.` : 'Avisa cuando estés.'}</p>`;
  return `<div class="dos"><div class="col"><div class="tarjeta">${m.k === 'maz' ? `<i class="vista" style="${fondoRegion(regMaz(m.r))}"></i>` : `<span class="ran">${icoUi('duelo')}</span>`}<div><b>${quePlan(m)}</b><small>${queNivel(m)}</small></div><button class="cod" data-a="copiacod" data-tip="txt:Copiar el código"><small>Código</small><b>${z.codigo.toUpperCase()}</b></button></div>
    ${ajustesMesa(z)}${m.k === 'maz' ? genteHtml(m.r, m.c, m.s.length) : ''}<p class="mut">${m.k === 'maz' ? `Se lucha con nivel ${nivelMesa(m)[0]} a ${nivelMesa(m)[1]}. A quien no llegue se le prestan nivel y equipo, y cada cual cobra según el suyo.` : m.l ? 'Todos llevan el mismo nivel y un equipo parecido: decide cómo se juegue.' : 'Cada cual lucha con su nivel y su equipo.'}</p></div>
    <div class="col">${par ? `<div class="bandos"><b class="b0">Un bando</b><span>contra</span><b class="b1">El otro</b></div>` : ''}<div class="sillas">${Array.from({ length: n }, (_, k) => sillaHtml(z, k)).join('')}</div>${par && m.s.length > 2 && host && !z.enJuego ? `<div class="fila fin">${boton('Cambiar las parejas', 'data-a="parejas"')}</div>` : ''}${invitaMesa(z)}${z.enJuego ? '' : tuHeroe()}<h3>Decir algo</h3><div class="frases">${frasesHtml()}</div></div></div><div class="fila fin">${boton('Dejar la mesa', 'data-a="dejamesa"')}${pie}</div>`;
}
const frasesHtml = () => FRASES.map((s, i) => `<button data-a="frase:${i}">${s}</button>`).join('');
P.sala = {
  t: () => EV.mesa && EV.mesa.m ? quePlan(EV.mesa.m) : 'En compañía', h: () => EV.mesa && EV.mesa.m ? mesaHtml(EV.mesa) : EV.mesa || EV.va ? `<p class="lema">Entrando en la mesa <b class="oro">${(EV.va || EV.mesa.codigo).toUpperCase()}</b>…</p><div class="fila fin">${boton('Cancelar', 'data-a="dejamesa"')}</div>` : posadaHtml(), alCerrar: () => { EV.error = ''; pideSenda(); },
  tras(b, st) { st.firma = firmaSala(); ponEntradaRed(b); const i = b.querySelector('#codmesa'); if (i) { i.oninput = () => { EV.cod = limpiaCodigo(i.value); }; i.onkeydown = e => { if (e.key === 'Enter') conRed(AC.codmesa); }; } if (EV.est === 'nada' && !sinEntrar()) conecta(); },
};
function firmaSala() { const z = EV.mesa, m = z && z.m; return JSON.stringify([EV.est, EV.va, EV.error, m ? [m, z.host, z.mi, z.listo, lider().name, z.soyHost && !z.enJuego ? firmaAmigos() : 0, m.s.map(p => [z.nombre(p), z.falta(p) > 0, z.estaListo(p), z.carta(p)])] : [mesasAbiertas(), genteEn(), otroMio(), lider().name, firmaAmigos()]]); }
function miraPanel() { if (PN && PN.id === 'sala' && PN.firma !== firmaSala()) repintaSala(); }
function repintaSala() { // mientras se escribe un código no se toca el campo: en el móvil se cerraría el teclado
  if (!PN || PN.id !== 'sala') return; const a = document.activeElement, l = $('mesas'); if (a && a.id === 'codmesa' && l && EV.est === 'lista' && !EV.mesa && !EV.va) { l.innerHTML = listaMesas(); PN.firma = firmaSala(); } else pintaPanel();
}
AC.mesa = (k, r, d) => { const z = EV.mesa; suena('clic'); if (r !== undefined) abre('sala'); if (!z) return creaMesa(k, r, d); if (r !== undefined && z.soyHost && !z.enJuego) z.ajusta({ k, r: +r, c: cimaMesa(k, r), d: +d }); repintaSala(); }; AC.sientate = c => { suena('clic'); return aLaMesa(limpiaCodigo(c)); }; AC.reconecta = () => { suena('clic'); EV.est = 'nada'; if (!EV.api) EV.pide = null; pintaPanel(); };
AC.codmesa = () => { const c = limpiaCodigo(EV.cod); if (c.length < 4) return aviso('El código tiene cuatro letras o números', 'mal'); EV.cod = ''; suena('clic'); return aLaMesa(c); }; AC.dejamesa = () => { suena('clic'); dejaMesa(); }; AC.copiacod = () => { const c = EV.mesa.codigo.toUpperCase(), no = () => aviso(`El código es <b>${c}</b>`); suena('clic'); if (navigator.clipboard) navigator.clipboard.writeText(c).then(() => aviso('Código copiado'), no); else no(); };
AC.listo = () => { const z = EV.mesa; if (!z || !z.m) return; const si = z.listo !== z.m.w; suena(si ? 'confirma' : 'clic'); z.preparado(si); pintaPanel(); }; AC.vamos = () => { const z = EV.mesa; if (z && z.empieza()) { suena('confirma'); pulsoSala(); } else miraPanel(); }; AC.echa = k => { const z = EV.mesa; if (!z || !z.m || !z.m.s[k]) return; suena('clic'); z.echa(z.m.s[k]); pintaPanel(); };
AC.parejas = () => { const z = EV.mesa; if (!z || !z.m || !z.soyHost || z.enJuego || z.m.s.length < 3) return; const [a, b, ...l] = z.m.s; suena('clic'); z.sienta([a, ...l, b]); z.late(); pintaPanel(); };
AC.ajmesa = (k, v) => { const z = EV.mesa; if (!z || !z.m || !z.soyHost || z.enJuego) return; const o = { [k]: k === 'k' ? v : +v }; if (k === 'k') { o.r = v === 'maz' && regionAbierta(regMaz(z.m.r)) ? z.m.r : v === 'maz' ? G.r : regMaz(z.m.r); o.c = cimaMesa(v, o.r); o.d = v === 'maz' ? Math.min(z.m.d, avanceMaz(o.r, o.c)) : 0; } if (k === 'r') { if (!SITIOS_MAZ[+v] || !regionAbierta(regMaz(+v))) return; o.c = cimaMesa('maz', +v); o.d = Math.min(z.m.d, avanceMaz(+v, o.c)); } if (k === 'd' && +v > Math.min(2, avanceMaz(z.m.r, z.m.c))) return; suena('clic'); z.ajusta(o); pintaPanel(); };
AC.frase = i => { const z = EV.mesa; $('frases').hidden = true; if (!z || !z.m) return; z.di(+i); if (z.mi) ensenaFrase(z, z.mi, +i); }; AC.frases = () => { const f = $('frases'); f.innerHTML = frasesHtml(); f.hidden = !f.hidden; suena('clic'); };
document.addEventListener('pointerdown', e => { const f = $('frases'); if (f && !f.hidden && !(e.target.closest && e.target.closest('#frases,[data-a=frases]'))) f.hidden = true; });

// ---- En el mapa: la ficha de la mesa y el aviso del menú ----
pendiente.sala = () => { const z = EV.mesa; return z && z.m ? !z.enJuego && z.m.s.length > 1 && (z.soyHost ? z.puede() : z.asiento >= 0 && !z.estaListo(z.mi)) : mesasAbiertas().some(cabe); };
function pintaCorro() {
  const e = $('corro'), z = EV.mesa, ver = !!(z && z.m) && modo === 'mundo'; if (e.hidden === ver) e.hidden = !ver; if (ver) ponH('corro', `${icoUi('sala')}<b>${z.codigo.toUpperCase()}</b><span>${z.enJuego ? 'jugando' : `${z.m.s.length} de ${plazas(z.m)}`}</span>`); if (modo !== 'mundo' || !G) return; const b = document.querySelector('#menu [data-a="abre:sala"]'), av = pendiente.sala(); if (b && b.classList.contains('avisa') !== av) b.classList.toggle('avisa', av); e.classList.toggle('avisa', av);
}
