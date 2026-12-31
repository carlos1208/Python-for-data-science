// Grano: de qué está hecha cada cosa. Una sola textura pequeña, hecha por código, lleva cuatro dibujos (tela, cuero, veta y piedra) y cada vértice dice cuál le toca.
// Se pega a la figura en su postura de base, así que se mueve con ella y no resbala. Además de verse en el color, muerde el borde de las sombras, como una pincelada
const GRANO = (() => {
  const TIPO = { tela: 1, cuero: 2, veta: 3, piedra: 4, pelo: 5, tumbada: 6, liso: 7 }, de = new Map(); // color -> tipo; 0, pincel suelto. Van en el código de superficie: código + 8 · tipo
  const PIELES = {}; for (const [t, l] of [['pelo', 'fox wolf husky stag fluffy_flyer yeti blob_yeti blob_bird bat skull_hopper'], ['cuero', 'raptor triceratops dragon_whelp dragon wyvern trex dino demon imp demon_blue crab frog'], ['tela', 'skeleton_crew pirate blob_wizard ghost ghost_skull'], ['piedra', 'pebble_flyer']]) for (const m of l.split(' ')) PIELES[m] = 8 * TIPO[t];
  let T = null; function textura() {
    if (T) return T; const N = 256, D = new Uint8Array(N * N * 4), az = (x, y, s) => { let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(s + 1, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    const ru = (x, y, fx, fy, s) => { const X = x * fx, Y = y * fy, i = Math.floor(X), j = Math.floor(Y); let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const r = (a, b) => az((a % fx + fx) % fx, (b % fy + fy) % fy, s); return (r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - v) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * v; };
    const celda = (x, y, f, s) => { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y); let a = 9, b = 9, k = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const m = ((i + p) % f + f) % f, n = ((j + q) % f + f) % f, d = Math.hypot(i + p + .15 + .7 * az(m, n, s) - X, j + q + .15 + .7 * az(m, n, s + 1) - Y); if (d < a) { b = a; a = d; k = az(m, n, s + 2); } else if (d < b) b = d; } return [b - a, k]; }, sv = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / N, y = j / N, n1 = ru(x, y, 5, 5, 1), n2 = ru(x, y, 14, 14, 2), hilo = Math.sin((x * 13 + y * 13) * 6.2832), trama = Math.sin((x * 13 - y * 13) * 6.2832), dobla = ru(x, y, 9, 3, 3);
      const tela = .5 + .2 * hilo * (trama > 0 ? 1 : .35) + .34 * (dobla - .5) + .2 * (n1 - .5) - (dobla > .7 ? .1 : 0), [g1, k1] = celda(x + .02 * n2, y + .02 * n1, 17, 11), cuero = .42 + .16 * sv(0, .3, g1) + .13 * (k1 - .5) + .55 * (n1 - .5) + .24 * (n2 - .5);
      const w = x + .035 * Math.sin(y * 6.2832) + .05 * (ru(x, y, 3, 2, 5) - .5), v1 = ru(w, y, 26, 2, 6), v2 = ru(w, y, 9, 1, 7), veta = .5 + .42 * (v1 - .5) + .5 * (v2 - .5) - (v1 < .24 ? .2 : 0), [g2, k2] = celda(x + .03 * n2, y + .03 * n1, 5, 21), [g3] = celda(x, y, 13, 31), piedra = .42 + .38 * (k2 - .5) + .14 * sv(0, .09, g2) - (g3 < .05 && n1 > .55 ? .22 : 0) + .24 * (n2 - .5) + .12 * (n1 - .5);
      D.set([tela, cuero, veta, piedra].map(q => Math.max(0, Math.min(255, q * 255))), (j * N + i) * 4);
    }
    T = new THREE.DataTexture(D, N, N); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.generateMipmaps = true; T.needsUpdate = true; return T;
  }
  const U = { get value() { return textura(); } };
  return {
    U, TIPO, es(t, ...L) { for (const c of L) if (c) de.set(c, TIPO[t]); }, hereda(a, b) { const k = de.get(a); if (k && !de.has(b)) de.set(b, k); return b; }, en(c, cod, tumbado, roca) { const k = roca ? c === '#ffffff' ? 0 : TIPO.piedra : de.get(c) || 0; return cod || 8 * (tumbado && k === TIPO.veta ? TIPO.tumbada : k); }, // un tronco caído lleva la veta a lo largo
    porColor([r, g, b], q) { return r > g * 1.1 && g > b * 1.08 ? 8 * TIPO.veta : Math.max(r, g, b) - Math.min(r, g, b) < 46 ? q < -1 ? 1 : 8 * TIPO.piedra : 0; }, // en los muebles de los paquetes: lo pardo es madera y lo gris, piedra, o hierro si es un barril
    bicho: m => PIELES[m] || 8 * TIPO.liso, // la piel de cada animal: pelaje, escamas, ropa o roca; lo que no está aquí es liso y brillante
    // El suelo de cada estilo: cuánto pesa cada dibujo (tela, cuero, veta, piedra) y hacia dónde y cómo de grande se tiende. Pincelada en la hierba, ondas del viento en la arena, losa en las cuevas
    SUELO: [[0, .1, .5, 0, .8, .1, -.05, .42], [0, .16, .5, 0, .9, .12, -.06, .5], [.1, 0, .42, 0, .1, .75, .3, -.05], [0, .16, 0, .75, .3, .11, -.11, .3], [0, .4, .26, 0, .6, .1, -.1, .35], [.06, 0, .5, 0, .12, .6, .26, -.06], [0, .2, .2, 0, .08, .5, .2, -.04], [0, .5, .16, 0, .36, .1, -.1, .36], [0, .1, 0, .85, .28, .1, -.1, .28], [0, .1, .1, .5, .3, .1, -.1, .3], [0, .1, 0, .6, .36, 0, 0, .36], [0, .3, .2, .1, .3, .1, -.1, .3]],
    vert: 'varying vec3 vGp,vGn;', pasa: 'vGp=position;vGn=normal;', // en el sombreador de vértices
    frag: 'varying vec3 vGp,vGn;uniform sampler2D tGrano;uniform float uGrano;float gTx=0.;', // y en el de color, donde gTx es lo que se nota el grano en ese punto, de -.5 a .5
    pinta: `{vec3 an=abs(vGn);vec4 gt=texture2D(tGrano,(gra==6.?(an.y>an.z?vGp.zx:vGp.yx):an.y>max(an.x,an.z)?vGp.xz:an.x>an.z?vGp.zy:vGp.xy)*uGrano)-.5;gTx=cod>0.?(cod==1.?gt.b*.6:cod==4.?gt.g*.8:0.):gra<.5?gt.b*.5:gra<1.5?gt.r:gra<2.5?gt.g*1.1:gra<3.5?gt.b*1.15:gra<4.5?gt.a*1.2:gra<6.5?gt.b*1.25:0.;diffuseColor.rgb*=1.+gTx*.85;}`,
  };
})();
