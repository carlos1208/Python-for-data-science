// Convierte los modelos libres (GLB/GLTF) en paquetes .js ligeros que el juego carga sin servidor ni descompresores.
// Uso: node empacar.mjs <carpeta con los repositorios de KayKit> <carpeta library/lowpoly de @netforge/asset-library-files> [salida] [paquetes, con comas; sin nada, todos]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';

const [KK, LOW, OUT = path.join(import.meta.dirname, '../modelos'), SOLO] = process.argv.slice(2);
await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === '.git' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const base = f => path.basename(f).replace(/\.(gltf|glb)(\.glb)?$/, '');
const pack = k => { const m = new Map(); for (const f of walk(path.join(KK, k))) if (/\.(gltf|glb)$/.test(f)) m.set(base(f), f); return m; };
const ADV = pack('kaykit-character-pack-adventures-1.0'), SKE = pack('kaykit-character-pack-skeletons-1.0'), HEX = pack('kaykit-medieval-hexagon-pack-1.0'), DUN = pack('kaykit-dungeon-remastered-1.0'), HAL = pack('kaykit-halloween-bits-1.0');

// ---- Lectura ----
const srgb = c => Math.round(255 * Math.min(1, Math.max(0, c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055)));
async function leer(f) {
  const d = await io.read(f), root = d.getRoot(), nodes = [], idx = new Map();
  const go = (n, p) => { const i = nodes.length; idx.set(n, i); nodes.push({ n, name: n.getName(), p }); n.listChildren().forEach(c => go(c, i)); };
  (root.getDefaultScene() || root.listScenes()[0]).listChildren().forEach(n => go(n, -1));
  const tex = new Map();
  for (const t of root.listTextures()) { const { data, info } = await sharp(t.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }); tex.set(t, { data, w: info.width, h: info.height }); }
  return { root, nodes, idx, tex, f };
}
const local = n => new T.Matrix4().compose(new T.Vector3(...n.getTranslation()), new T.Quaternion(...n.getRotation()), new T.Vector3(...n.getScale()));
const world = (D, i) => { const m = local(D.nodes[i].n); return D.nodes[i].p < 0 ? m : world(D, D.nodes[i].p).multiply(m); };
const round = (a, k = 1e5) => Array.from(a, v => Math.round(v * k) / k);

// Color de cada vértice y su «casilla»: en KayKit, la celda 8x4 de la textura; en el resto, el material o el color del atlas.
function pintor(D, cells, kay) {
  return (prim, vi) => {
    const m = prim.getMaterial(), t = m && m.getBaseColorTexture(), fac = m ? m.getBaseColorFactor() : [1, 1, 1, 1];
    if (!t && kay !== undefined) return [kay * 32 + 31, srgb(fac[0]), srgb(fac[1]), srgb(fac[2])];
    if (!t) { const n = m ? m.getName() : 'x'; if (!cells.includes(n)) cells.push(n); return [cells.indexOf(n), srgb(fac[0]), srgb(fac[1]), srgb(fac[2])]; }
    const uv = prim.getAttribute('TEXCOORD_0').getElement(vi, []), im = D.tex.get(t), u = ((uv[0] % 1) + 1) % 1, v = ((uv[1] % 1) + 1) % 1, o = (Math.min(im.h - 1, v * im.h | 0) * im.w + Math.min(im.w - 1, u * im.w | 0)) * 3, c = [im.data[o], im.data[o + 1], im.data[o + 2]];
    if (kay !== undefined) return [kay * 32 + Math.min(7, u * 8 | 0) + 8 * Math.min(3, v * 4 | 0), ...c];
    const n = 'c' + c.map(x => (x >> 4).toString(16)).join(''); if (!cells.includes(n)) cells.push(n); return [cells.indexOf(n), ...c];
  };
}
// Malla -> listas de vértices {p, n, c, j, w} e índices
function malla(D, node, jointOf, paint, ratio) {
  const me = node.getMesh(), sk = node.getSkin(), V = [], I = [], P = new T.Vector3(), N = new T.Vector3(), a = [];
  const rigid = jointOf.rigid(node), L = rigid && rigid.m, NM = L && new T.Matrix3().getNormalMatrix(L);
  for (const pr of me.listPrimitives()) {
    const A = k => pr.getAttribute(k), pos = A('POSITION'), nor = A('NORMAL'), jo = A('JOINTS_0'), we = A('WEIGHTS_0'), off = V.length;
    let ix = pr.getIndices() ? Array.from(pr.getIndices().getArray()) : Array.from({ length: pos.getCount() }, (_, i) => i);
    if (ratio && ratio < 1 && ix.length > 900) { const F = new Float32Array(pos.getCount() * 3); for (let i = 0; i < pos.getCount(); i++) F.set(pos.getElement(i, a).slice(0, 3), i * 3); ix = Array.from(MeshoptSimplifier.simplify(new Uint32Array(ix), F, 3, Math.floor(ix.length * ratio / 3) * 3, .02, ['LockBorder'])[0]); }
    for (let i = 0; i < pos.getCount(); i++) {
      P.fromArray(pos.getElement(i, a)); N.fromArray(nor ? nor.getElement(i, a) : [0, 1, 0]); let j = [0, 0, 0, 0], w = [1, 0, 0, 0];
      if (sk && jo) { const jj = jo.getElement(i, []), ww = we.getElement(i, []); j = jj.map((q, k) => ww[k] > 0 ? jointOf.skin(sk, q) : 0); const s = ww.reduce((x, y) => x + y, 0) || 1; w = ww.map(x => x / s); } else { P.applyMatrix4(L); N.applyMatrix3(NM); j[0] = rigid.j; }
      V.push({ p: P.toArray(), n: N.normalize().toArray(), c: paint(pr, i), j, w });
    }
    for (const i of ix) I.push(i + off);
  }
  return { V, I };
}

