// Haces: la luz que se ve en el aire. En cada mapa caen unos cuantos rayos de sol que siguen la dirección de la sombra, dejan su mancha en el suelo y encienden a quien los cruza.
// Cada rayo es una lámina suave (barato: seis en total). En calidad media y alta, además, se recorre el aire de verdad a baja resolución: cada paso mira la profundidad y el mapa de sombras, así que los árboles recortan la luz
const HACES = (() => {
  const N = 6, U = { uHaz: { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 1, 0)) }, uHazC: { value: new THREE.Vector3(1, 1, 1) }, uHazD: { value: new THREE.Vector3(0, 1, 0) } }; // uHaz: x, z, radio y fuerza; uHazD: hacia dónde está el sol
  // Por estilo de región: cuántos, radio, fuerza y color si no es el del sol
  const TIPO = [[5, 1.2, .8], [6, 1.05, .9, '#fbf3ae'], [3, 1.5, .5], [4, .95, 1.1, '#ffdf9f'], [5, 1.1, .9, '#f4ffa0'], [3, 1.6, .5], [4, 1.35, .36], [5, 1.05, 1.1, '#dcb4ff'], [3, 1.2, 1, '#ffab68'], [5, 1.15, 1, '#cfd0ff'], [4, .95, 1.1, '#ffe0a4'], [4, 1.5, .6]], fu = new Float32Array(N), LARGO = 9.5;
  const GL_U = `uniform vec4 uHaz[${N}];uniform vec3 uHazC,uHazD;`;
  // Mancha en el suelo: óvalo alargado hacia donde cae la luz. Se calcula en cada vértice del terreno, que es mucho más barato, y el borde lo come después el dibujo del suelo, como si la luz pasara entre hojas
  const GL_MANCHA = `float mancha(vec2 p){float s=0.;vec2 h=uHazD.xz/max(length(uHazD.xz),.001);for(int i=0;i<${N};i++){vec2 d=p-uHaz[i].xy;d-=h*dot(d,h)*(1.-uHazD.y);s+=uHaz[i].w*max(0.,1.1-length(d)/uHaz[i].z);}return s;}`;
  let lam = null, vol = null, tel = 0, baja_ = 1;
  function laminas() { // una tira por rayo, siempre de cara a quien mira
    const p = [], ix = [], S = 4; for (let i = 0; i < N; i++) for (let j = 0; j <= S; j++) { const b = i * (S + 1) * 2 + j * 2; p.push(-1, j / S, i, 1, j / S, i); if (j < S) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, uT: RELOJ, tGrano: GRANO.U, uK: { value: 1 } }, vertexShader: `${GL_U}varying vec3 vQ;varying float vF;void main(){vQ=position;vec4 h=uHaz[int(position.z+.5)];vec3 b=vec3(h.x,0.,h.y),l=normalize(cross(uHazD,cameraPosition-b)),p=b+uHazD*position.y*${LARGO.toFixed(1)}+l*position.x*h.z*(1.02+.3*position.y);vF=h.w;gl_Position=h.w>.001?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
      fragmentShader: `uniform vec3 uHazC;uniform float uT,uK;uniform sampler2D tGrano;varying vec3 vQ;varying float vF;void main(){float e=max(0.,1.-vQ.x*vQ.x),s=texture2D(tGrano,vec2(vQ.x*.3+vQ.z*.37+uT*.004,vQ.y*.2+vQ.z*.21)).b;float a=e*e*smoothstep(0.,.09,vQ.y)*(1.-smoothstep(.3,1.,vQ.y))*(.35+1.1*s)*vF*uK;gl_FragColor=vec4(uHazC*a,1.);\n#include <colorspace_fragment>\n}` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; return o;
  }
  function volumen() { // luz recogida en el aire entre quien mira y lo que hay detrás
    return new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, uT: RELOJ, tGrano: GRANO.U, tP: { value: null }, tS: { value: null }, mS: { value: new THREE.Matrix4() }, mI: { value: new THREE.Matrix4() }, uOjo: { value: new THREE.Vector3() }, uBase: { value: 0 }, uPasos: { value: 14 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float;precision highp sampler2DShadow;${GL_U}varying vec2 vUv;uniform float uT,uBase,uPasos;uniform sampler2D tGrano;uniform highp sampler2D tP;uniform sampler2DShadow tS;uniform mat4 mS,mI;uniform vec3 uOjo;
      void main(){vec4 q=mI*vec4(vUv*2.-1.,texture2D(tP,vUv).r*2.-1.,1.);vec3 f=q.xyz/q.w,d=f-uOjo;float L=length(d);d/=L;float y=min(d.y,-.02),a=max(0.,(6.2-uOjo.y)/y),b=min(L,(-.4-uOjo.y)/y);if(b<=a){gl_FragColor=vec4(0.,0.,0.,1.);return;}
       float dt=(b-a)/uPasos,t=a+dt*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
       for(int i=0;i<24;i++){if(float(i)>=uPasos)break;vec3 p=uOjo+d*t;t+=dt;vec4 c=mS*vec4(p,1.);float v=1.;if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.)v=texture(tS,vec3(c.xy,c.z-.002));
        float r=0.;for(int k=0;k<${N};k++){vec4 h=uHaz[k];if(h.w<.001)continue;vec3 w=p-vec3(h.x,0.,h.y);float l=dot(w,uHazD);r+=h.w*smoothstep(1.15,.25,length(w-uHazD*l)/(h.z*(1.+l*.03)));}
        s+=(uBase*v+r*(.5+.5*v)*.07)*(.3+1.4*texture2D(tGrano,(p.xz-uHazD.xz*p.y/uHazD.y)*vec2(.31,.17)+uT*.004).b)*(1.-.1*p.y);} // las estrías salen de mirar dónde tocaría el suelo ese rayo: son rectas y paralelas al sol
       gl_FragColor=vec4(uHazC*min(s*dt,3.),1.);}` });
  }
  return {
    U, N, GL_U, GL_MANCHA,
    // Reparte los rayos por el tablero: siempre los mismos en el mismo mapa y sin juntarse
    siembra(P, sem, sd, grupo, cal) {
      const R = rng32(sem * 17 + 5), [n, r, f, col] = TIPO[P.ruedo ? 11 : P.est] || TIPO[0], c = new THREE.Color(col || P.sol[0]), L = []; U.uHazC.value.set(c.r, c.g, c.b); U.uHazD.value.copy(sd); fu.fill(0);
      for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let k = 0; k < 12; k++) { a = (R() - .5) * 11; b = -8.5 + 16 * (i + R()) / n; if (L.every(q => Math.hypot(q[0] - a, q[1] - b) > 3.4)) break; } L.push([a, b]); const [x, z] = aXZ(a, b); U.uHaz.value[i].set(x, z, r * (.75 + R() * .5), 0); fu[i] = f * (.75 + R() * .5); }
      for (let i = n; i < N; i++) U.uHaz.value[i].set(0, 0, 1, 0); tel = P.dentro ? 0 : P.cueva ? .003 : .007; HACES.mueve(M3.actores, 0); lam ||= laminas(); lam.material.uniforms.uK.value = cal ? .34 : .165; grupo.add(lam); // con acabado se suma antes de pasar a pantalla, y ahí la misma cantidad se nota menos
    },
    // Late despacio, como si pasaran nubes, y enciende poco a poco a quien entra en un rayo
    mueve(actores, dt) {
      const t = RELOJ.value, H = U.uHaz.value, D = U.uHazD.value, h = Math.hypot(D.x, D.z) || 1, hx = D.x / h, hz = D.z / h; const cal_ = modo === 'lucha' || modo === 'previa' ? .5 : 1; baja_ += (cal_ - baja_) * Math.min(1, dt * 2); // en combate, más tenue: lo primero es ver quién es quién
      for (let i = 0; i < N; i++) H[i].w = fu[i] * baja_ * (.8 + .2 * Math.sin(t * .37 + i * 1.9));
      for (const a of actores) { if (!a.u || !a.g) continue; const p = a.g.position; let k = 0; for (const q of H) if (q.w > 0) { let x = p.x - q.x, z = p.z - q.y; const l = (x * hx + z * hz) * (1 - D.y); x -= hx * l; z -= hz * l; const d = Math.hypot(x, z) / q.z; if (d < 1.1) k += q.w * Math.min(1, (1.1 - d) * 1.8); } const u = a.u.uHazK; u.value += (Math.min(.85, k) - u.value) * Math.min(1, dt * 7); }
    },
    // Pase de aire: escribe en «a» la luz que se suma al dibujo ya hecho
    pinta(ren, cam, sol, de, a, pasa, cal) {
      const s = sol.shadow.map, t = s && (s.depthTexture || s.texture); if (!de.depthTexture || !t) return 0; vol ||= volumen(); const u = vol.uniforms; u.tP.value = de.depthTexture; u.tS.value = t; u.mS.value.copy(sol.shadow.matrix); u.mI.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.uOjo.value.setFromMatrixPosition(cam.matrixWorld); u.uBase.value = tel; u.uPasos.value = cal > 1 ? 20 : 13; pasa(vol, a); return 1;
    },
  };
})();
