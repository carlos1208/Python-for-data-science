// Dibujo vectorial en canvas. Origen de cada figura: los pies. Una casilla mide 64 x 32.
const _p = {}, P2 = d => _p[d] || (_p[d] = new Path2D(d));
const fill = (c, d, col) => { c.fillStyle = col; c.fill(P2(d)); };
const line = (c, d, col, w = 2) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(P2(d)); };
const el = (c, x, y, a, b, col, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
const _s = {};
function sh(h, k) { // aclara (k>0) u oscurece (k<0)
  const id = h + k; if (_s[id]) return _s[id];
  const n = parseInt(h.slice(1), 16), t = k > 0 ? [255, 250, 225] : [24, 16, 48], a = Math.abs(k);
  return _s[id] = '#' + [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(v + (t[i] - v) * a).toString(16).padStart(2, '0')).join('');
}
const eyes = (c, x, y, g = 9, r = 2.4, col = '#241a35') => { el(c, x, y, r, r * 1.35, col); el(c, x + g, y, r, r * 1.35, col); el(c, x + .8, y - 1.1, r * .35, r * .4, '#fff'); el(c, x + g + .8, y - 1.1, r * .35, r * .4, '#fff'); };
const angry = (c, x, y, g, col = '#241a35') => { line(c, `M${x - 3} ${y - 7}L${x + 3} ${y - 4.5}M${x + g + 3} ${y - 7}L${x + g - 3} ${y - 4.5}`, col, 2); };

const HATS = {
  baluarte(c, k) { fill(c, 'M-16-50C-17-72 17-72 16-50L16-46L9-49L-9-49L-16-46Z', '#aeb9c4'); fill(c, 'M4-66C14-64 17-56 16-46L9-49Z', '#8794a5'); fill(c, 'M-3-67C-14-84-26-74-24-60C-18-68-10-68-3-65Z', k); fill(c, 'M-1.5-68h4v20h-4Z', '#d9e2e8'); },
  saeta(c, k) { fill(c, 'M-18-46C-22-72 12-80 17-54C12-60-4-62-10-52L-11-40Z', k); fill(c, 'M-18-46C-22-62-12-70-4-71C-14-62-12-52-11-40Z', sh(k, -.25)); fill(c, 'M-4-68C-8-88-22-90-26-84C-18-82-14-74-10-66Z', '#f2efe0'); },
  filo(c, k) { fill(c, 'M-17-44C-22-74 20-76 17-46L13-54C6-60-6-60-12-52Z', sh(k, -.2)); fill(c, 'M-13-45C-4-41 8-41 15-45L13-36C6-31-6-31-12-37Z', k); },
  piromante(c, k) { fill(c, 'M-25-54C-10-48 12-48 25-55C18-62 10-63 10-63L-10-95C-20-96-24-88-24-86C-17-88-14-82-12-62C-18-61-22-58-25-54Z', k); fill(c, 'M10-63L-10-95C-4-80 0-70 1-61Z', sh(k, -.25)); fill(c, 'M-12-62C-4-60 4-60 10-63L11-59C4-56-6-56-12-58Z', '#ffd35c'); },
  savia(c) { for (const [x, y, r] of [[-14, -58, -.9], [-8, -65, -.5], [0, -68, 0], [8, -65, .5], [14, -58, .9]]) el(c, x, y, 4, 8, x % 4 ? '#6fbf4a' : '#8fdc5e', r); el(c, 0, -63, 4, 4, '#ffe27a'); },
  domador(c, k) { fill(c, 'M-18-50C-20-72 20-72 18-50C10-57-10-57-18-50Z', sh(k, -.15)); fill(c, 'M-17-60L-19-76L-7-67ZM17-60L19-76L7-67Z', k); fill(c, 'M-15-63L-16-71L-10-67ZM15-63L16-71L10-67Z', '#f3c9a8'); el(c, -5, -61, 2, 2, '#241a35'); el(c, 6, -61, 2, 2, '#241a35'); },
  cronista(c, k) { fill(c, 'M-21-57C-10-52 10-52 21-57L19-61L12-62L14-86C4-90-6-90-15-86L-12-62L-19-61Z', sh(k, -.45)); fill(c, 'M-12-68C-4-65 4-65 12.500-68L12-62C4-59-4-59-12-62Z', k); el(c, 7, -67, 6, 6, '#f7e7b0'); line(c, 'M7-67v-4M7-67h3', '#4a3520', 1.4); },
  sanguino(c) { fill(c, 'M-13-60C-24-60-29-70-25-82C-22-74-14-72-8-66ZM13-60C24-60 29-70 25-82C22-74 14-72 8-66Z', '#efe3c8'); fill(c, 'M13-60C24-60 29-70 25-82C26-70 18-66 10-64Z', '#c9b48e'); },
  tahur(c, k) { fill(c, 'M-26-60C-14-52 14-52 26-62C20-64 16-66 12-76C2-82-8-80-13-74C-15-66-20-62-26-60Z', '#4a2c3c'); fill(c, 'M-26-60C-14-52 14-52 26-62L24-59C14-49-14-49-25-57Z', k); fill(c, 'M10-68C18-86 30-84 32-78C24-78 20-72 16-64Z', '#e2583e'); },
  runico(c, k) { fill(c, 'M-19-40C-24-74 0-82 4-82C14-76 22-62 18-40L13-50C6-60-6-60-12-50Z', k); fill(c, 'M4-82C14-76 22-62 18-40L13-50C14-62 10-72 4-82Z', sh(k, -.28)); line(c, 'M-3-72L3-66L-3-61', '#c9fff2', 2.2); },
};
const WEAPONS = {
  baluarte(c, k) { fill(c, 'M21-52L25-56L29-52L28-20L22-20Z', '#dfe8ec'); fill(c, 'M25-56L29-52L28-20H25Z', '#a9b8c4'); fill(c, 'M17-21H33V-17H17Z', '#d9a83c'); fill(c, 'M-34-36C-26-40-18-40-10-36C-9-20-14-10-22-6C-30-10-35-20-34-36Z', '#d9a83c'); fill(c, 'M-31-33C-25-36-19-36-13-33C-13-20-16-13-22-10C-28-13-31-20-31-33Z', k); fill(c, 'M-22-35C-18-35-16-34-13-33C-13-20-16-13-22-10Z', sh(k, -.22)); },
  saeta(c) { line(c, 'M20-54C36-42 36-18 20-6', '#8a5528', 4); line(c, 'M20-54L16-30L20-6', '#f5efdc', 1.2); line(c, 'M10-30H34', '#e9d9a8', 2); fill(c, 'M34-34L42-30L34-26Z', '#dfe8ec'); },
  filo(c) { fill(c, 'M19-24L23-44L28-24Z', '#e3ebf2'); fill(c, 'M23-44L28-24H24Z', '#a5b4c6'); fill(c, 'M17-25H30V-22H17Z', '#3a3350'); fill(c, 'M-26-22L-22-42L-17-22Z', '#e3ebf2'); fill(c, 'M-28-23H-15V-20H-28Z', '#3a3350'); },
  piromante(c, k, t) { const f = Math.sin(t / 90) * 2; el(c, 24, -34, 12, 12, 'rgba(255,170,60,.28)'); fill(c, 'M17-30C15-40 24-42 23-52C32-46 34-34 30-29C26-25 19-25 17-30Z', '#ff7a2e'); el(c, 24, -32 + f * .4, 4, 6, '#ffe27a'); },
  savia(c) { line(c, 'M25-4L23-54', '#8a5a34', 4); line(c, 'M23-54C14-64 28-72 32-62', '#8a5a34', 3.5); el(c, 25, -60, 5, 6, '#ff9cbf'); el(c, 23.500, -62, 1.600, 2, '#fff'); el(c, 19, -46, 3, 6, '#8fdc5e', -.9); },
  domador(c) { line(c, 'M20-24C34-30 40-48 28-52C18-54 20-42 30-40C42-38 46-26 38-16', '#7a4a25', 3); line(c, 'M17-20L23-28', '#3a2415', 5); },
  cronista(c, k, t) { line(c, 'M26-4V-46', '#5a4a6a', 3.500); el(c, 26, -54, 11, 11, '#d9a83c'); el(c, 26, -54, 8, 8, '#fdf6df'); c.save(); c.translate(26, -54); c.rotate(t / 900); line(c, 'M0 0V-6M0 0L3 2', '#3c2c50', 1.700); c.restore(); },
  sanguino(c) { line(c, 'M24-2V-58', '#5d3a24', 4.500); fill(c, 'M24-60C36-66 44-56 42-40C36-46 30-44 25-42Z', '#dfe5ea'); fill(c, 'M42-40C36-46 30-44 25-42L25-47C32-50 38-48 42-40Z', '#c23a45'); fill(c, 'M22-58C14-62 10-54 11-46C15-49 19-48 22-46Z', '#b7c1cc'); },
  tahur(c, k, t) { for (let i = 0; i < 3; i++) { c.save(); c.translate(24, -26); c.rotate(-.5 + i * .45 + Math.sin(t / 500) * .05); fill(c, 'M-5-20H5V-2H-5Z', i === 1 ? '#fff' : '#f2e8d6'); fill(c, 'M0-15L3-11L0-7L-3-11Z', i === 1 ? '#d2344a' : '#33284a'); c.restore(); } },
  runico(c, k, t) { const y = Math.sin(t / 500) * 2; c.save(); c.translate(0, y); fill(c, 'M16-52L34-56L38-28L20-24Z', '#5f6b7d'); fill(c, 'M34-56L38-28L34-27L30-55Z', '#475063'); line(c, 'M22-46L28-40L22-34M31-47V-34', '#7dffe0', 2.200); c.restore(); },
};
function drawHero(c, h, t, o = {}) {
  const k = h.col, d = sh(k, -.25), w = o.walk ? Math.sin(t / 70) * 5 : 0, b = o.walk ? Math.abs(Math.sin(t / 70)) * -2 : Math.sin(t / 420) * 1.1, sk = h.skin || '#f2c39b';
  c.save();
  fill(c, 'M-10-14H-2V-2H-10Z', '#3a2c3f'); fill(c, 'M2-14H10V-2H2Z', '#2c2133');
  el(c, -6 + w * .6, -2, 6.500, 3.600, '#54382c'); el(c, 6 - w * .6, -2, 6.500, 3.600, '#432b22');
  c.translate(0, b);
  if (['filo', 'saeta', 'cronista', 'runico', 'baluarte'].includes(h.cls)) fill(c, 'M-11-36C-24-24-24-12-20-6C-10-10 6-10 14-7C16-20 14-30 11-36Z', sh(k, -.45));
  fill(c, 'M-11-37C-15-24-15-16-14-10C-5-6 6-6 14-10C15-18 14-28 11-37Z', k);
  fill(c, 'M3-38C5-26 5-16 4-7C8-7 12-9 14-10C15-18 14-28 11-37Z', d);
  fill(c, 'M-14-19C-5-15 6-15 14.500-19L14.500-14.500C6-11-5-11-14-14.500Z', '#4a3026'); fill(c, 'M-4-18H4V-12H-4Z', '#ffd35c');
  if (h.cls === 'savia' || h.cls === 'piromante' || h.cls === 'runico') fill(c, 'M-14-14C-17-8-17-5-16-3C-6 0 8 0 16-3C17-6 16-10 14-14C6-10-6-10-14-14Z', k);
  el(c, -14, -27, 4.500, 8, sh(k, .12), .35); el(c, 15, -27, 4.500, 8, d, -.45);
  el(c, -17, -20, 3.800, 3.800, sk); el(c, 19, -21, 3.800, 3.800, sk);
  if (h.cls === 'baluarte') { el(c, -12, -35, 6, 4.500, '#aeb9c4'); el(c, 12, -35, 6, 4.500, '#8794a5'); }
  el(c, 0, -49, 16, 15, h.hair); // pelo
  el(c, 1.500, -46.500, 14, 12.500, sk); el(c, 7, -43, 8, 8, 'rgba(190,90,70,.10)');
  eyes(c, -2.500, -46, 9.500, 2.300);
  line(c, 'M0-39.500C2-38 5-38 7-39.500', '#7a3f35', 1.400);
  fill(c, 'M-15-46C-18-66 18-68 16-48C12-54 8-56 2-55C-4-54-10-54-15-46Z', h.hair);
  if (h.cls === 'sanguino') { fill(c, 'M-10-41C-8-28 10-27 13-41C8-37-4-36-10-41Z', h.hair); line(c, 'M9-52L12-45', '#c23a45', 1.800); }
  if (h.cls === 'savia') { fill(c, 'M-14-52C-24-44-22-30-15-26C-14-34-13-42-12-48Z', h.hair); }
  HATS[h.cls](c, k); WEAPONS[h.cls](c, k, t);
  c.restore();
}

const MOBS = {
  gel(c, a, b, t) { const s = Math.sin(t / 300) * .05; c.save(); c.scale(1 + s, 1 - s); fill(c, 'M-24-2C-30-14-20-40 0-42C20-40 30-14 24-2C14 3-14 3-24-2Z', a); fill(c, 'M8-41C24-34 29-14 24-2C16 1 8 2 0 2C16-6 18-28 8-41Z', sh(a, -.2)); el(c, -10, -31, 6, 4, sh(a, .55), -.6); el(c, 0, -8, 14, 6, sh(a, .18)); eyes(c, -5, -21, 13, 3.200); fill(c, 'M-5-13C0-7 8-7 12-13C6-11 0-11-5-13Z', '#3a1f3f'); el(c, 15, -34, 3, 3, b); el(c, -17, -15, 2, 2, b); c.restore(); },
  bestia(c, a, b, t) { const w = Math.sin(t / 160) * 1; const d = sh(a, -.22); fill(c, 'M-20-12H-13V0H-20ZM6-12H13V0H6Z', d); fill(c, 'M-13-12H-7V-1H-13ZM12-12H18V-1H12Z', sh(a, -.38)); fill(c, 'M-22-26C-34-30-36-42-30-46C-28-38-22-36-17-32Z', d); el(c, -3, -20, 22, 13, a); el(c, -4, -12, 17, 5, b); fill(c, 'M-18-29L-13-36L-8-31L-3-38L2-31L6-36L8-28Z', d); c.save(); c.translate(0, w); fill(c, 'M6-44L9-56L16-46ZM20-46L28-55L28-42Z', d); el(c, 17, -34, 14, 13, a); el(c, 24, -29, 9, 7, b); el(c, 30, -31, 3, 2.400, '#241a35'); eyes(c, 13, -37, 10, 2.500); angry(c, 13, -37, 10); fill(c, 'M20-24L22-18L24-24ZM27-24L29-19L30-25Z', '#fff'); c.restore(); },
  ave(c, a, b, t) { const f = Math.sin(t / 140) * 9; c.save(); c.translate(0, -14 + Math.sin(t / 280) * 3); c.save(); c.translate(-10, -20); c.rotate(f * .04 - .3); fill(c, 'M2-4C-14-20-34-16-38-6C-30-6-32 0-26 2C-22 0-20 6-14 6C-8 8 0 8 4 4Z', sh(a, -.28)); c.restore(); el(c, 0, -20, 16, 17, a); el(c, 3, -14, 11, 11, b); c.save(); c.translate(8, -22); c.rotate(.3 - f * .04); fill(c, 'M-2-4C12-22 30-18 34-8C28-8 28-2 22 0C18-2 16 4 10 4C6 6 0 6-3 4Z', sh(a, -.12)); c.restore(); el(c, 3, -37, 13, 12, a); fill(c, 'M-4-46C-10-56-4-58-2-54C0-60 6-58 4-48Z', sh(a, -.25)); eyes(c, 1, -39, 10, 2.800); angry(c, 1, -39, 10); fill(c, 'M6-35L20-31L6-28Z', '#ffb02e'); fill(c, 'M6-31L20-31L6-28Z', '#d9822b'); line(c, 'M-4-4V3M6-4V3', '#d9822b', 2.500); c.restore(); },
  seta(c, a, b, t) { const s = Math.sin(t / 350) * 1.200; fill(c, 'M-12-26C-15-12-16-4-12 0C-4 3 6 3 13 0C16-6 14-14 11-26Z', sh(b, .1)); fill(c, 'M4-26C7-14 7-4 5 2C9 2 12 1 13 0C16-6 14-14 11-26Z', sh(b, -.16)); c.save(); c.translate(0, s); fill(c, 'M-30-24C-34-46-14-58 0-58C16-58 34-44 30-24C18-17-18-17-30-24Z', a); fill(c, 'M8-57C24-52 33-40 30-24C24-20 16-19 8-19C22-28 22-46 8-57Z', sh(a, -.22)); el(c, -14, -42, 6, 5, b); el(c, 5, -49, 5, 4, b); el(c, 17, -34, 5, 6, b); el(c, -4, -29, 4, 3, b); c.restore(); eyes(c, -4, -13, 10, 2.600); angry(c, -4, -13, 10); el(c, -15, -8, 5, 4, b); el(c, 16, -8, 5, 4, sh(b, -.16)); },
  cangrejo(c, a, b, t) { const w = Math.sin(t / 220) * 3; line(c, 'M-16-8L-26-2M-12-6L-20 2M16-8L26-2M12-6L20 2', sh(a, -.3), 4); line(c, 'M-18-16L-28-28M18-16L28-28', sh(a, -.2), 6); c.save(); c.translate(0, w); fill(c, 'M-36-46C-46-36-38-24-28-26C-20-28-20-40-26-46L-29-36Z', a); fill(c, 'M36-46C46-36 38-24 28-26C20-28 20-40 26-46L29-36Z', sh(a, -.15)); c.restore(); el(c, 0, -15, 23, 14, a); fill(c, 'M4-29C18-28 25-18 22-10C16-2 6-1 0-1C14-8 14-22 4-29Z', sh(a, -.2)); el(c, 0, -7, 14, 5, b); line(c, 'M-7-27V-37M7-27V-37', a, 4); el(c, -7, -39, 5.500, 5.500, '#fff'); el(c, 7, -39, 5.500, 5.500, '#fff'); el(c, -6, -39, 2.500, 3, '#241a35'); el(c, 8, -39, 2.500, 3, '#241a35'); el(c, -13, -21, 3, 2, b); el(c, 12, -22, 3, 2, b); line(c, 'M-5-13C-1-10 3-10 7-13', '#4a1f2a', 2); },
  golem(c, a, b, t) { const w = Math.sin(t / 500) * 1.500, d = sh(a, -.25); fill(c, 'M-17-14L-4-14L-5 0L-19 0ZM5-14L17-14L19 0L6 0Z', d); c.save(); c.translate(0, w); fill(c, 'M-34-44L-22-48L-18-20L-24-8L-36-12L-38-28Z', d); fill(c, 'M24-46L36-40L38-24L34-8L22-10L20-28Z', sh(a, -.38)); fill(c, 'M-24-46L-6-56L18-52L26-36L20-12L-16-10L-24-26Z', a); fill(c, 'M18-52L26-36L20-12L4-11L10-34Z', d); fill(c, 'M-12-66L6-70L16-60L14-46L-10-46L-15-56Z', sh(a, .14)); fill(c, 'M6-70L16-60L14-46L4-46Z', sh(a, -.08)); el(c, -5, -56, 3, 3.400, b); el(c, 7, -56, 3, 3.400, b); line(c, 'M-12-36L-4-30L-8-22M10-28L4-20', b, 2.500); c.restore(); },
  espectro(c, a, b, t) { c.save(); c.translate(0, -8 + Math.sin(t / 380) * 4); const w = Math.sin(t / 200) * 3; c.globalAlpha *= .93; fill(c, 'M-20-34C-20-62 20-62 20-34C22-20 22-10 26 2C18-2 14 2 10 6C6-1 0-1-4 6C-8 0-14-2-24 3C-19-12-20-22-20-34Z', a); fill(c, 'M6-55C16-52 20-44 20-34C22-20 22-10 26 2C20-1 16 0 13 3C12-14 16-40 6-55Z', sh(a, -.22)); el(c, -24 + w * .4, -24, 5, 9, a, .7); el(c, 25 + w * .4, -24, 5, 9, sh(a, -.2), -.7); el(c, -5, -36, 5, 7, sh(a, -.75)); el(c, 8, -36, 5, 7, sh(a, -.75)); el(c, -5, -35, 2.200, 3, b); el(c, 8, -35, 2.200, 3, b); el(c, 1.500, -23, 3.500, 5, sh(a, -.75)); fill(c, 'M-10-53C-6-66 4-70 2-78C10-70 14-62 8-53Z', b); c.restore(); },
  planta(c, a, b, t) { const s = Math.sin(t / 380) * .06; fill(c, 'M-26 0C-32-14-14-18 0-6C14-18 32-14 26 0C12 4-12 4-26 0Z', sh(a, -.2)); fill(c, 'M-22-1C-24-10-10-12 0-3C-6 1-16 2-22-1Z', a); c.save(); c.rotate(s); line(c, 'M0-4C-8-16 6-24 0-34', a, 6); fill(c, 'M-3-18C-18-18-22-28-18-32C-10-30-6-26-3-18Z', a); for (let i = 0; i < 7; i++) { const g = i / 7 * 6.283 + .3; el(c, 2 + Math.cos(g) * 15, -46 + Math.sin(g) * 14, 9, 7, i % 2 ? b : sh(b, -.14), g); } el(c, 2, -46, 13, 13, sh(b, .4)); eyes(c, -2, -49, 9, 2.500); angry(c, -2, -49, 9); fill(c, 'M-6-43C-2-34 8-34 12-43L9-41L6-43L3-41L0-43L-3-41Z', '#5a1530'); c.restore(); },
  hueso(c, a, b, t) { const w = Math.sin(t / 400) * 1.200; line(c, 'M-6-14L-8-1M6-14L8-1', '#efe6cf', 4.500); c.save(); c.translate(0, w); fill(c, 'M-14-38C-17-24-16-16-15-10C-6-7 6-7 15-10C16-20 15-30 13-38Z', a); fill(c, 'M4-38C6-26 6-16 5-8C9-8 13-9 15-10C16-20 15-30 13-38Z', sh(a, -.25)); line(c, 'M-10-30H8M-10-24H8M-10-18H8', b, 2); line(c, 'M-14-34L-21-20M14-34L22-24', '#efe6cf', 4.500); fill(c, 'M20-22L25-54L30-54L26-22Z', '#c5ced6'); fill(c, 'M15-24H32V-20H15Z', b); el(c, 0, -50, 14, 13, '#f7efdb'); fill(c, 'M-8-42H9V-34H-8Z', '#efe6cf'); el(c, -4, -50, 4, 5, '#2a1d38'); el(c, 7, -50, 4, 5, '#2a1d38'); el(c, -4, -49, 1.600, 1.800, b); el(c, 7, -49, 1.600, 1.800, b); line(c, 'M-4-39V-35M0-39V-35M4-39V-35', '#8a7c66', 1.200); fill(c, 'M-15-52C-16-70 16-70 15-52C8-58-8-58-15-52Z', a); el(c, 0, -64, 3.500, 3.500, b); c.restore(); },
  draco(c, a, b, t) { const f = Math.sin(t / 260) * 4, d = sh(a, -.25); fill(c, 'M-14-8C-30-4-40-10-42-20C-34-16-26-18-16-22Z', d); fill(c, `M-8-32C-20-${54 + (f | 0)}-36-56-42-48C-34-46-34-38-30-34C-24-36-20-28-10-24Z`, sh(a, -.4)); fill(c, 'M-14-10H-4V0H-16ZM6-10H16V0H4Z', d); el(c, 0, -19, 18, 15, a); el(c, 5, -15, 11, 11, b); line(c, 'M-1-11H11M0-17H12', sh(b, -.25), 1.500); fill(c, `M4-32C16-${54 + (f | 0)} 34-56 40-46C32-46 32-38 27-34C22-36 16-28 8-26Z`, d); c.save(); c.translate(0, f * .3); fill(c, 'M-4-54L-12-66L2-60ZM12-56L18-68L20-54Z', b); fill(c, 'M-10-44C-12-60 14-62 18-50C28-48 30-40 24-36C12-30-8-32-10-44Z', a); fill(c, 'M10-38C16-34 22-34 24-36C30-40 28-48 18-50C22-44 18-40 10-38Z', d); eyes(c, 0, -48, 11, 2.700); angry(c, 0, -48, 11); el(c, 24, -44, 1.200, 1.200, '#241a35'); fill(c, 'M12-37L14-31L16-37ZM19-37L21-32L23-38Z', '#fff'); c.restore(); },
  ojo(c, a, b, t) { c.save(); c.translate(0, -16 + Math.sin(t / 420) * 4); const w = Math.sin(t / 220) * 3; line(c, `M-12-8C-16 4-${10 + w} 6-14 14M0-4C${w} 6-2 8 2 16M12-8C14 2 ${10 + w} 8 16 12`, sh(a, -.2), 4.500); el(c, 0, -26, 24, 23, a); fill(c, 'M8-48C24-42 28-20 14-8C8-4 2-3-2-3C16-14 20-36 8-48Z', sh(a, -.25)); el(c, 3, -26, 15, 14, '#fbf7ee'); el(c, 6, -26, 8.500, 9, b); el(c, 7, -26, 3.500, 6.500, '#1c1230'); el(c, 9.500, -30, 2, 2.300, '#fff'); fill(c, 'M-20-38C-12-52 14-52 22-38C12-42-8-42-20-38Z', sh(a, -.4)); fill(c, 'M-12-46L-18-60L-4-49ZM6-49L12-62L16-46Z', sh(a, -.35)); c.restore(); },
  insecto(c, a, b, t) { const f = Math.sin(t / 45) * .16; line(c, 'M-10-8L-20 0M-2-6L-6 2M8-6L12 2M14-10L24 0', '#33284a', 2.500); c.save(); c.translate(0, Math.sin(t / 260) * 2); c.save(); c.translate(-2, -26); c.rotate(-.5 + f); el(c, -14, -8, 20, 8, 'rgba(235,250,255,.62)', .5); c.restore(); c.save(); c.translate(4, -28); c.rotate(.3 - f); el(c, 8, -14, 9, 19, 'rgba(235,250,255,.5)', .6); c.restore(); el(c, -9, -16, 17, 11, a, -.15); line(c, 'M-16-25L-13-7M-8-27L-5-6', b, 3.500); el(c, 14, -24, 12, 11, sh(a, .1)); eyes(c, 11, -26, 9, 3.400, '#7a1f3d'); line(c, 'M10-34C8-44 2-46 0-44M18-34C22-44 28-44 30-42', '#33284a', 2); fill(c, 'M19-20L33-13L20-15Z', '#33284a'); c.restore(); },
};
const crown = c => { fill(c, 'M-11 0L-14-13L-6-7L0-16L6-7L14-13L11 0Z', '#ffcf3f'); fill(c, 'M0-16L6-7L14-13L11 0H2Z', '#e0a021'); el(c, 0, -4, 2.200, 2.200, '#e2364d'); };
const CROWN_Y = { gel: -39, bestia: -45, ave: -61, seta: -56, cangrejo: -42, golem: -67, espectro: -62, planta: -59, hueso: -65, draco: -58, ojo: -62, insecto: -34 };
const CROWN_X = { bestia: 17, insecto: 14, draco: 5, ave: 3 };
function drawUnit(c, u, t, o = {}) {
  if (u.hero || u.cls) return drawHero(c, u.hero || u, t, o);
  c.save(); if (o.walk) c.translate(0, -Math.abs(Math.sin(t / 80)) * 4);
  MOBS[u.art](c, u.c[0], u.c[1], t);
  if (u.boss) { c.translate(CROWN_X[u.art] || 0, CROWN_Y[u.art]); c.scale(.8, .8); crown(c); }
  c.restore();
}

// ---- Escenario ----
const trunk = (c, w = 4, h = 16, k = '#7a5136') => { fill(c, `M-${w} 0L-${w - 1}-${h}H${w - 1}L${w} 0C2 2-2 2-${w} 0Z`, k); fill(c, `M0-${h}H${w - 1}L${w} 0C3 1 1 1 0 1Z`, sh(k, -.3)); };
const DECOR = {
  arbol(c, R) { const g = sh(R.g[1], -.22); trunk(c); el(c, 0, -36, 24, 22, sh(g, -.2)); el(c, -4, -40, 20, 18, g); el(c, -9, -47, 10, 8, sh(g, .22)); el(c, 9, -28, 3, 3, '#e2583e'); el(c, -12, -32, 3, 3, '#e2583e'); },
  pino(c, R) { const g = sh(R.g[1], -.25); trunk(c, 4, 12); fill(c, 'M0-74L15-46H9L21-26H11L25-8C10-2-10-2-25-8L-11-26H-21L-9-46H-15Z', g); fill(c, 'M0-74L15-46H9L21-26H11L25-8C18-5 10-4 2-4Z', sh(g, -.25)); },
  nevado(c, R) { DECOR.pino(c, { g: [0, '#4d8a86'] }); fill(c, 'M0-74L10-55C4-59 0-52-4-58L-10-55ZM-21-26L-12-38C-6-30 2-38 8-32L14-37L21-26C10-31 0-24-8-29Z', '#fff'); },
  roca(c, R) { const k = R.rock || sh(R.side, .3); fill(c, 'M-25-2L-20-20L-6-32L12-28L24-12L25-1C10 5-12 5-25-2Z', k); fill(c, 'M12-28L24-12L25-1C18 2 10 3 4 3L6-16Z', sh(k, -.28)); fill(c, 'M-20-20L-6-32L12-28L4-20L-10-15Z', sh(k, .28)); },
  flor(c) { for (const [x, y, k] of [[-14, -4, '#f06a9b'], [0, -14, '#ffd35c'], [13, -5, '#fff'], [3, 1, '#b98cff']]) { line(c, `M${x} ${y + 3}V${y - 14}`, '#3f7d3a', 2.500); for (let i = 0; i < 5; i++) el(c, x + Math.cos(i * 1.257) * 5, y - 17 + Math.sin(i * 1.257) * 5, 4, 4, k); el(c, x, y - 17, 3, 3, '#e08a2e'); } el(c, -7, 0, 9, 5, '#4d8f42'); el(c, 9, 1, 9, 5, '#437f3a'); },
  coral(c) { line(c, 'M0 0C-2-14-14-14-16-32M0-6C4-18 14-18 16-38M0-10V-44M-9-18C-20-20-22-26-24-28', '#b83e55', 8); line(c, 'M-1-1C-3-14-15-14-17-32M-1-8C3-18 13-18 15-38M-1-10V-44', '#f0697a', 5); },
  palmera(c, R) { line(c, 'M0 0C6-16 2-34-4-50', '#8a5f38', 7); line(c, 'M-2 0C4-16 0-34-6-50', '#a97b4b', 3); for (const [d, k] of [['M-4-52C-20-66-36-54-38-40C-28-50-16-48-4-52Z', '#2f8a56'], ['M-4-52C10-70 30-60 34-44C22-52 10-50-4-52Z', '#277a4b'], ['M-4-52C-16-46-22-36-20-24C-12-34-6-40-4-52Z', '#3fa267'], ['M-4-52C8-48 16-38 16-26C6-34-2-42-4-52Z', '#2f8a56'], ['M-4-52C-10-68 0-78 10-78C4-70 2-62-4-52Z', '#3fa267']]) fill(c, d, k); },
  cristal(c) { fill(c, 'M-18 0L-24-22L-15-34L-7-20L-8 1Z', '#6fd0e8'); fill(c, 'M-10 2L-10-40L1-60L11-40L9 3Z', '#9be7f5'); fill(c, 'M1-60L11-40L9 3L1 3Z', '#4aa9cf'); fill(c, 'M10 1L13-22L21-30L26-18L20 0Z', '#58bfe0'); fill(c, 'M-10-40L1-60L0-36Z', '#e2fbff'); },
  viga(c) { fill(c, 'M-22 0V-44H-14V0ZM14 0V-44H22V0Z', '#7a5338'); fill(c, 'M-28-52H28V-42H-28Z', '#99693f'); fill(c, 'M-18 0V-42H18V0Z', '#231c22'); fill(c, 'M-28-44H28V-42H-28ZM18-42H22V0H18Z', '#4f3524'); el(c, 0, -36, 4, 5, '#ffd35c'); },
  seco(c) { line(c, 'M0 0C-2-16 4-26 0-42M1-22C10-28 14-34 16-46M0-30C-8-34-12-42-12-52M12-34L22-38', '#4a3a38', 6); line(c, 'M-1-2C-3-16 2-26-1-42', '#7a635c', 2); },
  junco(c) { for (const [x, h] of [[-14, 30], [-6, 44], [3, 36], [11, 48], [17, 28]]) { line(c, `M${x} 0L${x * 1.2}-${h}`, '#5d7a3a', 3); el(c, x * 1.2, -h, 3, 8, '#7a4a2a'); } el(c, 0, 0, 22, 6, '#566b35'); },
  cactus(c) { line(c, 'M0-2V-50', '#3f8f5a', 14); line(c, 'M0-22H-16V-36M0-16H16V-32', '#3f8f5a', 9); line(c, 'M4-3V-49M18-17V-31', '#2f7449', 4); el(c, 0, -58, 5, 4, '#f06a9b'); },
  ruina(c, R) { const k = R.rock || '#d9bf8e'; fill(c, 'M-14 2V-50L-6-56L2-48L12-54L14 2C6 6-6 6-14 2Z', k); fill(c, 'M4-49L12-54L14 2C10 4 7 5 4 5Z', sh(k, -.25)); line(c, 'M-14-36H13M-14-18H14', sh(k, -.35), 2); fill(c, 'M12 4L18-10L28-8L30 2Z', sh(k, -.1)); },
  hielo(c) { fill(c, 'M-24 0L-14-30L-6-14L2-54L12-18L18-32L25 0C10 5-10 5-24 0Z', '#bfe6f7'); fill(c, 'M2-54L12-18L18-32L25 0C18 3 10 4 4 4Z', '#86bfe0'); fill(c, 'M-14-30L-6-14L-12-2ZM2-54L5-30L-2-24Z', '#fff'); },
  setagigante(c) { fill(c, 'M-7 2L-5-36H6L9 2C4 5-3 5-7 2Z', '#e9e0ff'); fill(c, 'M1-36H6L9 2C7 3 5 4 3 4Z', '#b9a8e0'); fill(c, 'M-32-34C-34-58-12-70 2-70C20-70 36-56 32-34C18-26-18-26-32-34Z', '#c64fb0'); fill(c, 'M10-69C28-64 35-50 32-34C26-31 20-29 13-29C26-42 24-58 10-69Z', '#93358c'); el(c, -14, -50, 6, 5, '#ffc7f2'); el(c, 5, -59, 5, 4, '#ffc7f2'); el(c, 18, -44, 5, 6, '#ffc7f2'); },
  volcan(c) { fill(c, 'M-28 2L-10-44H9L28 2C12 8-12 8-28 2Z', '#544240'); fill(c, 'M3-44H9L28 2C20 5 12 6 6 6Z', '#372a2a'); fill(c, 'M-10-44H9L6-36L8-20L2-28L-1-10L-5-32Z', '#ff7a2e'); el(c, -.5, -44, 9.500, 3, '#ffd35c'); },
  obelisco(c) { fill(c, 'M-12 2L-9-60L0-74L9-60L12 2C6 6-6 6-12 2Z', '#4a4570'); fill(c, 'M0-74L9-60L12 2C8 4 4 5 0 5Z', '#302b52'); line(c, 'M-4-50L2-44L-4-38M-4-28H3M-4-20L2-14', '#7ff6ff', 2.200); },
};
const NPCS = {
  tienda(c) { fill(c, 'M-34 4V-30H34V4C14 12-14 12-34 4Z', '#a8683c'); fill(c, 'M8 9V-30H34V4C26 7 18 9 8 9Z', '#824c2b'); for (let i = 0; i < 6; i++) fill(c, `M${-39 + i * 13}-30C${-39 + i * 13}-20 ${-26 + i * 13}-20 ${-26 + i * 13}-30L${-21 + i * 8.400}-58H${-29.500 + i * 8.400}Z`, i % 2 ? '#fff3dc' : '#e2583e'); el(c, -16, -10, 6, 6, '#ffd35c'); el(c, -4, -9, 5, 6, '#7ed957'); el(c, 10, -10, 6, 5, '#e08bff'); },
  forja(c, t) { fill(c, 'M-32 4V-34L-22-44H22L32-34V4C14 12-14 12-32 4Z', '#8a8794'); fill(c, 'M22-44L32-34V4C26 7 20 8 14 9V-44Z', '#63606f'); fill(c, 'M-18 6V-18C-18-32 10-32 10-18V8C0 9-10 8-18 6Z', '#2a1d28'); const f = Math.sin(t / 110) * 2; fill(c, 'M-14 5C-16-8-6-10-6-22C2-14 8-6 6 6C0 8-8 8-14 5Z', '#ff7a2e'); el(c, -3, 0 + f * .3, 4, 7 + f, '#ffe27a'); fill(c, 'M6-44V-72H20V-44Z', '#706d7c'); el(c, 13, -80 - f, 7, 6, 'rgba(255,255,255,.45)'); },
  misiones(c) { fill(c, 'M-24 2V-50H-18V2ZM18 2V-50H24V2Z', '#6b4327'); fill(c, 'M-30-52H30V-14H-30Z', '#a8683c'); fill(c, 'M-34-60L0-70L34-60V-52H-34Z', '#c9503c'); fill(c, 'M-24-46H-8V-24H-24Z', '#fff3dc'); fill(c, 'M-3-44H10V-28H-3Z', '#ffe7a8'); fill(c, 'M14-47H26V-20H14Z', '#fff3dc'); line(c, 'M-21-40H-11M-21-34H-13M0-38H7M17-40H23M17-33H23', '#8a7258', 2); },
  portal(c, t) { fill(c, 'M-34 6L-24-6H24L34 6C16 15-16 15-34 6Z', '#7c8796'); fill(c, 'M-28-2V-44C-28-82 28-82 28-44V-2H18V-44C18-68-18-68-18-44V-2Z', '#9aa7b5'); fill(c, 'M10-68C22-64 28-56 28-44V-2H18V-44C18-54 15-60 8-63Z', '#66727f'); const g = Math.sin(t / 300) * .12 + .85; c.save(); c.globalAlpha *= g; el(c, 0, -32, 17, 30, '#3fd0c0'); el(c, 0, -32, 11, 21, '#8ff5e2'); el(c, 0, -32, 5, 11, '#fff'); c.restore(); },
  mazmorra(c, t) { fill(c, 'M-40 6L-34-40L-18-62L8-68L30-52L40 6C18 16-18 16-40 6Z', '#6f6878'); fill(c, 'M8-68L30-52L40 6C30 11 20 13 12 13L20-30Z', '#4c4656'); fill(c, 'M-20 10V-22C-20-46 20-46 20-22V10C8 13-8 13-20 10Z', '#17101f'); const f = Math.sin(t / 100); el(c, -29, -28, 4, 7 + f, '#ffb02e'); el(c, 29, -28, 4, 7 - f, '#ffb02e'); el(c, -6, -14, 2, 2.500, '#ff4f6a'); el(c, 5, -14, 2, 2.500, '#ff4f6a'); },
};
const diamond = (c, x, y, s = 1) => { c.beginPath(); c.moveTo(x, y - 16 * s); c.lineTo(x + 32 * s, y); c.lineTo(x, y + 16 * s); c.lineTo(x - 32 * s, y); c.closePath(); };

// ---- Portada ----
function drawPoster(c, W, H, t) {
  const g = c.createLinearGradient(0, 0, 0, H * .75); g.addColorStop(0, '#176b76'); g.addColorStop(.6, '#6cc3b0'); g.addColorStop(1, '#ffe2a6');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const hz = H * .6, S = Math.max(.75, Math.min(1.7, H / 640));
  el(c, W * .74, hz - 70 * S, 74 * S, 74 * S, '#fff0c4');
  for (let i = 0; i < 6; i++) { const x = ((i * 337 + t * .006 * (1 + i % 3)) % (W + 300)) - 150, y = H * (.1 + (i * 37 % 30) / 100); el(c, x, y, 60 * S, 11 * S, 'rgba(255,255,255,.5)'); el(c, x + 22 * S, y - 9 * S, 30 * S, 12 * S, 'rgba(255,255,255,.5)'); }
  const hill = (y, a, f, p, k) => { c.fillStyle = k; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y + Math.sin(x / f + p) * a + Math.sin(x / f * 2.3 + p) * a * .4); c.lineTo(W + 20, H); c.fill(); };
  // torre del vacío a lo lejos
  c.save(); c.translate(W * .74, hz - 8); c.scale(S * 1.5, S * 1.5); fill(c, 'M-16 10L-9-74L-14-84H-6V-92L0-116L6-92V-84H14L9-74L16 10Z', '#4d8f94'); fill(c, 'M0-116L6-92V-84H14L9-74L16 10H2Z', '#3b7a82'); el(c, 0, -62, 2.500, 5, '#ffe27a'); el(c, 0, -34, 2.500, 5, '#ffe27a'); c.restore();
  hill(hz - 6, 16 * S, 150 * S, 1, '#5aa796'); hill(hz + 26 * S, 14 * S, 210 * S, 3, '#469276');
  c.save(); c.translate(W * .17, hz + 24 * S); c.scale(S * 1.3, S * 1.3); fill(c, 'M-15 0L-10-52H10L15 0Z', '#fff3dc'); fill(c, 'M2-52H10L15 0H3Z', '#d9c5a4'); fill(c, 'M-13-50L0-68L13-50Z', '#c9503c'); fill(c, 'M-4 0V-13H4V0Z', '#6b4327'); c.translate(0, -52); c.rotate(t / 2600); for (let i = 0; i < 4; i++) { c.rotate(1.5708); fill(c, 'M-1 0H1L2-38H11L8-6Z', '#fff8ea'); } c.restore();
  hill(hz + 62 * S, 10 * S, 260 * S, 5, '#357a55'); hill(hz + 100 * S, 5 * S, 330 * S, 2, '#2a6547');
  for (const [x, k, z] of [[.02, 'arbol', 2], [.98, 'pino', 2.200], [.9, 'arbol', 1.500], [.09, 'pino', 1.500]]) { c.save(); c.translate(W * x, hz + 104 * S); c.scale(z * S, z * S); DECOR[k](c, { g: [0, '#4f9a5c'] }); c.restore(); }
}
