// Motor de combate: puro, sin interfaz. Cada acción devuelve una lista de eventos que la interfaz anima.
const GU = 9, GV = 28;                       // tablero rectangular en vista isométrica
const K = (x, y) => (x + 40) * 200 + (y + 40);
const inGrid = (x, y) => { const u = x - y, v = x + y; return u >= -GU && u <= GU && v >= 0 && v <= GV; };
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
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
function heroStats(h) {
  const s = { vit: 0, sab: 0, fue: 0, int: 0, sue: 0, agi: 0, pow: 0, fl: 0, crit: 5, res: 0, pa: 6 + (h.lvl >= 100 ? 1 : 0), pm: 3, ran: 0, ini: h.lvl };
  for (const k in h.base) s[k] += h.base[k];
  const cnt = {};
  const add = o => { for (const k in o) s[k] = (s[k] || 0) + o[k]; };
  for (const k in h.eq) if (h.eq[k]) { add(itemStats(h.eq[k])); cnt[h.eq[k].t] = (cnt[h.eq[k].t] || 0) + 1; }
  s.sets = [];
  for (const t in cnt) { const b = setBonus(+t, cnt[t]); if (b) { add(b); s.sets.push([+t, cnt[t], b]); } }
  if (h.cls === 'tahur') s.crit += 12;
  s.pa = Math.min(12, s.pa); s.pm = Math.min(6, s.pm); s.crit = Math.min(75, s.crit); s.res = Math.min(50, s.res);
  s.hp = Math.round(55 + 5.5 * (h.lvl - 1) + s.vit);
  s.ini += s.fue + s.int + s.sue + s.agi;
  return s;
}
const heroSpells = h => {
  const c = CLS[h.cls], l = c.sp.filter((_, i) => SPELL_LV[i] <= h.lvl);
  if (h.eq.arma) { const e = h.eq.arma.e; l.push(S('Golpe de arma', 4, [1, 1], [D(e === 'x' ? c.els[0] : e, 5)], { pt: 1, arma: 1 })); }
  return l;
};
let UID = 1;
const mkUnit = o => ({ id: UID++, x: 0, y: 0, st: { fue: 0, int: 0, sue: 0, agi: 0 }, pow: 0, fl: 0, crit: 5, ran: 0, res: { t: 0, f: 0, a: 0, v: 0 }, buffs: [], cds: {}, uses: {}, dead: false, ini: 0, s: 1, v: { x: -99, y: 0, hp: 1, a: 0, hit: 0, jump: 0 }, ...o });
function heroUnit(h) {
  const s = heroStats(h);
  return mkUnit({ name: h.name, hero: h, cls: h.cls, side: 0, lvl: h.lvl, hp: s.hp, mhp: s.hp, mpa: s.pa, mpm: s.pm, st: { fue: s.fue, int: s.int, sue: s.sue, agi: s.agi }, pow: s.pow, fl: s.fl, crit: s.crit, ran: s.ran, res: { t: s.res, f: s.res, a: s.res, v: s.res }, ini: s.ini, du: 2.4 + h.lvl * .048, spells: heroSpells(h) });
}
// Curvas pensadas a partir de lo que pega y aguanta un héroe equipado a su nivel.
const expDmg = l => (6 + l / 45) * (2.4 + .048 * l) * (1 + .05 * l);
const expHp = l => 58 + 5.5 * l + (l < 6 ? 0 : 5.2 * l);
const MOB_HP = 2.1, MOB_DU = 40;
const early = l => Math.min(1, .6 + l * .02);
function mobUnit(r, i, lvl) {
  const boss = i === 'b', R = REGIONS[r], m = boss ? R.b : R.m[i], el = boss ? m[4] : m[5];
  const o = boss ? { hp: 4.2, du: 1.15, pa: 8, pm: 4, agi: 1.5, res: 8 } : ROLES[m[4]];
  const hp = Math.round(expDmg(lvl) * MOB_HP * o.hp * early(lvl)), res = {};
  for (const e in ELS) res[e] = (o.res || 0) + (e === el ? 20 : e === ELS[el].op ? -20 : 0);
  return mkUnit({ name: m[0], mob: r + '_' + i, art: m[1], c: [m[2], m[3]], boss, side: 1, lvl, hp, mhp: hp, mpa: o.pa, mpm: o.pm, res, st: { fue: 0, int: 0, sue: 0, agi: Math.round(lvl * 1.5 * o.agi) }, crit: 5, ini: lvl * 3 + (o.agi * lvl | 0), du: expHp(lvl) / MOB_DU * o.du * early(lvl), spells: boss ? m[6] : o.sp(el), s: boss ? 1.6 : 1, mobflag: 1, role: boss ? 'boss' : m[4] });
}
function genGroup(r, lvlLo, lvlHi, nHero, rnd) {
  const mid = (lvlLo + lvlHi) / 2;
  let n = mid < 5 ? 1 + (rnd() < .4) : mid < 25 ? 1 + (rnd() * 2.4 | 0) : 2 + (rnd() * 2.3 | 0);
  if (nHero > 1) n = Math.min(8, Math.round(n * (1 + .75 * (nHero - 1))));
  return Array.from({ length: n }, () => ({ i: rnd() * 4 | 0, l: Math.max(1, Math.min(MAXLV, Math.round(lvlLo + rnd() * (lvlHi - lvlLo)))) }));
}

