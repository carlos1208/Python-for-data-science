// Gemas: se tallan y se suben de nivel con los oficios, y se engarzan en el equipo que se lleva puesto. No toca la pantalla: se prueba en Node (tests/gemas.js).
// Una gema suelta va en G.res como un material más: 3_R es un rubí de nivel 4 (la cifra es su nivel menos uno; la letra, siempre mayúscula, su clase). Engarzada va en la pieza, de dos en dos letras: it.g = '3R5P'
// Solo hay gemas en lo que se lleva puesto: al cambiar una pieza pasan a la nueva, y lo que no quepa vuelve a la bolsa. Así, vendiendo, forjando o cambiando objetos no se puede perder ninguna
const GEMAS = { // st: lo que sube; da: cuánto, a nivel l; don: lo que despierta su fulgor, con fuerza k (1, 2 o 4); va: cuánto aprovecha ese don a quien pega, a quien aguanta y a quien cura, para ordenar las de la bolsa
  R: { n: 'Rubí', ico: 'cut-diamond', c: '#ff4d5e', st: ['int'], da: l => 2 + l, va: [1.3, .6, .9], don: ['Brasa creciente', k => `Cada paso del ritmo le da un ${k} % más.`, k => ({ stats(s) { s.comp += k; } })] },
  Z: { n: 'Zafiro', ico: 'saphir', c: '#4aa8ff', st: ['sue'], da: l => 2 + l, va: [.6, 1.4, .9], don: ['Pulso de marea', k => `Al empezar su turno recupera un ${(k / 2).toLocaleString('es')} % de su vida.`, k => ({ turno(f, u) { if (u.hp < u.mhp) f.heal(u, u.mhp * .005 * k, null, { sec: 1 }); } })] },
  E: { n: 'Esmeralda', ico: 'emerald', c: '#4fdc8a', st: ['agi'], da: l => 2 + l, va: [.8, 1.1, .8], don: ['Pie ligero', k => `Esquiva un ${k} % de los golpes.`, k => ({ esquiva: () => k })] },
  T: { n: 'Topacio', ico: 'rupee', c: '#ffb03a', st: ['fue'], da: l => 2 + l, va: [.8, 1.1, .8], don: ['Corteza', k => `Empieza el combate con un escudo del ${k * 2} % de su vida durante 4 turnos.`, k => ({ inicio(f, u) { f.shield(u, u.mhp * .02 * k, 4, null); } })] },
  D: { n: 'Diamante', ico: 'diamonds', c: '#e8f2ff', st: ['pow'], da: l => 1 + l, va: [1, .5, .3], don: ['Filo puro', k => `Hace un ${k * 2} % más de daño a quien tenga más de media vida.`, k => ({ dano: (f, u, c) => c.w && c.w.hp > c.w.mhp / 2 ? k * 2 : 0 })] },
  M: { n: 'Amatista', ico: 'gems', c: '#b98aff', st: ['vit'], da: l => 4 + 2 * l, va: [.8, 1.1, .8], don: ['Latido hondo', k => `Tiene un ${k} % más de vida.`, k => ({ stats(s) { s.hp *= 1 + k * .01; } })] },
  O: { n: 'Ópalo', ico: 'crystal-shine', c: '#ff9ad8', st: ['crit'], da: l => .1 + .2 * l, fino: 1, va: [.9, .4, .6], don: ['Destello', k => `Sus críticos hacen un ${k * 2} % más.`, k => ({ stats(s) { s.mcrit *= 1 + k * .02; } })] },
  P: { n: 'Perla', ico: 'oyster-pearl', c: '#ffe3cf', st: ['cur', 'esc'], da: l => .5 + .1 * l, fino: 1, va: [.1, .3, 1.3], don: ['Nácar', k => `Cura un ${k * 2} % más a quien tenga menos de media vida.`, k => ({ cura: (f, u, c) => c.w && c.w.hp < c.w.mhp / 2 ? k * 2 : 0 })] },
  N: { n: 'Ónice', ico: 'stone-sphere', c: '#8c93b8', st: ['res'], da: l => .1 + .1 * l, fino: 1, va: [.8, 1.1, .8], don: ['Muro negro', k => `Recibe un ${k} % menos de daño.`, k => ({ recibe: () => k })] },
};
const FULGOR = [12, 24, 48], GRADO = [0, 1, 2, 4], MAX_GEMA = 10, HUECOS = [0, 1, 1, 2, 2, 2, 2, 2]; // fulgor: lo que suman los niveles de todas las gemas de una clase. El doble de fulgor da el doble de don: da igual ir a una sola clase que repartir. HUECOS: engarces de cada calidad
const esGema = k => /^\d_[A-Z]$/.test(k) && !!GEMAS[k[2]], nivelGema = k => +k[0] + 1, gemaDe = (i, l) => l - 1 + '_' + i, nombreGema = k => `${GEMAS[k[2]].n} de nivel ${nivelGema(k)}`;
const daGema = k => { const g = GEMAS[k[2]], v = g.da(nivelGema(k)); return g.fino ? Math.round(v * 10) / 10 : Math.round(v); }, textoGema = k => k[2] === 'P' ? `+${daGema(k).toLocaleString('es')} % curas y escudos` : `+${daGema(k).toLocaleString('es')} ${SN[GEMAS[k[2]].st[0]]}`;
const huecosDe = it => HUECOS[it.q] || 0, topeGema = it => Math.max(1, Math.ceil(it.t / 2)); // una pieza admite gemas hasta el nivel de su región
const gemasDe = it => ((it && it.g || '').match(/../g) || []).map(q => q[0] + '_' + q[1]), escribeGemas = (it, l) => { if (l.length) it.g = l.map(k => k[0] + k[2]).join(''); else delete it.g; }, cabeGema = (it, k) => nivelGema(k) <= topeGema(it);
const okGemas = (g, it) => typeof g === 'string' && /^(\d[A-Z])+$/.test(g) && g.length <= huecosDe(it) * 2 && gemasDe({ g }).every(k => esGema(k) && cabeGema(it, k)) ? g : '';
function statsGemas(it) { const o = {}; for (const k of gemasDe(it)) for (const s of GEMAS[k[2]].st) o[s] = (o[s] || 0) + daGema(k); return o; }
const pasoFulgor = n => FULGOR.filter(v => n >= v).length;
function fulgorDe(h) { const n = {}; for (const s in h.eq) for (const k of gemasDe(h.eq[s])) n[k[2]] = (n[k[2]] || 0) + nivelGema(k); return Object.keys(GEMAS).filter(i => n[i]).map(i => ({ i, n: n[i], k: pasoFulgor(n[i]) })); }
const textoDon = (i, k) => GEMAS[i].don[1](GRADO[k]), DONES = {}, donGema = (i, k) => DONES[i + k] ||= { n: GEMAS[i].don[0], d: textoDon(i, k), ...GEMAS[i].don[2](GRADO[k]) }, poderesGema = h => fulgorDe(h).filter(q => q.k).map(q => donGema(q.i, q.k));
const REGLAS_GEMA = () => [Object.entries(GEMAS).map(([i, g]) => [i, g.st, String(g.da), g.don.map(String)]), FULGOR, GRADO, HUECOS, topeGema, daGema];

