// Rangos de equipo, como en Diablo Immortal: cada sitio del cuerpo sube de rango con la chatarra que se saca de deshacer lo que sobra, y en los rangos 6, 11 y 16 despierta un atributo. No toca la pantalla: se prueba en Node (tests/rangos.js).
// El rango es de quien lleva la pieza, no de la pieza: al cambiarla por otra no se pierde nada, y así nadie se queda con una vieja por no volver a pagar. Se guarda en h.rg: { arma: { r: 12, a: 'ab' } }
const MAX_RANGO = 20, RANGO_CADA = 10, POR_RANGO = .015, ABRE_ATR = [6, 11, 16], REFORJA = 30, NO_SUBE = new Set(['crit', 'res', 'pa', 'pm', 'ran', 'ini']); // RANGO_CADA: niveles del héroe que abren un rango más. NO_SUBE: lo que no se multiplica con el rango
const FAMILIAS = { // cuatro familias de tres atributos. Con los tres de una familia en la misma pieza despierta además su unión
  f: { n: 'Furia', ico: 'fist', pal: 'san', c: '#ff7a86', u: 'hace un 1 % más de daño' }, g: { n: 'Guardia', ico: 'shield', pal: 't', c: '#ffc27a', u: 'recibe un 0,6 % menos de daño' },
  m: { n: 'Manantial', ico: 'health-normal', pal: 'vida', c: '#7fe0a0', u: 'sus curas y sus escudos dan un 1,5 % más' }, v: { n: 'Viento', ico: 'whirlwind', pal: 'tie', c: '#8fb8ff', u: 'cada paso del ritmo le da medio punto más' },
};
const ATRIBUTOS = { // una letra cada uno; v: lo que suma, k: a qué
  a: { n: 'Rabia', f: 'f', ico: 'enrage', k: 'dano', v: .5, d: 'Hace un 0,5 % más de daño.' }, b: { n: 'Saña', f: 'f', ico: 'bloody-sword', k: 'saña', v: 1.2, d: 'Sus críticos hacen un 1,2 % más.' }, c: { n: 'Acecho', f: 'f', ico: 'eye-target', k: 'crit', v: .4, d: 'Tiene un 0,4 % más de crítico.' },
  d: { n: 'Fortaleza', f: 'g', ico: 'heart-tower', k: 'vida', v: .7, d: 'Tiene un 0,7 % más de vida.' }, e: { n: 'Coraza', f: 'g', ico: 'scale-mail', k: 'recibe', v: .35, d: 'Recibe un 0,35 % menos de daño.' }, f: { n: 'Muralla', f: 'g', ico: 'brick-wall', k: 'esc', v: 1.2, d: 'Sus escudos aguantan un 1,2 % más.' },
  g: { n: 'Caricia', f: 'm', ico: 'healing', k: 'cur', v: 1, d: 'Sus curas dan un 1 % más.' }, h: { n: 'Savia nueva', f: 'm', ico: 'sprout', k: 'savia', v: .12, d: 'Al empezar su turno recupera un 0,12 % de su vida.' }, i: { n: 'Consuelo', f: 'm', ico: 'heart-wings', k: 'consuelo', v: 1.5, d: 'Cura un 1,5 % más a quien tenga menos de media vida.' },
  j: { n: 'Zancada', f: 'v', ico: 'sprint', k: 'ini', v: 12, d: 'Tiene 12 puntos más de iniciativa.' }, k: { n: 'Finta', f: 'v', ico: 'dodging', k: 'esquiva', v: .35, d: 'Esquiva un 0,35 % de los golpes.' }, l: { n: 'Chispa', f: 'v', ico: 'lightning-trio', k: 'chis', v: 1.2, d: 'Sus reacciones entre elementos hacen un 1,2 % más.' },
};
const UNION = { f: ['dano', 1], g: ['recibe', .6], m: ['nacar', 1.5], v: ['comp', .5] }, letrasDe = f => Object.keys(ATRIBUTOS).filter(l => ATRIBUTOS[l].f === f), familiaRol = h => { const e = sendaDe(h); return { tanque: 'g', sanador: 'm', apoyo: 'v' }[e && e.rol] || 'f'; };
const topeRango = h => Math.min(MAX_RANGO, Math.floor(h.lvl / RANGO_CADA)), abiertos = r => ABRE_ATR.filter(v => r >= v).length, rangoGuardado = (h, s) => h.rg && h.rg[s] ? h.rg[s].r : 0;
const rangoDe = (h, s) => h.eq[s] ? Math.min(rangoGuardado(h, s), topeRango(h)) : 0, atributosDe = (h, s) => h.eq[s] && h.rg && h.rg[s] ? h.rg[s].a.slice(0, abiertos(rangoDe(h, s))) : ''; // en una mesa de menos nivel, el rango también baja
const unionDe = a => a.length === 3 && new Set([...a].map(l => ATRIBUTOS[l].f)).size === 1 ? ATRIBUTOS[a[0]].f : '';
const conRango = (o, r) => { if (!r) return o; const n = {}; for (const k in o) n[k] = NO_SUBE.has(k) || o[k] <= 0 ? o[k] : o[k] + Math.ceil(o[k] * POR_RANGO * r - 1e-9); return n; };
function sumaAtributos(h) { const o = {}; let n = 0; const mete1 = (k, v) => { o[k] = (o[k] || 0) + v; n++; }; for (const s in h.rg || {}) { const a = atributosDe(h, s), u = unionDe(a); for (const l of a) mete1(ATRIBUTOS[l].k, ATRIBUTOS[l].v); if (u) mete1(...UNION[u]); } return n ? o : null; }
function poderesRango(h) { // todos los atributos juntos, como un solo poder con sus ganchos
  const o = sumaAtributos(h); if (!o) return []; const p = { n: 'Atributos de rango', d: '', stats(s) { s.hp *= 1 + (o.vida || 0) / 100; s.crit += o.crit || 0; s.mcrit *= 1 + (o.saña || 0) / 100; s.esc += (o.esc || 0) + (o.nacar || 0); s.cur += (o.cur || 0) + (o.nacar || 0); s.ini += o.ini || 0; s.chis += (o.chis || 0) / 100; s.comp += o.comp || 0; } };
  if (o.dano) p.dano = () => o.dano; if (o.recibe) p.recibe = () => o.recibe; if (o.esquiva) p.esquiva = () => o.esquiva; if (o.consuelo) p.cura = (f, u, c) => c.w && c.w.hp < c.w.mhp / 2 ? o.consuelo : 0; if (o.savia) p.turno = (f, u) => { if (u.hp < u.mhp) f.heal(u, u.mhp * o.savia / 100, null, { sec: 1 }); }; return [p];
}

