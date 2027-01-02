// Los amigos conectados: quién está, por dónde anda y qué hace; verlos andar por el mismo mapa, saludarlos e invitarlos a una mazmorra o a un duelo.
// En la sala se cuenta lo justo (am: nombre, clase, nivel, mapa y qué hace). El aspecto (ro) y los pasos (po) solo le llegan a quien está en el mismo mapa; las invitaciones (inv), a todos, con el nombre de quien la recibe.
const AMI = { l: [], env: '', saludos: 0, c: new Map(), vistos: new Map(), t0: 0, inv: null, no: new Set(), conv: null, saluda: new Map(), gira: 0 }; // l: amigos a la vista; c: sus figuras en este mapa; inv: a quién he invitado; no: invitaciones que no quiero
const QUE_HACE = ['Explorando', 'En combate', 'En una mesa', 'Jugando en grupo'], claveLugar = () => [G.r, cifraMapa(G.mx), cifraMapa(G.my)].join('.'), topeFiguras = () => [3, 5, 8][M3.calidad];
const leeAmigo = a => a && typeof a === 'object' && esEntero(a.c, 0, CLASSES.length - 1) && esEntero(a.l, 1, 200) && esEntero(a.s, 0, QUE_HACE.length - 1) && esTexto(a.d, 8, /^[0-9]\.[0-4]\.[0-4]$/) ? { n: limpiaNombre(a.n || ''), c: a.c, l: a.l, s: a.s, d: a.d } : null;
const lugarAmigo = d => { const [r, x, y] = d.split('.').map(Number); return d === (G && claveLugar()) ? 'Aquí mismo' : x === 2 && y === 2 ? `Aldea de ${REGIONS[r].n}` : REGIONS[r].n; };
function amigosVistos() { // una entrada por persona, aunque tenga el juego abierto en dos sitios: vale la más reciente
  const m = new Map(); for (const p of EV.api ? EV.api.peers() : []) { if (p.isMe || p.kind !== 'viewer' || !ID_ARENA.test(p.by || '')) continue; const a = leeAmigo(p.presence.am), v = m.get(p.by); if (a && (!v || p.updatedAt > v.t)) m.set(p.by, { ...a, by: p.by, peer: p.peer, t: p.updatedAt, po: p.presence.po, ro: p.presence.ro }); } return [...m.values()].sort((a, b) => a.n.localeCompare(b.n, 'es') || (a.by < b.by ? -1 : 1));
}

// ---- Contar lo mío ----
const haciendo = () => EV.mesa && EV.mesa.m ? LU && LU.vivo && !LU.arena || EV.mesa.enJuego ? 3 : 2 : /previa|lucha|fin/.test(modo) ? 1 : 0;
function cuentaAmigos() {
  const p = EV.api; if (!p || EV.est !== 'lista' || !G || !/mundo|previa|lucha|fin/.test(modo)) return; const o = { am: null, po: null, ro: null, inv: null };
  if (!G.opt.solo) { const h = miHeroe() || lider(), L = MUN && MUN.lider, m = L && MUN.camino.length ? MUN.meta : L; o.am = { n: limpiaNombre(h.name), c: CLASSES.findIndex(c => c.id === h.cls), l: h.lvl, d: claveLugar(), s: haciendo() }; if (modo === 'mundo' && L && !ocupado) { o.po = [Math.round(m.x), Math.round(m.y), AMI.saludos]; o.ro = cartaAmigo(h); } else if (modo === 'mundo' && AMI.ult) Object.assign(o, AMI.ult); }
  if (o.po) AMI.ult = { po: o.po, ro: o.ro }; const z = EV.mesa; if (AMI.inv && z && z.m && z.codigo === AMI.inv.c && !z.enJuego) o.inv = { ...AMI.inv, k: z.m.k, r: z.m.r, m: z.m.c, d: z.m.d, f: z.m.f, l: z.m.l }; else if (AMI.inv && !(z && z.codigo === AMI.inv.c) && !EV.va) AMI.inv = null;
  const j = JSON.stringify(o); if (j === AMI.env) return; AMI.env = j; const no = () => { AMI.env = ''; }; try { Promise.resolve(p.presence(o)).catch(no); } catch { no(); }
}
const cartasPropias = new WeakMap(), cartaAmigo = h => { const t = Date.now(), a = cartasPropias.get(h); if (a && t - a[0] < 2000) return a[1]; const s = aCarta(h); cartasPropias.set(h, [t, s]); return s; }; // se mira dos veces por segundo: no hace falta rehacerla siempre