// ---- Engarzar: poner, cambiar y quitar no cuesta nada ni rompe la gema ----
function engarza(h, s, i, k) { // en el engarce i; si ya tenía una, vuelve a la bolsa
  const it = h.eq[s], l = gemasDe(it); if (!it || !esGema(k) || !(G.res[k] > 0) || !cabeGema(it, k) || i >= huecosDe(it)) return false; if (l[i]) { mete(l[i], 1); l[i] = k; } else l.push(k); G.res[k]--; escribeGemas(it, l); return true;
}
function desengarza(h, s, i) { const it = h.eq[s], l = gemasDe(it); if (!l[i]) return null; const [k] = l.splice(i, 1); mete(k, 1); escribeGemas(it, l); return k; }
const sueltaGemas = it => { const l = gemasDe(it); for (const k of l) mete(k, 1); escribeGemas(it, []); return l.length; };
function pasaGemas(de, a) { // al cambiar de pieza, las gemas van con quien la lleva; devuelve cuántas no caben en la nueva y vuelven a la bolsa
  const l = gemasDe(de), v = []; let n = 0; for (const k of l) if (v.length < huecosDe(a) && cabeGema(a, k)) v.push(k); else { mete(k, 1); n++; } escribeGemas(de, []); escribeGemas(a, v); return n;
}
const rolGema = h => { const e = sendaDe(h); return e && e.rol === 'tanque' ? 1 : e && e.rol === 'sanador' ? 2 : 0; }, unDon = h => 1 + h.lvl * .06; // lo que vale un 1 % de fuerza a su nivel, en la misma moneda que los atributos
function valeGema(k, h, w = pesos(h)) { const v = daGema(k), s = GEMAS[k[2]].st[0]; return v * (s === 'cur' ? [0, 4, 10][rolGema(h)] : w[s] || 0); } // lo que le aprovecha a cada cual, sin contar el fulgor
function valeGemas(l, h, w) { const n = {}, r = rolGema(h), u = unDon(h); let v = 0; for (const k of l) if (k) { v += valeGema(k, h, w); n[k[2]] = (n[k[2]] || 0) + nivelGema(k); } for (const i in n) v += u * GEMAS[i].va[r] * GRADO[pasoFulgor(n[i])]; return v; }
function planGemas(h) { // la mejor suelta para cada engarce, vacío o no: [[sitio, engarce, gema]…]. Solo cambia algo si el conjunto gana, contando los dones
  const w = pesos(h), r = rolGema(h), u = unDon(h), hay = {}, va = {}; for (const k in G.res) if (esGema(k) && G.res[k] > 0) hay[k] = G.res[k]; if (!Object.keys(hay).length) return [];
  const st = Object.keys(SLOTS).filter(s => h.eq[s]).flatMap(s => { const it = h.eq[s], g = gemasDe(it); return Array.from({ length: huecosDe(it) }, (_, i) => ({ s, i, it, a: g[i] || '' })); }).sort((a, b) => topeGema(b.it) - topeGema(a.it)), ahora = st.map(q => q.a); for (const k of [...Object.keys(hay), ...ahora]) if (k) va[k] = valeGema(k, h, w);
  const total = l => valeGemas(l, h, w), prueba = con => { // reparte de la pieza de más nivel a la de menos. con: lo que tira cada nivel de fulgor; después repasa engarce por engarce
    const q = { ...hay }, n = {}, l = [], pon = (j, k) => { if (l[j]) { q[l[j]] = (q[l[j]] || 0) + 1; n[l[j][2]] -= nivelGema(l[j]); } l[j] = k; if (k) { q[k]--; n[k[2]] = (n[k[2]] || 0) + nivelGema(k); } }; for (const k of ahora) if (k) q[k] = (q[k] || 0) + 1;
    st.forEach((x, j) => { let m = '', mv = 0; for (const k in q) if (q[k] > 0 && cabeGema(x.it, k)) { const f = n[k[2]] || 0, v = va[k] + con * (f < FULGOR[2] ? u * GEMAS[k[2]].va[r] * Math.min(nivelGema(k), FULGOR[2] - f) / FULGOR[0] : 0); if (v > mv) { m = k; mv = v; } } l[j] = ''; if (m) pon(j, m); });
    let t = total(l); for (let v = 0; v < 3; v++) { let toca = 0; st.forEach((x, j) => { for (const k in q) if (q[k] > 0 && k !== l[j] && cabeGema(x.it, k)) { const z = l[j]; pon(j, k); const y = total(l); if (y > t + .01) { t = y; toca = 1; } else if (z) pon(j, z); else { q[k]++; n[k[2]] -= nivelGema(k); l[j] = ''; } } }); if (!toca) break; } return { l, t };
  };
  let m = { l: ahora, t: total(ahora) + .01 }; for (const c of [0, .5, 1, 1.5]) { const p = prueba(c); if (p.t > m.t) m = p; } return casaPlan(st, m.l);
}
function casaPlan(st, l) { // las que ya están y siguen en el plan no se mueven de su engarce si caben: solo se cambian las demás
  const falta = {}; for (const k of l) if (k) falta[k] = (falta[k] || 0) + 1; const libre = []; st.forEach((x, j) => { if (x.a && falta[x.a] > 0) falta[x.a]--; else libre.push(x); });
  const r = Object.entries(falta).flatMap(([k, n]) => Array(n).fill(k)).sort((a, b) => nivelGema(b) - nivelGema(a)), o = []; libre.sort((a, b) => topeGema(b.it) - topeGema(a.it)); for (const k of r) { const i = libre.findIndex(x => cabeGema(x.it, k)); if (i < 0) return st.map((x, j) => [x.s, x.i, l[j]]).filter((q, j) => q[2] && q[2] !== st[j].a); const [x] = libre.splice(i, 1); o.push([x.s, x.i, k]); } return o;
}
const hayEngarce = h => Object.keys(SLOTS).some(s => h.eq[s] && gemasDe(h.eq[s]).length < huecosDe(h.eq[s]) && Object.keys(G.res).some(k => esGema(k) && G.res[k] > 0 && cabeGema(h.eq[s], k) && valeGema(k, h) > .8)); // le queda un engarce libre y hay algo bueno que ponerle
function engarzaLoMejor(h) { // devuelve cuántas ha puesto
  const l = planGemas(h), g = {}; let n = 0; for (const [s, i] of l) { g[s] ||= Array.from({ length: huecosDe(h.eq[s]) }, (_, j) => gemasDe(h.eq[s])[j] || ''); if (g[s][i]) mete(g[s][i], 1); g[s][i] = ''; }
  for (const [s, i, k] of l) if (G.res[k] > 0 && cabeGema(h.eq[s], k)) { G.res[k]--; g[s][i] = k; n++; } for (const s in g) escribeGemas(h.eq[s], g[s].filter(Boolean)); return n;
}

