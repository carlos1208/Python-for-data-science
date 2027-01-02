// Combos: lo que premia jugar en cadena. El ritmo es de cada héroe y dura su turno; las reacciones son de todo el grupo y pasan sobre un mismo enemigo.
// Ritmo: cada poder distinto que se encadena en el turno da un COMPAS.pct % más de daño, curas y escudos al siguiente, hasta COMPAS.tope veces. Repetir uno corta la racha, que vuelve a empezar por él.
const COMPAS = { pct: 10, tope: 4 };
// Reacciones: el golpe directo de un héroe, o de quien ha invocado, deja en el enemigo la huella de su elemento. Si antes de que se borre lo alcanza otro elemento, los dos reaccionan y la huella se gasta.
const HUELLA_T = 2; // turnos del enemigo que dura una huella
// Clave: el elemento de la huella y el del golpe. Si no está en ese orden, vale en el contrario: solo entre agua y aire importa cuál llega antes
// n nombre, c color, el paleta del efecto, d qué hace; f(f, u, w, e) lo hace; val(f, u, w) lo que vale para la IA, en puntos de potencia, además del golpe p
const CORRO_REAC = (f, u, w, r) => f.enemigos(u).filter(q => q !== w && dist(q, w) <= r).sort((a, b) => dist(a, w) - dist(b, w));
const REAC = {
  av: { n: 'Electrocución', c: '#ffe45c', el: 'tie', ico: ['lightning-arc', 'luz'], p: 3, d: 'Una descarga que salta a los dos enemigos más cercanos.', f(f, u, w, e, o, m) { let a = w; for (const q of CORRO_REAC(f, u, w, 4).slice(0, 2)) { f.ev.push({ t: 'rayo', u, a, w: q }); f.pega(u, q, 2.4 * m, e); a = q; } }, val: (f, u, w) => 2.4 * Math.min(2, CORRO_REAC(f, u, w, 4).length) },
  va: { n: 'Congelación', c: '#a6e8ff', el: 'hie', ico: ['frozen-orb', 'hie'], p: 2, d: 'Le pone 2 de Helado y le quita 1 PA en su próximo turno.', f(f, u, w) { f.pon(u, w, 'helado', 2, 1); if (!w.dead) f.effects(u, [RPA(1)], [w], {}, 0); }, val: (f, u, w) => 1.1 + (w.boss ? .6 : 0) },
  af: { n: 'Vapor', c: '#dfe9f2', el: 'a', ico: ['steam', 'ace'], p: 2, d: 'Una nube que ciega: le pone 2 de Debilitado, y hace un 20 % menos de daño.', f(f, u, w) { f.pon(u, w, 'debilitado', 2); }, val: (f, u, w) => f.est(w, 'debilitado') > 1 ? .4 : w.boss ? 2.2 : 1.4 },
  at: { n: 'Lodazal', c: '#c79a5c', el: 't', ico: ['quicksand', 't'], p: 2, d: 'El barro lo frena: 2 PM menos en su próximo turno, a él y a los enemigos pegados.', f(f, u, w) { for (const q of [w, ...CORRO_REAC(f, u, w, 1)]) if (!q.dead && f.sum(q, 'pm') > -2) f.effects(u, [RPM(2)], [q], {}, 0); }, val: (f, u, w) => .5 + (f.sum(w, 'pm') < 0 ? 0 : .5) },
  ft: { n: 'Roca fundida', c: '#ff8a3c', el: 'f', ico: ['lava', 'f'], p: 2, d: 'Se le abre la coraza: le pone 3 de Expuesto, y recibe un 18 % más de daño.', f(f, u, w) { f.pon(u, w, 'expuesto', 3); }, val: (f, u, w) => Math.max(0, 3 - f.est(w, 'expuesto')) * (w.boss ? .9 : .55) },
  fv: { n: 'Llamarada', c: '#ff5a2c', el: 'f', ico: ['fire-dash', 'f'], p: 2.6, d: 'El aire aviva el fuego: estalla y alcanza a todos los enemigos a 2 casillas.', f(f, u, w, e, o, m) { f.ev.push({ t: 'boom', x: w.x, y: w.y, n: 2, e: 'f' }); for (const q of CORRO_REAC(f, u, w, 2)) f.pega(u, q, 2.6 * m, e); }, val: (f, u, w) => 2.6 * CORRO_REAC(f, u, w, 2).length },
  tv: { n: 'Lluvia de cristal', c: '#c9b0ff', el: 'tie', ico: ['crystal-growth', 'tie'], p: 2, d: 'La arena cuaja en cristal: da un escudo a quien la provoca y a quien dejó la huella.', f(f, u, w, e, o) { const l = [u.owner || u, o && (o.owner || o)]; for (const q of new Set(l)) if (q && !q.dead) f.escuda(u, q, 3.2, 2); }, val: () => 1.8 },
};
const reacDe = (a, b) => a === b ? '' : REAC[a + b] ? a + b : REAC[b + a] ? b + a : '', nombreCompas = (n, u) => `+${Math.round(Math.min(COMPAS.tope, n) * (COMPAS.pct + (u ? u.comp : 0)))} %`;
// Las que puede hacer un grupo con los elementos que lleva: [reacción, quién deja la huella, quién la gasta]
const reacsDe = us => { const l = new Map(); us.forEach((a, i) => us.forEach((b, j) => { if (i === j) return; const k = reacDe(a.el, b.el); if (k && !l.has(k)) l.set(k, [k, a, b]); })); return [...l.values()]; };

