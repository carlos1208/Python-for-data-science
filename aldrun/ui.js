{
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fmt = n => Math.round(n).toLocaleString('es');
const cv = $('#cv'), ctx = cv.getContext('2d');
const REDUCED = matchMedia('(prefers-reduced-motion:reduce)').matches;
let W = 0, HH = 0, DPR = 1, Z = 1, OX = 0, OY = 0;
let mode = 'title', G = null, F = null, T = 0, clock = 0;

// ================= Iconos =================
const IC = {
  t: 'M4 17L7 8L12 5L18 7L21 13L19 19H7Z', f: 'M12 2C13 7 19 9 18 15C17 20 14 22 12 22C8 22 5 19 6 14C7 12 8 11 9 8C10 10 11 10 11 11C13 8 12 5 12 2Z', a: 'M12 2C16 8 19 11 19 15A7 7 0 0 1 5 15C5 11 8 8 12 2Z', v: 'M3 9H14A3 3 0 1 0 11 5L9 4A5 5 0 1 1 14 11.500H3ZM3 14H17A4 4 0 1 1 13 19L15 18A2 2 0 1 0 17 16H3Z',
  heal: 'M12 21C2 14 2 9 4 6C7 3 10 4 12 7C14 4 17 3 20 6C22 9 22 14 12 21Z', shield: 'M12 2L20 5C20 13 17 19 12 22C7 19 4 13 4 5Z', tp: 'M3 20C3 11 8 7 13 7V2L22 10L13 17V12C9 12 6 14 3 20Z', swap: 'M3 9L9 3V7H20V11H9V15ZM21 16L15 10V14H12V18H15V22Z',
  sum: 'M12 11C16 11 19 15 18 18C17 21 14 19 12 19C10 19 7 21 6 18C5 15 8 11 12 11ZM5 7A2 3 0 1 1 5 13A2 3 0 1 1 5 7ZM19 7A2 3 0 1 1 19 13A2 3 0 1 1 19 7ZM9 2A2 3 0 1 1 9 8A2 3 0 1 1 9 2ZM15 2A2 3 0 1 1 15 8A2 3 0 1 1 15 2Z',
  zone: 'M12 2L22 12L12 22L2 12ZM12 7L7 12L12 17L17 12Z', buff: 'M12 2L20 11H15V15H9V11H4ZM9 17H15V21H9Z', push: 'M2 9H12V4L21 12L12 20V15H2ZM22 4H24V20H22Z', pull: 'M22 9H12V4L3 12L12 20V15H22Z', rpa: 'M5 2H19V5C19 9 14 10 14 12C14 14 19 15 19 19V22H5V19C5 15 10 14 10 12C10 10 5 9 5 5Z', dot: 'M12 2A8 8 0 0 1 20 10C20 13 18 15 17 16V20H7V16C6 15 4 13 4 10A8 8 0 0 1 12 2ZM9 9A2 2 0 1 0 9 13A2 2 0 1 0 9 9ZM15 9A2 2 0 1 0 15 13A2 2 0 1 0 15 9Z', cost: 'M12 2C16 8 19 11 19 15A7 7 0 0 1 5 15C5 11 8 8 12 2Z',
  arma: 'M20 2L22 4L11 15L13 17L11 19L8 16L4 21L3 20L8 16L5 13L7 11L9 13Z', casco: 'M3 14C3 6 7 3 12 3C17 3 21 6 21 14V20H16V13H8V20H3Z', capa: 'M8 3H16C17 9 20 15 21 21C15 19 9 19 3 21C4 15 7 9 8 3Z', amuleto: 'M4 3H6C6 9 9 12 12 12C15 12 18 9 18 3H20C20 9 17 13 14 14L16 18L12 22L8 18L10 14C7 13 4 9 4 3Z', anillo: 'M9 2H15L17 5L14 8A7.500 7.500 0 1 1 10 8L7 5ZM12 10.500A4.500 4.500 0 1 0 12 19.500A4.500 4.500 0 1 0 12 10.500Z', cinto: 'M1 9H7V7H17V9H23V15H17V17H7V15H1ZM10 10V14H14V10Z', botas: 'M7 2H14V12L20 15C22 16 22 18 22 20H6Z', reliquia: 'M12 2L15 9L22 9.500L16.500 14L18.500 21L12 17L5.500 21L7.500 14L2 9.500L9 9Z',
  vit: 'M12 21C2 14 2 9 4 6C7 3 10 4 12 7C14 4 17 3 20 6C22 9 22 14 12 21Z', sab: 'M12 5C9 3 5 3 2 4V19C5 18 9 18 12 20C15 18 19 18 22 19V4C19 3 15 3 12 5ZM11 7V17H13V7Z', pj: 'M12 2A5 5 0 1 1 12 12A5 5 0 1 1 12 2ZM3 22C3 16 7 13.500 12 13.500C17 13.500 21 16 21 22Z', mapa: 'M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 4.500V17L10 17.500V5ZM14 6.500V19L15 19.500V7Z', grupo: 'M8 3A4 4 0 1 1 8 11A4 4 0 1 1 8 3ZM17 5A3 3 0 1 1 17 11A3 3 0 1 1 17 5ZM1 21C1 15 4 13 8 13C12 13 15 15 15 21ZM16.500 21C16.500 17 16 15 14.500 13.500C19 12 23 14 23 21Z', mis: 'M5 2H19V22L12 18L5 22ZM8 6V8H16V6ZM8 10V12H14V10Z', cfg: 'M10 2H14L15 5L18 6.500L21 5.500L23 9L20.500 11.500V13L23 15.500L21 19L18 18L15 19.500L14 22H10L9 19.500L6 18L3 19L1 15.500L3.500 13V11.500L1 9L3 5.500L6 6.500L9 5ZM12 8.500A3.500 3.500 0 1 0 12 15.500A3.500 3.500 0 1 0 12 8.500Z', bolsa: 'M8 7C8 1 16 1 16 7H20L22 22H2L4 7ZM10 7H14C14 4 10 4 10 7Z', libro: 'M4 2H18C19 2 20 3 20 4V22H6C4 22 3 21 3 19V4C3 3 3 2 4 2ZM6 18C5 18 5 20 6 20H18V18ZM12 5L9 9L12 13L15 9Z',
};
const svg = (d, k = 'currentColor', bg) => `<svg viewBox="0 0 24 24" aria-hidden="true">${bg ? `<rect width="24" height="24" fill="${bg}"/>` : ''}<path d="${IC[d]}" fill="${k}" fill-rule="evenodd" ${bg ? 'transform="translate(3.600 3) scale(.7)"' : ''}/></svg>`;
function spIcon(sp) {
  const m = sp.fx.find(f => f.k !== 'cost') || sp.fx[0], z = m.fx && m.fx.find(f => f.e), e = (sp.fx.find(f => f.e) || z || {}).e;
  let k = sp.arma ? 'arma' : m.k; if (sp.fx.some(f => f.k === 'push' || f.k === 'pull')) k = sp.fx.find(f => f.k === 'push' || f.k === 'pull').k;
  if (k === 'dmg') k = m.e; if (k === 'rpm') k = 'rpa';
  const bg = e ? sh(ELS[e].c, -.45) : { heal: '#8f3458', shield: '#3f6078', buff: '#7a5f1f', tp: '#2d6d72', sum: '#6b4a2c', swap: '#2d6d72' }[m.k] || '#4a5560';
  const fg = e ? sh(ELS[e].c, .3) : '#fff4cf';
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" fill="${bg}"/><path d="M0 24L24 0V24Z" fill="#0002"/>${sp.a ? `<path d="M12 1.500L22.500 12L12 22.500L1.500 12Z" fill="none" stroke="${fg}" stroke-width="1.200" opacity=".6"/>` : ''}<path d="${IC[k]}" fill="${fg}" fill-rule="evenodd" transform="translate(4.500 3.500) scale(.6)"/></svg>`;
}
const itIcon = it => svg(it.s, it.e === 'x' ? '#f3e9c8' : ELS[it.e].c);
const pcache = new Map();
function face(u, size = 84, head = 1) { // retrato en un canvas nuevo
  const h = u.hero || u, key = u.art ? u.art + u.c + !!u.boss : [h.cls, h.col, h.hair, h.skin].join(), k = key + size + head;
  let c = pcache.get(k);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = size * 2; const x = c.getContext('2d'), s = size * 2 / (head ? 72 : 108); x.scale(s, s); x.translate(head ? 36 : 52, head ? (u.art ? 68 : 90) : 100); if (u.art) { const q = head ? .85 : 1.2; x.scale(q, q); } drawUnit(x, u, 400); pcache.set(k, c); if (pcache.size > 300) pcache.clear(); }
  const o = document.createElement('canvas'); o.width = o.height = size * 2; o.getContext('2d').drawImage(c, 0, 0); return o;
}
const faces = root => root.querySelectorAll('canvas[data-f]').forEach(c => { const u = FACE[c.dataset.f]; if (u) { const n = face(u, +c.dataset.s || 84, !c.dataset.full); n.className = c.className; c.replaceWith(n); } });
let FACE = []; const fc = (u, s = 84, full) => `<canvas data-f="${FACE.push(u) - 1}" data-s="${s}" ${full ? 'data-full="1"' : ''}></canvas>`;

// ================= Sonido =================
let AC = null;
function snd(k) {
  if (!G || !G.opt.snd) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const P = { hit: [[150, 60, .13, 'square', .07]], cast: [[320, 620, .14, 'triangle', .07]], heal: [[520, 780, .22, 'sine', .08]], die: [[220, 50, .35, 'sawtooth', .06]], turn: [[660, 660, .08, 'sine', .07], [880, 880, .12, 'sine', .07, .08]], win: [[523, 523, .14, 'triangle', .09], [659, 659, .14, 'triangle', .09, .13], [784, 784, .3, 'triangle', .1, .26]], lose: [[300, 200, .3, 'triangle', .09], [200, 110, .5, 'triangle', .09, .25]], lvl: [[523, 523, .1, 'square', .05], [659, 659, .1, 'square', .05, .1], [784, 784, .1, 'square', .05, .2], [1047, 1047, .35, 'square', .05, .3]], ui: [[480, 520, .05, 'sine', .05]] }[k];
    for (const [a, b, d, t, v, w = 0] of P) { const o = AC.createOscillator(), g = AC.createGain(), s = AC.currentTime + w; o.type = t; o.frequency.setValueAtTime(a, s); o.frequency.exponentialRampToValueAtTime(b, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(AC.destination); o.start(s); o.stop(s + d); }
  } catch { }
}
function toast(m) { const d = document.createElement('div'); d.textContent = m; $('#toasts').append(d); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), 3200); }

