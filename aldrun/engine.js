// Motor de combate: puro, sin interfaz. Cada acción devuelve una lista de eventos que la interfaz anima.
const GU = 9, GV = 28;                       // tablero rectangular en vista isométrica
const K = (x, y) => (x + 40) * 200 + (y + 40);
const inGrid = (x, y) => { const u = x - y, v = x + y; return u >= -GU && u <= GU && v >= 0 && v <= GV; };
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const CANSANCIO = 50;                        // ronda en la que un combate empieza a agotar a todos (lo normal es que acabe antes de la 20)
const PESO_PA = Array.from({ length: 30 }, (_, n) => Math.round(Math.pow(Math.max(.6, n), .85) * 1e4) / 1e4); // redondeado: en un combate compartido todos los navegadores tienen que hacer la misma cuenta
const CELLS = [];
for (let x = -10; x < 25; x++) for (let y = -10; y < 25; y++) if (inGrid(x, y)) CELLS.push({ x, y });
function rng32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- Mapas: 0 suelo, 1 obstáculo (tapa la visión), 2 foso o agua ----
const EXITS = { oeste: { x: 2, y: 11 }, este: { x: 11, y: 2 }, norte: { x: 0, y: 0 }, sur: { x: 14, y: 14 } };
function genMap(seed, camp) {
  const r = rng32(seed), m = new Map();
  const free = new Set();
  for (const e of Object.values(EXITS)) for (const c of CELLS) if (dist(c, e) <= 1) free.add(K(c.x, c.y));
  const set = (x, y, t) => { if (inGrid(x, y) && !free.has(K(x, y))) m.set(K(x, y), t); };
  if (camp) for (const c of CELLS) if (dist(c, { x: 7, y: 7 }) <= 5) free.add(K(c.x, c.y));
  for (let i = 0; i < 17; i++) { const c = CELLS[r() * CELLS.length | 0]; set(c.x, c.y, 1); if (r() < .3) set(c.x + 1, c.y, 1); }
  for (let i = 0; i < 2; i++) { let c = CELLS[r() * CELLS.length | 0], { x, y } = c; for (let j = 0; j < 6; j++) { set(x, y, 2); const d = DIRS[r() * 4 | 0]; x += d[0]; y += d[1]; } }
  // toda casilla libre debe estar conectada; las bolsas aisladas se tapan
  const seen = new Set([K(0, 0)]), q = [{ x: 0, y: 0 }];
  while (q.length) { const c = q.pop(); for (const [a, b] of DIRS) { const x = c.x + a, y = c.y + b, k = K(x, y); if (inGrid(x, y) && !m.get(k) && !seen.has(k)) { seen.add(k); q.push({ x, y }); } } }
  for (const e of Object.values(EXITS)) if (!seen.has(K(e.x, e.y))) return genMap(seed + 7919, camp);
  if (seen.size < CELLS.length * .8) return genMap(seed + 7919, camp);
  for (const c of CELLS) if (!seen.has(K(c.x, c.y)) && !m.get(K(c.x, c.y))) m.set(K(c.x, c.y), 1);
  return m;
}
function bfs(from, blocked, max = 99) {
  const o = new Map([[K(from.x, from.y), { x: from.x, y: from.y, d: 0, p: null }]]), q = [o.get(K(from.x, from.y))];
  for (let i = 0; i < q.length; i++) { const c = q[i]; if (c.d >= max) continue; for (const [a, b] of DIRS) { const x = c.x + a, y = c.y + b, k = K(x, y); if (inGrid(x, y) && !o.has(k) && !blocked(x, y, k)) { const n = { x, y, d: c.d + 1, p: c }; o.set(k, n); q.push(n); } } }
  return o;
}
const pathTo = n => { const p = []; while (n && n.p) { p.unshift({ x: n.x, y: n.y }); n = n.p; } return p; };

// ---- Héroes y monstruos como unidades ----
// Ganchos: momentos del combate en los que una pasiva, un talento o un estado puede actuar. Todos reciben (f, u, c); los estados, además, su acumulación b.
const HOOKS = ['inicio', 'turno', 'fin', 'antes', 'lanza', 'golpe', 'herido', 'esquivo', 'tic', 'mata', 'cae', 'salva', 'aliado', 'mueve', 'empujon', 'curado', 'invoca', 'gano', 'reac', // hacen cosas
  'dano', 'recibe', 'critico', 'esquiva', 'cura', 'escudo', 'coste', 'alcance', 'valora'];                                                                                                  // solo devuelven un número
const ganchos = partes => { const h = {}; for (const p of partes) for (const k of HOOKS) if (typeof p[k] === 'function') (h[k] = h[k] || []).push(p[k]); return h; };
function heroStats(h) {
  const s = { vit: 0, sab: 0, fue: 0, int: 0, sue: 0, agi: 0, pow: 0, fl: 0, crit: 5, res: 0, pa: 6 + (h.lvl >= 100 ? 1 : 0), pm: 3, ran: 0, ini: h.lvl, cur: 0, esc: 0, mcrit: 1.4, ame: 1, inv: 2, rec: 0, reci: 0, comp: 0, chis: 0 }; // comp: puntos que suma a cada paso del ritmo; chis: lo que ganan sus reacciones, en tanto por uno
  for (const k in h.base) s[k] += h.base[k];
  const cnt = {}, e = sendaDe(h), r = e ? ROL[e.rol] : SIN_ROL, cerca = e && e.cerca; // quien pega cuerpo a cuerpo sin ser tanque aguanta un poco más
  const add = o => { for (const k in o) s[k] = (s[k] || 0) + o[k]; };
  for (const k in h.eq) if (h.eq[k]) { add(conRango(itemStats(h.eq[k]), rangoDe(h, k))); if (h.eq[k].g) add(statsGemas(h.eq[k])); cnt[h.eq[k].t] = (cnt[h.eq[k].t] || 0) + 1; }
  s.sets = [];
  for (const t in cnt) { const b = setBonus(+t, cnt[t]); if (b) { add(b); s.sets.push([+t, cnt[t], b]); } }
  s.res += r.res + (cerca ? 6 : 0); s.ame *= r.ame; s.hp = (55 + 5.5 * (h.lvl - 1) + s.vit) * r.hp * (cerca ? 1.2 : 1);
  donOficios(h, s); for (const p of partesDe(h)) if (p.stats) p.stats(s, h);
  s.pa = Math.min(12, s.pa); s.pm = Math.min(6, s.pm); s.crit = Math.min(75, s.crit); s.res = Math.min(50, s.res); s.hp = Math.round(s.hp); for (const k of ['crit', 'res', 'cur', 'esc']) s[k] = Math.round(s[k] * 10) / 10; for (const k of ['comp', 'chis']) s[k] = Math.round(s[k] * 1e3) / 1e3; // las gemas y los atributos de rango suman décimas
  s.ini += s.fue + s.int + s.sue + s.agi;
  return s;
}
const heroSpells = h => { // todos los que sabe, a nivel 1. Los que lleva a la pelea y lo que ha subido cada uno, en poderes.js
  const c = CLS[h.cls], e = sendaDe(h), el = e ? e.el : c.els[0];
  const orden = l => l.filter(s => s.lv <= h.lvl).sort((a, b) => a.lv - b.lv); let l = orden(c.sp).concat(e ? orden(e.sp) : []).map(s => fijaEl(s, el));
  for (const p of partesDe(h)) if (p.hech) l = l.map(s => p.hech[s.n] ? p.hech[s.n](s, h) : s);
  const rb = remateBasico(c, e, l); if (rb) { const i = l.findIndex(s => s.esp); l.splice(i < 0 ? l.length : i, 0, fijaEl(rb, el)); }
  if (h.eq.arma) l.push(golpeDeArma(h.eq.arma.e === 'x' ? el : h.eq.arma.e, formaArma(h)));
  return l;
};
let UID = 1;
const mkUnit = o => ({ id: UID++, x: 0, y: 0, st: { fue: 0, int: 0, sue: 0, agi: 0 }, pow: 0, fl: 0, crit: 5, mcrit: 1.4, ran: 0, res: { t: 0, f: 0, a: 0, v: 0 }, buffs: [], cds: {}, uses: {}, hechos: [], racha: [], dead: false, ini: 0, s: 1, el: 't',
  rec: 0, recMax: 0, hk: {}, mem: {}, rol: null, dan: 1, cur: 1, esc: 1, ame: 1, comp: 0, chis: 0, pla: 0, maxInv: 2, log: { dano: 0, cura: 0, escudo: 0, recibido: 0, mata: 0, reac: 0 }, v: { x: -99, y: 0, hp: 1, a: 0, hit: 0, jump: 0 }, ...o });
