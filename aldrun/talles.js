// Talles: rehace el esqueleto de los personajes con otras medidas. Los modelos de base son de cabeza enorme y piernas cortas; aquí se alargan las piernas,
// se estrecha la cintura y se agrandan manos y pies, y la malla, lo que va cosido, lo que cuelga de un hueso y las animaciones se adaptan solos.
// Las medidas son respecto al modelo de base (1, igual): largo y grueso de cada parte. Para cambiar un cuerpo basta con tocar su línea
const TALLES = {
  esbelto: { muslo: [2.5, .74], cana: [3.3, .8], pie: 1.12, cadera: [.8, .95, .8], cintura: [.7, 1.05, .7], pecho: [.84, .95, .78], hombro: .9, cuello: 1.05, brazo: [1.62, .84], ante: [1.6, .92], mano: 1.22, cabeza: .64, arma: 1.22 },
  recio: { muslo: [2.2, .95], cana: [2.9, 1.05], pie: 1.3, cadera: [.9, .95, .92], cintura: [.88, 1.0, .86], pecho: [1.12, 1.08, 1.0], hombro: 1.2, cuello: .9, brazo: [1.72, 1.12], ante: [1.72, 1.28], mano: 1.5, cabeza: .62, arma: 1.32 },
  sabio: { muslo: [2.35, .74], cana: [3.1, .84], pie: 1.12, cadera: [.84, 1, .84], cintura: [.74, 1.05, .74], pecho: [.86, .98, .8], hombro: .92, cuello: 1, brazo: [1.56, .86], ante: [1.56, 1.02], mano: 1.24, cabeza: .66, arma: 1.2 },
  hueso: { muslo: [2.3, .8], cana: [3, .84], pie: 1.15, cadera: [.84, 1, .84], cintura: [.74, 1.05, .74], pecho: [.98, 1, .86], hombro: 1.05, cuello: 1, brazo: [1.75, .85], ante: [1.75, .95], mano: 1.35, cabeza: .68, arma: 1.25 },
};
const HECHURA = (() => {
  const LADO = n => n.replace(/\.[lr]$/, ''), M = () => new THREE.Matrix4(), UNO = [1, 1, 1], hechos = new Map(), v = new THREE.Vector3();
  const escala = (T, n) => { const q = LADO(n), l = k => [T[k][1], T[k][0], T[k][1]], u = k => [k, k, k]; return { hips: T.cadera, spine: T.cintura, chest: T.pecho, head: u(T.cabeza), upperarm: l('brazo'), lowerarm: l('ante'), wrist: u(T.mano), hand: u(T.mano), handslot: u(T.arma), upperleg: l('muslo'), lowerleg: l('cana'), foot: u(T.pie), toes: u(T.pie) }[q] || UNO; };
  function enPie(b) { const W = []; b.forEach(([, p, x, y, z, a, c, d, e, i, j, k], n) => { const m = M().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(a, c, d, e), new THREE.Vector3(i, j, k)); W[n] = p < 0 ? m : M().multiplyMatrices(W[p], m); }); return W; }
  function hace(m, id) {
    const T = TALLES[id], ib = m.ibm ||= new Float32Array(m.buf.slice(m.ib, m.ib + m.j.length * 64)), s = m.b.map(([n]) => escala(T, n)), ix = n => m.b.findIndex(q => q[0] === n);
    const b = m.b.map(([n, p, x, y, z, ...r]) => { const e = p < 0 ? UNO : s[p], q = LADO(n); let k = [x * e[0], y * e[1], z * e[2]]; if (q === 'upperarm') k = [x * T.hombro, y * T.pecho[1], z]; if (q === 'head') k[1] = y * T.cuello; return [n, p, ...k, ...r]; });
    const suelo = i => enPie(i)[ix('foot.l')].elements[13]; b[ix('hips')][3] += suelo(m.b) * T.pie - suelo(b); // las caderas suben lo que piden las piernas
    const N = enPie(b), ibm = new Float32Array(m.j.length * 16), W = m.j.map((h, q) => { M().copy(N[h]).invert().toArray(ibm, q * 16); return M().multiplyMatrices(N[h], M().makeScale(...s[h])).multiply(M().fromArray(ib, q * 16)); });
    const R = { ...m, id: m.id + '·' + id, b, ibm, W, s: Object.fromEntries(m.b.map(([n], i) => [n, s[i]])), de: m }; R.alto = N[ix('head')].elements[13] + 1.1 * T.cabeza; R.busto = [N[ix('head')].elements[13] / R.alto, T.cabeza]; return R;
  }
  function malla(o, W) { // lleva cada vértice, con sus huesos, del cuerpo de base al nuevo
    const A = o.attributes, n = A.position.count, p = new Float32Array(n * 3), nn = new Int8Array(n * 4), P = A.position.array, Q = A.normal.array, J = A.skinIndex.array, K = A.skinWeight.array, E = W.map(m => m.elements), I = W.map(m => new THREE.Matrix3().getNormalMatrix(m).elements);
    for (let i = 0; i < n; i++) {
      let x = P[i * 3], z = P[i * 3 + 2]; const y = P[i * 3 + 1]; if (J[i * 4] === 11 && K[i * 4] > 200 && y < 1.68) { const q = Math.max(0, (1.68 - y) / .44), f = 1 - .3 * q * q; x *= f; z *= 1 - .1 * q * q; } // la barbilla se afina
      const a = Q[i * 4], b = Q[i * 4 + 1], c = Q[i * 4 + 2]; let X = 0, Y = 0, Z = 0, S = 0, U = 0, D = 0, F = 0;
      for (let q = 0; q < 4; q++) { const w = K[i * 4 + q]; if (!w) continue; const e = E[J[i * 4 + q]], g = I[J[i * 4 + q]]; S += w; X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); const h = w / Math.hypot(g[0], g[3], g[6]); U += h * (g[0] * a + g[3] * b + g[6] * c); D += h * (g[1] * a + g[4] * b + g[7] * c); F += h * (g[2] * a + g[5] * b + g[8] * c); }
      p[i * 3] = X / S; p[i * 3 + 1] = Y / S; p[i * 3 + 2] = Z / S; const l = 127 / (Math.hypot(U, D, F) || 1); nn[i * 4] = U * l; nn[i * 4 + 1] = D * l; nn[i * 4 + 2] = F * l;
    }
    const r = new THREE.BufferGeometry(); for (const k in A) r.setAttribute(k, A[k]); r.setIndex(o.index); r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); return r;
  }
  // Puntos que pueden tocar el suelo: las esquinas de lo que cubre cada hueso, sacadas de un cuerpo cualquiera
  function bultos(m) { if (m.bul) return m.bul; const L = m.b.map(() => null), g = geoDe(m, ['Rogue_Body', 'Rogue_Arms', 'Rogue_Legs', 'Rogue_Head']), P = g.attributes.position.array, J = g.attributes.skinIndex.array, K = g.attributes.skinWeight.array, I = m.j.map((_, q) => M().fromArray(m.ibm, q * 16));
    for (let i = 0; i < P.length / 3; i++) { let q = 0; for (let k = 1; k < 4; k++) if (K[i * 4 + k] > K[i * 4 + q]) q = k; const j = J[i * 4 + q], h = m.j[j]; v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(I[j]); (L[h] ||= new THREE.Box3()).expandByPoint(v); } return m.bul = L.map(c => c ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1 ? c.min.x : c.max.x, i & 2 ? c.min.y : c.max.y, i & 4 ? c.min.z : c.max.z]) : []); }
  // Pasa una animación al cuerpo nuevo: mismos giros, y las caderas a la altura en que lo más bajo del cuerpo queda donde quedaba. Vale igual de pie, en el aire o por los suelos
  function pasa(m, clip) {
    const O = m.de, nom = m.b.map(q => q[0].replace(/[.[\]:/\s]/g, '_')), cad = m.b.findIndex(q => q[0] === 'hips'), tr = m.b.map(() => ({})); for (const t of clip.tracks) { const [n, k] = t.name.split('.'), i = nom.indexOf(n); if (i >= 0) tr[i][k] = t; }
    const val = (t, f, n, k) => { const N = t.times.length, i = N === 1 ? 0 : Math.round(f / Math.max(1, n - 1) * (N - 1)); return Array.from(t.values.subarray ? t.values.subarray(i * k, i * k + k) : t.values.slice(i * k, i * k + k)); }, B = bultos(O), rat = m.b[cad][3] / O.b[cad][3];
    const pos = tr.map((q, i) => q.position && { t: q.position, o: O.b[i].slice(2, 5), n: m.b[i].slice(2, 5), e: m.b[i][1] < 0 ? UNO : m.s[m.b[m.b[i][1]][0]] }), nueva = (i, p) => { const q = pos[i]; return p.map((x, z) => q.n[z] + (x - q.o[z]) * q.e[z]); };
    const h = tr[cad].position, nh = h ? h.times.length : 1, bajo = (b, f, nuevo, hp) => { const W = []; let lo = 9; b.forEach(([, p, ...r], i) => { let x = tr[i].position ? val(tr[i].position, f, nh, 3) : r.slice(0, 3); if (i === cad) x = hp; else if (nuevo && tr[i].position) x = nueva(i, x); const g = tr[i].quaternion ? val(tr[i].quaternion, f, nh, 4) : r.slice(3, 7), l = M().compose(new THREE.Vector3(...x), new THREE.Quaternion(...g), new THREE.Vector3(1, 1, 1)); W[i] = p < 0 ? l : M().multiplyMatrices(W[p], l); const e = nuevo ? m.s[b[i][0]] : UNO; for (const c of B[i]) { v.set(c[0] * e[0], c[1] * e[1], c[2] * e[2]).applyMatrix4(W[i]); if (v.y < lo) lo = v.y; } }); return lo; };
    clip.tracks = clip.tracks.map(t => { const [n, k] = t.name.split('.'), i = nom.indexOf(n); if (k !== 'position' || i < 0) return t; const N = t.times.length, w = new Float32Array(N * 3); for (let f = 0; f < N; f++) { const x = val(t, f, N, 3); if (i !== cad) { w.set(m.b[i][1] < 0 ? x : nueva(i, x), f * 3); continue; } const a = O.b[cad], z = [a[2] + (x[0] - a[2]) * rat * .8, x[1], a[4] + (x[2] - a[4]) * rat * .8]; z[1] += bajo(O.b, f, 0, x) - bajo(m.b, f, 1, z); w.set(z, f * 3); } return new THREE.VectorKeyframeTrack(t.name, t.times, w); }); return clip;
  }
  return { de(m, id) { if (!id || !m || !TALLES[id]) return m; const k = m.id + '·' + id; let r = hechos.get(k); if (!r) hechos.set(k, r = hace(m, id)); return r; }, malla, pasa, olvida() { hechos.clear(); } };
})();