function bossGroup(r, n) {
  const l = regHi(r), b = mobUnit(r, 'b', l); b.hp = b.mhp = Math.round(b.mhp * (.62 + .5 * (n - 1)));
  return [b, ...Array.from({ length: n * 2 - 1 }, (_, i) => mobUnit(r, i % 4, l - 1))];
}

function areaCells(a, x, y, from) {
  const [t, n] = a || ['p', 0], o = [];
  if (t === 'p') return [{ x, y }];
  if (t === 'l') { let dx = Math.sign(x - from.x), dy = Math.sign(y - from.y); if (dx && dy) dy = 0; for (let i = 0; i < n; i++) if (inGrid(x + dx * i, y + dy * i)) o.push({ x: x + dx * i, y: y + dy * i }); return o; }
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.abs(i) + Math.abs(j) <= n && (t !== 'x' || !i || !j) && inGrid(x + i, y + j)) o.push({ x: x + i, y: y + j });
  return o;
}

class Fight {
  constructor(map, heroes, foes, rnd = Math.random) {
    this.map = map; this.rnd = rnd; this.units = [...heroes, ...foes]; this.zones = []; this.round = 1; this.over = null; this.ev = []; this.i = -1;
    this.starts = [[], []];
    for (const c of CELLS) { const u = c.x - c.y, v = c.x + c.y; if (this.solid(c.x, c.y) || v < 5 || v > 23) continue; if (u >= -6 && u <= -3) this.starts[0].push(c); if (u >= 3 && u <= 6) this.starts[1].push(c); }
    const put = (l, s) => l.forEach(u => { const o = s.filter(c => !this.at(c.x, c.y)); const c = o[rnd() * o.length | 0]; u.x = c.x; u.y = c.y; });
    for (const u of this.units) u.x = -99;
    put(heroes, this.starts[0]); put(foes, this.starts[1]);
  }
  solid(x, y) { return !inGrid(x, y) || !!this.map.get(K(x, y)); }
  at(x, y) { return this.units.find(u => !u.dead && u.x === x && u.y === y); }
  get cur() { return this.order && this.order[this.i]; }
  sum(u, s) { let v = 0; for (const b of u.buffs) if (b.s === s) v += b.v; return v; }
  take() { const e = this.ev; this.ev = []; return e; }
  start() {
    const a = [0, 1].map(s => this.units.filter(u => u.side === s).sort((p, q) => q.ini - p.ini));
    this.order = []; let s = a[0][0].ini >= a[1][0].ini ? 0 : 1;
    while (a[0].length || a[1].length) { if (a[s].length) this.order.push(a[s].shift()); s = 1 - s; }
    this.next(); return this.take();
  }
  next() {
    if (this.over) return;
    const o = this.i >= 0 ? this.cur : null;
    if (o) { for (const b of o.buffs) b.t--; o.buffs = o.buffs.filter(b => b.t > 0); }
    for (let g = 0; g < 400 && !this.over; g++) {
      if (++this.i >= this.order.length) { this.i = 0; this.round++; }
      if (!this.cur.dead && this.begin(this.cur)) return;
    }
  }
  begin(u) {
    u.uses = {}; for (const k in u.cds) if (u.cds[k] > 0) u.cds[k]--;
    for (const z of this.zones) if (z.owner === u) z.t--;
    this.zones = this.zones.filter(z => z.t > 0);
    this.ev.push({ t: 'turn', u });
    for (const b of u.buffs.filter(b => b.s === 'dot')) { this.hurt(u, b.v, b.e, b.src, 0); if (u.dead) return false; }
    if (u.cls === 'baluarte') this.shield(u, u.mhp * .05, 1);
    if (u.cls === 'savia') for (const w of this.units) if (!w.dead && w.side === u.side && dist(u, w) <= 2) this.heal(w, u.mhp * .04);
    for (const z of this.zones.filter(z => z.z === 'glyph' && z.owner.side !== u.side && Math.abs(z.x - u.x) + Math.abs(z.y - u.y) <= z.n)) { this.effects(z.owner, z.fx, [u], z, false, 1); if (u.dead) return false; }
    u.pa = Math.max(Math.ceil(u.mpa / 2), u.mpa + this.sum(u, 'pa'));
    u.pm = u.mpm ? Math.max(u.boss ? 1 : 0, u.mpm + this.sum(u, 'pm')) : 0;
    u.aim = 0;
    return !this.over;
  }
  tackle(u) { if (this.sum(u, 'inv')) return 0; const a = u.st.agi; return this.units.some(w => !w.dead && w.side !== u.side && dist(u, w) === 1 && w.st.agi > a) ? 1 : 0; }
  reach(u) { const t = this.tackle(u); return bfs(u, (x, y) => this.solid(x, y) || !!this.at(x, y), Math.max(0, u.pm - t)); }
  move(u, path) {
    const t = this.tackle(u); if (!path.length || u.pm < path.length + t) return [];
    u.pm -= t; const done = [];
    for (const c of path) { u.x = c.x; u.y = c.y; u.pm--; done.push(c); if (this.zones.some(z => this.inTrap(z, u))) break; }
    this.ev.push({ t: 'move', u, path: done }); this.traps(u); return this.take();
  }
  inTrap(z, u) { return z.z === 'trap' && z.owner.side !== u.side && Math.abs(z.x - u.x) + Math.abs(z.y - u.y) <= z.n; }
  traps(u) {
    for (const z of this.zones.filter(z => this.inTrap(z, u))) {
      this.zones = this.zones.filter(q => q !== z); this.ev.push({ t: 'boom', x: z.x, y: z.y, n: z.n, e: z.e });
      this.effects(z.owner, z.fx, this.units.filter(w => !w.dead && w.side !== z.owner.side && dist(z, w) <= z.n), z, false, 1);
    }
  }
  los(a, b) {
    if (a.x > b.x || (a.x === b.x && a.y > b.y)) [a, b] = [b, a];
    const n = 2 * Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    for (let i = 1; i < n; i++) { const x = Math.round(a.x + (b.x - a.x) * i / n + 1e-6), y = Math.round(a.y + (b.y - a.y) * i / n + 1e-6); if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue; if (this.map.get(K(x, y)) === 1 || this.at(x, y)) return false; }
    return true;
  }
  range(u, sp) { return sp.r[1] > 1 ? Math.max(sp.r[0], sp.r[1] + u.ran + this.sum(u, 'ran')) : sp.r[1]; }
  usable(u, sp) { return u.pa >= sp.ap && !(u.cds[sp.n] > 0) && !(sp.pt && (u.uses[sp.n] || 0) >= sp.pt) && !(sp.fx.some(f => f.k === 'sum') && this.units.filter(w => !w.dead && w.owner === u).length >= (u.cls === 'domador' ? 3 : 2)); }
  inRange(u, sp, x, y, from = u) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d < sp.r[0] || d > this.range(u, sp) || this.solid(x, y)) return false;
    if (sp.lin && x !== from.x && y !== from.y) return false;
    return true;
  }
  canCast(u, sp, x, y, from = u) {
    if (!this.inRange(u, sp, x, y, from)) return false;
    const w = this.at(x, y);
    if (sp.free && w && !(w === u && from !== u)) return false;
    if (sp.free && x === from.x && y === from.y) return false;
    if (sp.fx[0].k === 'swap' && (!w || w.mpm === 0)) return false;
    if (!sp.nl && sp.r[1] > 1) { const ox = u.x, oy = u.y; u.x = from.x; u.y = from.y; const l = this.los(from, { x, y }); u.x = ox; u.y = oy; return l; }
    return true;
  }
  power(u, e) { return 1 + Math.max(0, u.st[ELS[e].st] + u.pow) / 100; }
  best(u) { return Math.max(...Object.keys(ELS).map(e => this.power(u, e))); }
  // Daño medio antes de crítico y azar; lo comparten el combate, la IA y las descripciones.
  calc(u, f, w) {
    let d = f.p * u.du * this.power(u, f.e) + u.fl * f.p / 3, m = 1 + this.sum(u, 'dp') / 100;
    if (u.cls === 'sanguino') m += .5 * (1 - u.hp / u.mhp);
    if (w) {
      if (u.cls === 'saeta') m += .03 * dist(u, w);
      if (u.cls === 'filo' && !this.units.some(q => !q.dead && q !== w && q.side === w.side && dist(q, w) === 1)) m += .25;
      if (u.cls === 'cronista' && (this.sum(w, 'pa') < 0 || this.sum(w, 'pm') < 0)) m += .2;
      m *= 1 - Math.min(75, w.res[f.e] + this.sum(w, 'res')) / 100;
    }
    return Math.max(1, d * Math.max(.1, m));
  }
  cast(u, sp, x, y) {
    if (!this.usable(u, sp) || !this.canCast(u, sp, x, y)) return [];
    u.pa -= sp.ap; u.uses[sp.n] = (u.uses[sp.n] || 0) + 1; if (sp.cd) u.cds[sp.n] = sp.cd;
    const crit = sp.fx.some(f => f.k === 'dmg' || f.k === 'heal') && this.rnd() * 100 < u.crit + this.sum(u, 'crit');
    const cells = areaCells(sp.a, x, y, u);
    this.ev.push({ t: 'cast', u, sp, x, y, cells, crit });
    const c = new Set(cells.map(c => K(c.x, c.y)));
    if (sp.fx.some(f => ['dmg', 'dot'].includes(f.k))) u.buffs = u.buffs.filter(b => b.s !== 'inv');
    const hit = this.units.filter(w => !w.dead && c.has(K(w.x, w.y)));
    this.effects(u, sp.fx, hit, { x, y, n: sp.a ? sp.a[1] : 0, line: sp.a && sp.a[0] === 'l' }, crit, 0);
    return this.take();
  }
  effects(u, fx, hit, o, crit, zone) {
    for (const f of fx) {
      if (this.over) return;
      const foe = ['dmg', 'dot', 'rpa', 'rpm', 'push', 'pull'].includes(f.k) || f.foe;
      if (f.k === 'tp') { const p = { x: u.x, y: u.y }; u.x = o.x; u.y = o.y; this.ev.push({ t: 'tp', u, from: p }); this.traps(u); hit = this.units.filter(w => !w.dead && dist(w, u) <= o.n); if (u.dead) return; continue; }
      if (f.k === 'swap') { const w = hit[0]; if (!w) continue; const p = { x: u.x, y: u.y }; u.x = w.x; u.y = w.y; w.x = p.x; w.y = p.y; this.ev.push({ t: 'tp', u, from: p }, { t: 'tp', u: w, from: { x: u.x, y: u.y } }); this.traps(u); this.traps(w); continue; }
      if (f.k === 'sum') { this.summon(u, f, o); continue; }
      if (f.k === 'zone') { this.zones.push({ z: f.z, x: o.x, y: o.y, n: f.n, t: f.t, owner: u, fx: f.fx, e: (f.fx.find(q => q.e) || {}).e }); this.ev.push({ t: 'zone' }); continue; }
      let tg = f.self ? [u] : hit.filter(w => !w.dead && (foe ? w.side !== u.side : w.side === u.side));
      if (f.k === 'push' || f.k === 'pull') tg = tg.slice().sort((a, b) => (dist(b, u) - dist(a, u)) * (f.k === 'push' ? 1 : -1));
      for (const w of tg) {
        if (w.dead) continue;
        if (f.k === 'dmg') {
          let d = this.calc(u, f, w); const v = f.w ?? .12;
          d *= 1 - v + this.rnd() * 2 * v; if (crit) d *= u.cls === 'tahur' ? 1.7 : 1.4; if (zone && u.cls === 'runico') d *= 1.35;
          const r = this.hurt(w, d, f.e, u, crit);
          if (f.ls && !u.dead) this.heal(u, r * f.ls);
          if (u.cls === 'piromante' && f.e === 'f' && !w.dead) this.addBuff(w, { s: 'dot', v: d * .2, e: 'f', t: 1, src: u, n: 'Brasas' });
        } else if (f.k === 'heal') this.heal(w, f.p * u.du * Math.max(this.best(u) * .8, this.power(u, 'f')) * (crit ? 1.4 : 1));
        else if (f.k === 'shield') this.shield(w, f.p * u.du * this.best(u) * .62, f.t);
        else if (f.k === 'cost') { const v = Math.min(w.hp - 1, Math.round(w.mhp * f.v / 100)); w.hp -= v; this.ev.push({ t: 'dmg', u: w, v, e: 't', hp: w.hp }); }
        else if (f.k === 'dot') this.addBuff(w, { s: 'dot', v: this.calc(u, f, w), e: f.e, t: f.t, src: u, n: 'Veneno' }, 1);
        else if (f.k === 'rpa') this.addBuff(w, { s: 'pa', v: -f.n, t: 1 }, 1);
        else if (f.k === 'rpm') this.addBuff(w, { s: 'pm', v: -f.n, t: 1 }, 1);
        else if (f.k === 'buff') this.addBuff(w, { s: f.s, v: f.v, t: f.t }, 1);
        else this.shove(u, w, f.n, f.k === 'pull', o);
      }
    }
  }
  addBuff(w, b, show) {
    const own = this.cur === w && b.v > 0 && b.s !== 'dot';
    if (own) b.t++;
    // si es su turno, los PA y PM ganados se usan ya; los perdidos también
    if (this.cur === w && b.s === 'pa') w.pa = Math.max(0, w.pa + b.v);
    if (this.cur === w && b.s === 'pm') w.pm = Math.max(0, w.pm + b.v);
    w.buffs.push(b); if (show) this.ev.push({ t: 'buff', u: w, b });
  }
  shield(w, v, t) { v = Math.round(v); w.buffs.push({ s: 'sh', v, t: t + (this.cur === w ? 1 : 0) }); this.ev.push({ t: 'shield', u: w, v }); }
  heal(w, v) { v = Math.min(w.mhp - w.hp, Math.round(v)); if (v > 0) { w.hp += v; this.ev.push({ t: 'heal', u: w, v, hp: w.hp }); } }
  hurt(w, d, e, src, crit) {
    d = Math.max(1, Math.round(d)); const full = d;
    for (const b of w.buffs) if (b.s === 'sh' && d > 0) { const a = Math.min(b.v, d); b.v -= a; d -= a; }
    w.buffs = w.buffs.filter(b => b.s !== 'sh' || b.v > 0);
    d = Math.min(d, w.hp); w.hp -= d; this.ev.push({ t: 'dmg', u: w, v: d, abs: full - d, e, crit, hp: w.hp });
    if (w.hp <= 0) this.kill(w);
    return d;
  }
  kill(w) {
    w.dead = true; this.ev.push({ t: 'die', u: w }); this.zones = this.zones.filter(z => z.owner !== w);
    for (const q of this.units) if (q.owner === w && !q.dead) this.kill(q);
    if (this.over) return;
    for (const s of [0, 1]) if (!this.units.some(q => q.side === s && !q.dead && !q.owner)) { this.over = { win: s === 1 }; this.ev.push({ t: 'end', win: s === 1 }); }
  }
  shove(u, w, n, pull, o) {
    if (w.mpm === 0 && w.owner) return;
    const src = !pull && o.n && !o.line ? (o.x === w.x && o.y === w.y ? u : o) : u;
    let dx = w.x - src.x, dy = w.y - src.y; if (Math.abs(dx) >= Math.abs(dy)) { dx = Math.sign(dx); dy = 0; } else { dy = Math.sign(dy); dx = 0; }
    if (pull) { dx = -dx; dy = -dy; }
    const from = { x: w.x, y: w.y }; let i = 0;
    for (; i < n; i++) { const x = w.x + dx, y = w.y + dy; if (this.solid(x, y) || this.at(x, y)) break; w.x = x; w.y = y; if (this.zones.some(z => this.inTrap(z, w))) { i = n; break; } }
    if (w.x !== from.x || w.y !== from.y) this.ev.push({ t: 'push', u: w, from });
    if (!pull && i < n) this.hurt(w, (n - i) * .6 * u.du * this.best(u), 't', u, 0);
    if (!w.dead) this.traps(w);
  }
  summon(u, f, o) {
    let w;
    if (f.mob) { const [r] = u.mob.split('_'); w = mobUnit(+r, f.id, u.lvl); w.hp = w.mhp = Math.round(w.mhp * .5); w.du *= .6; w.s = .85; }
    else {
      const d = SUMMONS[f.id], k = u.cls === 'domador' ? 1.3 : 1, hp = Math.round(u.mhp * d.hp * k);
      w = mkUnit({ name: d.n, art: d.art, c: d.c, hp, mhp: hp, mpa: d.pa, mpm: d.pm, du: u.du * this.best(u) * d.du * k, spells: d.sp, lvl: u.lvl, st: { fue: 0, int: 0, sue: 0, agi: Math.round(u.lvl * 1.5) }, s: (d.s || 1) * .9 });
      w.pow = -0; w.sum = f.id;
    }
    w.owner = u; w.side = u.side; w.x = o.x; w.y = o.y; w.pa = w.mpa; w.pm = w.mpm;
    this.units.push(w); this.order.splice(this.order.indexOf(u) + 1, 0, w); this.ev.push({ t: 'summon', u: w });
  }

  // ---- IA: la usan monstruos, invocaciones y el modo automático ----
  value(u, sp, x, y, from) {
    const cells = new Set(areaCells(sp.a, x, y, from).map(c => K(c.x, c.y))), hit = this.units.filter(w => !w.dead && (cells.has(K(w.x, w.y))));
    let v = 0; const foes = this.units.filter(w => !w.dead && w.side !== u.side), near = Math.min(...foes.map(w => dist(u, w)));
    for (const f of sp.fx) {
      const foe = ['dmg', 'dot', 'rpa', 'rpm', 'push', 'pull'].includes(f.k) || f.foe;
      const tg = f.self ? [u] : hit.filter(w => foe ? w.side !== u.side : w.side === u.side);
      for (const w of tg) {
        if (f.k === 'dmg') { const d = this.calc(u, f, w), k = d >= w.hp; v += Math.min(d, w.hp) * (1 + .6 * (1 - w.hp / w.mhp)) * (w.owner ? .7 : 1) + (k ? u.du * 3 * (w.owner ? .5 : 1) * this.best(u) : 0); if (f.ls) v += Math.min(d * f.ls, u.mhp - u.hp) * .7; }
        else if (f.k === 'dot') v += w.buffs.some(b => b.s === 'dot' && b.n === 'Veneno') ? 0 : Math.min(w.hp, this.calc(u, f, w) * f.t) * .75;
        else if (f.k === 'heal') { const m = w.mhp - w.hp; if (m > w.mhp * .25) v += Math.min(m, f.p * u.du * this.best(u) * .8) * (w.owner ? .4 : 1.15); }
        else if (f.k === 'shield') { if (near < 8 && !w.buffs.some(b => b.s === 'sh' && b.v > w.mhp * .06)) v += f.p * u.du * this.best(u) * .4 * (w.owner ? .3 : 1); }
        else if (f.k === 'buff') { if (near < 8 && !w.buffs.some(b => b.s === f.s && b.v === f.v)) v += u.du * this.best(u) * ({ dp: Math.abs(f.v) * .07, pa: 3 * f.v, pm: f.v, res: f.v * .06, crit: f.v * .06, ran: .5, inv: 1.5 }[f.s] || 1) * (w.owner ? .4 : 1); }
        else if (f.k === 'rpa') v += Math.max(0, f.n + Math.min(0, this.sum(w, 'pa') + 3)) * w.du * .35 * this.best(w);
        else if (f.k === 'rpm') v += this.sum(w, 'pm') < 0 ? 0 : f.n * u.du * this.best(u) * .15;
        else if (f.k === 'pull') v += dist(u, w) > 2 ? u.du * this.best(u) * .6 : 0;
        else if (f.k === 'cost') v -= u.hp < u.mhp * .35 ? 1e9 : 0;
      }
      if (f.k === 'sum') v += near < 12 ? u.du * this.best(u) * 5 : 0;
      if (f.k === 'zone') { const n = foes.filter(w => Math.abs(w.x - x) + Math.abs(w.y - y) <= f.n).length; const d = f.fx.find(q => q.k === 'dmg'); v += (f.z === 'trap' ? (near < 5 ? .5 : 0) : n * .85) * (d ? this.calc(u, d) : 1); }
    }
    return v;
  }
  ai(u) {
    const foes = this.units.filter(w => !w.dead && w.side !== u.side && !this.sum(w, 'inv')), pals = this.units.filter(w => !w.dead && w.side === u.side);
    if (!foes.length || this.over) return null;
    const reach = [...this.reach(u).values()], opts = [];
    let rmax = 1;
    for (const sp of u.spells) {
      if (sp.fx.some(f => f.k === 'dmg')) rmax = Math.max(rmax, this.range(u, sp));
      if (!this.usable(u, sp) || sp.fx[0].k === 'swap') continue;
      let cs;
      if (sp.r[1] === 0) cs = [null];
      else if (sp.fx[0].k === 'tp') { if (sp.fx.length === 1) continue; cs = foes.flatMap(w => DIRS.map(d => ({ x: w.x + d[0], y: w.y + d[1] }))); }
      else if (sp.fx[0].k === 'sum') cs = DIRS.map(d => ({ x: u.x + d[0], y: u.y + d[1] }));
      else if (sp.fx[0].k === 'zone' && sp.free) cs = foes.flatMap(w => DIRS.map(d => ({ x: w.x + d[0] * 2, y: w.y + d[1] * 2 })));
      else cs = (sp.fx.some(f => ['dmg', 'dot', 'rpa', 'rpm', 'zone'].includes(f.k) || f.foe) ? foes : pals);
      for (const c of cs) {
        if (c) { if (!inGrid(c.x, c.y)) continue; const v = this.value(u, sp, c.x, c.y, u); if (v > 0) opts.push({ sp, c, v: v / Math.pow(sp.ap, .85) }); }
        else { // centrado en uno mismo: probar varias casillas
          const area = sp.a && sp.fx.some(f => f.k === 'dmg');
          for (const q of area ? reach : [u]) { const v = this.value(u, sp, q.x, q.y, q); if (v > 0) opts.push({ sp, c: q, from: q, v: v / Math.pow(sp.ap, .85) }); }
        }
      }
    }
    opts.sort((a, b) => b.v - a.v);
    const nearF = c => Math.min(...foes.map(w => dist(c, w)));
    for (const o of opts.slice(0, 40)) {
      let ok = [];
      if (o.from) ok = [reach.find(q => q.x === o.from.x && q.y === o.from.y) || reach[0]];
      else for (const q of reach) if (this.canCast(u, o.sp, o.c.x, o.c.y, q)) ok.push(q);
      if (!ok.length) continue;
      const far = rmax > 3, q = ok.reduce((a, b) => { const s = c => c.d - (far ? nearF(c) * .8 : 0); return s(b) < s(a) ? b : a; });
      if (q.d) return { move: pathTo(q) };
      return { sp: o.sp, x: o.c.x, y: o.c.y };
    }
    if (u.aim || u.pm < 1) return null;
    u.aim = 1; // último movimiento del turno
    let goal;
    if (rmax > 3 && nearF(u) <= rmax) goal = reach.reduce((a, b) => { const s = c => Math.min(nearF(c), rmax) * 3 - c.d * .1; return s(b) > s(a) ? b : a; });
    else {
      const f = foes.reduce((a, b) => dist(u, b) < dist(u, a) ? b : a), back = bfs(f, (x, y) => this.solid(x, y) || (this.at(x, y) && this.at(x, y) !== u));
      const s = c => { const b = back.get(K(c.x, c.y)); return b ? b.d : 60 + dist(c, f); };
      goal = reach.reduce((a, b) => s(b) < s(a) ? b : a);
    }
    return goal && goal.d ? { move: pathTo(goal) } : null;
  }
  auto(u) { // un paso de IA: eventos, o null si acaba el turno
    const a = this.ai(u); if (!a) return null;
    const e = a.move ? this.move(u, a.move) : this.cast(u, a.sp, a.x, a.y);
    return e.length ? e : null;
  }
}