// ================= Partida guardada =================
const KEY = 'aldrun-save-1';
const fresh = () => ({ v: 1, ts: 0, heroes: [], party: [], inv: [], res: {}, gold: 80, r: 0, mx: 1, my: 1, x: 8, y: 9, kills: {}, claimed: {}, wins: 0, opt: { snd: 1, spd: 1 } });
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
function okItem(i) { return i && TIERS[i.t] && SLOTS[i.s] && (i.e === 'x' || ELS[i.e]) && QUAL[i.q] ? { t: +i.t, s: i.s, e: i.e, q: +i.q } : null; }
function clean(o) { // valida lo que venga de fuera antes de usarlo
  if (!o || !Array.isArray(o.heroes)) return null;
  const g = fresh();
  g.heroes = o.heroes.filter(h => h && CLS[h.cls]).slice(0, 12).map(h => { const n = newHero(String(h.name || 'Héroe').slice(0, 16), h.cls, hex(h.col, CLS[h.cls].col), hex(h.hair, '#5a3825')); n.skin = hex(h.skin, '#f2c39b'); n.lvl = clamp(num(h.lvl, 1) | 0, 1, MAXLV); n.xp = Math.max(0, num(h.xp)); n.pts = Math.max(0, num(h.pts) | 0); for (const k in n.base) n.base[k] = Math.max(0, num(h.base && h.base[k]) | 0); for (const s in SLOTS) { const i = okItem(h.eq && h.eq[s]); if (i && i.s === s) n.eq[s] = i; } return n; });
  if (!g.heroes.length) return null;
  g.party = [...new Set((o.party || []).filter(i => g.heroes[i]))].slice(0, 3); if (!g.party.length) g.party = [0];
  g.inv = (o.inv || []).map(okItem).filter(Boolean).slice(0, 200);
  for (const k in o.res || {}) if (/^\d_[0-3b]$/.test(k)) g.res[k] = Math.max(0, num(o.res[k]) | 0);
  for (const k in o.kills || {}) if (/^\d_[0-3b]$/.test(k)) g.kills[k] = Math.max(0, num(o.kills[k]) | 0);
  for (const k in o.claimed || {}) if (/^\d_\d$/.test(k)) g.claimed[k] = 1;
  g.gold = Math.max(0, num(o.gold) | 0); g.ts = num(o.ts); g.wins = num(o.wins) | 0; g.r = clamp(num(o.r) | 0, 0, 9); g.mx = clamp(num(o.mx, 1) | 0, 0, 2); g.my = clamp(num(o.my, 1) | 0, 0, 2); g.x = num(o.x, 8) | 0; g.y = num(o.y, 9) | 0;
  g.opt = { snd: o.opt && o.opt.snd === 0 ? 0 : 1, spd: clamp(num(o.opt && o.opt.spd, 1), 1, 3) };
  return g;
}
const readLocal = () => { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } };
let cloud = null, cloudReady = false, cloudBusy = false, cloudDirty = false, cloudSave = null;
function save() {
  if (!G || !G.heroes.length) return; G.ts = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(G)); } catch { }
  cloudDirty = true; pushCloud();
}
async function pushCloud() {
  if (!cloudReady || cloudBusy || !cloudDirty || !G) return; cloudBusy = true; cloudDirty = false;
  try { await cloud.set({ json: JSON.stringify(G), ts: G.ts }); } catch { }
  setTimeout(() => { cloudBusy = false; pushCloud(); }, 4000);
}
async function initCloud() {
  if (!window.claude || !claude.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    cloud = db.doc('data/users/' + id + '/save');
    let s = await cloud.get(); if (s.metadata && s.metadata.fromCache) { await new Promise(r => setTimeout(r, 2500)); s = await cloud.get(); if (s.metadata && s.metadata.fromCache) return; }
    const d = s.exists ? clean(JSON.parse(s.data().json)) : null, loc = readLocal();
    if (d && (!loc || d.ts > loc.ts)) { cloudSave = d; if (mode === 'title') titleUI(); else { toast('Hay una partida más reciente en tu cuenta: cárgala desde Ajustes'); return; } }
    cloudReady = true; if (G) { cloudDirty = true; pushCloud(); }
  } catch { }
}

// ================= Mundo =================
const ORDER = [[0, 1], [1, 2], [1, 0], [0, 2], [0, 0], [2, 1], [2, 2], [2, 0]];
const party = () => G.party.map(i => G.heroes[i]), lead = () => G.heroes[G.party[0]];
const isCamp = () => G.mx === 1 && G.my === 1, isDun = () => G.mx === 2 && G.my === 0;
function mapLv(r, mx, my) { const k = ORDER.findIndex(o => o[0] === mx && o[1] === my); if (k < 0) return null; const c = regLo(r) + k * 2.5; return [Math.max(regLo(r), Math.floor(c)), Math.min(regHi(r), Math.ceil(c + 2))]; }
const seedOf = (r, x, y) => 1000 + r * 97 + x * 13 + y * 31;
const W0 = { map: null, groups: [], objs: [], hero: null, walking: null, path: null, then: null };
const OBJ = { portal: 'Portal', tienda: 'Mercado', forja: 'Forja', misiones: 'Misiones', mazmorra: 'Mazmorra' };
function enterMap(from) {
  const special = isCamp() || isDun(); W0.map = genMap(seedOf(G.r, G.mx, G.my), special); W0.objs = [];
  if (isCamp()) W0.objs = [{ k: 'portal', x: 7, y: 4 }, { k: 'tienda', x: 4, y: 7 }, { k: 'forja', x: 10, y: 5 }, { k: 'misiones', x: 5, y: 10 }];
  if (isDun()) W0.objs = [{ k: 'mazmorra', x: 7, y: 5 }];
  for (const o of W0.objs) W0.map.set(K(o.x, o.y), 1);
  if (from) { G.x = EXITS[from].x; G.y = EXITS[from].y; }
  if (!inGrid(G.x, G.y) || W0.map.get(K(G.x, G.y))) { const c = CELLS.filter(c => !W0.map.get(K(c.x, c.y))).sort((a, b) => dist(a, { x: 8, y: 8 }) - dist(b, { x: 8, y: 8 }))[0]; G.x = c.x; G.y = c.y; }
  W0.hero = { x: G.x, y: G.y, vx: G.x, vy: G.y, flip: 0 }; W0.path = null; W0.then = null; W0.groups = [];
  const lv = mapLv(G.r, G.mx, G.my);
  if (lv) for (let i = 0; i < 3; i++) {
    const o = CELLS.filter(c => !W0.map.get(K(c.x, c.y)) && dist(c, G) > 5 && Math.abs(c.x - c.y) < 8 && W0.groups.every(g => dist(g, c) > 5)); if (!o.length) break;
    const c = o[Math.random() * o.length | 0], m = genGroup(G.r, lv[0], lv[1], G.party.length, Math.random).map(q => mobUnit(G.r, q.i, q.l));
    W0.groups.push({ x: c.x, y: c.y, vx: c.x, vy: c.y, m, t: Math.random() * 5000 });
  }
  bgKey = ''; hud();
}
function walkTo(c, then) {
  const g = W0.groups, r = bfs(W0.hero, (x, y, k) => !!W0.map.get(k));
  let n = r.get(K(c.x, c.y)); if (!n) { n = DIRS.map(d => r.get(K(c.x + d[0], c.y + d[1]))).filter(Boolean).sort((a, b) => a.d - b.d)[0]; }
  if (!n) return; W0.path = pathTo(n); W0.then = then || null; if (!W0.path.length) arrive();
}
function arrive() {
  const h = W0.hero, t = W0.then; W0.path = null; W0.then = null; G.x = h.x; G.y = h.y;
  if (t) return t();
}
function go(dir) {
  const e = EXITS[dir], d = { oeste: [-1, 0, 'este'], este: [1, 0, 'oeste'], norte: [0, -1, 'sur'], sur: [0, 1, 'norte'] }[dir];
  if (!hasExit(dir)) return;
  walkTo(e, () => { G.mx += d[0]; G.my += d[1]; enterMap(d[2]); save(); });
}
const hasExit = d => ({ oeste: G.mx > 0, este: G.mx < 2, norte: G.my > 0, sur: G.my < 2 })[d];
function travel(r, mx = 1, my = 1) { G.r = r; G.mx = mx; G.my = my; G.x = 8; G.y = 9; enterMap(); save(); close(); }

