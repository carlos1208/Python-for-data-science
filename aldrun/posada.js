// Mis héroes: con quién se juega, los que descansan en la posada y el baúl por el que se pasan cosas. Las reglas están en vidas.js.
const SUERTE_BAUL = [100, 1000, 10000], HUECOS_POSADA = () => MAX_HEROES - losHeroes().length;
const lugarVida = v => `${REGIONS[v.r | 0].n}${(v.mx ?? 1) === 1 && (v.my ?? 1) === 1 ? '' : ', de camino'}`, oficiosVida = h => { const l = oficiosDe(h); return l.length ? l.map(k => OFICIOS[k].n).join(' y ') : 'Sin oficio'; };
function camaPosada(h, v, i) { // la tarjeta de un héroe; i < 0, el que se está jugando
  const e = sendaDe(h), ya = i < 0, inv = ya ? G.inv : v.inv || [], oro = ya ? G.gold : v.gold | 0;
  return `<div class="compa ${ya ? 'on' : ''}">${retratoAro(h, 'gran', `<em>${h.lvl}</em>`)}<b>${escapa(h.name)}</b><small>${CLS[h.cls].n}${e ? ' · ' + e.n : ''}</small>${e ? chipRol(e.rol) : '<span class="rol">Sin senda</span>'}<small class="vida-h">${ya ? lugarVida(G) : lugarVida(v)}<br>${oficiosVida(h)}<br>${cifra(oro)} coronas · ${plural(inv.length, 'objeto')}</small><div class="fila">${ya ? '<span class="si">Juegas ahora</span>' : `${boton('Jugar', `data-a="juegacon:${i}"`, 'oro')}${boton('Despedir', `data-a="despide:${i}"`)}`}</div></div>`;
}
const vPosada = () => { const l = nivelSalida(); return `<p>Se juega con un héroe cada vez, y cada uno guarda lo suyo: su bolsa, sus coronas, sus oficios, su historia y el sitio por el que anda. Las mascotas, el vestidor y los logros son de todos.</p>
  <div class="plantilla">${camaPosada(lider(), null, -1)}${enPosada().map((v, i) => camaPosada(v.h, v, i)).join('')}${cabenHeroes() ? `<button class="compa nuevo" data-a="recluta"><span>+</span><b>Nuevo héroe</b><small>${l > 1 ? `Empieza en el nivel ${l}, con equipo, porque ya tienes un héroe de nivel ${MAXLV}` : `Empieza en el nivel 1. Cuando un héroe tuyo llegue al ${MAXLV}, los siguientes empezarán en el ${VETERANO.nivel}`}</small></button>` : ''}</div>`; };