function heroUnit(h) {
  const s = heroStats(h), c = CLS[h.cls], e = sendaDe(h), r = e ? ROL[e.rol] : SIN_ROL, spells = barraHz(h);
  return mkUnit({ name: h.name, hero: h, cls: h.cls, esp: e && e.id, rol: e && e.rol, el: e ? e.el : c.els[0], elc: e && e.elc || 'f', side: 0, lvl: h.lvl, hp: s.hp, mhp: s.hp, mpa: s.pa, mpm: s.pm, st: { fue: s.fue, int: s.int, sue: s.sue, agi: s.agi }, pow: s.pow, fl: s.fl, crit: s.crit, mcrit: s.mcrit, ran: s.ran,
    res: { t: s.res, f: s.res, a: s.res, v: s.res }, ini: s.ini, du: 2.4 + h.lvl * .048, dan: r.dan, cur: r.cur * (1 + s.cur / 100), esc: r.esc * (1 + s.esc / 100), ame: s.ame, pla: r.pla || 0, maxInv: s.inv, rec: c.rec ? (c.rec.ini || 0) + s.reci : 0, recMax: c.rec ? c.rec.max + s.rec : 0, comp: s.comp, chis: s.chis, hk: ganchos(partesDe(h)), spells, rut: rutinaDe(h, spells) });
}
// Un héroe sin compañeros no debe eternizarse por haber elegido curar o aguantar: a solas pega algo más.
const SOLO = { sanador: 1.45, tanque: 1.15, apoyo: 1.45 };
const tropa = hs => { const us = hs.map(heroUnit); if (us.length === 1) { us[0].dan *= SOLO[us[0].rol] || 1; us[0].solo = 1; } us.forEach(acompana); return us; }; // solo: las desventajas de elemento le cuentan la mitad, porque no tiene a quién ceder el sitio
// Curvas pensadas a partir de lo que pega y aguanta un héroe equipado a su nivel.
const expDmg = l => (6 + l / 45) * (2.4 + .048 * l) * (1 + .05 * l);
const expHp = l => 58 + 5.5 * l + (l < 6 ? 0 : 5.2 * l);
const MOB_HP = 2.1, MOB_DU = 40, aguante = l => 1 + .27 * Math.min(1, l / 50); // aguante: el ritmo y las reacciones suman daño según se aprenden poderes, y los monstruos lo compensan con vida
const early = l => Math.min(1, .6 + l * .02);
// Ajuste fino, medido con las 30 sendas jugadas por la IA (tests/curva.js): los grupos se ganan casi siempre a solas; los jefes, unas nueve de cada diez veces en trío.
const DUREZA = [1.16, 1.23, 1.28, 1.34, 1.34, 1.48, 1.39, 1.42, 1.5, 1.45], JEFE = [1.6, 1.5, 1.76, 1.6, 1.71, 2.21, 2.24, 1.28, 2.22, 1.6, 1.7, 1.6, 1.37, 1.65, 1.75, 1.5, 1.4, 1.65, 1.95, 2.2], JEFE_N = [.62, .86, 1.08, 1.13], JEFE_SOLO = { 2: .94, 4: .87, 13: 1.18, 14: .84, 15: .8, 16: .8, 17: .76, 18: .92, 19: .92 }, JEFE_DOCE = 1.05, JEFE_MAS = 1.45; // JEFE_MAS: lo que ayuda la mascota a quien entra sin compañía en una mazmorra, que ya no es un adorno. JEFE_SOLO: aquellos cuya mecánica pesa más a quien va sin compañía. JEFE_DOCE: lo que ayudan los cuatro últimos huecos de la barra, desde que hay poderes para llenarlos
const dureza = l => { const p = Math.max(0, Math.min(9, (l - 10) / 20)), i = Math.min(8, p | 0); return DUREZA[i] + (DUREZA[i + 1] - DUREZA[i]) * (p - i); };
// Ventajas entre elementos: cuenta el del golpe contra el de quien lo recibe (la senda del héroe, el del monstruo o el de quien lo ha invocado)
const RUEDA = { mas: 1.25, menos: .8 }, eficacia = (e, el) => !ELS[e] || !ELS[el] ? 1 : ELS[el].op === e ? RUEDA.mas : ELS[e].op === el ? RUEDA.menos : 1, venceA = e => Object.keys(ELS).find(k => ELS[k].op === e);
function mobUnit(r, i, lvl, k = dureza(lvl)) {
  const boss = esJefe(i), R = REGIONS[r], m = boss ? R[i] : R.m[i], el = boss ? m[4] : m[5];
  const o = boss ? { hp: 4.2, du: 1.15, pa: 8, pm: 4, agi: 1.5, res: 8 } : ROLES[m[4]];
  const hp = Math.round(expDmg(lvl) * MOB_HP * aguante(lvl) * o.hp * early(lvl) * k), res = {};
  for (const e in ELS) res[e] = o.res || 0;
  return mkUnit({ name: m[0], mob: r + '_' + i, art: m[1], c: [m[2], m[3]], boss, side: 1, lvl, el, hp, mhp: hp, mpa: o.pa, mpm: o.pm, res, st: { fue: 0, int: 0, sue: 0, agi: Math.round(lvl * 1.5 * o.agi) }, crit: 5, ini: lvl * 3 + (o.agi * lvl | 0), du: expHp(lvl) / MOB_DU * o.du * early(lvl) * k, spells: boss ? m[6] : o.sp(el), s: boss ? 1.6 : 1, mobflag: 1, role: boss ? 'boss' : m[4], hk: boss ? ganchos([MECANICAS[mazDe(r + '_' + i)]]) : {} }); // lo propio de cada jefe está en jefes.js
}
function genGroup(r, lvlLo, lvlHi, nHero, rnd) {
  const mid = (lvlLo + lvlHi) / 2;
  let n = mid < 5 ? 1 + (rnd() < .4) : mid < 25 ? 1 + (rnd() * 2.4 | 0) : 2 + (rnd() * 2.3 | 0);
  if (nHero > 1) n = Math.min(8, Math.round(n * (1 + .75 * (nHero - 1))));
  return Array.from({ length: n }, () => ({ i: rnd() * 4 | 0, l: Math.max(1, Math.min(MAXLV, Math.round(lvlLo + rnd() * (lvlHi - lvlLo)))) }));
}

// El jefe de la mazmorra m y su guardia, para n personas: cada una que se suma trae dos monstruos más, y el jefe gana vida y pega más fuerte
function bossGroup(m, n, dif = 1, cima = 0) { // dif: 1 normal; más en las mazmorras heroicas y míticas. cima: la mazmorra, subida al nivel 200
  const r = regMaz(m), l = nivelMaz(m, cima), k = (cima ? JEFE_CIMA : JEFE)[m] * JEFE_N[n - 1] * (n < 2 ? JEFE_MAS * ((cima ? SOLO_CIMA : JEFE_SOLO)[m] || 1) : 1) * (l > 40 ? JEFE_DOCE : 1) * dif, b = mobUnit(r, claveMaz(m), l, k); b.hp = b.mhp = Math.round(b.mhp * (.62 + .5 * (n - 1)));
  return [b, ...Array.from({ length: n * 2 - 1 }, (_, i) => mobUnit(r, i % 4, l - 1, k))];
}

function areaCells(a, x, y, from) {
  const [t, n] = a || ['p', 0], o = [];
  if (t === 'p') return [{ x, y }];
  if (t === 'l') { let dx = Math.sign(x - from.x), dy = Math.sign(y - from.y); if (dx && dy) dy = 0; for (let i = 0; i < n; i++) if (inGrid(x + dx * i, y + dy * i)) o.push({ x: x + dx * i, y: y + dy * i }); return o; }
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.abs(i) + Math.abs(j) <= n && (t !== 'x' || !i || !j) && inGrid(x + i, y + j)) o.push({ x: x + i, y: y + j });
  return o;
}

// ¿alcanza a w un hechizo de área a lanzado en (x, y) desde from? Lo mismo que areaCells, sin hacer la lista
function enArea(a, x, y, from, w) {
  const dx = w.x - x, dy = w.y - y; if (!a) return !dx && !dy; const d = Math.abs(dx) + Math.abs(dy); if (a[0] !== 'l') return d <= a[1] && (a[0] !== 'x' || !dx || !dy);
  const p = Math.sign(x - from.x), q = p ? 0 : Math.sign(y - from.y), i = dx * p + dy * q; return i >= 0 && i < a[1] && dx === p * i && dy === q * i;
}

const MALOS = { dmg: 1, dot: 1, rpa: 1, rpm: 1, push: 1, pull: 1 };
const contra = f => !!(MALOS[f.k] || f.foe || (f.k === 'est' && EST[f.id].malo));   // ¿este efecto va contra enemigos?
class Fight {
  constructor(map, heroes, foes, rnd = Math.random) {
    this.map = map; this.rnd = rnd; this.units = [...heroes, ...foes]; this.zones = []; this.round = 1; this.over = null; this.ev = []; this.i = -1; this.cola = []; this.extra = null; this.meta = null; this.hitos = {}; this.toca = null; // toca: el poder que se está lanzando y lo que le da el ritmo (combos.js)
    this.starts = [[], []];
    for (const c of CELLS) { const u = c.x - c.y, v = c.x + c.y; if (this.solid(c.x, c.y) || v < 5 || v > 23) continue; if (u >= -6 && u <= -3) this.starts[0].push(c); if (u >= 3 && u <= 6) this.starts[1].push(c); }
    const put = (l, s) => l.forEach(u => { const o = s.filter(c => !this.at(c.x, c.y)); const c = o[rnd() * o.length | 0]; u.x = c.x; u.y = c.y; });
    for (const u of this.units) u.x = -99;
    this.jefe = foes.find(u => u.boss) || null;
    put(heroes, this.starts[0]); put(foes, this.starts[1]);
  }
  solid(x, y) { return !inGrid(x, y) || !!this.map.get(K(x, y)); }
  at(x, y) { return this.units.find(u => !u.dead && u.x === x && u.y === y); }
  get cur() { return this.extra || this.order && this.order[this.i]; }
  get fatiga() { return Math.max(0, this.round - this.desde); } // desde la ronda 21 se pega más y se cura menos: ningún combate es eterno
  // Suma de mejoras y penalizaciones: pa pm ran dp(% daño) res crit vul(% daño que recibe) recu(% curas que recibe) cur esc eva(% esquiva) esp(% daño devuelto) robo(% vida robada) firme inv
  sum(u, s) { let v = 0; for (const b of u.buffs) { if (b.s === s) v += b.v; else if (b.s === 'est') { const m = EST[b.id].mod; if (m && m[s]) v += m[s] * b.k; } } return v; }
  take() { const e = this.ev; this.ev = []; for (const q of e) this.apunta(q); return e; }
  apunta(e) { // lo que ha ido pasando, para los logros (logros.js): no cambia nada del combate
    const h = this.hitos, u = e.u, mas = k => { h[k] = (h[k] || 0) + 1; }; if (e.t === 'dmg') { if (u.side) { if (e.crit) mas('crit'); if (!e.sec) { if (eficacia(e.e, u.el) > 1) mas('eficaz'); h.golpe = Math.max(h.golpe || 0, e.v + e.abs); } } } else if (e.t === 'est') { if (!u.side && e.id === 'enraizado' && e.n > 0) mas('raices'); } else if (e.t === 'stun') { if (!u.side) mas('hielo'); } else if (e.t === 'reac') { if (u.side) { mas('reac'); (h.reacs ||= {})[e.id] = 1; } } else if (e.t === 'compas') { if (!u.side) h.ritmo = Math.max(h.ritmo || 0, e.n); } else if (e.t === 'die') { if (u.farol) mas('farol'); } else if (/^(come|arranca|apaga|calla)$/.test(e.t)) mas(e.t);
  }

  // ---- Ganchos ----
  run(u, k, c = {}) { const l = u.hk[k]; if (l) for (const h of l) h(this, u, c); if (u.buffs.length) for (const b of u.buffs.slice()) if (b.s === 'est' && EST[b.id][k]) EST[b.id][k](this, u, c, b); }
  num(u, k, c = {}) { let v = 0; const l = u.hk[k]; if (l) for (const h of l) v += h(this, u, c) || 0; for (const b of u.buffs) if (b.s === 'est' && EST[b.id][k]) v += EST[b.id][k](this, u, c, b) || 0; return v; }