// ---- Recompensas ----
function fightXp(foes, lvl, sab) {
  let x = 0; for (const m of foes) if (!m.owner) { const d = lvl - m.lvl - 8; x += mobXp(m.lvl) * (m.boss ? 5 : 1) * (d > 0 ? Math.max(.08, 1 - d * .06) : 1); }
  return x * (1 + sab / 500);
}
function gainXp(h, x) {
  let up = 0; h.xp += Math.round(x);
  while (h.lvl < MAXLV && h.xp >= xpNeed(h.lvl) && up < 5) { h.xp -= xpNeed(h.lvl); h.lvl++; h.pts += 5; up++; }
  if (h.lvl < MAXLV) h.xp = Math.min(h.xp, xpNeed(h.lvl) - 1); else h.xp = 0;
  return up;
}
function rollItem(lvl, rnd, minQ = 0) {
  let t = Math.max(0, Math.min(20, Math.floor(lvl / 10))); if (t && rnd() < .3) t--;
  const s = Object.keys(SLOTS)[rnd() * 8 | 0], e = 'tfavx'[rnd() * 5 | 0], r = rnd();
  return { t, s, e, q: Math.max(minQ, r < .04 ? 3 : r < .16 ? 2 : r < .5 ? 1 : 0) };
}
function autoStats(h) { // reparto recomendado: 1 de vitalidad por cada 4 del elemento principal
  const k = ELS[CLS[h.cls].els[0]].st;
  while (h.pts > 0) { const c = statCost(h.base[k]); if (h.base.vit * 3 < h.base[k] || h.pts < c) { h.base.vit++; h.pts--; } else { h.base[k]++; h.pts -= c; } }
}
const newHero = (name, cls, col, hair) => ({ name, cls, col, hair, lvl: 1, xp: 0, pts: 0, base: { vit: 0, sab: 0, fue: 0, int: 0, sue: 0, agi: 0 }, eq: {} });