// ---- Enterarse de lo de los demás ----
function pulsoAmigos() { // lo llama el latido de la sala, varias veces por segundo
  const t = Date.now(); cuentaAmigos(); if (!G) return; const l = AMI.l = EV.est === 'lista' ? amigosVistos() : []; AMI.t0 = AMI.t0 || (EV.est === 'lista' ? t : 0);
  for (const a of l) { const v = AMI.vistos.get(a.by); if (v) { v.t = t; continue; } AMI.vistos.set(a.by, { t }); if (t - AMI.t0 > 6e3 && modo === 'mundo' && !PN && !ocupado) { aviso(`<b>${escapa(a.n)}</b> se ha conectado`, 'bien'); suena('bien', .5); } } for (const [k, v] of AMI.vistos) if (t - v.t > 12e4) AMI.vistos.delete(k); // quien se cae un momento no se anuncia otra vez
  protege('las figuras de los amigos', ponAmigos); protege('una invitación', miraConvites);
}
const entraEnLinea = () => { if (RED.url && RED.cta && !RED.mal && EV.est === 'nada') conecta(); }; // en la app, con cuenta, se está en línea desde que se entra en el mundo

// ---- Sus figuras en el mapa ----
const sueltaAmigos = () => { AMI.c.clear(); AMI.gira++; }, cuerposAmigos = () => [...AMI.c.values()].filter(c => c.u && c.u.v && c.u.v.act).map(c => c.u), leePo = p => Array.isArray(p) && esEntero(p[0], 0, 14) && esEntero(p[1], 0, 14) && inGrid(p[0], p[1]) ? { x: p[0], y: p[1], g: esEntero(p[2], 0, 1e6) ? p[2] : 0 } : null;
function ponAmigos() {
  if (modo !== 'mundo' || !MUN || !MUN.lider || ocupado) return; const aqui = claveLugar(), l = AMI.l.filter(a => a.d === aqui && a.s !== 1 && a.s !== 3 && leePo(a.po) && typeof a.ro === 'string' && a.ro.length <= LARGO_CARTA).slice(0, topeFiguras()), ya = new Set(l.map(a => a.by));
  for (const [k, c] of AMI.c) if (!ya.has(k)) { AMI.c.delete(k); if (c.u && c.u.v && c.u.v.act) { protege('un efecto', () => EF.desaparece(c.u)); desencarna(c.u); } }
  for (const a of l) {
    const p = leePo(a.po); let c = AMI.c.get(a.by); if (c && c.ro !== a.ro) { const h = deCarta(a.ro); if (!h) continue; if (!c.u) continue; const { x, y, act } = c.u.v, rot = act ? act.rot : TOPE; desencarna(c.u); c.u.hero = h; c.ro = a.ro; Object.assign(c.u, { x, y }); encarna(c.u, rot); }
    if (!c) { const h = deCarta(a.ro); if (!h) continue; c = { ro: a.ro, u: null, camino: [], vel: 0, g: p.g, meta: p }; AMI.c.set(a.by, c); const gira = AMI.gira; Promise.all(paquetesDe(G.r, [h]).map(traePaquete)).then(() => { if (gira !== AMI.gira || AMI.c.get(a.by) !== c || !MUN || modo !== 'mundo') return; c.u = { k: 'amigo', by: a.by, hero: h, x: c.meta.x, y: c.meta.y, name: a.n }; encarna(c.u); c.u.v.act.g.scale.setScalar(.001); protege('un efecto', () => EF.aparece(c.u)); tween(.35, q => { if (c.u.v.act) c.u.v.act.g.scale.setScalar(Math.max(.001, q)); }); }); continue; }
    if (p.g !== c.g) { c.g = p.g; if (c.u && c.u.v.act) { c.u.v.act.una('cheer'); AMI.saluda.set(a.by, 2.6); suena('bien', .35); } } if (c.u) c.u.name = a.n; if (p.x === c.meta.x && p.y === c.meta.y) continue; c.meta = p; if (!c.u) continue;
    const de = c.camino[0] || { x: Math.round(c.u.v.x), y: Math.round(c.u.v.y) }, n = bfs(de, (x, y) => !libre(x, y)).get(K(p.x, p.y)); if (!n) { c.camino = []; c.u.v.x = c.u.x = p.x; c.u.v.y = c.u.y = p.y; } else c.camino = c.camino.length ? [c.camino[0], ...pathTo(n)] : pathTo(n);
  }
}
function cuadroAmigos(dt) { // andan igual que quien guía el grupo: arrancan, cogen paso y frenan al llegar
  for (const [k, t] of AMI.saluda) if (t <= dt) AMI.saluda.delete(k); else AMI.saluda.set(k, t - dt);
  const sitios = MUN.lider ? [MUN.lider] : []; for (const c of AMI.c.values()) {
    const u = c.u, v = u && u.v; if (!v || !v.act) continue; const tapa = !c.camino.length && sitios.some(s => Math.hypot(s.v.x + s.v.ox - v.x, s.v.y + s.v.oz - v.y) < .5), k = Math.min(1, dt * 5), i = sitios.length, n = (i % 2 ? .62 : -.62) * Math.ceil(i / 2); v.ox += ((tapa || c.ap && !c.camino.length ? n : 0) - v.ox) * k; v.oz += ((tapa || c.ap && !c.camino.length ? -n : 0) - v.oz) * k; c.ap = !c.camino.length && (c.ap || tapa); sitios.push(u); // si dos coinciden en la misma casilla, una figura se aparta un poco
    if (!c.camino.length) { if (c.vel) { c.vel = 0; v.act.base('idle'); } continue; } let q = 0, w = v; for (const p of c.camino) { q += Math.hypot(p.x - w.x, p.y - w.y); w = p; }
    let d = dt * (c.vel = Math.min(q > 7 ? 7 : 5, (c.vel || 1.2) + dt * 26, .9 + Math.sqrt(q * 40))); while (d > 0 && c.camino.length) { const p = c.camino[0], dx = p.x - v.x, dy = p.y - v.y, D = Math.hypot(dx, dy); mira_(u, p.x, p.y); if (D <= d) { v.x = u.x = p.x; v.y = u.y = p.y; c.camino.shift(); } else { v.x += dx / D * d; v.y += dy / D * d; } d -= D; } v.act.base('run');
  }
}
function rotulosAmigos() { const ya = []; for (const c of AMI.c.values()) { const u = c.u; if (!u || !u.v || !u.v.act) continue; let [x, y] = OV.copa(u); const on = foco && foco.u === u, w = u.name.length * 4.5; while (ya.some(p => Math.abs(p[0] - x) < p[2] + w && Math.abs(p[1] - y) < 18)) y -= 9; ya.push([x, y, w]); OV.texto(u.name, x, y - 3, on ? 17 : 15, on ? '#d8ffe4' : '#9df0b8'); if (AMI.saluda.has(u.by)) OV.texto('¡Hola!', x, y - 24, 19, '#fff3c0'); } if (AMI.saluda.has('yo') && MUN && MUN.lider) { const [x, y] = OV.copa(MUN.lider); OV.texto('¡Hola!', x, y - 12, 19, '#fff3c0'); } }
const marcasAmigos = () => { for (const c of AMI.c.values()) if (c.u && c.u.v && c.u.v.act) M3.marca(2, c.u.v.x, c.u.v.y, '#7be08f', .55, .45); };
AC.saludo = () => { if (modo !== 'mundo' || !MUN || !MUN.lider) return; cierra(1); AMI.saludos = (AMI.saludos + 1) % 1e6; MUN.lider.v.act.una('cheer'); AMI.saluda.set('yo', 2.6); suena('confirma', .6); cuentaAmigos(); };

