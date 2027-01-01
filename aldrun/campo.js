// El campo de entrenamiento en pantalla: los muñecos, el recinto, la visita (con la configuración de verdad a salvo), el contador en vivo y la ventana para elegir la prueba. Las reglas están en entreno.js y el informe, en informe.js.

// ---- Muñecos: modelo y animaciones hechos por código ----
function hazMuneco(id, paja) { // un poste con peana que se bambolea por abajo; el de práctica lleva porra y escudo, y el de paja, sombrero
  const H = [['raiz', -1, 0, 0, 0], ['cuerpo', 0, 0, .12, 0], ['cabeza', 1, 0, 1.5, 0], ['brazos', 1, 0, 1.14, 0]], PI = Math.PI, S = Math.sin, e3 = new T3.Euler();
  const R = (i, f, n = 15) => { const q = new T3.Quaternion(), v = []; for (let j = 0; j < n; j++) v.push(...q.setFromEuler(e3.set(...f(j / (n - 1)))).toArray()); return [i, 1, n, v]; }, cae = t => Math.min(1, t * 1.7) ** 2, muelle = t => Math.exp(-t * 3.4) * S(t * PI * 4.5) * (1 - t);
  const gira = t => t < .3 ? -S(t / .3 * PI / 2) * .7 : t < .62 ? -.7 + (t - .3) / .32 * (PI * 2 + .7) : PI * 2 + muelle((t - .62) / .38) * .3;
  const a = { idle: [3.2, [R(1, t => [S(t * 2 * PI) * .022, 0, S(t * 2 * PI + 1) * .03]), R(2, t => [S(t * 2 * PI + .6) * .03, S(t * 2 * PI) * .07, 0]), R(3, t => [0, S(t * 2 * PI - .8) * .03, 0])]], attack: [.9, [R(3, t => [0, gira(t), 0], 31), R(1, t => [S(t * PI) * .1, 0, S(t * 2 * PI) * .09])]], cast: [.9, [R(1, t => [-S(t * PI) * .16, 0, 0]), R(3, t => [-S(t * PI) * .5, 0, 0])]], hit: [.62, [R(1, t => [-muelle(t) * .55, 0, muelle(t) * .22], 23), R(2, t => [-muelle(t) * .3, 0, 0], 23), R(3, t => [0, muelle(t) * .5, 0], 23)]], death: [.9, [R(1, t => [-cae(t) * 1.42, 0, cae(t) * .12]), R(3, t => [0, cae(t) * .8, 0])]] };
  const m = { b: H.map(([n, p, x, y, z]) => [n, p, x, y, z, 0, 0, 0, 1, 1, 1, 1]), j: H.map((_, i) => i), a, h: [0, paja ? 2.16 : 2.02, 2], c: {}, ibm: new Float32Array(H.flatMap(() => new T3.Matrix4().elements)) };
  m.hace = (t = {}) => {
    const L = [], pon = (b, g, c, cod = 0, gr = .2) => { g = tinte(g, c, cod, gr); const n = g.attributes.position.count; g.setAttribute('skinIndex', new T3.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 ? 0 : b), 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 ? 0 : 255), 4, true)); L.push(g); };
    const cil = (r1, r2, h, n = 10) => new T3.CylinderGeometry(r1, r2, h, n), saco = t.saco || '#d9b779', cose = '#7a5230', palo = '#8a5c34', oscu = '#5f3f24', cuerda = '#b98d4f', col = t.col || '#d8403a', bola = (r, x, y, z, s) => mueve(new T3.IcosahedronGeometry(r, 2), x, y, z, 0, 0, 0, s);
    pon(0, mueve(cil(.5, .58, .12, 12), 0, .06, 0), oscu); pon(0, mueve(cil(.34, .44, .1, 12), 0, .16, 0), palo); for (let i = 0; i < 3; i++) { const g = i / 3 * PI * 2 + .5; pon(0, mueve(new T3.BoxGeometry(.11, .07, .62), Math.cos(g) * .42, .05, Math.sin(g) * .42, 0, -g + PI / 2, 0), palo); }
    pon(1, mueve(cil(.075, .09, 1.5), 0, .68, 0), palo); pon(1, bola(.4, 0, .88, 0, [1, 1.16, .8]), saco); pon(1, bola(.33, 0, .5, 0, [1, .72, .82]), saco); for (const [y, r] of [[.58, .33], [1.24, .25]]) pon(1, mueve(new T3.TorusGeometry(r, .035, 6, 18), 0, y, 0, PI / 2, 0, 0, [1, .82, 1]), cuerda);
    for (let i = 0; i < 9; i++) { const g = i / 9 * PI * 2, k = i % 3 * .05; pon(1, mueve(new T3.ConeGeometry(.045, .22 + k, 4), Math.cos(g) * .2, .22 - k / 2, Math.sin(g) * .17, PI + S(g) * .35, 0, -Math.cos(g) * .35), i % 2 ? '#f0cf7e' : '#d9a94f'); }
    if (!paja) { for (const [r, c, z] of [[.285, '#fff3dc', .305], [.215, col, .322], [.145, '#fff3dc', .338], [.075, col, .354]]) pon(1, mueve(cil(r, r, .03, 22), 0, .9, z, PI / 2), c, 0, .08); } else { pon(1, mueve(new T3.BoxGeometry(.22, .2, .04), .12, .84, .31, 0, .25, .1), col); for (const s of [-1, 1]) pon(1, mueve(new T3.BoxGeometry(.03, .07, .05), .12 + s * .1, .84, .325, 0, .25, .1), cose); }
    pon(2, bola(.29, 0, .1, 0, [1, 1.04, .95]), saco); pon(2, mueve(new T3.TorusGeometry(.2, .04, 6, 16), 0, -.15, 0, PI / 2), cuerda); for (const s of [-1, 1]) { pon(2, bola(.05, s * .11, .14, .255, [1, 1.25, .5]), '#2b1c14', 3, 0); pon(2, mueve(new T3.BoxGeometry(.02, .07, .03), s * .1, -.01, .272, 0, 0, s * .2), cose); } for (let i = -2; i < 3; i++) pon(2, mueve(new T3.BoxGeometry(.03, .05, .03), i * .047, -.015 + Math.abs(i) * .018, .283), cose); pon(2, mueve(new T3.BoxGeometry(.24, .018, .02), 0, -.008, .278), cose);
    if (!paja) { pon(2, mueve(new T3.SphereGeometry(.315, 16, 8, 0, PI * 2, 0, PI * .46), 0, .14, 0), '#9aa7b8', 1); pon(2, mueve(new T3.TorusGeometry(.313, .034, 6, 22), 0, .165, 0, PI / 2), '#6f7c8e', 1); pon(2, mueve(new T3.BoxGeometry(.045, .2, .05), 0, .1, .31), '#9aa7b8', 1); pon(2, mueve(new T3.ConeGeometry(.045, .2, 7), 0, .52, 0), col, 0, .1); }
    else { pon(2, mueve(cil(.24, .29, .2, 14), 0, .37, 0), '#e6bd62'); pon(2, mueve(cil(.56, .6, .045, 18), 0, .27, 0, .05), '#d6a84e'); pon(2, mueve(cil(.296, .3, .07, 14), 0, .31, 0), col); }
    pon(3, mueve(cil(.06, .06, 1.5), 0, 0, 0, 0, 0, PI / 2), palo); for (const s of [-1, 1]) { pon(3, mueve(cil(.11, .13, .38), s * .42, 0, 0, 0, 0, PI / 2), saco); pon(3, mueve(new T3.TorusGeometry(.125, .03, 6, 14), s * .6, 0, 0, 0, PI / 2), cuerda); for (let i = 0; i < 5; i++) { const g = i / 5 * PI * 2; pon(3, mueve(new T3.ConeGeometry(.032, .2, 4), s * .7, Math.cos(g) * .06, S(g) * .06, 0, 0, -s * PI / 2 + Math.cos(g) * .3), i % 2 ? '#f0cf7e' : '#d9a94f'); } }
    if (!paja) { pon(3, mueve(cil(.1, .055, .74, 9), -.66, .3, .05, .12), oscu); for (const y of [.5, .62]) pon(3, mueve(new T3.TorusGeometry(.1, .022, 5, 14), -.66, y, .05 + y * .05, PI / 2), '#8f99a8', 1); pon(3, mueve(cil(.3, .3, .06, 18), .68, 0, .12, PI / 2), palo); pon(3, mueve(new T3.TorusGeometry(.3, .035, 6, 22), .68, 0, .12), '#8f99a8', 1); pon(3, bola(.085, .68, 0, .16, [1, 1, .6]), '#b9c4d2', 1); }
    return une(L.map(g => { g.deleteAttribute('uv'); g.setAttribute('normal', g.attributes.normal); return g; }));
  };
  MODELOS.pon(id, m);
}
hazMuneco('muneco'); hazMuneco('pajar', 1);
const MUNECO = (m, h, col, o = {}) => ({ m, h, t: { col, ...o }, key: m + col + h }); for (const [k, c] of Object.entries({ x: '#d8403a', t: '#a8702c', f: '#ff7326', a: '#2f8fe0', v: '#58b843' })) ALIADOS['muneco' + k] = MUNECO('muneco', 1.78, c); ALIADOS.pajar = MUNECO('pajar', 1.8, '#4f7fd0', { saco: '#e6cd92' });