// ---- Escritura binaria: posición u16x3, normal i8x3, color u8x4, huesos u8x4 + pesos u8x4 ----
class Bin {
  constructor() { this.b = []; this.n = 0; }
  put(ta) { const pad = (4 - this.n % 4) % 4; if (pad) { this.b.push(Buffer.alloc(pad)); this.n += pad; } const o = this.n, x = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); this.b.push(x); this.n += x.length; return o; }
  out() { return Buffer.concat(this.b); }
}
function geo(bin, { V, I }, skinned) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of I) V[i].p.forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); });
  const sz = Math.max(...hi.map((h, k) => h - lo[k]), 1e-6), map = new Map(), out = [], ix = [];
  for (const i of I) {
    const v = V[i], p = v.p.map((x, k) => Math.round((x - lo[k]) / sz * 65535)), n = v.n.map(x => Math.round(x * 127)); let w = v.w.map(x => Math.round(x * 255)); w[w.indexOf(Math.max(...w))] += 255 - w.reduce((a, b) => a + b, 0);
    const k = [p, n, v.c, skinned ? [v.j, w] : ''].join(); let q = map.get(k); if (q === undefined) { map.set(k, q = out.length); out.push({ p, n, c: v.c, j: v.j, w }); } ix.push(q);
  }
  const F = (T, k) => T.from(out.flatMap(v => v[k])); if (out.length > 65535) throw Error('demasiados vértices');
  const r = { v: out.length, i: ix.length, l: round(lo), s: +sz.toFixed(6), o: [bin.put(F(Uint16Array, 'p')), bin.put(F(Int8Array, 'n')), bin.put(F(Uint8Array, 'c')), bin.put(Uint16Array.from(ix))] };
  if (skinned) r.o.push(bin.put(F(Uint8Array, 'j')), bin.put(F(Uint8Array, 'w')));
  return r;
}
// ---- Animaciones: muestreo fijo; las pistas constantes iguales al reposo se tiran ----
function evalua(ch, t, q) {
  const s = ch.getSampler(), X = s.getInput().getArray(), O = s.getOutput(), n = X.length, mode = s.getInterpolation(), cub = mode === 'CUBICSPLINE', get = i => O.getElement(cub ? i * 3 + 1 : i, []);
  if (t <= X[0] || n === 1) return get(0); if (t >= X[n - 1]) return get(n - 1);
  let i = 1; while (X[i] < t) i++; const a = get(i - 1), b = get(i), f = mode === 'STEP' ? 0 : (t - X[i - 1]) / (X[i] - X[i - 1]);
  if (q) return new T.Quaternion(...a).slerp(new T.Quaternion(...b), f).toArray(); return a.map((v, k) => v + (b[k] - v) * f);
}
function clip(bin, an, nodeId, rest, fps) {
  const dur = Math.max(...an.listSamplers().map(s => s.getInput().getArray().at(-1))), n = Math.max(2, Math.round(dur * fps) + 1), tr = [];
  for (const ch of an.listChannels()) {
    const id = ch.getTargetNode() ? nodeId(ch.getTargetNode()) : -1, k = 'trs'.indexOf(ch.getTargetPath()[0]); if (id < 0 || !/^(translation|rotation|scale)$/.test(ch.getTargetPath())) continue;
    const q = k === 1, R = rest[id].slice([0, 3, 7][k], [3, 7, 10][k]), val = Array.from({ length: n }, (_, i) => evalua(ch, dur * i / (n - 1), q)), near = (a, b, e) => { const s = q && a.reduce((x, y, i) => x + y * b[i], 0) < 0 ? -1 : 1; return a.every((x, i) => Math.abs(x - b[i] * s) < e); }, e = q ? .0025 : k === 0 ? .0015 : .004;
    if (q) for (let i = 1; i < n; i++) if (val[i].reduce((x, y, j) => x + y * val[i - 1][j], 0) < 0) val[i] = val[i].map(x => -x);
    const flat = val.every(v => near(v, val[0], e)); if (flat && near(val[0], R, e)) continue;
    const use = flat ? [val[0]] : val;
    if (q) tr.push([id, 1, use.length, bin.put(Int16Array.from(use.flat(), x => Math.round(Math.max(-1, Math.min(1, x)) * 32767)))]); else tr.push([id, k, use.length, bin.put(Float32Array.from(use.flat()))]);
  }
  return [+dur.toFixed(3), tr];
}

