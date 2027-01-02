// Portada y creación de héroe: los diez héroes esperan en la plaza y la cámara se acerca a quien elijas.
const TONO_PELO = ['#5a3825', '#2b2230', '#c9782e', '#efd27a', '#e9e6ea', '#b0344a', '#3f8f9c'], TONO_PIEL = ['#ffdcbf', '#f2c39b', '#d39a6a', '#a86c43', '#754528'], TONO_ROPA = ['#c9503c', '#e2872d', '#d0a22c', '#4f9e4a', '#2f9c93', '#3c78b8', '#54516e', '#8f2436', '#e0799c', '#8a5fb0'];
const PALETA = { hair: [...TONO_PELO, '#17151c', '#8a8d99', '#7a4fb8', '#3f6fd0', '#4f9a4a', '#ec86b4', '#ff6a2a', '#9ff0e0'], skin: [...TONO_PIEL, '#4f301f', '#ffeee2', '#a9c48a', '#8fb0dc', '#b79ad8', '#e08a78'], col: [...TONO_ROPA, '#2c2a36', '#e9e2d2', '#7a5a3a', '#a6d13f', '#5fc8f0', '#23407e', '#ff5a9a', '#ffd86a'] }; // todo lo que ofrece el vestidor
const NOMBRES = ['Aren', 'Brisa', 'Cael', 'Dunia', 'Eirik', 'Fara', 'Galo', 'Hebra', 'Ilan', 'Juna', 'Kiro', 'Lume', 'Mirto', 'Nadir', 'Oria', 'Piro', 'Runa', 'Sauco', 'Tola', 'Vero'];
let ESC = null, NU = null; // ESC: cuerpos del escenario; NU: { cls, col, hair, skin, name, esp (senda que se mira), otro }
const alAzar = l => l[Math.random() * l.length | 0], FILA = ['baluarte', 'saeta', 'filo', 'piromante', 'savia', 'domador', 'cronista', 'sanguino', 'tahur', 'runico'];

function montaEscena() {
  vacia(); F = null; const e = campamento(0, 1), sobra = c => c[1] > 1 && !/lantern/.test(c[3]); e.objs = e.objs.filter(o => o.k !== 'misiones'); e.casas = e.casas.filter(c => !sobra(c)); M3.mapa(new Map(), { region: 0, semilla: 5, ...e, salidas: {} }); M3.rejilla.value = 0;
  ESC = FILA.map((cls, i) => { const u = { hero: { cls }, cls }; forma(u, i); encarna(u, Math.PI / 4 + u.a * .05); return u; });
  for (const cls of FILA) RETRATO.cara({ cls }); // las caras se van pintando ya, para que el elenco salga completo
}
function forma(u, i) { // en pantallas anchas, un arco; en vertical, dos filas para que quepan los diez
  const t = (i - 4.5) / 4.5, k = (i >> 1) - 2, atras = i % 2; [u.a, u.b, u.paso] = innerWidth / innerHeight > .8 ? [t * 6, 5.4 - t * t * 2.7, 1.5] : [k * 1.85 + (atras ? .46 : -.46), (atras ? 4 : 5.7) - k * k * .16, atras ? 3.2 : 1.5]; u.x = 7 + (u.a + u.b) * Math.SQRT1_2; u.y = 7 + (u.b - u.a) * Math.SQRT1_2;
}
function reforma() { if (!ESC) return; ESC.forEach((u, i) => { forma(u, i); const k = NU && u.cls === NU.cls ? u.paso * Math.SQRT1_2 : 0; u.v.x = u.x + k; u.v.y = u.y + k; }); encuadraEscena(0); }
function encuadraEscena(s = 1.1) { // portada: todos a la vista; creación: quien se está mirando
  const r = innerWidth / innerHeight; if (modo === 'titulo') return enfoca({ a: 0, b: r < 1 ? 3.4 : 1.9, z: r < .8 ? 1.8 : r < 1 ? 1.55 : 1.5, y: r < 1 ? .9 : 1.05, el: r < 1 ? .32 : .3 }, s);
  const u = ESC.find(u => u.cls === NU.cls); return enfoca({ a: u.a + (estrecho() ? 0 : r > 1.4 ? .5 : .75), b: u.b + u.paso, z: estrecho() ? 4.8 : 4.1, y: estrecho() ? .78 : .34, el: .17 }, s);
}