// ---- La visita ----
// Mientras dura, G lleva puesto lo que se está probando. La configuración de verdad espera en EN.foto y es la que se guarda (partidaReal), así que cerrar el juego a mitad no estropea nada. Las sesiones guardadas (G.ent) sí se quedan
let EN = null; // { foto, cfg: firma de lo que hay montado, vivo: lo último que se ha jugado, inf: la medición en marcha o acabada, auto }
const CONF_G = ['heroes', 'inv', 'party', 'res', 'gold', 'ch', 'mas'], enCampo = () => !!EN && !!LU && !!LU.ent, partidaReal = () => EN ? { ...G, ...EN.foto } : G, quitaFoto = () => { for (const k of CONF_G) if (EN.foto[k] === undefined) delete G[k]; else G[k] = EN.foto[k]; };
const opCampo = () => leePrueba(entG().op), firmaCampo = () => entG().op + grupo().map(h => firmaConf(copiaHeroe(h))).join(''), ELEM_E = { x: ['Sin elemento', 'reto'], t: ['Tierra', 't'], f: ['Fuego', 'f'], a: ['Agua', 'a'], v: ['Aire', 'v'] }, PEGADA_E = ['Normal', 'Fuerte', 'Muy fuerte'];
const textoRondas = op => conFin(op.k) ? 'hasta que caiga alguien' : op.r ? `${op.r} rondas` : 'rondas libres', resumenOp = op => `${ELEM_E[op.el][0]}${/[tcm]/.test(op.k) ? ', pegada ' + PEGADA_E[op.dur].toLowerCase() : ''}, ${textoRondas(op)}`;
function escenarioCampo() { // un corral detrás de la aldea: dianas, armeros y pacas al fondo, y el centro despejado
  const t = { 185: TEJA[G.r][0], 161: TEJA[G.r][1] }; mapa = new Map(); M3.C.zoom = 1; M3.C.pa = M3.C.pb = 0; CAM.salta = 1; CAM.quieta = 0; EF.limpia();
  M3.mapa(mapa, { region: G.r, dentro: false, semilla: 700 + G.r, plaza: 3.6, objs: [], salidas: {}, casas: [
    [-5, -6.2, .7, 'target', 6.2, .4], [-2.7, -7.3, .7, 'target', 6.2, .2], [-.3, -7.8, .7, 'target', 6.2, 0], [2.3, -7.4, .8, 'weaponrack', 7, -.15], [5, -6.4, .8, 'weaponrack', 7, -.4], [6.2, -4.6, .5, 'barrel', 4.6, .3], [6.5, -3.7, .4, 'barrel_large', .42, 0], [-6.5, -3.6, .5, 'resource_lumber', 1.7, 1], [-6.4, 2.8, .4, 'sack', 8, 0], [6.4, 3.4, .5, 'crates_stacked', .5, .4],
    [-7.3, -7.8, .4, 'banner_shield_red', .8, .5], [7.6, -7.4, .4, 'banner_shield_red', .8, -.6], [-4.7, -7.3, .3, 'post_lantern', .52, .5], [4.9, -7.3, .3, 'post_lantern', .52, -.5], [-8.9, -11.5, 2, 'tent', 4.6, .5, t], [9.2, -11, 2, 'tent', 4.6, -.5, t]] });
}
async function entraCampo(i) { // i: un héroe solo; si no, los de la última vez o los del grupo
  if (EN || modo !== 'mundo' || ocupado) return; const e = entG(), va = i !== undefined ? [+i] : e.hs.filter(j => G.heroes[j]), nuevo = !e.hs.length; EN = { foto: JSON.parse(JSON.stringify(Object.fromEntries(CONF_G.filter(k => G[k] !== undefined).map(k => [k, G[k]])))), cfg: '', vivo: null, inf: null, auto: 0 };
  G.party = va.length ? va : G.party.slice(); e.hs = G.party.slice(); quien = G.party[0];
  try { ocupado = true; cierra(1); suena('portal'); await telon(1); await cargaRegion(G.r, grupo()); vacia(); escenarioCampo(); M3.rejilla.value = .6; CAM.libre = 0; CAM.u = null; plantaCampo(); ponMusica('mundo', G.r); await M3.listo(); await telon(0); ocupado = false; if (nuevo) abre('entreno'); } catch (x) { anota(x, 'el campo'); await interrumpe(); }
}
function plantaCampo() { // una prueba nueva con lo que llevan puesto ahora, y el contador a cero
  const viejo = F, op = opCampo(), quita = u => { desencarna(u); }; if (LU) { LU.hilo++; LU.ido = 1; } if (viejo) viejo.units.forEach(quita); EF.limpia(); OV.borra(); quitaFicha(); foco = null; F = new Campo(grupo(), op, Math.random, mapa); F.starts = [[], []];
  LU = { ent: 1, foes: F.foes, r: G.r, r0: G.r, sala: 0, dif: 0, reto: null, auto: EN.auto, hz: null, alc: null, casillas: null, vista: null, hilo: 0, quieto: 0, ahora: '', u: F.hs[Math.max(0, G.party.indexOf(quien))] }; for (const u of F.units) planta(u); $('diario').innerHTML = $('diario').className = ''; modo = 'previa'; EN.cfg = firmaCampo(); pintaHud();
}
const repasaCampo = () => { guarda(); if (F && (F.fin || F.over || F.order) || firmaCampo() !== EN.cfg) protege('el campo', plantaCampo); else pintaHud(); }; // al cerrar una ventana: si ha cambiado algo o la prueba se acabó, se vuelve a empezar
async function acabaCampo() { // se cierran las cuentas, aunque esté a medias, y se abre el informe
  if (!enCampo() || !F || F.fin) return; const f = F; EN.auto = LU.auto; LU.hilo++; LU.hz = LU.alc = LU.casillas = LU.vista = null; foco = null; quitaFicha(); quitaConsejo(); ocupado = true; const r = f.acaba(); modo = 'previa';
  if (!r.hs.some(h => h.tur)) { ocupado = false; aviso('Todavía no hay nada que medir'); return plantaCampo(); } EN.vivo = { ...r, op: entG().op, cfg: EN.cfg, auto: LU.auto, R: resume([r]) };
  for (const u of f.hs) if (u.v && u.v.act && !u.dead) { u.v.act.base('idle'); u.v.act.una('cheer', { v: .9 }); } cartel(r.corte ? 'Prueba parada' : conFin(f.campo.k) ? `Habéis aguantado ${plural(r.r, 'ronda')}` : 'Fin de la prueba', 'oro', 1300); pintaHud(); suena('logro', .6); await dormir(1); if (!EN || F !== f) return; ocupado = false; abre('informe');
}
function sueltaCampo() { if (!EN) return; quitaFoto(); EN = null; guarda(); } // vuelve a como estaba todo al entrar
function cambiosCampo() { // en qué han cambiado los héroes desde que se entró
  return G.heroes.map((h, i) => { const a = EN.foto.heroes[i]; if (!a || JSON.stringify(a) === JSON.stringify(h)) return null; const l = quePasa(aCarta(a), aCarta(h)); return [h.name, l.length ? l : ['el aspecto']]; }).filter(Boolean);
}
async function saleCampo(queda) { // queda: 1, se quedan los cambios; 0, todo como estaba; sin decir nada, se pregunta si hace falta
  if (!EN) return; if (queda === undefined && cambiosCampo().length) { if (modo === 'lucha') plantaCampo(); ocupado = false; return abre('entsalida'); } const party = EN.foto.party, hs = G.party.slice(); ocupado = true; if (EN.inf) EN.inf.para = 1; if (!queda) quitaFoto(); else G.party = party; entG().hs = hs; EN = null; cierra(1); guarda(); suena('portal'); await llega(null, { callado: 1 }); if (AR.est === 'lista') protege('la ficha', () => mandaFicha());
}
P.entsalida = { t: 'Salir del campo', chica: 1, h: () => `<p>Aquí dentro has cambiado la configuración:</p><ul class="ent-cambios">${cambiosCampo().map(([n, l]) => `<li><b>${escapa(n)}</b><span>${listaDe(l)}</span></li>`).join('')}</ul><p class="mut">¿Os la lleváis puesta o volvéis a lo de antes? Lo que hayas guardado en el informe se conserva igual.</p><div class="fila fin">${boton('Volver como estaba', 'data-a="entsale:0"')}${boton('Quedarme con los cambios', 'data-a="entsale:1"', 'oro')}</div><div class="fila fin">${boton('Seguir entrenando', 'data-a="cierra"')}</div>` };

