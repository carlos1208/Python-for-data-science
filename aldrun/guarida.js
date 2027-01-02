// La guarida del jefe: la ventana de la mazmorra, con lo que guarda cada uno, y cómo se enseñan las piezas ancestrales. Sus reglas están en tesoros.js.
const legadoHtml = (T, n) => `<div class="legado"><b>${T.n}${n === undefined ? '' : ` <small>${n} de 4</small>`}</b><p class="${n > 1 ? 'si' : ''}"><i>2 piezas</i> ${T.dos.d}</p><p class="${n > 3 ? 'si' : ''}"><i>4 piezas</i> ${icoHtml('comun', T.cuatro.ico, QUAL[ANCESTRAL].c)}<b>${T.cuatro.n}.</b> ${T.cuatro.d}</p></div>`;
const legadosPuestos = h => legadosDe(h).map(({ k, T }) => legadoHtml(T, k)).join('');
const cuantoSale = d => `${SUERTE_JEFE[d] < 1 ? `Un ${Math.round(SUERTE_JEFE[d] * 100)} % de las veces suelta una` : 'Siempre suelta una'}, con temple de ${TEMPLE[d][0]} a ${TEMPLE[d][1]}`;
function tesorosHtml(r, d) { // lo que guarda el jefe de la región r, y lo que ya se ha conseguido
  const t = dePorJefe(r), h = lider(), el = (sendaDe(h) || { el: CLS[h.cls].els[0] }).el, J = G.jef && G.jef.f[r] || 0;
  return `<h3>Lo que guarda <small>${cuantasJefe(r)} de 4 conseguidas</small></h3><div class="tesoros">${sitiosJefe(r).map(s => { const it = { t, s, e: el, q: ANCESTRAL, k: TEMPLE[d][1] }, ya = tieneTesoro(r, s); return `<div class="tes ${ya ? 'ya' : ''}" data-tip="nue:${t}:${s}:${el}:${ANCESTRAL}:${it.k}"><span class="obj ancestral" style="--q:${QUAL[ANCESTRAL].c}">${icoObjeto(it)}</span><span><b>${itemName(it)}</b><small>${poderTesoro(t, s).n}</small></span></div>`; }).join('')}</div>
    <p>${cuantoSale(d)}.${SUERTE_JEFE[d] < 1 ? ` ${J ? `Llevas ${plural(J, 'victoria')} sin ninguna: ${J + 1 >= RACHA_JEFE ? 'en la próxima sale seguro' : `a la ${RACHA_JEFE}.ª sale seguro`}.` : `Si no sale en ${RACHA_JEFE - 1} victorias, en la siguiente sale seguro.`}` : ''} Primero salen las que nunca has tenido.</p>${legadoHtml(TESOROS[r])}`;
}
// Tras vencer a un jefe: la pieza que ha soltado, o cuánto falta para que salga
const finJefe = q => !q ? '' : q.it ? `<p class="ancestral-si">${icoUi('dun')}<span>¡Pieza ancestral!</span> ${cuantasJefe(q.r)} de 4 ${jefeDe(q.r)}</p>` : `<p class="mut">Esta vez no ha soltado ninguna pieza ancestral. ${q.n + 1 >= RACHA_JEFE ? 'En la próxima victoria sale seguro.' : `Llevas ${plural(q.n, 'victoria')} sin ella: a la ${RACHA_JEFE}.ª sale seguro.`}</p>`;
P.dun = {
  t: () => `Guarida ${jefeDe(G.r)}`, h(st) {
    const r = G.r, R = REGIONS[r], m = G.maz[r] || 0, d = st.d ?? Math.min(2, m); st.d = d; const D = DIFICULTAD[d];
    return `<div class="dos mazm"><div class="vivo jefe" data-vivo="m|${r}_b"></div><div class="col"><p>Tres salas seguidas, sin volver al campamento entre medias. En la última espera <b>${jefeEl(r)}</b>, de nivel ${regHi(r)}.</p><div class="dific">${DIFICULTAD.map((q, i) => `<button data-a="dif:${i}" class="${i === d ? 'on' : ''}" ${i <= m ? '' : 'disabled'}><b>${q.n}</b><small>${i <= m ? i < m ? 'Superada' : 'Disponible' : 'Supera la anterior'}</small></button>`).join('')}</div><p>${D.d}</p>${guaridaHtml()}${tesorosHtml(r, d)}
      <h3>Cómo pelea</h3>${mecHtml({ boss: 1, mob: r + '_b' })}<h3>Sus hechizos</h3><div class="hzj">${R.b[6].map(s => `<div><b>${s.n}</b><small>${s.cd ? `Recarga ${turnos(s.cd)}` : `${s.ap} PA`}${s.a ? ' · ' + ZONAS[s.a[0]](s.a[1]).toLowerCase() : ''}</small></div>`).join('')}</div><p class="mut">Recomendado: nivel ${regHi(r) - 3} o más, con una mascota bien criada. ${d ? 'En las dificultades altas se agradece ir con más gente.' : ''}</p><div class="fila fin">${boton('Ir con más gente', `data-a="mesa:maz:${r}:${d}"`)}${boton('Entrar en la mazmorra', 'data-a="entra"', 'oro gran')}</div></div></div>`;
  },
};
AC.dif = d => { PN.d = +d; suena('clic'); if (PN.vivo) PN.vivo.una('attack'); pintaPanel(); }; AC.entra = () => { const d = PN.d; cierra(1); entraMazmorra(G.r, d); };