// ---- Subir de rango ----
const costeRango = r => ({ ch: 6 + 2 * r, gold: 8 * (r + 1) * (r + 1) }), pagaRango = c => (G.ch | 0) >= c.ch && G.gold >= c.gold; // de r a r + 1
const puedeSubirRango = (h, s) => !!h.eq[s] && rangoGuardado(h, s) < topeRango(h) && pagaRango(costeRango(rangoGuardado(h, s)));
const atributoNuevo = (a, rnd, de = Object.keys(ATRIBUTOS)) => { const l = de.filter(x => !a.includes(x)); return l[rnd() * l.length | 0]; };
function subeRango(h, s, rnd = Math.random) { // devuelve la letra del atributo que despierta, '' si ninguno, o null si no se puede
  if (!puedeSubirRango(h, s)) return null; const c = costeRango(rangoGuardado(h, s)), q = ((h.rg ||= {})[s] ||= { r: 0, a: '' }); G.ch -= c.ch; G.gold -= c.gold; q.r++; suma('ran'); if (abiertos(q.r) <= q.a.length) return ''; const l = atributoNuevo(q.a, rnd); q.a += l; return l;
}
function siguienteRango(h) { let m = null; for (const s in SLOTS) if (puedeSubirRango(h, s) && (!m || rangoGuardado(h, s) < rangoGuardado(h, m))) m = s; return m; } // la pieza más atrasada; a igual rango, primero el arma
function subeRangos(h, rnd) { let n = 0, s; const a = []; while ((s = siguienteRango(h))) { const l = subeRango(h, s, rnd); n++; if (l) a.push([s, l]); } return { n, a }; }
const hayRango = h => !!siguienteRango(h), puedeReforjar = (h, s, i, f) => { const a = atributosDe(h, s); return i < a.length && !!FAMILIAS[f] && (G.ch | 0) >= REFORJA && letrasDe(f).some(l => !a.includes(l)); };
function reforja(h, s, i, f, rnd = Math.random) { // cambia un atributo por otro de la familia que se elija: nunca sale uno que la pieza ya tenga
  if (!puedeReforjar(h, s, i, f)) return null; const q = h.rg[s], l = atributoNuevo(q.a, rnd, letrasDe(f)); G.ch -= REFORJA; q.a = q.a.slice(0, i) + l + q.a.slice(i + 1); return l;
}

// ---- Chatarra ----
const chatarraDe = it => Math.round((2 + it.t) * [1, 2, 4, 9, 14, 12][it.q]), desguazables = q => sobrantes(q); // lo mismo que se puede vender de golpe sin perder nada útil
function desguaza(it) { const i = G.inv.indexOf(it); if (i < 0) return 0; G.inv.splice(i, 1); const v = Math.round(chatarraDe(it) * (1 + ventaja('chatarra'))); G.ch = (G.ch | 0) + v; return v; }
const chatarraCaida = (foes, k = 1) => Math.round(foes.reduce((a, m) => a + (2 + m.lvl / 20) * (m.boss ? 8 : 1), 0) * k); // lo que sueltan los enemigos por sí solos

// ---- Guardado y cartas ----
function okRangos(o) { // de fuera solo entra lo que cuadra: rango entero, y tantos atributos distintos como haya abierto
  const n = {}; if (!o || typeof o !== 'object') return null; for (const s in SLOTS) { const q = o[s]; if (!q || !Number.isInteger(q.r) || q.r < 1) continue; const r = Math.min(MAX_RANGO, q.r); let a = [...new Set(typeof q.a === 'string' ? q.a : '')].filter(l => Object.hasOwn(ATRIBUTOS, l)).slice(0, abiertos(r)).join(''); while (a.length < abiertos(r)) a += atributoNuevo(a, () => 0); n[s] = { r, a }; } return Object.keys(n).length ? n : null;
}
const ES_RANGOS = /^(?:[0-9a-k][a-l-]{3}){8}$/, cartaRangos = h => { const l = Object.keys(SLOTS).map(s => { const r = rangoDe(h, s); return r.toString(36) + atributosDe(h, s).padEnd(3, '-'); }).join(''); return /^(?:0---)+$/.test(l) ? '' : l; };
const leeRangos = t => okRangos(Object.fromEntries(Object.keys(SLOTS).map((s, i) => [s, { r: parseInt(t[i * 4], 36), a: t.slice(i * 4 + 1, i * 4 + 4).replace(/-/g, '') }])));
const REGLAS_RANGO = () => [ATRIBUTOS, UNION, POR_RANGO, RANGO_CADA, [...NO_SUBE], String(conRango), String(poderesRango), String(topeRango)].map(q => JSON.stringify(q, (k, v) => k === 'n' || k === 'd' ? undefined : v)).join();