// ---- Invitar ----
const puedeInvitar = a => a.s < 2 && a.l >= VIVO.min, invitado = by => !!AMI.inv && AMI.inv.u.includes(by);
async function invita(by, k) { // abre una mesa si hace falta y avisa a esa persona
  const a = AMI.l.find(a => a.by === by); if (!a) return aviso('Ya no está conectado', 'mal'); if (!miHeroe()) return aviso(sinHeroe(), 'mal'); if (k && !EV.mesa) { abre('sala'); await creaMesa(k); } const z = EV.mesa; if (!z) return; if (z.m && !cabenMas(z)) return aviso('La mesa ya está completa', 'mal');
  if (!AMI.inv || AMI.inv.c !== z.codigo) AMI.inv = { c: z.codigo, u: [] }; if (!AMI.inv.u.includes(by)) AMI.inv.u = [...AMI.inv.u, by].slice(-3); cuentaAmigos(); aviso(`Invitación enviada a <b>${escapa(a.n)}</b>`, 'bien'); suena('confirma'); if (PN && PN.id === 'sala') pintaPanel();
}
const cabenMas = z => z.m.s.length < plazas(z.m);
AC.invita = (by, k) => { suena('clic'); return invita(by, k); };
function leeConvite(p) { const i = p.presence.inv, a = i && !p.isMe && leeAmigo(p.presence.am), yo = EV.api.peers().find(q => q.sameTab); return a && yo && Array.isArray(i.u) && i.u.includes(yo.by) && esTexto(i.c, 4, /^[a-z0-9]{4}$/) && ['maz', 'due'].includes(i.k) && esEntero(i.r, 0, i.k === 'maz' ? MAZ - 1 : 9) && esEntero(i.m, 0, 1) && esEntero(i.d, 0, 2) && esEntero(i.f, 1, 2) && NIVELES_DUELO.includes(i.l) ? { c: i.c, n: a.n, cls: CLASSES[a.c].id, lvl: a.l, k: i.k, r: i.r, m: i.m, d: i.d, f: i.f, l: i.l } : null; }
const meInvitan = c => EV.api.peers().some(p => (leeConvite(p) || {}).c === c);
function miraConvites() { // la tarjeta con «Ir» y «Ahora no». Sale en el mapa, cuando no hay nada más abierto
  let c = null; if (EV.est === 'lista' && !EV.mesa && !EV.va) for (const p of EV.api.peers()) { const q = leeConvite(p); if (q && !AMI.no.has(q.c)) { c = q; break; } } const ver = !!c && modo === 'mundo' && !PN && !CH, e = $('convite'), f = JSON.stringify(c); if (ver && AMI.conv !== f) { AMI.conv = f; e.innerHTML = `${retratoAro({ cls: c.cls }, '', `<em>${c.lvl}</em>`)}<div><b>${escapa(c.n)} te invita</b><span>${quePlan(c)}</span><small>${queNivel(c)}</small></div><div class="fila">${boton('Ahora no', `data-a="convno:${c.c}"`)}${boton('¡Voy!', `data-a="convsi:${c.c}"`, 'oro')}</div>`; suena('turno', .6); } if (!c) AMI.conv = null; if (e.hidden === ver) e.hidden = !ver;
}
AC.convno = c => { AMI.no.add(c); suena('clic'); miraConvites(); }; AC.convsi = c => { if (!miHeroe()) return aviso(sinHeroe(), 'mal'); AMI.no.add(c); suena('confirma'); $('convite').hidden = true; abre('sala'); return aLaMesa(c); };

