// Interfaz: lo que comparten todas las pantallas. Avisos, fichas emergentes, telón, movimiento de personajes y lo que se dibuja encima del mundo.
const $ = id => document.getElementById(id), pausa = ms => new Promise(ok => setTimeout(ok, ms));
let modo = 'carga';   // carga · titulo · crear · mundo · previa (colocación) · lucha · fin
let ocupado = false;  // hay algo animándose: no se aceptan órdenes
const TUMBADO = matchMedia('(max-height: 519px) and (min-aspect-ratio: 6/5)'), bajo = () => TUMBADO.matches, estrecho = () => innerWidth < 860 && !bajo(), ritmo = () => [1, 1.15, 1.8, 2.8][G ? G.opt.spd : 1] * (LU && LU.vivo ? LU.vivo.prisa : 1); // en compañía, quien va por detrás de los demás ve las animaciones más deprisa

// ---- Fallos: si algo se rompe se apunta y el juego sigue. Los últimos se guardan con la partida, para poder arreglarlos ----
const CLAVE_FALLOS = 'aldrun-fallos', FALLOS = (() => { try { const l = JSON.parse(localStorage.getItem(CLAVE_FALLOS)); return Array.isArray(l) ? l.slice(-12) : []; } catch { return []; } })();
function anota(e, donde) {
  const m = String(e && e.message || e).slice(0, 200), p = String(e && e.stack || '').split('\n').filter(l => /\.js:\d/.test(l)).slice(0, 5).map(l => l.trim().replace(/^at /, '').replace(/\(?\S*\/([\w.-]+\.js:\d+:\d+)\)?/, '$1')).join(' < ').slice(0, 400), q = FALLOS.find(f => f.m === m && f.p === p);
  if (q) { q.n++; q.t = Date.now(); if (q.n & q.n - 1) return; } else { FALLOS.push({ m, p, d: donde, n: 1, t: Date.now() }); if (FALLOS.length > 12) FALLOS.shift(); } // uno que se repite sin parar solo se cuenta
  console.warn('Fallo en ' + donde, e); try { localStorage.setItem(CLAVE_FALLOS, JSON.stringify(FALLOS)); } catch { }
}
const protege = (donde, f) => { try { return f(); } catch (e) { anota(e, donde); } };
// Lo que se pide con un botón o un toque: si falla a medias, se apunta y se devuelve el mando en vez de dejar el juego «ocupado»
const devuelveMando = e => { anota(e, 'una acción'); if (ocupado && modo !== 'lucha') { ocupado = false; telon(0); } }, conRed = f => { try { const p = f(); if (p && p.catch) p.catch(devuelveMando); } catch (e) { devuelveMando(e); } };
addEventListener('error', e => { if (e.error) anota(e.error, 'la página'); }); addEventListener('unhandledrejection', e => anota(e.reason, 'una promesa'));

// ---- Animaciones propias, al compás del bucle del juego ----
const tareas = new Set(); // cada una recibe dt y devuelve true al acabar
const suaviza = k => k * k * (3 - 2 * k), frena = k => 1 - (1 - k) ** 3;
const tween = (d, f, e = suaviza) => new Promise(ok => { let t = 0; tareas.add(dt => { t += dt; let k = d > 0 ? Math.min(1, t / d) : 1; try { f(e(k), k); } catch (x) { anota(x, 'una animación'); k = 1; } if (k >= 1) { ok(); return true; } }); }); // acaba siempre, aunque falle
const dormir = s => tween(s, () => { }); // como pausa(), pero se para si el juego se para

