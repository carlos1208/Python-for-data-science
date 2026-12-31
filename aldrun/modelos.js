// Modelos 3D: descodifica los paquetes de modelos/, los repinta por zonas y los anima. No sabe nada de las reglas del juego.
const MODELOS = (() => {
  const J = new Map(), espera = {}, pide = n => new Promise((ok, no) => { const s = document.createElement('script'); s.src = `modelos/${n}.js`; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(Error('No se pudo cargar ' + n)); }; document.head.append(s); });
  return {
    add(j, b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); for (const k in j) J.set(k, Object.assign(j[k], { buf: u.buffer, id: k })); },
    pon(k, m) { J.set(k, Object.assign(m, { id: k })); }, get: k => J.get(k),
    // Pide un paquete. Si la red falla lo intenta tres veces antes de rendirse, y más tarde se puede volver a pedir
    carga: n => espera[n] ||= pide(n).catch(() => pausa(700).then(() => pide(n))).catch(() => pausa(2500).then(() => pide(n))).catch(e => { setTimeout(() => delete espera[n], 4000); throw e; }),
  };
})();

// ---- Color ----
const rgbDe = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, hexDe = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mezcla = (a, b, k) => { const p = rgbDe(a), q = rgbDe(b); return GRANO.hereda(a, hexDe(p.map((v, i) => v + (q[i] - v) * k))); }, claro = (h, k) => mezcla(h, '#ffffff', k), oscuro = (h, k) => mezcla(h, '#140a28', k);
// Repinta conservando el degradado: luces hacia el blanco, sombras más frías.
function repinta(c, l, m) { const k = l / Math.max(1, m); if (k >= 1) { const t = Math.min(.75, (k - 1) * .85); return c.map(v => v + (255 - v) * t); } return [c[0] * k ** 1.2, c[1] * k ** 1.12, c[2] * k ** .85]; }