// ---- Modelos con esqueleto ----
const lumi = (r, g, b) => .3 * r + .59 * g + .11 * b;
async function animado(bin, fuentes, { clips, fps = 20, kay, parts, ratio, grad }) {
  const Ds = []; for (const f of fuentes) Ds.push(await leer(f)); const A = Ds[0], byName = new Map(), keep = new Set(), joints = [], jkey = new Map(), cells = [];
  A.nodes.forEach((n, i) => { if (!byName.has(n.name)) byName.set(n.name, i); });
  const idA = (D, i) => D === A ? i : byName.get(D.nodes[i].name), use = i => { while (i >= 0 && !keep.has(i)) { keep.add(i); i = A.nodes[i].p; } };
  const joint = (i, m) => { const k = i + ':' + round(m.elements, 1e4).join(); if (!jkey.has(k)) { jkey.set(k, joints.length); joints.push([i, m]); use(i); } return jkey.get(k); };
  const mallas = {};
  for (const D of Ds) {
    const kk = typeof kay === 'function' ? kay(D.f) : kay, paint = pintor(D, cells, kk);
    const jointOf = { skin: (sk, q) => { const j = sk.listJoints()[q], ib = sk.getInverseBindMatrices(); return joint(idA(D, D.idx.get(j)), new T.Matrix4().fromArray(ib.getElement(q, []))); }, rigid: n => { let i = D.idx.get(n); if (n.getSkin()) return null; const an = D.root.listAnimations().some(a => a.listChannels().some(c => c.getTargetNode() === n)); const p = D.nodes[i].p; return p < 0 || an ? { j: joint(idA(D, i), new T.Matrix4()), m: new T.Matrix4() } : { j: joint(idA(D, p), new T.Matrix4()), m: local(n) }; } };
    for (const { n, name } of D.nodes) { if (!n.getMesh()) continue; const k = parts ? parts(name, D.f) : 'todo'; if (!k) continue; const g = malla(D, n, jointOf, paint, ratio), m = mallas[k] ||= { V: [], I: [] }, o = m.V.length; m.V.push(...g.V); m.I.push(...g.I.map(i => i + o)); }
  }
  // clips (también pueden venir de otra fuente con el mismo esqueleto)
  const an = new Map(); for (const D of Ds) for (const a of D.root.listAnimations()) if (!an.has(a.getName())) an.set(a.getName(), [a, D]);
  const ids = [...keep].sort((a, b) => a - b), re = new Map(ids.map((i, k) => [i, k])), rest = ids.map(i => { const n = A.nodes[i].n; return [...n.getTranslation(), ...n.getRotation(), ...n.getScale()]; });
  const C = {}; let idle = null;
  for (const [k, w] of Object.entries(clips)) {
    const f = [...an.keys()].find(n => w instanceof RegExp ? w.test(n) : n === w); if (!f) { console.log('  sin clip', k, w, path.basename(fuentes[0])); continue; } const [a, D] = an.get(f);
    if (k === 'idle') idle = [a, D]; C[k] = clip(bin, a, n => { const i = D.idx.get(n), q = i === undefined ? undefined : idA(D, i); return re.has(q) ? re.get(q) : -1; }, rest, fps);
  }
  // tamaño en la pose de reposo animada
  const M = ids.map(() => null), loc = ids.map((i, k) => { const r = [...rest[k]]; if (idle) for (const ch of idle[0].listChannels()) { const t = ch.getTargetNode(), q = t && idA(idle[1], idle[1].idx.get(t)); if (q === i) { const o = { translation: 0, rotation: 3, scale: 7 }[ch.getTargetPath()]; if (o !== undefined) evalua(ch, 0, o === 3).forEach((v, z) => r[o + z] = v); } } return new T.Matrix4().compose(new T.Vector3(...r.slice(0, 3)), new T.Quaternion(...r.slice(3, 7)), new T.Vector3(...r.slice(7, 10))); });
  ids.forEach((i, k) => { const p = A.nodes[i].p; M[k] = p < 0 ? loc[k] : M[re.get(p)].clone().multiply(loc[k]); }); const JM = joints.map(([i, m]) => M[re.get(i)].clone().multiply(m));
  const box = {}, g = {}, all = new T.Box3(), pos = v => { const o = new T.Vector3(), p = new T.Vector3(...v.p); v.w.forEach((w, k) => { if (w > 0) o.addScaledVector(p.clone().applyMatrix4(JM[v.j[k]]), w); }); return o; };
  for (const k in mallas) { const b = new T.Box3(); for (const v of mallas[k].V) { v.q = pos(v); b.expandByPoint(v.q); } box[k] = b; all.union(b); }
  if (grad) for (const k in mallas) for (const v of mallas[k].V) { const t = (v.q.y - all.min.y) / (all.max.y - all.min.y), f = .7 + .42 * t; v.c = [v.c[0], ...[1, 2, 3].map(z => Math.min(255, Math.round(v.c[z] * (f + (z === 3 ? .1 * (1 - t) : 0)))))]; }
  for (const k in mallas) g[k] = geo(bin, mallas[k], true);
  return { b: ids.map((i, k) => [A.nodes[i].name, A.nodes[i].p < 0 ? -1 : re.get(A.nodes[i].p), ...round(rest[k])]), j: joints.map(([i]) => re.get(i)), ib: bin.put(Float32Array.from(joints.flatMap(([, m]) => m.elements))), g, a: C, h: round([all.min.y, all.max.y, Math.max(all.max.x - all.min.x, all.max.z - all.min.z)], 1e3), c: media(mallas, cells) };
}
// color medio de cada casilla, para poder repintarla conservando luces y sombras
function media(mallas, cells) { const o = {}; for (const k in mallas) for (const v of mallas[k].V) { const c = o[v.c[0]] ||= [0, 0, 0, 0]; c[0]++; c[1] += v.c[1]; c[2] += v.c[2]; c[3] += v.c[3]; } const r = {}; for (const k in o) { const [n, a, b, c] = o[k]; r[k] = [Math.round(lumi(a / n, b / n, c / n)), ...(cells.length ? [cells[k]] : [])]; } return r; }

