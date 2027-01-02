// Un héroe a la vez, y cada uno con su vida. No toca la pantalla: se prueba en Node (tests/vidas.js). La ventana, con el baúl, está en posada.js.
// G es siempre la vida del héroe con el que se juega: su bolsa, sus materiales, sus coronas, por dónde anda, su historia, sus oficios… Los demás esperan en la posada (G.otros), cada cual con lo suyo tal y como lo dejó: { h: el héroe, inv, res, gold, … }.
// Lo que es de la cuenta, y por tanto de todos: las mascotas, el vestidor, los logros, la arena, los laureles, las marcas de duelo, el puesto del mercado, las sesiones de entrenamiento y el baúl (G.baul), por donde se pasan cosas unos a otros.
const DE_HEROE = ['inv', 'res', 'ch', 'gold', 'r', 'mx', 'my', 'x', 'y', 'kills', 'claimed', 'wins', 'maz', 'vit', 'hist', 'ofi', 'jef', 'es', 'inf', 'ti', 'cm'], ES_VISTO_MIO = /^(ha|hg|r|j)\d$/; // lo visto que es de cada héroe: los pasos de su historia y los sitios que ha pisado. Los consejos ya leídos son de la cuenta
const VETERANO = { nivel: 100, oro: 6000, chatarra: 400 }, BAUL = { piezas: 80 }; // VETERANO: con un héroe de nivel 200, los siguientes empiezan aquí
const enPosada = (g = G) => g && g.otros || [], losHeroes = (g = G) => [...g.heroes, ...enPosada(g).map(v => v.h)], nivelCuenta = (g = G) => Math.max(...losHeroes(g).map(h => h.lvl)), nivelSalida = (g = G) => g && g.heroes.length && nivelCuenta(g) >= MAXLV ? VETERANO.nivel : 1;
const mioVisto = (v, si) => Object.fromEntries(Object.entries(v || {}).filter(([k]) => ES_VISTO_MIO.test(k) === si));

// ---- Guardar una vida y ponerse en otra ----
function guardaVida(g) { const v = { h: g.heroes[g.party[0]] }; for (const k of DE_HEROE) if (g[k] !== undefined) v[k] = g[k]; v.visto = mioVisto(g.visto, true); return v; }
function ponVida(g, v) { const de = partidaNueva(); g.heroes = [v.h]; g.party = [0]; for (const k of DE_HEROE) if (v[k] !== undefined) g[k] = v[k]; else if (k in de) g[k] = de[k]; else delete g[k]; g.visto = { ...mioVisto(g.visto, false), ...v.visto }; return g; }
function cambiaVida(i) { const l = enPosada(), v = l[i]; if (!v) return false; G.otros = l.map((q, j) => j === i ? guardaVida(G) : q); ponVida(G, v); return true; } // quien jugaba se queda en la posada, en el sitio del que sale
const cabenHeroes = (g = G) => losHeroes(g).length < MAX_HEROES;
function vidaNueva(h, l = nivelSalida()) { // la de quien empieza. Desde el nivel 100 trae un equipo de su senda, los puntos sin repartir, algo de dinero y los capítulos que se ha saltado, cerrados
  const v = { h, visto: {} }; if (l <= 1) return v; const r = Math.min(9, REGIONS.findIndex((_, r) => regHi(r) > l)), N = histNueva(); h.lvl = l; h.pts = (l - 1) * 5; h.ele = 1;
  h.eq = equipoPrestado(h, 1); for (const s in h.eq) conArma(h.eq[s], [h]); for (let i = 0; i < r; i++) N.p[i] = CAPITULOS[i].p.length; for (let i = 0; i < r; i++) v.visto['r' + i] = 1;
  return Object.assign(v, { r, gold: VETERANO.oro, ch: VETERANO.chatarra, hist: N });
}
function entraHeroe(h, l) { const v = vidaNueva(h, l); G.otros = [...enPosada(), guardaVida(G)]; ponVida(G, v); ponHz(h, 'n', '-'); return h; } // se empieza a jugar con él; el de antes pasa a la posada
function despideVida(i) { // lo que llevaba y lo que tenía va al baúl; lo que no quepa se vende
  const v = enPosada()[i]; if (!v) return null; const b = baul(); let oro = v.gold | 0; for (const s in v.h.eq) if (v.h.eq[s]) { const g = G; G = { ...g, res: b.res }; try { sueltaGemas(v.h.eq[s]); } finally { G = g; } (v.inv ||= []).push(v.h.eq[s]); }
  for (const it of (v.inv || []).sort((p, q) => itemPrice(q) - itemPrice(p))) if (b.inv.length < BAUL.piezas) b.inv.push(it); else oro += Math.round(itemPrice(it) / 4); for (const k in v.res || {}) if (v.res[k]) b.res[k] = (b.res[k] || 0) + v.res[k]; b.gold += oro; b.ch += v.ch | 0; G.otros = enPosada().filter(q => q !== v); return v.h;
}

