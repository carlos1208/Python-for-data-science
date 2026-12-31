// Los oficios que elige cada héroe: dos por cabeza, a gusto de quien juega, con consejo según su clase. No toca la pantalla: se prueba en Node (tests/gremios.js).
// h.of = { min: 12, art: 8 }: cuáles tiene y con qué nivel. El libro de cada oficio es de todo el grupo (G.ofi.x): cambiar de oficio no borra lo aprendido, y si dos héroes comparten uno, aprenden del mismo.
// Para recoger hace falta que alguien del grupo sepa; para fabricar basta con que sepa cualquiera de los héroes, aunque esté descansando en la posada. La cocina no se elige: cocina todo el mundo.
const RECOGEN = ['min', 'tal', 'her', 'arq'], FABRICAN = ['art', 'joy', 'sas', 'alq'], GREMIOS = [...RECOGEN, ...FABRICAN], TOCA_OF = 2, AFIN = 1.25, MENOS_MAT = .75, MAS_MANOS = 1.25, MAS_ARTE = 1.5, MAS_DURA = 1.25;
// Los que mejor le van a cada clase: los aprende un 25 % más deprisa
const AFINES = { baluarte: ['min', 'art', 'sas', 'arq'], sanguino: ['min', 'tal', 'art', 'alq'], domador: ['tal', 'her', 'sas', 'alq'], saeta: ['tal', 'her', 'art', 'sas'], filo: ['her', 'arq', 'alq', 'joy'], piromante: ['her', 'tal', 'sas', 'alq'], savia: ['her', 'tal', 'alq', 'sas'], cronista: ['arq', 'min', 'joy', 'alq'], tahur: ['arq', 'min', 'joy', 'sas'], runico: ['min', 'arq', 'art', 'joy'] };
// Lo que da cada oficio en combate a quien lo practica. Crece con el nivel del oficio, y no más allá de la cuarta parte del nivel del héroe
const DON_OFICIO = {
  min: { k: 'vit', v: 3, d: v => `+${v} de vitalidad` }, tal: { k: 'pow', v: .4, d: v => `+${v} de potencia` }, her: { k: 'cur', v: .12, d: v => `curas un ${v} % mejores` }, arq: { k: 'comp', v: .03, d: v => `${v} puntos más por paso del ritmo` },
  art: { k: 'fl', v: .1, d: v => `+${v} de daño fijo` }, joy: { k: 'crit', v: .06, d: v => `+${v} % de crítico` }, sas: { k: 'res', v: .06, d: v => `+${v} % de resistencia` }, alq: { k: 'esc', v: .12, d: v => `escudos un ${v} % mejores` },
};
const fuerzaOficio = (h, l) => Math.min(l, Math.ceil(h.lvl / 4)), valeOficio = (h, k, l = h.of[k]) => { const v = DON_OFICIO[k].v * fuerzaOficio(h, l); return DON_OFICIO[k].v < 1 ? Math.max(.1, Math.round(v * 10) / 10) : Math.round(v); };
function donOficios(h, s) { for (const k in h.of || {}) s[DON_OFICIO[k].k] += valeOficio(h, k); }
const oficiosDe = h => GREMIOS.filter(k => h.of && k in h.of), sabeOficio = (h, k) => !!(h.of && k in h.of), afin = (h, k) => (AFINES[h.cls] || []).includes(k), faltanOficios = h => TOCA_OF - oficiosDe(h).length;
// Con qué recoge cada uno. La herramienta mejora sola cada diez niveles del oficio
const UTIL_DE = { min: 'Pico', tal: 'Hacha', her: 'Hoz', arq: 'Pala' }, HECHURA_DE = ['piedra', 'hierro', 'acero', 'oro', 'cristal'], gradoUtil = l => Math.min(4, Math.max(0, (l - 1) / 10 | 0)), utilDe = (k, l = nivelOfi(k)) => `${UTIL_DE[k]} de ${HECHURA_DE[gradoUtil(l)]}`;
const quienHace = (k, hs = [...new Set([...grupo(), ...G.heroes])]) => hs.filter(h => sabeOficio(h, k)).sort((a, b) => afin(b, k) - afin(a, k))[0] || null; // quien mejor lo aprende, y a igualdad quien va en el grupo
const hayOficio = k => k === 'coc' || G.heroes.some(h => sabeOficio(h, k)), veOficio = k => grupo().some(h => sabeOficio(h, k)), veYac = y => veOficio(OFICIO_DE[y.k]);

