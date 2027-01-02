// Armas de cada clase: un Piromante lleva bastón o varita, un Baluarte espada y escudo, dos espadas o un mandoble. No toca la pantalla: se prueba en Node (tests/armas.js).
// La forma va en la pieza (it.w) y dice qué clases la pueden llevar. Las únicas y las de jefe no la tienen fija: toman la que elija quien las empuña, y eso se guarda en h.emp.
// Cada forma cambia tres cosas: su don (lo que da siempre, en tantos por ciento, así que vale lo mismo a cualquier nivel), el Golpe de arma y la figura del héroe (manos.js).
const lejosDe = (u, c) => c && c.w ? dist(u, c.w) : 1, ARMAS = { // w: la palabra que da nombre a la pieza; va: para qué papeles rinde más; alc y fx: su Golpe de arma; h: lo que hace en combate
  ee: { n: 'Espada y escudo', w: 'Escudo', va: 'tanque', d: 'Recibe un 5 % menos de daño y sus escudos aguantan un 6 % más.', g: 'Golpea y se cubre.', alc: [1, 1], fx: e => [D(e, 4), SH(1.3, 1, ME)], h: { stats(s) { s.esc += 6; }, recibe: () => 5 } },
  ge: { n: 'Espadas gemelas', w: 'Espadas', va: 'dano', d: 'Tiene un 5 % más de crítico y sus críticos hacen un 3 % más.', g: 'Dos tajos seguidos.', alc: [1, 1], fx: e => [D(e, 2.6), D(e, 2.6)], h: { stats(s) { s.crit += 5; s.mcrit *= 1.03; } } },
  ma: { n: 'Mandoble', w: 'Mandoble', va: 'dano', d: 'Hace un 4 % más de daño.', g: 'Un tajo a dos manos.', alc: [1, 1], fx: e => [D(e, 5.6)], h: { dano: () => 4 } },
  ha: { n: 'Hacha a dos manos', w: 'Hacha', va: 'dano', d: 'Hace un 2 % más de daño, y un 9 % más a quien tenga menos de un tercio de su vida.', g: 'Un hachazo a dos manos.', alc: [1, 1], fx: e => [D(e, 5.6)], h: { dano: (f, u, c) => c && c.w && c.w.hp < c.w.mhp / 3 ? 9 : 2 } },
  hg: { n: 'Hachas gemelas', w: 'Hachas', va: 'dano', d: 'Tiene un 5 % más de crítico, y cada paso del ritmo le da medio punto más.', g: 'Dos hachazos seguidos.', alc: [1, 1], fx: e => [D(e, 2.6), D(e, 2.6)], h: { stats(s) { s.crit += 5; s.comp += .5; } } },
  hr: { n: 'Hacha y rodela', w: 'Rodela', va: 'tanque', d: 'Recibe un 4 % menos de daño y tiene un 3 % más de vida.', g: 'Golpea y se cubre.', alc: [1, 1], fx: e => [D(e, 4), SH(1.3, 1, ME)], h: { stats(s) { s.hp *= 1.03; }, recibe: () => 4 } },
  mz: { n: 'Maza y escudo', w: 'Maza', va: 'tanque', d: 'Recibe un 4 % menos de daño, y sus curas y sus escudos dan un 4 % más.', g: 'Golpea y se cubre.', alc: [1, 1], fx: e => [D(e, 4), SH(1.3, 1, ME)], h: { stats(s) { s.cur += 4; s.esc += 4; }, recibe: () => 4 } },
  ba: { n: 'Bastón', w: 'Bastón', va: 'dano', d: 'Hace un 3 % más de daño, y un 5 % más a quien esté a 3 casillas o más.', g: 'Un orbe a media distancia.', alc: [1, 4], fx: e => [D(e, 4)], h: { dano: (f, u, c) => lejosDe(u, c) > 2 ? 5 : 3 } },
  va: { n: 'Varita y libro', w: 'Varita', va: 'sanador', d: 'Sus curas y sus escudos dan un 7 % más, y cada paso del ritmo le da medio punto más.', g: 'Una chispa desde lejos.', alc: [1, 6], fx: e => [D(e, 3.4)], h: { stats(s) { s.cur += 7; s.esc += 7; s.comp += .5; } } },
  bp: { n: 'Ballesta pesada', w: 'Ballesta', va: 'dano', d: 'Hace un 2 % más de daño, y un 5 % más a quien esté a 4 casillas o más.', g: 'Un virote desde lejos.', alc: [2, 7], fx: e => [D(e, 3.6)], h: { dano: (f, u, c) => lejosDe(u, c) > 3 ? 5 : 2 } },
  bg: { n: 'Ballestas de mano', w: 'Ballestas', va: 'dano', d: 'Tiene un 3 % más de crítico y hace un 4 % más de daño a quien esté a 3 casillas o menos.', g: 'Dos virotes seguidos.', alc: [1, 4], fx: e => [D(e, 2), D(e, 2)], h: { stats(s) { s.crit += 3; }, dano: (f, u, c) => c && c.w && dist(u, c.w) < 4 ? 4 : 0 } },
  ar: { n: 'Arco', w: 'Arco', va: 'sanador', d: 'Tiene un 3 % más de crítico y sus curas dan un 6 % más.', g: 'Una flecha desde muy lejos.', alc: [2, 8], fx: e => [D(e, 3.4)], h: { stats(s) { s.crit += 3; s.cur += 6; } } },
  dg: { n: 'Dagas gemelas', w: 'Dagas', va: 'dano', d: 'Tiene un 3 % más de crítico y sus críticos hacen un 5 % más.', g: 'Dos cuchilladas seguidas.', alc: [1, 1], fx: e => [D(e, 2.6), D(e, 2.6)], h: { stats(s) { s.crit += 3; s.mcrit *= 1.05; } } },
  ed: { n: 'Estoque y daga', w: 'Estoque', va: 'tanque', d: 'Esquiva un 4 % de los golpes y recibe un 2 % menos de daño.', g: 'Una estocada larga.', alc: [1, 2], fx: e => [D(e, 4.6)], h: { esquiva: () => 4, recibe: () => 2 } },
  ca: { n: 'Baraja', w: 'Baraja', va: 'dano sanador', d: 'Cada paso del ritmo le da un punto y medio más, y tiene un 3 % más de crítico.', g: 'Un naipe con filo.', alc: [1, 6], fx: e => [D(e, 3.4)], h: { stats(s) { s.crit += 3; s.comp += 1.5; } } },
};
// Las formas de cada clase, y con cuál empieza cada una de sus sendas
const ARMAS_DE = { baluarte: ['ee', 'ge', 'ma'], sanguino: ['ha', 'hg', 'hr'], domador: ['hr', 'hg', 'ba'], saeta: ['bp', 'bg', 'ar'], filo: ['dg', 'ed', 'bg'], piromante: ['ba', 'va'], savia: ['va', 'ba'], cronista: ['va', 'ba'], tahur: ['ca', 'ed', 'bg'], runico: ['ba', 'mz'] };
const FORMA_DE = { baluarte: ['ee', 'ee', 'ge'], sanguino: ['ha', 'hr', 'ha'], domador: ['hg', 'hr', 'ba'], saeta: ['bp', 'bg', 'ar'], filo: ['dg', 'dg', 'ed'], piromante: ['ba', 'va', 'va'], savia: ['va', 'va', 'ba'], cronista: ['ba', 'va', 'va'], tahur: ['ca', 'ed', 'ca'], runico: ['ba', 'mz', 'mz'] };
const formasDe = h => ARMAS_DE[h.cls] || [], leCuadra = (it, h) => it.s !== 'arma' || !it.w || formasDe(h).includes(it.w), formaFija = it => !!it && it.s === 'arma' && it.q < UNICO; // las únicas y las de jefe se adaptan a la mano de quien las lleva
const formaSenda = h => (FORMA_DE[h.cls] || [])[h.esp | 0] || formasDe(h)[0] || 'ee', formaLibre = h => formasDe(h).includes(h.emp) ? h.emp : formaSenda(h);
const formaCon = (it, h) => it && it.w && formasDe(h).includes(it.w) ? it.w : formaLibre(h), formaArma = h => formaCon(h.eq && h.eq.arma, h);
const poderArma = h => h.eq && h.eq.arma ? [ARMAS[formaArma(h)].h] : []; // sin arma no hay don
const golpeDeArma = (e, f) => { const A = ARMAS[f]; return S('Golpe de arma', 4, A ? A.alc : [1, 1], A ? A.fx(e) : [D(e, 5)], { pt: 1, arma: 1, lv: 1, cod: 'p', ico: 'gladius', ...(A && A.alc[1] > 2 ? { d: A.g } : {}) }); };
// Cuánto cuenta la forma al comparar dos armas: poco, para que mande la pieza, pero lo bastante para que a un tanque le tire más un escudo
const VALE_FORMA = .05, valeForma = (it, h) => { if (!h || it.s !== 'arma') return 0; const e = sendaDe(h), r = e ? e.rol === 'apoyo' ? 'sanador' : e.rol : 'dano'; return ARMAS[formaCon(it, h)].va.includes(r) ? VALE_FORMA : 0; };
const nombreArma = it => ARMAS[it.w] ? ARMAS[it.w].w : SLOTS.arma.w;