// ---- Personajes en el mundo ----
const TOPE = Math.PI / 4;
const figura = look => { try { return new Actor(look); } catch (e) { anota(e, 'una figura'); return new Actor(SUPLENTE); } };
function encarna(u, rot = TOPE) { // le da cuerpo a una unidad en su casilla
  const a = M3.mas(figura(lookDe(u))); if (u.owner && u.mob) a.g.scale.setScalar(.8); u.v = Object.assign(u.v || {}, { x: u.x, y: u.y, act: a, hp: u.hp, ox: 0, oz: 0, oy: 0, fin: 0, al: 1 }); a.rot = a.ang = rot; a.g.position.set(u.x, 0, u.y); return a;
}
const desencarna = u => { if (u.v && u.v.act) { AURA.quita(u); EF.burbuja(u, false); M3.menos(u.v.act); u.v.act = null; quitaMascota(u); } };
const mira_ = (u, x, y) => { const dx = x - u.v.x, dz = y - u.v.y; if (u.v.act && (Math.abs(dx) > .01 || Math.abs(dz) > .01)) u.v.act.rot = Math.atan2(dx, dz); };
async function anda(u, camino, v = 5.2) { // recorre el camino de una vez: arranca y frena poco a poco y no se para en cada casilla
  const a = u.v.act; if (!a || !camino.length) return; const P = [{ x: u.v.x, y: u.v.y }, ...camino], S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y)); const L = S[S.length - 1], r = Math.min(.12, L / v), T = L / v + r; let n = 0; if (L < .001) return; a.base(camino.length > 2 || v > 5 ? 'run' : 'walk');
  await tween(T, k => { const t = k * T, d = k >= 1 ? L : t < r ? v / r * t * t / 2 : t > T - r ? L - v / r * (T - t) ** 2 / 2 : v * (t - r / 2); while (n < P.length - 1 && (n === 0 || d >= S[n])) { n++; if (LU) LU.quieto = 0; mira_(u, P[n].x, P[n].y); } const p = P[n - 1], q = P[n], f = S[n] > S[n - 1] ? Math.min(1, (d - S[n - 1]) / (S[n] - S[n - 1])) : 1; u.v.x = p.x + (q.x - p.x) * f; u.v.y = p.y + (q.y - p.y) * f; }, k => k);
  if (u.v.act === a) a.base(u.v.reposo || 'idle');
}

// ---- Avisos, preguntas y telón ----
function aviso(h, cl = '') { const d = document.createElement('div'); d.className = cl; d.innerHTML = h; $('avisos').append(d); while ($('avisos').children.length > 4) $('avisos').firstChild.remove(); setTimeout(() => d.classList.add('fuera'), 2900); setTimeout(() => d.remove(), 3400); }
let cartelT = 0; function cartel(h, cl = '', ms = 1300) { const c = $('cartel'); c.className = ''; void c.offsetWidth; c.innerHTML = h; c.className = 'sale ' + cl; clearTimeout(cartelT); cartelT = setTimeout(() => c.classList.remove('sale'), ms); }
function pregunta(t, d, si = 'Aceptar', no = 'Cancelar') { return new Promise(ok => { const q = $('duda'); q.innerHTML = `<div class="marco"><h3>${t}</h3><p>${d}</p><div class="fila"><button class="bt" data-no>${no}</button><button class="bt oro" data-yes>${si}</button></div></div>`; q.hidden = false; q.onclick = e => { const y = e.target.closest('[data-yes]'); if (y || e.target.closest('[data-no]') || e.target === q) { q.hidden = true; suena('clic'); ok(!!y); } }; }); }
let telonT = 0; async function telon(cierra_) { const t = $('telon'); if (cierra_) quitaFicha(); clearTimeout(telonT); t.className = cierra_ ? 'cae' : ''; if (cierra_) telonT = setTimeout(() => t.classList.add('tarda'), 1500); await pausa(cierra_ ? 430 : 260); }