// ---- Qué se puede tocar aquí dentro: todo lo que cambia la configuración, y nada que gaste, venda o lleve a otro sitio ----
const VENTANAS_E = /^(entreno|informe|entsalida|pj|tal|spells|inv|ves|mas|par|ran|ese|oficios|forja)$/;
const ACCIONES_E = new Set('abre cierra quien tmodo elem nivel fin auto ritmo huir hz uni gran camara opt alza spd gfx parte codigo sube reinicia armado ranura vk vx vc vt vf vp senda talento talrec fil bol ponle quita mejor formas forma hojahz verhz hueco ponhz muevehz quitahz subehz bajahz cerohz rechz autohz proponhz modohz maspaso pasohz par pgver pgpon pgdes pgsolo pgquita gemas gvista gtipo gsel gpon gquita gmejor ran rgs ese eses masver mas masmima mastr maspel masva mashu opina llevacod'.split(' '));
function valeEnCampo(k, a) {
  const no = t => { suena('no'); aviso(t, 'mal'); return false; }; if (k.startsWith('ent')) return true; if (k === 'luchar') return true; const f = PN && /^(oficios|forja)$/.test(PN.id);
  if (!ACCIONES_E.has(k) || k === 'tmodo' && f || k === 'gvista' && a[0] === 't' || k === 'abre' && !VENTANAS_E.test(a[0]) && a[0] !== 'cfg') return no('Eso se hace fuera del campo de entrenamiento'); const it = k === 'forma' && heroeP().eq.arma; if (it && formaFija(it)) return no('Refundir un arma cuesta coronas: hazlo en la forja'); return true;
}

