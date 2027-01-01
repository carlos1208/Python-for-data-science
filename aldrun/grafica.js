// Gráficas del informe de entrenamiento, pensadas para entenderse de un vistazo: el icono de cada poder y de cada estado, las estrellas de la nota, las columnas por ronda y de dónde sale cada estado. Las cuentas están en entreno.js y las hojas, en informe.js
const ESTRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l3.2 6.6 7.2 1-5.3 5 1.3 7.2L12 18l-6.4 3.4 1.3-7.2-5.3-5 7.2-1z"/></svg>', estrellasE = n => `<span class="ie-estrellas" role="img" aria-label="${n} de 5 estrellas">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}">${ESTRELLA}</i>`).join('')}</span>`;
const SUELTO_ICO = { m: 'mas', x: 'res', t: 'tal' }, vecesE = v => v < 9.95 ? num1(v) : cifraE(v), cortaE = v => v >= 1e6 ? num1(v / 1e6) + ' M' : v >= 1e4 ? cifraE(v / 1e3) + ' mil' : v < 9.95 ? num1(v) : cifraE(v);

// ---- Iconos ----
const icoDeHechizo = (h, s) => { const e = sendaDe(h); return s.arma ? icoObjeto({ s: 'arma', t: 0, e: e ? e.el : 't', ...h.eq.arma, ...(formasDe(h)[0] ? { w: formaArma(h) } : {}) }) : icoHechizo(s, h.cls, e && e.el); };
function icoParte(h, n) { // un talento, una pasiva o una pieza por su nombre
  const c = CLS[h.cls], e = sendaDe(h), T = talentosDe(h), f = T.findIndex(t => t.ops.some(o => o && o.n === n)); if (f >= 0) return icoTalento(T[f].ops.find(o => o && o.n === n), f, h.cls, e ? e.rol : 'dano'); for (const [q, pal] of [[c.pas, 'pas'], [e && e.pas, 'pas'], [e && e.cum, 'luz']]) if (q && q.n === n) { const pals = [pal, 'luz', 'cum'].find(x => fondoIco(h.cls, q.ico, x)); return pals ? icoHtml(h.cls, q.ico, pals) : icoUi('tal'); }
  const it = Object.values(h.eq).find(it => it && (esUnico(it) && OBRAS[it.t] && poderDe(it.t, it.s).n === n || esAncestral(it) && hayAncestral(it.t, it.s) && poderTesoro(it.t, it.s).n === n || it.z && leVale(it.z, h) && esencia(it.z).n === n)); return it ? icoObjeto(it) : icoUi('inv');
}
function icoPow(h, k) { // el icono de lo que hace algo: las mismas claves que nombrePow
  const c = k.slice(1), lib = heroSpells(h); if (SUELTO_ICO[k]) return icoUi(SUELTO_ICO[k]); if (k[0] === 's') { const s = lib.find(s => s.cod === c); return s ? icoDeHechizo(h, s) : icoUi('pow'); }
  if (k[0] === 't') return icoParte(h, c);
  if (k[0] === 'i') { const s = lib.find(s => s.fx.some(f => f.k === 'sum' && SUMMONS[f.id] && SUMMONS[f.id].n === c)); return s ? icoDeHechizo(h, s) : icoUi('team'); } return k[0] === 'e' ? EST[c] ? icoEstado(c) : icoUi('peligro') : k[0] === 'r' && REAC[c] ? reacIco(c) : icoUi('pow');
}
function icoEst(h, k) { // el de un estado: las mismas claves que nombreEst. Las mejoras con nombre de poder llevan el de ese poder
  const c = k.slice(1); if (k[0] === 'e') return EST[c] ? icoEstado(c) : icoUi('peligro'); const u = { Escudo: 'escudo', 'Menos PA': 'pa', 'Menos PM': 'pm' }[c]; if (u) return icoUi(u); const s = heroSpells(h).find(s => s.n === c); return s ? icoDeHechizo(h, s) : icoUi('peligro');
}
function icoPorNombre(hs, n) { // en las sesiones guardadas solo está el nombre
  for (const h of hs) { const s = heroSpells(h).find(s => s.n === n); if (s) return icoDeHechizo(h, s); } const u = Object.keys(SUELTOS).find(k => SUELTOS[k] === n); if (u) return icoUi(SUELTO_ICO[u]); const e = Object.keys(EST).find(k => EST[k].n === n), r = Object.keys(REAC).find(k => REAC[k].n === n); return e ? icoEstado(e) : r ? reacIco(r) : icoUi('pow');
}
const icoClave = (h, k) => k[0] === 'e' || k[0] === 'b' ? icoEst(h, k) : icoPow(h, k), nombreClave = (h, k) => k[0] === 'b' ? nombreEst(k) : nombrePow(h, k), fichaE = (ic, n, v = '') => `<span class="ie-ficha">${ic}<b>${n}</b>${v}</span>`, fichasE = (h, ks) => ks && ks.length ? `<div class="ie-fichas">${ks.map(k => fichaE(icoClave(h, k), escapa(nombreClave(h, k)))).join('')}</div>` : '';
const icoVariante = (k, h) => { const V = VARIANTE[k]; if (V.senda !== undefined) { const e = CLS[h.cls].esp[V.senda]; return icoHtml(h.cls, e.ico, e.el); } return icoUi({ rec: 'misiones', pun: 'fue', tal: 'tal', pod: 'spells', bol: 'inv' }[k] || 'pow'); };