function alFrente(s = .5) { // quien se elige da un paso al frente
  for (const u of ESC) { const k = NU && u.cls === NU.cls ? u.paso * Math.SQRT1_2 : 0, x = u.x + k, y = u.y + k, x0 = u.v.x, y0 = u.v.y; if (Math.hypot(x - x0, y - y0) > .05) { u.v.act.base('walk'); tween(s, q => { u.v.x = x0 + (x - x0) * q; u.v.y = y0 + (y - y0) * q; }).then(() => u.v.act && u.v.act.base('idle')); } } }

// ---- Portada ----
async function portada(callada) {
  if (EV.mesa || EV.va) dejaMesa(); if (!callada) await telon(1); modo = 'titulo'; NU = null; G = leeLocal(); M3.cine.k = 0; nPlano++; talla(); montaEscena(); encuadraEscena(0); $('hud').hidden = $('crear').hidden = true; $('portada').hidden = false; document.body.dataset.modo = 'titulo'; pintaPortada(); ajustaSonido(); ponMusica('titulo'); if (!callada) { await M3.listo(); await telon(0); }
}
const resumen = g => { const h = g.heroes[g.party[0]]; return `${retratoAro(h, '', `<em>${h.lvl}</em>`)}<span><b>${escapa(h.name)}</b><small>${CLS[h.cls].n} · ${REGIONS[g.r].n}</small></span>`; };
function pintaPortada() {
  const g = leeLocal(); $('portada').innerHTML = `<h1><small>Crónicas de</small>Aldrún</h1><div class="menu-p">${g ? `<button class="sigue" data-a="continua">${resumen(g)}<em>Continuar</em></button>` : ''}${nube.otra ? `<button class="sigue" data-a="continua:1">${resumen(nube.otra)}<em>Partida de tu cuenta</em></button>` : ''}<div class="fila">${boton(g || nube.otra ? 'Nueva partida' : 'Empezar la aventura', 'data-a="nueva"', g || nube.otra ? '' : 'oro gran')}<button class="mudo ${G && !G.opt.mus ? 'no' : ''}" data-a="mudo" data-tip="txt:Música y sonido" aria-label="Música y sonido">♪</button></div>${g || nube.otra ? '<button class="seguro" data-a="seguro">¿Se queda parado? Entrar en modo seguro</button>' : ''}<div class="fila cines"><button class="seguro" data-a="cine:intro">Ver la introducción</button>${cinesVistos().jefe ? '<button class="seguro" data-a="cine:jefe">Ver los combates</button>' : ''}</div>${sinEntrar() ? `${hayGoogle() ? botonGoogle('entra', 'Entrar con Google') : ''}<button class="seguro" data-a="abre:red">${GOO.hay === 1 ? 'Tengo un código de invitación' : 'Jugar con tus amigos'}</button>` : ''}${instalaHtml()}</div><p class="pie-p">Rol táctico por turnos · diez clases y treinta sendas · hasta el nivel 200</p>`;
}
let silencio = 0; AC.mudo = () => { if (G) { const v = G.opt.mus || G.opt.snd ? 0 : 1; G.opt.mus = G.opt.snd = v; guarda(); } else silencio = silencio ? 0 : 1; ajustaSonido(); $('portada').querySelector('.mudo').classList.toggle('no', !!(G ? !G.opt.mus : silencio)); };
AC.continua = async (deNube, seguro) => { const g = deNube ? nube.otra : leeLocal(); if (!g || ocupado) return; if (!deNube && nube.otra && nube.doc) { const h = nube.otra.heroes[nube.otra.party[0]]; if (!await pregunta('¿Seguir con esta?', `En tu cuenta hay otra partida, con ${escapa(h.name)} de nivel ${h.lvl}. Si sigues con la de este aparato, la de tu cuenta se perderá.`, 'Seguir con esta', 'Volver')) return; sueltaOtra(); } suena('confirma'); G = g; if (seguro) { Object.assign(G, { r: 0, mx: 1, my: 1, x: 4, y: 5 }); G.opt.gfx = 1; } if (deNube) { nube.otra = null; nube.lista = nube.doc ? 1 : 0; } return empieza(); };
AC.seguro = async () => { const n = nube.otra ? 1 : 0; if (!ocupado && await pregunta('¿Entrar en modo seguro?', 'Abre tu partida en la Pradera con los gráficos al mínimo. No pierdes nada: después puedes subirlos en Ajustes y volver con el portal.', 'Entrar')) AC.continua(n, 1); };
AC.nueva = async () => { if (ocupado) return; suena('clic'); if (leeLocal() && !await pregunta('¿Empezar de nuevo?', 'Tu partida actual se sustituirá cuando crees al nuevo héroe. Si quieres conservarla, copia antes su código en Ajustes.', 'Empezar de nuevo')) return; if (nube.otra && nube.doc && !leeLocal() && !await pregunta('¿Empezar de nuevo?', 'En tu cuenta ya hay una partida. Si creas un héroe nuevo, se perderá.', 'Empezar de nuevo')) return; sueltaOtra(); if (!cinesVistos().intro) await veCine('intro'); creaHeroe(0); };