// ---- Tablero: botones, contador en vivo y rótulos ----
const icoMenu = k => k[0] === '.' ? icoCro(...k.slice(1).split('|')) : icoUi(k), ICO_E = { prueba: '.target-dummy|luz', informe: '.histogram|luz', otra: '.clockwise-rotation|tie' };
const MENU_E = [['entreno', 'Prueba', '', ICO_E.prueba], ...MENU.filter(m => /^(pj|spells|tal|inv|mas)$/.test(m[0])), ['informe', 'Informe', '', ICO_E.informe]];
const lugarCampo = () => { const op = F.campo; return modo === 'lucha' ? `Ronda ${F.round}${F.tope && !conFin(op.k) ? ' de ' + F.tope : ''}` : PRUEBA[op.k].n; };
const muelleCampo = () => `<div class="orbe" id="ovida"></div><div id="medio" class="prev campo"><nav id="menu">${MENU_E.map(([p, n, t, i]) => `<button class="men" data-a="abre:${p}" data-tip="txt:${n}" aria-label="${n}">${icoMenu(i)}<span>${n.split(' ')[0]}</span></button>`).join('')}<button class="men" data-a="entsale" data-tip="txt:Salir del campo" aria-label="Salir del campo">${icoUi('huir')}<span>Salir</span></button></nav></div><div id="ordenes">${boton('Entrenar', 'data-a="luchar"', 'oro gran')}${boton('Medir', 'data-a="entmide" data-tip="txt:Juega muchos combates seguidos sin dibujarlos y saca el informe."')}</div>`;
const botonesCampo = () => `<button data-a="entotra" data-tip="txt:Parar y poner el contador a cero" aria-label="Empezar de nuevo">${icoMenu(ICO_E.otra)}</button><button data-a="entacaba" data-tip="txt:Acabar y ver el informe" aria-label="Acabar y ver el informe">${icoMenu(ICO_E.informe)}</button>`;
function contadorCampo() { // lo que se lleva medido
  const op = F.campo, D = PRUEBA[op.k]; if (modo !== 'lucha') return `${icoMenu(ICO_E.prueba)}<div><b>${D.n}</b><small>${resumenOp(op)}</small></div>`;
  const q = F.cuentas(), ro = Math.max(1, F.round), k = op.k, t = k === 'd' || k === 'g' ? [q.d, 'por ronda'] : k === 'm' ? [q.d, 'de daño por ronda'] : [q.br, 'soportado'], p = [t[1], k === 't' || k === 'c' ? '' : `${cifra(Math.round(q.v * (k === 'm' ? 1 : q.r)))} en total`, k === 't' || k === 'c' || k === 'm' ? `cura ${cifra(Math.round(q.c + q.e))} por ronda` : '', q.pa && q.lib > 0 ? `${num1(q.lib)} PA sin gastar` : ''].filter(Boolean);
  return `${icoMenu(ICO_E.informe)}<div class="cont-e"><b>${cifra(Math.round(t[0]))}</b>${F.tope && !conFin(k) ? `<span class="va"><i style="width:${Math.min(100, (ro - 1) / F.tope * 100)}%"></i><em>Ronda ${ro} de ${F.tope}</em></span>` : ''}<small>${p.join(' · ')}</small></div>`;
}
AC.entotra = () => { if (!enCampo()) return; EN.auto = LU.auto; suena('clic'); aviso('Contador a cero'); ocupado = false; plantaCampo(); }; AC.entacaba = () => { suena('clic'); return acabaCampo(); }; AC.entsale = q => saleCampo(q === undefined ? undefined : +q); AC.entrena = i => entraCampo(i);
AC.entmide = () => { if (modo !== 'previa' || ocupado) return; suena('clic'); abre('informe'); };