// ================= Vista =================
function resize() {
  W = innerWidth; HH = innerHeight; DPR = Math.min(2, devicePixelRatio || 1); cv.width = W * DPR; cv.height = HH * DPR; bgKey = ''; layout();
}
function layout() {
  const bh = $('#hud').hidden ? 0 : $('#bar').offsetHeight; document.documentElement.style.setProperty('--bh', bh + 'px');
  const top = W < 620 ? 64 : 58, av = HH - bh - top; Z = Math.min(W / 648, av / 512, 1.9); OX = W / 2; OY = top + (av - 506 * Z) / 2 + 36 * Z; bgKey = '';
}
const sx = (x, y) => OX + (x - y) * 32 * Z, sy = (x, y) => OY + (x + y) * 16 * Z;
const cellAt = (px, py) => { const a = (px - OX) / (32 * Z), b = (py - OY) / (16 * Z); return { x: Math.round((a + b) / 2), y: Math.round((b - a) / 2) }; };
let bgKey = '', bg = document.createElement('canvas');
const curMap = () => F ? F.map : W0.map;
function drawBg() {
  const map = curMap(), k = [W, HH, Z, OX, OY, G.r, G.mx, G.my, F ? F.id : 0].join(); if (k === bgKey) return; bgKey = k;
  bg.width = cv.width; bg.height = cv.height; const c = bg.getContext('2d'), R = REGIONS[G.r], r = rng32(G.r * 77 + G.mx * 5 + G.my);
  c.scale(DPR, DPR); c.fillStyle = R.out; c.fillRect(0, 0, W, HH); c.translate(OX, OY); c.scale(Z, Z);
  const U = Math.ceil(W / 64 / Z) + 2, V0 = -Math.ceil(OY / 16 / Z) - 2, V1 = Math.ceil((HH - OY) / 16 / Z) + 3, deco = [];
  for (let v = V0; v <= V1; v++) for (let u = -U * 1; u <= U; u++) if ((u + v) % 2 === 0) {
    const x = (u + v) / 2, y = (v - u) / 2, X = u * 32, Y = v * 16;
    if (inGrid(x, y)) {
      const t = map.get(K(x, y));
      if (t === 2) { diamond(c, X, Y, 1.02); c.fillStyle = R.liq; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(20,10,40,.28)'; c.beginPath(); c.moveTo(X - 33, Y); c.lineTo(X, Y - 17); c.lineTo(X + 33, Y); c.lineTo(X, Y - 9); c.fill(); line(c, `M${X - 10} ${Y + 4}q5-3 10 0t10 0`, 'rgba(255,255,255,.4)', 1.6); c.restore(); }
      else { diamond(c, X, Y, 1.015); c.fillStyle = (x + y) & 1 || (x & 1) ? R.g[0] : R.g[1]; c.fill(); if (r() < .14) { c.fillStyle = sh(R.g[1], r() < .5 ? -.16 : .2); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(X - 10 + r() * 20, Y - 4 + r() * 8, 2.6, 1.3, 0, 0, 7); c.fill(); } } }
    } else { if (r() < .3) { diamond(c, X, Y, 1.02); c.fillStyle = sh(R.out, r() < .5 ? -.05 : .05); c.fill(); } const edge = Math.abs(u) <= GU + 1 && v >= -1 && v <= GV + 1; if (r() < (edge ? .06 : .13)) deco.push([X, Y, R.dec[r() * 3 | 0], .8 + r() * .5]); }
  }
  // borde del tablero
  c.strokeStyle = sh(R.side, -.1); c.globalAlpha = .55; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
  for (const q of CELLS) { const X = (q.x - q.y) * 32, Y = (q.x + q.y) * 16; for (const [d, a, b] of [[[1, 0], [32, 0], [0, 16]], [[0, 1], [0, 16], [-32, 0]], [[-1, 0], [-32, 0], [0, -16]], [[0, -1], [0, -16], [32, 0]]]) if (!inGrid(q.x + d[0], q.y + d[1])) { c.moveTo(X + a[0], Y + a[1]); c.lineTo(X + b[0], Y + b[1]); } }
  c.stroke(); c.globalAlpha = 1;
  for (const [X, Y, k, s] of deco) { c.save(); c.translate(X, Y); c.globalAlpha = .9; el(c, 6, 0, 22 * s, 7 * s, 'rgba(15,10,35,.2)'); c.scale(s, s); DECOR[k](c, R); c.restore(); }
}
const FX = []; // textos flotantes, proyectiles y destellos
let HOV = null, SEL = null, busy = false, placing = null, AUTO = false, REACH = null;
const human = u => u && u.hero && !AUTO;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(60, now - (clock || now)); clock = now; T = now;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (mode === 'title') return drawTitle();
  if (mode === 'world' && !W0.map) return;
  if (mode === 'world') stepWorld(dt);
  drawBg(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0); ctx.setTransform(DPR * Z, 0, 0, DPR * Z, OX * DPR, OY * DPR);
  if (F) drawMarks(); else drawExits();
  const L = [], map = curMap(), R = REGIONS[G.r], OD = R.dec.filter(d => d !== 'flor' && d !== 'junco');
  for (const [k, t] of map) if (t === 1) { const x = Math.floor(k / 200) - 40, y = k % 200 - 40; if (F || !W0.objs.some(o => o.x === x && o.y === y)) L.push([x + y - .1, () => { ctx.translate((x - y) * 32, (x + y) * 16 + 5); el(ctx, 4, 0, 26, 10, 'rgba(15,10,35,.22)'); DECOR[OD[(x * 7 + y * 3 & 1023) % OD.length]](ctx, R); }]); }
  if (F) for (const u of F.units) { if (u.v.a > 0) L.push([u.v.x + u.v.y, () => paintUnit(u)]); }
  else {
    const h = W0.hero; L.push([h.vx + h.vy, () => { ctx.translate((h.vx - h.vy) * 32, (h.vx + h.vy) * 16); el(ctx, 0, 0, 18, 8, 'rgba(15,10,35,.3)'); if (h.flip) ctx.scale(-1, 1); drawUnit(ctx, lead(), T, { walk: !!W0.path }); }]);
    for (const g of W0.groups) L.push([g.vx + g.vy, () => { ctx.translate((g.vx - g.vy) * 32, (g.vx + g.vy) * 16); if (HOV && HOV.g === g) { diamond(ctx, 0, 0, 1.3); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill(); } g.m.slice(0, 4).forEach((m, i) => { ctx.save(); ctx.translate([0, -26, 24, 2][i] * (g.m.length > 1 ? 1 : 0), [8, -3, -4, -13][i]); el(ctx, 0, 0, 17, 7, 'rgba(15,10,35,.28)'); ctx.scale(g.flip ? -.8 : .8, .8); drawUnit(ctx, m, T + i * 370, { walk: g.path }); ctx.restore(); }); }]);
    for (const o of W0.objs) L.push([o.x + o.y, () => { ctx.translate((o.x - o.y) * 32, (o.x + o.y) * 16); el(ctx, 5, 2, 40, 14, 'rgba(15,10,35,.25)'); NPCS[o.k](ctx, T); label(OBJ[o.k], 0, 27, HOV && HOV.o === o ? '#ffc94d' : '#fff'); }]);
  }
  L.sort((a, b) => a[0] - b[0]); for (const l of L) { ctx.save(); l[1](); ctx.restore(); }
  if (F) for (const u of F.units) if (u.v.a > .5) bars(u);
  drawFX(dt);
}
function label(t, x, y, k = '#fff', s = 14) { ctx.font = `800 ${Math.max(s, 12 / Z)}px "Alegreya Sans",sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(13,37,35,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); ctx.fillStyle = k; ctx.fillText(t, x, y); }
function drawExits() {
  const p = Math.sin(T / 300) * 2.5;
  for (const [d, e] of Object.entries(EXITS)) if (hasExit(d)) { const X = (e.x - e.y) * 32, Y = (e.x + e.y) * 16; diamond(ctx, X, Y, .95); ctx.fillStyle = HOV && HOV.exit === d ? 'rgba(255,201,77,.95)' : 'rgba(255,240,190,.62)'; ctx.fill(); ctx.save(); ctx.translate(X, Y); ctx.rotate({ este: 0, oeste: Math.PI, norte: -Math.PI / 2, sur: Math.PI / 2 }[d]); ctx.scale(1, d === 'norte' || d === 'sur' ? 1.5 : .8); ctx.translate(p * .6, 0); fill(ctx, 'M-8-4H1V-9L11 0L1 9V4H-8Z', '#12312f'); ctx.restore(); }
}
function stepWorld(dt) {
  const h = W0.hero, v = dt / 125;
  const mv = (o, path, sp) => { const c = path[0], dx = c.x - o.vx, dy = c.y - o.vy, d = Math.hypot(dx, dy); if (dx - dy) o.flip = dx - dy < 0; if (d <= v * sp) { o.vx = o.x = c.x; o.vy = o.y = c.y; path.shift(); } else { o.vx += dx / d * v * sp; o.vy += dy / d * v * sp; } };
  if (W0.path) { if (W0.path.length) mv(h, W0.path, 1); if (W0.path && !W0.path.length) arrive(); }
  for (const g of W0.groups) { if (g.path) { mv(g, g.path, .35); if (!g.path.length) g.path = null; } else if ((g.t -= dt) < 0) { g.t = 2500 + Math.random() * 6000; const d = DIRS[Math.random() * 4 | 0], c = { x: g.x + d[0], y: g.y + d[1] }; if (inGrid(c.x, c.y) && !W0.map.get(K(c.x, c.y)) && !W0.groups.some(q => q !== g && dist(q, c) < 3)) g.path = [c]; } }
}
// ---- Combate: marcas del suelo ----
const paint = (x, y, k, s = .93) => { diamond(ctx, (x - y) * 32, (x + y) * 16, s); ctx.fillStyle = k; ctx.fill(); };
function drawMarks() {
  if (placing) { for (const [i, k] of [[0, 'rgba(74,168,255,.6)'], [1, 'rgba(240,80,106,.55)']]) for (const c of F.starts[i]) paint(c.x, c.y, k); return; }
  for (const z of F.zones) if (z.z === 'glyph' || z.owner.side === 0) for (const c of areaCells(['c', z.n], z.x, z.y, z)) paint(c.x, c.y, ELS[z.e].c + (z.z === 'glyph' ? '8c' : '55'));
  const u = F.cur;
  if (u && !F.over && human(u) && !busy) {
    if (SEL) {
      for (const c of SEL.cells) paint(c.x, c.y, c.ok ? 'rgba(74,168,255,.62)' : 'rgba(74,168,255,.2)');
      if (HOV && HOV.c && SEL.cells.some(c => c.ok && c.x === HOV.c.x && c.y === HOV.c.y)) for (const c of areaCells(SEL.sp.a, HOV.c.x, HOV.c.y, u)) paint(c.x, c.y, 'rgba(255,94,66,.8)');
    } else if (REACH) {
      for (const n of REACH.values()) if (n.d) paint(n.x, n.y, 'rgba(255,255,255,.26)');
      const n = HOV && HOV.c && REACH.get(K(HOV.c.x, HOV.c.y)); if (n && n.d) { for (const c of pathTo(n)) paint(c.x, c.y, 'rgba(111,211,92,.85)'); label(String(n.d), (n.x - n.y) * 32, (n.x + n.y) * 16 + 5); }
    }
  }
  for (const u of F.units) if (!u.dead) { const X = (u.v.x - u.v.y) * 32, Y = (u.v.x + u.v.y) * 16; ctx.lineWidth = u === F.cur ? 3.5 : 2; ctx.strokeStyle = u.side ? '#ff4f6a' : '#4ad0ff'; ctx.beginPath(); ctx.ellipse(X, Y, 21, 10.500, 0, 0, 7); ctx.stroke(); if (u === F.cur) { ctx.fillStyle = 'rgba(255,201,77,.55)'; ctx.fill(); } }
}
function paintUnit(u) {
  const v = u.v; ctx.translate((v.x - v.y) * 32, (v.x + v.y) * 16); ctx.globalAlpha = v.a * (F.sum(u, 'inv') ? .4 : 1);
  el(ctx, 0, 0, 18 * u.s, 8 * u.s, 'rgba(15,10,35,.3)');
  if (v.hit > 0) { v.hit--; ctx.translate(Math.sin(v.hit * 2) * 3, 0); }
  if (v.jump) ctx.translate(0, -v.jump); ctx.scale((v.flip ? -1 : 1) * u.s, u.s); drawUnit(ctx, u, T + u.id * 210, { walk: v.walk });
}
function bars(u) {
  const X = (u.v.x - u.v.y) * 32, Y = (u.v.x + u.v.y) * 16 - (u.hero ? 92 : u.boss ? 118 : 74 * u.s), w = u.boss ? 60 : 40, sh = F.sum(u, 'sh');
  if (u.v.hp <= 0) return;
  ctx.fillStyle = '#0d2523'; ctx.beginPath(); ctx.roundRect(X - w / 2 - 2, Y - 2, w + 4, 9, 4); ctx.fill();
  ctx.fillStyle = u.side ? '#f0506a' : '#5fd36a'; ctx.beginPath(); ctx.roundRect(X - w / 2, Y, Math.max(2, w * u.v.hp / u.mhp), 5, 2); ctx.fill();
  if (sh > 0) { ctx.fillStyle = '#d5ecf5'; ctx.fillRect(X - w / 2, Y + 3, Math.min(w, w * sh / u.mhp), 2); }
}
function drawFX(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t += dt; if (f.t < 0) continue; const p = f.t / f.d; if (p >= 1) { FX.splice(i, 1); continue; }
    ctx.save();
    if (f.k === 'txt') { ctx.globalAlpha = p > .7 ? (1 - p) / .3 : 1; label(f.s, f.x, f.y - 34 * Math.sqrt(p), f.c, f.z || 20); }
    if (f.k === 'orb') { const x = f.x0 + (f.x - f.x0) * p, y = f.y0 + (f.y - f.y0) * p - Math.sin(p * Math.PI) * f.h; ctx.globalAlpha = .35; el(ctx, x, y, 13, 13, f.c); ctx.globalAlpha = 1; el(ctx, x, y, 7, 7, f.c); el(ctx, x - 1.500, y - 1.500, 3, 3, '#fff'); }
    if (f.k === 'cell') { ctx.globalAlpha = (1 - p) * .85; diamond(ctx, f.x, f.y, .5 + p * .5); ctx.fillStyle = f.c; ctx.fill(); }
    if (f.k === 'burst') { ctx.globalAlpha = 1 - p; for (let j = 0; j < 7; j++) { const a = j * .9 + f.x; el(ctx, f.x + Math.cos(a) * 34 * p, f.y - 24 + Math.sin(a) * 24 * p, 5 * (1 - p) + 1, 5 * (1 - p) + 1, f.c); } }
    if (f.k === 'slash') { ctx.globalAlpha = 1 - p; ctx.translate(f.x, f.y - 26); ctx.scale(f.fl ? -1 : 1, 1); line(ctx, 'M-20-22C10-20 24 0 14 22', '#fff', 7 * (1 - p) + 1); }
    ctx.restore();
  }
}
const at = u => ({ x: (u.v.x - u.v.y) * 32, y: (u.v.x + u.v.y) * 16 });
const float = (u, s, c, z) => { const p = at(u), n = FX.filter(f => f.k === 'txt' && f.u === u && f.t < 420).length; FX.push({ k: 'txt', u, x: p.x, y: p.y - 66 - n * 19, s, c, z, t: 0, d: 1150 }); };

// ================= Animación de los eventos del motor =================
const wait = ms => new Promise(r => setTimeout(r, ms / G.opt.spd));
function tween(d, f) { return new Promise(r => { const s = performance.now(), D = d / G.opt.spd; const go = () => { const p = Math.min(1, (performance.now() - s) / D); f(p); p < 1 ? (document.hidden ? setTimeout(go, 30) : requestAnimationFrame(go)) : r(); }; go(); }); }
const SNM = { pa: 'PA', pm: 'PM', dp: '% daño', res: '% resist.', crit: '% crít.', ran: 'alcance' };
const ini = u => { u.v = { x: u.x, y: u.y, hp: u.hp, a: 1, flip: u.side === 1, hit: 0, jump: 0 }; };
async function play(evs) {
  for (const e of evs) {
    const u = e.u;
    if (e.t === 'move') { u.v.walk = 1; for (const c of e.path) { const a = { x: u.v.x, y: u.v.y }; const s = (c.x - c.y) - (a.x - a.y); u.v.flip = s < 0; await tween(130, p => { u.v.x = a.x + (c.x - a.x) * p; u.v.y = a.y + (c.y - a.y) * p; }); } u.v.walk = 0; }
    else if (e.t === 'cast') {
      const a = at(u), X = (e.x - e.y) * 32, Y = (e.x + e.y) * 16, k = (e.sp.fx.find(f => f.e) || {}).e, c = k ? ELS[k].c : e.sp.fx[0].k === 'heal' ? '#ff9cc4' : '#ffe9a8';
      if (X !== a.x) u.v.flip = X < a.x;
      FX.push({ k: 'txt', x: a.x, y: a.y - 92 * u.s, s: e.sp.n, c: '#fff4cf', z: 17, t: 0, d: 1000 }); if (e.crit) float(u, '¡Crítico!', '#ffc94d', 18); snd('cast');
      const d = Math.abs(e.x - u.v.x) + Math.abs(e.y - u.v.y);
      if (d > 1 && !e.sp.free) { FX.push({ k: 'orb', x0: a.x, y0: a.y - 28, x: X, y: Y - 22, h: 14 + d * 5, c, t: 0, d: (150 + d * 28) / G.opt.spd }); await wait(150 + d * 28); }
      else if (d === 1) { FX.push({ k: 'slash', x: X, y: Y, fl: X < a.x, t: 0, d: 260 }); await tween(130, p => { u.v.jump = Math.sin(p * Math.PI) * 9; }); u.v.jump = 0; } else await wait(160);
      if (e.sp.a) for (const q of e.cells) FX.push({ k: 'cell', x: (q.x - q.y) * 32, y: (q.x + q.y) * 16, c, t: 0, d: 420 });
    }
    else if (e.t === 'dmg') { u.v.hp = e.hp; u.v.hit = 12; float(u, e.v ? '−' + fmt(e.v) : 'Absorbido', e.v ? (e.crit ? '#ffc94d' : sh(ELS[e.e].c, .35)) : '#d5ecf5', e.crit ? 27 : 21); snd('hit'); hud(); await wait(110); }
    else if (e.t === 'heal') { u.v.hp = e.hp; float(u, '+' + fmt(e.v), '#ff9cc4', 21); snd('heal'); await wait(80); }
    else if (e.t === 'shield') { float(u, 'Escudo ' + fmt(e.v), '#d5ecf5', 16); }
    else if (e.t === 'buff') { const b = e.b; float(u, b.s === 'dot' ? 'Envenenado' : b.s === 'inv' ? 'Invisible' : (b.v > 0 ? '+' : '−') + Math.abs(b.v) + ' ' + (SNM[b.s] || b.s), b.v < 0 || b.s === 'dot' ? '#ffb59e' : '#c8f5a8', 16); await wait(50); }
    else if (e.t === 'push') { const a = { x: u.v.x, y: u.v.y }, b = { x: u.x, y: u.y }; await tween(170, p => { u.v.x = a.x + (b.x - a.x) * p; u.v.y = a.y + (b.y - a.y) * p; }); }
    else if (e.t === 'tp') { const X = u.x, Y = u.y; const p = at(u); FX.push({ k: 'burst', x: p.x, y: p.y, c: '#8ff5e2', t: 0, d: 400 }); await tween(110, p => u.v.a = 1 - p * .9); u.v.x = X; u.v.y = Y; await tween(110, p => u.v.a = .1 + p * .9); u.v.a = 1; }
    else if (e.t === 'summon') { ini(u); u.v.a = 0; const p = at(u); FX.push({ k: 'burst', x: p.x, y: p.y, c: '#ffe9a8', t: 0, d: 500 }); await tween(220, p => u.v.a = p); }
    else if (e.t === 'boom') { for (const q of areaCells(['c', e.n], e.x, e.y, e)) FX.push({ k: 'cell', x: (q.x - q.y) * 32, y: (q.x + q.y) * 16, c: ELS[e.e].c, t: 0, d: 500 }); await wait(180); }
    else if (e.t === 'die') { snd('die'); const p = at(u); FX.push({ k: 'burst', x: p.x, y: p.y, c: u.side ? '#ffb59e' : '#c8e8f5', t: 0, d: 600 }); await tween(240, p => u.v.a = 1 - p); u.v.a = 0; hud(); }
    else if (e.t === 'turn') { if (u.dead) continue; if (human(u)) { snd('turn'); } else await wait(140); }
  }
}

// ================= Combate =================
let FID = 0, DUN = null, FIGHT = null;
function startFight(foes, o = {}) {
  const run = DUN; close(); DUN = run; $('#toasts').textContent = ''; SEL = null; AUTO = AUTO && !!o.keep;
  const hs = party().map(heroUnit); if (o.hp) hs.forEach((u, i) => { u.hp = Math.max(1, Math.round(u.mhp * o.hp[i])); });
  F = new Fight(o.map || W0.map, hs, foes); F.id = ++FID; F.units.forEach(ini); FX.length = 0;
  FIGHT = { ...o, foes, hs, ch: CHALLENGES[Math.random() * CHALLENGES.length | 0], lost: false }; mode = 'fight'; busy = false; REACH = null; placing = { sel: hs[0] };
  document.body.classList.add('infight'); $('#chal').hidden = false; $('#chal').innerHTML = `Reto: <b>${FIGHT.ch.n}</b><br>${FIGHT.ch.d}`;
  hud(); layout(); if (!G.wins) toast('Elige tu casilla azul y pulsa «¡A luchar!»');
}
async function beginFight() { if (!placing) return; const me = F; placing = null; F.units.forEach(ini); const ev = F.start(); busy = true; hud(); await play(ev); if (F !== me) return; busy = false; pump(); }
let pumping = null;
async function pump() {
  if (!F || pumping === F) return; const me = pumping = F;
  try {
    while (F === me && !F.over) {
      const u = F.cur;
      if (human(u)) { if (u.dead) { await endTurn(); continue; } refresh(); return; }
      busy = true; hud();
      for (let n = 0; n < 25 && F === me && !F.over && F.cur === u && !u.dead; n++) { if (human(u)) break; const e = F.auto(u); if (!e) break; await play(e); await wait(90); }
      if (F !== me) return; if (human(u) && !u.dead && !F.over) { busy = false; continue; }
      if (!F.over) await endTurn();
    }
    if (F === me && F.over) finish();
  } finally { if (pumping === me) pumping = null; if (F === me && !F.over) busy = false; }
}
async function endTurn() { const me = F; SEL = null; REACH = null; busy = true; F.next(); const e = F.take(); hud(); await play(e); if (F === me) busy = false; }
function refresh() { REACH = F && human(F.cur) ? F.reach(F.cur) : null; if (SEL) pick(F.usable(F.cur, SEL.sp) ? SEL.i : -1); hud(); }
async function act(ev) { if (!ev.length) return; const me = F; busy = true; REACH = null; hud(); await play(ev); if (F !== me) return; busy = false; if (F.over || F.cur.dead) pump(); else refresh(); }
function pick(i) {
  const u = F && F.cur; SEL = null; if (i < 0 || !human(u) || busy || placing) return hud();
  const sp = u.spells[i]; if (!sp) return;
  if (!F.usable(u, sp)) { toast(u.cds[sp.n] > 0 ? `Listo en ${u.cds[sp.n]} turno${u.cds[sp.n] > 1 ? 's' : ''}` : u.pa < sp.ap ? 'No tienes suficientes PA' : 'Ya no puedes usarlo este turno'); return hud(); }
  SEL = { i, sp, cells: CELLS.filter(c => F.inRange(u, sp, c.x, c.y)).map(c => ({ ...c, ok: F.canCast(u, sp, c.x, c.y) })) }; hud();
}
async function userEnd() { if (F && !placing && !busy && human(F.cur) && !F.over) { await endTurn(); pump(); } }
function finish() {
  const o = FIGHT, win = F.over.win, hs = o.hs, ch = o.ch, tot = hs.reduce((a, u) => a + u.hp, 0) / hs.reduce((a, u) => a + u.mhp, 0);
  const okc = win && (ch.id === 'rapido' ? F.round <= 5 : ch.id === 'sano' ? tot > .6 : F.round <= 8 && hs.every(u => !u.dead)), k = okc ? 1.25 : 1;
  const heroes = party(), foes = o.foes, rows = []; let html = '', loot = [], gold = 0; const res = {};
  if (win) {
    snd('win'); G.wins++;
    for (const m of foes) { G.kills[m.mob] = (G.kills[m.mob] || 0) + 1; gold += (6 + m.lvl * 1.6) * (m.boss ? 6 : 1) * k; const n = m.boss ? 2 : (Math.random() < .75) + (Math.random() < .2); if (n) res[m.mob] = (res[m.mob] || 0) + n; if (m.boss) { loot.push(rollItem(m.lvl, Math.random, 2)); loot.push(rollItem(m.lvl, Math.random, 1)); } else if (Math.random() < .13 * k) loot.push(rollItem(m.lvl, Math.random)); }
    gold = Math.round(gold); G.gold += gold; for (const i in res) G.res[i] = (G.res[i] || 0) + res[i];
    for (const it of loot) if (G.inv.length < 200) G.inv.push(it); else { G.gold += Math.round(itemPrice(it) / 4); }
    for (const h of heroes) { const a = h.lvl, x = fightXp(foes, h.lvl, heroStats(h).sab) * k / (1 + .35 * (heroes.length - 1)); const up = gainXp(h, x); const ns = CLS[h.cls].sp.filter((_, i) => SPELL_LV[i] > a && SPELL_LV[i] <= h.lvl); rows.push({ h, x, up, ns }); }
    if (rows.some(r => r.up)) setTimeout(() => snd('lvl'), 600);
  } else snd('lose');
  const hp = hs.map(u => u.dead ? .25 : Math.min(1, u.hp / u.mhp + .4)); F = null; mode = 'world'; AUTO = AUTO && win && !!DUN; busy = false; document.body.classList.remove('infight'); $('#chal').hidden = true;
  if (win && o.group) W0.groups = W0.groups.filter(g => g !== o.group);
  let next = '';
  if (DUN) { if (win && DUN.room < 3) { DUN.hp = hp; next = `<button class="btn go" data-a="room">Pasar a la sala ${DUN.room + 1}</button>`; } else if (!win || DUN.room >= 3) DUN = null; }
  if (!win) { DUN = null; G.mx = G.my = 1; G.x = 8; G.y = 9; }
  enterMap(); save(); layout();
  html = win ? `<div class="mobs">${rows.map(r => `<div style="width:auto;padding:8px 16px">${fc(r.h, 76)}<br><b>${esc(r.h.name)}</b><br>+${fmt(r.x)} XP${r.up ? `<div class="up"><b>¡Nivel ${r.h.lvl}!</b></div>` : ''}<div class="meter xp"><i style="width:${r.h.lvl >= MAXLV ? 100 : r.h.xp / xpNeed(r.h.lvl) * 100}%"></i><span>Nivel ${r.h.lvl}</span></div>${r.ns.map(s => `<div class="gold">Nuevo: ${s.n}</div>`).join('')}</div>`).join('')}</div>
    <p>${okc ? `<b class="up">Reto «${ch.n}» superado: +25 % de recompensas.</b>` : `<span class="mut">Reto «${ch.n}» fallado.</span>`} Ganas <span class="gold">${fmt(gold)} coronas</span>.</p>
    ${Object.keys(res).length ? `<p>${Object.entries(res).map(([i, n]) => `${n} × ${resName(i)}`).join(' · ')}</p>` : ''}
    ${loot.length ? `<div class="mobs">${loot.map(i => `<div style="border:2px solid ${QUAL[i.q].c}"><span style="display:block;height:44px">${itIcon(i).replace('<svg', '<svg width="40" height="40"')}</span>${itemName(i)}<br><small style="color:${QUAL[i.q].c}">${QUAL[i.q].n}, nivel ${TIERS[i.t]}</small></div>`).join('')}</div>` : ''}
    <div class="row">${next}<button class="btn ${next ? '' : 'go'}" data-a="close">${next ? 'Salir de la mazmorra' : 'Seguir'}</button>${rows.some(r => r.h.pts) ? '<button class="btn" data-a="pj">Repartir puntos</button>' : ''}</div>`
    : `<p>El grupo despierta en ${REGIONS[G.r].camp}, con el orgullo dolorido y todas sus cosas. No has perdido nada.</p><p class="mut">Pistas: reparte tus puntos, compra o forja equipo de tu nivel y prueba con grupos más bajos. También puedes sumar hasta dos héroes más al grupo.</p><div class="row"><button class="btn go" data-a="close">Seguir</button><button class="btn" data-a="pj">Personaje</button></div>`;
  open(win ? 'Victoria' : 'Derrota', html);
}
function dungeon(room) {
  const r = G.r, foes = room < 3 ? genGroup(r, regHi(r) - 4, regHi(r) - 1, G.party.length, Math.random).map(q => mobUnit(r, q.i, q.l)) : bossGroup(r, G.party.length);
  DUN = { ...(DUN || {}), room }; startFight(foes, { map: genMap(5000 + r * 11 + room, true), hp: room > 1 ? DUN.hp : null, keep: 1 });
}

// ================= HUD =================
const spState = (u, sp) => u.cds[sp.n] > 0 ? u.cds[sp.n] : '';
function hud() {
  const H = $('#hud'); H.hidden = mode === 'title'; if (H.hidden) return; const bar = $('#bar'); FACE = [];
  const R = REGIONS[G.r], lv = mapLv(G.r, G.mx, G.my), bh = bar.offsetHeight;
  $('#pname').textContent = isCamp() ? R.camp : R.n;
  $('#psub').innerHTML = (isCamp() ? R.n : `Niveles ${lv[0]}–${lv[1]}`) + ` · <span class="gold">${fmt(G.gold)} coronas</span>`;
  $('#mini').innerHTML = [0, 1, 2].flatMap(y => [0, 1, 2].map(x => { const l = mapLv(G.r, x, y), here = x === G.mx && y === G.my; return `<button data-m="${x},${y}" class="${here ? 'here' : ''}" aria-label="${l ? `Zona de nivel ${l[0]} a ${l[1]}` : 'Campamento'}" title="${l ? `Niveles ${l[0]}–${l[1]}${x === 2 && !y ? ', mazmorra' : ''}` : 'Campamento'}">${!l ? svg('reliquia', here ? '#12312f' : '#ffc94d') : x === 2 && !y ? svg('dot', here ? '#12312f' : '#ff8a75') : ''}</button>`; })).join('');
  if (F) {
    const u = placing ? placing.sel : human(F.cur) ? F.cur : F.units.find(w => w.hero && !w.dead) || FIGHT.hs[0], mine = human(F.cur) && !placing && F.cur === u;
    $('#line').innerHTML = (placing ? F.units : F.order).filter(w => !w.dead).slice(0, 16).map(w => `<button data-u="${w.id}" class="${w.side ? 'f' : ''} ${!placing && w === F.cur ? 'cur' : ''}" aria-label="${esc(w.name)}">${fc(w, 46)}<i style="width:${w.v.hp / w.mhp * 100}%"></i></button>`).join('');
    const sh = F.sum(u, 'sh');
    bar.className = 'fight'; bar.innerHTML = `<div class="me">${fc(u, 64)}<div><div class="nm">${esc(u.name)}</div><div class="meter"><i style="width:${Math.max(0, u.v.hp / u.mhp * 100)}%"></i><i class="sh" style="width:${Math.min(100, sh / u.mhp * 100)}%"></i><span>${fmt(u.v.hp)}/${fmt(u.mhp)}${sh ? ` +${fmt(sh)}` : ''}</span></div></div><div class="pts"><b>${placing ? u.mpa : u.pa ?? u.mpa}<small>PA</small></b><b>${placing ? u.mpm : u.pm ?? u.mpm}<small>PM</small></b></div></div>
      <div class="sps">${u.spells.map((s, i) => `<button class="sp ${SEL && SEL.i === i ? 'on' : ''} ${mine && F.usable(u, s) ? '' : 'no'}" data-s="${i}" aria-label="${s.n}, ${s.ap} PA">${spIcon(s)}<u>${s.ap}</u>${spState(u, s) ? `<em>${spState(u, s)}</em>` : ''}</button>`).join('')}</div>
      <div class="acts">${placing ? '<button class="btn go" data-a="fight">¡A luchar!</button>' : `<button class="btn go" data-a="end" ${mine && !busy ? '' : 'disabled'}>Pasar turno</button>`}<button class="btn" data-a="auto" aria-pressed="${AUTO}" style="${AUTO ? 'background:var(--gold);color:#2f2205' : ''}">Auto</button><button class="btn" data-a="spd" aria-label="Velocidad">×${G.opt.spd}</button>${placing ? '' : '<button class="btn" data-a="flee" aria-label="Rendirse">Rendirse</button>'}</div>`;
    bar._u = u;
  } else {
    const h = lead(), s = heroStats(h); $('#line').innerHTML = '';
    const M = [['pj', 'Personaje', 'pj', party().some(h => h.pts)], ['spells', 'Hechizos', 'libro'], ['inv', 'Inventario', 'bolsa'], ['quests', 'Misiones', 'mis', quests().some(q => q.done && !q.got)], ['map', 'Mapa', 'mapa'], ['team', 'Grupo', 'grupo'], ['cfg', 'Ajustes', 'cfg']];
    bar.className = 'world'; bar.innerHTML = `<div class="me">${fc(h, 64)}<div><div class="nm">${esc(h.name)}</div><div class="meter xp" title="Experiencia"><i style="width:${h.lvl >= MAXLV ? 100 : h.xp / xpNeed(h.lvl) * 100}%"></i><span>Nivel ${h.lvl}</span></div></div></div><nav class="menu">${M.map(([a, n, i, d]) => `<button data-a="${a}" class="${d ? 'dot' : ''}">${svg(i, '#ffe7a8')}${n}</button>`).join('')}</nav>`;
  }
  faces(H); if (bar.offsetHeight !== bh) layout();
}

// ================= Descripciones =================
const ZN = { c: 'círculo', x: 'cruz', l: 'línea' };
function fxText(f, u, FF) {
  const el = f.e && `<b style="color:${ELS[f.e].c}">${ELS[f.e].n}</b>`, on = f.self ? ' para ti' : '', c = Fight.prototype, best = c.best(u), tn = t => `${t} turno${t > 1 ? 's' : ''}`;
  if (f.k === 'dmg' || f.k === 'dot') { const d = f.p * u.du * c.power(u, f.e) + u.fl * f.p / 3, w = f.k === 'dot' ? 0 : f.w ?? .12; return f.k === 'dot' ? `Veneno: ${fmt(d)} de ${el} por turno, ${tn(f.t)}` : `${fmt(d * (1 - w))}–${fmt(d * (1 + w))} de ${el}${f.ls ? `, roba el ${f.ls * 100} % en vida` : ''}`; }
  if (f.k === 'heal') return `Cura ${fmt(f.p * u.du * Math.max(best * .8, c.power(u, 'f')))} puntos de vida${on}`;
  if (f.k === 'shield') return `Escudo de ${fmt(f.p * u.du * best * .62)}${on}, ${tn(f.t)}`;
  if (f.k === 'buff') return f.s === 'inv' ? `Invisible ${tn(f.t)}` : `${f.v > 0 ? '+' : '−'}${Math.abs(f.v)} ${SNM[f.s]}${f.foe ? ' al enemigo' : on}, ${tn(f.t)}`;
  if (f.k === 'zone') return `${f.z === 'trap' ? 'Trampa' : `Glifo (${tn(f.t)})`} de radio ${f.n}: ${f.fx.map(q => fxText(q, u)).join('; ')}`;
  if (f.k === 'sum') return f.mob ? 'Llama a un aliado' : `Invoca: ${SUMMONS[f.id].n}`;
  return { push: `Empuja ${f.n} casillas`, pull: `Atrae ${f.n} casillas`, rpa: `Quita ${f.n} PA`, rpm: `Quita ${f.n} PM`, tp: 'Te teletransporta', swap: 'Intercambia posiciones', cost: `Te cuesta un ${f.v} % de vida` }[f.k];
}
function spText(sp, u) {
  const r = sp.r[1] ? sp.r[0] === sp.r[1] ? `alcance ${sp.r[1]}` : `alcance ${sp.r[0]}–${sp.r[1] + (sp.r[1] > 1 ? u.ran : 0)}` : 'sobre ti';
  return `<span class="mut">${[`${sp.ap} PA`, r, sp.a && `${ZN[sp.a[0]]} de ${sp.a[1]}`, sp.lin && 'en línea', sp.nl && 'sin línea de visión', sp.cd && `recarga ${sp.cd}`, sp.pt && `${sp.pt} por turno`].filter(Boolean).join(' · ')}</span><br>${sp.fx.map(f => fxText(f, u)).join('. ')}.`;
}
function unitTip(u) {
  let h = `<b>${esc(u.name)}</b> <span class="mut">nivel ${u.lvl}</span><br>${fmt(u.v ? u.v.hp : u.hp)}/${fmt(u.mhp)} vida · ${u.mpa} PA · ${u.mpm} PM`;
  if (F && SEL && human(F.cur) && u !== F.cur) { const d = SEL.sp.fx.filter(f => f.k === 'dmg'); if (d.length && u.side === 1) { const w = d[0].w ?? .12, t = d.reduce((a, f) => a + F.calc(F.cur, f, u), 0); h += `<br><b class="gold">${SEL.sp.n}: ${fmt(t * (1 - w))}–${fmt(t * (1 + w))}</b>`; } }
  if (u.side === 1) h += `<br><span class="mut">Resistencias:</span> ${Object.keys(ELS).map(e => `<span style="color:${ELS[e].c}">${ELS[e].n} ${u.res[e]} %</span>`).join(' ')}`;
  const b = (u.buffs || []).filter(b => b.s !== 'sh'); if (b.length) h += `<br>${b.map(b => b.s === 'dot' ? `${b.n} (${fmt(b.v)})` : b.s === 'inv' ? 'Invisible' : `${b.v > 0 ? '+' : '−'}${Math.abs(b.v)} ${SNM[b.s]}`).join(', ')}`;
  return h;
}
function tip(html, x, y) { const t = $('#tip'); if (!html) { t.hidden = true; return; } t.innerHTML = html; t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = clamp(x + 16, 8, W - w - 8) + 'px'; t.style.top = clamp(y - h - 14, 8, HH - h - 8) + 'px'; }

// ================= Paneles =================
let onPanel = null, VIEW = null, back = null;
function open(t, html, fn) { $('#ptitle').textContent = t; const b = $('#pbody'), st = $('#veil').hidden ? 0 : b.scrollTop; b.innerHTML = html; faces(b); FACE = []; $('#veil').hidden = false; onPanel = fn || null; b.scrollTop = VIEW === t ? st : 0; if (VIEW !== t) $('#pclose').focus({ preventScroll: true }); VIEW = t; tip(); }
function close() { if (mode === 'title' && !G) { G = null; } $('#veil').hidden = true; VIEW = null; if (DUN && !F) DUN = null; if (mode !== 'title') hud(); }
let who = 0; const hero = () => { if (!G.party.includes(who)) who = G.party[0]; return G.heroes[who]; };
const tabsHero = () => G.party.length > 1 ? `<div class="tabs">${G.party.map(i => `<button class="btn sm" data-who="${i}" aria-pressed="${i === who}">${esc(G.heroes[i].name)}</button>`).join('')}</div>` : '';
const STI = { vit: ['vit', '#f0506a'], sab: ['sab', '#d6b3ff'], fue: ['t', ELS.t.c], int: ['f', ELS.f.c], sue: ['a', ELS.a.c], agi: ['v', ELS.v.c] };
const P = {
  pj() {
    const h = hero(), s = heroStats(h), c = CLS[h.cls];
    open('Personaje', `${tabsHero()}<div class="cols"><div><div class="stage">${fc(h, 190, 1)}</div><h3>${esc(h.name)}</h3><p>${c.n}, nivel ${h.lvl}. ${h.lvl < MAXLV ? `Faltan ${fmt(xpNeed(h.lvl) - h.xp)} XP para subir.` : 'Has llegado al nivel máximo.'}</p><p><b>${c.pas[0]}.</b> ${c.pas[1]}</p></div>
    <div><div class="row sb"><h3>${h.pts} puntos por repartir</h3></div>${Object.keys(STATS).map(k => `<div class="st">${svg(...STI[k])}<div>${STATS[k].n}<small>${STATS[k].d}${k !== 'vit' && k !== 'sab' && statCost(h.base[k]) > 1 ? `. Cuesta ${statCost(h.base[k])}` : ''}</small></div><b>${fmt(s[k])}</b><button class="btn sm" data-st="${k}" data-n="1" ${h.pts ? '' : 'disabled'} aria-label="Sumar 1 a ${STATS[k].n}">+1</button><button class="btn sm" data-st="${k}" data-n="10" ${h.pts ? '' : 'disabled'} aria-label="Sumar 10 a ${STATS[k].n}">+10</button></div>`).join('')}
    <div class="row" style="margin-top:12px"><button class="btn go" data-rec="1" ${h.pts ? '' : 'disabled'}>Reparto recomendado</button><button class="btn" data-rst="1">Reiniciar puntos</button></div>
    <div class="kv">${[['Vida', s.hp], ['PA', s.pa], ['PM', s.pm], ['Potencia', s.pow], ['Daños', s.fl], ['Crítico', s.crit + ' %'], ['Resistencia', s.res + ' %'], ['Alcance', '+' + s.ran], ['Iniciativa', s.ini]].map(([a, b]) => `<div><span class="mut">${a}</span><b>${typeof b === 'number' ? fmt(b) : b}</b></div>`).join('')}</div></div></div>`, d => {
      if (d.st) { for (let i = 0; i < +d.n; i++) { const c = d.st === 'vit' || d.st === 'sab' ? 1 : statCost(h.base[d.st]); if (h.pts < c) break; h.pts -= c; h.base[d.st]++; } }
      else if (d.rec) autoStats(h); else if (d.rst) { for (const k in h.base) h.base[k] = 0; h.pts = (h.lvl - 1) * 5; } else return;
      save(); P.pj();
    });
  },
  spells() {
    const h = hero(), u = heroUnit(h), c = CLS[h.cls];
    open('Hechizos', `${tabsHero()}<p><b>${c.pas[0]}</b> (pasiva). ${c.pas[1]}</p><div class="spl">${c.sp.map((s, i) => `<div class="${h.lvl < SPELL_LV[i] ? 'lock' : ''}"><span class="sp">${spIcon(s)}<u>${s.ap}</u></span><div><b>${s.n}</b> ${h.lvl < SPELL_LV[i] ? `<span class="gold">Nivel ${SPELL_LV[i]}</span>` : ''}<p>${spText(s, u)}</p></div></div>`).join('')}</div>`);
  },
  inv(sel) {
    const h = hero(), it = sel && (sel.eq ? h.eq[sel.eq] : G.inv[sel.i]), F0 = P.fil || '';
    const cell = (i, a, on) => `<button class="it ${on ? 'sel' : ''}" style="--q:${QUAL[i.q].c}" ${a} aria-label="${itemName(i)}">${itIcon(i)}<small>${TIERS[i.t]}</small></button>`, s = heroStats(h);
    let det = '<p class="mut">Toca un objeto para ver sus detalles.</p>';
    if (it) { const cur = sel.eq ? null : h.eq[it.s], a = itemStats(it), b = cur ? itemStats(cur) : {}, ok = h.lvl >= TIERS[it.t];
      det = `<h3 style="color:${QUAL[it.q].c}">${itemName(it)}</h3><p>${QUAL[it.q].n} ${IEL[it.e]}, nivel ${TIERS[it.t]}</p>${[...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => { const d = (a[k] || 0) - (b[k] || 0); return `<div>${a[k] || 0} ${SN[k]} ${!sel.eq && d ? `<b class="${d > 0 ? 'up' : 'dn'}">(${d > 0 ? '+' : '−'}${Math.abs(d)})</b>` : ''}</div>`; }).join('')}<div class="row" style="margin-top:10px">${sel.eq ? `<button class="btn" data-off="${sel.eq}">Quitar</button>` : `<button class="btn go" data-on="${sel.i}" ${ok ? '' : 'disabled'}>${ok ? 'Equipar' : `Requiere nivel ${TIERS[it.t]}`}</button><button class="btn" data-sell="${sel.i}">Vender por ${fmt(itemPrice(it) / 4)}</button>`}</div>`; }
    const list = G.inv.map((x, i) => [x, i]).filter(([x]) => !F0 || x.s === F0).sort((a, b) => b[0].t - a[0].t || b[0].q - a[0].q), rs = Object.entries(G.res).filter(r => r[1]);
    open('Inventario', `${tabsHero()}<div class="cols"><div><h3>Equipo</h3><div class="eq">${Object.keys(SLOTS).map(k => h.eq[k] ? cell(h.eq[k], `data-eq="${k}"`, sel && sel.eq === k) : `<div class="it empty" title="${SLOTS[k].n}">${svg(k, '#7fa9a2')}</div>`).join('')}</div><div class="row" style="margin:10px 0"><button class="btn go" data-best="1">Equipar lo mejor</button></div>${s.sets.map(([t, n, b]) => `<p><b class="gold">Conjunto ${SETS[t]} (${n}/8)</b><br>${Object.entries(b).map(([k, v]) => `+${v} ${SN[k]}`).join(', ')}</p>`).join('') || '<p class="mut">Con tres piezas del mismo conjunto obtienes bonificaciones; con seis, +1 PM, y con ocho, +1 PA.</p>'}<div class="card">${det}</div></div>
    <div><div class="row sb"><h3>Bolsa (${G.inv.length}/200)</h3><select id="fil" aria-label="Filtrar por tipo"><option value="">Todo</option>${Object.keys(SLOTS).map(k => `<option value="${k}" ${F0 === k ? 'selected' : ''}>${SLOTS[k].n}</option>`).join('')}</select></div><div class="bag">${list.map(([x, i]) => cell(x, `data-i="${i}"`, sel && sel.i === i)).join('') || '<p class="mut" style="grid-column:1/-1">Vacía. Vence monstruos, compra en el mercado o usa la forja.</p>'}</div><h3 style="margin-top:14px">Recursos</h3><p>${rs.map(([k, n]) => `${n} × ${resName(k)}`).join(' · ') || '<span class="mut">Los sueltan los monstruos y sirven para forjar.</span>'}</p></div></div>`, d => {
      if (d.eq) return P.inv({ eq: d.eq }); if (d.i) return P.inv({ i: +d.i });
      if (d.on) { const x = G.inv.splice(+d.on, 1)[0]; if (h.eq[x.s]) G.inv.push(h.eq[x.s]); h.eq[x.s] = x; } else if (d.off) { G.inv.push(h.eq[d.off]); delete h.eq[d.off]; }
      else if (d.sell) { G.gold += Math.round(itemPrice(G.inv.splice(+d.sell, 1)[0]) / 4); } else if (d.best) best(h); else return;
      snd('ui'); save(); P.inv();
    });
    $('#fil').onchange = e => { P.fil = e.target.value; P.inv(); };
  },
  shop(tab = 'buy') {
    const h = hero(), tiers = TIERS.map((T, i) => [T, i]).filter(([T]) => T <= Math.max(1, h.lvl) && T <= regHi(G.r) + 1), top = tiers.slice(-3).reverse();
    P.tier = top.some(t => t[1] === P.tier) ? P.tier : top[0][1]; P.el = P.el || CLS[h.cls].els[0]; const t = P.tier, e = P.el;
    const ctrl = `<div class="row" style="margin-bottom:12px"><select id="tier" aria-label="Conjunto">${top.map(([T, i]) => `<option value="${i}" ${i === t ? 'selected' : ''}>Nivel ${T}: conjunto ${SETS[i]}</option>`).join('')}</select><select id="iel" aria-label="Elemento">${Object.entries(IEL).map(([k, n]) => `<option value="${k}" ${k === e ? 'selected' : ''}>${n[0].toUpperCase() + n.slice(1)}</option>`).join('')}</select></div>`;
    const row = (it, r) => `<div class="q"><div class="row" style="flex-wrap:nowrap"><span class="it" style="width:48px;flex:none">${itIcon(it)}</span><div><b>${itemName(it)}</b><br><span class="mut">${Object.entries(itemStats(it)).map(([k, v]) => `${v} ${SN[k]}`).join(', ')}</span>${r}</div></div>`;
    let b = '';
    if (tab === 'sell') { const n = q => G.inv.filter(i => i.q <= q), v = q => fmt(n(q).reduce((a, i) => a + Math.round(itemPrice(i) / 4), 0)); b = `<p>Vende aquí lo que no uses. Lo que llevas puesto no se toca.</p><div class="row">${[0, 1, 2].map(q => `<button class="btn" data-bulk="${q}" ${n(q).length ? '' : 'disabled'}>${['Todo lo común', 'Común y raro', 'Todo hasta épico'][q]}: ${n(q).length} por ${v(q)}</button>`).join('')}</div>`; }
    else b = ctrl + Object.keys(SLOTS).map(s => { const it = { t, s, e, q: 0 };
      if (tab === 'buy') { const p = itemPrice(it); return row(it, '') + `<button class="btn sm go" data-buy="${s}" ${G.gold >= p ? '' : 'disabled'}>${fmt(p)}</button></div>`; }
      const c = recipe(t, s), ok = G.gold >= c.gold && c.res.every(([k, n]) => (G.res[k] || 0) >= n); return row(it, `<br>${c.res.map(([k, n]) => `<span class="${(G.res[k] || 0) >= n ? 'up' : 'dn'}">${G.res[k] || 0}/${n} ${resName(k)}</span>`).join(' · ')}`) + `<button class="btn sm go" data-craft="${s}" ${ok ? '' : 'disabled'}>Forjar (${fmt(c.gold)})</button></div>`; }).join('');
    open(tab === 'craft' ? 'Forja' : 'Mercado', `${tabsHero()}<div class="row sb"><div class="tabs">${[['buy', 'Comprar'], ['craft', 'Forjar'], ['sell', 'Vender']].map(([k, n]) => `<button class="btn sm" data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div><span class="gold">${fmt(G.gold)} coronas</span></div>${tab === 'craft' ? '<p>Lo forjado es siempre raro o mejor: 65 % raro, 27 % épico y 8 % legendario.</p>' : ''}${b}`, d => {
      if (d.tab) return P.shop(d.tab);
      if ((d.buy || d.craft) && G.inv.length >= 200) return toast('La bolsa está llena');
      if (d.buy) { const it = { t, s: d.buy, e, q: 0 }; G.gold -= itemPrice(it); G.inv.push(it); toast('Comprado: ' + itemName(it)); }
      else if (d.craft) { const c = recipe(t, d.craft); G.gold -= c.gold; for (const [k, n] of c.res) G.res[k] -= n; const r = Math.random(), it = { t, s: d.craft, e, q: r < .08 ? 3 : r < .35 ? 2 : 1 }; G.inv.push(it); toast(`${QUAL[it.q].n}: ${itemName(it)}`); }
      else if (d.bulk) { G.inv = G.inv.filter(i => i.q > +d.bulk || !(G.gold += Math.round(itemPrice(i) / 4))); } else return;
      snd('ui'); save(); P.shop(tab);
    });
    const a = $('#tier'); if (a) { a.onchange = () => { P.tier = +a.value; P.shop(tab); }; $('#iel').onchange = x => { P.el = x.target.value; P.shop(tab); }; }
  },
  craft() { P.shop('craft'); },
  quests() {
    const q = quests(); open('Misiones', `<p>Los encargos de ${REGIONS[G.r].n}. Cada región tiene los suyos.</p>${q.map((x, i) => `<div class="q" ${x.got ? 'style="opacity:.55"' : ''}><div><b>${x.n}</b><br><span class="mut">${x.d}</span><div class="meter xp"><i style="width:${Math.min(100, x.c / x.g * 100)}%"></i><span>${Math.min(x.c, x.g)}/${x.g}</span></div></div>${x.got ? '<b class="up">Hecha</b>' : `<button class="btn sm go" data-q="${i}" ${x.done ? '' : 'disabled'}>Cobrar</button>`}</div>`).join('')}`, d => {
      if (!d.q) return; const x = q[+d.q]; if (!x.done || x.got) return; G.claimed[x.id] = 1; G.gold += x.gold; if (x.item) G.inv.push(x.item);
      for (const h of party()) { const up = gainXp(h, Math.min(x.xp, xpNeed(Math.min(199, h.lvl)) * 2)); if (up) { toast(`${h.name} sube al nivel ${h.lvl}`); snd('lvl'); } }
      toast(`+${fmt(x.xp)} XP, +${fmt(x.gold)} coronas${x.item ? ', ' + itemName(x.item) : ''}`); save(); P.quests();
    });
  },
  map() {
    const l = Math.max(...party().map(h => h.lvl)); open('Mapa de Aldrún', `<p>Los portales se abren según el nivel más alto de tu grupo.</p><div class="regs">${REGIONS.map((R, r) => { const ok = l >= needLv(r), n = parseInt(R.g[0].slice(1), 16), dark = (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 < 135; return `<div class="reg ${dark ? 'dark' : ''} ${ok ? '' : 'lock'}" style="background:${R.g[0]}"><div><b>${R.n}</b> <span>Niveles ${regLo(r)}–${regHi(r)}</span><p>${R.d}${G.kills[r + '_b'] ? ` <b style="font:inherit;font-weight:800">${R.b[0]} vencido.</b>` : ''}</p></div><div class="faces">${[0, 1, 2, 3, 'b'].map(i => fc(mobUnit(r, i, regHi(r)), 44)).join('')}</div>${r === G.r && isCamp() ? '<b>Estás aquí</b>' : ok ? `<button class="btn sm" data-r="${r}">Viajar</button>` : `<b>Nivel ${needLv(r)}</b>`}</div>`; }).join('')}</div>`, d => { if (d.r) travel(+d.r); });
  },
  team() {
    open('Grupo', `<p>Lleva hasta tres héroes a la vez. Los enemigos vienen en grupos más grandes, y tú mueves a todos los tuyos.</p>${G.heroes.map((h, i) => { const on = G.party.includes(i); return `<div class="q"><div class="row" style="flex-wrap:nowrap"><span style="width:60px;flex:none">${fc(h, 60).replace('<canvas', '<canvas style="width:60px"')}</span><div><b>${esc(h.name)}</b>${G.party[0] === i ? ' <span class="gold">Líder</span>' : ''}<br><span class="mut">${CLS[h.cls].n}, nivel ${h.lvl}</span></div></div><div class="row">${on && G.party[0] !== i ? `<button class="btn sm" data-lead="${i}">Hacer líder</button>` : ''}<button class="btn sm ${on ? '' : 'go'}" data-tog="${i}" ${on ? G.party.length > 1 ? '' : 'disabled' : G.party.length < 3 ? '' : 'disabled'}>${on ? 'Sacar' : 'Unir'}</button></div></div>`; }).join('')}<button class="btn go" data-new="1" ${G.heroes.length < 12 ? '' : 'disabled'}>Crear otro héroe</button>`, d => {
      if (d.new) return create(); const i = +(d.lead ?? d.tog); if (Number.isNaN(i)) return; const on = G.party.includes(i); G.party = G.party.filter(x => x !== i); if (d.lead) G.party.unshift(i); else if (!on) G.party.push(i);
      save(); enterMap(); P.team();
    });
    $('#pbody').querySelectorAll('.q canvas').forEach(c => c.style.width = '60px');
  },
  cfg() {
    open('Ajustes', `<div class="row" style="margin-bottom:16px"><button class="btn" data-snd="1">Sonido: ${G.opt.snd ? 'sí' : 'no'}</button><button class="btn" data-sp="1">Velocidad de combate: ×${G.opt.spd}</button>${cloudSave && cloudSave.ts > G.ts - 1 || cloudSave && !cloudReady ? '<button class="btn" data-cl="1">Cargar la partida de tu cuenta</button>' : ''}</div>
    <h3>Cómo se juega</h3><p>Toca el suelo para caminar y las flechas del borde para cambiar de zona. Toca un grupo de monstruos para ver su nivel y atacarlo. En combate gastas PA en hechizos y PM en moverte; toca un hechizo y después la casilla azul. Si hay un enemigo más ágil pegado a ti, alejarte cuesta 1 PM extra.</p><p>Con teclado: <b>1–9, 0 y −</b> eligen hechizo, <b>espacio</b> pasa turno y <b>Esc</b> cancela.</p>
    <h3>Copia de seguridad</h3><p>La partida se guarda sola${cloudReady ? ' en este navegador y en tu cuenta' : ' en este navegador'}. Con este código la llevas a otro sitio; pega uno aquí para cargarlo.</p><textarea id="code" rows="3" style="width:100%" spellcheck="false">${btoa(unescape(encodeURIComponent(JSON.stringify(G))))}</textarea><div class="row" style="margin-top:8px"><button class="btn" data-copy="1">Copiar código</button><button class="btn" data-load="1">Cargar código pegado</button><button class="btn" data-exit="1">Volver a la portada</button></div>`, async d => {
      if (d.snd) { G.opt.snd = G.opt.snd ? 0 : 1; save(); P.cfg(); } else if (d.sp) { G.opt.spd = G.opt.spd % 3 + 1; save(); P.cfg(); }
      else if (d.copy) { try { await navigator.clipboard.writeText($('#code').value); toast('Código copiado'); } catch { $('#code').select(); toast('Selecciónalo y cópialo a mano'); } }
      else if (d.load) { let o = null; try { o = clean(JSON.parse(decodeURIComponent(escape(atob($('#code').value.trim()))))); } catch { } if (!o) return toast('Ese código no es válido'); G = o; enterMap(); save(); close(); toast('Partida cargada'); }
      else if (d.cl) { G = cloudSave; cloudSave = null; cloudReady = true; enterMap(); save(); close(); } else if (d.exit) { save(); close(); mode = 'title'; titleUI(); }
    });
  },
  dun() {
    const r = G.r, R = REGIONS[r], b = mobUnit(r, 'b', regHi(r));
    open('Mazmorra', `<div class="cols"><div class="stage">${fc(b, 190, 1)}</div><div><h3>${R.b[0]}</h3><p>Tres salas seguidas de nivel ${regHi(r) - 4}–${regHi(r)}. Entre sala y sala solo recuperas parte de la vida, y al final espera el jefe.</p><p>Premio seguro: un objeto épico o legendario y otro raro o mejor.</p><p class="mut">Muy recomendable ir con tres héroes bien equipados.</p><button class="btn go" data-go="1">Entrar</button></div></div>`, d => { if (d.go) { DUN = null; dungeon(1); } });
  },
};
function best(h) { // prioriza el elemento principal de la clase
  const e = CLS[h.cls].els, w = { vit: .35, sab: .1, pow: 1, fl: 6, crit: 3, res: 5, pa: 120, pm: 70, ran: 25, ini: .02, fue: 0, int: 0, sue: 0, agi: 0.05 }; w[ELS[e[0]].st] = 1; w[ELS[e[1]].st] = .45;
  const sc = i => Object.entries(itemStats(i)).reduce((a, [k, v]) => a + v * w[k], 0); let n = 0;
  for (const s in SLOTS) { let bi = -1, bv = h.eq[s] ? sc(h.eq[s]) : 0; G.inv.forEach((x, i) => { if (x.s === s && TIERS[x.t] <= h.lvl && sc(x) > bv) { bv = sc(x); bi = i; } }); if (bi >= 0) { const x = G.inv.splice(bi, 1)[0]; if (h.eq[s]) G.inv.push(h.eq[s]); h.eq[s] = x; n++; } }
  toast(n ? `${n} pieza${n > 1 ? 's' : ''} mejorada${n > 1 ? 's' : ''}` : 'Ya llevas lo mejor que tienes');
}
function quests() {
  const r = G.r, R = REGIONS[r], K0 = G.kills, L = [[0, 6], [1, 8], [2, 10], [3, 12]].map(([i, g]) => { const l = regLo(r) + i * 5; return { n: `Caza de ${R.m[i][0]}`, d: `Derrota a ${g}. Premio: ${fmt(mobXp(l) * 6)} XP y ${fmt(40 + l * 14)} coronas`, c: K0[r + '_' + i] || 0, g, xp: mobXp(l) * 6, gold: 40 + l * 14 }; });
  L.push({ n: `La caída de ${R.b[0]}`, d: 'Vence al jefe de la mazmorra. Premio: una reliquia legendaria', c: K0[r + '_b'] || 0, g: 1, xp: mobXp(regHi(r)) * 12, gold: 200 + regHi(r) * 30, item: { t: Math.min(20, (r + 1) * 2), s: 'reliquia', e: 'x', q: 3 } });
  return L.map((q, i) => ({ ...q, id: r + '_' + i, done: q.c >= q.g, got: !!G.claimed[r + '_' + i] }));
}

