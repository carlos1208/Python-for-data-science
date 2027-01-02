// Pinta los iconos del juego: convierte las siluetas de game-icons.net (CC BY 3.0) en relieves con luz, brillo y fondo, y los junta en láminas.
// uso: node tools/iconos.mjs [clase|comun|objetos|oficios|leyenda ...]   sin argumentos, todas. Escribe img/*.webp e img/indice.js
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { createRequire } from 'module'; import sharp from 'sharp';
const RAIZ = path.join(import.meta.dirname, '..'), pide = createRequire(import.meta.url), J = pide('@iconify-json/game-icons/icons.json');
const X = pide('../tests/carga.js')(), I = vm.runInNewContext(fs.readFileSync(RAIZ + '/iconos.js', 'utf8') + ';({OBJETOS,FIGURA_ARMA,RECURSOS,INTERFAZ,FILA_TAL,PAL_ROL,paletaDe})', { EST: X.EST });

// ---- Paletas: fondo [centro, borde], figura [sombra, medio, claro, brillo], halo ----
const PAL = {
  t: [['#b06a24', '#26120a'], ['#54290c', '#d08a3e', '#ffd68a', '#fffaea'], '#ffb04a'], f: [['#e0401c', '#2a0510'], ['#8a1c08', '#ff7a1f', '#ffd64a', '#fffce6'], '#ff7a2e'],
  a: [['#2a7ad8', '#06123a'], ['#123f8f', '#3fb4ff', '#b0eeff', '#ffffff'], '#56c8ff'], v: [['#4aa83a', '#08240f'], ['#1c641f', '#7ed957', '#e4ffa0', '#ffffff'], '#a8ff6a'],
  luz: [['#cf9022', '#341a05'], ['#8a5510', '#ffcf4d', '#fff4ba', '#ffffff'], '#ffe07a'], vida: [['#35a870', '#082c28'], ['#24704a', '#8ef29a', '#f0ffda', '#ffffff'], '#b0ffb0'],
  som: [['#7434c0', '#160830'], ['#411684', '#b070ff', '#ecd0ff', '#ffffff'], '#b478ff'], san: [['#b01a34', '#20040c'], ['#6a0a1a', '#ff4058', '#ffb8ae', '#fff2ee'], '#ff4e60'],
  hie: [['#5fb4de', '#0e2c52'], ['#357ab4', '#b4e8ff', '#ffffff', '#ffffff'], '#c8f4ff'], tie: [['#4468dc', '#0c0f3c'], ['#2a3a9c', '#7fb8ff', '#d8f2ff', '#ffffff'], '#90d0ff'],
  ace: [['#60727f', '#131a24'], ['#46535f', '#b4c4d0', '#f2f7fa', '#ffffff'], '#d2e6f2'],
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mez = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
function paleta(p) { if (PAL[p]) return PAL[p].map(q => Array.isArray(q) ? q.map(rgb) : rgb(q)); const c = rgb(p), n = [20, 10, 36]; return [[mez(c, n, .35), mez(c, n, .88)], [mez(c, n, .6), c, mez(c, [255, 255, 240], .55), [255, 255, 255]], mez(c, [255, 255, 255], .2)]; }

// ---- Imagen ----
const S = 256, N = S * S;
function borra(m, r) { // desenfoque: tres pasadas de caja
  let a = Float32Array.from(m), b = new Float32Array(N); r = Math.max(1, Math.round(r)); const q = 1 / (2 * r + 1);
  for (let k = 0; k < 3; k++) for (const h of [1, 0]) { for (let i = 0; i < S; i++) { const o = h ? i * S : i, d = h ? 1 : S; let s = a[o] * (r + 1); for (let j = 0; j < r; j++) s += a[o + Math.min(S - 1, j) * d]; for (let j = 0; j < S; j++) { s += a[o + Math.min(S - 1, j + r) * d]; b[o + j * d] = s * q; s -= a[o + Math.max(0, j - r) * d]; } } [a, b] = [b, a]; }
  return a;
}
function lejos(m) { // distancia de cada punto de la figura a su borde (Felzenszwalb)
  const G = 1e9, f = new Float64Array(N), v = new Int32Array(S), z = new Float64Array(S + 1), l = new Float64Array(S), o = new Float64Array(S); for (let i = 0; i < N; i++) f[i] = m[i] > .5 ? G : 0;
  for (const h of [0, 1]) for (let i = 0; i < S; i++) { const b = h ? i * S : i, d = h ? 1 : S; for (let j = 0; j < S; j++) l[j] = f[b + j * d]; let k = 0; v[0] = 0; z[0] = -G; z[1] = G; for (let q = 1; q < S; q++) { let s; do { const p = v[k]; s = (l[q] + q * q - l[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = G; } k = 0; for (let q = 0; q < S; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) ** 2 + l[v[k]]; } for (let j = 0; j < S; j++) f[b + j * d] = o[j]; }
  return Float32Array.from(f, Math.sqrt);
}
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
function ruido(R, c) { const g = Float32Array.from({ length: (c + 1) * (c + 1) }, R), o = new Float32Array(N), s = t => t * t * (3 - 2 * t); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X_ = x / S * c, Y = y / S * c, i = X_ | 0, j = Y | 0, u = s(X_ - i), v = s(Y - j), q = j * (c + 1) + i; o[y * S + x] = (g[q] * (1 - u) + g[q + 1] * u) * (1 - v) + (g[q + c + 1] * (1 - u) + g[q + c + 2] * u) * v; } return o; }
const siluetas = new Map();
async function silueta(n) {
  if (siluetas.has(n)) return siluetas.get(n); const i = J.icons[n]; if (!i) throw Error('No existe el icono ' + n); const k = 196, svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${k}" height="${k}" color="#fff">${i.body}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg), { density: 72 }).resize(k, k).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), m = new Float32Array(N), o = (S - k) / 2 | 0; for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) m[(y + o) * S + x + o] = data[(y * k + x) * info.channels + 3] / 255; siluetas.set(n, m); return m;
}
const L1 = [-.48, -.66, .58], L2 = [.62, .55, .3], lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
async function pinta(ico, pal) { // devuelve RGB de S x S
  const m = await silueta(ico), [fo, fi, ha] = paleta(pal), R = azar(ico + pal), d = lejos(m), Rb = 13, h = new Float32Array(N); for (let i = 0; i < N; i++) { const t = Math.min(1, d[i] / Rb); h[i] = Rb * Math.sqrt(1 - (1 - t) ** 2) * m[i]; } const al = borra(h, 1), an = borra(h, 7);
  const n1 = ruido(R, 4), n2 = ruido(R, 9), n3 = ruido(R, 23), halo = borra(m, 13), cerca = borra(m, 4), som = borra(m, 6), out = new Uint8ClampedArray(N * 3), rayo = Float32Array.from({ length: 64 }, R), giro = R() * 9, chis = Array.from({ length: 9 }, () => [R() * S, R() * S, 1 + R() * 2.4]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, u = x / S - .5, v = y / S - .46, r = Math.hypot(u, v), a = Math.atan2(v, u);
    // fondo: humo pintado, rayos por detrás y viñeta
    const w = n1[lim(y + (n2[i] - .5) * 46 | 0, 0, S - 1) * S + lim(x + (n3[i] - .5) * 30 | 0, 0, S - 1)] * .6 + n2[i] * .28 + n3[i] * .12, q = (a / 6.2832 + .5) * 64 + giro, q0 = Math.floor(q), qr = rayo[(q0 + 64) % 64] * (1 - q + q0) + rayo[(q0 + 65) % 64] * (q - q0), ra = lim((qr - .42) * 2.2) * lim(1.05 - r * 1.7) * lim(r * 5);
    let k = lim(1.18 - r * 1.75) * (.45 + w * .95); k = lim(k + ra * .3); let c = mez(fo[1], fo[0], k); c = mez(c, ha, lim(k - .8) * .9 + ra * .1);
    for (const [px, py, s] of chis) { const e = Math.hypot(x - px, y - py); if (e < 9) c = mez(c, ha, lim(1 - e / (s * 2.4)) * .8); }
    // sombra y halo de la figura
    const sx = som[lim(y - 9, 0, S - 1) * S + lim(x - 6, 0, S - 1)]; c = c.map((z, j) => z * (1 - .6 * lim(sx * 1.2)) + ha[j] * lim(halo[i] * 1.25) * .5); c = mez(c, [8, 4, 14], lim(cerca[i] * 2.4) * .72 * (1 - m[i]));
    if (m[i] > .003) { // figura: bisel iluminado por arriba a la izquierda y contraluz por abajo a la derecha
      const dx = (al[i + 1] - al[i - 1]) * .5, dy = (al[i + S] - al[i - S]) * .5, z = 1 / Math.hypot(dx, dy, .82), nx = -dx * z, ny = -dy * z, nz = .82 * z, di = lim(nx * L1[0] + ny * L1[1] + nz * L1[2]), con = lim(nx * L2[0] + ny * L2[1] + nz * L2[2]), hz = 2 * di * nz - L1[2], es = lim(hz) ** 9;
      let t = .06 + di * .66 + (1 - y / S) * .2 + (an[i] / Rb) * .1 + (n2[i] - .5) * .16; t = lim(t) * 2.35; let g = t < 1 ? mez(fi[0], fi[1], t) : t < 2 ? mez(fi[1], fi[2], t - 1) : mez(fi[2], fi[3], lim(t - 2) * 1.6 > 1 ? 1 : lim(t - 2) * 1.6);
      g = g.map((z, j) => z + (255 - z) * es * .55 + ha[j] * con * .34); c = mez(c, g, lim(m[i]));
    }
    const vi = 1 - .5 * lim((Math.max(Math.abs(u), Math.abs(y / S - .5)) - .36) * 6) ** 2; out[i * 3] = c[0] * vi; out[i * 3 + 1] = c[1] * vi; out[i * 3 + 2] = c[2] * vi;
  }
  return Buffer.from(out.buffer);
}

// ---- Qué hace falta en cada lámina ----
const mete = (o, ico, pal) => { if (!ico) return; const k = ico + '|' + pal; o[k] ??= Object.keys(o).length; };
const L = {};
for (const c of X.CLASSES) {
  const o = L[c.id] = {}; if (!c.esp) continue; mete(o, c.pas.ico, 'luz'); if (c.rec) mete(o, c.rec.ico, c.rec.c);
  for (const e of c.esp) { mete(o, e.ico, e.el); mete(o, e.pas.ico, e.el); if (e.cum) mete(o, e.cum.ico, 'luz'); for (const s of [...c.sp, ...e.sp]) mete(o, s.ico, I.paletaDe(s, e.el)); (c.tal || []).forEach((f, i) => f.forEach(t => { const q = X.opcion(t, e); if (q) mete(o, q.ico, i < 5 ? I.FILA_TAL[i] : I.PAL_ROL[e.rol]); })); }
}
{ const o = L.comun = {}; for (const k in I.INTERFAZ) mete(o, ...I.INTERFAZ[k]); for (const k in X.ROL) mete(o, X.ROL[k].ico, X.ROL[k].c); for (const k in X.EST) mete(o, X.EST[k].ico, X.EST[k].c); for (const k in X.TRUCOS) mete(o, X.TRUCOS[k].ico, X.TRUCOS[k].c); for (const k in X.DON_MAS) mete(o, X.DON_MAS[k].ico, X.DON_MAS[k].c); for (const m of Object.values(X.MASCOTAS)) for (const k of m.tr) { const g = X.GRANDES[k](1, m.el); mete(o, g.ico, I.paletaDe(g, m.el)); } for (const k in X.OFICIOS) mete(o, ...X.OFICIOS[k].ico); for (const k in X.REAC) mete(o, ...X.REAC[k].ico); for (const k in X.REMATES) for (const q of Object.values(X.REMATES[k])) mete(o, q[2], q[3][1]); for (const s in X.PODERES) for (const q of X.PODERES[s]) mete(o, q[1], X.QUAL[X.UNICO].c); for (const T of X.TESOROS) for (const q of [T.cuatro, ...Object.values(T.p).map(p => p[1])]) mete(o, q.ico, X.QUAL[X.ANCESTRAL].c); }
{ const o = L.objetos = {}; for (const s in I.OBJETOS) for (const n of new Set(I.OBJETOS[s])) for (const p of ['t', 'f', 'a', 'v', 'ace']) mete(o, n, p); for (const r of I.RECURSOS) for (const q of r) mete(o, ...q); }
{ const o = L.armas = {}; for (const w in I.FIGURA_ARMA) for (const n of new Set(I.FIGURA_ARMA[w])) for (const p of ['t', 'f', 'a', 'v', 'ace']) mete(o, n, p); }
{ const o = L.oficios = {}; for (const i in X.MAT) for (const q of X.MAT[i]) mete(o, q[1], q[2]); for (const i in X.PLATOS) for (const q of X.MAT.h) mete(o, X.PLATOS[i].ico, q[2]); for (const i in X.ELIXIRES) mete(o, X.ELIXIRES[i].ico, X.ELIXIRES[i].el); for (const i in X.GEMAS) mete(o, X.GEMAS[i].ico, X.GEMAS[i].c); }

{ const o = L.leyenda = {}; mete(o, 'nails', 'ace'); mete(o, 'upgrade', 'luz'); mete(o, 'laurels', 'luz'); for (const q of [['trophy', 'luz'], ['locked-chest', 't'], ['open-treasure-chest', 'luz'], ['laurel-crown', 'vida']]) mete(o, ...q); for (const l of X.LEYES) mete(o, l.ico, l.pal); for (const f of Object.values(X.FAVORES)) mete(o, f[1], f[2]); for (const f of Object.values(X.FAMILIAS)) mete(o, f.ico, f.pal); for (const a of Object.values(X.ATRIBUTOS)) mete(o, a.ico, X.FAMILIAS[a.f].pal); for (const a of X.ARBOLES) { mete(o, a.ico, a.pal); for (const [, i] of [...a.nodos, ...a.mae]) mete(o, i, a.pal); } } // rangos de equipo, Paragón, leyes de la semana y favores
{ const o = L.raras = {}; for (const q of [['wax-seal', 'san'], ['open-book', 'luz'], ['quill-ink', 'tie']]) mete(o, ...q); X.CRONICAS.forEach((Q, c) => { const T = X.TOMOS[c]; mete(o, Q.ico, Q.pal); mete(o, T.cuatro.ico, T.pal); for (const p of T.p) mete(o, p[2], T.pal); }); for (const p of Object.values(X.PIEZAS_LIZA)) mete(o, p[1], 'ace'); for (const e of X.ESTILOS_LIZA) mete(o, e.ico, e.pal); mete(o, 'crossed-sabres', 'luz'); mete(o, 'ticket', 'san'); for (const q of [['target-dummy', 'luz'], ['target-dummy', 'f'], ['clockwise-rotation', 'tie'], ['histogram', 'luz'], ['stopwatch', 'a'], ['archive-research', 'vida'], ['magnifying-glass', 'tie'], ['bookmark', 'luz'], ['trash-can', 'san']]) mete(o, ...q); } // la Crónica del mes: portadas, piezas y conjuntos. Y la armadura de duelo: piezas, estilos, marcas y vales. Y el campo de entrenamiento

const pedidas = process.argv.slice(2), fIdx = RAIZ + '/img/indice.js', previo = {}; try { vm.runInNewContext(fs.readFileSync(fIdx, 'utf8'), { LAMINAS: previo }); } catch { }
for (const g in L) {
  const ks = Object.keys(L[g]); if (!ks.length || pedidas.length && !pedidas.includes(g)) { if (previo[g]) L[g] = previo[g]; else delete L[g]; continue; }
  const w = /^(comun|objetos|armas|oficios|leyenda|raras)$/.test(g) ? 96 : 128, c = Math.ceil(Math.sqrt(ks.length)), f = Math.ceil(ks.length / c), t0 = Date.now(), capas = [];
  for (const [i, k] of ks.entries()) { const [ico, pal] = k.split('|'); capas.push({ input: await sharp(await pinta(ico, pal), { raw: { width: S, height: S, channels: 3 } }).resize(w, w, { kernel: 'lanczos3' }).sharpen({ sigma: .6 }).png().toBuffer(), left: i % c * w, top: (i / c | 0) * w }); }
  const n = `img/${g}.webp`; await sharp({ create: { width: c * w, height: f * w, channels: 3, background: '#101820' } }).composite(capas).webp({ quality: 84, effort: 5 }).toFile(path.join(RAIZ, n));
  L[g] = { f: n, w, c, n: ks.length, i: Object.fromEntries(ks.map((k, i) => [k, i])) }; console.log(n, ks.length, 'iconos', (fs.statSync(path.join(RAIZ, n)).size / 1024 | 0) + ' KB', Date.now() - t0 + ' ms');
}
const ahora = {}; try { vm.runInNewContext(fs.readFileSync(fIdx, 'utf8'), { LAMINAS: ahora }); } catch { } // otra copia del programa puede haber pintado otras láminas mientras tanto
for (const g in L) if (pedidas.length && !pedidas.includes(g) && ahora[g]) L[g] = ahora[g];
for (const g in ahora) if (!(g in L) && X.CLS[g]) L[g] = ahora[g];
fs.writeFileSync(fIdx, '// Generado por tools/iconos.mjs: posición de cada icono en su lámina\nObject.assign(LAMINAS, {\n' + Object.entries(L).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n});\n');