// ---- La ventana de la prueba ----
P.entreno = {
  t: 'Campo de entrenamiento', h() {
    const op = opCampo(), lv = nivelCampo(grupo()), sel = (a, l, v) => `<div class="selec">${l.map(([k, t]) => `<button data-a="${a}:${k}" class="${String(v) === String(k) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    return `<h3>Quién entrena <small>de uno a tres</small></h3><div class="heroes ent-hs">${G.heroes.map((h, i) => `<button data-a="enthe:${i}" class="${G.party.includes(i) ? 'on' : ''}">${retratoAro(h, '', `<em>${h.lvl}</em>`)}<span>${escapa(h.name)}</span></button>`).join('')}</div>
    <h3>Qué se prueba</h3><div class="ent-pruebas">${Object.entries(PRUEBA).map(([k, q]) => `<button data-a="entpru:0:${k}" class="${op.k === k ? 'on' : ''}">${icoHtml('comun', ROL[q.ico] ? ROL[q.ico].ico : INTERFAZ.reto[0], ROL[q.ico] ? ROL[q.ico].c : 'luz')}<span><b>${q.n}</b><small>${q.d}</small></span></button>`).join('')}</div>
    <div class="ent-ajustes"><div><b>Muñecos</b><div class="selec">${Object.entries(ELEM_E).map(([k, [n, i]]) => `<button data-a="entpru:1:${k}" class="${op.el === k ? 'on' : ''}" aria-label="${n}" data-tip="txt:${k === 'x' ? 'Sin elemento: ni débiles ni fuertes contra nadie, y pegan cada vez con uno' : `De ${n.toLowerCase()}`}">${icoUi(i)}</button>`).join('')}</div></div>
    ${/[tcm]/.test(op.k) ? `<div><b>Pegada</b>${sel('entpru:2', PEGADA_E.map((n, i) => [i, n]), op.dur)}</div>` : ''}${conFin(op.k) ? '' : `<div><b>Rondas</b>${sel('entpru:3', ENTRENO.rondas.map((n, i) => [i, n || 'Libre']), ENTRENO.rondas.indexOf(op.r))}</div>`}</div>
    <p class="mut">${op.k === 'd' || op.k === 'g' ? `Los muñecos tienen mucha vida y apenas pegan. Se compara con lo corriente a nivel ${lv}.` : `Los muñecos pegan como monstruos de nivel ${lv}${op.dur ? `, y un ${Math.round((ENTRENO.dur[op.dur] - 1) * 100)} % más fuerte` : ''}. Se compara con lo corriente a ese nivel.`} «Medir» juega muchos combates seguidos en automático y saca el informe; en «Entrenar» juegas tú.</p>
    <div class="fila fin">${boton('Medir', 'data-a="abre:informe"')}${boton('Entrenar', 'data-a="entjuega"', 'oro gran')}</div>`;
  },
};
AC.entpru = (i, v) => { const e = entG(), s = e.op.split(''); s[+i] = v; if (ES_PRUEBA.test(s.join(''))) e.op = s.join(''); hecho('elige'); };
AC.enthe = i => { i = +i; const l = G.party.slice(), j = l.indexOf(i); if (j >= 0) { if (l.length < 2) return void suena('no'); l.splice(j, 1); } else if (l.length > 2) { suena('no'); return void aviso('Como mucho, tres a la vez', 'mal'); } else l.push(i); G.party = l; entG().hs = l.slice(); if (!l.includes(quien)) quien = l[0]; hecho('elige'); };
AC.entjuega = () => { cierra(1); repasaCampo(); comienza(); };

// ---- En la aldea: el muñeco de la plaza, la tarjeta del mapa y el botón del personaje ----
COSAS.poste = () => { const g = MODELOS.get('muneco').hace({ col: '#d8403a' }), p = g.attributes.position, b = g.attributes.skinIndex, y = [0, .12, 1.62, 1.26]; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.06, (p.getY(i) + y[b.getX(i)]) * 1.06, p.getZ(i) * 1.06); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g; };
function ponPoste() { if (!esCampamento()) return; const c = cercana({ x: 7, y: 11 }, c => LIMPIO(c) && MUN.vecinos.every(v => dist(v, c) > 1)); if (!c) return; MUN.cosas.push({ poste: 1, i: 0, x: c.x, y: c.y, cosa: 'poste' }); mapa.set(K(c.x, c.y), 3); }
const rotuloPoste = z => { const on = foco && foco.t === 'cosa' && foco.z === z, [X, Y] = M3.pantalla(z.x, 2.5, z.y); OV.texto('Entrenamiento', X, Y - 6, on ? 17 : 15, on ? '#ffffff' : '#fff3c0'); };
const entradaCampo = () => `<div class="mesa gl-cab inf-cab inf-mapa"><span class="ran">${icoMenu(ICO_E.prueba)}</span><span><b>Campo de entrenamiento</b><small>Muñecos para medir daño, aguante y curas, y probar cambios sin riesgo.</small></span>${boton('Entrenar', 'data-a="entrena"')}</div>`;