  // ---- Turnos ----
  start() {
    const a = [0, 1].map(s => this.units.filter(u => u.side === s).sort((p, q) => q.ini - p.ini));
    this.order = []; const d = a[0][0].ini - a[1][0].ini; let s = d > 0 ? 0 : d < 0 ? 1 : this.primero;
    while (a[0].length || a[1].length) { if (a[s].length) this.order.push(a[s].shift()); s = 1 - s; }
    for (const u of this.order) this.run(u, 'inicio');
    this.next(); return this.take();
  }
  finTurno(u) { // acaba el turno de u: gana quien aguanta, caducan sus mejoras
    if (!u.dead) this.run(u, 'fin'); u.racha = [];
    const fuera = []; for (const b of u.buffs) { b.t--; if (b.t <= 0 && b.s === 'est' && EST[b.id].baja && b.k > 1) { b.k--; b.t = 1; } if (b.t <= 0) fuera.push(b); }
    if (fuera.length) u.buffs = u.buffs.filter(b => b.t > 0);
    if (!u.dead) for (const b of fuera) if (b.s === 'est' && EST[b.id].expira) EST[b.id].expira(this, u, {}, b);
  }
  next() {
    if (this.over) return;
    if (this.i >= 0 && this.cur) this.finTurno(this.cur);
    for (this.extra = null; this.cola.length && !this.over; this.extra = null) { const u = this.extra = this.cola.shift(); if (u.dead) continue; if (this.begin(u)) return; if (!u.dead && !this.over) this.finTurno(u); } // turnos regalados
    for (let g = 0; g < 400 && !this.over; g++) {
      if (++this.i >= this.order.length) { this.i = 0; this.round++; if (this.meta && this.nuevaRonda()) return; }
      const u = this.cur; if (u.dead) continue; if (this.begin(u)) return; if (!u.dead && !this.over) this.finTurno(u);
    }
  }
  begin(u) { // false si no llega a jugar (muere o está aturdido)
    u.uses = {}; u.hechos = []; u.racha = []; for (const k in u.cds) if (u.cds[k] > 0) u.cds[k]--;
    for (const z of this.zones) if (z.owner === u) z.t--;
    this.zones = this.zones.filter(z => z.t > 0);
    this.ev.push({ t: 'turn', u }); if (u.vida !== undefined && u.vida-- <= 0) { this.kill(u); return false; }
    if (this.round >= this.final) { // ningún combate es eterno: a partir de aquí cada turno cuesta vida, cada vez más, sin escudos que valgan
      if (this.cansados !== this.round) { if (!this.cansados) this.ev.push({ t: 'cansa' }); this.cansados = this.round; } const v = Math.min(u.hp, Math.ceil(u.mhp * .05 * (this.round - this.final + 1))); u.hp -= v; this.ev.push({ t: 'dmg', u, v, abs: 0, hp: u.hp, sec: 1, dot: 'cansancio' }); if (u.hp <= 0) { this.kill(u); return false; }
    }
    for (const b of u.buffs.slice()) {
      const E = b.s === 'est' ? EST[b.id] : null;
      if (b.s === 'dot' || (E && E.dot)) { const d = this.hurt(u, b.v * (b.k || 1), b.e, b.src, 0, { sec: 1, dot: b.id || 'dot' }); if (b.src && !b.src.dead) this.run(b.src, 'tic', { w: u, d, id: b.id || 'dot', b }); }
      else if (E && E.hot) this.heal(u, b.v * b.k, b.src, { hot: b.id });
      if (u.dead) return false;
    }
    for (const z of this.zones.filter(z => z.z === 'glyph' && Math.abs(z.x - u.x) + Math.abs(z.y - u.y) <= z.n)) { this.effects(z.owner, z.fx, [u], { ...z, zona: 1 }, false); if (u.dead) return false; }
    u.pa = Math.max(Math.ceil(u.mpa * (u.boss ? .7 : .5)), u.mpa + this.sum(u, 'pa')); // nadie pierde más de la mitad de sus PA; un jefe, no más del 30 %
    if (this.sum(u, 'pa') < 0) u.buffs.push({ s: 'temple', v: 1, t: 2 }); // a quien le han quitado PA no se le pueden volver a quitar hasta después de su próximo turno
    u.pm = u.mpm ? Math.max(u.boss ? 1 : 0, u.mpm + this.sum(u, 'pm')) : 0; if (this.est(u, 'enraizado')) u.pm = 0;
    if (this.duelo && this.round === 1 && u.side === this.order[0].side) u.pa = Math.max(3, u.pa - 2); // en un duelo, el bando que empieza lo hace con menos PA: pegar primero no debe decidir
    u.aim = 0; u.pasos = 0;
    if (this.est(u, 'aturdido')) { this.quita(u, 'aturdido'); this.pon(u, u, 'tenacidad', 1, 4); this.ev.push({ t: 'stun', u }); return false; }
    this.run(u, 'turno');
    return !this.over && !u.dead;
  }