// ---- De dónde sale la forma de un arma nueva ----
function conArma(it, hs = grupo(), rnd = Math.random) { // a lo que cae, se compra o se fabrica sin decir cuál se le pone una que alguien pueda usar; casi siempre, la que ya lleva
  if (!formaFija(it) || ARMAS[it.w]) return it; const l = hs.filter(Boolean), c = it.z && l.filter(h => claseEse(it.z).id === h.cls), h = (c && c.length ? c : l)[rnd() * (c && c.length ? c : l).length | 0]; if (!h) return it;
  const f = formasDe(h); it.w = rnd() < .6 ? formaArma(h) : f[rnd() * f.length | 0]; return it;
}
function ponArmas(g) { // las partidas de antes: a cada arma le toca la forma que su dueño llevaba en la mano, y a las de la bolsa, la de alguno de los héroes
  for (const h of g.heroes) { const it = h.eq.arma; if (it && !formaFija(it)) delete it.w; else if (it && !leCuadra(it, h) || it && !it.w) it.w = formaLibre(h); }
  const l = g.party.map(i => g.heroes[i]); g.inv.forEach((it, i) => { if (!formaFija(it) || ARMAS[it.w]) return; const c = it.z && [...l, ...g.heroes].find(h => claseEse(it.z).id === h.cls), h = c || l[i % l.length]; it.w = it.z && !c ? ARMAS_DE[claseEse(it.z).id][0] : formaLibre(h); });
}
// Refundir: la forja le cambia la forma a un arma por otra de las que usa ese héroe. No toca su calidad, ni sus gemas, ni su esencia
const costeRefundir = it => Math.max(10, Math.round(itemPrice(it) * .06)), puedeRefundir = (it, h, w) => formaFija(it) && formasDe(h).includes(w) && it.w !== w && G.gold >= costeRefundir(it);
function refunde(it, h, w) { if (!puedeRefundir(it, h, w)) return false; G.gold -= costeRefundir(it); it.w = w; return true; }
function eligeForma(h, w) { // elegir cómo se lleva un arma que se adapta: no cuesta nada
  if (!formasDe(h).includes(w)) return false; h.emp = w; return true;
}
const REGLAS_ARMAS = () => [Object.entries(ARMAS).map(([k, a]) => [k, a.alc, String(a.fx), Object.entries(a.h).map(([q, f]) => q + String(f)).join()]), ARMAS_DE, FORMA_DE, String(golpeDeArma)].map(q => JSON.stringify(q)).join();