// ---- Fichas emergentes: cualquier elemento con data-tip="tipo:dato:dato" ----
const TIP = {}; let anclaTip = null, tipT = 0;
const fichaDe = e => { const [k, ...a] = e.dataset.tip.split(':'); try { return TIP[k] ? TIP[k](...a) : ''; } catch (err) { console.warn(err); return ''; } };
function ponFicha(h, ancla) { // ancla: elemento o {x, y}
  const f = $('fichilla'); if (!h) return quitaFicha(); if (f.dataset.h !== h) { f.innerHTML = h; f.dataset.h = h; } f.hidden = false;
  const r = ancla.getBoundingClientRect ? ancla.getBoundingClientRect() : ancla, w = f.offsetWidth, a = f.offsetHeight, m = 8, W = innerWidth, H = innerHeight, cabe = r.right + 12 + w < W || r.left - 12 - w > 0; let x = (r.left + r.right) / 2 - w / 2, y = r.top - a - 12; // encima; si no cabe, debajo o a un lado
  if (y < m) { y = r.bottom + 12; if (y + a > H - m || ancla.figura && cabe) { y = Math.max(m, Math.min(H - a - m, (r.top + r.bottom) / 2 - a / 2)); x = r.right + 12 + w < W ? r.right + 12 : r.left - w - 12; } } f.style.transform = `translate(${Math.round(Math.max(m, Math.min(W - w - m, x)))}px,${Math.round(y)}px)`;
}
function quitaFicha() { const f = $('fichilla'); if (!f.hidden) { f.hidden = true; f.dataset.h = ''; } anclaTip = null; }
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const t = e.target.closest && e.target.closest('[data-tip]'); if (t === anclaTip) return; anclaTip = t; if (t && !(t.dataset.u && LU && LU.hz)) ponFicha(fichaDe(t), t); else if (e.target.id !== 'cv') quitaFicha(); });
// Con el dedo la ficha sale al tocar algo que no sea un botón, o al mantener pulsado cualquier cosa. Desplazar una lista no cuenta como ninguna de las dos
let largo = 0, dedoTip = null; const sueltaTip = () => { clearTimeout(tipT); dedoTip = null; };
document.addEventListener('pointerdown', e => {
  largo = 0; sueltaTip(); if (e.pointerType === 'mouse') return; const t = e.target.closest && e.target.closest('[data-tip]'), ya = t && t === anclaTip; quitaFicha(); if (!t) return;
  dedoTip = { t, x: e.clientX, y: e.clientY, no: ya || e.target.closest('[data-a],button,a,input,textarea') }; tipT = setTimeout(() => { dedoTip = null; largo = 1; ponFicha(fichaDe(t), t); anclaTip = t; }, 360);
});
document.addEventListener('pointermove', e => { if (dedoTip && Math.hypot(e.clientX - dedoTip.x, e.clientY - dedoTip.y) > 12) sueltaTip(); }); document.addEventListener('pointercancel', sueltaTip);
document.addEventListener('pointerup', () => { const q = dedoTip; sueltaTip(); if (q && !q.no) { ponFicha(fichaDe(q.t), q.t); anclaTip = q.t; } });
document.addEventListener('click', e => { if (largo) { largo = 0; e.stopPropagation(); e.preventDefault(); } }, true); document.addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });
// Si una ventana se repinta justo entre apretar y soltar el ratón, el botón apretado ya no existe y el navegador se come la pulsación: se le da al igual que ocupa su sitio. Con el dedo no pasa
let apreton = null; document.addEventListener('pointerdown', e => { const b = e.pointerType === 'mouse' && !e.button && e.target.closest && e.target.closest('[data-a]'); apreton = b ? { b, a: b.dataset.a } : null; }, true);
document.addEventListener('pointerup', e => { const q = apreton, x = e.clientX, y = e.clientY; apreton = null; if (q && !q.b.isConnected) setTimeout(() => { const t = document.elementFromPoint(x, y), b = t && t.closest('[data-a]'); if (b && b.dataset.a === q.a && !b.disabled) b.click(); }); }, true);
TIP.txt = (...t) => `<div class="ficha"><p>${t.join(':')}</p></div>`;