  // ---- Movimiento ----
  tackle(u) { if (this.sum(u, 'inv') || this.sum(u, 'firme')) return 0; const a = u.st.agi; let t = 0; for (const w of this.units) if (!w.dead && w.side !== u.side && dist(u, w) === 1 && !this.est(w, 'aturdido')) t = Math.max(t, w.pla ? 2 : w.st.agi > a ? 1 : 0); return t; }
  reach(u) { const t = this.tackle(u); return bfs(u, (x, y) => this.solid(x, y) || !!this.at(x, y), Math.max(0, u.pm - t)); }
  move(u, path) {
    const t = this.tackle(u); if (!path.length || u.pm < path.length + t) return [];
    u.pm -= t; const done = []; let x, y;
    for (const c of path) { x = u.x; y = u.y; u.x = c.x; u.y = c.y; u.pm--; done.push(c); if (this.zones.some(z => this.inTrap(z, u))) break; }
    u.pasos += done.length; this.ev.push({ t: 'move', u, path: done }); if (u.mira) this.gira(u, { x: u.x * 2 - x, y: u.y * 2 - y }); if (this.jefe || this.meta) this.pisa(u, done); this.traps(u); if (!u.dead) this.run(u, 'mueve', { n: done.length }); return this.take();
  }
  inTrap(z, u) { return z.z === 'trap' && z.owner.side !== u.side && Math.abs(z.x - u.x) + Math.abs(z.y - u.y) <= z.n; }
  pisa(u, l) { // brotes de un jefe que se arrancan al pasar por encima
    for (const z of this.zones.filter(z => z.z === 'brote' && z.owner.side !== u.side && l.some(c => c.x === z.x && c.y === z.y))) { this.zones = this.zones.filter(q => q !== z); this.ev.push({ t: 'arranca', u, x: z.x, y: z.y }); this.heal(u, u.mhp * .04); }
    if (this.meta && !u.side && !u.owner) for (const z of this.zones.filter(z => z.z === 'pista' && l.some(c => c.x === z.x && c.y === z.y))) { this.zones = this.zones.filter(q => q !== z); const quedan = this.zones.filter(q => q.z === 'pista').length; this.ev.push({ t: 'recoge', u, x: z.x, y: z.y, n: quedan }); if (!quedan) this.termina(true); }
  }
  gira(u, c) { // u.mira: hacia dónde da la cara quien tiene coraza (solo en los cuatro sentidos)
    const dx = c.x - u.x, dy = c.y - u.y; if (!dx && !dy) return; const m = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) }; if (m.x !== u.mira.x || m.y !== u.mira.y) { u.mira = m; this.ev.push({ t: 'mira', u, x: u.x + m.x, y: u.y + m.y }); }
  }
  lado(u, c) { const dx = c.x - u.x, dy = c.y - u.y, a = dx * u.mira.x + dy * u.mira.y, b = Math.abs(dx * u.mira.y - dy * u.mira.x); return a > 0 && a >= b ? 1 : a < 0 && -a >= b ? -1 : 0; } // 1 delante, −1 detrás, 0 a los lados
  traps(u) {
    if (this.jefe || this.meta) this.pisa(u, [u]);
    for (const z of this.zones.filter(z => this.inTrap(z, u))) {
      this.zones = this.zones.filter(q => q !== z); this.ev.push({ t: 'boom', x: z.x, y: z.y, n: z.n, e: z.e });
      this.effects(z.owner, z.fx, this.units.filter(w => !w.dead && w.side !== z.owner.side && dist(z, w) <= z.n), { ...z, zona: 1 }, false);
    }
  }
  los(a, b, solo) { // solo: cuentan las rocas, no los cuerpos
    if (a.x > b.x || (a.x === b.x && a.y > b.y)) [a, b] = [b, a];
    const n = 2 * Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    for (let i = 1; i < n; i++) { const x = Math.round(a.x + (b.x - a.x) * i / n + 1e-6), y = Math.round(a.y + (b.y - a.y) * i / n + 1e-6); if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue; if (this.map.get(K(x, y)) === 1 || !solo && this.at(x, y)) return false; }
    return true;
  }

  // ---- Lanzar ----
  ap(u, sp) { return Math.max(sp.ap && !(sp.pt || sp.cd) ? 1 : 0, sp.ap + Math.round(this.num(u, 'coste', { sp }))); }
  range(u, sp) { return sp.r[1] > 1 ? Math.max(sp.r[0], sp.r[1] + u.ran + this.sum(u, 'ran') + this.num(u, 'alcance', { sp })) : sp.r[1]; }
  gasto(u, sp) { return sp.todo ? Math.min(u.rec, sp.todo === true ? 99 : sp.todo) : sp.gasta || 0; } // recurso que consumiría ahora
  usable(u, sp) {
    return u.pa >= this.ap(u, sp) && !(u.cds[sp.n] > 0) && !(sp.pt && (u.uses[sp.n] || 0) >= sp.pt) && u.rec >= (sp.gasta || (sp.todo ? sp.min ?? 1 : 0)) && !(sp.req && !sp.req(this, u))
      && !(sp.fx.some(f => f.k === 'sum') && this.units.filter(w => !w.dead && w.owner === u && !w.regalo).length >= u.maxInv);
  }
  inRange(u, sp, x, y, from = u) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d < sp.r[0] || d > this.range(u, sp) || this.solid(x, y)) return false;
    if (sp.lin && x !== from.x && y !== from.y) return false;
    return true;
  }
  canCast(u, sp, x, y, from = u, ve) { // ve: la visión ya calculada, si quien pregunta la guarda
    if (!this.inRange(u, sp, x, y, from)) return false;
    const w = this.at(x, y);
    if (sp.free && w && !(w === u && from !== u)) return false;
    if (sp.free && x === from.x && y === from.y) return false;
    if (sp.fx[0].k === 'swap' && (!w || w.mpm === 0)) return false;
    if (!sp.nl && sp.r[1] > 1 && ve) return ve(from, x, y);
    if (!sp.nl && sp.r[1] > 1) { const ox = u.x, oy = u.y; u.x = from.x; u.y = from.y; const l = this.los(from, { x, y }); u.x = ox; u.y = oy; return l; }
    return true;
  }
  power(u, e) { return 1 + Math.max(0, u.st[ELS[e].st] + u.pow) / 100; }
  best(u) { return Math.max(...Object.keys(ELS).map(e => this.power(u, e))); }
  // Con qué fuerza cura: Inteligencia (o la característica de cura de la senda); con otra se aprovecha al 70 %.
  sana(u) { return Math.max(this.power(u, 'f'), this.power(u, u.elc || 'f'), this.best(u) * .7); }
  bruto(u, f, g = 0) { const p = f.p + (f.rec || 0) * g; return p * u.du * (f.k === 'heal' ? this.sana(u) : this.best(u) * .62) + ((f.pv || 0) + (f.recv || 0) * g) * u.mhp / 100; } // cura o escudo antes de bonificaciones
  // Daño medio antes de crítico y azar; lo comparten el combate, la IA y las descripciones. c = contexto del lanzamiento, si lo hay.
  calc(u, f, w, c) {
    const e = f.e === '*' ? u.el : f.e, g = c && c.gastado || 0; let p = f.p + (f.rec || 0) * g;
    let d = p * u.du * this.power(u, e) + u.fl * p / 3 + (f.pv ? u.mhp * f.pv / 100 : 0), m = 100 + this.sum(u, 'dp');
    if (f.yo) { const k = this.est(u, f.yo); if (k) m += (f.yoMas || 0) + (f.yoCada || 0) * k; }
    if (w) {
      if (f.con) { const k = this.est(w, f.con); if (k) m += (f.mas || 0) + (f.cada || 0) * k; }
      if (f.rem && w.hp < w.mhp * f.rem[0] / 100) m += f.rem[1];
    }
    const q = { ...c, w, fx: f, e }; m += this.num(u, 'dano', q); d *= Math.max(10, m) / 100 * u.dan * (1 + .1 * this.fatiga) * this.kd * (1 + this.brio(u, c) / 100);
    if (w && this.duelo) { const pr = u.buffs.find(b => b.s === 'est' && b.id === 'provocado'); if (pr && pr.src && pr.src !== w && !pr.src.dead && pr.src.side !== u.side) d *= .5; } // a una persona no se le puede obligar a obedecer una provocación, pero desobedecer cuesta la mitad del daño
    if (w) { const ef = eficacia(e, w.el); d *= ef > 1 && w.solo || ef < 1 && u.solo ? (1 + ef) / 2 : ef; }
    if (w) d *= (1 - Math.min(75, w.res[e] + this.sum(w, 'res')) / 100) * Math.max(.2, 1 + (this.sum(w, 'vul') - this.num(w, 'recibe', { ...q, src: u, w: undefined })) / 100);
    return Math.max(1, d);
  }
  cast(u, sp, x, y) {
    if (!this.usable(u, sp) || !this.canCast(u, sp, x, y)) return [];
    const ap = this.ap(u, sp), gastado = this.gasto(u, sp);
    u.pa -= ap; u.uses[sp.n] = (u.uses[sp.n] || 0) + 1; if (u.hero) (u.usado ||= {})[sp.n] = this.round; if (sp.cd) u.cds[sp.n] = sp.cd; if (gastado) this.gasta(u, gastado);
    const cells = areaCells(sp.a, x, y, u), k = new Set(cells.map(c => K(c.x, c.y))), hit = this.units.filter(w => !w.dead && k.has(K(w.x, w.y)));
    const c = { u, sp, x, y, cells, hit, gastado, ap, n: sp.a ? sp.a[1] : 0, line: sp.a && sp.a[0] === 'l', muertos: 0 };
    c.crit = sp.fx.some(f => f.k === 'dmg' || f.k === 'heal') && this.rnd() * 100 < u.crit + (sp.cri || 0) + this.sum(u, 'crit') + this.num(u, 'critico', c);
    this.ev.push({ t: 'cast', u, sp, x, y, cells, crit: c.crit });
    if (!sp.sigilo && sp.fx.some(f => contra(f) || f.k === 'fn' && f.foe)) u.buffs = u.buffs.filter(b => b.s !== 'inv');
    this.toca = { u, v: this.compas(u, sp) }; if (u.hero) this.marcha(u, sp, this.toca.v);
    this.run(u, 'antes', c);
    this.effects(u, sp.fx, hit, c, c.crit);
    if (sp.gana) this.gana(u, sp.gana);
    if (!this.over && !u.dead) this.run(u, 'lanza', c);
    if (u.mira && !u.dead) this.gira(u, { x, y });
    u.hechos.push(sp.n); this.toca = null;
    return this.take();
  }
  effects(u, fx, hit, c, crit) {
    for (const f of fx) {
      if (this.over) return;
      const foe = contra(f);
      if (f.k === 'tp') { const p = c.sale = { x: u.x, y: u.y }; u.x = c.x; u.y = c.y; this.ev.push({ t: 'tp', u, from: p }); this.traps(u); hit = this.units.filter(w => !w.dead && dist(w, u) <= c.n); if (u.dead) return; continue; }
      if (f.k === 'swap') { const w = hit[0]; if (!w) continue; const p = { x: u.x, y: u.y }; u.x = w.x; u.y = w.y; w.x = p.x; w.y = p.y; this.ev.push({ t: 'tp', u, from: p }, { t: 'tp', u: w, from: { x: u.x, y: u.y } }); this.traps(u); this.traps(w); continue; }
      if (f.k === 'sum') { this.summon(u, f, c); continue; }
      if (f.k === 'gana') { this.gana(u, f.n); continue; }
      if (f.k === 'zone') { this.zona(u, { z: f.z, x: c.x, y: c.y, n: f.n, t: f.t, fx: f.fx, sp: c.sp }); continue; }
      if (f.k === 'fn' && !f.self && !f.foe && !f.ally) { f.f(this, u, null, c); continue; }
      let tg = f.self ? [u] : hit.filter(w => !w.dead && (foe ? w.side !== u.side : w.side === u.side));
      if (f.k === 'push' || f.k === 'pull') tg = tg.slice().sort((a, b) => (dist(b, u) - dist(a, u)) * (f.k === 'push' ? 1 : -1));
      for (const w of tg) {
        if (w.dead) continue;
        if (f.k === 'dmg') {
          let d = this.calc(u, f, w, c); const v = f.w ?? .12;
          d *= 1 - v + this.rnd() * 2 * v; if (crit) d *= u.mcrit;
          const r = this.hurt(w, d, f.e, u, crit, { c, fx: f }), ls = (f.ls || 0) + this.sum(u, 'robo') / 100;
          if (f.come && f.con) c.comido = (c.comido || 0) + this.quita(w, f.con);
          if (ls && !u.dead) this.heal(u, r * ls, u, { ls: 1 });
        } else if (f.k === 'heal') this.heal(w, this.bruto(u, f, c.gastado) * (crit ? u.mcrit : 1), u, { c, fx: f, crit });
        else if (f.k === 'shield') this.shield(w, this.bruto(u, f, c.gastado), f.t, u);
        else if (f.k === 'cost') { const v = Math.min(w.hp - 1, Math.round(w.mhp * f.v / 100)); w.hp -= v; this.ev.push({ t: 'dmg', u: w, v, e: 't', hp: w.hp, propio: 1 }); }
        else if (f.k === 'dot') this.addBuff(w, { s: 'dot', v: this.calc(u, f, w, c), e: f.e, t: f.t, src: u, n: f.n || 'Veneno' }, 1);
        else if (f.k === 'est') this.pon(u, w, f.id, f.n, f.t, f);
        else if (f.k === 'quita') c.quitado = (c.quitado || 0) + (f.id === 'malos' ? this.limpia(w, f.n) : this.quita(w, f.id, f.n));
        else if (f.k === 'fn') f.f(this, u, w, c);
        else if (f.k === 'rpa') { if (this.sum(w, 'temple')) this.texto(w, 'Resiste', '#d8dce8'); else this.addBuff(w, { s: 'pa', v: -f.n, t: 1, src: u }, 1); }
        else if (f.k === 'rpm') this.addBuff(w, { s: 'pm', v: -f.n, t: 1, src: u }, 1);
        else if (f.k === 'buff') this.addBuff(w, { s: f.s, v: f.v, t: f.t, src: u, n: c.sp && c.sp.n }, 1);
        else this.shove(u, w, f.n, f.k === 'pull', c);
      }
    }
  }

  // ---- Herramientas (las usan los hechizos y los ganchos de cada clase) ----
  aliados(u, r = 99) { return this.units.filter(w => !w.dead && w.side === u.side && dist(u, w) <= r); }                    // incluye a u
  enemigos(u, r = 99) { return this.units.filter(w => !w.dead && w.side !== u.side && dist(u, w) <= r); }
  masHerido(u, r = 99) { return this.aliados(u, r).filter(w => w.hp < w.mhp).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; } // undefined si nadie está herido
  prob(pct) { return this.rnd() * 100 < pct; }
  texto(u, s, c = '#ffe08a') { this.ev.push({ t: 'txt', u, s, c }); }
  gana(u, n = 1) { const v = Math.min(u.recMax, u.rec + n) - u.rec; if (v > 0) { u.rec += v; this.ev.push({ t: 'rec', u, n: v, v: u.rec }); this.run(u, 'gano', { n: v }); } return v; }
  gasta(u, n = 1) { const v = Math.min(u.rec, n); if (v > 0) { u.rec -= v; this.ev.push({ t: 'rec', u, n: -v, v: u.rec }); } return v; }
  pa(u, n) { u.pa = Math.max(0, u.pa + n); this.ev.push({ t: 'buff', u, b: { s: 'pa', v: n, t: 0 } }); }                    // PA inmediatos, solo en su propio turno
  pm(u, n) { u.pm = Math.max(0, u.pm + n); this.ev.push({ t: 'buff', u, b: { s: 'pm', v: n, t: 0 } }); }
  cd(u, sp, n = 99) { if (u.cds[sp] > 0) u.cds[sp] = Math.max(0, u.cds[sp] - n); }                                            // adelanta la recarga de un hechizo
  pega(u, w, p, e = '*', o = {}) { if (w.dead) return 0; e = e === '*' ? u.el : e; return this.hurt(w, this.calc(u, { k: 'dmg', e, p, ...o }, w, o.c), e, u, 0, { sec: 1, ...o }); } // golpe secundario de potencia p
  cura(u, w, p) { return this.heal(w, p * u.du * this.sana(u), u, { sec: 1 }); }                                              // cura de potencia p
  escuda(u, w, p, t = 2) { this.shield(w, p * u.du * this.best(u) * .62, t, u); }                                            // escudo de potencia p
  est(w, id) { for (const b of w.buffs) if (b.s === 'est' && b.id === id) return b.k; return 0; }                            // acumulaciones de un estado
  mejora(u, w, s, v, t = 1) { this.addBuff(w, { s, v, t, src: u }, 1); }                                                      // mejora o penalización suelta: ver sum()
  pon(u, w, id, k = 1, t, o = {}) {
    const E = EST[id]; if (!E || w.dead || k <= 0) return 0;
    if (E.cc && (w.boss || (id === 'aturdido' && this.est(w, 'tenacidad')))) { if (w.boss) this.addBuff(w, { s: id === 'aturdido' ? 'pa' : 'pm', v: -2, t: 1, src: u }, 1); return 0; }
    let b = w.buffs.find(b => b.s === 'est' && b.id === id); const mio = this.cur === w, max = o.max || E.max;
    if (!b) { b = { s: 'est', id, n: E.n, k: 0, t: 0, v: E.v || 0, e: o.e || (E.dot === '*' ? u.el : E.dot), src: u }; w.buffs.push(b); }
    const n = Math.min(max, b.k + k) - b.k; b.k = Math.max(b.k, b.k + n); b.t = Math.max(b.t, (t || E.t) + (mio && !E.malo ? 1 : 0));
    if (E.dot) { const v = o.v || this.calc(u, { k: 'dot', e: b.e, p: o.p || E.p }, w); if (v >= b.v) { b.v = v; b.src = u; } }
    else if (E.hot) { const v = o.v || (o.p || E.p) * u.du * this.sana(u); if (v >= b.v) { b.v = v; b.src = u; } }
    else { b.src = u; if (o.v) b.v = o.v; }
    if (mio && E.mod && n > 0) { if (E.mod.pa) w.pa = Math.max(0, w.pa + E.mod.pa * n); if (E.mod.pm) w.pm = Math.max(0, w.pm + E.mod.pm * n); }
    this.ev.push({ t: 'est', u: w, id, k: b.k, n: Math.max(0, n) }); return b.k;
  }
  quita(w, id, k = 99) { // devuelve cuántas acumulaciones quitó
    const b = w.buffs.find(b => b.s === 'est' && b.id === id); if (!b) return 0; const n = Math.min(k, b.k); b.k -= n; if (b.k <= 0) w.buffs = w.buffs.filter(q => q !== b); this.ev.push({ t: 'est', u: w, id, k: b.k, n: -n }); return n;
  }
  limpia(w, n = 1) { let q = 0; for (const b of w.buffs.slice()) if (q < n && ((b.s === 'est' && EST[b.id].malo) || b.s === 'dot' || (b.s !== 'est' && b.s !== 'sh' && b.v < 0))) { w.buffs = w.buffs.filter(a => a !== b); q++; } if (q) this.ev.push({ t: 'txt', u: w, s: 'Purificado', c: '#bff5ff' }); return q; }
  zona(u, z) { this.zones.push({ ...z, owner: u, e: (z.fx.find(q => q.e) || {}).e || (z.fx.some(q => q.k === 'heal') ? 'vida' : null) }); this.ev.push({ t: 'zone' }); }
  detona(z, m = 1) { // hace estallar una zona: aplica ya sus efectos, multiplicados, a todos los que alcanza. Devuelve a cuántos enemigos dio
    const l = this.units.filter(w => !w.dead && Math.abs(z.x - w.x) + Math.abs(z.y - w.y) <= z.n); this.ev.push({ t: 'boom', x: z.x, y: z.y, n: z.n, e: z.e });
    this.effects(z.owner, z.fx.map(f => f.p ? { ...f, p: f.p * m } : f), l, { ...z, zona: 1 }, false); return l.filter(w => w.side !== z.owner.side).length;
  }
  otroTurno(w) { if (!w.dead && !this.cola.includes(w)) { this.cola.push(w); this.texto(w, '¡Otro turno!', '#cfa4ff'); } }          // w juega otra vez en cuanto acabe el turno actual
  caidos(u) { return this.units.filter(w => w.dead && w.side === u.side && w.hero && w !== u); }                                // compañeros héroes que han caído
  revive(u, w, pct) { // levanta a un compañero caído junto a u con un % de su vida
    const c = [...bfs(u, (x, y) => this.solid(x, y), 4).values()].find(c => c.d && !this.at(c.x, c.y)); if (!w.dead || !c) return false;
    w.dead = false; w.x = c.x; w.y = c.y; w.hp = Math.round(w.mhp * pct / 100); w.buffs = []; w.cds = {}; this.ev.push({ t: 'revive', u: w }); return true;
  }
  salta(u, x, y) { if (this.solid(x, y) || this.at(x, y)) return false; const from = { x: u.x, y: u.y }; u.x = x; u.y = y; this.ev.push({ t: 'tp', u, from }); this.traps(u); return true; }
  addBuff(w, b, show) {
    if (this.cur === w && b.v > 0 && b.s !== 'dot') b.t++;
    // si es su turno, los PA y PM ganados se usan ya; los perdidos también
    if (this.cur === w && b.s === 'pa') w.pa = Math.max(0, w.pa + b.v);
    if (this.cur === w && b.s === 'pm') w.pm = Math.max(0, w.pm + b.v);
    w.buffs.push(b); if (show) this.ev.push({ t: 'buff', u: w, b });
  }
  shield(w, v, t, src) { if (src) v *= (1 + this.brio(src) / 100) * this.kc * src.esc * (1 + (this.sum(src, 'esc') + this.num(src, 'escudo', { w })) / 100); v = Math.round(v); if (v < 1 || w.dead) return 0; w.buffs.push({ s: 'sh', v, t: t + (this.cur === w ? 1 : 0), src }); this.ev.push({ t: 'shield', u: w, v }); return v; }
  heal(w, v, src, o = {}) { // devuelve lo que curó de verdad
    if (w.dead) return 0; if (src && !o.ls) v *= (1 + this.brio(src) / 100) * this.kc * src.cur * (1 + (this.sum(src, 'cur') + this.num(src, 'cura', { ...o.c, w, o })) / 100);
    v = Math.round(v * Math.max(.1, 1 + this.sum(w, 'recu') / 100) * Math.max(.2, 1 - .06 * this.fatiga)); const r = Math.min(w.mhp - w.hp, v);
    if (r > 0) { w.hp += r; this.ev.push({ t: 'heal', u: w, v: r, hp: w.hp, crit: o.crit }); if (src) (src.owner || src).log.cura += r; }
    if (src && !src.dead && !o.sec && !o.ls) this.run(src, 'curado', { ...o.c, w, v: r, sobra: v - r, hot: o.hot });
    return r;
  }
  // Aplica un daño ya calculado y devuelve la vida perdida. o.sec = secundario (veneno, reflejo, talento): no dispara más ganchos de golpe.
  hurt(w, d, e, src, crit, o = {}) {
    if (w.dead || this.over) return 0; const otro = src && src !== w;
    if (!o.sec && otro) { const ev = Math.min(65, this.sum(w, 'eva') + this.num(w, 'esquiva', { src, e })); if (ev > 0 && this.rnd() * 100 < ev) { this.ev.push({ t: 'miss', u: w }); this.run(w, 'esquivo', { src, e }); return 0; } }
    d = Math.max(1, Math.round(d));
    const g = !o.sec && w.buffs.find(b => b.s === 'est' && b.id === 'protegido'); if (g && g.src && g.src !== w && !g.src.dead) { const r = Math.round(d * g.v / 100); if (r > 0) { d -= r; this.hurt(g.src, r, e, src, 0, { sec: 1, desvio: 1 }); if (this.over) return 0; } }
    const full = d; for (const b of w.buffs) if (b.s === 'sh' && d > 0) { const a = Math.min(b.v, d); b.v -= a; d -= a; if (b.src) (b.src.owner || b.src).log.escudo += a; }
    w.buffs = w.buffs.filter(b => b.s !== 'sh' || b.v > 0);
    const abs = full - d; d = Math.min(d, w.hp); w.hp -= d; w.log.recibido += d + abs; if (otro) (src.owner || src).log.dano += d + abs;
    this.ev.push({ t: 'dmg', u: w, v: d, abs, e, crit, hp: w.hp, sec: o.sec, dot: o.dot });
    if (w.hp <= 0) for (const h of [...(w.hk.salva || []).map(h => () => h(this, w, { src })), ...w.buffs.filter(b => b.s === 'est' && EST[b.id].salva).map(b => () => EST[b.id].salva(this, w, { src }, b))]) if (w.hp <= 0) h();
    if (w.hp <= 0) this.kill(w, src);
    if (this.over) return d;
    if (!o.sec) {
      const c = { ...o.c, w, src, d, abs, e, crit, fx: o.fx };
      if (otro && !src.dead) this.run(src, 'golpe', c);
      if (otro && !src.dead && !this.over) this.reacciona(src, w, e);
      if (!w.dead) { this.run(w, 'herido', c); const es = this.sum(w, 'esp'); if (es > 0 && otro && !src.dead && !w.dead) this.hurt(src, (d + abs) * es / 100, e, w, 0, { sec: 1, espinas: 1 }); }
      for (const a of this.units) if (a !== w && !a.dead && a.side === w.side && a.hk.aliado) this.run(a, 'aliado', c);
    }
    return d;
  }
  kill(w, src) {
    w.dead = true; w.hp = 0; this.ev.push({ t: 'die', u: w }); this.zones = this.zones.filter(z => z.owner !== w); this.run(w, 'cae', { src });
    for (const q of this.units) if (q.owner === w && !q.dead) this.kill(q);
    if (this.over) return;
    if (w.clave && (!w.side || !this.units.some(q => q.clave && q.side && !q.dead))) return this.termina(!!w.side);
    for (const s of [0, 1]) if (!this.units.some(q => q.side === s && !q.dead && !q.owner && !q.aliado)) { if (s && this.meta && this.oleada()) continue; return this.termina(s === 1); }
    if (src && !src.dead && src.side !== w.side) { (src.owner || src).log.mata++; this.run(src, 'mata', { w }); }
  }
  termina(win) { if (this.over) return; this.over = { win }; this.ev.push({ t: 'end', win }); }

  // ---- Combates con objetivo (historia.js) ----
  // meta: { n: rondas que hay que aguantar, olas: grupos que van llegando, uno por ronda }. Una unidad «clave» decide: si cae la del jugador, se pierde; si caen todas las rivales, se gana.
  // Quien va con el grupo sin ser un héroe es un «aliado»: juega solo y no basta para seguir en pie. Las zonas «pista» se recogen al pisarlas; con la última se gana
  nuevaRonda() { if (this.meta.n && this.round > this.meta.n) { this.termina(true); return true; } this.oleada(); return false; }
  oleada() { const l = this.meta.olas || []; while (l.length) if (l.shift().filter(w => this.entra(w)).length) return true; return false; }
  entra(w) { // alguien se suma a media pelea, por la zona de salida de su bando
    const l = this.starts[w.side].filter(c => !this.at(c.x, c.y)); if (!l.length) return false; const c = l[this.rnd() * l.length | 0]; Object.assign(w, { x: c.x, y: c.y, pa: w.mpa, pm: w.mpm }); this.units.push(w); this.order.push(w); this.ev.push({ t: 'summon', u: w }); this.run(w, 'inicio'); return true;
  }
  shove(u, w, n, pull, o = {}) {
    if ((w.mpm === 0 && w.owner) || this.sum(w, 'firme')) return;
    const src = !pull && o.n && !o.line ? (o.x === w.x && o.y === w.y ? u : o) : u;
    let dx = w.x - src.x, dy = w.y - src.y; if (Math.abs(dx) >= Math.abs(dy)) { dx = Math.sign(dx); dy = 0; } else { dy = Math.sign(dy); dx = 0; }
    if (pull) { dx = -dx; dy = -dy; }
    const from = { x: w.x, y: w.y }; let i = 0;
    for (; i < n; i++) { const x = w.x + dx, y = w.y + dy; if (this.solid(x, y) || this.at(x, y)) break; w.x = x; w.y = y; if (this.zones.some(z => this.inTrap(z, w))) { i = n; break; } }
    if (w.x !== from.x || w.y !== from.y) this.ev.push({ t: 'push', u: w, from });
    const choque = !pull && i < n ? n - i : 0; if (choque) this.hurt(w, choque * .6 * u.du * this.best(u) * u.dan * this.kd, 't', u, 0, { sec: 1 });
    if (!w.dead) this.traps(w);
    if (!w.dead && !this.over) this.run(u, 'empujon', { w, choque, pull });
  }
  summon(u, f, o) {
    let w;
    if (f.mob) { const [r] = u.mob.split('_'); w = mobUnit(+r, f.id, u.lvl); w.hp = w.mhp = Math.round(w.mhp * .5); w.du *= .6; w.s = .85; }
    else {
      const d = SUMMONS[f.id], m = f.m || 1, hp = Math.round(u.mhp * d.hp * m); // m: lo que ha subido el poder que lo llama
      w = mkUnit({ name: d.n, art: d.art, c: d.c, hp, mhp: hp, mpa: d.pa, mpm: d.pm, du: u.du * this.best(u) * d.du * m, spells: d.sp, lvl: u.lvl, st: { fue: 0, int: 0, sue: 0, agi: Math.round(u.lvl * 1.5) }, s: (d.s || 1) * .9, el: u.el, ame: d.ame || 1, pla: d.pla || 0, hk: ganchos(d.pas ? [d.pas] : []) });
      w.sum = f.id; w.look = d.look; if (d.vida) w.vida = d.vida;
    }
    w.owner = u; w.side = u.side; w.x = o.x; w.y = o.y; w.pa = w.mpa; w.pm = w.mpm;
    const k = this.order.indexOf(u) + 1; this.units.push(w); this.order.splice(k, 0, w); if (k <= this.i) this.i++; // quien aparece en el turno de otro no se lo quita
    this.ev.push({ t: 'summon', u: w }); this.run(u, 'invoca', { w }); return w;
  }

  // ---- Vista previa para la interfaz: qué pasaría con cada objetivo ----
  preve(u, sp, x, y) {
    const k = new Set(areaCells(sp.a, x, y, u).map(c => K(c.x, c.y))), c = { u, sp, x, y, gastado: this.gasto(u, sp), n: sp.a ? sp.a[1] : 0 }, o = [], kb = 1 + this.compas(u, sp) / 100;
    const tp = sp.fx[0].k === 'tp', cerca = w => tp ? Math.abs(w.x - x) + Math.abs(w.y - y) <= c.n : k.has(K(w.x, w.y));
    for (const w of this.units) {
      if (w.dead) continue; const q = { w, min: 0, max: 0, cura: 0, escudo: 0, est: [] };
      for (const f of sp.fx) {
        if (!(f.self ? w === u : cerca(w) && (contra(f) ? w.side !== u.side : w.side === u.side))) continue;
        if (f.k === 'dmg') { const d = this.calc(u, f, w, c), v = f.w ?? .12; q.min += d * (1 - v); q.max += d * (1 + v); if (!q.reac) q.reac = this.reaccion(u, w, f.e === '*' ? u.el : f.e); }
        else if (f.k === 'heal') q.cura += kb * this.bruto(u, f, c.gastado) * this.kc * u.cur * (1 + (this.sum(u, 'cur') + this.num(u, 'cura', { ...c, w, o: {} })) / 100) * Math.max(.1, 1 + this.sum(w, 'recu') / 100);
        else if (f.k === 'shield') q.escudo += kb * this.bruto(u, f, c.gastado) * this.kc * u.esc * (1 + (this.sum(u, 'esc') + this.num(u, 'escudo', { w })) / 100);
        else if (f.k === 'est') q.est.push([f.id, f.n]);
      }
      if (q.max) { const sh = this.sum(w, 'sh'); q.mata = q.min - sh >= w.hp; q.puede = q.max - sh >= w.hp; }
      if (q.max || q.cura || q.escudo || q.est.length) o.push(q);
    }
    return o;
  }

  // ---- IA: la usan monstruos, invocaciones y el modo automático ----
  // Valor de un lanzamiento en puntos de vida. pw = lo que vale un punto de potencia.
  ojea(u) { // lo que no cambia de un lanzamiento a otro
    const mejor = this.best(u), pw = u.du * mejor, R = u.hero && CLS[u.cls].rec, foes = this.units.filter(w => !w.dead && w.side !== u.side); return { mejor, pw, rv: R ? (R.val ?? .4) * pw : 0, foes, near: Math.min(...foes.map(w => dist(u, w))) };
  }
  value(u, sp, x, y, from, ve = this.ojea(u), hit = sp.a ? this.units.filter(w => !w.dead && enArea(sp.a, x, y, from, w)) : this.units.filter(w => !w.dead && w.x === x && w.y === y)) {
    const { mejor, pw, rv, foes, near } = ve, gastado = this.gasto(u, sp), c = { u, sp, x, y, from, hit, gastado, n: sp.a ? sp.a[1] : 0, ia: 1 }, kb = 1 + this.compas(u, sp) / 100, yaR = new Set();
    let v = Math.min(sp.gana || 0, u.recMax - u.rec) * rv - gastado * rv * (u.rec >= u.recMax ? .3 : u.rec > u.recMax * .7 ? .7 : 1); // con el recurso lleno, guardarlo es tirarlo
    if (sp.val) v += (typeof sp.val === 'function' ? sp.val(this, u, c) : sp.val) * pw;
    const sn = u.rol === 'sanador' ? 1.35 : 1, imp = w => (w.owner ? .7 : 1) * (u.hero ? 1 : w.ame * (1 + this.sum(w, 'ame') / 100));  // los monstruos van a por quien más amenaza
    const uno = (f, w, n) => {
      if (f.k === 'dmg') { const d = this.calc(u, f, w, c), q = d >= w.hp; let r = Math.min(d, w.hp) * (1 + .6 * (1 - w.hp / w.mhp)) * imp(w) + (q ? u.du * 3 * (w.owner ? .5 : 1) * mejor : 0); if (f.ls) r += Math.min(d * f.ls, u.mhp - u.hp) * .7; if (!yaR.has(w)) { yaR.add(w); r += Math.min(w.hp, this.valeGolpe(u, w, f.e === '*' ? u.el : f.e, ve) * pw * kb) * imp(w); } return w.presa ? r + w.presa * pw * Math.min(1, d / w.hp) : w.boss ? r + this.num(w, 'valora', { ...c, e: f.e === '*' ? u.el : f.e }) * pw : r; }
      if (f.k === 'dot') return w.buffs.some(b => b.s === 'dot' && b.src === u) ? 0 : Math.min(w.hp, this.calc(u, f, w, c) * f.t) * .75;
      if (f.k === 'est') {
        const E = EST[f.id], h = this.est(w, f.id), m = Math.min(f.n, (f.max || E.max) - h); if (f.id === 'provocado') return h || dist(u, w) > 6 ? 0 : (E.val * pw) * (u.rol === 'tanque' ? 1.3 : .5);
        if (E.dot) return Math.min(w.hp, this.calc(u, { k: 'dot', e: E.dot === '*' ? u.el : E.dot, p: f.p || E.p }, w) * Math.max(m, .3) * (f.t || E.t)) * .7;
        if (E.hot) return near > 9 && w.hp === w.mhp ? 0 : (f.p || E.p) * m * (f.t || E.t) * pw * u.cur * sn * (w.hp < w.mhp * .6 ? 1 : w.hp < w.mhp * .85 ? .75 : .25) * (w.owner ? .4 : 1);
        return (E.malo || near < 9 ? 1 : 0) * Math.max(0, m) * (E.val ?? .35) * pw * (w.owner ? .5 : 1);
      }
      if (f.k === 'heal') { const m = w.mhp - w.hp, q = w.hp / w.mhp; if (m < w.mhp * .15) return 0; return Math.min(m, this.bruto(u, f, gastado) * u.cur * kb) * sn * (w.owner ? .4 : q < .35 ? 2 : q < .6 ? 1.4 : 1); }
      if (f.k === 'shield') return near < 9 && !w.buffs.some(b => b.s === 'sh' && b.v > w.mhp * .06) ? this.bruto(u, f, gastado) * u.esc * kb * .7 * (w.owner ? .3 : w.rol === 'tanque' ? 1.25 : 1) : 0;
      if (f.k === 'buff') return near < 9 && !w.buffs.some(b => b.s === f.s && b.v === f.v && b.src === u) ? pw * ({ dp: Math.abs(f.v) * .07, pa: 3 * f.v, pm: f.v, res: f.v * .06, crit: f.v * .06, ran: .5, inv: 1.5, eva: f.v * .06, esp: f.v * .04, cur: f.v * .04, robo: f.v * .05, vul: f.v * .08, firme: .5 }[f.s] || 1) * (w.owner ? .4 : 1) * (f.t > 1 ? 1 : .7) : 0;
      if (f.k === 'rpa') return this.sum(w, 'temple') ? 0 : Math.max(0, f.n + Math.min(0, this.sum(w, 'pa') + 3)) * w.du * .35 * this.best(w);
      if (f.k === 'rpm') return this.sum(w, 'pm') < 0 ? 0 : f.n * pw * .15;
      if (f.k === 'pull') return dist(u, w) > 2 ? pw * .6 : 0;
      if (f.k === 'push') { // chocar duele, y quien pelea de lejos agradece el sitio
        let dx = w.x - from.x, dy = w.y - from.y, i = 0; if (Math.abs(dx) >= Math.abs(dy)) { dx = Math.sign(dx); dy = 0; } else { dy = Math.sign(dy); dx = 0; }
        while (i < f.n && !this.solid(w.x + dx * (i + 1), w.y + dy * (i + 1)) && !this.at(w.x + dx * (i + 1), w.y + dy * (i + 1))) i++;
        return this.sum(w, 'firme') ? 0 : pw * ((f.n - i) * .6 * u.dan + (u.hero && u.rol !== 'tanque' && i > 1 && dist(from, w) < 3 && u.spells.some(s => s.r[1] > 4 && s.fx.some(q => q.k === 'dmg')) ? 1.1 : 0));
      }
      if (f.k === 'swap') return w === u || !u.hero ? 0 : pw * 1.7 * (this.apuro(w, w) + this.apuro(u, u) - this.apuro(w, u) - this.apuro(u, w)); // cambiar de sitio con un compañero vale el apuro que le quita
      if (f.k === 'cost') return u.hp < u.mhp * .35 ? -1e9 : 0;
      if (f.k === 'quita') return f.id === 'malos' ? Math.min(f.n, w.buffs.filter(b => b.s === 'est' && EST[b.id].malo).length) * pw * .6 : 0;
      if (f.k === 'fn') { const p = typeof f.val === 'function' ? f.val(this, u, w, c) : f.val || 0; return f.pega && p > 0 ? uno({ k: 'dmg', e: '*', p }, w) : p * pw; } // pega: su valor es un golpe, y cuentan la resistencia del objetivo y si lo remata
      return 0;
    };
    for (const f of sp.fx) {
      if (f.k === 'tp') { if (u.hero) { const d = Math.min(...foes.map(w => Math.abs(w.x - x) + Math.abs(w.y - y))); v += pw * (this.peleaLejos(u) ? near < 3 && d > near + 1 ? 1.5 + .9 * this.apuro(u, u) : 0 : near > 1 + u.pm && d < 2 ? 1.6 : 0); } }
      else if (f.k === 'sum') v += near < 12 ? pw * (sp.vinv || 5) : 0;
      else if (f.k === 'zone') { const en = w => Math.abs(w.x - x) + Math.abs(w.y - y) <= f.n; for (const q of f.fx) for (const w of this.units) if (!w.dead && (contra(q) ? w.side !== u.side : w.side === u.side)) v += (f.z === 'trap' ? (en(w) || near < 5 ? .8 / foes.length : 0) : en(w) ? .85 : .04) * uno(q, w); }
      else if (f.k === 'fn' && !f.self && !f.foe && !f.ally) v += (typeof f.val === 'function' ? f.val(this, u, null, c) : f.val || 0) * pw;
      else for (const w of f.self ? [u] : hit) if (f.self || (contra(f) ? w.side !== u.side : w.side === u.side)) v += uno(f, w);
    }
    return v;
  }
  apuro(w, c) { let n = 0; for (const q of this.units) if (!q.dead && q.side !== w.side && dist(q, c) <= 1) n++; return Math.min(3, n) * (w.owner ? .2 : w.rol === 'tanque' ? .25 : 1) * (w.hp < w.mhp * .5 ? 1.5 : 1); } // lo mal que lo pasaría w en la casilla c, con los enemigos que tendría pegados
  rivalesDe(u) { // a quién puede ir a buscar: ni a los invisibles ni, si lo han provocado, a otro que no sea quien lo provocó
    const l = this.units.filter(w => !w.dead && w.side !== u.side && !this.sum(w, 'inv')), pr = u.buffs.find(b => b.s === 'est' && b.id === 'provocado'); return pr && pr.src && l.includes(pr.src) ? [pr.src] : l;
  }
  esperaA(u) { // el tanque al que hay que esperar: mientras no haya entrado, nadie se adelanta
    const t = u.hero && u.rol !== 'tanque' && this.units.find(w => !w.dead && w.side === u.side && w !== u && w.rol === 'tanque'); return t || null;
  }
  sitio(u) { // lo que cuesta estar en una casilla: zonas malas, y lo que exige el jefe (jefes.js) o el objetivo del combate
    return { mala: c => this.zones.some(z => z.z === 'glyph' && z.owner.side !== u.side && Math.abs(z.x - c.x) + Math.abs(z.y - c.y) <= z.n) ? 3 : 0,
      pide: this.jefe && !this.jefe.dead && u.side !== this.jefe.side ? c => molestia(this, u, c) : this.meta && !u.side && !u.owner ? c => this.zones.reduce((a, z) => z.z === 'pista' ? Math.min(a, dist(z, c) || -4) : a, 9) * 1.4 : () => 0 };
  }
  peleaLejos(u) { // ¿de lejos o cuerpo a cuerpo?
    if (u.lejos === undefined) { let a = 0, b = 0; for (const s of u.spells) for (const f of s.fx) if (f.k === 'dmg') if (s.r[1] > 3) a += f.p / s.ap; else b += f.p / s.ap; u.lejos = a > b && u.rol !== 'tanque'; } return u.lejos;
  }
  // Las n mejores jugadas que u puede hacer ya, cada una con un hechizo distinto y, si hace falta, el paso previo: { sp, x, y, move, v: lo que vale, t: lo que rinde por PA }
  jugadas(u, n = 1, de = u.spells, vale) { // de: entre qué hechizos; vale(o): si se pide, solo las que lo cumplan
    const foes = this.rivalesDe(u), pals = this.units.filter(w => !w.dead && w.side === u.side); if (!foes.length || this.over || u.dead) return []; let opts = [];
    const reach = [...this.reach(u).values()], ve = this.ojea(u), vistas = new Map(), corros = new Map(), vivos = this.units.filter(w => !w.dead);
    const vision = (q, x, y) => { const k = K(q.x, q.y) * 40000 + K(x, y); let r = vistas.get(k); if (r === undefined) { const ox = u.x, oy = u.y; u.x = q.x; u.y = q.y; r = this.los(q, { x, y }); u.x = ox; u.y = oy; vistas.set(k, r); } return r; };
    const corro = a => { // desde dónde se alcanza a quién con un hechizo centrado en uno mismo. Dos casillas que alcanzan a los mismos valen lo mismo: van juntas, con la más cercana delante
      const id = a[0] + a[1]; let l = corros.get(id); if (!l) { const g = new Map(); l = []; for (const q of reach) { const hit = []; let k = 0; vivos.forEach((w, i) => { if (enArea(a, q.x, q.y, q, w)) { hit.push(w); k += 2 ** i; } }); /* por puesto en la lista: el id de una unidad cambia de un aparato a otro */ l.push({ q, hit, otra: g.has(k) }); g.set(k, 1); } corros.set(id, l); } return l;
    };
    for (const sp of de) {
      const of = sp.fx.some(f => contra(f) || (f.k === 'zone' && f.fx.some(contra)));
      if (!this.usable(u, sp)) continue;
      const ap = PESO_PA[Math.max(0, this.ap(u, sp))]; let cs;
      if (sp.a && sp.a[0] === 'l') {
        for (const q of reach) for (const [dx, dy] of DIRS) { const c = { x: q.x + dx * sp.r[0], y: q.y + dy * sp.r[0] }; if (!foes.some(w => (w.x - q.x) * dy === (w.y - q.y) * dx && (w.x - q.x) * dx + (w.y - q.y) * dy > 0 && dist(w, q) < sp.r[0] + sp.a[1]) || !this.canCast(u, sp, c.x, c.y, q, vision)) continue; const v = this.value(u, sp, c.x, c.y, q, ve); if (v > 0) opts.push({ sp, c, from: q, v: v / ap, w: v }); }
        continue;
      }
      if (sp.r[1] === 0) cs = [null];
      else if (sp.fx[0].k === 'tp') {
        cs = foes.flatMap(w => DIRS.map(d => ({ x: w.x + d[0], y: w.y + d[1] })));
        if (u.hero && ve.near < 3 && this.peleaLejos(u)) cs = cs.concat(CELLS.filter(c => dist(c, u) <= this.range(u, sp) && !this.solid(c.x, c.y) && !this.at(c.x, c.y)).map(c => [Math.min(...foes.map(w => dist(c, w))), c]).filter(q => q[0] > ve.near + 1).sort((a, b) => b[0] - a[0]).slice(0, 4).map(q => q[1])); // quien pelea de lejos también salta para quitarse de encima a alguien
      }
      else if (sp.fx[0].k === 'swap') { if (!u.hero) continue; cs = pals.filter(w => w !== u && w.mpm); }
      else if (sp.fx[0].k === 'sum') cs = DIRS.map(d => ({ x: u.x + d[0], y: u.y + d[1] }));
      else if (sp.fx[0].k === 'zone' && sp.free) cs = foes.flatMap(w => DIRS.map(d => ({ x: w.x + d[0] * 2, y: w.y + d[1] * 2 })));
      else cs = of ? (sp.fx.some(f => !contra(f) && !f.self && /heal|shield|buff|est/.test(f.k)) ? foes.concat(pals) : foes) : pals;
      for (const c of cs) {
        if (c) { const yo = c.x === u.x && c.y === u.y; if (!inGrid(c.x, c.y) || yo && sp.r[0]) continue; const v = this.value(u, sp, c.x, c.y, u, ve); if (v > 0) opts.push({ sp, c, from: yo ? c : null, v: v / ap, w: v }); } // lo que se lanza a sí mismo, sin moverse antes: su casilla se quedaría vacía
        else { // centrado en uno mismo: probar varias casillas
          const area = sp.a && (of || sp.fx.some(f => f.k === 'heal'));
          const igual = area && !sp.fx.some(f => f.k === 'zone' || f.k === 'push');
          for (const { q, hit, otra } of area ? corro(sp.a) : [{ q: u, hit: vivos.filter(w => enArea(sp.a, u.x, u.y, u, w)) }]) { if (igual && otra) continue; const v = this.value(u, sp, q.x, q.y, q, ve, hit); if (v > 0) opts.push({ sp, c: q, from: q, v: v / ap, w: v }); }
        }
      }
    }
    if (vale) opts = opts.filter(vale); const far = this.peleaLejos(u); if (u.hero && far && !foes.some(w => dist(u, w) < 2)) for (const o of opts) if (o.sp.r[1] === 1 && foes.some(w => w.x === o.c.x && w.y === o.c.y)) o.v *= .55; // quien pelea de lejos no se mete entre los enemigos solo por dar un golpe
    opts.sort((a, b) => b.v - a.v);
    const nearF = c => Math.min(...foes.map(w => dist(c, w))), { mala, pide } = this.sitio(u), tq = this.esperaA(u), espera = tq && nearF(tq) > 2 && nearF(u) > 4, l = [], ya = new Set();
    for (let i = 0; i < opts.length && i < 40 + (n - 1) * 20 && l.length < n; i++) {
      const o = opts[i]; if (ya.has(o.sp.n)) continue;
      if (espera && (o.sp.salta || o.sp.fx[0].k === 'tp')) continue; // ni salta en medio antes que el tanque
      let ok = [];
      if (o.from) ok = [reach.find(q => q.x === o.from.x && q.y === o.from.y) || reach[0]];
      else for (const q of reach) if (this.canCast(u, o.sp, o.c.x, o.c.y, q, vision)) ok.push(q);
      if (!ok.length) continue;
      const w = this.at(o.c.x, o.c.y), cara = w && w.mira && w.side !== u.side ? c => this.lado(w, c) * 4 : () => 0; // a quien lleva coraza, mejor por la espalda
      const s = c => c.d + mala(c) + Math.max(0, pide(c)) + cara(c) - (far ? nearF(c) * .8 : 0), q = ok.reduce((a, b) => s(b) < s(a) ? b : a);
      if (q.d && espera && nearF(q) < nearF(tq)) continue;
      ya.add(o.sp.n); l.push({ sp: o.sp, x: o.c.x, y: o.c.y, move: q.d ? pathTo(q) : null, v: o.w, t: o.v });
    }
    return l;
  }
  coloca(u) { // último movimiento del turno, cuando ya no hay nada que lanzar
    const foes = this.rivalesDe(u); if (u.aim || u.pm < 1 || !foes.length || this.over) return null;
    u.aim = 1; const reach = [...this.reach(u).values()], far = this.peleaLejos(u), nearF = c => Math.min(...foes.map(w => dist(c, w))), { mala, pide } = this.sitio(u), tq = this.esperaA(u);
    let goal, rmax = 1; for (const sp of u.spells) if (sp.fx.some(f => f.k === 'dmg')) rmax = Math.max(rmax, this.range(u, sp));
    if (far && nearF(u) <= rmax) { const s = c => Math.min(nearF(c), rmax) * 3 - c.d * .1 - mala(c) * 2 - pide(c) * 3; goal = reach.reduce((a, b) => s(b) > s(a) ? b : a); }
    else {
      // va a por el enemigo más cercano; si no hay camino hasta él (algo tapa el paso), a por el más cercano de los que sí lo tienen
      const desde = w => bfs(w, (x, y) => this.solid(x, y) || (this.at(x, y) && this.at(x, y) !== u)), cerca = [...foes].sort((a, b) => dist(u, a) - dist(u, b)), yo = K(u.x, u.y); let f = cerca[0], back = desde(f);
      if (!back.has(yo)) for (const w of cerca.slice(1)) { const b = desde(w); if (b.has(yo)) { f = w; back = b; break; } }
      // si hay un tanque en pie y aún no ha podido atacar, espera a su lado en vez de adelantarse
      const dt = tq && !u.hechos.length ? Math.min(...foes.map(w => dist(tq, w))) + 1 : 0;
      const s = c => { const b = back.get(K(c.x, c.y)); return Math.max(dt, b ? b.d : 60 + dist(c, f)) + mala(c) * .5 + pide(c) + (dt ? c.d * .01 : 0); };
      goal = reach.reduce((a, b) => s(b) < s(a) ? b : a);
    }
    return goal && goal.d ? { move: pathTo(goal) } : null;
  }
  // ---- Planificar: un héroe que juega solo ensaya el turno entero en una copia del combate antes de decidir ----
  copia() { // copia para ensayar: comparte lo que no cambia (mapa, hechizos, ganchos) y tiene su propio azar, siempre igual, para que todos los aparatos decidan lo mismo
    const f = Object.create(Object.getPrototypeOf(this)), m = new Map(); for (const k of Object.keys(this)) if (typeof this[k] !== 'function') f[k] = this[k];
    const de = q => m.get(q) || q, val = q => q && typeof q === 'object' ? m.has(q) ? m.get(q) : Array.isArray(q) ? q.map(val) : q instanceof Set ? new Set([...q].map(val)) : q instanceof Map ? new Map([...q].map(([a, b]) => [de(a), val(b)])) : Object.getPrototypeOf(q) === Object.prototype ? Object.fromEntries(Object.entries(q).map(([a, b]) => [a, val(b)])) : q : q;
    for (const u of this.units) m.set(u, { ...u, log: { ...u.log }, cds: { ...u.cds }, uses: { ...u.uses }, usado: { ...u.usado }, hechos: u.hechos.slice(), racha: u.racha.slice() });
    for (const w of m.values()) { w.buffs = w.buffs.map(b => b.src ? { ...b, src: de(b.src) } : { ...b }); w.mem = val(w.mem); if (w.owner) w.owner = de(w.owner); if (w.mira) w.mira = { ...w.mira }; }
    f.units = this.units.map(de); f.order = this.order.map(de); f.cola = this.cola.map(de); f.extra = this.extra && de(this.extra); f.jefe = this.jefe && de(this.jefe); f.zones = this.zones.map(z => ({ ...z, owner: de(z.owner) }));
    if (this.meta) f.meta = { ...this.meta, olas: this.meta.olas && this.meta.olas.map(l => l.map(q => ({ ...q, buffs: q.buffs.slice() }))) }; f.hitos = {}; f.ev = []; f.rnd = () => .5; f.ensayo = 1; f.de = de; return f;
  }
  ensaya(u, o, guia) { // lo que vale empezar el turno por la jugada o y seguir después con lo que más rinda o, si hay guia, con los poderes en ese orden. Devuelve { v: lo que vale, l: [poder, su fuerza] }
    const f = this.copia(), w = f.de(u), l = [], gana = sp => { const h = u.usado && u.usado[sp.n]; return h === undefined ? 1.12 : this.round - h > 3 ? 1.1 : this.round - h > 1 ? 1.05 : 1; }; let v = 0; // gana: a igualdad, mejor lo que hace más que no usa
    for (let n = 0; o && n < 9; n++) {
      v += o.v * gana(o.sp) * (1 - .22 * Math.min(4, w.uses[o.sp.n] || 0)); l.push([o.sp.n, o.sp.fx.some(q => q.p && q.k !== 'dot') ? o.v / (1 + f.compas(w, o.sp) / 100) : 0]);
      if (o.move) f.move(w, o.move); if (f.over || w.dead || f.cur !== w) break; if (!f.cast(w, o.sp, o.x, o.y).length || f.over || w.dead) break; const js = f.jugadas(w, guia ? 14 : 1); o = guia && guia[n + 1] && js.find(q => q.sp.n === guia[n + 1]) || js[0];
    }
    return { v, l };
  }
  planea(u, l) { // de entre las jugadas posibles, la que abre el mejor turno
    const id = UID; let m = null, b = { v: -1, l: [] };
    for (const o of l) { const q = this.ensaya(u, o); if (q.v > b.v) { b = q; m = o; } }
    if (u.hero && b.l.length > 1) { // y los mismos poderes con lo flojo delante y lo fuerte al final, que es cuando el ritmo aprieta
      const g = b.l.map((q, i) => [...q, i]).sort((p, q) => p[1] - q[1] || p[2] - q[2]).map(q => q[0]), o = g[0] !== m.sp.n && (l.find(q => q.sp.n === g[0]) || this.jugadas(u, 14).find(q => q.sp.n === g[0])); if (o && this.ensaya(u, o, g).v > b.v) m = o;
    }
    UID = id; return m;
  }
  ai(u) { // lo que hace ahora quien juega solo
    const p = this.plan; this.plan = null; if (p && p.u === u && this.usable(u, p.sp) && this.canCast(u, p.sp, p.x, p.y)) return p; // ya se ha colocado: a lanzar
    const l = this.jugadas(u, u.hero ? u.hechos.length ? 4 : 6 : 1).filter((o, i, l) => !i || o.t > l[0].t * .4); if (!l.length) return this.coloca(u); // al abrir el turno mira más opciones; luego basta con las mejores
    const o = l.length > 1 ? this.planea(u, l) : l[0]; if (!o.move) return o; this.plan = { u, sp: o.sp, x: o.x, y: o.y }; return { move: o.move };
  }
  auto(u) { // un paso de IA: eventos, o null si acaba el turno
    const a = this.ai(u); if (!a) return null;
    const e = a.move ? this.move(u, a.move) : this.cast(u, a.sp, a.x, a.y);
    return e.length ? e : null;
  }
}

