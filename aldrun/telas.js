// Telas y pelo que se mueven de verdad: capa y melena tienen huesos propios, colgados del pecho y de la cabeza, y cada hueso es un péndulo con peso, aire y memoria.
// Los faldones no llevan hueso: se reparten entre la cadera y los muslos, así que acompañan a las piernas en vez de atravesarlas.
// Qué cuelga y cómo lo dice una marca en cada vértice (la cuarta casilla de su normal): 1 capa, 2 pelo, 3 faldón, 4 botas y perneras (doblan por la rodilla con la pierna)
const TELAS = (() => {
  const V3 = () => new THREE.Vector3(), Q4 = () => new THREE.Quaternion(), EJE = [0, V3().set(0, -1, -.14).normalize(), V3().set(0, -1, -.05).normalize()], sv = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // Por cadena: huesos, largo de cada uno y de dónde nace, en medidas de la pieza que cuelga; aire: cuánto la frena; peso; tesa: cuánto tira a su sitio; tope: coseno del mayor giro
  const CADENA = [0, { n: 4, l: .3, pa: 'chest', y: .24, z: -.27, k: 'pecho', aire: .06, peso: .0052, tesa: .0009, tope: .18 }, { n: 3, l: .46, pa: 'head', y: .34, z: -.2, k: 'cabeza', aire: .1, peso: .003, tesa: .0036, tope: .62 }];
  const mide = (T, t) => { const c = CADENA[t], e = T[c.k]; return Array.isArray(e) ? e : [e, e, e]; };
  // Huesos que se añaden al esqueleto: [nombre, padre, sitio, giro, tamaño], y a qué articulación de las piezas cosidas corresponde cada uno
  function huesos(b, T) { const L = [], J = []; for (const t of [1, 2]) { const c = CADENA[t], e = mide(T, t); let pa = b.findIndex(q => q[0] === c.pa); for (let i = 0; i < c.n; i++) { L.push([(t === 1 ? 'capa' : 'pelo') + i, pa, ...(i ? EJE[t].clone().multiplyScalar(c.l * e[1]).toArray() : [0, c.y * e[1], c.z * e[2]]), 0, 0, 0, 1, 1, 1, 1]); J.push(t === 1 ? 23 : 22); pa = b.length + L.length - 1; } } return [L, J]; }
  function reparte(o, m) { // da a cada vértice marcado sus huesos, según lo abajo que esté
    const A = o.attributes, N = A.normal.array, n = A.position.count; let hay = 0; for (let i = 0; i < n; i++) if (N[i * 4 + 3]) hay |= 1 << N[i * 4 + 3]; if (!hay || !m.medidas || !m.colgante) return o;
    const P = A.position.array, J = A.skinIndex.array.slice(), K = A.skinWeight.array.slice(), T = m.medidas, h = k => m.b.findIndex(q => q[0] === k), nj = k => m.j.indexOf(h(k)), sitio = k => m.enPie[h(k)].elements, cab = nj('head'), pecho = nj('chest'), cad = nj('hips'), ul = nj('upperleg.l'), ur = nj('upperleg.r'), ym = sitio('upperleg.l')[13], lm = ym - sitio('lowerleg.l')[13], pon = (i, L) => { L = L.filter(q => q[1] > .004); let r = 255; for (let q = 0; q < 4; q++) { const [j, w] = L[q] || [0, 0], x = !L[q] ? 0 : q === L.length - 1 ? r : Math.round(w * 255); J[i * 4 + q] = j; K[i * 4 + q] = x; r -= x; } };
    const C = [0, 1, 2].map(t => { if (!t) return 0; const c = CADENA[t], k = t === 1 ? 'capa' : 'pelo', e = sitio(k + 0); return { y: e[13], l: sitio(k + 0)[13] - sitio(k + 1)[13], j: Array.from({ length: c.n }, (_, i) => nj(k + i)), pa: t === 1 ? pecho : cab, e: mide(T, t), z: e[14] }; }), yr = sitio('lowerleg.l')[13], lc = yr - sitio('foot.l')[13], rod = [nj('lowerleg.l'), nj('lowerleg.r')], yc = sitio('head')[13], zc = sitio('head')[14];
    for (let i = 0; i < n; i++) {
      const t = N[i * 4 + 3], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (!t) continue;
      if (t === 3) { const w = sv(0, .85, (ym - y) / lm) * .8, s = sv(-.16, .16, x); if (w > .01) pon(i, [[cad, 1 - w], [ul, w * s], [ur, w * (1 - s)]]); continue; }
      if (t === 4) { const l = J[i * 4] === ul || J[i * 4] === rod[0] ? 0 : 1, w = sv(.86, 1.12, y > yr ? 1 - (y - yr) / lm : 1 + (yr - y) / lc); pon(i, [[l ? ur : ul, 1 - w], [rod[l], w]]); continue; }
      const c = C[t]; let u = (c.y - y) / c.l; if (t === 2) { const e = T.cabeza; if (y > yc && z > zc + .16 * e && Math.abs(x) < .43 * e) continue; if (z > zc) u *= .55; } // la cara no cuelga, y los mechones de delante se mueven menos
      const g = Math.max(-1, Math.min(c.j.length - 1, u - .5)), a = Math.floor(g), f = g - a, q = k => k < 0 ? c.pa : c.j[Math.min(k, c.j.length - 1)]; pon(i, f < .004 ? [[q(a), 1]] : [[q(a), 1 - f], [q(a + 1), f]]);
    }
    const r = new THREE.BufferGeometry(); for (const k in A) r.setAttribute(k, A[k]); r.setIndex(o.index); r.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); r.setAttribute('skinWeight', new THREE.BufferAttribute(K, 4, true)); r.userData.cuelga = hay & 6; return r;
  }
  // ---- Movimiento ----
  const O = V3(), D = V3(), S = V3(), T_ = V3(), W = V3(), Q = Q4(), QI = Q4(), G = Q4();
  function prepara(a) { const u = a.mesh.geometry.userData.cuelga | 0, L = []; for (const t of [1, 2]) if (u >> t & 1 && a.B[(t === 1 ? 'capa' : 'pelo') + 0]) { const H = Array.from({ length: CADENA[t].n }, (_, i) => a.B[(t === 1 ? 'capa' : 'pelo') + i]); L.push({ t, c: CADENA[t], pa: a.B[CADENA[t].pa], H, l: H[1].position.length(), p: H.map(V3), q: H.map(V3), o: V3(), ya: 0 }); } return L; }
  function mueve(a, dt) {
    const L = a.telas ||= prepara(a); if (!L.length || !(dt > 0)) return; const e = a.s * a.g.scale.x, n = Math.max(1, Math.min(4, Math.round(dt * 60))), fx = Math.sin(a.ang), fz = Math.cos(a.ang), r = a.reloj + a.t * 3, viento = VIENTO.value * (.5 + .5 * Math.sin(r * .7)) * .0005, suelo = a.g.position.y + .04;
    for (const c of L) {
      const { c: K, H, p, q, l, t } = c, R = EJE[t]; c.pa.updateWorldMatrix(true, false); c.pa.matrixWorld.decompose(D, Q, S); const le = l * S.x; T_.copy(H[0].position).multiply(S).applyQuaternion(Q).add(D);
      if (!c.ya || T_.distanceToSquared(c.o) > 1.6) { c.ya = 1; O.copy(T_); D.copy(R).applyQuaternion(Q); for (let i = 0; i < H.length; i++) { p[i].copy(O).addScaledVector(D, le * (i + 1)); q[i].copy(p[i]); } } c.o.copy(T_);
      for (let s = 0; s < n; s++) { O.copy(T_); G.copy(Q); for (let i = 0; i < H.length; i++) {
          const b = p[i], v = q[i]; W.copy(R).applyQuaternion(G); const vx = (b.x - v.x) * (1 - K.aire), vy = (b.y - v.y) * (1 - K.aire), vz = (b.z - v.z) * (1 - K.aire), f = K.tesa * e, o = Math.sin(r * 2.6 - i * 1.1) * viento; v.copy(b); b.x += vx + W.x * f + o - fx * viento; b.y += vy + W.y * f - K.peso * e; b.z += vz + W.z * f - o * .6 - fz * viento; if (b.y < suelo) b.y = suelo;
          D.subVectors(b, O).normalize(); if (t === 1) { const ade = D.x * fx + D.z * fz; if (ade > -.06) { D.x -= fx * (ade + .06); D.z -= fz * (ade + .06); D.normalize(); } if (D.y > -.2 && W.y < -.4) { D.y = -.2; D.normalize(); } } // ni sube por encima de los hombros; la capa no pasa por delante de la espalda
          const m = D.dot(W); if (m < K.tope) { const s1 = Math.sqrt(Math.max(1e-6, 1 - m * m)), s2 = Math.sqrt(1 - K.tope * K.tope); D.addScaledVector(W, -m).multiplyScalar(s2 / s1).addScaledVector(W, K.tope).normalize(); }
          b.copy(O).addScaledVector(D, le); QI.copy(G).invert(); D.applyQuaternion(QI); H[i].quaternion.setFromUnitVectors(R, D); G.multiply(H[i].quaternion); O.copy(b);
        } }
    }
  }
  return { huesos, reparte, mueve };
})();