// ---- Creación de héroe ----
const HAIR = ['#5a3825', '#2b2230', '#c9782e', '#efd27a', '#e9e6ea', '#b0344a', '#3f8f9c'], SKIN = ['#ffdcbf', '#f2c39b', '#d39a6a', '#a86c43', '#754528'], COLS = ['#c9503c', '#e2872d', '#d0a22c', '#4f9e4a', '#2f9c93', '#3c78b8', '#54516e', '#8f2436', '#e0799c', '#8a5fb0'];
const NAMES = ['Aren', 'Brisa', 'Cael', 'Dunia', 'Eirik', 'Fara', 'Galo', 'Hebra', 'Ilan', 'Juna', 'Kiro', 'Lume', 'Mirto', 'Nadir', 'Oria', 'Piro', 'Runa', 'Sauco', 'Tola', 'Vero'];
let N = null;
function create() {
  if (!N) { const c = CLASSES[0]; N = { cls: c.id, col: c.col, hair: HAIR[0], skin: SKIN[1], name: NAMES[Math.random() * NAMES.length | 0] }; }
  const c = CLS[N.cls], u = heroUnit({ ...newHero('', N.cls), lvl: 1 }), sw = (k, l, n) => `<div class="row" style="margin-bottom:8px"><span style="width:52px">${n}</span><div class="sw">${l.map(x => `<button data-k="${k}" data-v="${x}" style="background:${x}" aria-pressed="${N[k] === x}" aria-label="${n} ${x}"></button>`).join('')}</div></div>`;
  open('Elige tu clase', `<div class="cl" style="margin-bottom:16px">${CLASSES.map(x => `<button data-c="${x.id}" aria-pressed="${x.id === N.cls}">${fc({ cls: x.id, col: x.col, hair: HAIR[0] }, 84)}<br>${x.n}</button>`).join('')}</div>
  <div class="cols"><div><div class="stage">${fc({ ...N }, 190, 1)}</div>${sw('col', COLS, 'Ropa')}${sw('hair', HAIR, 'Pelo')}${sw('skin', SKIN, 'Piel')}<div class="row"><input id="hname" maxlength="16" value="${esc(N.name)}" aria-label="Nombre" style="flex:1"><button class="btn go" data-ok="1">Crear</button></div></div>
  <div><h3>${c.n}, ${c.rol.toLowerCase()}</h3><p>${c.d}</p><p>Elementos: ${c.els.map(e => `<b style="color:${ELS[e].c}">${ELS[e].n}</b>`).join(' y ')}. Dificultad: ${['', 'fácil', 'media', 'alta'][c.dif]}.</p><p><b>${c.pas[0]}.</b> ${c.pas[1]}</p><div class="spl">${c.sp.map((s, i) => `<div><span class="sp">${spIcon(s)}<u>${s.ap}</u></span><div><b>${s.n}</b> <span class="mut">nivel ${SPELL_LV[i]}</span><p>${spText(s, u)}</p></div></div>`).join('')}</div></div></div>`, d => {
    N.name = $('#hname').value;
    if (d.c) { N.cls = d.c; N.col = CLS[d.c].col; return create(); } if (d.k) { N[d.k] = d.v; return create(); }
    if (d.ok) {
      const nm = N.name.trim() || 'Sin nombre', first = !G || mode === 'title'; if (first) G = fresh();
      const h = newHero(nm, N.cls, N.col, N.hair); h.skin = N.skin; G.heroes.push(h); const i = G.heroes.length - 1; if (G.party.length < 3) G.party.push(i); N = null;
      if (first) begin(); else enterMap(); save(); close(); toast(first ? 'Sal del campamento por una flecha y busca monstruos' : `${nm} se une a tus héroes`);
    }
  });
}
function begin() { mode = 'world'; $('#title').hidden = true; $('#hud').hidden = false; who = G.party[0]; enterMap(); layout(); hud(); }
let sure = false;
function titleUI() {
  $('#title').hidden = false; $('#hud').hidden = true; mode = 'title'; const l = [cloudSave, readLocal()].filter(Boolean).sort((a, b) => b.ts - a.ts)[0]; titleUI.s = l;
  $('#titlebtns').innerHTML = l ? `<button class="btn go" data-t="go">Continuar con ${esc(l.heroes[l.party[0]].name)}, nivel ${l.heroes[l.party[0]].lvl}</button><button class="btn" data-t="new">${sure ? '¿Borrar la partida actual y empezar otra?' : 'Partida nueva'}</button>` : '<button class="btn go" data-t="new">Crear héroe</button>';
}
$('#titlebtns').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t === 'go') { G = titleUI.s; cloudSave = null; begin(); save(); } else if (titleUI.s && !sure) { sure = true; titleUI(); } else { sure = false; create(); } };
const lineup = CLASSES.map((c, i) => ({ cls: c.id, col: c.col, hair: HAIR[(i * 3 + 2) % 7], skin: SKIN[i * 2 % 5] }));
function drawTitle() {
  const t = REDUCED ? 0 : T; ctx.save(); drawPoster(ctx, W, HH, t); const row = W < 760 ? 2 : 1, n = 10 / row, s = Math.min(W / n / 62, HH / (row > 1 ? 420 : 300), 2.3);
  for (let r = 0; r < row; r++) for (let i = 0; i < n; i++) { ctx.save(); const k = r * n + i; ctx.translate(W / 2 + (i - (n - 1) / 2) * 62 * s + (r ? 0 : row > 1 ? 10 : 0), HH - 26 - (row - 1 - r) * 92 * s - (row === 1 ? Math.abs(i - 4.500) * 5 : 0)); ctx.scale(s, s); el(ctx, 0, 0, 20, 8, 'rgba(10,30,30,.35)'); if (i >= n / 2) ctx.scale(-1, 1); drawHero(ctx, lineup[k], t + k * 300); ctx.restore(); }
  ctx.restore();
}