// ---- En la posada y en la ficha de un amigo ----
const botonesInvita = a => puedeInvitar(a) ? `<div class="fila">${boton('Mazmorra', `data-a="invita:${a.by}:maz"`)}${boton('Duelo', `data-a="invita:${a.by}:due"`)}</div>` : `<em>${a.l < VIVO.min ? `Hasta el nivel ${VIVO.min} no puede` : QUE_HACE[a.s]}</em>`;
function amigosHtml() { const l = AMI.l; return `<h3>Amigos conectados${l.length ? `: ${l.length}` : ''}</h3>${l.length ? `<div class="amigos">${l.slice(0, 30).map(a => `<div class="amigo">${retratoAro({ cls: CLASSES[a.c].id }, '', `<em>${a.l}</em>`)}<div><b>${escapa(a.n)}</b><small>${CLASSES[a.c].n} · ${a.s ? QUE_HACE[a.s] : lugarAmigo(a.d)}</small></div>${miHeroe() ? botonesInvita(a) : ''}</div>`).join('')}</div>` : `<p class="mut">${G.opt.solo ? 'Estás a escondidas: nadie te ve.' : 'Ahora mismo no hay nadie más.'} Cuando un amigo abra el juego, aparecerá aquí.</p>`}`; }
function invitaMesa(z) { // en la mesa, quien dirige invita desde los sitios libres
  if (!z.soyHost || z.enJuego || !cabenMas(z)) return ''; const sentados = new Set(z.m.s.map(p => (z.de(p) || {}).by)), l = AMI.l.filter(a => !sentados.has(a.by) && puedeInvitar(a)); return l.length ? `<h3>Invitar a un amigo</h3><div class="heroes mios">${l.slice(0, 12).map(a => `<button data-a="invita:${a.by}" class="${invitado(a.by) ? 'on' : ''}" ${invitado(a.by) ? 'disabled' : ''}>${retratoAro({ cls: CLASSES[a.c].id }, '', `<em>${a.l}</em>`)}<span>${escapa(a.n)}${invitado(a.by) ? '<small>Invitado</small>' : ''}</span></button>`).join('')}</div>` : '';
}
const firmaAmigos = () => AMI.l.map(a => [a.by, a.n, a.c, a.l, a.s, a.d]).concat([AMI.inv ? AMI.inv.u : 0, G.opt.solo ? 1 : 0]);
P.amigo = { t: st => { const a = AMI.l.find(a => a.by === st.arg); return a ? a.n : 'Ya no está'; }, chica: 1, h(st) {
  const a = AMI.l.find(a => a.by === st.arg); if (!a) return `<p class="lema">Se ha ido a otra parte.</p><div class="fila fin">${boton('Seguir', 'data-a="cierra"', 'oro')}</div>`; const c = AMI.c.get(a.by); return `<div class="con">${retratoAro(c && c.u ? c.u.hero : { cls: CLASSES[a.c].id }, '', `<em>${a.l}</em>`)}<div><b>${CLASSES[a.c].n} de nivel ${a.l}</b><p class="mut">${a.s ? QUE_HACE[a.s] : 'Explorando, como tú'}</p></div></div><div class="fila fin">${boton('Saludar', 'data-a="saludo"')}${puedeInvitar(a) && miHeroe() ? `${boton('Ir a una mazmorra', `data-a="invita:${a.by}:maz"`, 'oro')}${boton('Retar a un duelo', `data-a="invita:${a.by}:due"`)}` : ''}</div>${miHeroe() ? a.l < VIVO.min ? `<p class="mut">Para jugar juntos necesita llegar al nivel ${VIVO.min}.</p>` : '' : `<p class="mut">${escapa(sinHeroe())}.</p>`}`;
} };
function vaAmigo(u) { const c = cercana({ x: u.x + .4, y: u.y + .4 }, c => dist(c, { x: Math.round(u.v.x), y: Math.round(u.v.y) }) > 0); if (c) camina(c.x, c.y, () => { if (u.v && u.v.act) mira_(MUN.lider, u.v.x, u.v.y); abre('amigo', u.by); }); } // se acerca y abre su ficha
