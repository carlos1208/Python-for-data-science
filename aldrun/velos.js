// Velos: mallas de luz con volumen (auras, muros de energía, cúpulas, estocadas, rayos y torbellinos). Las usan las auras de estado y los poderes.
// Un solo programa para todas: en un móvil, preparar un sombreador nuevo en mitad de un combate se nota.
const VELO = (() => {
  const MODO = { llama: 0, pesar: 1, chispa: 2, gloria: 3, bruma: 4, muro: 5, cupula: 6, arco: 7, haz: 8, giro: 9, onda: 10, viento: 11 };
  const DE_CARA = new Set(['llama', 'pesar', 'chispa', 'gloria', 'bruma', 'viento']); // siempre miran a la cámara, por detrás del cuerpo
  const libres = [], vivos = new Set(); let base, geos;
  const VERT = `uniform float uB,uAtras;uniform vec2 uTam;varying vec2 vU;varying vec3 vN,vW;
    void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w;
      if(uB>.5){vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])+vec3(0.,.5,0.));w=vec4(modelMatrix[3].xyz+R*position.x*uTam.x+U*(position.y+1.)*.5*uTam.y,1.);}
      else w=modelMatrix*vec4(position,1.);
      vW=w.xyz;vec4 mv=viewMatrix*w;gl_Position=projectionMatrix*mv;if(uAtras!=0.){mv.z-=min(uAtras,max(0.,w.y-modelMatrix[3].y)*.8);vec4 h=projectionMatrix*mv;gl_Position.z=h.z/h.w*gl_Position.w;}}`;
  // a: opacidad; h: calor, del borde (c2) al medio (c1) y al núcleo (c0). uF: avance de 0 a 1 en los que pasan una vez
  const FRAG = `uniform sampler2D n;uniform float uT,uM,uK,uF,uS,uAd;uniform vec3 c0,c1,c2;varying vec2 vU;varying vec3 vN,vW;
    float sv(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);} // vale también al revés; smoothstep no lo garantiza
    vec2 N(vec2 p){return texture2D(n,p).rg;}
    void main(){float a=0.,h=0.,x=vU.x*2.-1.,y=vU.y,m=floor(uM+.5);vec2 S=vec2(uS*.37,uS*.61);
      if(m<.5){ // llama que sube
        float A=N(vec2(x*.17,y*.12-uT*.2)+S).r,B=N(vec2(x*.34,y*.2-uT*.42)-S).g,b=y-.13*x*x,p=(.46+.26*sv(0.,.3,y))*(1.-y*y*.96),d=p-abs(x)+(A-.5)*.85*(.2+y)+(B-.5)*.6*y;
        a=sv(.0,.13,d);h=sv(.02,.42,d);a*=mix(1.,.42,sv(.12,.5,d))*sv(-.01,.07,b)*sv(1.,.78,y);
      }else if(m<1.5){ // pesar que escurre hacia abajo
        float A=N(vec2(x*.15,y*.1+uT*.09)+S).r,B=N(vec2(x*.42,y*.13+uT*.17)-S).g,p=.5+.18*(1.-y)*(1.-y),d=p-abs(x)+(A-.5)*1.1+(B-.5)*.5;
        a=sv(-.05,.3,d)*sv(1.,.45,y+(A-.5)*.7)*sv(0.,.1,y-.1*x*x);h=sv(.55,.95,B+(A-.5)*.6)*.7;a*=.6+.4*sv(.35,.7,B);
      }else if(m<2.5){ // descargas
        float q=floor(uT*11.),f=0.;for(int i=0;i<3;i++){float k=float(i),o=(N(vec2(q*.137+k*.31,y*.21+k*.17)+S).r-.5)*1.5+(N(vec2(q*.071+k*.53,y*.7))-.5).g*.5+(k-1.)*.42;float w=abs(x-o);f+=sv(.09,.0,w)*step(.32,N(vec2(q*.213+k*.41,.3)+S).g)+sv(.34,.0,w)*.16;}
        a=min(1.,f)*sv(1.,.72,y)*sv(0.,.06,y-.12*x*x)*sv(1.,.8,abs(x));h=sv(.25,.9,f);
      }else if(m<3.5){ // rayos que se abren desde los pies
        vec2 q=vec2(x,(y+.12)*1.15);float g=atan(q.x,q.y),l=length(q),r=N(vec2(g*.32+uT*.017,uS)).r,s=N(vec2(g*.55-uT*.03,uS+.4)).g;
        a=sv(.42,.75,r*.6+s*.55)*sv(1.12,.25,l)*sv(1.35,.5,abs(g));h=sv(.8,.15,l);a*=.8;
      }else if(m<4.5){ // bruma baja que da vueltas
        float A=N(vec2(x*.16+uT*.05,y*.16-uT*.03)+S).r,B=N(vec2(x*.27-uT*.07,y*.24+uT*.02)-S).g;vec2 q=vec2(x,y*1.5-.42);float d=1.-length(q);
        a=sv(.12,.6,d*.75+(A-.5)*.9+(B-.5)*.5)*sv(0.,.14,y);h=sv(.35,.8,B)*.72;a*=.8;
      }else if(m<5.5){ // muro de energía
        float A=N(vec2(vU.x*1.5+uT*.02,y*.22-uT*.24)+S).r,B=N(vec2(vU.x*3.5-uT*.05,y*.35-uT*.5)-S).g,t=1.-y;float d=t*t*1.05+(A-.5)*.9*(1.-t*.5)+(B-.5)*.5-uF*1.25;
        a=sv(.22,.62,d);h=sv(.45,1.15,d);a=max(a,sv(.06,.0,y)*(1.-uF));
      }else if(m<6.5){ // cúpula
        vec3 V=normalize(cameraPosition-vW);float f=1.-min(1.,abs(dot(V,normalize(vN))));float A=N(vW.xy*.12+S+uT*.02).r,B=N(vW.zy*.21-uT*.04).g;
        f=f*f;a=f*.95+sv(.62,.8,A*.6+B*.5)*.3;h=sv(.35,1.,f+B*.25);a*=sv(uF*1.25-.2,uF*1.25+.1,A*.5+B*.5+.12);
      }else if(m<7.5){ // estocada: vU.x recorre el arco y vU.y va del filo interior al exterior
        float p=vU.x-uF*1.7+.35,co=sv(-.75,.0,p)*sv(.09,.0,p),A=N(vec2(vU.x*.5-uT*.6,y*.5)+S).r,e=sv(0.,.75,y)*sv(1.,.93,y);
        a=co*(e*(.55+.75*A)+sv(.78,.94,y)*sv(1.,.95,y));h=sv(.4,1.05,y*co+A*.25);a=min(1.,a*1.5);
      }else if(m<8.5){ // rayo: vU.y recorre el rayo
        vec3 V=normalize(cameraPosition-vW);float f=abs(dot(V,normalize(vN))),A=N(vec2(vU.x,y*.5-uT*1.6)+S).r,B=N(vec2(vU.x*2.,y*.9-uT*2.6)-S).g;
        a=sv(.05,.8,f+(A-.5)*.5)*sv(.0,.6,f)*sv(uF*1.3-.25,uF*1.3,A*.6+B*.5)*sv(1.,.25,y+(A-.5)*.5)*(1.+.5*sv(.25,.0,y));h=sv(.35,.95,f*.8+(B-.4)*.6);
      }else if(m<9.5){ // torbellino
        float g=fract(vU.x*2.+y*1.6-uT*1.5+uS),A=N(vec2(vU.x*2.-uT*.5,y*.6-uT*.4)+S).r;a=sv(.55,.95,g+(A-.5)*.6)*sv(0.,.12,y)*sv(1.,.6,y);a+=sv(.6,.8,A)*.25*sv(1.,.4,y);h=sv(.7,1.05,g+(A-.5)*.4);a*=1.-uF;
      }else if(m<10.5){ // onda por el suelo
        vec2 q=vec2(x,y*2.-1.);float l=length(q),g=atan(q.y,q.x+1e-4)*.1592,A=N(vec2(g*3.,l*.3-uT*.2)+S).r,r=uF*.92,w=.05+.2*(1.-uF);
        a=sv(r-w*2.2,r,l+(A-.5)*.12)*sv(r+.05,r,l);h=sv(r-w,r,l);a*=(1.-uF*uF)*(.55+.7*A);a+=sv(r,.0,l)*.22*(1.-uF);
      }else{ // cintas de viento alrededor
        float p=.3+.5*sin(min(1.,y*1.1)*2.6),c=clamp(x/p,-1.,1.),g=asin(c)*.35,A=N(vec2(g*.5,y*.2-uT*.1)+S).r;
        float b=fract(y*2.2+g-uT*.8+(A-.5)*.35);a=sv(.0,.35,b)*sv(.62,.42,b)*sv(1.02,.9,abs(x/p))*sv(1.,.7,y)*sv(0.,.12,y);h=sv(.55,1.,abs(c));a*=.75;
      }
      a=clamp(a,0.,1.)*uK;if(a<.004)discard;vec3 c=mix(mix(c2,c1,sv(0.,.5,h)),c0,sv(.5,1.,h));gl_FragColor=vec4(c*a,mix(a,.85*(1.-exp(-2.5*a)),uAd));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  function forma(tipo) { // geometrías compartidas
    geos ||= (() => {
      const cil = (r0, r1, h, n = 28) => new T3.CylinderGeometry(r1, r0, h, n, 1, true).translate(0, h / 2, 0), arco = new T3.BufferGeometry(), P = [], U = [], N = [], I = [], n = 26, A = 2.5;
      for (let i = 0; i <= n; i++) { const k = i / n, a = -A / 2 + k * A, an = .52 * Math.pow(Math.sin(Math.min(1, k * 1.02) * Math.PI), .6) + .01; for (const j of [0, 1]) { const r = j ? 1 : 1 - an; P.push(Math.cos(a) * r, Math.sin(a) * r, 0); U.push(k, j); N.push(0, 0, 1); } if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
      arco.setAttribute('position', new T3.BufferAttribute(new Float32Array(P), 3)); arco.setAttribute('uv', new T3.BufferAttribute(new Float32Array(U), 2)); arco.setAttribute('normal', new T3.BufferAttribute(new Float32Array(N), 3)); arco.setIndex(I);
      return { plano: new T3.PlaneGeometry(2, 2), muro: cil(1, 1.06, 1), cupula: new T3.IcosahedronGeometry(1, 5), arco, haz: cil(1, 1, 1, 14), giro: cil(.45, 1.15, 1), onda: new T3.PlaneGeometry(2, 2, 10, 10).rotateX(-Math.PI / 2) };
    })(); return DE_CARA.has(tipo) ? geos.plano : geos[tipo];
  }
  function hace() {
    base ||= { uT: RELOJ, n: { value: M3.tRuido() } }; const u = { ...base, uB: { value: 0 }, uAtras: { value: 0 }, uTam: { value: new T3.Vector2(1, 1) }, uM: { value: 0 }, uK: { value: 1 }, uF: { value: 0 }, uS: { value: 0 }, uAd: { value: .8 }, c0: { value: new T3.Vector3() }, c1: { value: new T3.Vector3() }, c2: { value: new T3.Vector3() } };
    const m = new T3.Mesh(forma('muro'), new T3.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = 7; m.u = u; return m;
  }
  // o: c = [núcleo, medio, borde], k fuerza, ad brillo (0 pintura, 1 luz), an y al tamaño de los que miran a la cámara, atras cuánto se hunden detrás del cuerpo
  function saca(tipo, { c, k = 1, ad = .8, an = 1, al = 1, atras = 0, f = 0, en } = {}) {
    const m = libres.pop() || hace(), u = m.u; m.geometry = forma(tipo); m.tipo = tipo; u.uM.value = MODO[tipo]; u.uB.value = DE_CARA.has(tipo) ? 1 : 0; u.uAtras.value = atras; u.uTam.value.set(an, al); u.uK.value = k; u.uF.value = f; u.uS.value = Math.random() * 7; u.uAd.value = ad; if (c) colores(m, c);
    m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.visible = true; (en || M3.mundo).add(m); vivos.add(m); return m;
  }
  const colores = (m, c) => { m.u.c0.value.set(...c[0]); m.u.c1.value.set(...c[1]); m.u.c2.value.set(...c[2]); };
  function deja(m) { if (!vivos.delete(m)) return; m.removeFromParent(); if (libres.length < 48) libres.push(m); else m.material.dispose(); }
  return { saca, deja, colores, MODO, limpia() { for (const m of [...vivos]) if (!m.queda) deja(m); }, get vivos() { return vivos.size; } };
})();
