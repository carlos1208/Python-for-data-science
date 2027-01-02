// Poderes a medida, sin pantalla: qué doce lleva cada héroe a la pelea y en qué orden, cuánto ha subido cada uno y qué hace en automático.
// Cada poder tiene un código de una letra: 0 a d, los de la clase; e a n, los de la senda; o, el remate básico; p, el golpe de arma. Lo elegido se guarda por senda en h.hz = { [senda]: { b, n, r } }
// Los héroes de quien juega llevan siempre n: nada se reparte solo. Sin n ni b van los de la casa, los prestados y los modelos con que se compara, y entonces se usa lo recomendado
//   b: los códigos de la barra, en orden. Vacío y con n, los doce primeros que aprendió
//   n: niveles, en parejas de código y nivel; «-», ninguno subido
//   r: la secuencia del automático: una cifra con el modo y parejas de código y condición. Vacío, el automático de base
const BARRA = 12, PASOS_RUTINA = 14, PUNTO_CADA = 4, SUBE_HZ = .07;
const ES_HZ = { b: /^[0-9a-p]{1,12}$/, n: /^(-|([0-9a-p][2-5]){1,26})$/, r: /^[0-7]([0-9a-p][a-j]){1,14}$/ }, ES_HZ_CARTA = /^[0-9a-p]{0,12}\.(-|([0-9a-p][2-5]){0,26})\.([0-3]([0-9a-p][a-j]){1,14})?$/;
const hzDe = h => h.hz && h.hz[h.esp | 0] || {}, sinRepes = s => new Set(s).size === s.length, valeHz = { b: sinRepes, n: s => s === '-' || sinRepes(s.match(/../g).map(q => q[0])), r: () => true };
function okHz(o) { const r = {}; if (o && typeof o === 'object') for (const i of [0, 1, 2]) { const q = o[i], l = {}; if (!q || typeof q !== 'object') continue; for (const k in ES_HZ) if (typeof q[k] === 'string' && ES_HZ[k].test(q[k]) && valeHz[k](q[k])) l[k] = q[k]; if (Object.keys(l).length) r[i] = l; } return Object.keys(r).length ? r : null; }
function ponHz(h, k, v) { const t = { ...h.hz }, q = { ...t[h.esp | 0] }; if (v) q[k] = v; else delete q[k]; if (Object.keys(q).length) t[h.esp | 0] = q; else delete t[h.esp | 0]; if (Object.keys(t).length) h.hz = t; else delete h.hz; }