const COMBINA = { // lo que se suma al motor de combate
  // ---- Ritmo ----
  compas(u, sp) { return !u.hero || !sp || u.racha.includes(sp.n) ? 0 : Math.min(COMPAS.tope, u.racha.length) * (COMPAS.pct + u.comp); }, // lo que gana sp si se lanza ahora, en %
  brio(u, c) { return this.toca && this.toca.u === u ? this.toca.v : c && c.sp && !c.zona ? this.compas(u, c.sp) : 0; }, // lo que el ritmo le da ahora mismo a lo que hace u: el del poder que está saliendo o, si solo se echan cuentas, el que tendría
  marcha(u, sp, v) { // sale un poder: la racha sigue o vuelve a empezar por él
    const corta = u.racha.includes(sp.n) ? u.racha.length : 0; if (corta) u.racha = [sp.n]; else u.racha.push(sp.n); this.ev.push({ t: 'compas', u, n: u.racha.length, corta, v });
  },
  // ---- Reacciones ----
  marcaDe(w) { return w.buffs.find(b => b.s === 'huella'); },
  reaccion(u, w, e) { // qué reacción daría un golpe de e sobre w, o ''
    if (!ELS[e] || !(u.hero || u.owner && u.owner.hero)) return ''; const h = this.marcaDe(w); return h ? reacDe(h.e, e) : '';
  },
  reacciona(u, w, e, q = 1) { // un golpe directo ha llegado: deja huella o gasta la que hay. q: lo fuerte que es quien la deja o la gasta, de 0 a 1 (las mascotas pequeñas, menos)
    if (!ELS[e] || !(u.hero || u.owner && u.owner.hero) || u.side === w.side) return; const h = this.marcaDe(w), k = h && reacDe(h.e, e);
    if (!k) { if (w.dead) return; if (h) { h.t = HUELLA_T; h.src = u; h.q = Math.max(h.q || 1, q); } else { w.buffs.push({ s: 'huella', v: 0, e, t: HUELLA_T, src: u, ...(q < 1 ? { q } : {}) }); this.ev.push({ t: 'huella', u: w, e }); } return; }
    const R = REAC[k], o = h.src, a = u.owner || u, m = (1 + a.chis) * Math.min(q, h.q || 1); w.buffs = w.buffs.filter(b => b !== h); a.log.reac++; this.ev.push({ t: 'reac', u: w, src: u, id: k }); this.pega(u, w, R.p * m, e); if (!this.over) R.f(this, u, w, e, o, m); if (!this.over && !a.dead && a.hk.reac) this.run(a, 'reac', { w, id: k });
  },
  valeGolpe(u, w, e, ve) { // lo que vale para la IA dejar una huella o gastarla, en puntos de potencia
    if (!ELS[e] || !(u.hero || u.owner && u.owner.hero)) return 0; const h = this.marcaDe(w), k = h && reacDe(h.e, e); if (k) return REAC[k].p * .85 * (1 + (u.owner || u).chis) + REAC[k].val(this, u, w);
    return h || w.hp < w.mhp * .12 ? 0 : ((ve.otros ||= {})[e] ??= this.units.some(q => !q.dead && q !== u && q.side === u.side && q.el !== e && q.hero)) ? .7 : 0;
  },
};
Object.assign(Fight.prototype, COMBINA);
