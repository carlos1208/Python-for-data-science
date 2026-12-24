'use strict';
/*
 * Recipe reel engine — vertical 1080x1920, cut to the beat. Forked from the receta-en-movimiento skill.
 * Everything (texts, scenes, media, timers) comes from recipe.json; clip frames come from clips/<name>/f0000.jpg
 * (see prep_clips.sh). Every frame is a pure function of time t, so render.cjs can render frames in any order.
 * What changed from the skill's engine:
 *   - a scene lasts `bars` bars (halves allowed) and can chain several `shots` under the same text
 *   - ingredients card over the mise en place photo, "secrets" card, unnumbered steps (`mark`)
 *   - timers in hours or with a range (`timerText`), pills, and an ending that loops into the first frame
 * Query params: ?t=12.3 (single frame), ?sub=3 (motion blur in preview), ?photos (ignore clips).
 */
const W = 1080, H = 1920;
let FPS = 30, DUR = 30, BAR = 2.5, E8 = BAR / 8, R = null;       // FPS: recipe.json's `fps`, matched to the clips so no frame repeats
const SHUTTER = 0.5, LOOP = 0.4;                       // LOOP: seconds of cross-fade back to the first frame
let SUB = 3;
const COL = { cream: '#F6EFE3', saffron: '#F2B544', dark: '#140E09', ember: '#E0782F' };