// ---- Tallar y subir: la joyería las trabaja con el mineral de la minería y los vestigios de la arqueología ----
const nivelTalla = r => Math.ceil((r + 1) / 2), pideTalla = r => Math.max(1, (nivelTalla(r) - 1) * 2), costeTalla = r => ({ gold: 80 + r * 150, res: conMat('joy', [[r + '_g', 1], [r + '_m', 3]]) }); // de una piedra de la región sale una gema de la mitad de su nivel; lo demás se sube
const puedeTallar = r => { const c = costeTalla(r); return hayOficio('joy') && nivelOfi('joy') >= pideTalla(r) && G.gold >= c.gold && tiene(c.res); };
function tallaGema(r, i) { if (!GEMAS[i] || !puedeTallar(r)) return null; const c = costeTalla(r), k = gemaDe(i, nivelTalla(r)); G.gold -= c.gold; gasta(c.res); mete(k, 1); suma('gta'); return { k, sube: practica('joy', 24 + r * 8) }; }
const pideSubir = l => Math.max(1, l * 3), costeSubir = l => ({ gold: 250 * l, res: conMat('joy', [[l + '_m', 3 + (l >> 1)], ...(l > 4 ? [[l + '_z', l > 7 ? 2 : 1]] : [])]) }); // de nivel l al siguiente, con lo de la región que le toca
const puedeSubir = k => { const l = nivelGema(k); if (l >= MAX_GEMA) return false; const c = costeSubir(l); return hayOficio('joy') && nivelOfi('joy') >= pideSubir(l) && G.gold >= c.gold && tiene(c.res); };
function subeGema(de, rnd = Math.random) { // de: el nombre de una suelta, o [héroe, sitio, engarce]. A veces, con mano, sube dos niveles de una vez
  const puesta = Array.isArray(de), it = puesta ? de[0].eq[de[1]] : null, l = puesta ? gemasDe(it) : null, k = puesta ? l[de[2]] : de; if (!k || !esGema(k) || !puesta && !(G.res[k] > 0) || !puedeSubir(k)) return null; const n = nivelGema(k), tope = puesta ? topeGema(it) : MAX_GEMA; if (n >= tope) return null;
  const c = costeSubir(n), arte = n + 2 <= tope && rnd() < obraMaestra('joy'), z = gemaDe(k[2], n + (arte ? 2 : 1)); G.gold -= c.gold; gasta(c.res); if (puesta) { l[de[2]] = z; escribeGemas(it, l); } else { G.res[k]--; mete(z, 1); } suma('gsu'); return { de: k, k: z, arte, sube: practica('joy', 16 + n * 10) };
}
const FUNDE = 3, puedeFundir = k => nivelGema(k) < MAX_GEMA && (G.res[k] || 0) >= FUNDE && hayOficio('joy') && nivelOfi('joy') >= pideSubir(nivelGema(k)); // tres iguales hacen una del nivel siguiente, sin gastar nada más
function fundeGema(k) { if (!esGema(k) || !puedeFundir(k)) return null; const z = gemaDe(k[2], nivelGema(k) + 1); G.res[k] -= FUNDE; mete(z, 1); suma('gsu'); return { de: k, k: z, sube: practica('joy', 8 + nivelGema(k) * 5) }; }

// ---- Las que sueltan los monstruos: de vez en cuando una; los jefes, siempre ----
const SUERTE_GEMA = .1; function gemaCaida(r, jefe, dif = 0, rnd = Math.random) { // [] o las gemas que caen al ganar en una región
  const de = l => gemaDe(Object.keys(GEMAS)[rnd() * Object.keys(GEMAS).length | 0], entre(l, 1, r + 1)), n = nivelTalla(r); return jefe ? [de(n + dif), ...(dif > 1 ? [de(n + 1)] : [])] : rnd() < SUERTE_GEMA ? [de(n - (rnd() < .5 ? 1 : 0))] : [];
}
const cartaGemas = h => { const l = Object.keys(SLOTS).map(s => h.eq[s] && h.eq[s].g || ''); return l.some(Boolean) ? l.join('.') : ''; }, ES_GEMAS = /^(?:(?:\d[A-Z]){0,2}\.){7}(?:\d[A-Z]){0,2}$/; // las de cada pieza, en el orden de siempre, para las cartas