// ---- Decorado fijo ----
async function fijo(bin, f, kay) {
  const D = await leer(f), cells = [], paint = pintor(D, cells, kay), m = { V: [], I: [] };
  D.nodes.forEach(({ n }, i) => { if (!n.getMesh()) return; const W = world(D, i), g = malla(D, n, { rigid: () => ({ j: 0, m: W }), skin: () => 0 }, paint), o = m.V.length; m.V.push(...g.V.map(v => ({ ...v, w: [1, 0, 0, 0] }))); m.I.push(...g.I.map(i => i + o)); });
  const g = geo(bin, m, false); return { g: { todo: g }, c: media({ m }, cells) };
}

// ================= Qué entra en cada paquete =================
fs.mkdirSync(OUT, { recursive: true });
async function paquete(nombre, tareas) {
  if (SOLO && !SOLO.split(',').includes(nombre)) return;
  const bin = new Bin(), J = {}; for (const [k, f] of Object.entries(tareas)) { try { J[k] = await f(bin); } catch (e) { console.log('  FALLO', nombre, k, e.message); } }
  const b = bin.out(), s = `MODELOS.add(${JSON.stringify(J)},"${b.toString('base64')}");\n`; fs.writeFileSync(path.join(OUT, nombre + '.js'), s); console.log(nombre.padEnd(10), Object.keys(J).length, 'modelos', (b.length / 1024 | 0) + ' KB', '->', (s.length / 1024 | 0) + ' KB');
}
const TEX = { knight: 0, barbarian: 1, mage: 2, rogue: 3, skeleton: 4 }, charTex = f => TEX[base(f).toLowerCase().split('_')[0]];
const adv = n => ADV.get(n), ske = n => SKE.get(n);
const HCLIPS = {
  idle: 'Idle', combat: 'Idle_Combat', idle2: '2H_Melee_Idle', walk: 'Walking_A', run: 'Running_A', chop: '1H_Melee_Attack_Chop', slice: '1H_Melee_Attack_Slice_Diagonal', stab: '1H_Melee_Attack_Stab', chop2: '2H_Melee_Attack_Chop', slice2: '2H_Melee_Attack_Slice', spin: '2H_Melee_Attack_Spin',
  dual: 'Dualwield_Melee_Attack_Slice', dual2: 'Dualwield_Melee_Attack_Chop', aim: '2H_Ranged_Aiming', shoot: '2H_Ranged_Shoot', throw: 'Throw', cast: 'Spellcast_Shoot', raise: 'Spellcast_Raise', long: 'Spellcast_Long', summon: 'Spellcast_Summon', block: 'Block', hit: 'Hit_A', hit2: 'Hit_B', death: 'Death_A', cheer: 'Cheer', use: 'Use_Item', leap: 'Jump_Full_Short', leapchop: '1H_Melee_Attack_Jump_Chop', kick: 'Unarmed_Melee_Attack_Kick', punch: 'Unarmed_Melee_Attack_Punch_A', taunt: 'Taunt', awake: 'Spawn_Ground_Skeletons',
};
const SKW = ['Skeleton_Axe', 'Skeleton_Blade', 'Skeleton_Shield_Large_A', 'Skeleton_Shield_Small_A', 'Skeleton_Staff'];
const heroes = bin => animado(bin, ['Knight', 'Mage', 'Barbarian', 'Rogue', 'Rogue_Hooded'].map(adv).concat(['Skeleton_Mage', 'Skeleton_Minion', 'Skeleton_Rogue', 'Skeleton_Warrior'].map(ske)), {
  clips: HCLIPS, fps: 20, kay: charTex, parts: (n, f) => {
    if (/Offhand/.test(n) && !/Knife/.test(n)) return null; const b = base(f);
    if (b === 'Rogue_Hooded') return n === 'Rogue_Head_Hooded' ? n : null;
    if (/^Skeleton_/.test(b)) return /_(Hat|Hood|Cape|Helmet|Cloak)$/.test(n) ? n : b;
    return n.replace(/_(ArmLeft|ArmRight|LegLeft|LegRight|Body)$/, (m, k) => k === 'Body' ? '_Body' : k.startsWith('Arm') ? '_Arms' : '_Legs');
  },
});
const blob = { idle: /Idle$/, walk: /Walk$/, attack: /Bite_Front$/, cast: /Dance$/, hit: /HitRecieve$/, death: /Death$/, jump: /Jump$/ };
const fly = { idle: /Flying_Idle$/, walk: /Fast_Flying$/, attack: /Headbutt$/, cast: /Punch$/, hit: /HitReact$/, death: /Death$/ };
const bip = { idle: /\|Idle$/, walk: /\|Walk$/, run: /\|Run$/, attack: /\|Weapon$/, cast: /\|Wave$/, hit: /HitReact$/, death: /Death$/, punch: /\|Punch$/, jump: /\|Jump$/ };
const crew = { idle: /\|Idle\|/, walk: /\|Walk\|/, run: /\|Run\|/, attack: /\|Sword\|/, cast: /\|Wave\|/, hit: /\|HitReact\|/, death: /\|Death\|/, punch: /\|Punch\|/ };
const beast = { idle: /\|Idle$/, walk: /\|Walk$/, run: /\|Gallop$/, attack: /\|Attack(_Headbutt)?$/, hit: /HitReact_Left$/, death: /\|Death$/ };
const dino = n => ({ idle: RegExp(n + '_Idle$'), walk: RegExp(n + '_Walk$'), run: RegExp(n + '_Run$'), attack: RegExp(n + '_Attack$'), death: RegExp(n + '_Death$'), cast: RegExp(n + '_Jump$') });
const wing = n => ({ idle: RegExp(n + '_Flying$'), attack: RegExp(n + '_Attack$'), cast: RegExp(n + '_Attack2$'), hit: RegExp(n + '_Hit$'), death: RegExp(n + '_Death$') });
const troz = { idle: /\|Idle$/, walk: /\|Walk$/, run: /\|Run$/, attack: /\|Attack$/, cast: /\|Jump$/, hit: /HitRecieve$/, death: /\|Death$/ };
const robo = { idle: /\|Idle$/, walk: /\|Walk$/, run: /\|Run$/, attack: /\|Kick$/, cast: /\|Shoot_Big$/, hit: /HitRecieve_1$/, death: /\|Death$/ };
const low = (n, clips, o) => bin => animado(bin, [path.join(LOW, n + '.glb')], { clips, fps: 16, grad: 1, ...o });
const arma = (n, tx) => bin => fijo(bin, ADV.get(n) || SKE.get(n), tx);
await paquete('heroes', { heroes, ...Object.fromEntries([...SKW.map(n => [n, arma(n, 4)]), ['quiver', arma('quiver', 3)], ['arrow', arma('arrow', 3)]]) });
await paquete('bichos0', { slime_pink: low('slime_pink', blob), slime_horned: low('slime_horned', blob), fox: low('fox', beast), blob_bird: low('blob_bird', blob), mushroom_imp: low('mushroom_imp', blob), wolf: low('wolf', beast), slime_spiky: low('slime_spiky', blob), fluffy_flyer: low('fluffy_flyer', fly), stag: low('stag', beast), alien_big: low('alien_big', bip) });
await paquete('bichos1', { crab: low('crab', blob), jelly_flyer: low('jelly_flyer', fly), skeleton_crew: low('skeleton_crew', crew, { ratio: .55 }), pirate: low('pirate', crew, { ratio: .7 }), demon_blue: low('demon_blue', bip), bat: low('bat', wing('Bat')), armored_bee: low('armored_bee', fly), ghost: low('ghost', fly), frog: low('frog', { idle: /Frog_Idle$/, walk: /Frog_Jump$/, attack: /Frog_Attack$/, death: /Frog_Death$/ }), blob_wizard: low('blob_wizard', blob), ghost_skull: low('ghost_skull', fly) });
await paquete('bichos2', { raptor: low('raptor', dino('Velociraptor')), imp: low('imp', fly), triceratops: low('triceratops', dino('Triceratops')), husky: low('husky', beast), dragon_whelp: low('dragon_whelp', fly), blob_yeti: low('blob_yeti', blob), yeti: low('yeti', bip), pebble_flyer: low('pebble_flyer', fly), blob_alien: low('blob_alien', blob), slime_green: low('slime_green', blob) });
await paquete('bichos3', { mushroom_king: low('mushroom_king', bip), trex: low('trex', dino('TRex')), dino: low('dino', bip), skull_hopper: low('skull_hopper', blob), dragon: low('dragon', fly), wyvern: low('wyvern', wing('Dragon')), demon: low('demon', bip) });
// Los jefes de las otras diez mazmorras (mazmorras.js), de cinco en cinco regiones
await paquete('bichos4', { goblin: low('goblin', troz), orc_brute: low('orc_brute', bip, { ratio: .75 }), mech: low('mech', robo, { ratio: .8 }), robot_large: low('robot_large', { idle: troz.idle, walk: troz.walk, run: troz.run, attack: troz.attack, cast: /\|Shoot$/, death: troz.death }), zombie: low('zombie', { idle: bip.idle, walk: bip.walk, run: bip.run, attack: bip.punch, cast: bip.cast, hit: bip.hit, death: bip.death }, { ratio: .6 }) });
await paquete('bichos5', { ninja_brute: low('ninja_brute', bip, { ratio: .8 }), mech_heavy: low('mech_heavy', robo), bee: low('bee', { idle: /\|Flying$/, attack: /Bite_Front$/, hit: /HitRecieve$/, death: /\|Death$/ }), zombie_grunt: low('zombie_grunt', troz), monarch: low('monarch', { idle: /\|Idle_Sword$/, walk: /\|Walk$/, run: /\|Run$/, attack: /\|Sword_Slash$/, cast: /\|Wave$/, hit: /\|HitRecieve$/, death: /\|Death$/ }, { ratio: .5 }) });
const hex = n => HEX.has(n) ? n : n + '_red', H = l => Object.fromEntries(l.split(' ').map(n => [n, bin => fijo(bin, HEX.get(hex(n)), 5)])), U = l => Object.fromEntries(l.split(' ').map(n => [n, bin => fijo(bin, DUN.get(n), 6)])), W = l => Object.fromEntries(l.split(' ').map(n => [n, bin => fijo(bin, HAL.get(n), 7)])), Q = l => Object.fromEntries(l.split(' ').map(n => [n, bin => fijo(bin, path.join(LOW, n + '.glb'))]));
await paquete('decorado', {
  ...H('building_blacksmith building_market building_tavern building_windmill building_home_A building_home_B building_church building_castle building_tower_A building_tower_B building_well building_lumbermill building_mine building_watermill building_destroyed tent barrel crate_A_big crate_open crate_long_A crate_long_B crate_long_C sack wheelbarrow weaponrack target resource_lumber resource_stone fence_wood_straight fence_stone_straight mountain_A mountain_B mountain_C rock_single_A rock_single_B rock_single_C rock_single_D rock_single_E waterlily_A waterplant_A waterplant_B waterplant_C cloud_big cloud_small building_bridge_A'),
  ...U('barrel_large barrel_small_stack box_stacked crates_stacked chest_gold coin_stack_large coin_stack_medium column pillar pillar_decorated rubble_large rubble_half torch_lit banner_red banner_shield_red wall wall_broken wall_cracked wall_corner wall_arched wall_gated barrier sword_shield_gold keg_decorated candle_triple table_medium_decorated_A stairs'),
  ...W('arch arch_gate crypt coffin_decorated grave_A grave_B gravestone gravemarker_A gravemarker_B fence fence_broken fence_pillar lantern_standing post_lantern post_skull pumpkin_orange pumpkin_orange_jackolantern pumpkin_orange_small ribcage skull skull_candle shrine_candles tree_dead_large tree_dead_medium tree_dead_small bone_A bone_C bench pillar_h plaque_candles path_A path_C tree_pine_orange_large tree_pine_yellow_medium'.replace('pillar_h ', '')),
  ...Q('crystal crystal_rock cactus tree_palm column_broken obelisk rock_tall stump log'),
});