// ---- Creación ----
async function creaHeroe(otro) {
  const c = CLASSES[otro ? CLASSES.findIndex(c => !G.heroes.some(h => h.cls === c.id)) : 0] || CLASSES[0]; NU = { cls: c.id, col: c.col, hair: ROSTRO.TINTE[c.id], skin: TONO_PIEL[1], name: alAzar(NOMBRES.filter(n => !otro || !G.heroes.some(h => h.name === n))), esp: 0, otro };
  if (otro) { ocupado = true; await telon(1); modo = 'crear'; $('hud').hidden = true; montaEscena(); M3.cine.k = 0; talla(); encuadraEscena(0); ponMusica('titulo'); } else { modo = 'crear'; const k = M3.cine.k; talla(); M3.cine.k = k; encuadraEscena(1.5); }
  document.body.dataset.modo = 'crear'; $('portada').hidden = true; $('crear').hidden = false; pintaCrear(); alFrente(otro ? 0 : .8); if (otro) { await M3.listo(); await telon(0); ocupado = false; } posa();
}
const posa = () => { const u = ESC && ESC.find(u => u.cls === NU.cls); if (u && u.v.act) u.v.act.una(alAzar(['attack', 'cast', 'cheer'])); };
const muestras = (k, l, n, sel = NU[k], ac = 'tono') => `<div class="tonos"><span>${n}</span>${l.map(x => `<button data-a="${ac}:${k}:${x}" class="${sel === x ? 'on' : ''}" style="background:${x}" aria-label="${n} ${x}"></button>`).join('')}</div>`;
function pintaCrear() {
  const c = CLS[NU.cls], e = c.esp[NU.esp], y = ($('crear').querySelector('.hoja') || {}).scrollTop || 0, x = ($('crear').querySelector('.elenco') || {}).scrollLeft || 0, hz = (s, i) => `<span class="ran" data-tip="hzs:${c.id}:${i}:${s.n}">${icoHechizo(s, c.id, e.el)}</span>`;
  $('crear').innerHTML = `<div class="elenco">${FILA.map(id => { const q = CLS[id]; return `<button data-a="clase:${id}" class="${id === c.id ? 'on' : ''}">${retratoAro({ cls: id })}<b>${q.n}</b></button>`; }).join('')}</div>
    <div class="hoja marco"><header><h2>${c.n}</h2><span>${c.els.map(k => `${icoUi(k)}${ELS[k].n}`).join(' ')}</span><span class="dificil" data-tip="txt:Dificultad">${[1, 2, 3].map(i => `<i class="${i <= c.dif ? 'on' : ''}"></i>`).join('')} ${['', 'Fácil', 'Media', 'Alta'][c.dif]}</span></header><p>${c.d}</p>
      <div class="pasiva"><span class="ran">${icoRec(c.id)}</span><div><b>${c.rec.n}</b><p>${c.rec.d}</p></div></div><h3>Hechizos de clase</h3><div class="hzs">${porNivel(c.sp).map(s => hz(s, NU.esp)).join('')}</div>
      <h3>Sendas desde el nivel ${LV_SENDA}</h3><div class="tres">${c.esp.map((s, i) => `<button data-a="mira:${i}" class="${i === NU.esp ? 'on' : ''}" style="--c:${ROL[s.rol].c}"><span class="esc">${icoHtml(c.id, s.ico, s.el)}</span><b>${s.n}</b>${chipRol(s.rol)}</button>`).join('')}</div><p>${e.d}</p><p class="mut">${e.juego || ''}</p><div class="hzs">${porNivel(e.sp).map(s => hz(s, NU.esp)).join('')}</div></div>
    <div class="nace marco"><div class="nombre"><input id="hname" maxlength="16" value="${escapa(NU.name)}" aria-label="Nombre del héroe" autocomplete="off" spellcheck="false"><button class="bt" data-a="azar" aria-label="Otro nombre" data-tip="txt:Otro nombre">↻</button></div>${muestras('col', [c.col, ...TONO_ROPA.filter(q => q !== c.col)].slice(0, 10), 'Ropa')}${muestras('hair', [ROSTRO.TINTE[c.id], ...TONO_PELO], 'Pelo')}${muestras('skin', TONO_PIEL, 'Piel')}<div class="fila">${boton('Volver', 'data-a="vuelve"')}${boton(NU.otro ? 'Unir al grupo' : 'Crear héroe', 'data-a="nace"', 'oro gran')}</div></div>`;
  $('hname').oninput = q => { NU.name = q.target.value; }; $('crear').querySelector('.hoja').scrollTop = y; const l = $('crear').querySelector('.elenco'); l.scrollLeft = x; const on = l.querySelector('.on'); if (estrecho() && on) l.scrollLeft = on.offsetLeft - l.clientWidth / 2 + on.offsetWidth / 2;
}
const revisteA = cls => { const u = ESC.find(u => u.cls === cls), rot = u.v.act.rot, { x, y } = u.v; desencarna(u); u.hero = cls === NU.cls ? { cls, col: NU.col, hair: NU.hair, skin: NU.skin } : { cls }; encarna(u, rot); u.v.x = x; u.v.y = y; };
AC.clase = id => { if (id === NU.cls) return posa(); const antes_ = NU.cls; Object.assign(NU, { cls: id, col: CLS[id].col, hair: ROSTRO.TINTE[id], esp: 0 }); revisteA(antes_); revisteA(id); suena('elige'); pintaCrear(); encuadraEscena(.8); alFrente(); posa(); $('crear').querySelector('.hoja').scrollTop = 0; };
AC.mira = i => { NU.esp = +i; suena('clic'); pintaCrear(); }; AC.tono = (k, v) => { NU[k] = v; suena('clic'); revisteA(NU.cls); pintaCrear(); }; AC.azar = () => { NU.name = alAzar(NOMBRES.filter(n => n !== NU.name)); suena('clic'); pintaCrear(); };
AC.vuelve = async () => { if (ocupado) return; suena('clic'); if (NU.otro) { ocupado = true; await telon(1); $('crear').hidden = true; ESC = null; M3.cine.k = 0; nPlano++; modo = 'mundo'; talla(); await llega(null, { sinTelon: 1 }); await telon(0); abre('team'); } else portada(); };
AC.nace = async () => {
  if (ocupado) return; const nm = NU.name.trim().slice(0, 16) || 'Sin nombre', otro = NU.otro; if (!otro) { const op = G && G.opt; G = partidaNueva(); if (op) G.opt = { ...G.opt, ...op }; else if (silencio) G.opt.mus = G.opt.snd = 0; }
  const h = newHero(nm, NU.cls, NU.col, NU.hair); h.skin = NU.skin; if (otro) { const l = Math.max(1, lider().lvl / 2 | 0); if (l > 1) { h.lvl = l; h.pts = (l - 1) * 5; } } G.heroes.push(h); const i = G.heroes.length - 1; if (G.party.length < 3) G.party.push(i); if (otro) armadoRecomendado(h);
  ocupado = true; suena('nivel'); const u = ESC.find(u => u.cls === NU.cls); u.v.act.una('cheer'); EF.subeNivel(u.v); guarda(); await dormir(1); ocupado = false; await empieza(); if (otro) aviso(`${escapa(nm)} se une a tus héroes`, 'bien');
};