// Códigos de superficie que lleva cada vértice: 0 mate, 1 metal, 2 luz propia, 3 pulido, 4 hoja (la mueve el viento), 5 cristal con luz suave
const GEO = new Map();
function geoDe(m, partes, tinta = {}, cod = () => 0, clave) {
  if (clave && GEO.has(clave)) return GEO.get(clave);
  if (m.hace) { const o = m.hace(tinta, cod); if (clave) { o.userData.comun = 1; GEO.set(clave, o); } return o; }
  const P = partes.map(k => m.g[k.split('>')[0]]).filter(Boolean), nv = P.reduce((a, g) => a + g.v, 0), ni = P.reduce((a, g) => a + g.i, 0), sk = !!m.b;
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), col = new Uint8Array(nv * 4), ix = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), ji = sk && new Uint8Array(nv * 4), jw = sk && new Uint8Array(nv * 4), memo = new Map(); let v0 = 0, i0 = 0;
  for (const kx of partes) { // «pieza>l»: la misma, vista en un espejo y llevada a la mano izquierda
    const [k0, otra] = kx.split('>'), g = m.g[k0]; if (!g) continue;
    const B = m.buf, p = new Uint16Array(B, g.o[0], g.v * 3), n = new Int8Array(B, g.o[1], g.v * 3), c = new Uint8Array(B, g.o[2], g.v * 4), k = g.s / 65535, tela = /_Cape$/.test(k0);
    for (let i = 0; i < g.v; i++) {
      const v = v0 + i, q = i * 4; for (let z = 0; z < 3; z++) { pos[v * 3 + z] = g.l[z] + p[i * 3 + z] * k; nor[v * 4 + z] = n[i * 3 + z]; }
      if (tela) nor[v * 4 + 3] = 1; const cl = c[q], inf = m.c[cl] || [128], nom = inf[1] ?? cl, t = tinta[k0 + ':' + nom] || tinta[nom]; let r = [c[q + 1], c[q + 2], c[q + 3]];
      if (t) { let b = memo.get(t); if (!b) memo.set(t, b = rgbDe(t)); r = repinta(b, .3 * r[0] + .59 * r[1] + .11 * r[2], inf[0]); } col.set(r, v * 4); const q0 = cod(nom, k0); col[v * 4 + 3] = q0 < 0 ? GRANO.porColor(r, q0) : q0;
    }
    ix.set(new Uint16Array(B, g.o[3], g.i).map(x => x + v0), i0); if (sk) { ji.set(new Uint8Array(B, g.o[4], g.v * 4), v0 * 4); jw.set(new Uint8Array(B, g.o[5], g.v * 4), v0 * 4); } if (otra) { const j = m.j.findIndex(h => m.b[h][0] === 'handslot.' + otra); for (let i = v0; i < v0 + g.v; i++) { pos[i * 3] *= -1; nor[i * 4] *= -1; ji[i * 4] = j; jw[i * 4] = 255; jw[i * 4 + 1] = jw[i * 4 + 2] = jw[i * 4 + 3] = 0; } for (let i = i0; i < i0 + g.i; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
    v0 += g.v; i0 += g.i;
  }
  const o = new THREE.BufferGeometry(), at = (k, a, n, z) => o.setAttribute(k, new THREE.BufferAttribute(a, n, z)); at('position', pos, 3); at('normal', nor, 4, true); at('aCol', col, 4, true); if (sk) { at('skinIndex', ji, 4); at('skinWeight', jw, 4, true); } o.setIndex(new THREE.BufferAttribute(ix, 1));
  if (clave) { o.userData.comun = 1; GEO.set(clave, o); } return o; // comun: la usan varios, así que nadie la suelta al irse
}

const codDe = look => (n, p) => { const k = look.k && (look.k[p + ':' + n] ?? look.k[n]); return k ?? (typeof n === 'string' ? /Eye|^Black$/.test(n) ? 3 : /Horn|Teeth|Beak|Claws|Nose/.test(n) ? 3 : GRANO.bicho(look.m) : CODKK[n] || GRANOKK[n] || 16); };
// Cose piezas hechas por código a la geometría de una figura: L = [[articulación, geometría]…]. Así una armadura entera se dibuja de una vez y se mueve, destella y se deshace con el cuerpo
function cose(o, L, pelo) { // geometría: { p posiciones, n normales, c colores, i índices }. pelo: [altura, radio] a los que se recoge lo que sobresale de la cabeza
  const A = o.attributes, n0 = A.position.count, N = L.reduce((a, [, g]) => a + g.p.length / 3, n0), I = L.reduce((a, [, g]) => a + g.i.length, 0), hz = (T, k, z) => { const a = new T(N * z); a.set(A[k].array); return a; }, pos = hz(Float32Array, 'position', 3), nor = hz(Int8Array, 'normal', 4), col = hz(Uint8Array, 'aCol', 4), ji = hz(Uint8Array, 'skinIndex', 4), jw = hz(Uint8Array, 'skinWeight', 4), i0 = o.index.count, ix = new (N > 65535 ? Uint32Array : Uint16Array)(i0 + I); ix.set(o.index.array);
  if (pelo) { const [Y, R] = pelo; for (let i = 0; i < n0; i++) { if (ji[i * 4] !== 11 || jw[i * 4] < 200) continue; let x = pos[i * 3], y = pos[i * 3 + 1] - 1.24, z = pos[i * 3 + 2]; if (y < .56) continue; const d = Math.hypot(x, y - .5, z); if (d > R) { const k = R / d; x *= k; z *= k; y = .5 + (y - .5) * k; } if (y > Y) y = Y; pos[i * 3] = x; pos[i * 3 + 1] = y + 1.24; pos[i * 3 + 2] = z; } }
  let v = n0, w = i0; for (const [j, g, cae = 0] of L) { const q = g.n, n = g.p.length / 3; pos.set(g.p, v * 3); col.set(g.c, v * 4); for (let i = 0; i < g.i.length; i++) ix[w++] = g.i[i] + v; for (let i = 0; i < n; i++) { const k = (v + i) * 4; for (let z = 0; z < 3; z++) nor[k + z] = Math.round(Math.max(-1, Math.min(1, q[i * 3 + z])) * 127); nor[k + 3] = cae; ji[k] = j; jw[k] = 255; } v += n; }
  const r = new THREE.BufferGeometry(), at = (k, a, n, z) => r.setAttribute(k, new THREE.BufferAttribute(a, n, z)); at('position', pos, 3); at('normal', nor, 4, true); at('aCol', col, 4, true); at('skinIndex', ji, 4); at('skinWeight', jw, 4, true); r.setIndex(new THREE.BufferAttribute(ix, 1)); return r;
}
const VESTIDAS = new Map(); // figuras vestidas, las últimas primero: probarse ropa no puede llenar la memoria. Si se tira una que aún se ve, la gráfica la vuelve a recibir sola
function vestida(m, look) { let o = VESTIDAS.get(look.key); if (o) VESTIDAS.delete(look.key); else { const c = g => cose(g, look.cose(), look.pelo), g = geoDe(m, look.p, look.t, codDe(look)); o = m.W ? MIEMBROS.cuerpo(g, m, c) : c(g); } VESTIDAS.set(look.key, o); if (VESTIDAS.size > 24) { const [k, g] = VESTIDAS.entries().next().value; VESTIDAS.delete(k); g.dispose(); } return o; }

function cuerpoDe(m, look) { // la malla de una figura, ya con su talle y con lo que lleve cosido
  if (look.cose) return vestida(m, look); const p = look.p || Object.keys(m.g || {}), k = look.key || JSON.stringify([look.m, look.p, look.t, look.k]); if (!m.W) return geoDe(m, p, look.t, codDe(look), k);
  const q = k + '·' + m.id; let o = GEO.get(q); if (!o) { o = MIEMBROS.cuerpo(geoDe(m, p, look.t, codDe(look)), m); o.userData.comun = 1; GEO.set(q, o); } return o;
}

// ---- Material único del juego: luz física + color por vértice, contraluz, destello de golpe, disolución y capa de nieve, musgo o ceniza ----
// En los sombreadores, nunca pow() de algo que pueda ser negativo: en muchos móviles no da un número y acaba en manchas negras (en los bordes, el suavizado saca un color por debajo de cero). Lo vigila tests/imposibles.js
const RELOJ = { value: 0 }, CIMA = { value: new THREE.Color(1, 1, 1) }, CIMAK = { value: 0 }, VIENTO = { value: 1 }, OLA = { value: 0 }; // OLA: cuánto salta el público de la arena, de 0 a 1
// Luz de dibujo: en vez de apagarse poco a poco, la luz cae en tres tonos con el borde suave, como en una ilustración
const TONOS = `float dotNL=smoothstep(.03,.13,dot(geometryNormal,directLight.direction)+gTx*.3)*.66+smoothstep(.56,.66,dot(geometryNormal,directLight.direction)+gTx*.3)*.3;`, LUZ_TONOS = THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance', TONOS + '\n\tvec3 irradiance');
function material({ hoja = 0, cima = 0, std = {}, rim = 0, brizna = 0, viva = 1 } = {}) { // brizna: la cara de atrás no invierte la luz
  const u = { uT: RELOJ, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uAura: { value: new THREE.Vector4(1, 1, 1, 0) }, uTinte: { value: new THREE.Vector4(1, 1, 1, 0) }, uRim: { value: new THREE.Color(1, .95, .85) }, uRimK: { value: rim }, uAlfa: { value: 1 }, uLuz: { value: 1.7 }, uCima: CIMA, uCimaK: cima ? CIMAK : { value: 0 }, uViento: VIENTO, uOla: OLA, uViva: { value: viva }, tGrano: GRANO.U, uGrano: { value: 1 }, uHazK: { value: 0 }, uHazC: HACES.U.uHazC };
  const m = new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0, ...std }); m.userData.u = u; m.customProgramCacheKey = () => 'aldrun' + hoja + brizna;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol;varying vec4 vC;varying vec4 vI;uniform float uT,uViento,uOla;' + GRANO.vert + '\n#ifdef USE_INSTANCING\nattribute vec4 aIns;\n#endif').replace('#include <begin_vertex>', `#include <begin_vertex>
      vC=aCol;vI=vec4(1.);${GRANO.pasa}float cod=mod(floor(aCol.a*255.+.5),8.);
      #ifdef USE_INSTANCING
      vI=aIns;
      #endif
      ${hoja ? `if(cod==4.){vec3 w=(modelMatrix*vec4(transformed,1.)).xyz;
      #ifdef USE_INSTANCING
      w=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #endif
      float f=uT*1.7+w.x*.55+w.z*.75;transformed.xz+=vec2(sin(f+position.y*1.2),cos(f*.83+position.x*1.5))*.036*uViento*min(position.y,2.4);}
      #ifdef USE_INSTANCING
      if(cod==6.){float q=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*437.5),s=sin(uT*(6.+q*4.)+q*40.);transformed.y+=max(0.,s)*(.012+uOla*.3);transformed.x+=sin(uT*(.8+q)+q*20.)*.05*position.y;}
      #endif` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', LUZ_TONOS).replace('#include <common>', '#include <common>\nvarying vec4 vC;varying vec4 vI;uniform vec4 uFlash,uAura,uTinte;uniform vec3 uRim,uCima;uniform float uRimK,uAlfa,uLuz,uCimaK,uViva,uHazK;uniform vec3 uHazC;' + GRANO.frag + '\nfloat b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}\nfloat b4(vec2 a){return b2(.5*a)*.25+b2(a);}')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat alf=uAlfa*vI.a;if(alf<.995&&b4(gl_FragCoord.xy)>=alf)discard;float ce=floor(vC.a*255.+.5),cod=mod(ce,8.),gra=floor(ce/8.);diffuseColor.rgb*=pow(max(vC.rgb,0.),vec3(2.2))*vI.rgb;' + GRANO.pinta + 'if(uViva>1.){float gv=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=max(mix(vec3(gv),diffuseColor.rgb,uViva),0.)*(1.+(uViva-1.)*.9);}if(uTinte.a>0.)diffuseColor.rgb=mix(diffuseColor.rgb,uTinte.rgb*(dot(diffuseColor.rgb,vec3(.3,.59,.11))*1.3+.07),uTinte.a);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + (brizna ? '\nnormal=normalize(vNormal);nonPerturbedNormal=normal;' : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(cod==1.)roughnessFactor=.36-gTx*.9;else if(cod==3.||cod==5.)roughnessFactor=.18;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(cod==1.)metalnessFactor=.72;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float arr=smoothstep(.35,.75,inverseTransformDirection(normal,viewMatrix).y);if(cod!=2.&&cod!=5.)diffuseColor.rgb=mix(diffuseColor.rgb,uCima,arr*uCimaK);
        if(cod==2.)totalEmissiveRadiance+=diffuseColor.rgb*uLuz;if(cod==5.)totalEmissiveRadiance+=diffuseColor.rgb*.75;if(uHazK>0.)totalEmissiveRadiance+=diffuseColor.rgb*uHazC*uHazK*(.12+.62*smoothstep(-.1,.7,inverseTransformDirection(normal,viewMatrix).y));
        float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=uRim*fr*uRimK*(.35+.65*arr)+uFlash.rgb*uFlash.a*(.3+1.3*fr)+uAura.rgb*uAura.a*(.05+1.5*fr);`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=min(gl_FragColor.rgb,vec3(14.));'); // un filo pulido con una luz pegada llega a brillar miles de veces más que lo demás, y el halo haría de ese punto un destello
  };
  return m;
}

// ---- Trazo de tinta: la misma figura un poco más gorda, vista por dentro y casi negra. Asoma solo por los bordes, como el contorno de un dibujo ----
const TRAZO = { x: { value: new THREE.Vector2(.002, .002) }, g: { value: 1.5 } }; // x: un píxel en medidas de pantalla; g: grosor
function rasgo(o) { // hacia dónde engorda cada vértice: la media de los que comparten sitio, para que el trazo no se abra en las esquinas
  if (o.attributes.aTr) return o; const P = o.attributes.position.array, N = o.attributes.normal, n = P.length / 3, k = N.normalized && N.array instanceof Int8Array ? 1 / 127 : 1, S = N.itemSize, Q = N.array, T = 1 << Math.ceil(Math.log2(n * 2 + 1)), H = new Int32Array(T).fill(-1), de = new Int32Array(n), A = new Float32Array(n * 3), r = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { const x = Math.round(P[i * 3] * 900), y = Math.round(P[i * 3 + 1] * 900), z = Math.round(P[i * 3 + 2] * 900); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & T - 1, j; while ((j = H[h]) >= 0 && (Math.round(P[j * 3] * 900) !== x || Math.round(P[j * 3 + 1] * 900) !== y || Math.round(P[j * 3 + 2] * 900) !== z)) h = h + 1 & T - 1; if (j < 0) H[h] = j = i; de[i] = j; for (let q = 0; q < 3; q++) A[j * 3 + q] += Q[i * S + q] * k; }
  for (let i = 0; i < n; i++) { const j = de[i] * 3, l = Math.hypot(A[j], A[j + 1], A[j + 2]); for (let q = 0; q < 3; q++) r[i * 4 + q] = l > .05 ? A[j + q] / l * 127 : Q[i * S + q] * k * 127; } o.setAttribute('aTr', new THREE.BufferAttribute(r, 4, true)); return o;
}
function matTrazo(u) { return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uAlfa: u.uAlfa, uFlash: u.uFlash, uPx: TRAZO.x, uGr: TRAZO.g }, vertexShader: `attribute vec4 aCol,aTr;uniform vec2 uPx;uniform float uGr;varying vec3 vC;
  #include <common>
  #include <skinning_pars_vertex>
  void main(){vec3 objectNormal=aTr.xyz;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vC=aCol.rgb;vec4 m=modelViewMatrix*vec4(transformed,1.);vec3 n=normalize((modelViewMatrix*vec4(objectNormal,0.)).xyz);gl_Position=projectionMatrix*m;vec2 d=(projectionMatrix*vec4(n,0.)).xy;float l=length(d);
  float g=uGr*clamp(26./gl_Position.w,.75,2.);gl_Position.xy+=l>1e-4?d/l*min(1.,length(n.xy)*2.)*uPx*g*gl_Position.w:vec2(0.);gl_Position.z+=.0004*gl_Position.w;if(mod(floor(aCol.a*255.+.5),8.)==2.)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader: `varying vec3 vC;uniform float uAlfa;uniform vec4 uFlash;float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
  void main(){if(uAlfa<.995&&b4(gl_FragCoord.xy)>=uAlfa)discard;vec3 c=pow(max(vC,0.),vec3(2.2));gl_FragColor=vec4(mix(c*.1+vec3(.006,.003,.012),uFlash.rgb,uFlash.a*.6),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }); }
// El del decorado: sigue el viento de las hojas, la niebla y el fundido de lo que tapa a alguien, y es más fino y de color para no competir con las figuras
let matTrazoCampo_ = null; const matTrazoCampo = () => matTrazoCampo_ ||= new THREE.ShaderMaterial({ side: THREE.BackSide, fog: true, uniforms: { uPx: TRAZO.x, uGr: TRAZO.g, uT: RELOJ, uViento: VIENTO, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 100 } }, vertexShader: `attribute vec4 aCol,aTr,aIns;uniform vec2 uPx;uniform float uGr,uT,uViento;varying vec4 vC;
  #include <common>
  #include <fog_pars_vertex>
  void main(){vec3 transformed=position;vec3 w=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;if(mod(floor(aCol.a*255.+.5),8.)==4.){float f=uT*1.7+w.x*.55+w.z*.75;transformed.xz+=vec2(sin(f+position.y*1.2),cos(f*.83+position.x*1.5))*.036*uViento*min(position.y,2.4);}
  vC=vec4(aCol.rgb*sqrt(max(aIns.rgb,0.)),aIns.a);vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(transformed,1.);vec3 n=normalize((modelViewMatrix*instanceMatrix*vec4(aTr.xyz,0.)).xyz);gl_Position=projectionMatrix*mvPosition;vec2 d=(projectionMatrix*vec4(n,0.)).xy;float l=length(d);
  float g=uGr*.85*clamp(26./gl_Position.w,.6,1.8);gl_Position.xy+=l>1e-4?d/l*min(1.,length(n.xy)*2.)*uPx*g*gl_Position.w:vec2(0.);gl_Position.z+=.0006*gl_Position.w;if(mod(floor(aCol.a*255.+.5),8.)==2.)gl_Position=vec4(2.,2.,2.,1.);
  #include <fog_vertex>
  }`, fragmentShader: `varying vec4 vC;
  #include <common>
  #include <fog_pars_fragment>
  float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
  void main(){if(vC.a<.995&&b4(gl_FragCoord.xy)>=vC.a)discard;vec3 c=pow(max(vC.rgb,0.),vec3(2.2));gl_FragColor=vec4(c*.16+vec3(.005,.003,.01),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  }` });
// Suelta un material sin tirar su sombreador: si se va el último que lo usaba, three lo borra y el siguiente retrato lo compila otra vez, que es lo más lento de abrir un mapa. Son una veintena, y se quedan
const GUARDADOS = new WeakMap();
function sueltaMat(m) {
  const ren = typeof M3 === 'object' && M3.ren, l = ren && ren.info.programs; if (!l) return m.dispose(); for (const p of l) if (!p.fijo) { p.fijo = 1; p.usedTimes++; }
  if (m.isShaderMaterial && !GUARDADOS.has(ren) && ren.properties.has(m)) return void GUARDADOS.set(ren, m); m.dispose(); // los que llevan código propio se reconocen por el texto, y para eso ha de quedar uno vivo
}
function trazaPieza(m) { const t = new THREE.Mesh(rasgo(m.geometry), matTrazo(m.material.userData.u)); t.userData.trazo = 1; m.add(t); return t; }

// ---- Personaje animado ----
const CLIPS = new Map();
function clipsDe(m) {
  let o = CLIPS.get(m.id); if (o) return o; o = {};
  for (const k in m.a || {}) {
    const [d, tr] = m.a[k], T = []; for (const [b, t, n, off] of tr) {
      const name = m.b[b][0], times = n === 1 ? [0] : Float32Array.from({ length: n }, (_, i) => d * i / (n - 1)); let val;
      if (Array.isArray(off)) val = off; else if (t === 1) { const a = new Int16Array(m.buf, off, n * 4); val = Float32Array.from(a, x => x / 32767); } else val = new Float32Array(m.buf, off, n * 3);
      T.push(new (t === 1 ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(name.replace(/[.[\]:/\s]/g, '_') + ['.position', '.quaternion', '.scale'][t], times, val, undefined));
    }
    if (!m.W) { o[k] = new THREE.AnimationClip(k, d, T); continue; } let c = null; Object.defineProperty(o, k, { enumerable: true, get: () => c ||= HECHURA.pasa(m, new THREE.AnimationClip(k, d, T)) }); // las de otro talle, cuando haga falta cada una
  }
  CLIPS.set(m.id, o); return o;
}
const GEMELOS = new WeakMap(), gemelo = c => { let g = GEMELOS.get(c); if (!g) GEMELOS.set(c, g = new THREE.AnimationClip(c.name + ' 2', c.duration, c.tracks)); return g; }; // la misma animación otra vez, sin copiar sus datos
const ESCALA = 1.24; // tamaño de los personajes respecto a la casilla
class Actor { // look: {m modelo, p piezas, t tinta, k códigos, h alto, y vuelo, alt equivalencias de animación}
  constructor(look) {
    this.look = look; this.g = new THREE.Group(); this.c = new THREE.Group(); this.g.add(this.c); const m = this.m = HECHURA.de(MODELOS.get(look.m), look.talle); if (!m) throw Error('Falta el modelo ' + look.m);
    this.B = {}; const B = m.b.map(([n, p, ...v]) => { const b = new THREE.Bone(); b.name = n.replace(/[.[\]:/\s]/g, '_'); b.position.set(v[0], v[1], v[2]); b.quaternion.set(v[3], v[4], v[5], v[6]); b.scale.set(v[7], v[8], v[9]); this.B[n] = b; return b; });
    m.b.forEach(([, p], i) => (p < 0 ? this.c : B[p]).add(B[i])); const ib = m.ibm ||= new Float32Array(m.buf.slice(m.ib, m.ib + m.j.length * 64));
    const sk = new THREE.Skeleton(m.j.map(i => B[i]), m.j.map((_, i) => new THREE.Matrix4().fromArray(ib, i * 16)));
    this.mat = material({ rim: look.rim ?? .55, std: look.std, viva: 1.22 }); if (look.luz) this.mat.userData.u.uLuz.value = look.luz; this.mat.userData.u.uGrano.value = 2.3 / (m.alto || look.h0 || m.h[1] - (look.b0 ?? m.h[0])); this.u = this.mat.userData.u;
    this.mesh = new THREE.SkinnedMesh(cuerpoDe(m, look), this.mat); this.mesh.bind(sk, new THREE.Matrix4()); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = !look.std; this.c.add(this.mesh);
    if (TRAZO.g.value && !look.std) { this.traz = new THREE.SkinnedMesh(rasgo(this.mesh.geometry), matTrazo(this.u)); this.traz.bind(sk, new THREE.Matrix4()); this.traz.frustumCulled = false; this.c.add(this.traz); }
    const b0 = look.b0 ?? m.h[0], h0 = m.alto || look.h0 || m.h[1] - b0; this.s = (look.h || 1.5) * ESCALA / h0; this.alto = (look.h || 1.5) * ESCALA + (look.y || 0); this.c.scale.setScalar(this.s); this.y0 = (look.y || 0) - b0 * this.s; this.c.position.y = this.y0;
    for (const o of [this.mesh, this.traz]) if (o) { o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, b0 + h0 * .5, 0), h0 * 1.25); o.frustumCulled = true; } // quien queda fuera de la pantalla no se dibuja; el hueco es ancho para que quepan saltos, caídas y alas
    this.hs = Object.entries(look.hs || {}).filter(([n]) => this.B[n]).map(([n, v]) => [this.B[n], ...(Array.isArray(v) ? v : [v, v, v])]);
    this.mx = new THREE.AnimationMixer(this.c); this.cl = clipsDe(m); this.act = null; this.vivas = new Set(); this.antes = []; this.pp = {}; this.vel = this.tb = this.incl = this.pie0 = 0; this.ritmo = 1; this.piernas = this.B['toes.l'] ? MARCHA.piernas(this.B) : null; this.t = Math.random() * 9; this.rot = 0; this.ang = 0; this.recto = []; this.fijos = []; if (look.extra) look.extra(this); if (this.traz) { const L = []; this.g.traverse(o => o.userData.suya && o.castShadow && !o.material.transparent && L.push(o)); L.forEach(trazaPieza); } this.base('idle', 0); this.asienta();
  }
  asienta() { // tras cambiar proporciones: pies en el suelo y objetos de la mano derechos
    const v = new THREE.Vector3(), bajo = () => { this.c.updateMatrixWorld(true); return Math.min(...Object.values(this.B).map(b => b.getWorldPosition(v).y)); }; this.mx.update(0);
    if (this.hs.length) { const a = bajo(); this.proporcion(); this.y0 += (a - bajo()) * (this.look.y ? 0 : 1); this.c.position.y = this.y0; }
    this.c.updateMatrixWorld(true); for (const [o, q] of this.recto) o.quaternion.copy(o.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
    for (const [o, m] of this.fijos) { o.matrix.copy(o.parent.matrixWorld).invert().multiply(m); o.matrix.decompose(o.position, o.quaternion, o.scale); }
  }
  proporcion() { for (const [b, x, y, z] of this.hs) b.scale.set(x, y, z); }
  nombre(n) { const a = !this.vaina && this.look.alt && this.look.alt[n]; if (a && this.cl[a]) return a; if (this.cl[n]) return n; const s = { run: 'walk', walk: 'idle', cast: 'attack', attack: 'cast', combat: 'idle', punch: 'attack' }[n]; return s ? this.nombre(s) : null; }
  // Cambio de una animación a otra sin cortes: las que estén sonando se van desde el peso que tengan y la nueva entra desde el suyo, así que cambiar a mitad de un cambio tampoco da un salto. Las dos ajustan el paso mientras se cruzan
  cruza(a, f, v = 1, t = 0) {
    const de = this.sue, w = this.vivas.has(a) ? a.getEffectiveWeight() : 0; for (const o of this.vivas) if (o !== a) { o.weight = o.getEffectiveWeight(); o.stopFading(); if (o !== de) o.fadeOut(f || .01); }
    if (w < .01) { a.reset(); a.time = t; } else { a.paused = false; a.stopFading(); a.stopWarping(); } a.enabled = true; a.setEffectiveWeight(1); a.timeScale = 1; a.play();
    if (de && de !== a && f) { de.timeScale ||= 1; de.crossFadeTo(a, f, true); if (w > .01) a._scheduleFading(f, w, 1); } else if (de && de !== a) de.stop(); a.timeScale = v; this.vivas.add(a); this.sue = a;
  }
  enBucle(n) { const a = this.mx.clipAction(this.cl[n]); a.setLoop(THREE.LoopRepeat); a.clampWhenFinished = false; return a; }
  base(n, f = .22) { // animación de fondo en bucle. Andar y correr se piden igual: cuál de las dos toca lo decide la velocidad a la que va
    n = this.nombre(n) || 'idle'; if (this.bn === n) return; this.bn = n; this.tb = 0; if (this.oa && (this.fin > 1e8 || !CICLOS[n])) return; this.oa = null; this.pon(n, f); // un golpe a medias se acaba, salvo que eche a andar
  }
  pon(n, f) {
    if (f && CICLOS[this.cn] && !CICLOS[n]) f = Math.max(f, .3); const v = this.ba, vn = this.cn, a = this.enBucle(n), c = CICLOS[n] ? MARCHA.ciclo(this.m, n, this.cl[n], this.mesh.geometry, this.cl.idle) : null, d = a.getClip().duration; let t = n === 'idle' || n === 'combat' ? this.t % d : 0;
    if (c && this.ciclo && CICLOS[vn] && v) t = ((v.time / this.ciclo.d - this.ciclo.pies[0].ini + c.pies[0].ini) % 1 + 1) % 1 * d; else if (c) t = c.pies[this.pie0 ^= 1]?.ini * d || 0; // de andar a correr sigue el mismo pie; si estaba quieto, cada vez sale con uno
    this.ciclo = c; this.cn = n; this.ba = a; if (this.sue !== a) this.cruza(a, f, c ? this.ritmo : 1, t);
  }
  una(n, { v = 1, f = .12, queda = 0 } = {}) { // animación de una sola vez; devuelve su duración en segundos
    n = this.nombre(n); if (!n) return 0; const cl = this.cl[n]; let a = this.mx.clipAction(cl); if (a === this.ba) return .3; if (a === this.sue) a = this.mx.clipAction(gemelo(cl)); if (a === this.sue) a = this.mx.clipAction(cl); // el mismo golpe dos veces seguidas: el segundo es un gemelo, y también se cruzan
    a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; const otra = this.vivas.has(a); this.cruza(a, f, v); if (otra) a.time = 0; this.oa = a; const d = cl.duration / v; this.fin = queda ? 1e9 : this.reloj + d - Math.min(.24, d * .35); return d;
  }
  suelta(f = .24) { if (!this.oa) return; this.oa = null; const n = this.bn; if (n !== this.cn) return this.pon(n, f); if (this.ba && this.sue !== this.ba) this.cruza(this.ba, f, this.ciclo ? this.ritmo : 1, this.ba.time); }
  reloj = 0; lento = 1; // lento: cuánto se mueve en reposo (0, quieto del todo), por lo que le hayan puesto encima
  guarda_(L) { for (let i = 0; i < 3; i++) this.antes.push([L[i], L[i].quaternion.clone()]); }
  lleva(dt) { // a cuánto se mueve de verdad, y con eso el paso y el cuerpo: se echa hacia delante al arrancar y hacia atrás al frenar
    const p = this.g.position, u = this.pp; let v = 0; if (u.x !== undefined && dt > 0) { v = Math.hypot(p.x - u.x, p.z - u.z) / dt; if (v > 15) v = 0; } u.x = p.x; u.z = p.z; const v0 = this.vel; this.vel += (v - v0) * Math.min(1, dt * 16); this.tb += dt;
    if (this.ciclo && !this.oa) {
      const c = this.ciclo, k = this.s * this.g.scale.x, w = this.nombre('walk'), r = this.nombre('run'); if (w !== r && this.tb > .16) { const vw = MARCHA.ciclo(this.m, 'walk', this.cl[w], this.mesh.geometry, this.cl.idle).v * k || 1.5; if (this.cn === r && this.vel < vw * 1.25) this.pon(w, .26); else if (this.cn === w && this.vel > vw * 1.6) this.pon(r, .26); }
      const nat = this.ciclo.v * k; this.ritmo = nat > .1 ? Math.max(.55, Math.min(2.1, this.vel / nat)) : Math.max(.8, Math.min(1.7, this.vel / 1.8)); this.ba.timeScale = this.tb < .1 ? Math.max(.8, this.ritmo) : this.ritmo;
    }
    if (!this.look.std && this.piernas) { const q = Math.max(-.16, Math.min(.16, (this.vel - v0) / Math.max(dt, .008) * .012)) * (this.oa ? .4 : 1); this.incl += (q - this.incl) * Math.min(1, dt * 9); this.c.rotation.x = this.incl; }
  }
  update(dt) {
    this.reloj += dt; if (this.oa && this.reloj > this.fin) this.suelta(); for (const [b, q] of this.antes) b.quaternion.copy(q); this.antes.length = 0; this.lleva(dt); this.mx.update(this.oa || this.ciclo ? dt : dt * this.lento); if (this.vivas.size > 1) for (const o of this.vivas) if (o !== this.sue && !o.getEffectiveWeight()) { o.stop(); this.vivas.delete(o); } if (this.hs.length) this.proporcion();
    let d = this.rot - this.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); this.ang += d * (1 - Math.exp(-dt * 13)); this.g.rotation.y = this.ang; if (this.look.y) this.c.position.y = this.y0 + Math.sin(this.reloj * 2.1 + this.t) * .05;
    if (this.ciclo) MARCHA.anda(this, this.ba.getEffectiveWeight(), this.vel, dt); TELAS.mueve(this, dt); if (this.tick) this.tick(dt, this.reloj);
  }
  libera() { // suelta también lo que se le hizo a medida (auras, adornos, chispas): si se queda en la gráfica, al cabo de muchos mapas el móvil la corta
    this.g.removeFromParent(); this.g.traverse(m => { if (m === this.mesh || m === this.traz || !m.geometry) return; if (m.userData.trazo) return sueltaMat(m.material); if (!m.geometry.userData.comun) m.geometry.dispose(); if (m.userData.suya) m.material.dispose(); }); sueltaMat(this.mat); if (this.traz) sueltaMat(this.traz.material); this.mesh.skeleton.dispose(); this.mx.stopAllAction(); if (this.alLiberar) this.alLiberar(); }
}