// Valores de un combate normal, a mano también para quien solo quiere las cuentas (las fichas de hechizos). En un duelo entre personas (vivo.js) el cansancio llega antes y se pega y se cura algo menos (kd, kc); primero dice quién empieza si empatan a iniciativa.
Object.assign(Fight.prototype, { desde: 20, final: CANSANCIO, duelo: 0, primero: 0, kd: 1, kc: 1 });

// ---- Recompensas ----
function fightXp(foes, lvl, sab) {
  let x = 0; for (const m of foes) if (!m.owner) { const d = lvl - m.lvl - 8; x += mobXp(m.lvl) * (m.boss ? 5 : 1) * (d > 0 ? Math.max(.08, 1 - d * .06) : 1); }
  return x * (1 + sab / 500);
}
function gainXp(h, x) {
  let up = 0; h.xp += Math.round(x);
  while (h.lvl < MAXLV && h.xp >= xpNeed(h.lvl) && up < 5) { h.xp -= xpNeed(h.lvl); h.lvl++; h.pts += 5; up++; }
  if (h.lvl < MAXLV) h.xp = Math.min(h.xp, xpNeed(h.lvl) - 1); else { if (h.xp > 0) ganaParagon(h, h.xp); h.xp = 0; } // desde el 200, la experiencia va a los niveles de Paragón
  return up;
}
function rollItem(lvl, rnd, minQ = 0) {
  let t = Math.max(0, Math.min(20, Math.floor(lvl / 10))); if (t && rnd() < .3) t--;
  const s = Object.keys(SLOTS)[rnd() * 8 | 0], e = 'tfavx'[rnd() * 5 | 0], r = rnd();
  return { t, s, e, q: Math.max(minQ, r < .04 ? 3 : r < .16 ? 2 : r < .5 ? 1 : 0) };
}
const repartoDe = h => { const e = sendaDe(h); return e && e.rep || { [ELS[(e ? e.el : CLS[h.cls].els[0])].st]: 3, vit: 1 }; };
function autoStats(h) { // reparto recomendado según la senda
  const r = Object.entries(repartoDe(h));
  while (h.pts > 0) { const l = r.filter(([k]) => (k === 'vit' || k === 'sab' ? 1 : statCost(h.base[k])) <= h.pts); if (!l.length) { h.base.vit += h.pts; h.pts = 0; break; } const [k] = l.reduce((a, b) => h.base[b[0]] / b[1] < h.base[a[0]] / a[1] ? b : a); h.pts -= k === 'vit' || k === 'sab' ? 1 : statCost(h.base[k]); h.base[k]++; }
}
const newHero = (name, cls, col, hair) => ({ name, cls, col, hair, lvl: 1, xp: 0, pts: 0, base: { vit: 0, sab: 0, fue: 0, int: 0, sue: 0, agi: 0 }, eq: {}, esp: 0, tal: [] });
