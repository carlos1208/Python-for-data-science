// Marcha: en qué momento apoya cada pie al andar y al correr, a qué velocidad va hecho cada ciclo y cómo se queda clavado en el suelo el pie que carga.
// Se mide sola con cualquier esqueleto: personas, cuadrúpedos y bichos que avanzan a botes
const CICLOS = { walk: 1, run: 1 };
const MARCHA = (() => {
  const M = () => new THREE.Matrix4(), N = 32, hechos = new WeakMap(), llano = n => n.replace(/[.[\]:/\s]/g, '_'), v = new THREE.Vector3(), modulo = x => x - Math.floor(x);
  function posa(m, clip, f) { // el esqueleto entero en el punto f de la animación, de 0 a 1
    let T = clip.porHueso; if (!T) { T = clip.porHueso = {}; for (const t of clip.tracks) { const [n, k] = t.name.split('.'); (T[n] ||= {})[k] = t; } }
    const val = (t, k, d) => { if (!t) return d; const n = t.times.length, x = n < 2 ? 0 : f * (n - 1), i = Math.min(n - 1, Math.floor(x)), j = Math.min(n - 1, i + 1), r = x - i, a = [], V = t.values; let s = 1; if (k === 4) { let p = 0; for (let q = 0; q < 4; q++) p += V[i * 4 + q] * V[j * 4 + q]; if (p < 0) s = -1; } for (let q = 0; q < k; q++) a.push(V[i * k + q] * (1 - r) + V[j * k + q] * r * s); return a; };
    const W = []; m.b.forEach(([n, p, ...r], i) => { const t = T[llano(n)] || {}, l = M().compose(new THREE.Vector3(...val(t.position, 3, r.slice(0, 3))), new THREE.Quaternion(...val(t.quaternion, 4, r.slice(3, 7))).normalize(), new THREE.Vector3(...val(t.scale, 3, r.slice(7, 10)))); W[i] = p < 0 ? l : M().multiplyMatrices(W[p], l); }); return W;
  }
  function pies(m, geo, quieto) { // qué huesos pisan: los de los pies en una persona; en lo demás, los que tienen un vértice casi en el suelo estando quieto
    if (m.pies) return m.pies; const ix = n => m.b.findIndex(q => q[0] === n), W = posa(m, quieto, 0), alza = (h, l) => v.set(...l).applyMatrix4(W[h]).y; // cada punto lleva a qué altura está con el pie plano
    if (ix('toes.l') >= 0) return m.pies = [0, 1].map(l => ({ lado: l, n: ['toes.l', 'toes.r'][l], tol: (m.alto || 2.5) * .02, P: ['foot', 'toes'].map(q => ix(q + ['.l', '.r'][l])).map(h => [h, [0, 0, 0], alza(h, [0, 0, 0])]) }));
    const A = geo.attributes, J = A.skinIndex.array, K = A.skinWeight.array, P = A.position, I = m.j.map((h, q) => M().multiplyMatrices(W[h], M().fromArray(m.ibm, q * 16))), lo = new Map(); let y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < P.count; i++) { let q = 0; for (let k = 1; k < 4; k++) if (K[i * 4 + k] > K[i * 4 + q]) q = k; const j = J[i * 4 + q]; v.fromBufferAttribute(P, i).applyMatrix4(I[j]); if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y; let o = lo.get(j); if (!o) lo.set(j, o = { y: 1e9 }); if (v.y < o.y) { o.y = v.y; o.x = v.x; o.l = [P.getX(i), P.getY(i), P.getZ(i)]; } }
    const L = [...lo].map(([j, o]) => ({ ...o, h: m.j[j], l: new THREE.Vector3(...o.l).applyMatrix4(M().fromArray(m.ibm, j * 16)).toArray() })).sort((a, b) => a.y - b.y), cerca = L.filter(o => o.y < y0 + (y1 - y0) * .07);
    return m.pies = cerca.length > 1 && cerca.length < 7 ? cerca.map(o => ({ lado: o.x > 0 ? 0 : 1, n: m.b[o.h][0], tol: (y1 - y0) * .04, P: [[o.h, o.l, o.y]] })) : [{ lado: 0, n: null, bote: 1, P: L.slice(0, 4).map(o => [o.h, o.l, o.y]) }];
  }
  function tramo(c) { // el trozo seguido más largo de un ciclo que da la vuelta: [dónde empieza, cuánto dura]
    let mejor = [0, 0]; for (let i = 0; i < N; i++) if (c[i] && !c[(i + N - 1) % N]) { let d = 0; while (d < N && c[(i + d) % N]) d++; if (d > mejor[1]) mejor = [i, d]; } return mejor;
  }
  function ciclo(m, n, clip, geo, quieto) { // { v: a cuánto avanza, en medidas del modelo por segundo; pies: [{ ini, du }], en partes del ciclo }
    let o = hechos.get(clip); if (o) return o; const L = pies(m, geo, quieto), d = clip.duration, S = Array.from({ length: N }, (_, f) => { const W = posa(m, clip, f / N); return L.map(p => p.P.map(([h, l]) => { v.set(...l).applyMatrix4(W[h]); return [v.y, v.z]; })); }), vel = [];
    o = { d, v: 0, pies: L.map((p, i) => {
      const C = Array(N).fill(false), V = Array(N).fill(0), suma = Array(N).fill(0); p.P.forEach((_, k) => { const y = S.map(q => q[i][k][0]), a = Math.max(Math.min(...y), _[2]) + (p.tol || 0); for (let f = 0; f < N; f++) { const z = (S[(f + 1) % N][i][k][1] - S[(f + N - 1) % N][i][k][1]) * N / 2 / d; V[f] += -z / p.P.length; if (y[f] < a && z < 0) C[f] = true; suma[f] += y[f]; } });
      if (p.bote) { const a = Math.min(...suma), b = Math.max(...suma); for (let f = 0; f < N; f++) C[f] = suma[f] < a + (b - a) * .25; } const [ini, du] = tramo(C); if (!p.bote) for (let f = 0; f < du; f++) vel.push(V[(ini + f) % N]); return { ...p, ini: ini / N, du: Math.max(.04, du / N) };
    }) }; if (vel.length) o.v = Math.max(0, vel.reduce((a, b) => a + b, 0) / vel.length); hechos.set(clip, o); return o;
  }

  // ---- El pie que apoya no resbala: se dobla la pierna lo justo para que la puntera siga donde pisó ----
  const [A, K, C, Q, G, n, p1, p2] = Array.from({ length: 8 }, () => new THREE.Vector3()), [qa, qb, wu, wr, wf, wp] = Array.from({ length: 6 }, () => new THREE.Quaternion()), pos = (o, b) => o.setFromMatrixPosition(b.matrixWorld), gir = (o, b) => { b.matrixWorld.decompose(p2, o, n); return o; }, HUESOS = ['upperleg', 'lowerleg', 'foot', 'toes'], LADOS_ = ['.l', '.r'];
  function dobla(L, dx, dz) { // L: los huesos de la pierna; mueve el tobillo dx, dz sin girar el pie
    const [U, R, F] = L; pos(A, U); pos(K, R); pos(C, F); G.set(C.x + dx, C.y, C.z + dz); const a = A.distanceTo(K), b = K.distanceTo(C), d0 = A.distanceTo(C), d1 = Math.min(A.distanceTo(G), (a + b) * .999), cs = d => Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b)))), giro_ = cs(d1) - cs(d0);
    gir(wp, U.parent); gir(wu, U); gir(wr, R); gir(wf, F); p1.subVectors(A, K); n.subVectors(C, K); Q.copy(n); n.crossVectors(p1, n); if (n.lengthSq() < 1e-8) return; n.normalize(); qa.setFromAxisAngle(n, giro_); Q.applyQuaternion(qa).add(K).sub(A).normalize(); G.sub(A).normalize(); qb.setFromUnitVectors(Q, G);
    U.quaternion.copy(wp).invert().multiply(qb).multiply(wu); R.quaternion.copy(wu).invert().multiply(qa).multiply(wr); F.quaternion.copy(qb.multiply(qa).multiply(wr)).invert().multiply(wf);
  }
  function anda_(a, peso, vel, dt) { // en cada cuadro, tras mover los huesos: avisa de cada pisada y clava el pie que carga
    const c = a.ciclo, f = modulo(a.ba.time / c.d), E = a.apoyo ||= []; c.pies.forEach((p, i) => {
      const e = E[i] ||= { en: false, x: 0, z: 0, ox: 0, oz: 0 }, en = modulo(f - p.ini) < p.du, nuevo = en && !e.en, L = p.n && a.piernas ? a.piernas[p.lado] : null, T = L ? L[3] : p.n && a.B[p.n]; e.en = en; if (!en && !L) return;
      if (T) { T.updateWorldMatrix(true, false); if (L) pos(Q, T); else Q.set(...p.P[0][1]).applyMatrix4(T.matrixWorld); } else Q.copy(a.g.position); const X = Q.x, Z = Q.z; if (nuevo && peso > .4 && MARCHA.alPisar && vel > .5 && a.g.visible) MARCHA.alPisar(a, X + e.ox, Z + e.oz, p, vel); if (!L) return;
      if (en) { if (nuevo) { e.x = X + e.ox; e.z = Z + e.oz; } e.ox = e.x - X; e.oz = e.z - Z; const D = Math.hypot(e.ox, e.oz), tope = a.alto * .15; if (D > tope) { e.ox *= tope / D; e.oz *= tope / D; e.x = X + e.ox; e.z = Z + e.oz; } } else { const k = Math.exp(-dt * 13); e.ox *= k; e.oz *= k; } // ya en el aire, vuelve poco a poco a su sitio
      const k = Math.min(1, peso * 1.5); if (Math.abs(e.ox) + Math.abs(e.oz) > .003) { a.guarda_(L); dobla(L, e.ox * k, e.oz * k); }
    });
  }
  return { ciclo, posa, anda: anda_, piernas: B => LADOS_.map(l => HUESOS.map(h => B[h + l])), alPisar: null };
})();