// ---- Columnas: una por ronda, a trozos de colores con su icono dentro. Al tocar una se lee debajo ----
const COLS = {}, MUCHAS = 14;
function seriesE(l, n) { // las cinco que más suman, cada una con su color, y las demás juntas en gris. l: [{ n, ic, v }]
  const t = l.map(s => ({ ...s, tot: s.v.reduce((a, b) => a + b, 0) })).filter(s => s.tot > 0).sort((a, b) => b.tot - a.tot), S = t.slice(0, t.length === 6 ? 6 : 5).map((s, i) => ({ ...s, c: TINTA_E[i] })), R = t.slice(S.length); if (R.length) S.push({ n: 'Otros', ic: '', c: GRIS_E, v: Array.from({ length: n }, (_, j) => R.reduce((a, s) => a + (s.v[j] || 0), 0)), tot: R.reduce((a, s) => a + s.tot, 0) }); return S;
}
function columnasE(id, S, n, que, f = cifraE) { // id, para encontrarla; n, rondas; que, lo que se cuenta
  const H = 132, tot = Array.from({ length: n }, (_, j) => S.reduce((a, s) => a + (s.v[j] || 0), 0)), max = Math.max(...tot, 1e-9), finas = n > MUCHAS, cada = Math.ceil(n / MUCHAS), top = tot.indexOf(Math.max(...tot)); COLS[id] = { S, f, que, tot };
  const col = (_, j) => { let y = 0; const t = S.map(s => { const v = s.v[j] || 0, h = v / max * H; if (v <= 0) return ''; y += h; return `<i style="height:${Math.max(2, h - 2).toFixed(1)}px;background:${s.c}">${h >= 23 && !finas ? s.ic : ''}</i>`; }).join(''); return `<button type="button" class="ie-col" data-j="${j}" aria-label="Ronda ${j + 1}: ${f(tot[j])} ${que}"><span class="ie-pila">${t}${!finas || j === top ? `<b>${cortaE(tot[j])}</b>` : ''}</span><small>${j % cada ? '' : j + 1}</small></button>`; };
  return `<div class="ie-cols ${finas ? 'finas' : ''}" data-cols="${id}">${Array.from({ length: n }, col).join('')}</div><p class="ie-eje-x">Rondas</p><div class="ie-lectura" id="ie-lec-${id}" aria-live="polite"><em>Toca una columna para ver qué pasó en esa ronda.</em></div><div class="ie-fichas ie-claves">${S.map(s => `<span class="ie-ficha"><i style="background:${s.c}"></i>${s.ic}<b>${s.n}</b></span>`).join('')}</div>`;
}
function leeColumna(id, j) {
  const C = COLS[id], e = $('ie-lec-' + id); if (!C || !e) return; const l = C.S.map(s => ({ ...s, x: s.v[j] || 0 })).filter(s => s.x > 0).sort((a, b) => b.x - a.x); e.innerHTML = `<b>Ronda ${j + 1}: ${C.f(C.tot[j])} ${C.que}</b><div class="ie-fichas">${l.map(s => `<span class="ie-ficha"><i style="background:${s.c}"></i>${s.ic}<b>${s.n}</b><u>${C.f(s.x)}</u></span>`).join('') || 'Nada en esta ronda.'}</div>`;
  for (const c of document.querySelectorAll(`[data-cols="${id}"] .ie-col`)) c.classList.toggle('on', +c.dataset.j === j);
}
const enlazaColumnas = b => { for (const g of b.querySelectorAll('[data-cols]')) { const ve = q => { const c = q.target.closest('.ie-col'); if (c) leeColumna(g.dataset.cols, +c.dataset.j); }; g.onclick = ve; g.onpointerover = q => { if (q.pointerType === 'mouse') ve(q); }; } };