// ---- Sinergia: lo que se gana por llevar juntos esos dos ----
const PAREJA = { 'min art': 'Fragua propia', 'min joy': 'Veta y lupa', 'min sas': 'Hebilla y remache', 'min alq': 'Sales y crisol', 'tal art': 'Mango y filo', 'tal joy': 'Taracea', 'tal sas': 'Telar de roble', 'tal alq': 'Fuego lento', 'her art': 'Temple de hierbas', 'her joy': 'Flor engarzada', 'her sas': 'Tinte vivo', 'her alq': 'Huerto propio', 'arq art': 'Acero antiguo', 'arq joy': 'Joya de tumba', 'arq sas': 'Telas de reyes', 'arq alq': 'Receta perdida' };
const enPareja = l => GREMIOS.filter(k => l.includes(k)); // siempre en el mismo orden: primero el que recoge
function sinergia(l) { // { n, d, t: 'ahorro' | 'dura' | 'manos' | 'arte' } de una pareja de oficios, o null
  const [a, b, c] = enPareja(l); if (!b || c) return null; const ra = RECOGEN.includes(a), rb = RECOGEN.includes(b);
  if (ra && rb) return { t: 'manos', n: 'Manos de campo', d: 'Lo que recoge le cunde un 25 % más.' };
  if (!ra) return { t: 'arte', n: 'Manos de taller', d: 'Tiene un 50 % más de suerte de que le salga una obra maestra.' };
  if (a === 'arq' && b === 'alq') return { t: 'dura', n: PAREJA['arq alq'], d: 'Los elixires que toméis duran un 25 % más.' }; // los elixires piden tan pocos vestigios que ahí no hay nada que ahorrar
  return { t: 'ahorro', n: PAREJA[a + ' ' + b], d: `En ${OFICIOS[b].n.toLowerCase()} gasta un 25 % menos de ${{ min: 'mineral', tal: 'madera', her: 'plantas', arq: 'vestigios' }[a]}.` };
}
const sinergiaDe = h => sinergia(oficiosDe(h)), conMat = (of, res) => { // lo que pide una receta, con el ahorro de quien recoge su propio material
  const l = new Set(); for (const h of G ? G.heroes : []) if (sabeOficio(h, of) && (sinergiaDe(h) || {}).t === 'ahorro') l.add(OFICIOS[oficiosDe(h)[0]].k); return l.size ? res.map(([k, n]) => [k, l.has(partesMat(k)[1]) ? Math.max(1, Math.floor(n * MENOS_MAT)) : n]) : res;
};
const cunde = o => grupo().some(h => sabeOficio(h, o) && (sinergiaDe(h) || {}).t === 'manos') ? MAS_MANOS : 1, duraElixir = E => G && G.heroes.some(h => (sinergiaDe(h) || {}).t === 'dura') ? Math.round(E.dura * MAS_DURA) : E.dura, conArte = o => G.heroes.some(h => sabeOficio(h, o) && (sinergiaDe(h) || {}).t === 'arte') ? MAS_ARTE : 1;

