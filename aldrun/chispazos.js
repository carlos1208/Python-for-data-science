// Lo que se ve de los combos: el contador de ritmo, la huella de cada elemento y un estallido propio para cada reacción. Las reglas están en combos.js.
const CHISPAZO = { // u: a quién le pasa; cada una mezcla los dibujos de sus dos elementos
  av(u) { const { x, y } = u.v, h = alturaDe(u); for (let i = 0; i < 3; i++) setTimeout(() => { EF.zigzag([x + (i - 1) * .7, 5.4, y - .4], [x, h * .5, y], 'luz', .09, .32, 8, .45); EF.fogonazo(x, h * .5, y, 'luz', 1.1); }, i * 70 / ritmo()); EF.chispas(x, h * .5, y, 'luz', 18, 5); EF.onda(x, y, 'luz', 1.8, .5); EF.tierra(x, y, 'a', 1.9, .7); M3.sacude(.5); },
  va(u) { const { x, y } = u.v; EF.domo(x, y, 'hie', 1.35, .7); EF.trozos(x, y, EF.COL.hie[1], 12, 2.6, .13); EF.suben(x, y, 'hie', 20, EF.ATLAS.copo, .8); EF.onda(x, y, 'hie', 1.7, .6); EF.mancha(x, y, EF.ATLAS.copo, EF.COL.hie[1], 1.5, 1.4, { ad: .5 }); },
  af(u) { const { x, y } = u.v, h = alturaDe(u); EF.fogonazo(x, h * .4, y, 'f', 1); EF.niebla(x, .3, y, 14, 1.5, 1.7, { c: [.92, .96, 1], d: 1.3 }); EF.humo(x, h * .6, y, [.9, .95, 1], 12, .9); EF.onda(x, y, 'a', 1.8, .6); },
  at(u) { const { x, y } = u.v; EF.mancha(x, y, EF.ATLAS.salpicon, [.3, .19, .1], 2, 1.8); EF.sueltos(x, .5, y, 't', 14, 3); EF.sueltos(x, .5, y, 'a', 10, 3); EF.tierra(x, y, 't', 1.9, .8); EF.pared(x, y, 't', 1.2, .6, .6); EF.nubes(x, .15, y, 12, 1.4, 1.5, { c: [.4, .27, .15], d: 1 }); M3.sacude(.35); },
  ft(u) { const { x, y } = u.v; EF.mancha(x, y, EF.ATLAS.grietas, [1.7, .5, .1], 1.9, 1.5, { ad: .8 }); EF.columna(x, y, 'f', .8, 2.6, .6); EF.trozos(x, y, EF.COL.f[1], 10, 3.2, .12); EF.tierra(x, y, 'f', 1.8, .8); EF.suben(x, y, 'f', 14, EF.ATLAS.llama, .7); M3.sacude(.45); },
  fv(u) { const { x, y } = u.v; EF.helice(x, y, EF.COL.f, { h: 2.6, r: .8, v: 2.4, d: .5, n: 3, an: .1 }); EF.helice(x, y, EF.COL.v, { h: 2.2, r: .6, v: 2, d: .45, n: 2, an: .06 }); EF.pared(x, y, 'f', 2.2, 1, .6); M3.sacude(.4); },
  tv(u) { const { x, y } = u.v, h = alturaDe(u); EF.trozos(x, y, EF.COL.tie[1], 14, 3.4, .12); EF.haces(x, h * .5, y, 'tie', 12, 1.8, .4); EF.suben(x, y, 'tie', 18, EF.ATLAS.esquirla, .8); EF.alza(x, h * .5, y, EF.ATLAS.estrella, EF.COL.tie[0], EF.COL.tie[1], 1.7, { d: .45 }); EF.onda(x, y, 'tie', 1.7, .6); },
}, alturaDe = u => u.v.act ? u.v.act.alto * u.v.act.g.scale.y : 1.4;
const COL_COMPAS = ['#ffe08a', '#ffe08a', '#ffd05a', '#ffb347', '#ff8a3c', '#ff6a4a'];
function marcaCompas(e) { // justo antes de salir el poder: cuánto se lleva y si la racha se corta
  const u = e.u, n = Math.min(e.n, COMPAS.tope + 1); if (oculto(u)) return; if (e.corta > 1) { OV.salta(u, 'Pierde el ritmo', { palabra: 1, c: '#b9c2d8', t: 16 }); return; } if (e.n < 2) return;
  OV.salta(u, `Ritmo ×${e.n}`, { palabra: 1, c: COL_COMPAS[n], t: 15 + n * 2, sub: `+${e.v} %`, sc: '#fff3c8' }); suena('compas' + (n - 1)); EF.onda(u.v.x, u.v.y, 'luz', .7 + n * .25, .5); if (n > 3) EF.suben(u.v.x, u.v.y, 'luz', 6 * n, EF.ATLAS.nota, .6); if (n > COMPAS.tope) { EF.columna(u.v.x, u.v.y, 'luz', .5, 3, .35); EF.pared(u.v.x, u.v.y, 'luz', 1.4, .5, .5); }
  if (mio(u) && !LU.auto) aConsejo('ritmo');
}
async function muestraReac(e) {
  const R = REAC[e.id], u = e.u; suena('reac_' + e.id); protege('una reacción', () => CHISPAZO[e.id](u)); OV.salta(u, `¡${R.n}!`, { palabra: 1, c: R.c, t: 27 }); diario(`<b style="color:${R.c}">${R.n}</b> sobre ${nombreDe(u)}`); if (!ene(e.src)) aConsejo('reacciones'); await dormir(.22);
}
const muestraSalto = e => { if (!e.a.v || !e.w.v) return; EF.zigzag([e.a.v.x, alturaDe(e.a) * .55, e.a.v.y], [e.w.v.x, alturaDe(e.w) * .55, e.w.v.y], 'luz', .1, .34, 9, .4); EF.chispas(e.w.v.x, alturaDe(e.w) * .5, e.w.v.y, 'luz', 12, 4); suena('roce', .6); return dormir(.1); };
// ---- Tablero ----
const compasHtml = u => { if (!u.hero || F.cur !== u) return ''; const n = Math.min(COMPAS.tope, u.racha.length); return `<span class="compas n${n}" data-tip="compas:" style="--c:${COL_COMPAS[n]}">${icoUi('compas')}<span class="nota_">${Array.from({ length: COMPAS.tope }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>${n ? `<b>+${n * COMPAS.pct} %</b>` : ''}</span>`; };
TIP.compas = () => { const u = LU && LU.u, n = u ? Math.min(COMPAS.tope, u.racha.length) : 0; return `<div class="ficha"><header><span class="ran">${icoUi('compas')}</span><div><b>Ritmo</b><small>${n ? `El próximo poder distinto: ${nombreCompas(n)}` : 'Empieza con tu primer poder'}</small></div></header><p>Cada poder distinto que encadenas en tu turno da un ${COMPAS.pct} % más de daño, curas y escudos al siguiente, hasta un ${COMPAS.pct * COMPAS.tope} %. Repetir uno corta la racha: guarda lo más fuerte para el final.</p>${u && u.racha.length ? `<p class="mut">Ya has usado: ${u.racha.join(', ')}.</p>` : ''}</div>`; };
const pieCompas = (u, sp) => { const v = F && modo === 'lucha' && F.cur === u && u.hero ? F.compas(u, sp) : 0; return v ? `<p class="si">Con el ritmo que llevas: +${v} %.</p>` : F && modo === 'lucha' && F.cur === u && u.racha.length > 1 && u.racha.includes(sp.n) ? '<p class="no">Ya lo has lanzado: repetirlo corta el ritmo.</p>' : ''; };
// La huella que lleva una unidad, para su ficha
const textoHuella = (u, F) => { const h = F && F.marcaDe && F.marcaDe(u); if (!h) return ''; const l = ['t', 'f', 'a', 'v'].filter(e => reacDe(h.e, e)).map(e => { const R = REAC[reacDe(h.e, e)]; return `<li>${icoUi(e)}<span>Con ${ELS[e].n.toLowerCase()}: <b style="color:${R.c}">${R.n}</b><small>${R.d}</small></span></li>`; }).join(''); return `<div class="huella" style="--c:${ELS[h.e].c}"><b>${icoUi(h.e)}Huella de ${ELS[h.e].n.toLowerCase()} <small>${turnos(h.t)}</small></b><ul class="fx">${l}</ul></div>`; };
// Las reacciones que sabe hacer un grupo, para la ventana de Grupo
const reacIco = k => icoHtml('comun', ...REAC[k].ico);
function reacGrupoHtml(hs) {
  const l = reacsDe(hs.map(h => { const e = sendaDe(h); return { el: e ? e.el : CLS[h.cls].els[0], n: h.name }; })), hay = new Map(l.map(q => [q[0], q])), par = k => k === 'av' || k === 'va' ? `${ELS[k[0]].n} y después ${ELS[k[1]].n.toLowerCase()}` : `${ELS[k[0]].n} y ${ELS[k[1]].n.toLowerCase()}`;
  return `<h3>Reacciones del grupo</h3><p class="mut">Cada golpe deja en el enemigo la huella de su elemento. Si otro lo alcanza con un elemento distinto antes de que se borre, reaccionan.${l.length ? '' : ' Todo tu grupo pega con el mismo elemento, así que ahora no provoca ninguna.'}</p><div class="reacs">${Object.entries(REAC).map(([k, R]) => { const q = hay.get(k); return `<div class="reac ${q ? 'on' : ''}" style="--c:${R.c}">${reacIco(k)}<div><b>${R.n}</b><small class="par">${icoUi(k[0])}${icoUi(k[1])} ${par(k)}${q ? ` · ${escapa(q[1].n)} + ${escapa(q[2].n)}` : ''}</small><small>${R.d}</small></div></div>`; }).join('')}</div>`;
}
Object.assign(CONSEJOS, {
  ritmo: `Has encadenado dos poderes distintos: eso es <b>ritmo</b>. Cada uno que sumes en el turno pega y cura un ${COMPAS.pct} % más, hasta un ${COMPAS.pct * COMPAS.tope} %. Si repites uno, vuelves a empezar.`,
  reacciones: 'Dos elementos distintos sobre el mismo enemigo <b>reaccionan</b>. Fíjate en la huella que lleva junto a la vida: agua, fuego, tierra o aire. En la ventana de Grupo tienes las que puede hacer tu trío.',
});
