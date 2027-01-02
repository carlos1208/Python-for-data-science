// Iconos pintados: qué paleta lleva cada cosa y cómo se pide un icono. Las láminas de img/ y su índice los genera tools/iconos.mjs.
const LAMINAS = {}; // clase o grupo -> { w: ancho de casilla, c: columnas, n: total, i: { 'icono|paleta': posición } }
const OBJETOS = { // siete dibujos por tipo de equipo: cada uno sirve para tres conjuntos
  arma: Array(7).fill('gladius'), casco: ['light-helm', 'centurion-helmet', 'viking-helmet', 'visored-helm', 'horned-helm', 'crested-helmet', 'overlord-helm'],
  capa: ['cape', 'cloak', 'vampire-cape', 'cape-armor', 'wing-cloak', 'feathered-wing', 'angel-wings'], amuleto: ['primitive-necklace', 'feather-necklace', 'necklace', 'gem-pendant', 'heart-necklace', 'emerald-necklace', 'gem-necklace'],
  anillo: ['ring', 'diamond-ring', 'skull-ring', 'big-diamond-ring', 'globe-ring', 'fire-ring', 'power-ring'], cinto: ['belt', 'black-belt', 'belt', 'belt-buckles', 'belt-armor', 'belt-buckles', 'belt-armor'],
  botas: ['leather-boot', 'boots', 'fur-boot', 'metal-boot', 'steeltoe-boots', 'walking-boot', 'wingfoot'], reliquia: ['crystal-ball', 'gems', 'crystal-eye', 'triorb', 'dragon-orb', 'unstable-orb', 'glowing-artifact'],
};
const FIGURA_ARMA = { // dos dibujos por forma de arma: el de hasta el nivel 90 y el de después
  ee: ['templar-shield', 'winged-shield'], ge: ['crossed-swords', 'dervish-swords'], ma: ['piercing-sword', 'relic-blade'], ha: ['battle-axe', 'sharp-axe'], hg: ['crossed-axes', 'crossed-axes'], hr: ['round-shield', 'viking-shield'], mz: ['flanged-mace', 'spiked-mace'],
  ba: ['wizard-staff', 'crescent-staff'], va: ['crystal-wand', 'lunar-wand'], bp: ['crossbow', 'crossbow'], bg: ['arrow-cluster', 'arrow-cluster'], ar: ['high-shot', 'lightning-bow'], dg: ['daggers', 'thrown-daggers'], ed: ['stiletto', 'stiletto'], ca: ['poker-hand', 'card-joker'],
};
const RECURSOS = [ // dibujo y paleta de lo que suelta cada monstruo: cuatro normales, el jefe de siempre y el de la otra mazmorra
  [['jelly', 'v'], ['fox-tail', 'f'], ['feather', 'a'], ['mushroom-gills', 'san'], ['crown', 'luz'], ['windmill', 't']], [['fangs', 'v'], ['thorn-helix', 'vida'], ['two-feathers', 't'], ['stag-head', 't'], ['plant-seed', 'som'], ['battered-axe', 'f']],
  [['crab-claw', 'f'], ['feather', 'ace'], ['jellyfish', 'som'], ['two-coins', 'luz'], ['eyepatch', 'san'], ['medal', 'luz']], [['war-pick', 't'], ['coal-pile', 'f'], ['bat-wing', 'som'], ['gems', 'a'], ['planet-core', 'f'], ['drill', 'ace']],
  [['wasp-sting', 'v'], ['fluffy-flame', 'hie'], ['frog', 'v'], ['bamboo', 'vida'], ['lantern-flame', 'luz'], ['old-lantern', 'v']], [['claw', 'f'], ['bandage-roll', 'ace'], ['bottled-shadow', 't'], ['rhinoceros-horn', 'luz'], ['ceremonial-mask', 'luz'], ['curvy-knife', 'luz']],
  [['animal-hide', 'hie'], ['ice-cube', 'hie'], ['fish-scales', 'a'], ['mighty-horn', 'ace'], ['jewel-crown', 'hie'], ['harpoon-trident', 'san']], [['mushroom', 'san'], ['fairy-wings', 'vida'], ['nectar', 'v'], ['star-pupil', 'som'], ['mushrooms-cluster', 'tie'], ['wasp-sting', 'luz']],
  [['scales', 'f'], ['breastplate', 'ace'], ['fire-tail', 'f'], ['drop', 'f'], ['heart-organ', 'san'], ['crystal-growth', 'f']], [['metal-plate', 'tie'], ['two-shadows', 'som'], ['third-eye', 'tie'], ['dorsal-scales', 'som'], ['crystal-cluster', 'san'], ['wax-seal', 'a']],
];
const INTERFAZ = { // iconos sueltos de la interfaz
  pj: ['visored-helm', 'ace'], spells: ['spell-book', 'som'], tal: ['skills', 'luz'], inv: ['knapsack', 't'], quests: ['scroll-quill', 'luz'], map: ['treasure-map', 'v'], team: ['three-friends', 'a'], sala: ['shaking-hands', 'san'], duelo: ['crossed-swords', 'f'], arena: ['laurels-trophy', 'luz'], repe: ['film-strip', 'tie'], frases: ['talk', 'a'], cfg: ['gears', 'ace'], mas: ['paw-heart', 'f'], ves: ['clothes', 'som'], ropa: ['breastplate', 'ace'], espalda: ['angel-wings', 'ace'], aura: ['aura', 'tie'], estela: ['comet-spark', 'a'], rasgos: ['palette', 'luz'], dun: ['dungeon-gate', 'som'], camp: ['camping-tent', 'luz'],
  portal: ['magic-portal', 'tie'], tienda: ['shop', 'luz'], forja: ['anvil', 'f'], misiones: ['scroll-quill', 'luz'], mazmorra: ['dungeon-gate', 'som'], infierno: ['lava', '#ff6a5e'], oro: ['crown-coin', 'luz'], xp: ['star-medal', 'tie'], muerte: ['skull-crossed-bones', 'san'],
  pa: ['flat-star', 'tie'], pm: ['boot-prints', 'v'], vida: ['hearts', 'san'], turno: ['hourglass', 'luz'], auto: ['brain', 'tie'], vel: ['fast-forward-button', 'ace'], huir: ['run', 'san'], reto: ['bullseye', 'luz'], registro: ['open-book', 'ace'], candado: ['padlock', 'ace'], peligro: ['hazard-sign', 'f'],
  vit: ['hearts', 'san'], sab: ['open-book', 'som'], fue: ['biceps', 't'], int: ['brain', 'f'], sue: ['clover', 'a'], agi: ['sprint', 'v'], pow: ['fist', 'luz'], fl: ['bloody-sword', 'ace'], crit: ['bullseye', 'luz'], res: ['shield', 'hie'], ran: ['bow-arrow', 'v'], ini: ['running-shoe', 'tie'],
  oficios: ['stone-crafting', 't'], pedidos: ['notebook', 'vida'], jugadores: ['trade', 'tie'], puesto: ['price-tag', 't'], cobro: ['receive-money', 'luz'],
  liga0: ['gladius', '#d08a58'], liga1: ['spartan-helmet', '#c9d6ea'], liga2: ['laurel-crown', '#ffcf5c'], liga3: ['trophy-cup', '#6fe0cf'], liga4: ['cut-diamond', '#8ab6ff'], liga5: ['imperial-crown', '#ff86d0'],
  compas: ['musical-notes', 'luz'],
  t: ['stone-pile', 't'], f: ['flame', 'f'], a: ['drop', 'a'], v: ['whirlwind', 'v'], arma: ['sword-hilt', 'ace'], cura: ['health-normal', 'vida'], escudo: ['shield', 'hie'],
};
const FILA_TAL = ['luz', 'hie', 'v', 'tie', 'som']; // paleta de cada fila de talentos; la última toma la del rol
const PAL_ROL = { dano: 'f', tanque: 'hie', sanador: 'vida', apoyo: 'tie' };
// Paleta de un hechizo: la que diga su efecto visual o, si es '*', la del elemento con el que pega
function paletaDe(sp, el) {
  const p = sp.vfx && sp.vfx[1]; if (p && p !== '*') return p;
  const f = sp.fx.find(f => f.e) || {}, z = (sp.fx.find(f => f.fx) || { fx: [] }).fx.find(f => f.e) || {}, e = f.e || z.e; if (e) return e === '*' ? el : e;
  const k = sp.fx.map(f => f.k); return k.includes('heal') ? 'vida' : k.includes('shield') ? 'hie' : 'luz';
}
const casilla = (g, k) => { const L = LAMINAS[g]; return L && k in L.i ? [L, L.i[k]] : null; };
// Fondo CSS de un icono; g = lámina en la que está
function fondoIco(g, ico, pal) {
  const q = casilla(g, ico + '|' + pal) || casilla('comun', ico + '|' + pal); if (!q) return '';
  const [L, i] = q, f = Math.ceil(L.n / L.c); return `background-image:url(${L.f});background-size:${L.c * 100}% ${f * 100}%;background-position:${L.c > 1 ? i % L.c / (L.c - 1) * 100 : 0}% ${f > 1 ? (i / L.c | 0) / (f - 1) * 100 : 0}%`;
}
const icoHtml = (g, ico, pal, cls = '') => `<i class="ico ${cls}" style="${fondoIco(g, ico, pal)}" aria-hidden="true"></i>`;
const icoUi = (k, cls) => icoHtml('comun', ...(INTERFAZ[k] || INTERFAZ.cfg), cls);
const icoHechizo = (sp, cls, el, c = '') => icoHtml(cls, sp.ico, paletaDe(sp, el), c);
const icoEstado = id => { const e = EST[id] || {}; return icoHtml('comun', e.ico, e.c, 'est'); };
const icoForma = (w, t = 0, e = 'x') => icoHtml('armas', FIGURA_ARMA[w][t > 9 ? 1 : 0], e === 'x' ? 'ace' : e), icoObjeto = it => { const z = especial(it); if (z && z.ico) return z.ico(it); const w = it.s === 'arma' && formaVista(it); return w ? icoForma(w, it.t, it.e) : icoHtml('objetos', OBJETOS[it.s][it.t / 3 | 0], it.e === 'x' ? 'ace' : it.e); };
const dibujoMat = id => { const [r, i] = id.split('_'); return GEMAS[i] ? ['oficios', GEMAS[i].ico, GEMAS[i].c] : MAT[i] ? ['oficios', ...MAT[i][r].slice(1)] : PLATOS[i] ? ['oficios', PLATOS[i].ico, MAT.h[r][2]] : ELIXIRES[i] ? ['oficios', ELIXIRES[i].ico, ELIXIRES[i].el] : ['objetos', ...RECURSOS[r][i === 'b' ? 4 : i === 'j' ? 5 : i]]; }; // un plato lleva el color de su planta
const icoRecurso = id => icoHtml(...dibujoMat(id));
const icoTalento = (t, fila, cls, rol) => icoHtml(cls, t.ico, fila < 5 ? FILA_TAL[fila] : PAL_ROL[rol] || 'luz');