// ================= Entrada =================
function hover(e) {
  if (mode === 'title' || !$('#veil').hidden) return; const c = cellAt(e.clientX, e.clientY); HOV = { c: inGrid(c.x, c.y) ? c : null }; let h = '', py = (e.clientY - OY) / Z, px = (e.clientX - OX) / Z;
  const over = (o, w, t) => Math.abs((o.x - o.y) * 32 - px) < w && py < (o.x + o.y) * 16 + 14 && py > (o.x + o.y) * 16 - t;
  if (F) { const u = HOV.c && F.at(c.x, c.y) || (!SEL && !placing && F.units.filter(u => !u.dead).sort((a, b) => b.x + b.y - a.x - a.y).find(u => over(u, 16, 62))); HOV.u = u; if (u) h = unitTip(u); }
  else {
    HOV.g = W0.groups.find(g => over(g, 44, 56)); HOV.o = W0.objs.find(o => over(o, 36, 68)); for (const d in EXITS) if (HOV.c && hasExit(d) && dist(c, EXITS[d]) === 0) HOV.exit = d;
    if (HOV.g) h = `<b>Nivel ${HOV.g.m.reduce((a, m) => a + m.lvl, 0)}</b> <span class="mut">en total</span><ul>${HOV.g.m.map(m => `<li>${m.name} (${m.lvl})</li>`).join('')}</ul>`;
  }
  cv.style.cursor = HOV.g || HOV.o || HOV.exit || HOV.u ? 'pointer' : ''; tip(h, e.clientX, e.clientY);
}
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') hover(e); });
cv.addEventListener('pointerleave', () => { HOV = null; tip(); });
cv.addEventListener('click', e => {
  if (mode === 'title') return; hover(e); if (!HOV) return; const c = HOV.c, touch = e.pointerType === 'touch';
  if (!F) {
    if (HOV.g) { const g = HOV.g; tip(); return groupCard(g); }
    if (HOV.o) { const o = HOV.o; return walkTo(o, () => ({ portal: P.map, tienda: P.shop, forja: P.craft, misiones: P.quests, mazmorra: P.dun })[o.k]()); }
    if (HOV.exit) return go(HOV.exit); if (c) walkTo(c); return;
  }
  if (placing) { const u = c && F.at(c.x, c.y); if (u && u.hero) { placing.sel = u; hud(); } else if (c && !u && F.starts[0].some(q => q.x === c.x && q.y === c.y)) { placing.sel.x = c.x; placing.sel.y = c.y; ini(placing.sel); } return; }
  if (busy || !human(F.cur) || F.over || !c) return; const u = F.cur;
  if (SEL) { const q = SEL.cells.find(q => q.x === c.x && q.y === c.y); if (q && q.ok) { const sp = SEL.sp; tip(); act(F.cast(u, sp, c.x, c.y)); } else { if (q) toast('Sin línea de visión o casilla no válida'); SEL = null; hud(); } return; }
  const n = REACH && REACH.get(K(c.x, c.y)); if (n && n.d) { tip(); act(F.move(u, pathTo(n))); } else if (!touch) tip();
});
function groupCard(g) {
  const x = fightXp(g.m, lead().lvl, heroStats(lead()).sab) / (1 + .35 * (G.party.length - 1)), av = g.m.reduce((a, m) => a + m.lvl, 0) / g.m.length;
  open('Grupo enemigo', `<div class="mobs">${g.m.map(m => `<div>${fc(m, 76)}<br><b>${m.name}</b><br><span class="mut">nivel ${m.lvl}</span></div>`).join('')}</div><p>Unos <b class="gold">${fmt(x)} XP</b> para ${esc(lead().name)}.${av > lead().lvl + 6 ? ' <b class="dn">Te superan bastante en nivel.</b>' : ''}</p><button class="btn go" data-atk="1">Atacar</button>`, d => { if (d.atk) { close(); walkTo(g, () => startFight(g.m, { group: g })); } });
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (b.id === 'pclose') return close(); if ($('#pbody').contains(b) && onPanel && !d.a) { if (d.who) { who = +d.who; const v = VIEW; return ({ Personaje: P.pj, Hechizos: P.spells, Inventario: P.inv, Mercado: P.shop, Forja: P.craft })[v](); } return onPanel(d); }
  if (d.who) { who = +d.who; return ({ Personaje: P.pj, Hechizos: P.spells })[VIEW](); }
  if (d.m) { if (F) return; const [x, y] = d.m.split(',').map(Number); if (x !== G.mx || y !== G.my) travel(G.r, x, y); return; }
  if (d.s !== undefined && $('#bar').contains(b)) return SEL && SEL.i === +d.s ? pick(-1) : pick(+d.s);
  switch (d.a) {
    case 'fight': return beginFight(); case 'end': return userEnd(); case 'close': return close(); case 'room': return dungeon(DUN.room + 1);
    case 'auto': AUTO = !AUTO; SEL = null; hud(); if (AUTO && !placing && !busy) pump(); else if (!AUTO && !busy && !placing) refresh(); return;
    case 'spd': G.opt.spd = G.opt.spd % 3 + 1; save(); return hud();
    case 'flee': return open('Rendirse', '<p>Volverás al campamento sin recompensas, pero sin perder nada.</p><button class="btn go" data-yes="1">Rendirse</button>', d => { if (d.yes && F) { close(); F.over = { win: false }; finish(); } });
    default: if (P[d.a]) { if (d.a !== 'inv') { } P[d.a](); }
  }
});
const spTip = e => { const b = e.target.closest && e.target.closest('#bar .sp, #line button'); if (!b || !F) return e.type === 'pointerover' && $('#tip').dataset.b ? (tip(), $('#tip').dataset.b = '') : 0; $('#tip').dataset.b = 1; const r = b.getBoundingClientRect(); if (b.dataset.u) { const u = F.units.find(u => u.id === +b.dataset.u); if (u) tip(unitTip(u), r.left - 16, r.bottom + 170); } else { const u = $('#bar')._u, s = u.spells[+b.dataset.s]; tip(`<b>${s.n}</b><br>${spText(s, u)}`, r.left - 16, r.top); } };
document.addEventListener('pointerover', spTip); document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') spTip(e); });
$('#veil').addEventListener('pointerdown', e => { if (e.target.id === 'veil' && VIEW !== 'Victoria' && VIEW !== 'Derrota') close(); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#veil').hidden) close(); else if (SEL) pick(-1); return; }
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !$('#veil').hidden || !F) return;
  if (e.key === ' ') { e.preventDefault(); if (e.target.blur) e.target.blur(); placing ? beginFight() : userEnd(); } const i = '1234567890-'.indexOf(e.key); if (i >= 0) pick(i);
});
addEventListener('resize', resize); addEventListener('pagehide', () => { if (G && mode !== 'title') save(); });
function boot(d) { if (d && d.s && !readLocal()) cloudSave = clean(d.s); resize(); titleUI(); requestAnimationFrame(frame); initCloud(); }
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ s: G }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
window.__aldrun = { get s() { return { mode, G, F, busy, placing, SEL, W0, REACH }; }, cell: (x, y) => [sx(x, y), sy(x, y)], startFight, mobUnit, travel, dungeon, P }; // para las pruebas
}