// ───────── math ─────────
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const TAU = Math.PI * 2;
const E = {
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inQuad: t => t * t,
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  inOutQuart: t => t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2,
  outExpo: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
  outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
};
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const PERM = new Uint8Array(512);
(() => { const r = rng(3), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; })();
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
function grad(h, x, y, z) { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z); return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); }
function noise(x, y, z) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z);
  const A = PERM[X] + Y, AA = PERM[A] + Z, AB = PERM[A + 1] + Z, B = PERM[X + 1] + Y, BA = PERM[B] + Z, BB = PERM[B + 1] + Z;
  return lerp(lerp(lerp(grad(PERM[AA], x, y, z), grad(PERM[BA], x - 1, y, z), u), lerp(grad(PERM[AB], x, y - 1, z), grad(PERM[BB], x - 1, y - 1, z), u), v),
    lerp(lerp(grad(PERM[AA + 1], x, y, z - 1), grad(PERM[BA + 1], x - 1, y, z - 1), u), lerp(grad(PERM[AB + 1], x, y - 1, z - 1), grad(PERM[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

// ───────── canvases ─────────
const out = document.getElementById('c').getContext('2d');
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const sceneC = mk(), sctx = sceneC.getContext('2d');
const accC = mk(), actx = accC.getContext('2d');
const layA = mk(), lA = layA.getContext('2d');
const layB = mk(), lB = layB.getContext('2d');
const mctx = document.createElement('canvas').getContext('2d');

const IMG = {};
let SMOKE = [], GRAIN = [], VIGNETTE;

function textW(str, font, sp = 0) { mctx.font = font; if (!sp) return mctx.measureText(str).width; let w = 0; for (const ch of str) w += mctx.measureText(ch).width + sp; return w - (str.length ? sp : 0); }
function drawText(c, str, x, y, font, color, align = 'left', sp = 0) {
  c.font = font; c.fillStyle = color; c.textBaseline = 'alphabetic';
  if (!sp) { c.textAlign = align; c.fillText(str, x, y); return; }
  c.textAlign = 'left';
  let cx = align === 'center' ? x - textW(str, font, sp) / 2 : align === 'right' ? x - textW(str, font, sp) : x;
  for (const ch of str) { c.fillText(ch, cx, y); cx += c.measureText(ch).width + sp; }
}
const typed = (s, t, t0, cps = 45) => s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));

// ───────── assets ─────────
async function loadAssets() {
  const paths = new Set(SC.flatMap(s => s.shots.map(h => h.clip ? null : h.img)).filter(Boolean));
  await Promise.all([...paths].map(async k => { const im = new Image(); im.src = k; await im.decode(); IMG[k] = im; }));
  // smoke sprites: fBm noise × soft radial falloff
  for (let k = 0; k < 3; k++) {
    const s = document.createElement('canvas'); s.width = s.height = 256;
    const sc = s.getContext('2d'), id = sc.createImageData(256, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const dx = (x - 128) / 128, dy = (y - 128) / 128, d = Math.sqrt(dx * dx + dy * dy);
      let n = 0, a = .5, f = 1;
      for (let o = 0; o < 5; o++) { n += a * noise(x / 256 * 4 * f + k * 10, y / 256 * 4 * f, k * 3.1); a *= .5; f *= 2; }
      const v = clamp(.5 + n * 1.3) * Math.pow(clamp(1 - d), 1.8);
      const i = (y * 256 + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = v * 255;
    }
    sc.putImageData(id, 0, 0); SMOKE.push(s);
  }
  for (let k = 0; k < 4; k++) {
    const t = document.createElement('canvas'); t.width = t.height = 256;
    const tc = t.getContext('2d'), id = tc.createImageData(256, 256), r = rng(50 + k);
    for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    tc.putImageData(id, 0, 0); GRAIN.push(out.createPattern(t, 'repeat'));
  }
  VIGNETTE = out.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .5, H * .85);
  VIGNETTE.addColorStop(0, 'rgba(20,10,0,0)'); VIGNETTE.addColorStop(1, 'rgba(20,10,0,0.42)');
}

// ───────── scene data (from recipe.json) ─────────
let SC = [], TR = [], SEG = [], NSTEPS = 0, CLIPS = {};
const DEFAULT_TR = ['zoom', 'whipUp', 'whipL', 'zoom', 'whipL', 'whipUp', 'whipL', 'zoom'];
const TR_HALF = { dissolve: .3, zoom: .16, whipUp: .13, whipL: .13, flash: .22, cut: 0 };   // half-window of each transition (s)
const USE_CLIPS = !/[?&]photos/.test(location.search);
function setup(recipe, clipIndex) {
  R = recipe; CLIPS = USE_CLIPS ? (clipIndex || {}) : {};
  if (R.palette) Object.assign(COL, R.palette);
  FPS = R.fps || 30; BAR = 240 / (R.bpm || 96); E8 = BAR / 8;
  let bar = 0, seed = 1;
  SC = R.scenes.map(src => {
    const s = { ...src, t0: bar * BAR };
    const shots = src.shots || [{ clip: src.clip, img: src.img }];
    const free = (src.bars || 1) - shots.reduce((a, h) => a + (h.bars || 0), 0), open = shots.filter(h => !h.bars).length;
    let b = bar;
    s.shots = shots.map(h0 => {
      const nb = h0.bars || free / open, h = { ...h0, t0: b * BAR, t1: (b + nb) * BAR };
      b += nb;
      const info = h.clip && CLIPS[h.clip];
      h.clip = info ? { name: h0.clip, fps: info.fps, last: info.frames - 1 } : null;
      h.mv = h.mv || { z: [1.04, 1.1], f: [[.5, .5], [.5, .5]] };
      if (h.steam) h.steam = h.steam.map(e => ({ seed: seed++, ...e }));
      return h;
    });
    bar += src.bars || 1; s.t1 = bar * BAR;
    return s;
  });
  DUR = bar * BAR;
  TR = SC.map((s, i) => {
    if (i === 0) return null;
    const ty = s.transition || (i === 1 || i === SC.length - 1 ? 'dissolve' : DEFAULT_TR[(i - 2) % DEFAULT_TR.length]);
    return [ty, i === SC.length - 1 && ty === 'dissolve' ? .35 : TR_HALF[ty]];
  });
  NSTEPS = Math.max(0, ...SC.map(s => s.n || 0));
  SEG = [];                                              // progress bar: one segment per step, plus the unnumbered ones
  SC.forEach(s => {
    if (!s.n && !s.hud) return;
    const last = SEG[SEG.length - 1];
    if (last && s.n && last.n === s.n) last.t1 = s.t1; else SEG.push({ n: s.n, label: s.hud || null, t0: s.t0, t1: s.t1 });
  });
  window.reelInfo = { W, H, FPS, DUR, frames: Math.round(FPS * DUR), scenes: SC.map(s => [s.kind, +s.t0.toFixed(2), +s.t1.toFixed(2)]) };
}
const sceneAt = t => { let i = SC.length - 1; while (i > 0 && t < SC[i].t0) i--; return i; };
const shotAt = (s, t) => { let k = 0; while (k < s.shots.length - 1 && t >= s.shots[k + 1].t0 - 1e-6) k++; return k; };
const CACHE = new Map();
const clipIdx = (h, t) => clamp(Math.round(((h.in || 0) + (t - h.t0) * (h.speed || 1)) * h.clip.fps), 0, h.clip.last);
const clipKey = (name, k) => `${name}/${k}`;
function clipFrame(h, t) {
  const k = clipIdx(h, t);
  for (const d of [0, -1, 1, -2, 2]) { const im = CACHE.get(clipKey(h.clip.name, clamp(k + d, 0, h.clip.last))); if (im) return im; }
  return null;
}
async function prepareClips(t) {
  const keys = new Set();
  const want = (i, tt) => { const h = SC[i].shots[shotAt(SC[i], tt)]; if (h.clip) keys.add(clipKey(h.clip.name, clipIdx(h, tt))); };
  for (const tt of [t, t + SHUTTER / FPS]) {
    const c = sceneAt(tt);
    for (let i = Math.max(0, c - 1); i <= Math.min(SC.length - 1, c + 1); i++) if (tt >= SC[i].t0 - .45 && tt <= SC[i].t1 + .45) want(i, tt);
    if (tt > DUR - LOOP - .05) want(0, tt - DUR);
  }
  await Promise.all([...keys].filter(k => !CACHE.has(k)).map(async k => {
    const [n, idx] = k.split('/'), im = new Image();
    im.src = `clips/${n}/f${String(idx).padStart(4, '0')}.jpg`; await im.decode(); CACHE.set(k, im);
  }));
  while (CACHE.size > 60) CACHE.delete(CACHE.keys().next().value);
}

// ───────── footage layer ─────────
function footage(c, s, t, i) {
  const k = shotAt(s, t), h = s.shots[k], img = h.clip ? clipFrame(h, t) : IMG[h.img], mv = h.mv;
  if (!img) return;
  const u = E.inOutSine(prog(t, h.t0 - .35, h.t1 + .35));
  const punch = k > 0 ? 1 + .06 * (1 - E.outCubic(prog(t, h.t0, h.t0 + .5))) : 1;     // cuts inside a scene land with a small push
  const z = lerp(mv.z[0], mv.z[1], u) * punch;
  const fx = lerp(mv.f[0][0], mv.f[1][0], u), fy = lerp(mv.f[0][1], mv.f[1][1], u);
  const rot = mv.r ? lerp(mv.r[0], mv.r[1], u) * Math.PI / 180 : 0;
  const top = h.fit === 'top';                           // squarer media: full width, its focus point at y = h.cy, melting into the dark text area
  const sc = (top ? W / img.width : Math.max(W / img.width, H / img.height)) * z;
  const tx = clamp(W / 2 - fx * img.width * sc, W - img.width * sc, 0);
  const ty = top ? Math.min(0, (h.cy || 640) - fy * img.height * sc) : clamp(H / 2 - fy * img.height * sc, H - img.height * sc, 0);
  c.save();
  c.translate(W / 2, H / 2); c.rotate(rot); c.translate(-W / 2, -H / 2);
  const tr = TR[i];                                     // rack focus after soft cuts
  const blur = tr && k === 0 && !tr[0].startsWith('whip') && tr[0] !== 'cut' ? 10 * (1 - E.outCubic(prog(t, s.t0 - .05, s.t0 + .45))) : 0;
  if (blur > .4) c.filter = `blur(${blur.toFixed(1)}px)`;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, tx, ty, img.width * sc, img.height * sc);
  c.filter = 'none';
  const by = ty + img.height * sc;
  if (top && by < H + 60) {
    const g = c.createLinearGradient(0, by - 460, 0, by - 6);
    g.addColorStop(0, rgba(COL.dark, 0)); g.addColorStop(.55, rgba(COL.dark, .62)); g.addColorStop(1, COL.dark);
    c.fillStyle = g; c.fillRect(-60, by - 460, W + 120, H - by + 520);
  }
  if (h.steam) for (const em of h.steam) steam(c, t, em, (nx, ny) => [tx + nx * img.width * sc, ty + ny * img.height * sc], sc * img.width / 1200);
  c.restore();
}
function steam(c, t, em, map, sc) {
  const life = 3.2;
  c.save(); c.globalCompositeOperation = 'screen';
  for (let k = 0; k < em.n; k++) {
    const tt = t + 20 + k / em.n * life + em.seed * 1.7, age = tt % life, cyc = Math.floor(tt / life), a = age / life;
    const r1 = hash(k * 13.1 + cyc * 71.7 + em.seed), r2 = hash(k * 7.3 + cyc * 19.1 + em.seed * 3);
    const [px, py] = map(lerp(em.x0, em.x1, r1), em.y);
    const x = px + Math.sin(age * 1.2 + k) * 30 * a + noise(k * .7, age * .6, em.seed) * 90 * a;
    const y = py - age * em.rise * (.7 + r2 * .6);
    const size = em.size * (.45 + a * 1.5) * (sc / .9);
    const al = em.alpha * Math.pow(Math.sin(Math.PI * a), 1.3);
    if (al < .005) continue;
    c.globalAlpha = al;
    c.save(); c.translate(x, y); c.rotate((k % 2 ? 1 : -1) * age * .35 + r2 * TAU);
    c.drawImage(SMOKE[k % 3], -size / 2, -size / 2, size, size); c.restore();
  }
  c.restore();
}
function shade(c, y0 = 820, a = .88) {
  const g = c.createLinearGradient(0, y0, 0, H);
  g.addColorStop(0, 'rgba(14,9,5,0)'); g.addColorStop(.36, `rgba(14,9,5,${a * .74})`); g.addColorStop(1, `rgba(14,9,5,${a})`);
  c.fillStyle = g; c.fillRect(0, y0, W, H - y0);
  const g2 = c.createLinearGradient(0, 0, 0, 380);
  g2.addColorStop(0, 'rgba(14,9,5,.55)'); g2.addColorStop(1, 'rgba(14,9,5,0)');
  c.fillStyle = g2; c.fillRect(0, 0, W, 380);
}

// ───────── typography blocks ─────────
function wrap(str, font, maxW) {
  const words = str.split(' '), lines = []; let cur = '';
  for (const w of words) { const test = cur ? cur + ' ' + w : w; if (textW(test, font) > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
  lines.push(cur); return lines;
}
function maskedWords(c, lines, x, y0, lh, font, color, t, t0, stagger = .06) {
  let k = 0;
  lines.forEach((ln, li) => {
    const y = y0 + li * lh; let cx = x;
    c.font = font;
    for (const w of ln.split(' ')) {
      const p = E.outExpo(prog(t, t0 + k * stagger, t0 + k * stagger + .55));
      const ww = c.measureText(w).width;
      if (p > 0) {
        c.save(); c.beginPath(); c.rect(cx - 4, y - lh, ww + 8, lh + 18); c.clip();
        drawText(c, w, cx, y + (1 - p) * lh, font, color); c.restore();
      }
      cx += ww + c.measureText(' ').width; k++;
    }
  });
}
function pill(c, str, x, y, u, t0, { font = '500 36px Grotesk', solid = false, center = false, icon = null } = {}) {
  const p = E.outBack(prog(u, t0, t0 + .32), 2.0);
  const w = textW(str, font) + 52 + (icon ? 44 : 0), h = 62;
  if (p <= 0) return w;
  c.save(); c.translate(center ? x : x + w / 2, y); c.scale(p, p);
  c.fillStyle = solid ? COL.saffron : 'rgba(20,14,9,.55)'; c.strokeStyle = solid ? COL.saffron : rgba(COL.saffron, .9); c.lineWidth = 2.5;
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h / 2); c.fill(); c.stroke();
  let tx = 0;
  if (icon === 'save') {                                 // bookmark
    const ix = -w / 2 + 40; tx = 22;
    c.fillStyle = COL.dark; c.beginPath(); c.moveTo(ix - 11, -17); c.lineTo(ix + 11, -17); c.lineTo(ix + 11, 17); c.lineTo(ix, 7); c.lineTo(ix - 11, 17); c.closePath(); c.fill();
  }
  drawText(c, str, tx, 12, font, solid ? COL.dark : COL.cream, 'center');
  c.restore();
  return w;
}
function stepBlock(c, s, t) {
  const u = t - s.t0, X = 72, Y = 1196;                  // Y: baseline of the big number
  const pn = E.outExpo(prog(u, .1, .7));
  c.save(); c.beginPath(); c.rect(0, Y - 190, W, 245); c.clip();
  if (s.mark) drawText(c, s.mark, X - 4, Y + (1 - pn) * 230, 'italic 600 150px Fraunces', COL.saffron);
  else drawText(c, String(s.n).padStart(2, '0'), X - 6, Y + (1 - pn) * 230, 'italic 600 188px Fraunces', COL.saffron);
  c.restore();
  if (!s.mark) {
    c.globalAlpha = prog(u, .3, .6);
    drawText(c, '/ ' + String(NSTEPS).padStart(2, '0'), X + 232, Y - 10, '700 30px Mono', rgba(COL.cream, .75), 'left', 2);
    c.globalAlpha = 1;
    c.fillStyle = rgba(COL.cream, .35); c.fillRect(X + 232, Y + 6, 180 * E.outExpo(prog(u, .2, .8)), 2);
  }
  const tf = '700 66px Grotesk', tl = wrap(s.title.toUpperCase(), tf, W - 2 * X);
  maskedWords(c, tl, X, Y + 94, 74, tf, COL.cream, u, .22, .07);
  let y = Y + 94 + (tl.length - 1) * 74 + 72;
  if (s.chips) {                                         // ingredient chips, one per eighth note
    let cx = X, cy = y - 30;
    const font = '500 36px Grotesk';
    s.chips.forEach((ch, k) => {
      const w = textW(ch, font) + 52;
      if (cx + w > W - X + 8) { cx = X; cy += 78; }
      const p = E.outBack(prog(u, .45 + k * E8, .75 + k * E8), 2.2);
      if (p > 0) {
        c.save(); c.translate(cx + w / 2, cy + 30); c.scale(p, p);
        c.fillStyle = 'rgba(246,239,227,.16)'; c.strokeStyle = 'rgba(246,239,227,.5)'; c.lineWidth = 2;
        c.beginPath(); c.roundRect(-w / 2, -30, w, 60, 30); c.fill(); c.stroke();
        drawText(c, ch, 0, 12, font, COL.cream, 'center');
        c.restore();
      }
      cx += w + 14;
    });
    y = cy + 78 + 40;
  }
  const lt = s.linesAt || (s.chips ? .45 + s.chips.length * E8 + .1 : .5);
  if (s.lines) s.lines.forEach((ln, k) => {
    const p = E.outCubic(prog(u, lt + k * .16, lt + .4 + k * .16));
    c.globalAlpha = p; drawText(c, ln, X + (1 - p) * -40, y + k * 56, '500 40px Grotesk', rgba(COL.cream, .95)); c.globalAlpha = 1;
  });
  if (s.lines) y += s.lines.length * 56;
  if (s.gauge) {                                         // colour gauge: how dark / how thick it should get
    const by = y - 8, bw = 540, d = s.t1 - s.t0, g0 = s.gauge.at || .7, p = E.inOutCubic(prog(u, g0, Math.min(d - .5, g0 + 2.2)));
    c.globalAlpha = prog(u, g0 - .1, g0 + .1);
    const g = c.createLinearGradient(X, 0, X + bw, 0), gc = s.gauge.colors;
    gc.forEach((col, k) => g.addColorStop(k / (gc.length - 1), col));
    c.fillStyle = g; c.beginPath(); c.roundRect(X, by, bw, 18, 9); c.fill();
    c.strokeStyle = rgba(COL.cream, .35); c.lineWidth = 1.5; c.stroke();
    c.fillStyle = COL.cream; c.beginPath(); c.arc(X + bw * p, by + 9, 16, 0, TAU); c.fill();
    c.fillStyle = COL.dark; c.beginPath(); c.arc(X + bw * p, by + 9, 7, 0, TAU); c.fill();
    const done = p > .95;
    drawText(c, s.gauge.label, X + bw + 28, by + 18, '700 25px Mono', done ? COL.saffron : rgba(COL.cream, .7), 'left', 1.5);
    c.globalAlpha = 1; y += 60;
  }
  if (s.pill) pill(c, s.pill, X, y + 8, u, s.pillAt || 1.3);
  if (s.timer) {
    const pp = E.outBack(prog(u, .3, .65), 2), d = s.t1 - s.t0, end = Math.min(d - .7, 2.4), f = E.inOutCubic(prog(u, .5, end));
    if (pp > 0) {
      c.save(); c.translate(W - 214, Y - 92); c.scale(pp, pp);
      c.fillStyle = 'rgba(20,14,9,.62)'; c.beginPath(); c.arc(0, 0, 106, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(246,239,227,.2)'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 87, 0, TAU); c.stroke();
      c.strokeStyle = COL.saffron; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 87, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(.001, f)); c.stroke(); c.lineCap = 'butt';
      const secs = Math.round(f * s.timer * 60), hrs = s.timer >= 60, pad = n => String(n).padStart(2, '0');
      const run = hrs ? `${Math.floor(secs / 3600)}:${pad(Math.floor(secs % 3600 / 60))}` : `${pad(Math.floor(secs / 60))}:${pad(secs % 60)}`;
      const txt = f >= 1 && s.timerText ? s.timerText : run, wide = txt.length > 5;
      drawText(c, txt, 0, 12, `700 ${wide ? 36 : 40}px Mono`, f >= 1 ? COL.saffron : COL.cream, 'center');
      drawText(c, s.timerUnit || (hrs ? 'HORAS' : 'MIN'), 0, 50, '700 19px Mono', rgba(COL.cream, .7), 'center', 3);
      c.restore();
    }
  }
}
function titleLockup(c, u, t0, y, tag) {
  const font = '600 158px Fraunces', word = R.title, sp = 4;
  const w = textW(word, font, sp), scale = Math.min(1, (W - 120) / w);
  c.save(); c.translate(W / 2 - w * scale / 2, y); c.scale(scale, scale);
  let cx = 0, k = 0;
  c.font = font; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  for (const ch of word) {
    const p = E.outExpo(prog(u, t0 + k * .03, t0 + k * .03 + .6));
    c.save(); c.beginPath(); c.rect(cx - 10, -150, c.measureText(ch).width + 20, 190); c.clip();
    c.fillStyle = COL.cream; c.fillText(ch, cx, (1 - p) * 170); c.restore();
    cx += c.measureText(ch).width + sp; k++;
  }
  c.restore();
  const lr = E.outExpo(prog(u, t0 + .3, t0 + 1));
  c.fillStyle = COL.saffron; c.fillRect(W / 2 - 170 * lr, y + 36, 340 * lr, 3);
  if (tag) drawText(c, typed(tag, u, t0 - .1, 60), W / 2, y - 150, '700 26px Mono', COL.saffron, 'center', 4);
}

// ───────── scenes ─────────
function drawScene(c, i, t) {
  const s = SC[i], u = t - s.t0;
  c.fillStyle = COL.dark; c.fillRect(0, 0, W, H);
  footage(c, s, t, i);
  if (s.kind === 'intro') {
    shade(c, 800, .86);
    titleLockup(c, u, .12, 1370, R.tag);
    const p = E.outCubic(prog(u, .7, 1.2));
    c.globalAlpha = p; drawText(c, R.subtitle || '', W / 2, 1478 + (1 - p) * 20, 'italic 400 50px Fraunces', rgba(COL.cream, .95), 'center'); c.globalAlpha = 1;
  } else if (s.kind === 'ingredients') {
    ingredients(c, s, u);
  } else if (s.kind === 'secrets') {
    secrets(c, s, u);
  } else if (s.kind === 'final') {
    shade(c, 800, .88);
    titleLockup(c, u, .15, 1300, R.tag);
    let p = E.outCubic(prog(u, .55, 1.05));
    c.globalAlpha = p; drawText(c, R.closing || '', W / 2, 1410 + (1 - p) * 20, 'italic 400 58px Fraunces', COL.saffron, 'center');
    c.globalAlpha = E.outCubic(prog(u, .85, 1.3)) * .9; drawText(c, R.stats || '', W / 2, 1476, '700 25px Mono', COL.cream, 'center', 2.5);
    c.globalAlpha = 1;
    if (R.cta) pill(c, R.cta, W / 2, 1562, u, 1.25, { solid: true, center: true, icon: 'save', font: '700 36px Grotesk' });
  } else {
    shade(c);
    stepBlock(c, s, t);
  }
}
function ingredients(c, s, u) {
  const X = 72, Y = 850, items = R.videoIngredients;
  const g = c.createLinearGradient(0, 560, 0, 860);
  g.addColorStop(0, 'rgba(14,9,5,0)'); g.addColorStop(1, 'rgba(14,9,5,.93)');
  c.fillStyle = g; c.fillRect(0, 560, W, H - 560);
  const pt = E.outExpo(prog(u, .1, .65));
  c.save(); c.beginPath(); c.rect(0, Y - 60, W, 80); c.clip();
  drawText(c, 'INGREDIENTES', X, Y + (1 - pt) * 80, '700 44px Grotesk', COL.saffron, 'left', 8);
  c.restore();
  c.globalAlpha = prog(u, .3, .6); drawText(c, R.servings || '', W - X, Y, 'italic 400 42px Fraunces', rgba(COL.cream, .9), 'right'); c.globalAlpha = 1;
  c.fillStyle = rgba(COL.cream, .5); c.fillRect(X, Y + 28, (W - 2 * X) * E.outExpo(prog(u, .15, .85)), 2);
  const rows = Math.ceil(items.length / 2), rowH = Math.min(108, 640 / rows);
  items.forEach(([q, name], k) => {
    const col = k < rows ? 0 : 1, row = k % rows, x = col ? 566 : X, y = Y + 96 + row * rowH;
    const t0 = .3 + k * E8 / 2, p = E.outExpo(prog(u, t0, t0 + .5));
    if (p <= 0) return;
    c.globalAlpha = Math.min(1, p * 1.4);
    drawText(c, q, x + (1 - p) * -26, y, 'italic 600 46px Fraunces', COL.saffron);
    drawText(c, name, x + (1 - p) * 26, y + 38, '500 33px Grotesk', COL.cream);
    c.globalAlpha = 1;
  });
  c.globalAlpha = E.outCubic(prog(u, .4 + items.length * E8 / 2, .9 + items.length * E8 / 2)) * .8;
  drawText(c, R.ingredientsNote || '', W / 2, Y + 96 + rows * rowH + 18, '700 24px Mono', COL.cream, 'center', 2);
  c.globalAlpha = 1;
}
function secrets(c, s, u) {
  const X = 84;
  c.fillStyle = `rgba(14,9,5,${.76 * prog(u, 0, .35)})`; c.fillRect(0, 0, W, H);
  const pn = E.outExpo(prog(u, .1, .7));
  c.save(); c.beginPath(); c.rect(0, 420, W, 220); c.clip();
  drawText(c, s.mark, X - 4, 570 + (1 - pn) * 220, 'italic 600 150px Fraunces', COL.saffron);
  c.restore();
  maskedWords(c, [s.title.toUpperCase()], X, 660, 74, '700 52px Grotesk', COL.cream, u, .25, .07);
  const step = s.every || 1.1;
  s.rows.forEach(([a, b], k) => {
    const t0 = .55 + k * step, p = E.outExpo(prog(u, t0, t0 + .6)), y = 800 + k * 196;
    if (p <= 0) return;
    c.globalAlpha = Math.min(1, p * 1.3);
    c.fillStyle = rgba(COL.cream, .28); c.fillRect(X, y - 58, (W - 2 * X) * p, 2);
    drawText(c, String(k + 1), X, y + 62, 'italic 600 124px Fraunces', COL.saffron);
    drawText(c, a, X + 112 + (1 - p) * 40, y + 16, '700 42px Grotesk', COL.cream);
    drawText(c, b, X + 112 + (1 - p) * 40, y + 70, '500 38px Grotesk', rgba(COL.cream, .86));
    c.globalAlpha = 1;
  });
  if (s.pill) pill(c, s.pill, X, 800 + s.rows.length * 196 + 6, u, .55 + s.rows.length * step, { solid: true, font: '700 36px Grotesk' });
}

// ───────── compositor ─────────
function frameScene(t) {
  const c = sctx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  const last = SC.length - 1, i = sceneAt(t);
  let k = -1, e = 0;                                     // which boundary are we near?
  for (const cand of [i, i + 1]) {
    if (cand < 1 || cand > last) continue;
    const hw = TR[cand][1], b = SC[cand].t0;
    if (hw && Math.abs(t - b) < hw) { k = cand; e = (t - (b - hw)) / (2 * hw); }
  }
  if (k < 0) {
    drawScene(c, i, t);
    const lp = prog(t, DUR - LOOP, DUR);
    if (lp > 0) { lA.globalAlpha = 1; drawScene(lA, 0, t - DUR); c.globalAlpha = E.inOutSine(lp); c.drawImage(layA, 0, 0); c.globalAlpha = 1; }
    return;
  }
  const type = TR[k][0];
  drawScene(lA, k - 1, t); drawScene(lB, k, t);
  c.fillStyle = COL.dark; c.fillRect(0, 0, W, H);
  if (type === 'whipL' || type === 'whipUp') {
    const q = E.inOutQuart(e), horiz = type === 'whipL';
    c.drawImage(layA, horiz ? -W * q : 0, horiz ? 0 : -H * q);
    c.drawImage(layB, horiz ? W * (1 - q) : 0, horiz ? 0 : H * (1 - q));
  } else if (type === 'zoom') {
    const za = 1 + .7 * E.inQuad(e), zb = lerp(1.45, 1, E.outCubic(e));
    c.save(); c.translate(W / 2, H / 2); c.scale(za, za); c.drawImage(layA, -W / 2, -H / 2); c.restore();
    c.save(); c.globalAlpha = E.inOutSine(clamp(e * 1.4 - .2)); c.translate(W / 2, H / 2); c.scale(zb, zb); c.drawImage(layB, -W / 2, -H / 2); c.restore();
  } else {
    c.drawImage(layA, 0, 0);
    c.globalAlpha = E.inOutSine(e); c.drawImage(layB, 0, 0); c.globalAlpha = 1;
    const peak = Math.sin(Math.PI * e);
    c.save(); c.globalCompositeOperation = 'screen';
    if (type === 'flash') { c.fillStyle = `rgba(255,236,205,${.85 * peak})`; c.fillRect(0, 0, W, H); }
    const g = c.createRadialGradient(W * (.1 + .8 * e), H * .3, 0, W * (.1 + .8 * e), H * .3, 1300);
    g.addColorStop(0, `rgba(255,160,70,${.5 * peak})`); g.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.restore();
  }
  c.globalAlpha = 1;
}

function hud(o, t) {
  if (!SEG.length) return;
  const t0 = SEG[0].t0, t1 = SEG[SEG.length - 1].t1;
  const a = prog(t, t0 - .15, t0 + .2) * (1 - prog(t, t1 - .1, t1 + .2));
  if (a <= 0) return;
  o.save(); o.globalAlpha = a;
  const n = SEG.length, x0 = 60, x1 = W - 60, gap = 9, sw = (x1 - x0 - gap * (n - 1)) / n, y = 196;
  let cur = SEG[0];
  SEG.forEach((g, k) => {
    const f = prog(t, g.t0, g.t1); if (t >= g.t0) cur = g;
    o.fillStyle = 'rgba(246,239,227,.3)'; o.beginPath(); o.roundRect(x0 + k * (sw + gap), y, sw, 6, 3); o.fill();
    if (f > 0) { o.fillStyle = COL.cream; o.beginPath(); o.roundRect(x0 + k * (sw + gap), y, Math.max(6, sw * f), 6, 3); o.fill(); }
  });
  drawText(o, R.title, x0, y + 52, '700 26px Grotesk', COL.cream, 'left', 5);
  drawText(o, cur.label || `PASO ${cur.n} / ${NSTEPS}`, x1, y + 52, '700 24px Mono', rgba(COL.cream, .9), 'right', 2);
  o.restore();
}
function post(o, src, t) {
  o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1;
  o.drawImage(src, 0, 0);
  o.globalCompositeOperation = 'soft-light'; o.fillStyle = 'rgba(255,170,90,.12)'; o.fillRect(0, 0, W, H);   // light warm grade: the footage is already warm
  o.globalCompositeOperation = 'source-over';
  o.fillStyle = VIGNETTE; o.fillRect(0, 0, W, H);
  hud(o, t);
  const f = Math.floor(t * FPS);
  o.save(); o.globalCompositeOperation = 'overlay'; o.globalAlpha = .055;
  o.translate((f * 97) % 256, (f * 57) % 256); o.fillStyle = GRAIN[f % 4]; o.fillRect(-256, -256, W + 256, H + 256);
  o.restore();
}
function inTransition(t) { for (let k = 1; k < TR.length; k++) if (Math.abs(t - SC[k].t0) < TR[k][1] && (TR[k][0].startsWith('whip') || TR[k][0] === 'zoom')) return true; return false; }
function renderAt(t, sub = SUB) {
  if (sub > 1 && inTransition(t)) sub = 14;
  for (let s = 0; s < sub; s++) {
    frameScene(Math.min(DUR - 1e-4, t + (s / sub) * SHUTTER / FPS));
    actx.globalAlpha = 1 / (s + 1); actx.drawImage(sceneC, 0, 0);
  }
  actx.globalAlpha = 1;
  post(out, accC, t);
}

// ───────── API / preview ─────────
window.reelReady = (async () => {
  await Promise.all(['600 100px Fraunces', 'italic 400 40px Fraunces', 'italic 600 40px Fraunces', '500 30px Grotesk', '700 30px Grotesk', '400 20px Mono', '700 20px Mono'].map(f => document.fonts.load(f, 'Aá½–·⁄')));
  const recipe = await (await fetch('recipe.json')).json();
  let clipIndex = {};
  try { const r = await fetch('clips/index.json'); if (r.ok) clipIndex = await r.json(); } catch (e) { /* no clips: photos only */ }
  setup(recipe, clipIndex);
  await loadAssets();
})();
window.renderFrame = async f => { await prepareClips(f / FPS); renderAt(f / FPS); };

if (!/[?&]render/.test(location.search)) {
  const params = new URLSearchParams(location.search);
  SUB = +(params.get('sub') || 1);
  const music = document.getElementById('music'), play = document.getElementById('play');
  window.reelReady.then(async () => {
    const at = params.get('t');
    if (at !== null) { window.renderFrame(Math.round(+at * FPS)); return; }
    await prepareClips(1.2); renderAt(1.2); play.hidden = false;
    const loop = async () => { const tt = Math.min(DUR - 1e-3, music.currentTime); await prepareClips(tt); renderAt(tt); if (!music.paused) requestAnimationFrame(loop); else play.hidden = false; };
    play.onclick = () => { play.hidden = true; music.currentTime = 0; music.play().then(loop); };
  });
}
