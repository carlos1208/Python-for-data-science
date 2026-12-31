// Mundo en 3D: terreno, agua, vegetación, luz, cámara y acabado. Recibe el mapa del motor y no decide ninguna regla.
// Ejes del tablero: a = derecha de la pantalla, b = hacia quien mira. La casilla (x,y) está en el punto (x, 0, y).
const RA = Math.SQRT1_2, aAB = (x, z) => [(x - z) * RA, (x + z - 14) * RA], aXZ = (a, b) => [7 + (a + b) * RA, 7 + (b - a) * RA];
const LADO = 19, B0 = -3; // media anchura del suelo pintado y su centro en b
const rn2 = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const ruido = (x, y, s = 1) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (rn2(i, j, s) * (1 - u) + rn2(i + 1, j, s) * u) * (1 - v) + (rn2(i, j + 1, s) * (1 - u) + rn2(i + 1, j + 1, s) * u) * v; };
const fbm = (x, y, s = 1, o = 4) => { let a = .5, r = 0; for (let i = 0; i < o; i++) { r += a * ruido(x, y, s + i); x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; a *= .5; } return r; };
const suave = (a, b, v) => { v = lim((v - a) / (b - a)); return v * v * (3 - 2 * v); };

const GL_RUIDO = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 vo(vec2 p){vec2 i=floor(p),f=fract(p),mr=vec2(0.),mc=vec2(0.);float md=8.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h2(i+g)*.8+.1,r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mc=g;}}
 float b=8.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mc+vec2(x,y),o=h2(i+g)*.8+.1,r=g+o-f;if(dot(mr-r,mr-r)>1e-5)b=min(b,dot(.5*(mr+r),normalize(r-mr)));}
 return vec3(sqrt(md),b,h1(i+mc+3.7));}`;
// Pintor del suelo: se ejecuta una vez por mapa y deja una textura con briznas, piedras, grietas y losas. Alfa = luz propia. «est», el estilo de la región, va fijo en cada versión: así el móvil solo recibe las cuentas de la suya
const GL_SUELO = `precision highp float;varying vec2 vUv;uniform sampler2D tD;uniform vec3 c1,c2,c3,cC,cR,cL;uniform float sem,lado,b0;${GL_RUIDO}
vec2 bri(vec2 p,float e,float lar){p*=e;vec2 i=floor(p),r=vec2(0.,.5);float z=-1.;
 for(int y=-2;y<=0;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y),q=p-c-h2(c+sem);float l=lar*(.6+.6*h1(c+5.)),t=q.y/l;if(t<0.||t>1.)continue;float X=q.x-(h1(c+9.)-.5)*1.1*t*t*l,w=.13*(1.-t*t),k=smoothstep(w,w*.35,abs(X)),pr=h1(c+2.3);if(k>.02&&pr>z){z=pr;r=vec2(max(r.x,k),h1(c+7.7)*.7+t*.3);}}return r;}