// ---- Consejo: qué pareja le va mejor a cada cual ----
const ROL_OFICIO = { tanque: { min: 2, sas: 2, alq: 1 }, dano: { tal: 2, art: 2, joy: 2, arq: 1 }, sanador: { her: 2, alq: 2, sas: 1 }, apoyo: { arq: 2, alq: 1, joy: 1 } }, USA_MUCHO = { min: ['art', 'joy'], tal: ['joy', 'art'], her: ['sas', 'alq'], arq: ['joy'] };
function parejas(h, hs = G.heroes) { // todas las posibles, de mejor a peor: { l, v, s sinergia }
  const e = sendaDe(h) || CLS[h.cls].esp[h.esp | 0], r = ROL_OFICIO[e.rol] || {}, gr = grupo().includes(h), otros = hs.filter(q => q !== h), uno = k => (afin(h, k) ? 2 : 0) + (r[k] || 0) - (otros.some(q => sabeOficio(q, k)) ? 6 : 0) - (RECOGEN.includes(k) && !gr ? 1.5 : 0), o = [];
  for (let i = 0; i < GREMIOS.length; i++) for (let j = i + 1; j < GREMIOS.length; j++) { const l = [GREMIOS[i], GREMIOS[j]], s = sinergia(l); o.push({ l, s, v: uno(l[0]) + uno(l[1]) + (s.t === 'dura' ? 2.5 : s.t === 'ahorro' ? 1.5 + (USA_MUCHO[l[0]].includes(l[1]) ? 1.5 : 0) : 0) }); }
  return o.sort((a, b) => b.v - a.v);
}
function aconseja(hs) { // la mejor pareja para cada uno, contando con lo que se llevan los demás: [[h, l]]. Se prueba por qué orden repartir a los tres primeros, que son los del grupo
  const reparte = l => { const de = new Map(l.map(h => [h, { ...h }])), todos = G.heroes.map(h => de.get(h) || h), o = []; let v = 0; for (const [h0, h] of de) { const ya = oficiosDe(h); if (ya.length >= TOCA_OF) continue; const p = parejas(h, todos).find(p => ya.every(k => p.l.includes(k))); h.of = Object.fromEntries(p.l.map(k => [k, 1])); v += p.v; o.push([h0, p.l]); } return { v, o }; };
  const [a, b, c, ...r] = hs, ord = c ? [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]] : b ? [[a, b], [b, a]] : hs.length ? [[a]] : [[]], m = ord.map(l => reparte([...l, ...r])).reduce((x, y) => y.v > x.v + 1e-9 ? y : x); return m.o.sort((x, y) => hs.indexOf(x[0]) - hs.indexOf(y[0]));
}

// ---- Elegir y cambiar ----
const cuotaOficio = h => 100 + h.lvl * 25, costeOficios = (h, l) => oficiosDe(h).filter(k => !l.includes(k)).length * cuotaOficio(h); // lo primero que se elige no cuesta; dejar un oficio por otro, sí
const puedeElegir = (h, l) => l.length <= TOCA_OF && new Set(l).size === l.length && l.every(k => GREMIOS.includes(k)) && G.gold >= costeOficios(h, l);
function eligeOficios(h, l) { if (!puedeElegir(h, l)) return false; G.gold -= costeOficios(h, l); h.of = Object.fromEntries(enPareja(l).map(k => [k, nivelOfi(k)])); if (!l.length) delete h.of; return true; }
const ponNiveles = g => { for (const h of g.heroes) for (const k in h.of || {}) h.of[k] = nivelOfi(k, g); };
// Quien se queda en la posada no para: cada cuatro victorias trae un puñado de lo que sepa recoger, de la región por donde ande el grupo
const CADA_POSADA = 4, DA_POSADA = 4;
function acopio(r) { const o = []; if (G.wins % CADA_POSADA) return o; for (const h of G.heroes) if (!grupo().includes(h)) for (const k of oficiosDe(h)) if (RECOGEN.includes(k)) { const m = r + '_' + OFICIOS[k].k; mete(m, DA_POSADA); practica(k, xpYac(r) / YAC.da); o.push({ h, k: m, n: DA_POSADA }); } return o; }

// ---- Guardado y cartas ----
function okOficios(o) { const n = {}; if (!o || typeof o !== 'object') return null; for (const k of GREMIOS) if (Object.hasOwn(o, k) && Object.keys(n).length < TOCA_OF) n[k] = entre(aNum(o[k], 1) | 0, 1, MAX_OFI); return Object.keys(n).length ? n : null; }
// La última parte de la carta: con qué forma lleva el arma y sus oficios. «ee0c4a» es espada y escudo, y Minería a nivel 12…
const ES_MANOS = /^(?:[a-z]{2}|--)(?:[0-7][0-9a-z]{2}){0,2}$/, cartaManos = h => { const f = h.eq && h.eq.arma ? formaArma(h) : h.emp || '--', l = oficiosDe(h).map(k => GREMIOS.indexOf(k) + fuerzaOficio(h, h.of[k]).toString(36).padStart(2, '0')).join(''); return !l && (f === '--' || f === formaSenda(h)) ? '' : f + l; };
const leeManos = t => ({ emp: t.slice(0, 2), of: Object.fromEntries((t.slice(2).match(/.{3}/g) || []).map(q => [GREMIOS[+q[0]], parseInt(q.slice(1), 36)])) });
const REGLAS_OFICIO = () => JSON.stringify([Object.entries(DON_OFICIO).map(([k, d]) => [k, d.k, d.v]), String(fuerzaOficio), String(valeOficio)]);