// ---- Lo que se dibuja encima del mundo: vidas, estados, nombres y números ----
const OV = (() => {
  let x, W = 1, H = 1, e = 1, puestos = null; const img = {}, num = [], FU = '"Texto Aldrun","Alegreya Sans",sans-serif';
  const lamina = g => { if (!img[g]) { img[g] = new Image(); img[g].src = LAMINAS[g].f; } return img[g]; };
  function ico(g, k, px, py, t, borde = '#0b0e1a') { const q = casilla(g, k); if (!q) return; const [L, i] = q, im = lamina(g); x.fillStyle = borde; x.beginPath(); x.roundRect(px - 1.5, py - 1.5, t + 3, t + 3, 4); x.fill(); if (im.complete && im.naturalWidth) { const w = im.naturalWidth / L.c; x.drawImage(im, i % L.c * w + w * .06, (i / L.c | 0) * w + w * .06, w * .88, w * .88, px, py, t, t); } }
  function texto(s, px, py, t, c, o = {}) { x.font = `${o.peso || 800} ${t}px ${FU}`; x.textAlign = o.al || 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = o.borde || Math.max(3, t * .2); x.strokeStyle = o.fondo || 'rgba(8,8,18,.92)'; if (puestos) py = aparta(s, px, py, o); x.strokeText(s, px, py); x.fillStyle = c; x.fillText(s, px, py); }
  function aparta(s, px, py, o) { // con un hechizo apuntando se apunta dónde va cada rótulo, y el daño previsto (o.libre) sube hasta no pisar ninguno
    const m = x.measureText(s), l = o.al === 'right' ? px - m.width : px - m.width / 2, r = l + m.width, ar = m.actualBoundingBoxAscent, ab = m.actualBoundingBoxDescent; if (o.libre) for (let i = 0, q; i < 8 && (q = puestos.find(q => Math.min(r, q[1]) - Math.max(l, q[0]) > 0 && Math.min(py + ab, q[3]) - Math.max(py - ar, q[2]) > 0)); i++) py = q[2] - ab - 2; puestos.push([l, r, py - ar, py + ab]); return py;
  }
  const alto = u => { const a = u.v.act; return (a ? (a.alto + (a.look.copete || 0) * a.s * .8) * a.g.scale.y : 1.5) + .22; }, pie = u => M3.pantalla(u.v.x + u.v.ox, 0, u.v.y + u.v.oz), copa = u => M3.pantalla(u.v.x + u.v.ox, alto(u), u.v.y + u.v.oz);
  function barra(u, o = {}) { // vida, escudo, recurso y estados sobre la cabeza
    const [px, py] = copa(u); if (px < -60 || px > W + 60) return; const w = u.boss ? 86 : 54, h = u.boss ? 9 : 7, x0 = Math.round(px - w / 2), y0 = Math.round(py - h), k = Math.max(0, Math.min(1, u.v.hp / u.mhp)), sh = F ? F.sum(u, 'sh') : 0; u.v.eco = u.v.eco === undefined ? k : u.v.eco + (k - u.v.eco) * (u.v.eco > k ? .06 : 1);
    x.fillStyle = 'rgba(6,8,18,.9)'; x.beginPath(); x.roundRect(x0 - 2, y0 - 2, w + 4, h + 4, 4); x.fill(); if (u.v.eco > k + .004) { x.fillStyle = '#ffe9b0'; x.fillRect(x0, y0, w * u.v.eco, h); }
    const g = x.createLinearGradient(0, y0, 0, y0 + h), c = ene(u) ? ['#ff8a72', '#c71f33'] : ['#a8f07a', '#2f9a45']; g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.fillRect(x0, y0, w * k, h); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(x0, y0, w * k, 1.5);
    if (sh > 0) { const s = Math.min(1, sh / u.mhp); x.fillStyle = 'rgba(150,215,255,.92)'; x.fillRect(x0, y0 + h - 3, Math.max(4, w * s), 3); } x.strokeStyle = o.fuerte ? '#ffd76a' : 'rgba(255,214,130,.38)'; x.lineWidth = o.fuerte ? 1.6 : 1; x.beginPath(); x.roundRect(x0 - 2, y0 - 2, w + 4, h + 4, 4); x.stroke();
    const pe = 13; if (ELS[u.el]) ico('comun', INTERFAZ[u.el].join('|'), x0 - pe - 6, y0 + h / 2 - pe / 2, pe, ELS[u.el].c); const hu = F && F.marcaDe ? F.marcaDe(u) : null, dh = hu ? 21 : 0; if (hu) { const R = o.reac && REAC[o.reac], t = R ? 17 + Math.sin(performance.now() / 130) * 1.6 : 14, hx = x0 + w + 12, hy = y0 + h / 2; x.fillStyle = R ? R.c : ELS[hu.e].c; x.beginPath(); x.arc(hx, hy, t / 2 + 3.4, 0, 7); x.fill(); x.fillStyle = '#0b0e1a'; x.beginPath(); x.arc(hx, hy, t / 2 + 1.6, 0, 7); x.fill(); x.save(); x.beginPath(); x.arc(hx, hy, t / 2 + .8, 0, 7); x.clip(); ico('comun', INTERFAZ[hu.e].join('|'), hx - t / 2 - 1, hy - t / 2 - 1, t + 2, '#0b0e1a'); x.restore(); }
    if (o.ef && o.ef !== 1) texto(o.ef > 1 ? '▲' : '▼', x0 + w + 11 + dh, y0 + h + 3, 17, o.ef > 1 ? '#8dff7a' : '#ff9a86');
    const l = mejorasVisibles(u).slice(0, 6), t = 15; let ix = px - (l.length * (t + 3) - 3) / 2; for (const b of l) { const E = b.s === 'est' ? EST[b.id] : null; ico('comun', E ? E.ico + '|' + E.c : INTERFAZ[b.s === 'dot' ? b.e : (MEJORAS[b.s] || [0, 'pow'])[1]].join('|'), ix, y0 - t - 5, t, mejoraMala(b) ? '#d1374a' : '#4f9e5a'); if (E && b.k > 1) texto(b.k, ix + t, y0 - 3, 11, '#fff', { al: 'right' }); ix += t + 3; }
    const yn = y0 - (l.length ? t + 12 : 7); if (o.nombre) texto(o.nombre, px, yn, 14, ene(u) ? '#ffc2b0' : '#d8f5c0'); u.v.techo = o.nombre ? yn - 13 : l.length ? y0 - t - 8 : y0 - 3; // hasta dónde llega lo pintado: el daño previsto va justo encima
  }
  return {
    inicia() { x = $('ov').getContext('2d'); lamina('comun'); }, tamano(w, h) { W = w; H = h; e = Math.min(2, devicePixelRatio || 1); const c = $('ov'); c.width = w * e; c.height = h * e; },
    cuida() { puestos = []; }, limpia() { puestos = null; x.setTransform(e, 0, 0, e, 0, 0); x.clearRect(0, 0, W, H); },
    // Burbuja redonda con un icono y un aro partido en m tramos, v de ellos encendidos: o = { g icono, m, v, n número, c color del borde, late, gris }
    burbuja(px, py, o) {
      if (px < -30 || px > W + 30) return; const r = 11 + (o.late ? 2 + Math.sin(performance.now() / 160) * 1.4 : 0), aro = (de, a, c, l, R) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.arc(px, py, R, de, a); x.stroke(); }, P = Math.PI * 2; x.fillStyle = '#0b0e1aee'; x.beginPath(); x.arc(px, py, r + 5, 0, 7); x.fill(); if (o.late) aro(0, 7, '#ffcf5c66', 5, r + 6);
      for (let i = 0; i < o.m; i++) aro(-P / 4 + (i + .1) / o.m * P, -P / 4 + (i + .9) / o.m * P, i < o.v ? '#ffcf5c' : '#ffffff2e', 2.8, r + 2.6); x.save(); x.beginPath(); x.arc(px, py, r, 0, 7); x.clip(); if (o.gris) x.globalAlpha = .4; ico('comun', o.g, px - r - 1, py - r - 1, r * 2 + 2, o.c || '#0b0e1a'); x.restore();
      if (o.n !== undefined && o.n !== '') { x.fillStyle = '#0b0e1a'; x.beginPath(); x.arc(px + r, py + r - 1, 7.5, 0, 7); x.fill(); texto(o.n, px + r, py + r + 3.4, 12, '#fff', { borde: 2 }); }
    },
    flecha(px, py, an, viva, rot) { // botón redondo con una punta de flecha y debajo adónde lleva
      if (rot) texto(rot, px, py + 33, 13, viva ? '#fff3b0' : '#ffe2a0'); const r = 18 + (viva ? 1.5 + Math.sin(performance.now() / 220) * 1.5 : 0); x.save(); x.translate(px, py); x.fillStyle = '#0b0e1add'; x.strokeStyle = viva ? '#ffe9a0' : '#c99a3a'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.stroke(); x.rotate(an); x.strokeStyle = viva ? '#fff3b0' : '#ffc94a'; x.lineWidth = 3.4; x.lineCap = x.lineJoin = 'round'; for (const d of [-5, 3]) { x.beginPath(); x.moveTo(d - 1, -6); x.lineTo(d + 5, 0); x.lineTo(d - 1, 6); x.stroke(); } x.restore();
    }, barra, texto, ico, pie, copa, alto,
    // Número o palabra que salta desde una unidad: o = { c color, t tamaño, g icono, crit, sub }
    salta(u, s, o = {}) { const n = num.filter(q => q.u === u && q.t < .35).length; num.push({ u, s, o, t: -(o.w || 0) - n * .11, dx: o.palabra ? 0 : (Math.random() - .5) * 26 + (o.g ? 46 : 0), x: u.v.x, y: u.v.y, a: alto(u) }); },
    numeros(dt) { for (let i = num.length - 1; i >= 0; i--) { const q = num[i], o = q.o, D = o.palabra ? 1.25 : 1.05; q.t += dt; if (q.t < 0) continue; if (q.t > D) { num.splice(i, 1); continue; } const k = q.t / D, [px, py] = M3.pantalla(q.u.v.act ? q.u.v.x : q.x, q.a, q.u.v.act ? q.u.v.y : q.y), t = o.t || 22, p = k < .12 ? .5 + k / .12 * .85 : k < .22 ? 1.35 - (k - .12) * 3.5 : 1, X = o.g && !o.palabra ? Math.min(W - 26, px + q.dx * frena(k)) : px + q.dx * frena(k), Y = py - 6 - frena(k) * (o.palabra ? 44 : o.g ? 40 : 58); x.globalAlpha = k > .7 ? (1 - k) / .3 : 1; texto(q.s, X, Y, t * p, o.c || '#fff', { borde: t * .24 }); if (o.g) { const an = x.measureText(q.s).width / 2, l = t * p * .86; ico('comun', o.g, X - an - l - 5, Y - l * .88, l, '#fff0c0'); } if (o.sub) texto(o.sub, X, Y - t * p * .82, Math.max(13, t * .55), o.sc || '#ffe08a'); } x.globalAlpha = 1; },
    caja(u) { const [bx, by] = pie(u), [, ty] = copa(u), w = Math.max(16, (by - ty) * .4); return { left: bx - w, right: bx + w, top: Math.min(ty - 14, u.v.techo ?? ty), bottom: by + 10, figura: 1 }; }, // hueco que ocupa una figura con sus rótulos, para no ponerle la ficha encima
    borra() { num.length = 0; }, get W() { return W; }, get H() { return H; },
  };
})();

// ---- Piezas de HTML que se repiten ----
const orbe = (v, m, cl = '') => `<div class="orbe ${cl}" style="--h:${Math.max(0, Math.min(100, v / m * 100)).toFixed(1)}%"><div class="liq"><i></i><i></i></div><b>${cifra(v)}</b><small>${cifra(m)}</small></div>`;
const barraXp = h => h.lvl >= MAXLV ? puntosParagon(h) >= MAX_PARAGON ? 100 : paragonDe(h).x / xpParagon(paragonDe(h).n) * 100 : h.xp / xpNeed(h.lvl) * 100;
const boton = (t, atr, cl = '') => `<button class="bt ${cl}" ${atr}>${t}</button>`;
const retratoAro = (u, cl = '', extra = '') => `<span class="aro ${cl}">${RETRATO.cara(u)}${extra}</span>`;