// ---- Niveles: un punto cada cuatro niveles del héroe. No llegan para todo, así que hay que elegir en qué poderes se confía ----
const puntosPoder = lvl => lvl / PUNTO_CADA | 0, HACE_FUERZA = /\.(pega|cura|escuda|heal|shield|calc)\(|REBOTA|SALTA_CURA/;
const conFuerza = f => !!(f.p || f.pv || f.rec || f.recv || f.k === 'sum' || f.k === 'est' && (EST[f.id].dot || EST[f.id].hot) || f.k === 'zone' && f.fx.some(conFuerza) || f.k === 'fn' && HACE_FUERZA.test(String(f.f)));
const EXTRAS_HZ = { // lo que se gana, además de fuerza, en algunos niveles
  ran: { d: '+1 de alcance', si: s => s.r[1] > 2 && !s.lin, f: s => ({ r: [s.r[0], s.r[1] + 1] }) },
  cri: { d: '+10 % de crítico', si: s => s.fx.some(f => f.k === 'dmg' || f.k === 'heal'), f: s => ({ cri: (s.cri || 0) + 10 }) },
  cd: { d: 'se recarga un turno antes', si: s => s.cd > 1, f: s => ({ cd: s.cd > 1 ? s.cd - 1 : s.cd }) },
  pa: { d: 'cuesta 1 PA menos', si: s => s.ap > 1, f: s => ({ ap: Math.max(1, s.ap - 1) }) },
  mas: { d: 'un uso más por turno', si: s => s.pt > 0, f: s => ({ pt: s.pt + 1 }) },
};
const SUBIDAS_HZ = new Map(); // de cada poder tal como viene en su clase: los talentos lo cambian, pero no lo que cuesta subirlo
function subidasHz(s) { // lo que da cada nivel, a partir del 2: { k: fuerza, x: extra, c: puntos que cuesta }
  let r = SUBIDAS_HZ.get(s); if (r) return r; const pon = (l, no) => l.find(k => k !== no && EXTRAS_HZ[k].si(s));
  if (s.fx.some(conFuerza)) { const a = pon(['ran', 'cri', 'cd', 'pa']), b = pon([s.cd > 2 ? 'cd' : 'pa', 'cri', 'cd', 'pa'], a); r = [{ k: 1, c: 1 }, { k: 1, x: a, c: 2 }, { k: 1, c: 3 }, { k: 1, x: b, c: 4 }]; }
  else { const a = pon(['cd', 'ran', 'pa', 'mas']), b = pon(['pa', 'ran', 'mas'], a); r = [a && { x: a, c: 2 }, b && { x: b, c: 3 }].filter(Boolean); } // los que solo preparan suben menos niveles, pero cambian más
  SUBIDAS_HZ.set(s, r); return r;
}
const CATALOGO_HZ = new Map(), catalogoHz = h => { const c = CLS[h.cls], e = sendaDe(h), k = h.cls + (e ? e.i : '-'); let m = CATALOGO_HZ.get(k); if (!m) { m = {}; for (const s of [...c.sp, ...(e ? e.sp : []), remateBasico(c, e, []), golpeDeArma('*')]) if (s) m[s.cod] = s; CATALOGO_HZ.set(k, m); } return m; };
const subeA = (h, cod) => { const s = catalogoHz(h)[cod]; return s ? subidasHz(s) : []; }, topeHz = (h, cod) => 1 + subeA(h, cod).length, cuestaHz = (h, cod, n) => subeA(h, cod).slice(0, n - 1).reduce((a, q) => a + q.c, 0);
const gastadoHz = (h, n) => Object.keys(n).reduce((a, c) => a + cuestaHz(h, c, n[c]), 0);
const leeNiveles = t => Object.fromEntries(!t || t === '-' ? [] : t.match(/../g).map(q => [q[0], +q[1]])), escribeNiveles = n => Object.keys(n).filter(k => n[k] > 1).sort().map(k => k + n[k]).join('') || '-';
const fnFuerte = (f, k) => ({ f: (F, u, w, c) => { const t = F.toca, v = t && t.v; if (t) t.v = ((1 + v / 100) * k - 1) * 100; try { return f.f(F, u, w, c); } finally { if (t) t.v = v; } }, ...(f.val ? { val: typeof f.val === 'function' ? (...a) => f.val(...a) * k : f.val * k } : {}) }); // los efectos a medida pasan por lo que da el ritmo: se suma ahí
function masFuerza(f, k) { // el mismo efecto, k veces más fuerte
  const o = { ...f }; for (const q of ['p', 'pv', 'rec', 'recv']) if (o[q]) o[q] *= k; if (f.k === 'est' && !f.p && conFuerza(f)) o.p = EST[f.id].p * k; if (f.k === 'sum') o.m = k; if (f.k === 'zone') o.fx = f.fx.map(q => masFuerza(q, k));
  return f.k === 'fn' && conFuerza(f) ? { ...o, ...fnFuerte(f, k) } : o;
}
function subidoHz(h, s, n) { // el poder s tal como queda a nivel n
  const de = subeA(h, s.cod), l = de.slice(0, n - 1), pasa = de.length && de[0].k ? Math.max(0, n - 1 - de.length) : 0; if (!l.length) return s; const k = 1 + SUBE_HZ * (l.filter(q => q.k).length + pasa); let o = { ...s, niv: l.length + 1 + pasa, // con los niveles que dan las piezas de los jefes se puede pasar del tope: cada uno, más fuerza
    fx: k > 1 ? s.fx.map(f => masFuerza(f, k)) : s.fx }; for (const q of l) if (q.x) o = { ...o, ...EXTRAS_HZ[q.x].f(o) }; return o;
}

// ---- La barra ----
// Los poderes de cada senda por lo que rinden, del más al menos útil, hasta los niveles 50, 80, 110, 150 y 200. Medido con tests/barras.js: el orden en que el automático los echa de menos cuando le van quitando sitio
const TRAMOS_HZ = [50, 80, 110, 150, 200], RINDE = {
  guardian: ['f328e1504p', 'f308265i9e41p', 'f3j1g6895e2i0p4a', 'f3bg1j608h9ei452pa7k', 'fn3dbjg168em90li5ph247cak'],
  templario: ['e8f13p0542', '1e30p698f54i2', '1e365089gpf4ija2', 'eb0315689gfph4ijak72', '1b3n0le5d8g96pfhc4jiamk72'],
  campeon: ['f8e103p542', '0f3e165i8p942', '0e6fg5j13i894p2a', '0e6fg5jhab138ki9p472', 'e06lhfn5gbd13kij89pm4ac72'],
  francotiradora: ['04e1832pf5', '9e140ip3f6582', '9e41ig0jf8532p6a', 'e9h714ig0jbk5f83pa62', 'eh9dl1n7g4i0bjkfcm385p26a'],
  artificiera: ['e4018p3f52', '09e41i3fp6825', '490ejgfi13p2a685', '4h09e7jfbgk1i3p2658a', 'hnmf09e4d7jg1ikblcp36a258'],
  vigia: ['e04128p3f5', '94e10p3i2865f', '9e014g3p852i6afj', '9ek0g14bh73i85p2jf6a', 'e9dk071gn4hb3im2c8pj65afl'],
  asesino: ['5e081p32f4', 'e65182i90pf34', 'e562gij180f4pa93', 'e65g2bi08k1hjfp47a93', 'e65bdk27hin081cgmfjlp49a3'],
  ponzonero: ['5p08e132f4', '65e8pi1203f94', 'e56ji81gp02f394a', 'eh65bj8gkp2071i3f49a', 'edn6bh85cjk1gf7p09i2l4m3a'],
  danzante: ['5f810p32e4', '65f81ip02e439', 'f6518i0p2e43a9gj', '6f5hb8p0i21e439agk7j', '65bhfdn8cm1p2ei04l39ga7jk'],
  incendiario: ['4053ep1f82', '4i6350f19pe28', '4pja9f35i0e6g128', 'hk74ajf0i9536gpe8b12', 'n4d7hkjaicl0mf935gepb8612'],
  magma: ['4f0p3e5218', 'ip4f095236e81', 'g5i4pfa92e3j0681', 'hg4i75p92eaf360jb18k', '4ndhig9alpc257fe03mbj681k'],
  fenix: ['ef035p2418', 'f9p04ei236518', 'fp049aei356g128j', '40f75eai39g6p2b18hkj', '40d7feai9plg352cm6b81hnkj'],
  floracion: ['153p80e24f', 'p8152034i9e6f', '5p0238e9i4a16jfg', '5p102873h94ie6ajfgbk', '5pm2087d3ci94eha6jf1lgbkn'],
  zarzal: ['0fe85p2431', 'i0fp28e549361', 'ipg02fe985j43a61', 'ipg07ke852jhf394a61b', 'npilg07ke52cj8fh4d9m316ab'],
  marchitar: ['508fp31e42', '058fpe239i164', 'gf085ij9ap32e461', 'gf05kij8p739ae2h461b', 'gf0nh8kmjl357cadipe41962b'],
  alfa: ['5fp1e80432', 'p1f4i50e98632', 'p14i5fgea936j028', 'p145i7e39hfgak6j80b2', 'p14m5k73fiedh9angjlc2086b'],
  manada: ['o5fep108342', '5ieopf13980624', '5pei6af310g982j4', 'hp57eai36fk08b1g2j94', 'np5he3ldi6afkcb7g8021jm49'],
  chaman: ['p1ef504328', 'p1ef40586239i', 'p1ef4068a5j23gi9', '01efgk67p45a3j8b2hi9', '01efglnkhp74a5d3j682b9cim'],
  paradoja: ['14e083pf25', '0e4i1p86f9325', 'e10g4i863jf9ap25', 'h14g0eki86j93bfp7a25', 'he10n4dkcim68gf7ja39bpl25'],
  relojero: ['140f83pe25', '0148pf6e39i25', '01j4f86e93paig25', '104jf68h39pbka7ei2g5', '01d4jfch8n6937pmkabei25gl'],
  restaurador: ['fe14830p25', '0fp184639ei25', 'f01p46839eagij25', 'f0p1468e39agbi7jh25k', 'f0p1dmc6483e97ablginjk25h'],
  berserker: ['40ep5f1382', 'i0e48p513f269', '40epi85g13a2f96j', 'e0i487kah51g2b39fpj6', 'e0i7hkcn48mdg15b23ap9lfj6'],
  carmesi: ['e4f80p5123', 'ep4i0f8561239', 'g4ep8fj5i026391a', 'gpe4h7ibj8052f6a193k', 'gnpeh7dbj4c850i2l9fma613k'],
  hemomante: ['4oep501382f', 'p804eio5312f69', 'p40g38ei51af2j69', '034ge7kp85habi12fj69', '037ekgp4cd8nibh51lfa2j6m9'],
  fullero: ['1e084fp325', '1e0i8f4p69235', 'e1j0i8f4gap96235', 'e1j0igkf7hb84a6p9235', '1ejdn07imfcgk8hl4b69235ap'],
  farolero: ['1foe8p03425', '10oefip8349625', '1epif8g0a4936j25', '17hie0pg8fkab953426j', 'cn17phdmie8ba0kgfl936425j'],
  crupier: ['1fe803p425', '108fepi346592', '10faepj8i2439g65', '1f7e08jakh2pib43g569', '17f0jd8ec2lkibahp4gn3965m'],
  glifomante: ['184eof02p53', '81ofi0e42p9653', '10if84jga2ep9653', 'h104i78gfjab2ep96k35', 'nh1d4l8gi07abje2kf9c3m65p'],
  custodio: ['feo1842p305', 'pefo1824i36059', '2pfe81agi4063j59', '4pbe7hfg82a1ik30j596', 'mdpnef8l472bah1i3k05g96cj'],
  escriba: ['e18f420p35', 'e18p0f4296i35', '180epga2496f35ij', 'ef418b7pga209h635ikj', 'e1dbl8f47a0mg293n6hpickj5'],
};
const BONO_ESE = 5; // cuántos puestos adelanta en la barra un poder al que potencia una pieza de clase
const rindeDe = h => { const e = sendaDe(h), r = e && RINDE[e.id] && RINDE[e.id][TRAMOS_HZ.findIndex(v => h.lvl <= v)]; return s => { const i = r ? r.indexOf(s.cod) : -1; return i < 0 ? 40 - (s.arma ? 0 : s.lv / 10) : i; }; };
const gastaHz = s => !!(s.gasta || s.todo);
function recomiendaBarra(h, l) { // y siempre alguno que gaste el recurso, si lo tiene: una barra llena que no sirve para nada es media clase perdida
  if (l.length <= BARRA) return l; const r = rindeDe(h), v = s => r(s) - (s.ese ? BONO_ESE : 0), o = [...l].sort((a, b) => v(a) - v(b)), q = o.slice(0, BARRA), g = !q.some(gastaHz) && o.find(gastaHz); if (g) q[BARRA - 1] = g; return l.filter(s => q.includes(s));
}
function barraDe(h, l = heroSpells(h)) { const b = hzDe(h).b, q = b ? [...b].map(c => l.find(s => s.cod === c)).filter(Boolean) : []; return q.length ? q : hzDe(h).n ? primerosHz(l) : recomiendaBarra(h, l); }
const primerosHz = l => l.length <= BARRA ? l : l.filter(s => [...l].sort((a, b) => a.lv - b.lv).slice(0, BARRA).includes(s));
function aManoHz(h) { // las partidas de cuando se repartía solo: se queda escrito lo que llevaba, y desde ahí decide quien juega
  const e0 = h.esp; for (const i of [0, 1, 2]) { if (i !== (e0 | 0) && !(h.hz && h.hz[i])) continue; h.esp = i; const l = heroSpells(h), q = hzDe(h), b = q.b || l.length > BARRA && recomiendaBarra(h, l).map(s => s.cod).join(''), n = q.n || escribeNiveles(nivelesDe(h, l)); if (b) ponHz(h, 'b', b); ponHz(h, 'n', n); } h.esp = e0; return h;
}
function recomiendaNiveles(h, q, de = {}) { // reparte los puntos entre los poderes de la barra: más a los que más rinden, sin olvidar a los demás
  const v = rindeDe(h), l = [...q].sort((a, b) => v(a) - v(b)), n = { ...de }; let p = puntosPoder(h.lvl) - gastadoHz(h, n);
  for (;;) { let m = null, mejor = 0; l.forEach((s, i) => { const u = subeA(h, s.cod)[(n[s.cod] || 1) - 1]; if (!u || u.c > p) return; const r = (1 - i * .08) / u.c * (u.x ? 1.6 : 1); if (r > mejor) { mejor = r; m = s; } }); if (!m) return n; const k = n[m.cod] || 1; p -= subeA(h, m.cod)[k - 1].c; n[m.cod] = k + 1; }
}
function recortaNiveles(h, n) { // si no llegan los puntos, baja primero lo que más ha subido
  const o = {}; for (const c in n) o[c] = Math.min(n[c], topeHz(h, c)); while (gastadoHz(h, o) > puntosPoder(h.lvl)) { const c = Object.keys(o).sort((a, b) => o[b] - o[a] || (a < b ? 1 : -1))[0]; o[c]--; } return o;
}
const nivelesDe = (h, l) => { const t = hzDe(h).n; return t ? recortaNiveles(h, leeNiveles(t)) : recomiendaNiveles(h, barraDe(h, l)); }; // los que puso el jugador o los recomendados
const subidosHz = (h, l = heroSpells(h)) => { const n = nivelesDe(h, l), x = nivelesExtra(h); return l.map(s => subidoHz(h, s, (n[s.cod] || 1) + x[claseHz(s.cod)])); }, barraHz = h => { const l = heroSpells(h), n = nivelesDe(h, l), x = nivelesExtra(h); return barraDe(h, l).map(s => subidoHz(h, s, (n[s.cod] || 1) + x[claseHz(s.cod)])); }; // todos los que sabe, y los que lleva a la pelea
const puntosLibres = h => puntosPoder(h.lvl) - gastadoHz(h, nivelesDe(h));
function subeHz(h, cod) { const n = nivelesDe(h), u = subeA(h, cod)[(n[cod] || 1) - 1]; if (!u || u.c > puntosLibres(h) || !heroSpells(h).some(s => s.cod === cod)) return false; n[cod] = (n[cod] || 1) + 1; ponHz(h, 'n', escribeNiveles(n)); return true; }
function bajaHz(h, cod) { const n = nivelesDe(h); if (!(n[cod] > 1)) return false; n[cod]--; ponHz(h, 'n', escribeNiveles(n)); return true; }
const eligeBarra = (h, cods) => { const l = heroSpells(h), q = [...new Set(cods)].filter(c => l.some(s => s.cod === c)).slice(0, BARRA); if (!q.length) return false; ponHz(h, 'b', q.join('')); return true; };
function ensanchaBarra(h) { // las barras de antes tenían ocho huecos: los cuatro nuevos se llenan con lo recomendado, sin mover lo que ya había
  const e0 = h.esp; for (const i of [0, 1, 2]) { if (!h.hz || !h.hz[i] || (h.hz[i].b || '').length !== 8) continue; h.esp = i; const l = heroSpells(h), b = [...h.hz[i].b], v = rindeDe(h); for (const s of [...l].sort((a, b) => v(a) - v(b))) if (b.length < BARRA && !b.includes(s.cod)) b.push(s.cod); ponHz(h, 'b', b.join('')); } h.esp = e0; return h;
}
function ajustaHz(h, l0) { // al jugar con otro nivel (duelos y mazmorras en compañía): lo elegido se conserva y lo que falte se rellena con lo recomendado
  const q = hzDe(h), l = heroSpells(h); if (q.b) { const s = barraDe(h, l).map(s => s.cod), v = rindeDe(h), hasta = h.lvl > l0 ? BARRA : q.b.length; for (const x of [...l].sort((a, b) => v(a) - v(b))) if (s.length < hasta && !s.includes(x.cod)) s.push(x.cod); ponHz(h, 'b', s.join('')); }
  if (q.n) { const n = nivelesDe(h, l); ponHz(h, 'n', escribeNiveles(recomiendaNiveles(h, barraDe(h, l), n))); } return h;
}
// En la carta solo van los niveles de lo que lleva en la barra: lo demás no se usa en ese combate, y en la sala no sobra sitio
const cartaHz = h => { const q = hzDe(h); let n = ''; if (q.n) { const l = nivelesDe(h); n = escribeNiveles(Object.fromEntries(barraDe(h).map(s => [s.cod, l[s.cod] || 1]))); } const s = [q.b || '', n, q.r && q.r[0] < 4 ? q.r : ''].join('.'); return s === '..' ? '' : s; }, leeCartaHz = (s, esp) => { const [b, n, r] = s.split('.'); return okHz({ [esp | 0]: { b, n, r } }); };

const REGLAS_HZ = () => [BARRA, PUNTO_CADA, SUBE_HZ, TRAMOS_HZ, RINDE, EXTRAS_HZ, subidasHz, subidoHz, masFuerza, fnFuerte, BONO_ESE, recomiendaBarra, rindeDe, barraDe, recomiendaNiveles, recortaNiveles, barraHz, ajustaHz, CUANDO, rutinaDe, pasoHz, siguienteHz, nivelesExtra]; // para la huella de las reglas de la arena

// ---- El automático, con la secuencia del jugador ----
// Modo: 1, al acabar la lista vuelve a empezar en vez de seguir por su cuenta; 2, cada turno sigue por donde iba en vez de empezar por el primero; 4, guardada pero sin usar
const MAL_A = .6, enBando = (f, u) => f.units.filter(w => !w.dead && w.side === u.side && !w.owner), alcanzaHz = (f, u, o) => { const p = o.from || u, tp = o.sp.fx[0].k === 'tp'; return f.units.filter(w => !w.dead && w.side !== u.side && (tp ? Math.abs(w.x - o.c.x) + Math.abs(w.y - o.c.y) <= (o.sp.a ? o.sp.a[1] : 0) : o.sp.a ? enArea(o.sp.a, o.c.x, o.c.y, p, w) : w.x === o.c.x && w.y === o.c.y)); };
const CUANDO = { // si(f, u, sp) mira cómo va el combate; con(f, u, o), a quién alcanzaría esa jugada
  a: { n: 'Siempre', d: 'En cuanto se pueda' },
  b: { n: 'Alguien está mal', d: 'Uno del grupo tiene menos del 60 % de la vida', si: (f, u) => enBando(f, u).some(w => w.hp < w.mhp * MAL_A) },
  c: { n: 'Yo estoy mal', d: 'Me queda menos del 60 % de la vida', si: (f, u) => u.hp < u.mhp * MAL_A },
  d: { n: 'Alcanza a dos o más', d: 'Daría a dos enemigos o más', con: (f, u, o) => alcanzaHz(f, u, o).length > 1 },
  e: { n: 'Está para rematar', d: 'Al enemigo le queda menos de un tercio de la vida', con: (f, u, o) => alcanzaHz(f, u, o).some(w => w.hp < w.mhp / 3) },
  f: { n: 'Recurso lleno', d: 'La barra de recurso está llena', si: (f, u) => u.recMax > 0 && u.rec >= u.recMax },
  g: { n: 'Una vez por combate', d: 'Solo si aún no lo he usado', si: (f, u, sp) => !(u.usado && u.usado[sp.n]) },
  h: { n: 'Me tienen pegado', d: 'Hay un enemigo a mi lado', si: (f, u) => f.enemigos(u, 1).length > 0 },
  i: { n: 'Contra un jefe', d: 'Hay un jefe en el combate', si: (f, u) => f.units.some(w => w.boss && !w.dead && w.side !== u.side) },
  j: { n: 'Con el ritmo alto', d: 'Ya he encadenado dos poderes distintos este turno', si: (f, u) => u.racha.length > 1 },
};
function rutinaDe(h, bar) { const r = hzDe(h).r; if (!r || r[0] > 3) return null; const pasos = r.slice(1).match(/../g).filter(q => bar.some(s => s.cod === q[0])); return pasos.length ? { otra: +r[0] & 1, sigue: +r[0] & 2, pasos } : null; }
function pasoHz(f, u, i) { // la mejor forma de dar ahora el paso i de la secuencia, si se puede
  const [cod, q] = u.rut.pasos[i], sp = u.spells.find(s => s.cod === cod), C = CUANDO[q]; if (!sp || !f.usable(u, sp) || C.si && !C.si(f, u, sp)) return null; return f.jugadas(u, 1, [sp], C.con && (o => C.con(f, u, o)))[0] || null;
}
function siguienteHz(f, u) { // el paso que toca: el primero de la lista que se pueda dar y no se haya dado en esta vuelta
  const R = u.rut, n = R.pasos.length, mira = l => { for (const i of l) { const o = pasoHz(f, u, i); if (o) return o; } return null; }, todos = R.pasos.map((_, i) => i);
  if (R.sigue) return mira(todos.map(i => (i + (u.paso || 0)) % n));
  const van = u.hechos.slice(), faltan = todos.filter(i => { const sp = u.spells.find(s => s.cod === R.pasos[i][0]), k = van.indexOf(sp.n); if (k < 0) return true; van.splice(k, 1); return false; }); return mira(faltan) || (R.otra ? mira(todos.filter(i => !faltan.includes(i))) : null);
}
{ const piensaSolo = Fight.prototype.ai, lanza = Fight.prototype.cast;
  Fight.prototype.ai = function (u) {
    if (!u.rut) return piensaSolo.call(this, u); const p = this.plan; this.plan = null; if (p && p.u === u && this.usable(u, p.sp) && this.canCast(u, p.sp, p.x, p.y)) return p;
    let o = siguienteHz(this, u); if (!o && !u.rut.otra) return piensaSolo.call(this, u); if (!o) { const g = u.spells.filter(s => s.masc); o = g.length && this.jugadas(u, 1, g)[0]; } // el gran truco de la mascota va aparte
    if (!o) return this.coloca(u); if (!o.move) return o; this.plan = { u, sp: o.sp, x: o.x, y: o.y }; return { move: o.move };
  };
  Fight.prototype.cast = function (u, sp, x, y) { const e = lanza.call(this, u, sp, x, y); if (u.rut && u.rut.sigue && e.length) { const n = u.rut.pasos.length; for (let k = 0; k < n; k++) { const i = ((u.paso || 0) + k) % n; if (u.rut.pasos[i][0] === sp.cod) { u.paso = (i + 1) % n; break; } } } return e; };
}