function vBaul(st) { // dos montones, el de la bolsa y el del baúl: se toca una cosa y cambia de lado
  const b = baul(), m = enOrden(Object.entries(G.res).filter(q => q[1] > 0)), n = enOrden(Object.entries(b.res).filter(q => q[1] > 0)), por = (a, b) => b[0].t - a[0].t || b[0].q - a[0].q;
  const piezas = (l, saca) => l.length ? `<div class="rejilla">${l.map((x, i) => [x, i]).sort(por).map(([x, i]) => casillaObjeto(x, `data-a="balp:${i}:${saca}" data-tip="${saca ? 'bau' : 'bol'}:${i}"`)).join('')}</div>` : `<p class="mut">${saca ? 'No hay ninguna pieza guardada.' : 'No llevas ninguna pieza en la bolsa.'}</p>`;
  const mats = (l, saca) => l.length ? `<div class="recs">${l.map(([k, n]) => `<button class="rec" data-a="balm:${k}:${saca}" data-tip="res:${k}">${esGema(k) ? icoGema(k) : icoRecurso(k)}<b>${n}</b></button>`).join('')}</div>` : `<p class="mut">${saca ? 'Nada guardado.' : 'No llevas materiales.'}</p>`;
  const oro = (k, n, saca) => `<div class="fila">${SUERTE_BAUL.filter(q => q < n).slice(0, 3).map(q => boton(cifra(q), `data-a="balo:${k}:${q}:${saca}"`)).join('')}${n ? boton(`Todo: ${cifra(n)}`, `data-a="balo:${k}:${n}:${saca}"`) : '<span class="mut">Nada</span>'}</div>`;
  return `<p>Lo que dejes aquí lo puede coger cualquiera de tus héroes. Toca una cosa para cambiarla de lado.</p><div class="dos baul"><div class="col"><h3>Lo que lleva ${escapa(lider().name)} <small>${G.inv.length} de ${MAX_BOLSA}</small></h3><h4>${icoUi('oro')}Coronas para guardar</h4>${oro('gold', G.gold, 0)}${piezas(G.inv, 0)}<div class="fila sep"><h4>Materiales</h4>${m.length ? boton('Guardarlos todos', 'data-a="balt:0"') : ''}</div>${mats(m, 0)}</div>
  <div class="col"><h3>En el baúl <small>${b.inv.length} de ${BAUL.piezas}</small></h3><h4>${icoUi('oro')}Coronas guardadas</h4>${oro('gold', b.gold, 1)}${b.ch ? `<h4>${icoChatarra()}Chatarra guardada</h4>${oro('ch', b.ch, 1)}` : ''}${piezas(b.inv, 1)}<div class="fila sep"><h4>Materiales</h4>${n.length ? boton('Cogerlos todos', 'data-a="balt:1"') : ''}</div>${mats(n, 1)}</div></div>`;
}
TIP.bau = i => G.baul && G.baul.inv[i] ? fichaObjeto(G.baul.inv[i], lider()) + filasMejora(G.baul.inv[i]) : '';
P.team = { t: 'Mis héroes', h: st => `<div class="selec grande">${['Héroes', 'Baúl'].map((t, i) => `<button data-a="posv:${i}" class="${(st.v | 0) === i ? 'on' : ''}">${t}</button>`).join('')}</div>${st.v ? vBaul(st) : vPosada()}` };
AC.posv = v => { PN.v = +v; suena('clic'); pintaPanel(); $('pbody').scrollTop = 0; };
AC.balp = (i, saca) => { if (!pasaPieza(+i, +saca)) { suena('no'); return void aviso(+saca ? 'No cabe en la bolsa' : 'El baúl está lleno', 'mal'); } hecho('equipa'); }; AC.balm = (k, saca) => { if (pasaMonton(k, Infinity, +saca)) hecho('equipa'); }; AC.balt = saca => { if (+saca ? sacaTodo() : cabeTodo()) hecho('equipa'); }; AC.balo = (k, n, saca) => { if (pasaCuenta(k, +n, +saca)) hecho('oro'); };

// ---- Cambiar de héroe: el que jugaba se queda donde está, con todo lo suyo, y se aparece donde lo dejó el otro ----
async function juegaCon(i) {
  const v = enPosada()[i]; if (!v || ocupado || modo !== 'mundo' || EN) return false; if (EV.mesa || EV.va) dejaMesa(); ocupado = true; cierra(1); suena('portal'); await telon(1);
  if (!cambiaVida(i)) { await telon(0); ocupado = false; return false; } await estrenaVida(); await telon(0); pideSenda(); aviso(`Ahora juegas con <b>${escapa(lider().name)}</b>`, 'bien'); return true;
}
async function estrenaVida() { quien = 0; guia = null; CAM.zm = 0; CAM.quieta = 0; await llega(null, { sinTelon: 1, callado: 1 }); if (EV.est === 'lista') protege('la sala', anuncia); if (AR.est === 'lista') protege('la ficha', () => mandaFicha()); }
AC.juegacon = i => juegaCon(+i);
AC.despide = async i => { const v = enPosada()[+i]; if (!v) return; if (!await pregunta(`¿Despedir a ${escapa(v.h.name)}?`, `Tiene nivel ${v.h.lvl}. Su equipo, sus coronas y sus materiales pasan al baúl, pero su nivel y su historia se pierden para siempre.`, 'Despedir')) return; if (enPosada()[+i] !== v) return; despideVida(+i); hecho(); };
AC.recluta = () => { if (!cabenHeroes()) return void suena('no'); cierra(1); creaHeroe(1); };