vec3 hierba(vec2 p,vec3 c,float f){vec2 a=bri(p,2.6,1.5),b=bri(p+3.1,4.3,1.4),d=bri(p+7.7,6.6,1.3);c=mix(c,c*mix(.72,1.2,a.y),a.x*.55*f);c=mix(c,c*mix(.74,1.26,b.y),b.x*.6*f);return mix(c,c*mix(.8,1.3,d.y),d.x*.55*f);}
void main(){vec4 D=texture2D(tD,vUv);vec2 p=(vUv-.5)*2.*lado;float a=p.x,b=b0-p.y;vec2 w=vec2(7.+(a+b)*.70710678,7.+(b-a)*.70710678);
 float n=fb(p*.3+sem),m=fb(p*1.1+sem*2.),f=fb(p*5.),g=vn(p*26.);float cm=D.g+(m-.5)*.5+(f-.5)*.25,cam=smoothstep(.42,.6,cm),bor=smoothstep(.24,.5,cm)*(1.-cam);
 vec3 c=mix(c1,c2,smoothstep(.32,.66,n));float em=0.;vec3 pc=mix(cC*.8,cC*1.12,f)*(.94+.12*g);vec3 pv=vo(p*2.6);pc=mix(pc,mix(cC*1.05,vec3(dot(cC,vec3(.33))),.35)*(.85+.4*pv.z),smoothstep(.05,.13,pv.y)*step(.66,pv.z)*.8);pc*=1.-.3*step(.66,pv.z)*(1.-smoothstep(.0,.07,pv.y));
 vec2 q=fract(w+.5)-.5,ce=floor(w+.5);float bq=max(abs(q.x),abs(q.y));
 if(est==0||est==1||est==4||est==7){c=mix(c,c3,smoothstep(.5,.8,m)*.42);c=hierba(p,c,1.);
  if(est==1){vec3 v=vo(p*vec2(7.5,5.4)+9.);float ho=step(.62,v.z)*smoothstep(.33,.2,v.x+.12*f)*smoothstep(.4,.62,fb(p*.55+3.)+.12*n);c=mix(c,mix(vec3(.4,.24,.1),vec3(.78,.5,.17),fract(v.z*23.))*(.75+.5*f),ho*.85);}
  if(est==4){float ch=smoothstep(.56,.7,fb(p*.7+31.));c=mix(c,vec3(.17,.17,.1)+.05*f,ch*.72);}
  if(est==7){vec3 v=vo(p*.8+vec2(m,f)*.5);float hi=smoothstep(.035,.0,v.y)*smoothstep(.35,.6,n);c=mix(c,cL,hi*.55);em=hi*.5;vec3 u=vo(p*3.+4.);float pu=smoothstep(.13,.05,u.x)*step(.72,u.z);c=mix(c,mix(cL,vec3(1.,.4,.85),step(.86,u.z)),pu);em=max(em,pu*.8);}
  c=mix(c*(1.-.28*bor),pc,cam);}
 else if(est==2||est==5){float k=est==2?1.:.62;vec2 r=p*k+vec2(fb(p*.5+3.),fb(p*.5+8.))*2.4;float o=sin(r.y*(est==2?17.:11.)+r.x*2.+f*2.);c=mix(c,c3,smoothstep(.5,.75,m)*.5);c*=1.+.055*smoothstep(-.4,.9,o)-.05*smoothstep(.2,-.9,o);c*=.965+.07*g;
  if(est==5){vec3 v=vo(p*1.25+m*.4);float ba=smoothstep(.58,.72,fb(p*.45+13.));c=mix(c,mix(c1*.86,c2,v.z)*(.92+.12*f),ba*.8);c*=1.-.34*ba*smoothstep(.055,.0,v.y);}
  vec3 v=vo(p*7.);c=mix(c,mix(c3,cR,step(.95,v.z)),step(.93,v.z)*smoothstep(.3,.18,v.x)*.7);c=mix(c*(1.-.12*bor),est==5?pc:mix(pc,c,.4),cam*.85);}
 else if(est==3||est==8){vec3 v=vo(p*1.05+vec2(m,f)*.55),u=vo(p*2.7+5.);c=mix(c,c3,smoothstep(.55,.8,m)*.4);c*=.86+.26*v.z;c*=1.-.42*smoothstep(.07,.0,v.y);c*=1.+.16*smoothstep(.04,.12,v.y)*smoothstep(.22,.1,v.y);c*=.9+.2*f;c=mix(c,c*(.8+.4*u.z),.5);c*=1.-.2*smoothstep(.05,.0,u.y);
  if(est==3){float me=step(.9,h1(floor(p*9.)))*smoothstep(.55,.7,n)*smoothstep(.5,.2,length(fract(p*9.)-.5));c=mix(c,cL,me*.8);em=me*.6;}
  else{float z=smoothstep(.5,.72,fb(p*.42+21.)),gr=smoothstep(.06,.0,v.y)*z;c=mix(c,vec3(1.,.36,.06),gr);em=gr;c=mix(c,vec3(.52,.47,.46),smoothstep(.55,.85,fb(p*.8+55.))*.45*(1.-gr));}
  c=mix(c*(1.-.2*bor),pc,cam*.9);em*=1.-cam;}
 else if(est==6){float o=fb(p*vec2(.5,1.3)+4.);c=mix(c1,c2,smoothstep(.3,.6,o));c=mix(c,c3,smoothstep(.55,.75,m)*.7);c*=.96+.06*f;c+=step(.985,h1(floor(p*22.)))*.12;float he=smoothstep(.62,.7,fb(p*.42+31.));vec3 v=vo(p*1.3);vec3 hc=mix(vec3(.62,.84,.95),vec3(.8,.94,1.),v.z*.6+f*.3);hc+=.25*smoothstep(.03,.0,v.y);c=mix(c,hc,he*.75);c=mix(c,pc,cam*.7);}
 else{ // losas, una por casilla
  float r1=h1(ce+sem),r2=h1(ce+7.+sem);c=mix(c1,c2,r1*.8+.1);c=mix(c,c3,smoothstep(.55,.8,m)*.35);c*=.9+.2*f;vec2 l=q*(r2>.5?vec2(1.,-1.):vec2(1.));vec3 v=vo(p*1.5+r1*30.);float gr=smoothstep(.03,.0,v.y)*step(.62,r2)*step(abs(l.x+l.y*.4),.36);c*=1.-.35*gr;
  float ju=smoothstep(.445,.485,bq),lu=smoothstep(.36,.44,bq)*(1.-ju);float dir=clamp((-q.x-q.y)*1.6,-1.,1.);c*=1.+lu*dir*.22;c*=1.-.55*ju;
  if(est==9){float an=abs(length(q)-.27),ru=smoothstep(.028,.0,an)*step(.9,r2);ru=max(ru,smoothstep(.024,.0,min(abs(q.x),abs(q.y)))*step(.9,r2)*step(length(q),.27));c=mix(c,cL,ru*.8);em=ru*.7;float su=ju*smoothstep(.52,.66,fb(p*.35+4.));c=mix(c,cL*.8,su*.55);em=max(em,su*.4);}
  else{float mu=smoothstep(.55,.75,fb(p*.7+9.))*ju;c=mix(c,cC*.5,mu*.6);float al=step(.0,D.a)*0.;c+=al;}
  c=mix(c,mix(c,cC,.35)*(.92+.15*r1),cam*.6*step(float(est),9.5));}
 if(est<9){float ch=mod(ce.x+ce.y,2.);c*=1.+(ch-.5)*.05*D.a;c*=1.-.09*D.a*smoothstep(.45,.5,bq);}
 float hu=smoothstep(-.02,-.2,D.r);c*=1.-.4*hu*(est==8?0.:1.);if(est==2)c=mix(c,c*vec3(.78,.72,.66),smoothstep(.0,-.12,D.r+(m-.5)*.12));
 c*=1.-.62*D.b;gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),em);}`;
const VERT_PLENO = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

const M3 = (() => {
  const C = { d: 30, el: .62, az: 0, zoom: 1, pa: 0, pb: 0, sac: 0, foco: null }, mundo = new T3.Scene(), cam = new T3.PerspectiveCamera(27, 1, 1, 220), actores = new Set();
  let ren, W = 1, H = 1, dpr = 1, margen = [60, 100], cal = 2, P = PALETAS[0], grupo = null, sol, hemi, suelo = null, sinPost = false, reloj = 0, tRuido, rejilla = { value: 0 }, luces = [], mapaAct = null, onda = 0, ahorro = 1;
  const lineal = c => new T3.Color(c), v3 = c => { const k = new T3.Color(c); return new T3.Vector3(k.r, k.g, k.b); }, cuad = () => { const m = new T3.Mesh(new T3.PlaneGeometry(2, 2)); m.frustumCulled = false; const e = new T3.Scene(); e.add(m); return { e, m }; }, Q = cuad(), oc = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pasa = (mat, a) => { Q.m.material = mat; ren.setRenderTarget(a); ren.render(Q.e, oc); };
  // Calidad: 0 baja (sin sombras ni acabado), 1 media, 2 alta. En un teléfono cada escalón pide bastante menos: ahí no se nota, y con lo de un ordenador algunos retiran la gráfica o cierran la aplicación
  const MANO = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 620;
  const CAL = MANO ? [{ px: 1.25, s: 0, post: 0, suelo: 1024, hierba: .2, ms: 0 }, { px: 1.4, s: 1024, post: 1, suelo: 1024, hierba: .35, ms: 2 }, { px: 1.75, s: 1536, post: 1, suelo: 1536, hierba: .55, ms: 2 }] : [{ px: 1, s: 0, post: 0, suelo: 1024, hierba: .22, ms: 0 }, { px: 1.4, s: 1024, post: 1, suelo: 1536, hierba: .55, ms: 2 }, { px: 2, s: 2048, post: 1, suelo: 2048, hierba: 1, ms: 4 }];

  function creaRen(canvas) { ren = new T3.WebGLRenderer({ canvas, antialias: cal === 0, alpha: true, powerPreference: 'high-performance' }); ren.autoClear = false; ren.shadowMap.type = T3.PCFShadowMap; }
  function rehace(canvas) { // el móvil ha tirado lo pintado, o ha retirado la gráfica del todo y hay que empezar en un lienzo nuevo
    if (canvas) { const v = ren; creaRen(canvas); try { v.dispose(); } catch { } } envs.clear(); pmrem = null; ponCalidad(cal);
  }
  function inicia(canvas, calidad) {
    cal = calidad; creaRen(canvas);
    const n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let k = 0; k < 4; k++) { let v = 0, a = .5, f = 8 << (k === 1 ? 1 : 0); for (let o = 0; o < 4; o++) { const X = x / n * f, Y = y / n * f, i = X | 0, j = Y | 0; let u = X - i, w = Y - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const r = (p, q) => rn2(p % f, q % f, 3 + k * 7 + o); v += a * ((r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - w) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * w); a *= .5; f *= 2; } d[(y * n + x) * 4 + k] = v / .9375 * 255; }
    tRuido = new T3.DataTexture(d, n, n); tRuido.wrapS = tRuido.wrapT = T3.RepeatWrapping; tRuido.minFilter = T3.LinearMipmapLinearFilter; tRuido.magFilter = T3.LinearFilter; tRuido.generateMipmaps = true; tRuido.needsUpdate = true;
    sol = new T3.DirectionalLight(0xffffff, 3); hemi = new T3.HemisphereLight(0xffffff, 0x888888, 1); mundo.add(sol, sol.target, hemi); for (let i = 0; i < 2; i++) { const l = new T3.PointLight(0xffffff, 0, 9, 1.6); l.position.set(7, 2, 7); luces.push(l); mundo.add(l); }
    ponCalidad(calidad);
  }
  function ponCalidad(c) { cal = c; const q = CAL[c]; sinPost = !q.post; DETALLE = c ? 2 : 1; ren.shadowMap.enabled = sol.castShadow = !!q.s; if (q.s) { sol.shadow.mapSize.set(q.s, q.s); sol.shadow.bias = -.0012; sol.shadow.normalBias = .03; sol.shadow.radius = 3; if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } } ren.toneMapping = T3.NeutralToneMapping; ren.toneMappingExposure = 1; for (const k in RT) { RT[k].dispose(); delete RT[k]; } if (mapaAct) mapa(...mapaAct); if (W > 1) tamano(W, H, margen); }

  // ---- Terreno ----
  // Función de altura del mapa: hoyos con orilla, lomas detrás, llano delante, lagos en las esquinas y caminos allanados
  function relieve(map, o, sem) {
    const hoyo = (x, y) => map.get(K(x, y)) === 2, R = rng32(sem * 7 + 3), lagos = []; if (!P.dentro && !P.cueva && !P.isla && !P.ruedo) { const n = P.est === 2 ? 3 : R() < .75 ? 1 : 2; for (let i = 0; i < n; i++) { const s = (i + (sem & 1)) % 2 ? 1 : -1, q = i === 2 ? 1 : R() < .5 ? -1 : 1; lagos.push([s * (12.5 + R() * 2.5), q < 0 ? -11 - R() * 3 : 7.5 + R() * 3, P.est === 2 ? 6 + R() * 2 : 3.6 + R() * 1.8]); } }
    const vias = Object.entries(o.salidas || {}).filter(e => e[1]).map(([d]) => d), via = (a, b) => Math.min(...vias.map(d => d === 'norte' ? (b < -9 ? Math.abs(a - Math.sin(b * .4) * .5) : 9) : d === 'sur' ? (b > 9 ? Math.abs(a) : 9) : d === 'oeste' ? (a < -5.5 ? Math.abs(b + .7 - Math.sin(a * .4) * .5) : 9) : (a > 5.5 ? Math.abs(b + .7 + Math.sin(a * .4) * .5) : 9)), 9);
    const alto = (x, z) => {
      const X = Math.round(x), Y = Math.round(z), [a, b] = aAB(x, z); let d = -1;
      if (hoyo(X, Y)) { d = 1; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i || j) && !hoyo(X + i, Y + j)) { const p = Math.max(0, Math.abs(x - X - i) - .5), q = Math.max(0, Math.abs(z - Y - j) - .5); d = Math.min(d, Math.hypot(p, q)); } }
      let h = d > 0 ? -.62 * suave(.01, .3, d + (ruido(x * 5, z * 5, sem) - .5) * .1) : 0;
      const f = Math.max(Math.abs(a) - 7.15, Math.abs(b) - 10.7); if (f <= 0) return h; if (d > 0) return h * (1 - suave(0, .4, f));
      const v = via(a, b), ll = suave(.7, 2.2, v), n = fbm(x * .17, z * .17, sem, 4), n2 = fbm(x * .6, z * .6, sem + 9, 3);
      if (P.isla) { const e = f + (n2 - .5) * 1.6 - (v < 1 ? 5 : 0); return -suave(.35, 1.3, e) * 7 + (n2 - .5) * .12 * suave(0, .5, f); }
      if (P.dentro) return -.02 - suave(.2, 1.2, f - .7) * 3; if (P.ruedo) return h;
      const delante = suave(9.6, 11.4, b), detras = suave(-9, -15, b); h += suave(.2, 5, f) * ((n - .4) * 2.6 * P.lomas * (1 - delante * .85) + detras * 2.1 * P.lomas) * ll + (n2 - .45) * .3 * suave(.1, 1.2, f) * ll; h = Math.max(h, -.05 + (n2 - .5) * .1);
      if (P.cueva) h += suave(.5, 3, f + (n2 - .5) * 1.8) * (3.4 + n * 3) * (1 - delante) * suave(.9, 2.4, v);
      for (const c of o.casas || []) if (Math.max(Math.abs(c[0]) - 7, Math.abs(c[1]) - 10.6) > 0) { const d = Math.hypot(a - c[0], b - c[1]); if (d < c[2] + 2.4) h += ((c.h ??= P.cueva ? .1 : .35 + suave(-9, -15, c[1]) * .9) - h) * suave(c[2] + 2.4, c[2] * .75, d); }
      for (const [la, lb, lr] of lagos) { const q = Math.hypot(a - la, (b - lb) * 1.1) + (n2 - .5) * 2.4; h = h + (-.95 - h) * suave(lr + .9, lr - 1.4, q) * suave(.5, 1.3, f) * suave(.9, 1.8, v); } return h;
    };
    return { alto, via, lagos };
  }
  // Datos que lee el pintor: R altura, G camino, B oclusión de contacto, A tablero
  function datos(map, o, re) {
    const N = 304, px = 2 * LADO / N, cam_ = new Float32Array(N * N), oc_ = new Float32Array(N * N), D = new Uint16Array(N * N * 4), hf = T3.DataUtils.toHalfFloat, i_ = a => (a + LADO) / px - .5, j_ = b => (LADO - (b - B0)) / px - .5;
    const mancha = (F, a, b, r, k, p = 1) => { const x = i_(a), y = j_(b), q = r / px; for (let j = Math.max(0, y - q | 0); j <= Math.min(N - 1, y + q + 1); j++) for (let i = Math.max(0, x - q | 0); i <= Math.min(N - 1, x + q + 1); i++) { const d = Math.hypot(i - x, j - y) / q; if (d < 1) F[j * N + i] = Math.max(F[j * N + i], k * (1 - d * d) ** p); } };
    const traza = (p0, p1) => { const n = Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / .2); for (let i = 0; i <= n; i++) mancha(cam_, p0[0] + (p1[0] - p0[0]) * i / n, p0[1] + (p1[1] - p0[1]) * i / n, 1.05, 1); };
    if (!P.dentro) for (const d in o.salidas || {}) if (o.salidas[d]) { const e = EXITS[d], r = bfs(e, (x, y, k) => !!map.get(k)), m = r.get(K(7, 7)) || [...r.values()].sort((a, b) => dist(a, { x: 7, y: 7 }) - dist(b, { x: 7, y: 7 }))[0], c = m ? [e, ...pathTo(m)] : [e]; const L = c.map(q => aAB(q.x, q.y)).filter((q, i, a) => i % 2 === 0 || i === a.length - 1); const f = { norte: [0, -26], sur: [0, 24], oeste: [-26, -.7], este: [26, -.7] }[d], s = aAB(e.x, e.y); for (let i = 1; i <= 8; i++) { const q = t => { const a = s[0] + (f[0] - s[0]) * t, b = s[1] + (f[1] - s[1]) * t; return d === 'norte' ? [a + Math.sin(b * .4) * .5, b] : d === 'oeste' ? [a, b + Math.sin(a * .4) * .5] : d === 'este' ? [a, b - Math.sin(a * .4) * .5] : [a, b]; }; traza(q((i - 1) / 8), q(i / 8)); } for (let i = 1; i < L.length; i++) traza(L[i - 1], L[i]); }
    for (const ob of o.objs || []) { mancha(cam_, ...aAB(ob.x, ob.y), 2, 1, .6); if (o.plaza) traza(aAB(ob.x, ob.y), [0, 0]); } if (o.plaza) mancha(cam_, 0, 0, o.plaza, 1, .35); for (const c of o.casas || []) if (c[2] > 1) mancha(oc_, c[0], c[1], c[2] * 1.35, .6, .7);
    for (const [k, t] of map) if (t === 1) { const x = Math.floor(k / 200) - 40, y = k % 200 - 40, [a, b] = aAB(x, y); mancha(oc_, a + .06, b + .04, .78, .72); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = (i + .5) * px - LADO, b = B0 + LADO - (j + .5) * px, [x, z] = aXZ(a, b), q = j * N + i, h = re.alto(x, z), X = Math.round(x), Y = Math.round(z); if (P.dentro) { const f = Math.max(Math.abs(a) - 7.1, -b - 10.6); oc_[q] = Math.max(oc_[q], suave(-1.2, .1, f) * .6); } D.set([hf(h), hf(h < -.06 ? 0 : cam_[q]), hf(oc_[q]), hf(inGrid(X, Y) && !(map.get(K(X, Y)) === 2) ? 1 : 0)], q * 4); }
    const t = new T3.DataTexture(D, N, N, T3.RGBAFormat, T3.HalfFloatType); t.minFilter = t.magFilter = T3.LinearFilter; t.needsUpdate = true; return t;
  }
  const uSuelo = { tSuelo: { value: null }, tRuido: { value: null }, uReja: rejilla, uG1: { value: new T3.Vector3() }, uG2: { value: new T3.Vector3() }, uRoca: { value: new T3.Vector3() }, uNube: { value: .3 }, uBrillo: { value: 1 }, uSeco: { value: 0 }, uDentro: { value: 0 } };
  let matSuelo = null;
  function materialSuelo() {
    const m = new T3.MeshStandardMaterial({ roughness: .95 }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uSuelo, { uT: RELOJ }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vNw=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vNw;uniform sampler2D tSuelo,tRuido;uniform float uT,uReja,uNube,uBrillo,uSeco,uDentro;uniform vec3 uG1,uG2,uRoca;`)
        .replace('#include <color_fragment>', `vec2 ab=vec2((vW.x-vW.z)*.70710678,(vW.x+vW.z-14.)*.70710678),uvS=vec2((ab.x+${LADO}.)/${2 * LADO}.,(${LADO}.-(ab.y-(${B0}.)))/${2 * LADO}.);
        vec4 st=texture2D(tSuelo,uvS);vec3 sc=st.rgb*st.rgb;vec4 r1=texture2D(tRuido,ab*.06),r2=texture2D(tRuido,ab*.55);float fue=smoothstep(.455,.495,max(abs(uvS.x-.5),abs(uvS.y-.5)));
        sc=mix(sc,mix(uG1,uG2,r1.r)*(.8+.4*r2.g),fue);sc*=.9+.2*r2.b;float pen=1.-normalize(vNw).y,ro=smoothstep(.2,.42,pen+(r2.r-.5)*.3)*(1.-uSeco);vec4 r3=texture2D(tRuido,vec2(ab.x*.22+ab.y*.16,vW.y*.55));
        sc=mix(sc,uRoca*(.55+.95*r3.g)*(.8+.4*r2.r),ro);float mo=smoothstep(.02,-.16,vW.y);sc*=1.-.35*mo*(1.-ro);
        if(uReja>0.){vec2 q=abs(fract(vW.xz+.5)-.5);float l=smoothstep(.455,.492,max(q.x,q.y)),en=step(abs(ab.x),7.08)*step(abs(ab.y),10.62)*step(-.03,vW.y);sc*=1.-.42*l*en*uReja;}
        float nu=texture2D(tRuido,ab*.017+vec2(uT*.0035,uT*.0016)).r;sc*=1.-uNube*smoothstep(.5,.68,nu);if(uDentro>0.){float fo=max(abs(ab.x)-7.3,max(ab.y-10.7,-ab.y-11.2));sc*=smoothstep(.9,.0,fo)*smoothstep(-2.6,-.1,vW.y);mo*=step(fo,.0);}diffuseColor.rgb=sc;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,mo*.8);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=st.rgb*st.rgb*st.a*(1.-fue)*(1.-ro)*uBrillo*(.8+.2*sin(uT*1.7+ab.x*.7+ab.y));').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=min(gl_FragColor.rgb,vec3(14.));');
    }; return m;
  }
  const EJE = (() => { const l = []; for (let v = -34; v < -7; v += 1) l.push(v); for (let v = -7; v < 21; v += .25) l.push(v); for (let v = 21; v <= 48; v += 1) l.push(v); return l; })(), EJEB = (() => { const l = []; for (let v = -34; v < -6; v += 2) l.push(v); for (let v = -6; v < 20; v += .5) l.push(v); for (let v = 20; v <= 48; v += 2) l.push(v); return l; })();
  function malla(re) {
    const E = cal ? EJE : EJE.filter((v, i) => i % 1 === 0), n = E.length, p = new Float32Array(n * n * 3), no = new Float32Array(n * n * 3), ix = new Uint32Array((n - 1) * (n - 1) * 6), h = new Float32Array(n * n); let q = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = h[j * n + i] = re.alto(E[i], E[j]); p.set([E[i], a, E[j]], (j * n + i) * 3); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(n - 1, j + 1), dx = (h[j * n + b] - h[j * n + a]) / (E[b] - E[a]), dz = (h[d * n + i] - h[c * n + i]) / (E[d] - E[c]), l = Math.hypot(dx, 1, dz); no.set([-dx / l, 1 / l, -dz / l], (j * n + i) * 3); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; ix.set([a, c, b, b, c, d], q); q += 6; }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('normal', new T3.BufferAttribute(no, 3)); g.setIndex(new T3.BufferAttribute(ix, 1)); return g;
  }

  // ---- Líquidos ----
  const uAgua = { tD: { value: null }, tRuido: uSuelo.tRuido, uT: RELOJ, w1: { value: new T3.Vector3() }, w2: { value: new T3.Vector3() }, w3: { value: new T3.Vector3() }, wC: { value: new T3.Vector3() }, tipo: { value: 0 }, uSol: { value: new T3.Vector3() } };
  const matAgua = new T3.ShaderMaterial({ transparent: true, fog: true, uniforms: T3.UniformsUtils.merge([T3.UniformsLib.fog, {}]), vertexShader: '#include <fog_pars_vertex>\nvarying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vec4 mvPosition=viewMatrix*vec4(vW,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nvarying vec3 vW;uniform sampler2D tD,tRuido;uniform float uT;uniform vec3 w1,w2,w3,wC,uSol;uniform int tipo;${GL_RUIDO}
    void main(){vec2 ab=vec2((vW.x-vW.z)*.70710678,(vW.x+vW.z-14.)*.70710678),uv=vec2((ab.x+${LADO}.)/${2 * LADO}.,(${LADO}.-(ab.y-(${B0}.)))/${2 * LADO}.);float al=texture2D(tD,uv).r,fue=smoothstep(.46,.5,max(abs(uv.x-.5),abs(uv.y-.5)));al=mix(al,-.9,fue);
     float pr=clamp((-.13-al)/.6,0.,1.);vec2 p=ab;vec4 a=texture2D(tRuido,p*.11+vec2(uT*.013,uT*.009)),b=texture2D(tRuido,p*.17-vec2(uT*.011,-uT*.014));float n=a.r*.5+b.g*.5;vec3 V=normalize(cameraPosition-vW);vec3 c;float A=1.;
     if(tipo==1){float f=fb(p*.9+vec2(uT*.09,uT*.05)+a.rg*1.4),k=smoothstep(.34,.62,f+(1.-pr)*.22);vec3 v=vo(p*.75+a.rg*.9+uT*.03);float gr=smoothstep(.2,.0,v.y);k=clamp(k*.55+gr*.75,0.,1.);c=mix(w3*.35,w2,k);c=mix(c,w1,smoothstep(.62,1.,k));c*=.55+2.1*k*k;c+=w1*1.4*smoothstep(.2,.0,pr);}
     else if(tipo==2){c=mix(w3*.6,w2*.75,smoothstep(.45,.75,fb(p*.18+a.rg*.5+uT*.01)));c+=w1*.35*smoothstep(.55,.85,fb(p*.35-uT*.015+7.));for(int i=0;i<3;i++){float e=5.+float(i)*4.;vec2 g=p*e*.35+V.xz*float(i)*3.;vec2 id=floor(g);float s=h1(id+float(i)*17.);c+=step(.93,s)*smoothstep(.22,.0,length(fract(g)-.5))*(.6+.4*sin(uT*2.+s*90.))*vec3(.8,.9,1.2)*1.6;}c+=w1*1.1*smoothstep(.14,.0,pr)*(.7+.3*sin(uT*1.4+ab.x));}
     else if(tipo==4){vec3 v=vo(p*.9);c=mix(w2,w1,.35+.5*a.r);c+=.3*smoothstep(.035,.0,v.y);c=mix(c,w3,smoothstep(.55,.75,b.r)*.35);vec3 N=normalize(vec3((a.g-.5)*.16,1.,(b.g-.5)*.16));c+=pow(max(dot(N,normalize(uSol+V)),0.),90.)*1.3;c=mix(c,vec3(1.),smoothstep(.14,.0,pr)*.7);}
     else{vec3 N=normalize(vec3((a.r+a.b-b.r-b.b)*.55,1.,(a.g+b.b-a.a-b.a)*.55));c=mix(w1,w2,smoothstep(.0,.42,pr));c=mix(c,w3,smoothstep(.42,1.,pr));float ca=pow(1.-abs(a.b-b.a)*3.2<0.?0.:1.-abs(a.b-b.a)*3.2,7.);c+=w1*ca*.3*(1.-pr*.6);float fr=pow(1.-clamp(dot(N,V),0.,1.),3.);c=mix(c,wC,fr*.55+.06);c+=pow(max(dot(N,normalize(uSol+V)),0.),tipo==3?60.:160.)*(tipo==3?.5:2.2);
      float on=sin(pr*30.-uT*1.5+n*9.)*.5+.5,es=smoothstep(.15,.03,pr+(n-.5)*.2)+smoothstep(.75,.98,on)*smoothstep(.42,.1,pr)*smoothstep(.42,.6,n)*.75;c=mix(c,vec3(tipo==3?.7:1.),clamp(es,0.,1.)*(tipo==3?.35:.88));A=mix(.66,.95,smoothstep(0.,.5,pr));A=max(A,es);
      if(tipo==3){vec2 g=p*1.7;vec2 id=floor(g);float s=h1(id),t=fract(uT*.25+s);float r=length(fract(g)-.5-(h2(id)-.5)*.5);c=mix(c,w1*1.1,step(.8,s)*smoothstep(.03,.0,abs(r-t*.18))*(1.-t));}}
     gl_FragColor=vec4(c,A);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
  Object.assign(matAgua.uniforms, uAgua);

  // ---- Vegetación y piezas: todo instanciado ----
  const matHoja = material({ hoja: 1, cima: 1, rim: .35 }), matHierba = material({ hoja: 1, brizna: 1, std: { side: T3.DoubleSide } }); matHierba.userData.u.uRimK.value = 0;
  let lotes = null; const cachePieza = new Map(), piezaDe = (n, v, clave) => { const k = clave + n + v + DETALLE; let g = cachePieza.get(k); if (!g) { const R = rng32(n.length * 131 + n.charCodeAt(0) * 7 + v * 977 + 5); for (let i = 0; i < 4; i++) R(); cachePieza.set(k, g = PIEZAS[n](R, P)); g.computeBoundingSphere(); g.computeBoundingBox(); } return g; };
  const pon3 = (g, x, y, z, ry = 0, s = 1, o = {}) => { let l = lotes.get(g); if (!l) lotes.set(g, l = []); l.push([x, y, z, ry, s, o]); return l[l.length - 1]; };
  function vuelca(raiz) { // convierte los lotes en mallas instanciadas; cada copia lleva su transparencia y su tinte
    const M = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(), fund = [], C_ = V(0, 0, 0); criba.lotes = []; criba.de = null; for (const [g, L] of lotes) { const o = L[0][5], ng = new T3.BufferGeometry(); for (const k in g.attributes) ng.setAttribute(k, g.attributes[k]); if (g.index) ng.setIndex(g.index); ng.boundingSphere = g.boundingSphere; const m = new T3.InstancedMesh(ng, o.mat || matHoja, L.length), f = new T3.InstancedBufferAttribute(new Float32Array(L.length * 4), 4); ng.setAttribute('aIns', f); const lo = { m, f, F: null, b: new Float32Array(L.length * 4), sl: new Int32Array(L.length).fill(-1), M: null }, es = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); ng.boundingSphere = es; L.forEach(([x, y, z, ry, s, o], i) => { const S = Array.isArray(s) ? s : [s, s, s]; M.compose(V(x, y, z), q.setFromEuler(e.set(o.rx || 0, ry, o.rz || 0)), V(...S)); m.setMatrixAt(i, M); C_.copy(es.center).applyMatrix4(M); lo.b.set([C_.x, C_.y, C_.z, es.radius * Math.max(...S)], i * 4); const t = o.t || [1, 1, 1]; f.setXYZW(i, t[0], t[1], t[2], 1); if (o.fund) fund.push({ l: lo, i, x, z, a: 1, h: (g.boundingBox ? g.boundingBox.max.y : 1) * S[1], r: (g.boundingBox ? (g.boundingBox.max.x - g.boundingBox.min.x) / 2 : .5) * S[0] }); }); m.castShadow = !o.sinSombra; m.receiveShadow = true; m.frustumCulled = false; if (o.orden) m.renderOrder = o.orden; lo.M = m.instanceMatrix.array.slice(); lo.F = f.array.slice(); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); f.setUsage(T3.DynamicDrawUsage); criba.lotes.push(lo); raiz.add(m);
      if (TRAZO.g.value && !o.sinSombra && !o.mat && L.some((_, i) => lo.b[i * 4 + 3] > .3)) { const a = rasgo(g).attributes, tg = new T3.BufferGeometry(); for (const k of ['position', 'aCol', 'aTr']) tg.setAttribute(k, a[k]); if (g.index) tg.setIndex(g.index); tg.setAttribute('aIns', f); tg.boundingSphere = es; const t = lo.t = new T3.InstancedMesh(tg, matTrazoCampo(), 0); t.instanceMatrix = m.instanceMatrix; t.frustumCulled = false; raiz.add(t); } } lotes = null; return fund;
  }
  function mata(R, n, alto) { // un manojo de briznas; el color de punta y raíz sale de la paleta
    const P_ = [], N = [], C_ = [], [c0, c1] = [rgbDe(P.hierba[2]), rgbDe(P.hierba[3])]; for (let i = 0; i < n; i++) { const a = R() * 6.283, r = R() * .13, x = Math.cos(a) * r, z = Math.sin(a) * r, h = alto * (.6 + R() * .6), w = .024 + R() * .014, d = R() * 6.283, lx = Math.cos(a) * h * .45 * R(), lz = Math.sin(a) * h * .45 * R(), dx = Math.cos(d) * w, dz = Math.sin(d) * w, m = [x + lx * .35, h * .55, z + lz * .35], k = .85 + R() * .3; const v = [[x - dx, 0, z - dz, 0], [x + dx, 0, z + dz, 0], [m[0] - dx * .75, m[1], m[2] - dz * .75, .55], [m[0] + dx * .75, m[1], m[2] + dz * .75, .55], [x + lx, h, z + lz, 1]]; for (const f of [0, 1, 2, 2, 1, 3, 2, 3, 4]) { P_.push(...v[f].slice(0, 3)); N.push(0, 1, 0); C_.push(...mez3(c0, c1, v[f][3]).map(q => Math.min(255, q * k)), 4); } } return deListas(P_, N, C_);
  }
  function puebla(map, o, re, sem, raiz) {
    const R = rng32(sem * 31 + 17), q = CAL[cal], clave = P.est + '-' + (P.ruedo ? 'arena' : o.region ?? 0) + '-', ocup = new Set((o.objs || []).map(b => b.x + ',' + b.y)); lotes = new Map(); const luzS = [];
    // obstáculos del tablero
    let ni = 0; const obst = o.obst || P.obst; for (const [k, t] of map) if (t === 1) { const x = Math.floor(k / 200) - 40, y = k % 200 - 40; if (ocup.has(x + ',' + y)) continue; const n = obst[(x * 7 + y * 13 + sem & 1023) % obst.length], s = .92 + R() * .16; pon3(piezaDe(n, ni++ % 3, clave), x + (R() - .5) * .08, -.01, y + (R() - .5) * .08, /ruina|obelisco|pilar|barriles|cajas|carreta|columna|muro/.test(n) ? .785 + (R() * 4 | 0) * 1.5708 + (R() - .5) * .3 : R() * 6.28, s, { fund: 1 }); }
    if (P.ruedo) montaColiseo({ pon3, piezaDe, clave, cal, fuego }, R, o); else if (P.dentro) sala(R, re, o); else {
      // alrededores: árboles altos detrás y a los lados, piezas bajas delante
      for (let b = -23; b < 17; b += 1.55) for (let a = -20; a < 20; a += 1.55) { const A = a + (R() - .5) * 1.3, B = b + (R() - .5) * 1.3, f = Math.max(Math.abs(A) - 7.1, Math.abs(B) - 10.7), dado = R(); if (f < .75 || re.via(A, B) < 1.25) continue; if ((o.casas || []).some(c => Math.hypot(A - c[0], B - c[1]) < c[2])) continue; const [x, z] = aXZ(A, B), h = re.alto(x, z); if (h < -.12 || P.isla && h < -.5) continue; const alto = B < 5.5 && (f > 1.5 || B < -11.5) && P.fuera.length, den = B > 10 ? .3 : alto ? .56 : .5; if (dado > den) continue; const L = alto && R() < .8 ? P.fuera : P.bajo; if (!L.length) continue; const n = L[R() * L.length | 0], s = (L === P.fuera ? .82 + R() * .5 : .8 + R() * .5) * (B > 8 ? .8 : 1); const c = .92 + R() * .16; pon3(piezaDe(n, R() * 3 | 0, clave), x, h - .06, z, R() * 6.28, s, { fund: Math.abs(A) < 10 || B > 0, t: [c, c, c] }); }
      if (P.isla) for (let i = 0; i < 26; i++) { const s = R() < .5 ? -1 : 1, a = s * (10 + R() * 9), b = -18 + R() * 24, [x, z] = aXZ(a, b); pon3(piezaDe(R() < .6 ? 'penasco' : 'flotante', i % 3, clave), x, -3.2 + R() * 3.4 + (b < -9 ? 1.4 : 0), z, R() * 6, .5 + R() * 1.1, { rx: R(), rz: R() }); }
    }
    if (P.agua2) for (let i = 0; i < P.agua2[1]; i++) { const c = CELLS[R() * CELLS.length | 0]; if (map.get(K(c.x, c.y)) !== 2) continue; pon3(piezaDe(P.agua2[0], i % 3, clave), c.x + (R() - .5) * .5, -.125, c.y + (R() - .5) * .5, R() * 6, .8 + R() * .5, { sinSombra: 1 }); }
    { const o0 = P.ruedo ? ['guijarro'] : P.est === 4 || P.est === 0 || P.est === 1 ? ['guijarro', 'brote', 'guijarro', 'juncos'] : P.est === 7 ? ['setita', 'brote', 'guijarro'] : P.est === 9 || P.est === 10 ? [] : P.est === 6 ? ['guijarro'] : ['guijarro', 'guijarro', 'brote']; if (o0.length) for (const c of CELLS) if (map.get(K(c.x, c.y)) === 2) for (const d of DIRS) { const x = c.x + d[0], y = c.y + d[1]; if (map.get(K(x, y)) === 2) continue; for (let i = 0; i < 5; i++) { const n = o0[R() * o0.length | 0], t = (R() - .5) * 1.05, k = .47 + R() * .1; pon3(piezaDe(n, i % 3, clave), c.x + d[0] * k + d[1] * t, -.03, c.y + d[1] * k + d[0] * t, R() * 6.28, n === 'juncos' ? .42 + R() * .2 : n === 'guijarro' ? 1.3 + R() * 1.5 : .9 + R() * .5, { sinSombra: cal < 2 }); } } }
    // detalles del suelo
    const libre = (x, z, m) => { const X = Math.round(x), Y = Math.round(z); return !(map.get(K(X, Y)) === 2) && re.alto(x, z) > -.05 && (m || map.get(K(X, Y)) !== 1); };
    for (const [n, c] of P.suelo) for (let i = 0; i < c * (cal ? 1 : .4); i++) { const a = (R() - .5) * 28, b = -13 + R() * 27, [x, z] = aXZ(a, b); if (!libre(x, z) || camino(a, b) > .5 && n !== 'guijarro') continue; const h = re.alto(x, z); if (h > 2.5) continue; pon3(piezaDe(n, i % 4, clave), x, h, z, R() * 6.28, .75 + R() * .6, { sinSombra: cal < 2 }); }
    const [den, alt] = P.hierba; if (den) { const g = [0, 1, 2].map(i => mata(rng32(i * 7 + 1), cal === 2 && !MANO ? 9 : 6, alt)); for (const m of g) m.computeBoundingSphere(); const n = 13000 * den * q.hierba; for (let i = 0; i < n; i++) { const a = (R() - .5) * 34, b = -17 + R() * 31, en = Math.abs(a) < 7.1 && Math.abs(b) < 10.7, d = ruido(a * .45 + 9, b * .45, sem); if (en ? R() > .1 + suave(.5, .75, d) * .75 : R() > .35 + d * .7) continue; const [x, z] = aXZ(a, b); if (!libre(x, z, 1) || camino(a, b) > .32) continue; const h = re.alto(x, z); if (h > 3.4) continue; const c = .84 + ruido(a * .3, b * .3, sem + 4) * .34, e = en ? .5 + R() * .3 : .8 + R() * .6; pon3(g[i % 3], x, h - .01, z, R() * 6.28, e, { mat: matHierba, sinSombra: 1, t: [c * (.94 + R() * .12), c, c * .95] }); } }
    for (const ob of o.objs || []) if (/portal|mazmorra/.test(ob.k)) portal(ob.x, ob.y, raiz, ob.k === 'mazmorra');
    for (const [a, b, , n, s, ry, t] of o.casas || []) { const [x, z] = aXZ(a, b), g = casa(n, t); pon3(g, x, re.alto(x, z) - .04, z, .785 + ry, s, { fund: b > -8 }); if (n === 'post_lantern') fuego.push([x, z, 1.4, '#ffc870']); }
    return vuelca(raiz);
  }
  const casas = new Map(), casa = (n, t) => { const k = n + JSON.stringify(t || 0); if (!casas.has(k)) { const g = mod(n, t); g.computeBoundingSphere(); g.computeBoundingBox(); casas.set(k, g); } return casas.get(k); };
  let camPix = null; function camino(a, b) { const [N, px, F] = camPix, i = (a + LADO) / px | 0, j = (LADO - (b - B0)) / px | 0; return i < 0 || j < 0 || i >= N || j >= N ? 0 : F[j * N + i]; }
  // Portales: arco de piedra con un remolino de luz
  const matPortal = new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, uniforms: { uT: RELOJ, c1: { value: new T3.Vector3() }, c2: { value: new T3.Vector3() } }, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 q;uniform float uT;uniform vec3 c1,c2;${GL_RUIDO}void main(){float l=length(q),a=atan(q.y,q.x);float e=fb(vec2(a*1.6+l*5.-uT*1.1,l*4.+uT*.5))*.6+fb(vec2(-a*2.+l*7.-uT*1.6,l*3.))*.6;vec3 c=mix(c2,c1,smoothstep(.3,.85,e+(1.-l)*.25));c+=vec3(1.)*pow(max(0.,1.-l*1.15),3.)*1.3;c*=1.25+.6*e;float s=step(.965,h1(floor(vec2(a*9.,l*11.-uT*2.))));gl_FragColor=vec4(c+s*c1*2.,smoothstep(1.,.9,l)*.94);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  function portal(x, y, raiz, malo) {
    const [a, b] = aAB(x, y), [px, pz] = aXZ(a, b - 1.45), t = { 227: P.piedra }, L = P.luz || '#7fe8ff'; pon3(casa('arch', t), px, -.05, pz, .785, .64, {}); const m = new T3.Mesh(new T3.CircleGeometry(1, 40).scale(.92, 1.12, 1), matPortal); m.position.set(px, 1.12, pz); m.rotation.y = .785; m.userData.propia = 1; m.renderOrder = 3; raiz.add(m);
    matPortal.uniforms.c1.value.copy(v3(malo ? '#ff5a8a' : claro(L, .1))); matPortal.uniforms.c2.value.copy(v3(malo ? '#5a1048' : mezcla(L, '#2a3fd0', .7))); fuego.push([px + .3, pz + .3, 1.1, malo ? '#ff4f8a' : L]);
  }
  // Interior de mazmorra: muros al fondo y a los lados, antorchas, estandartes y pilares
  function sala(R, re, o) {
    const t = { 192: P.roca, 193: P.piedra }, ban = { ...t, 211: oscuro(P.sol[0], .1) }, M = n => casa(n, t), s = .62, an = 4 * s, y = -.02, pl = (n, a, b, ry, k = s, tt, dy = 0) => { const [x, z] = aXZ(a, b); pon3(tt ? casa(n, tt) : M(n), x, y + dy, z, ry, k, {}); };
    const tipos = ['wall', 'wall', 'wall_cracked', 'wall_arched', 'wall', 'wall_broken']; const nF = 6; for (let i = 0; i < nF; i++) { const a = -7.44 + an / 2 + i * an; pl(i === 2 || i === 3 ? 'wall' : tipos[R() * tipos.length | 0], a, -11.2, .785); if (i % 2 === 0) { pl('torch_lit', a + an / 2, -10.72, .785, .62, 0, 1.3); fuego.push([...aXZ(a + an / 2, -10.6), 1.95, P.luz || '#ffb04a', 1]); } else if (i !== 3) pl('banner_red', a, -10.86, .785, .56, { ...t, 211: P.luz ? mezcla(P.luz, '#5a2a4a', .5) : '#a8324a' }); }
    for (const sg of [1, -1]) for (let i = 0; i < 6; i++) { const b = -11.2 + an / 2 + i * an; if (b > 2.5) { pl('barrier', sg * 7.62, b, .785 + 1.5708, s * .9); continue; } pl(tipos[R() * tipos.length | 0], sg * 7.62, b, .785 + sg * 1.5708); if (i % 2) { pl('torch_lit', sg * 7.14, b, .785 - sg * 1.5708, .62, 0, 1.3); fuego.push([...aXZ(sg * 7.02, b), 1.95, P.luz || '#ffb04a', 1]); } }
    for (const [a, b] of [[-7.5, -11.1], [7.5, -11.1], [-7.6, 3.6], [7.6, 3.6]]) pl('pillar_decorated', a, b, .785, s);
    for (let i = 0; i < 3; i++) { pl('coin_stack_large', -6.2 + R() * 3, -10.1, R() * 6, .3); } pl('chest_gold', 5.6, -10, .785, .45); o.trono && pl('sword_shield_gold', 0, -10.75, .785, .7);
  }
  let fuego = [];

  // ---- Montar un mapa ----
  function mapa(map, o = {}) { // o: {region, dentro, arena, salidas, objs, casas, semilla, obst, gente}
    mapaAct = [map, o]; const r = o.region || 0, sem = o.semilla || 1; P = o.arena ? paletaArena() : o.dentro ? paletaMazmorra(r) : PALETAS[r]; if (grupo) { mundo.remove(grupo); grupo.traverse(m => { if (m.isInstancedMesh) { m.geometry.dispose(); m.dispose(); } else if (m.geometry && m.userData.propia) m.geometry.dispose(); }); } grupo = new T3.Group(); mundo.add(grupo); fuego = [];
    const re = relieve(map, o, sem), td = datos(map, o, re); if (uAgua.tD.value) uAgua.tD.value.dispose(); uAgua.tD.value = td; { const N = td.image.width, F = new Float32Array(N * N), fh = T3.DataUtils.fromHalfFloat; for (let i = 0; i < N * N; i++) F[i] = fh(td.image.data[i * 4 + 1]); camPix = [N, 2 * LADO / N, F]; }
    uSuelo.tRuido.value = tRuido; pinta_(td, sem); const g = v3(P.g[0]), g2 = v3(P.g[1]); uSuelo.uG1.value.copy(g); uSuelo.uG2.value.copy(g2); uSuelo.uRoca.value.copy(v3(P.roca)); uSuelo.uNube.value = P.dentro || P.cueva ? 0 : P.isla ? .2 : .26; uSuelo.uBrillo.value = P.est === 8 ? 2.6 : 1.7; uSuelo.uDentro.value = P.dentro ? 1 : 0; uSuelo.uSeco.value = P.est === 6 ? .35 : P.est === 5 || P.est === 2 ? .45 : 0;
    matSuelo ||= materialSuelo(); const ms = new T3.Mesh(malla(re), matSuelo); ms.receiveShadow = true; ms.castShadow = !!cal; ms.frustumCulled = false; ms.userData.propia = 1; grupo.add(ms);
    // el líquido va en trozos pequeños: con dos triángulos enormes, según la cámara, uno se dibujaba por encima del suelo y tapaba media pantalla
    if (!P.dentro && !P.ruedo || CELLS.some(c => map.get(K(c.x, c.y)) === 2)) { const [an, la] = P.dentro ? [14, 21] : [90, 90], w = new T3.Mesh(new T3.PlaneGeometry(an, la, an / 3 | 0, la / 3 | 0).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), matAgua); w.position.set(7, P.isla ? -1.1 : -.13, 7); if (P.isla) { w.scale.setScalar(2); } w.userData.propia = 1; w.renderOrder = 1; grupo.add(w); }
    for (const [k, i] of [['w1', 0], ['w2', 1], ['w3', 2]]) uAgua[k].value.copy(v3(P.agua[i])); uAgua.wC.value.copy(v3(P.cielo[0])); uAgua.tipo.value = P.liq;
    matHoja.userData.u.uRim.value.set(P.rim); CIMA.value.set(P.cima[0]); CIMAK.value = P.cima[1]; VIENTO.value = P.est === 6 || P.est === 5 ? 1.5 : 1;
    estado.fund = puebla(map, o, re, sem, grupo); estado.alto = re.alto; estado.fuego = fuego; estado.P = P;
    // luz y aire
    sol.color.set(P.sol[0]); sol.intensity = P.sol[1]; const [, , az, el] = P.sol, sd = V(...(([x, z]) => [x - 7, 0, z - 7])(aXZ(Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el) * .35))).setY(Math.sin(el)).normalize(); sol.position.copy(sd).multiplyScalar(34).add(V(7, 0, 6)); sol.target.position.set(6.4, 0, 6.4); uAgua.uSol.value.copy(sd); const sc = sol.shadow.camera; Object.assign(sc, { left: -15, right: 15, top: 15, bottom: -15, near: 4, far: 62 }); sc.updateProjectionMatrix();
    hemi.color.set(P.cielo[0]); hemi.groundColor.set(P.cielo[1]); hemi.intensity = P.cielo[2]; mundo.fog = new T3.Fog(P.niebla[0], 1, 2); mundo.background = new T3.Color(P.niebla[0]); ambiente(sd); const t = P.tono; if (comp) { comp.uniforms.uSat.value = t[0]; comp.uniforms.uCon.value = t[1]; comp.uniforms.uLuz.value.copy(v3(t[2])); comp.uniforms.uSom.value.copy(v3(t[3])); }
    aire(); hogueras(grupo); tamano(W, H, margen); return re;
  }
  // El suelo se pinta en baldosas de 256: de una sola vez eran cuatro millones de píxeles seguidos, y hay móviles que con un encargo así de largo dan la gráfica por colgada
  let rtS = null, trozos = null; const BALDOSA = 256, uPintor = { tD: { value: null }, sem: { value: 1 }, lado: { value: LADO }, b0: { value: B0 } }, pintores = new Map(); for (const k of ['c1', 'c2', 'c3', 'cC', 'cR', 'cL']) uPintor[k] = { value: new T3.Vector3() };
  function pintor(est) { let m = pintores.get(est); if (!m) { if (pintores.size > 3) { const [k, v] = pintores.entries().next().value; v.dispose(); pintores.delete(k); } pintores.set(est, m = new T3.ShaderMaterial({ defines: { est }, vertexShader: VERT_PLENO, fragmentShader: GL_SUELO, depthTest: false, depthWrite: false })); m.uniforms = uPintor; } return m; }
  function pinta_(td, sem) { // deja el encargo hecho; lo pintan «listo», con el telón echado, o los siguientes cuadros
    const n = CAL[cal].suelo; if (!rtS || rtS.width !== n) { if (rtS) rtS.dispose(); rtS = new T3.WebGLRenderTarget(n, n, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter, depthBuffer: false }); rtS.texture.anisotropy = 8; }
    const u = uPintor; u.tD.value = td; u.c1.value.copy(v3(P.g[0])); u.c2.value.copy(v3(P.g[1])); u.c3.value.copy(v3(P.g[2])); u.cC.value.copy(v3(P.camino)); u.cR.value.copy(v3(P.roca)); u.cL.value.copy(v3(P.luz || '#7fffe0')); u.sem.value = sem % 53; uSuelo.tSuelo.value = rtS.texture;
    trozos = []; for (let y = 0; y < n; y += BALDOSA) for (let x = 0; x < n; x += BALDOSA) trozos.push([x, y, Math.hypot(x + BALDOSA / 2 - n / 2, y + BALDOSA / 2 - n / 2)]); trozos.sort((a, b) => b[2] - a[2]); // se sacan por el final: primero el centro, que es donde se mira
  }
  function pintaTrozos(k) { const m = pintor(P.est), t = rtS.texture; rtS.scissorTest = true; while (trozos.length && k--) { const [x, y] = trozos.pop(); rtS.scissor.set(x, y, BALDOSA, BALDOSA); t.generateMipmaps = !k || !trozos.length; pasa(m, rtS); } t.generateMipmaps = true; rtS.scissorTest = false; ren.setRenderTarget(null); if (!trozos.length) trozos = null; }
  async function alDia(tope = 1500) { // espera a que la gráfica acabe lo que tiene encargado
    const gl = ren.getContext(), s = !gl.isContextLost() && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); gl.flush(); do await pausa(4); while (s && !gl.isContextLost() && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t0 < tope); if (s) gl.deleteSync(s);
  }
  let prepara = 0; async function listo() { // con el telón echado: lo pesado de un mapa nuevo, poco a poco. Mientras tanto el bucle no dibuja
    const id = ++nListo; prepara = 1; try {
      while (trozos && id === nListo) { if (document.hidden || ren.getContext().isContextLost()) return; pintaTrozos(MANO ? 3 : 8); await alDia(); } if (id !== nListo || document.hidden) return;
      if (!sinPost) lienzos(); ren.setRenderTarget(sinPost ? null : RT.m); const c = ren.getContext().getExtension('KHR_parallel_shader_compile') ? ren.compileAsync(mundo, cam) : ren.compile(mundo, cam); ren.setRenderTarget(null); await Promise.race([c, pausa(8000)]); await alDia();
    } catch (e) { anota(e, 'la preparación del mapa'); } finally { if (id === nListo) prepara = 0; }
  }
  let nListo = 0;
  // Reflejos suaves del cielo, generados aquí mismo
  const envs = new Map(); let pmrem = null;
  function ambiente(sd) {
    if (!cal) { mundo.environment = null; hemi.intensity *= 1.45; return; } const k = P.cielo[0] + P.cielo[1] + P.sol[0]; if (!envs.has(k)) { const e = new T3.Scene(); e.add(new T3.Mesh(new T3.SphereGeometry(6, 24, 12), new T3.ShaderMaterial({ side: T3.BackSide, uniforms: { a: { value: v3(P.cielo[0]) }, b: { value: v3(P.cielo[1]) }, s: { value: v3(P.sol[0]) }, d: { value: sd } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b,s,d;void main(){vec3 n=normalize(p);vec3 c=mix(b*.55,a*1.1,smoothstep(-.25,.45,n.y));c+=s*5.*smoothstep(.93,1.,dot(n,d));gl_FragColor=vec4(c,1.);}' }))); pmrem ||= new T3.PMREMGenerator(ren); envs.set(k, pmrem.fromScene(e, .05, .1, 100, { size: MANO ? 64 : 256 })); for (const m of e.children) { m.geometry.dispose(); m.material.dispose(); } if (envs.size > 3) { const v = envs.keys().next().value; envs.get(v).dispose(); envs.delete(v); } }
    mundo.environment = envs.get(k).texture; mundo.environmentIntensity = P.amb ?? .32;
  }
  // ---- Partículas del aire: todo el movimiento va en la tarjeta gráfica ----
  const AIRE = { polen: ['#fff6c0', 170, .055, 0], luciernagas: ['#d8ff7a', 110, .1, 1], brisa: ['#ffffff', 90, .05, 0], polvo: ['#ffdca8', 150, .05, 0], bruma: ['#c8ffd0', 80, .09, 1], arena: ['#ffe2a8', 260, .05, 2], nieve: ['#ffffff', 520, .085, 3], esporas: ['#9affe8', 240, .1, 1], ascuas: ['#ff9a3a', 240, .085, 4], vacio: ['#a8d8ff', 200, .085, 4] };
  const matAire = new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, uniforms: { uT: RELOJ, c: { value: new T3.Vector3() }, tam: { value: .1 }, modo: { value: 0 }, esc: { value: 600 }, f: { value: 1 } },
    vertexShader: `attribute vec4 aS;uniform float uT,tam,esc;uniform int modo;varying float vA;void main(){vec3 p=position;float t=uT*(.5+aS.x*.6)+aS.y*40.;float v=1.;
      if(modo==3){p.y=mod(p.y-t*.9,9.);p.x+=sin(t*.8+aS.z*6.)*.5+t*.12-floor(t*.12);}else if(modo==4){p.y=mod(p.y+t*.55,7.);p.x+=sin(t*1.3+aS.z*9.)*.4;v=1.-p.y/7.;}else if(modo==2){float d=mod(t*2.2+p.x,34.)-17.;p.x=7.+d;p.y=.15+p.y*.35+sin(t+aS.z*9.)*.15;v=smoothstep(17.,12.,abs(d));}
      else{p+=vec3(sin(t*.6+aS.y*6.),sin(t*.45+aS.z*9.)*.5,cos(t*.5+aS.w*7.))*.8;p.y=abs(p.y*.55)+.15;}
      float br=.5+.5*sin(t*1.8+aS.w*20.);vA=v*(modo==1?br*br:modo==0?.45+.35*sin(t+aS.w*9.):.85);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=esc*tam*(.6+aS.z)/-m.z;}`,
    fragmentShader: `uniform vec3 c;uniform float f;uniform int modo;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=modo==1||modo==4?exp(-d*d*5.)+smoothstep(.35,.0,d):smoothstep(1.,.3,d);if(d>1.)discard;gl_FragColor=vec4(c*f,a*vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  function aire() { const [c, n, t, m] = AIRE[P.aire] || AIRE.polen, k = Math.round(n * (cal ? 1 : .4)), p = new Float32Array(k * 3), s = new Float32Array(k * 4); for (let i = 0; i < k; i++) { const [x, z] = aXZ((Math.random() - .5) * 26, -14 + Math.random() * 25); p.set([x, Math.random() * (m > 2 ? 9 : 4.5), z], i * 3); s.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('aS', new T3.BufferAttribute(s, 4)); matAire.uniforms.c.value.copy(v3(c)); matAire.uniforms.tam.value = t; matAire.uniforms.modo.value = m; matAire.uniforms.f.value = m === 1 || m === 4 ? 2.2 : 1; matAire.blending = m === 3 || m === 2 ? T3.NormalBlending : T3.AdditiveBlending; const o = new T3.Points(g, matAire); o.frustumCulled = false; o.renderOrder = 6; o.userData.propia = 1; grupo.add(o); }

  // Llamas y halos: [x, z, alto, color, llama]
  const matFuego = new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, uniforms: { uT: RELOJ, esc: matAire.uniforms.esc }, vertexShader: 'attribute vec4 aC;attribute vec2 aM;uniform float uT,esc;varying vec4 vC;varying vec2 vM;void main(){vC=aC;vM=aM;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=esc*aM.x*(1.+.05*sin(uT*9.+position.x*7.))/-m.z;}',
    fragmentShader: `varying vec4 vC;varying vec2 vM;uniform float uT;${GL_RUIDO}void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float a;vec3 c=vC.rgb;if(vM.y<.5){float l=length(p);a=pow(max(0.,1.-l),2.2)*vC.a;}else{float n=vn(vec2(p.x*2.2,p.y*1.6-uT*3.2+vC.a*30.))*.75+vn(vec2(p.x*5.,p.y*3.5-uT*5.5))*.3;float w=.42*(1.-smoothstep(-.6,.95,p.y))*smoothstep(-1.,-.55,p.y)+.02;a=smoothstep(w,w*.25,abs(p.x+(n-.5)*.5*(p.y+1.)*.6))*smoothstep(1.,.2,p.y+n*.6);c=mix(c*1.7,vec3(1.,.93,.7)*2.2,smoothstep(.5,1.,a)*smoothstep(.5,-.6,p.y));}if(a<.01)discard;gl_FragColor=vec4(c,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  function hogueras(raiz) { if (!fuego.length) return; const p = [], c = [], m = []; for (const [x, z, y, col = '#ffb04a', ll] of fuego) { const k = new T3.Color(col); p.push(x, y, z); c.push(k.r, k.g, k.b, P.dentro ? .55 : .42); m.push(P.dentro ? 3.4 : 2.4, 0); if (ll) { p.push(x, y + .12, z); c.push(k.r, k.g * .85, k.b * .7, Math.random()); m.push(.62, 1); } } const g = new T3.BufferGeometry(); for (const [k, v, n] of [['position', p, 3], ['aC', c, 4], ['aM', m, 2]]) g.setAttribute(k, new T3.BufferAttribute(new Float32Array(v), n)); const o = new T3.Points(g, matFuego); o.frustumCulled = false; o.renderOrder = 5; o.userData.propia = 1; raiz.add(o); }

  // ---- Cámara ----
  const pd = new T3.Vector3(), mira = new T3.Vector3(), ESQ_ = [[-7.05, -10.6], [7.05, -10.6], [-7.05, 10.6], [7.05, 10.6]];
  function coloca(d, foco) { const el = C.el - (C.baja || 0), e = el + ((cine.el ?? el) - el) * cine.k, a = C.az + (cine.az || 0) * cine.k; const [x, z] = aXZ(foco[0], foco[1]); mira.set(x, foco[2] || 0, z); const h = Math.cos(e) * d, [dx, dz] = [Math.sin(a) * h, Math.cos(a) * h]; const [ox, oz] = aXZ(foco[0] + dx, foco[1] + dz); cam.position.set(ox, (foco[2] || 0) + Math.sin(e) * d, oz); cam.lookAt(mira); cam.updateMatrixWorld(); }
  function tamano(w, h, m) { const otro = w !== W || h !== H; W = w; H = h; margen = m || margen; if (!ren) return; const q = CAL[cal]; dpr = Math.min(q.px, devicePixelRatio || 1); const tope = cal === 2 ? 3.4e6 : cal ? 1.5e6 : 9e5; if (w * h * dpr * dpr > tope) dpr = Math.sqrt(tope / w / h); dpr *= ahorro; if (otro || dpr !== ren.getPixelRatio() || ren.domElement.width !== Math.floor(w * dpr)) { ren.setPixelRatio(dpr); ren.setSize(w, h, false); } TRAZO.x.value.set(2 / w, 2 / h); cam.aspect = w / h; cam.setViewOffset(w, h, 0, (margen[1] - margen[0]) / 2, w, h); cam.updateProjectionMatrix(); encuadra(); matAire.uniforms.esc.value = h * dpr * 1.9; }
  function encuadra() { // distancia mínima a la que cabe el tablero entre las barras
    const ck = cine.k, ba = C.baja; cine.k = C.baja = 0; const av = H - margen[0] - margen[1], r = W / av; C.el = .5 + (1 - suave(.62, 1.45, r)) * .07; const az = C.az; C.az = 0; let lo = 8, hi = 90; for (let i = 0; i < 18; i++) { const d = (lo + hi) / 2; coloca(d, [0, 0]); const ok = ESQ_.every(([a, b]) => { const [x, z] = aXZ(a, b); pd.set(x, 0, z).project(cam); const px = (pd.x + 1) / 2 * W, py = (1 - pd.y) / 2 * H; return px > -W * .01 && px < W * 1.01 && py > margen[0] - 4 && py < H - margen[1] + 6; }); if (ok) hi = d; else lo = d; } C.d = hi; C.az = az; // centra en vertical
    let f0 = -3, f1 = 3; for (let i = 0; i < 12; i++) { const f = (f0 + f1) / 2; coloca(C.d, [0, f]); const y = b => { const [x, z] = aXZ(0, b); return (1 - pd.set(x, 0, z).project(cam).y) / 2 * H; }; (y(-10.6) - margen[0] > H - margen[1] - y(10.6)) ? f0 = f : f1 = f; } C.fb = (f0 + f1) / 2; cine.k = ck; C.baja = ba; aplica(); }
  const cine = { a: 0, b: 0, z: 1, y: 0, el: null, az: 0, k: 0 }; // plano corto: centro (a, b), altura, acercamiento, elevación y giro; k = cuánto pesa
  function aplica() { const z = (C.zoom + (cine.z * (C.sigue ? 1.12 : C.zoom) - C.zoom) * cine.k) * (1 + (C.pu || 0)), t = C.sac ? C.sac * .09 : 0, la = Math.max(0, 7 * (1 - 1 / z) * 1.1), lb = Math.max(0, 10.6 * (1 - 1 / z) * 1.05); C.pa = lim(C.pa, -la, la); C.pb = lim(C.pb, -lb, lb); if (mundo.fog) { mundo.fog.near = C.d / z + P.niebla[1]; mundo.fog.far = C.d / z + P.niebla[2]; } coloca(C.d / z, [C.pa * (1 - cine.k) + cine.a * cine.k + (Math.random() - .5) * t, (C.fb || 0) * (1 / z) * (1 - cine.k) + C.pb * (1 - cine.k) + cine.b * cine.k + (Math.random() - .5) * t, cine.y * cine.k]); }
  // Zoom y centro con los que caben en la caja de pantalla [x0, y0, x1, y1] todos los puntos [a, b, lados, arriba, abajo], contando con la perspectiva
  function encaja(pts, [x0, y0, x1, y1], tope) {
    const g = [C.zoom, C.pa, C.pb, C.sac], P2 = (a, b) => { const [x, z] = aXZ(a, b); return pantalla(x, 0, z); }; let z = 1, a = 0, b = 0; C.sac = 0;
    for (let i = 0; i < 7; i++) {
      C.zoom = z; C.pa = a; C.pb = b - (C.fb || 0) / z; aplica(); let l = 1e9, r = -1e9, t = 1e9, d = -1e9; for (const [p, q, k, ar, ab] of pts) { l = Math.min(l, P2(p - k, q)[0]); r = Math.max(r, P2(p + k, q)[0]); t = Math.min(t, P2(p, q - ar)[1]); d = Math.max(d, P2(p, q + ab)[1]); }
      const [cx, cy] = P2(a, b); a += ((l + r - x0 - x1) / 2) / (P2(a + 1, b)[0] - cx); b += ((t + d - y0 - y1) / 2) / (P2(a, b + 1)[1] - cy); z = lim(z * Math.min((x1 - x0) / (r - l), (y1 - y0) / (d - t)), .8, tope);
    }
    [C.zoom, C.pa, C.pb, C.sac] = g; aplica(); return { z, a, b };
  }
  const rayo = new T3.Raycaster(), pl0 = new T3.Plane(new T3.Vector3(0, 1, 0), 0), pun = new T3.Vector2(), hit = new T3.Vector3();
  // Criba: del decorado solo se manda a dibujar lo que cae en pantalla, con un margen. Se rehace cuando la cámara se ha movido un poco, no en cada cuadro
  const planos = new Float32Array(24), VP = new T3.Matrix4(), criba = { lotes: [], de: null, dibuja: 0 };
  function cribar() {
    const v = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, d = criba.de; if (d && Math.abs(v[12] - d[12]) + Math.abs(v[13] - d[13]) + Math.abs(v[14] - d[14]) < .4 && Math.abs(v[8] - d[8]) + Math.abs(v[9] - d[9]) + Math.abs(v[10] - d[10]) < .02 && Math.abs(p[0] / d[16] - 1) + Math.abs(p[5] / d[17] - 1) + Math.abs(p[9] - d[18]) < .02) return;
    criba.de = [...v, p[0], p[5], p[9]]; const e = VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, mar = cal ? 2.4 : 1.1; let n = 0;
    for (let i = 0; i < 6; i++) { const f = i >> 1, s = i & 1 ? -1 : 1, a = e[3] + s * e[f], b = e[7] + s * e[4 + f], c = e[11] + s * e[8 + f], w = e[15] + s * e[12 + f], l = Math.hypot(a, b, c) || 1; planos.set([a / l, b / l, c / l, w / l], i * 4); }
    for (const { m, t, f, F, b, sl, M } of criba.lotes) {
      const A = m.instanceMatrix.array, B = f.array; let k = 0; for (let i = 0; i < sl.length; i++) { const x = b[i * 4], y = b[i * 4 + 1], z = b[i * 4 + 2], r = b[i * 4 + 3] + mar; let q = 0; while (q < 24 && planos[q] * x + planos[q + 1] * y + planos[q + 2] * z + planos[q + 3] > -r) q += 4; if (q < 24) { sl[i] = -1; continue; } sl[i] = k; for (let j = 0; j < 16; j++) A[k * 16 + j] = M[i * 16 + j]; for (let j = 0; j < 4; j++) B[k * 4 + j] = F[i * 4 + j]; k++; }
      m.count = k; m.visible = k > 0; if (t) { t.count = k; t.visible = k > 0; } m.instanceMatrix.needsUpdate = f.needsUpdate = true; n += k;
    } criba.dibuja = n;
  }
  const suelo3 = (px, py) => { pun.set(px / W * 2 - 1, 1 - py / H * 2); rayo.setFromCamera(pun, cam); return rayo.ray.intersectPlane(pl0, hit); };
  // Zoom y arrastre con el ratón o los dedos: el punto señalado no se mueve de sitio
  const ejes = (px, py) => { const h = suelo3(px, py); return h ? [(h.x - h.z) * Math.SQRT1_2, (h.x + h.z) * Math.SQRT1_2] : [0, 0]; };
  function arrastra(px0, py0, px1, py1) { const [a0, b0] = ejes(px0, py0), [a1, b1] = ejes(px1, py1); C.pa += a0 - a1; C.pb += b0 - b1; aplica(); }
  function acerca(f, px = W / 2, py = H / 2) { const [a0, b0] = ejes(px, py); C.zoom = lim(C.zoom * f, 1, 2.6); aplica(); const [a1, b1] = ejes(px, py); C.pa += a0 - a1; C.pb += b0 - b1; aplica(); }
  const pantalla = (x, y, z) => { pd.set(x, y, z).project(cam); return [(pd.x + 1) / 2 * W, (1 - pd.y) / 2 * H, pd.z]; };

  // ---- Acabado: brillo, profundidad de campo, viñeta y color ----
  const RT = {}, fs = (f, u) => new T3.ShaderMaterial({ vertexShader: VERT_PLENO, fragmentShader: 'precision highp float;varying vec2 vUv;' + f, uniforms: u, depthTest: false, depthWrite: false });
  // Un solo píxel que no sea un número se convertiría aquí en un cuadrado negro de media pantalla: se descarta antes de reducir
  const GL_SANO = 'bool sano(vec3 c){float s=c.r+c.g+c.b;return !isnan(s)&&!isinf(s)&&s>=0.&&s<1e5;}';
  const baja = fs(`uniform sampler2D t;uniform vec2 px;uniform float um;${GL_SANO}vec3 T(vec2 p){vec3 c=texture2D(t,p).rgb;return sano(c)?c:vec3(0.);}void main(){vec2 o=px;vec3 c=T(vUv)*4.;c+=T(vUv+o)+T(vUv-o)+T(vUv+vec2(o.x,-o.y))+T(vUv+vec2(-o.x,o.y));c/=8.;if(um>0.){c=min(c,vec3(8.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(um,um+.7,l);}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, px: { value: new T3.Vector2() }, um: { value: 0 } });
  const sube = fs(`uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec2 o=px;vec3 c=texture2D(t,vUv+vec2(-o.x*2.,0.)).rgb+texture2D(t,vUv+vec2(o.x*2.,0.)).rgb+texture2D(t,vUv+vec2(0.,o.y*2.)).rgb+texture2D(t,vUv-vec2(0.,o.y*2.)).rgb;c+=2.*(texture2D(t,vUv+o).rgb+texture2D(t,vUv-o).rgb+texture2D(t,vUv+vec2(o.x,-o.y)).rgb+texture2D(t,vUv+vec2(-o.x,o.y)).rgb);gl_FragColor=vec4(c/12.*k,1.);}`, { t: { value: null }, px: { value: new T3.Vector2() }, k: { value: 1 } }); sube.blending = T3.CustomBlending; sube.blendSrc = sube.blendDst = T3.OneFactor; sube.transparent = true;
  const comp = fs(`uniform sampler2D t,tB,tD;uniform float uBri,uSat,uCon,uDof,uVin,uT,uFun,uAsp;uniform vec3 uLuz,uSom,uTin;uniform vec4 uCh[3];${GL_SANO}
    vec3 neutro(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
    void main(){vec2 v=vUv,de=vec2(0.);for(int i=0;i<3;i++){vec4 h=uCh[i];if(h.w>0.){vec2 q=(vUv-h.xy)*vec2(uAsp,1.);float l=length(q),b=(l-h.z)/(.018+h.z*.22);de-=q/max(l,.004)*exp(-b*b)*h.w/vec2(uAsp,1.);}}v=clamp(v+de,0.,1.);
     vec3 c=texture2D(t,v).rgb;if(!sano(c))c=texture2D(tD,v).rgb;float y=vUv.y,f=(smoothstep(.72,1.,y)+smoothstep(.16,.0,y)*.7)*uDof;if(f>.01)c=mix(c,texture2D(tD,v).rgb,min(f,.85));if(dot(de,de)>1e-7){vec3 r=texture2D(t,clamp(v+de*.55,0.,1.)).rgb,g=texture2D(t,clamp(v-de*.4,0.,1.)).rgb;if(sano(r)&&sano(g))c=vec3(r.r,c.g,g.b);}c+=texture2D(tB,v).rgb*uBri;c=neutro(c*1.02);c=pow(max(c,0.),vec3(1./2.2));
     float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);c=mix(c,c*c*(3.-2.*c),(uCon-1.)*2.6);c*=mix(uSom,vec3(1.),smoothstep(.0,.5,l))*mix(vec3(1.),uLuz,smoothstep(.45,1.,l));vec2 q=vUv-.5;c*=1.-uVin*smoothstep(.3,.95,length(q*vec2(1.05,1.15)));c=mix(c,c*uTin,.8);c*=uFun;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, tB: { value: null }, tD: { value: null }, uBri: { value: .55 }, uSat: { value: 1.1 }, uCon: { value: 1.05 }, uDof: { value: .35 }, uVin: { value: .38 }, uT: RELOJ, uFun: { value: 1 }, uAsp: { value: 1 }, uCh: { value: [0, 1, 2].map(() => new T3.Vector4(0, 0, 0, 0)) }, uLuz: { value: new T3.Vector3(1, 1, 1) }, uSom: { value: new T3.Vector3(1, 1, 1) }, uTin: { value: new T3.Vector3(1, 1, 1) } });
  function lienzos() { const w = Math.round(W * dpr), h = Math.round(H * dpr); if (RT.m && RT.m.width === w && RT.m.height === h) return 0; for (const k in RT) { RT[k].dispose(); delete RT[k]; } const o = { type: T3.HalfFloatType, depthBuffer: false }; RT.m = new T3.WebGLRenderTarget(w, h, { type: T3.HalfFloatType, samples: CAL[cal].ms }); let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(4, a >> 1); b = Math.max(4, b >> 1); RT['b' + i] = new T3.WebGLRenderTarget(a, b, o); } RT.d0 = new T3.WebGLRenderTarget(w >> 1, h >> 1, o); RT.d1 = new T3.WebGLRenderTarget(w >> 2, h >> 2, o); return 1; }
  let sombra = 0; // 0, luz normal; 1, casi a oscuras: así resaltan los grandes hechizos
  function final(escena, camara) {
    if (!sombra) return pintaFinal(escena, camara); const k = 1 - sombra * .72, a = sol.intensity, b = hemi.intensity, e = mundo.environmentIntensity; sol.intensity = a * k; hemi.intensity = b * k; mundo.environmentIntensity = e * k; try { pintaFinal(escena, camara); } finally { sol.intensity = a; hemi.intensity = b; mundo.environmentIntensity = e; }
  }
  function pintaFinal(escena, camara) {
    if (sinPost) { ren.setRenderTarget(null); ren.setViewport(0, 0, W, H); ren.clear(); ren.render(escena, camara); return; }
    const nuevos = lienzos(), gl = ren.getContext(); ren.setRenderTarget(RT.m); if (nuevos && !gl.isContextLost() && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { sinPost = true; anota(Error('Este aparato no admite los lienzos del acabado'), 'los gráficos'); return pintaFinal(escena, camara); } ren.clear(); ren.render(escena, camara); const paso = (m, de, a, x) => { m.uniforms.t.value = de.texture; m.uniforms.px.value.set(1 / de.width, 1 / de.height); Object.assign(m.uniforms, x); pasa(m, a); };
    const ac = ren.autoClear; ren.autoClear = false; paso(baja, RT.m, RT.d0, { um: { value: 0 } }); paso(baja, RT.d0, RT.d1, { um: { value: 0 } }); paso(baja, RT.d0, RT.b1, { um: { value: 1.05 } }); for (let i = 2; i < 5; i++) paso(baja, RT['b' + (i - 1)], RT['b' + i], { um: { value: 0 } }); for (let i = 4; i > 1; i--) paso(sube, RT['b' + i], RT['b' + (i - 1)], { k: { value: .9 } });
    comp.uniforms.t.value = RT.m.texture; comp.uniforms.tB.value = RT.b1.texture; comp.uniforms.tD.value = RT.d1.texture; ren.setRenderTarget(null); ren.setViewport(0, 0, W, H); pasa(comp, null); ren.autoClear = ac;
  }

  // ---- Marcas del suelo: casillas, aros y flechas, con un solo sombreador ----
  const NM = 900, gm = new T3.InstancedBufferGeometry(), mp = new T3.InstancedBufferAttribute(new Float32Array(NM * 4), 4), mc = new T3.InstancedBufferAttribute(new Float32Array(NM * 4), 4), mt = new T3.InstancedBufferAttribute(new Float32Array(NM * 2), 2); gm.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); gm.setIndex([0, 2, 1, 0, 3, 2]); for (const [k, a] of [['iP', mp], ['iC', mc], ['iK', mt]]) { a.setUsage(T3.DynamicDrawUsage); gm.setAttribute(k, a); } gm.instanceCount = 0;
  const matMarca = new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: RELOJ }, vertexShader: 'attribute vec4 iP,iC;attribute vec2 iK;varying vec2 vQ;varying vec4 vC;varying vec2 vK;void main(){vQ=position.xz;vC=iC;vK=iK;float c=cos(iP.w),s=sin(iP.w);vec2 q=mat2(c,s,-s,c)*position.xz*iP.z;gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+q.x,.018+step(.5,iK.x)*.012,iP.y+q.y,1.);gl_Position.z-=.0009*gl_Position.w;}',
    fragmentShader: `varying vec2 vQ,vK;varying vec4 vC;uniform float uT;float caja(vec2 p,float b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
    void main(){float a=0.;vec3 c=vC.rgb;float t=vK.x,l=length(vQ);vec2 w=l<.002?vec2(.002):vQ;
     if(t<.5){float d=caja(vQ,.9,.2);float e=smoothstep(.02,-.02,d);a=e*(.36+.42*smoothstep(-.5,-.02,d))+smoothstep(.06,.0,abs(d+.05))*.75;c*=1.+.5*smoothstep(.07,.0,abs(d+.05));}
     else if(t<1.5){float d=caja(vQ,.9,.2);float e=smoothstep(.02,-.02,d),r=smoothstep(.35,.65,fract((vQ.x+vQ.y)*1.6-uT*.9));a=e*(.45+.25*r)+smoothstep(.07,.0,abs(d+.05));c*=1.25;}
     else if(t<2.5){float an=atan(w.y,w.x);a=smoothstep(.07,.03,abs(l-.86))+smoothstep(.86,.2,l)*.16;if(vK.y>.5){float g=step(.32,fract(an/6.2832*4.+uT*.28));a=max(a,smoothstep(.05,.02,abs(l-.66))*g)+exp(-(l-.86)*(l-.86)*36.)*.4;c*=1.5;}}
     else if(t<3.5){vec2 q=vQ;q.x=q.x*1.-(fract(uT*.7)-.5)*.5;float f=abs(q.y)*.9+q.x;a=(smoothstep(.09,.05,abs(f-.3))+smoothstep(.09,.05,abs(f+.12)))*step(abs(q.y),.58)*smoothstep(1.,.55,abs(vQ.x));a+=smoothstep(1.,.1,l)*.22;c*=1.4;}
     else if(t<4.5){a=smoothstep(.36,.24,l)+smoothstep(.62,.2,l)*.35;c*=1.3;}
     else if(t>7.5){float an=atan(w.y,w.x),r=.5+.2*cos(an*5.+uT*.6),pu=.5+.5*sin(uT*3.);a=smoothstep(r,r-.05,l)*.55+smoothstep(.05,.02,abs(l-r))+smoothstep(.05,.02,abs(l-.86))*(.35+.5*pu);c=mix(c*1.5,vec3(1.6,1.5,.8),smoothstep(.2,.14,l));}
     else if(t>6.5){float an=abs(atan(w.x,w.y)),lado=vK.y>.5?3.14159-an:an,en=smoothstep(.8,.74,lado);float pa=smoothstep(.97,.95,l)*smoothstep(.42,.6,l);if(vK.y>.5){float g=step(.45,fract(l*7.+uT*.8));a=en*(smoothstep(.07,.04,abs(l-.89))+pa*(.28+.3*g));}else a=en*(smoothstep(.1,.07,abs(l-.86))+smoothstep(.035,.015,abs(l-.7))*.8+pa*.34);c*=1.45;}
     else if(t>5.5){float d=caja(vQ,.94,.12),e=smoothstep(.02,-.02,d),pu=.5+.5*sin(uT*5.),r=smoothstep(.42,.5,abs(fract((vQ.x-vQ.y)*1.25)-.5)*2.);a=e*(.26+.3*r+.16*pu)+smoothstep(.09,.0,abs(d+.06))*(.65+.35*pu);c*=1.15+.45*pu;}
     else{float an=atan(w.y,w.x)+uT*.25*(vK.y>.5?-1.:1.);float r=smoothstep(.03,.01,abs(l-.92))+smoothstep(.025,.008,abs(l-.78));float rs=step(.5,fract(an/6.2832*12.))*smoothstep(.05,.03,abs(l-.85));float k=cos(3.14159/3.);float an2=mod(an,1.0472)-.5236;float hx=l*cos(an2);float tr=smoothstep(.025,.008,abs(hx-.62));a=r+rs*.8+tr*.9+smoothstep(.95,.3,l)*.16;a+=smoothstep(.02,.0,abs(l-.32))*.8;c*=1.6;}
     gl_FragColor=vec4(c,min(a,1.)*vC.a);if(gl_FragColor.a<.004)discard;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const mallaMarca = new T3.Mesh(gm, matMarca); mallaMarca.frustumCulled = false; mallaMarca.renderOrder = 2; mundo.add(mallaMarca); let nm = 0; const cc = new T3.Color();
  const marca = (tipo, x, y, col, a = 1, s = .5, rot = 0, k = 0) => { if (nm >= NM) return; cc.set(col); mp.setXYZW(nm, x, y, s, rot); mc.setXYZW(nm, cc.r, cc.g, cc.b, a); mt.setXY(nm++, tipo, k); };

  // ---- Cuadro ----
  const estado = { fund: [], alto: () => 0, P, fuego: [] };
  function funde(us, dt) { // aclara lo que tapa a alguien; us = [{x,z,h}]
    const [cx, cz] = [cam.position.x, cam.position.z]; for (const o of estado.fund) { let a = 1; if (o.h > .55) { const dx = cx - o.x, dz = cz - o.z, D = Math.hypot(dx, dz), e = cam.position.y / D, ux = dx / D, uz = dz / D; for (const u of us) { const vx = o.x - u.x, vz = o.z - u.z, t = vx * ux + vz * uz; if (t < .25 || t * e > o.h) continue; const l = Math.abs(vx * uz - vz * ux); if (l < o.r + .28) { a = o.h > 1.7 ? .22 : .5; break; } } } if (Math.abs(a - o.a) > .004) { o.a += (a - o.a) * Math.min(1, dt * 9); if (Math.abs(a - o.a) <= .004) o.a = a; o.l.F[o.i * 4 + 3] = o.a; const q = o.l.sl[o.i]; if (q >= 0) { o.l.f.array[q * 4 + 3] = o.a; o.l.f.needsUpdate = true; } } }
  }
  // ---- Golpes de efecto: el aire se deforma, la cámara se acerca un instante y el tiempo se detiene un parpadeo ----
  const chs = [], vCh = new T3.Vector3(); let hielo = 0; const manso = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const choque = (x, y, z, fu, r, d) => { if (manso) return; if (chs.length > 2) chs.shift(); chs.push({ x, y, z, fu, r, d, t: 0 }); }, empuja = k => { if (!manso) C.pu = Math.min(.1, Math.max(C.pu || 0, k)); }, congela = s => { hielo = Math.min(.12, Math.max(hielo, s)); };
  function choques(dt) {
    const l = comp.uniforms.uCh.value; for (let i = 0; i < 3; i++) { const c = chs[i], u = l[i]; if (!c) { u.w = 0; continue; } c.t += dt; const k = c.t / c.d; if (k >= 1) { chs.splice(i--, 1); if (!chs.length) for (const q of l) q.w = 0; continue; }
      vCh.set(c.x, c.y, c.z).project(cam); const px = (vCh.x + 1) / 2, py = (vCh.y + 1) / 2; vCh.set(c.x, c.y, c.z).applyMatrix4(cam.matrixWorldInverse); const e = c.r / Math.max(.5, -vCh.z) * cam.projectionMatrix.elements[5] / 2; u.set(px, py, e * (.12 + .88 * (1 - (1 - k) ** 2)), .02 * c.fu * (1 - k) * Math.min(1, k * 10)); }
    for (let i = chs.length; i < 3; i++) l[i].w = 0; comp.uniforms.uAsp.value = W / Math.max(1, H);
  }
  let par = 0; function cuadro(dt, vivos, va = 1, pinta = 1) { // va: velocidad de los personajes; pinta = 0 avanza sin dibujar
    if (hielo > 0) { const q = Math.min(hielo, dt); hielo -= q; dt -= q * .88; } if (C.pu > .0005) C.pu *= Math.pow(.0015, dt); else C.pu = 0; RELOJ.value = reloj += dt; onda += dt; if (C.sac > .01) C.sac *= Math.pow(.004, dt); else C.sac = 0; aplica(); for (const a of actores) try { a.update(dt * va); } catch (e) { anota(e, 'una figura'); } if (vivos) funde(vivos, dt); for (const f of cadaCuadro) try { f(dt, reloj); } catch (e) { anota(e, 'un efecto'); } mp.needsUpdate = mc.needsUpdate = mt.needsUpdate = true; gm.instanceCount = nm; mallaMarca.visible = nm > 0; choques(dt); if (!pinta) return void (nm = 0); cribar();
    if (trozos) pintaTrozos(MANO ? 4 : 8); if (cal === 1 || MANO) { sol.shadow.autoUpdate = false; if (par++ % 2 === 0) sol.shadow.needsUpdate = true; } else sol.shadow.autoUpdate = true; final(mundo, cam); nm = 0;
  }
  const cadaCuadro = [];
  return { MANO, listo, get prepara() { return prepara; }, choque, empuja, congela, inicia, rehace, ponCalidad, mapa, tamano, encaja, arrastra, acerca, cuadro, marca, pantalla, suelo3, aplica, actores, mundo, cam, C, cine, estado, cadaCuadro, rejilla, luces, comp, final, get ren() { return ren; }, get calidad() { return cal; }, get sinPost() { return sinPost; }, get ahorro() { return ahorro; }, ahorra(k) { ahorro = k; tamano(W, H, margen); }, get P() { return P; }, piezaDe: n => piezaDe(n, 0, P.est + '-'), v3, tRuido: () => tRuido, oscurece: k => { sombra = lim(k, 0, 1); }, sacude: k => { C.sac = Math.max(C.sac, k); }, mas: a => { actores.add(a); mundo.add(a.g); return a; }, menos: a => { actores.delete(a); a.libera(); } };
})();