// ---- Estados: cuántas veces se pone cada uno, en qué ronda y de dónde sale ----
function estadosDe(q, lado) { // lado: 0, a los muñecos; 1, a los suyos. Devuelve [{ k, tot, v, de: [{ k, tot, v }] }]
  const M = new Map(), n = q.ser.length; for (const z in q.es || {}) { const [l, k, ...r] = z.split('|'), o = r.join('|'), v = q.es[z]; if (+l !== lado) continue; const e = M.get(k) || { k, tot: 0, v: Array(n).fill(0), de: [] }, t = v.reduce((a, b) => a + b, 0); if (t <= 0) continue; M.set(k, e); e.tot += t; v.forEach((x, j) => { e.v[j] += x; }); e.de.push({ k: o, tot: t, v }); } for (const e of M.values()) e.de.sort((a, b) => b.tot - a.tot); return [...M.values()].filter(e => e.tot >= .05).sort((a, b) => b.tot - a.tot);
}
function estadosHtml(st, h, q, solo) {
  const A = [estadosDe(q, 0), estadosDe(q, 1)], l = A[0].length && A[1].length ? +(st.la || 0) : A[0].length ? 0 : 1, L = A[l], n = q.ser.length; if (!L.length || !n) return `<h3>Estados que pone</h3><p class="mut">En esta prueba no ha puesto ningún estado.</p>`; const X = L.find(e => e.k === st.es), nom = k => escapa(nombreEst(k)), S = X ? seriesE(X.de.map(d => ({ n: escapa(nombrePow(h, d.k)), ic: icoPow(h, d.k), v: d.v })), n) : seriesE(L.map(e => ({ n: nom(e.k), ic: icoEst(h, e.k), v: e.v })), n), veces = v => `${vecesE(v)} ${v >= .95 && v < 1.05 ? 'vez' : 'veces'}`, ver = X ? [X] : st.tes ? L : L.slice(0, 5);
  return `<h3>Estados que pone en cada ronda</h3>${A[0].length && A[1].length ? `<div class="selec ie-sel">${[[0, 'A los muñecos'], [1, solo ? 'A sí mismo' : 'A los suyos']].map(([k, t]) => `<button data-a="entver:la:${k}" class="${l === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}
  <div class="ie-filas-e"><button data-a="entver:es:" class="${X ? '' : 'on'}" aria-pressed="${!X}"><b>Todos</b></button>${L.slice(0, 8).map(e => `<button data-a="entver:es:${escapa(e.k)}" class="${X === e ? 'on' : ''}" aria-pressed="${X === e}">${icoEst(h, e.k)}<b>${nom(e.k)}</b></button>`).join('')}</div>
  ${X ? `<p class="ie-pie">Cada color es un poder distinto poniendo <b>${nom(X.k)}</b>.</p>` : ''}${columnasE('es', S, n, X ? `de ${nom(X.k)}` : 'estados', vecesE)}
  <h3>${X ? `De dónde sale ${nom(X.k)}` : 'De dónde sale cada estado'} <small>en cada combate</small></h3><div class="ie-origenes">${ver.map(e => `<div class="ie-origen"><span class="ie-est">${icoEst(h, e.k)}<span><b>${nom(e.k)}</b><small>${veces(e.tot)}</small></span></span><span class="ie-fichas">${e.de.slice(0, X ? 12 : 4).map(d => fichaE(icoPow(h, d.k), escapa(nombrePow(h, d.k)), `<u>×${vecesE(d.tot)}</u>`)).join('')}${!X && e.de.length > 4 ? `<span class="mut">y ${e.de.length - 4} más</span>` : ''}</span></div>`).join('')}</div>${!X && L.length > 5 ? `<div class="fila fin">${boton(st.tes ? 'Ver menos' : `Ver los ${L.length} estados`, `data-a="entver:tes:${st.tes ? '' : 1}"`)}</div>` : ''}`;
}