// ---- El baúl: lo que se deja aquí lo puede coger cualquiera de los héroes ----
const baulNuevo = () => ({ inv: [], res: {}, gold: 0, ch: 0 }), baul = () => G.baul || (G.baul = baulNuevo()), hayEnBaul = () => !!G.baul && (G.baul.inv.length > 0 || G.baul.gold > 0 || G.baul.ch > 0 || Object.values(G.baul.res).some(Boolean));
function pasaPieza(i, saca) { const b = baul(), [de, a, cabe] = saca ? [b.inv, G.inv, MAX_BOLSA] : [G.inv, b.inv, BAUL.piezas]; if (!de[i] || a.length >= cabe) return null; const it = de.splice(i, 1)[0]; a.push(it); return it; }
function pasaMonton(k, n, saca) { const b = baul().res, [de, a] = saca ? [b, G.res] : [G.res, b]; n = Math.min(n, de[k] || 0); if (!(n > 0)) return 0; de[k] -= n; if (!de[k]) delete de[k]; a[k] = (a[k] || 0) + n; return n; }
function pasaCuenta(k, n, saca) { const b = baul(), [de, a] = saca ? [b, G] : [G, b]; n = Math.min(Math.floor(n), de[k] | 0); if (!(n > 0)) return 0; de[k] -= n; a[k] = (a[k] | 0) + n; return n; } // k: gold, las coronas, o ch, la chatarra
const cabeTodo = () => { let n = 0; for (const k in G.res) if (G.res[k] > 0) n += pasaMonton(k, G.res[k]); return n; }, sacaTodo = () => { let n = 0; const b = baul().res; for (const k in b) n += pasaMonton(k, b[k], 1); return n; };

// ---- Lo que cuenta para toda la cuenta ----
// Un logro mira la partida del héroe con el que se juega: aquí se junta con lo que hayan hecho los demás. Se echa la cuenta una vez, porque quien descansa no cambia
const SUMAN_LOGRO = new Set(['h_enc', 'c_win', 'c_kil']), DE_TODOS = new Set(['g_tre', 'g_cla']), BASE_LOGRO = new WeakMap();
function conLosOtros(id, f) {
  const a = f(), l = enPosada(); if (!l.length || DE_TODOS.has(id)) return a; let m = BASE_LOGRO.get(l); if (!m) BASE_LOGRO.set(l, m = {});
  if (!(id in m)) { const g = G, suma = SUMAN_LOGRO.has(id); m[id] = 0; for (const v of l) { G = ponVida({ ...g, otros: [] }, v); try { const n = f() || 0; m[id] = suma ? m[id] + n : Math.max(m[id], n); } finally { G = g; } } }
  return SUMAN_LOGRO.has(id) ? a + m[id] : Math.max(a, m[id]);
}

// ---- Guardado ----
function separaVidas(o) { // las partidas de antes llevaban hasta tres héroes juntos con todo en común. Sigue quien iba delante, con la bolsa y los materiales; los demás pasan a la posada con el mismo camino andado, cada uno en una región de su nivel
  const hs = o.heroes.filter(h => h && CLS[h.cls]); if (hs.length < 2) return o; const g0 = o.heroes[(Array.isArray(o.party) ? o.party : []).find(i => o.heroes[i] && CLS[o.heroes[i].cls])] || hs[0], copia = k => o[k] === undefined ? undefined : JSON.parse(JSON.stringify(o[k])), otros = [];
  for (const h of hs) if (h !== g0) { const v = { h, visto: mioVisto(o.visto, true) }; for (const k of DE_HEROE) if (!/^(inv|res|ch|gold|vit|mx|my|x|y)$/.test(k)) v[k] = copia(k); v.r = Math.min(aNum(o.r) | 0, Math.max(0, REGIONS.findLastIndex((_, r) => needLv(r) <= aNum(h.lvl, 1)))); v.inv = []; v.gold = 100 + (aNum(h.lvl, 1) | 0) * 20; otros.push(v); }
  return { ...o, heroes: [g0], party: [0], otros: [...otros, ...(Array.isArray(o.otros) ? o.otros : [])], ...(o.ar ? { ar: { ...o.ar, d: '' } } : {}) };
}
function validaVida(v, o) { if (!v || !v.h) return null; const q = { ...v, heroes: [v.h], party: [0], visto: { ...mioVisto(v.visto, true), ...(o.visto && o.visto.b12 ? { b12: 1 } : {}), ...(o.visto && o.visto.mano ? { mano: 1 } : {}) }, mas: o.mas, cum: o.cum }; delete q.h; delete q.otros; const g = validaPartida(q); return g && guardaVida(g); }
function validaBaul(o) {
  if (!o || typeof o !== 'object') return null; const b = baulNuevo(), n = v => Math.max(0, aNum(v) | 0); b.inv = (Array.isArray(o.inv) ? o.inv : []).map(okObjeto).filter(Boolean).slice(0, BAUL.piezas); for (const k in o.res || {}) if (ES_MAT.test(k) && n(o.res[k])) b.res[k] = n(o.res[k]); b.gold = n(o.gold); b.ch = n(o.ch);
  return b.inv.length || b.gold || b.ch || Object.keys(b.res).length ? b : null;
}
