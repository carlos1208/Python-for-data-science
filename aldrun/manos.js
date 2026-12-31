// Manos: qué empuña cada héroe según la forma de su arma (armas.js) y cómo la guarda para sacar la herramienta de su oficio.
// p: piezas del modelo de base («>l», en la otra mano). cose: piezas hechas por código, cosidas al cuerpo para que no cuesten un dibujo aparte. x: lo que va suelto porque ha de quedar derecho o se mueve.
// alt: qué gesto hace al atacar y cómo espera con ella en la mano. detras: cómo cuelga de la espalda o del cinto mientras recoge.
const MANOS = (() => {
  const { hace, junta } = ROPA, DE = 21, PI = Math.PI, tubo = (a, b, h, x, y, z, c, cod = 0, gr = .25, n = 8) => tinte(mueve(new T3.CylinderGeometry(a, b, h, n), x, y, z), c, cod, gr), bolita = (r, x, y, z, c, cod = 0, s = [1, 1, 1]) => tinte(mueve(new T3.SphereGeometry(r, 10, 8), x, y, z, 0, 0, 0, s), c, cod, .2);
  // Los tonos del arma: los del conjunto que lleve puesto o, si no lleva, hierro, cuero y latón
  const tonos = (m, q) => ({ metal: m ? m.metal : '#cfd9e6', cuero: m ? m.cuero : '#6b4327', oro: m ? m.adorno : '#e0b24a', tela: m ? m.tela2 : '#7a4a2a', luz: m ? m.luz : '#ffe08a', cod: q > 3 ? 2 : q > 1 ? 5 : 1 });
  const maza = c => { const l = [tubo(.03, .036, .92, 0, .2, 0, c.cuero), tubo(.05, .05, .07, 0, -.27, 0, c.oro, 1), tubo(.06, .045, .1, 0, .6, 0, c.oro, 1), bolita(.13, 0, .8, 0, c.metal, c.cod), tinte(new T3.ConeGeometry(.05, .16, 8).translate(0, 1.0, 0), c.oro, 1)]; for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; l.push(tinte(plano(mueve(new T3.CylinderGeometry(.13, .05, .3, 4), Math.cos(a) * .15, .8, Math.sin(a) * .15, 0, -a, 0, [.62, 1, .2])), c.metal, c.cod)); } for (let i = 0; i < 4; i++) l.push(tubo(.042, .042, .022, 0, -.12 + i * .07, 0, c.tela)); return l; };
  const estoque = c => { const l = [tinte(new T3.CylinderGeometry(.004, .024, 1.36, 4).scale(1, 1, .6).translate(0, .82, 0), c.metal, c.cod, .1), tinte(new T3.SphereGeometry(.13, 14, 7, 0, 7, 0, 1.45).scale(1, .75, 1).translate(0, .06, 0), c.oro, 1), tubo(.024, .028, .24, 0, -.04, 0, c.cuero), bolita(.042, 0, -.18, 0, c.oro, 1), tinte(mueve(new T3.CylinderGeometry(.014, .014, .42, 6), 0, .1, 0, 0, 0, PI / 2), c.oro, 1), bolita(.028, .21, .1, 0, c.luz, 2), bolita(.028, -.21, .1, 0, c.luz, 2)]; l.push(tinte(mueve(new T3.TorusGeometry(.13, .012, 5, 14, PI), 0, -.04, 0, 0, 0, -PI / 2, [.95, 1, 1]), c.oro, 1)); return l; };
  const tira = (pts, r, c, cod, n = 18) => tinte(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 6), c, cod, .2);
  const arco = c => { // la panza hacia delante y la cuerda hacia quien tira
    const l = [tubo(.042, .042, .24, 0, 0, 0, c.cuero), tubo(.05, .05, .03, 0, .13, 0, c.oro, 1), tubo(.05, .05, .03, 0, -.13, 0, c.oro, 1)];
    for (const s of [1, -1]) l.push(tira([[0, .1 * s, 0], [0, .34 * s, .03], [0, .6 * s, -.06], [0, .8 * s, -.2], [0, .93 * s, -.2], [0, 1.0 * s, -.12]], .03, c.metal, c.cod === 1 ? 0 : c.cod), tinte(mueve(new T3.ConeGeometry(.036, .13, 6), 0, 1.03 * s, -.09, s > 0 ? .5 : PI - .5), c.oro, 1), bolita(.034, 0, .34 * s, .05, c.luz, 2));
    l.push(tinte(mueve(new T3.CylinderGeometry(.007, .007, 1.8, 4), 0, 0, -.2), '#fff3d8', 0, 0)); return l;
  };
  // La varita: corta, con su mango y la punta que da el color de la clase
  const VARA = { piromante: ['#5a2f22', '#ff8a2a'], savia: ['#7a5a34', '#9aff7a'], cronista: ['#3a4470', '#7fe3ff'] }, vara = (c, cls) => { const [m, l] = VARA[cls] || [c.cuero, c.luz]; return [tubo(.02, .034, .74, 0, .3, 0, m, 0, .4), tubo(.042, .036, .2, 0, 0, 0, c.cuero), tubo(.046, .046, .03, 0, .11, 0, c.oro, 1), bolita(.044, 0, -.12, 0, c.oro, 1), tinte(mueve(new T3.TorusGeometry(.07, .014, 5, 14), 0, .72, 0), c.oro, 1), tinte(plano(new T3.OctahedronGeometry(.085, 0).scale(.75, 1.35, .75).translate(0, .74, 0)), l, 2, .1), ...[.24, .38, .52].map((y, i) => tubo(.032 - i * .003, .034 - i * .003, .018, 0, y, 0, c.oro, 1))]; };
  // Lo que corona el bastón de cada clase, para que no lleven todos el mismo
  const REMATE = {
    savia: c => [...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * PI * 2; return tinte(mueve(new T3.SphereGeometry(.1, 7, 5), Math.cos(a) * .16, .06 + i % 2 * .1, Math.sin(a) * .16, 0, -a, .7, [1.5, .28, .7]), i % 2 ? '#5fae5a' : '#8fd06a', 0, .3); }), bolita(.1, 0, .12, 0, c.luz, 2)],
    cronista: c => [tinte(new T3.TorusGeometry(.24, .024, 7, 26).translate(0, .16, 0), c.oro, 1), tinte(new T3.TorusGeometry(.17, .012, 6, 22).rotateY(1.2).translate(0, .16, 0), c.oro, 1), tinte(plano(new T3.OctahedronGeometry(.1, 0).scale(.8, 1.3, .8).translate(0, .16, 0)), c.luz, 2)],
    domador: c => [...[1, -1].map(s => tinte(new T3.TubeGeometry(new T3.CatmullRomCurve3([[0, 0, 0], [.16 * s, .06, 0], [.27 * s, .2, 0], [.24 * s, .4, 0]].map(p => V(...p))), 10, .034, 6), '#f1e3c8', 0, .2)), bolita(.1, 0, .08, 0, c.luz, 2), ...[-.2, 0, .2].map((x, i) => tinte(mueve(new T3.SphereGeometry(.05, 6, 5), x * .7, -.24 - i % 2 * .06, .05, 0, 0, x, [.7, 2.6, .3]), i % 2 ? c.tela : c.oro))],
    runico: c => [tinte(plano(new T3.CylinderGeometry(.17, .13, .3, 6).translate(0, .14, 0)), '#5d6b78', 0, .3), ...[0, 1, 2].map(i => tinte(mueve(new T3.BoxGeometry(.035, .18, .02), Math.sin(i * 2.094) * .15, .14, Math.cos(i * 2.094) * .15, 0, i * 2.094, i % 2 ? .4 : -.4), c.luz, 2, 0))],
  };
  const color = a => tonos(a.look.v.arma > 0 ? a.look.tonoArma : null, a.look.v.q), carcaj = a => { if (a.look.v.espalda) return; const q = fijo3('quiver'); enHueso(a, 'chest', q, .16, .3, -.36); q.rotation.set(.1, .2, .5); };
  const baston = a => { const b = a.suelto = empuna(a, suelta(a, '2H_Staff'), a.look.cls === 'piromante' ? giro(.12, 0, .34) : giro(.1, 0, .2)), f = REMATE[a.look.cls]; if (a.look.cls === 'piromante') { const f = llama(); f.position.y = 1.32; f.scale.setScalar(1.3); b.add(f); gira(a, f); } else if (f) { const o = pieza(une(f(color(a)))); o.position.y = 1.16; b.add(o); } }, varita = a => { a.suelto = empuna(a, pieza(une(vara(color(a), a.look.cls))), giro(.75, 0, -.1), 0, 0, 0, 1.15); };
  // El arco no sigue a la muñeca: queda siempre de pie, mirando adonde mira quien lo lleva; si cae, cae con su pecho
  const Q1 = new T3.Quaternion(), Q2 = new T3.Quaternion(), LADEO = giro(.12, 0, -.16);
  const arcoEnPie = a => { const o = enHueso(a, 'handslot.l', pieza(une(arco(color(a)))), 0, .02, 0); a.suelto = o; const f = a.tick; a.tick = (dt, t) => { if (f) f(dt, t); if (a.vaina) return; o.parent.getWorldQuaternion(Q1).invert(); (a.oa && a.fin > 1e8 ? a.B.chest : a.c).getWorldQuaternion(Q2); o.quaternion.copy(Q1.multiply(Q2).multiply(LADEO)); }; };
  const F = {
    ee: { p: ['1H_Sword', 'Badge_Shield'], alt: { attack: 'slice', cast: 'block' } },
    ge: { p: ['1H_Sword', '1H_Sword>l'], alt: { attack: 'dual' } },
    ma: { p: ['2H_Sword'], alt: { attack: 'slice2', idle: 'idle2' } },
    ha: { p: ['2H_Axe'], alt: { attack: 'chop2', idle: 'idle2' } },
    hg: { p: ['1H_Axe', '1H_Axe>l'], alt: { attack: 'dual2' } },
    hr: { p: ['1H_Axe', 'Barbarian_Round_Shield'], alt: { attack: 'chop' } },
    mz: { p: ['Round_Shield'], cose: [[DE, 'maza', maza]], alt: { attack: 'chop' } },
    ba: { p: [], x: baston, alt: { attack: 'cast' } },
    va: { p: ['Spellbook'], x: varita, alt: { attack: 'cast' } },
    bp: { p: ['2H_Crossbow'], x: carcaj, alt: { attack: 'shoot', idle: 'idle2', shoot: 'shoot' } },
    bg: { p: ['1H_Crossbow', '1H_Crossbow>l'], alt: { attack: 'shoot', shoot: 'shoot' } },
    ar: { p: [], x: a => { carcaj(a); arcoEnPie(a); }, alt: { attack: 'shoot', shoot: 'shoot' } },
    dg: { p: ['Knife', 'Knife_Offhand'], alt: { attack: 'dual' } },
    ed: { p: ['Knife_Offhand'], cose: [[DE, 'estoque', estoque]], alt: { attack: 'stab' } },
    ca: { p: [], x: a => a.suelto = empuna(a, cartas(ROPA.MODA[a.look.v.arma]), giro(-.25, 0, 0), 0, .02, .1, 1.05), alt: { attack: 'throw' } },
  };
  // ---- Guardar el arma y sacar la herramienta ----
  // Dónde cuelga cada cosa: hueso, sitio y giro. Lo que no está aquí (los naipes) se va al bolsillo
  const CRUZ = ['chest', [.02, .3, -.54], [0, 0, 2.55]], CRUZ2 = ['chest', [-.02, .3, -.58], [0, 0, -2.55]], CINTO = ['hips', [-.36, .1, -.04], [PI - .35, 0, -.12]], CINTO2 = ['hips', [.36, .1, -.04], [PI - .35, 0, .12]], ESPALDA = ['chest', [0, .16, -.56], [0, PI, 0]];
  const DETRAS = { '1H_Sword': CRUZ, '1H_Sword>l': CRUZ2, '2H_Sword': ['chest', [.2, .62, -.56], [0, 0, 2.6]], '1H_Axe': ['chest', [.16, -.1, -.56], [0, 0, .5]], '1H_Axe>l': ['chest', [-.16, -.1, -.60], [0, PI, -.5]], '2H_Axe': ['chest', [.3, -.2, -.58], [0, 0, .55]], Knife: CINTO, Knife_Offhand: CINTO2, Badge_Shield: ESPALDA, Round_Shield: ESPALDA, Barbarian_Round_Shield: ESPALDA, Spellbook: ['hips', [.42, -.02, 0], [0, 0, -1.35]], Spellbook_open: ['hips', [.42, .1, 0], [0, 0, -1.35]], '1H_Crossbow': ['hips', [-.4, -.02, 0], [PI / 2, 0, 0]], '1H_Crossbow>l': ['hips', [.4, -.02, 0], [PI / 2, 0, 0]], '2H_Crossbow': ['chest', [.1, .3, -.64], [PI / 2, .6, 0]], maza: ['chest', [.18, -.1, -.66], [0, 0, .5]], estoque: CINTO, ba: ['chest', [.02, .1, -.60], [0, 0, .5]], va: CINTO, ar: ['chest', [0, .25, -.62], [0, 0, .5]] };
  // Las herramientas de recoger. Suben de hechura con el nivel del oficio: piedra, hierro, acero, oro y cristal
  const HECHURA_UTIL = [['#8d8a86', 0, '#8a5c34', '#6b4a30'], ['#9aa3ae', 1, '#8a5c34', '#6b4327'], ['#dfe8f2', 1, '#7a4a2a', '#3f6fb0'], ['#ffd257', 1, '#6b3a2a', '#c23b4a'], ['#8ff0ff', 5, '#5a4a8a', '#ffd257']];
  const mango = (h, c, r = .036) => [tubo(r, r * 1.12, h, 0, h / 2 - .2, 0, c[2], 0, .4), tubo(r * 1.25, r * 1.25, .16, 0, -.08, 0, c[3]), bolita(r * 1.35, 0, -.2, 0, c[3])];
  const UTIL3 = {
    m: c => [...mango(1.0, c), tinte(new T3.BoxGeometry(.15, .13, .11).translate(0, .8, 0), c[3], 1), ...[1, -1].map(s => tinte(plano(new T3.TubeGeometry(new T3.CatmullRomCurve3([[0, .82, 0], [.2 * s, .82, 0], [.38 * s, .74, 0], [.5 * s, .6, 0]].map(p => V(...p))), 8, .05, 5)), c[0], c[1], .3)), ...[1, -1].map(s => tinte(plano(mueve(new T3.ConeGeometry(.052, .16, 5), .535 * s, .53, 0, 0, 0, s > 0 ? -2.55 : 2.55)), claro(c[0], .3), c[1]))],
    l: c => [...mango(1.0, c), tinte(new T3.BoxGeometry(.13, .2, .1).translate(0, .74, 0), c[3], 1), tinte(plano(mueve(new T3.CylinderGeometry(.36, .36, .07, 12, 1, false, .95, 1.25), -.02, .74, 0, PI / 2, 0, 0)), c[0], c[1], .2), tinte(plano(new T3.BoxGeometry(.12, .12, .1).translate(-.11, .74, 0)), c[0], c[1])],
    h: c => [...mango(.42, c, .032), tinte(plano(mueve(new T3.TorusGeometry(.3, .042, 4, 16, 3.5), .3, .3, 0, 0, 0, -.35, [1, 1, .4])), c[0], c[1], .3), tubo(.045, .045, .05, 0, .23, 0, c[3], 1)],
    z: c => [...mango(1.0, c), tubo(.05, .044, .14, 0, .78, 0, c[3], 1), tinte(plano(mueve(new T3.CylinderGeometry(.17, .19, .3, 8, 1), 0, .95, 0, 0, 0, 0, [1, 1, .28])), c[0], c[1], .3), tinte(plano(mueve(new T3.ConeGeometry(.17, .22, 8), 0, 1.2, 0, 0, 0, 0, [1, 1, .28])), c[0], c[1], .3)],
  };
  const cuelga = (a, o, k, L) => { const d = DETRAS[k]; if (!d) return; const [h, [x, y, z], g] = d; enHueso(a, h, o, x, y, z, k.includes('Shield') ? .92 : .86); o.quaternion.copy(giro(...g)); L.push(o); };
  function guarda(a, util, nv = 1) { // el arma pasa a la espalda o al cinto, y a la mano, la herramienta: m pico, l hacha, h hoz, z pala
    if (a.vaina || !a.look.w) return; const w = a.look.w, L = [], s = a.suelto, B = a.B, W = a.vaina = { L, s: s && { o: s, de: s.parent, p: s.position.clone(), q: s.quaternion.clone(), k: s.scale.clone() } };
    for (const p of MANOS.piezas(w, a.look.cls)) cuelga(a, trazada(a, pieza(rigida(a, p), {})), p, L); for (const [, n, f] of F[w].cose || []) cuelga(a, trazada(a, pieza(une(f(color(a))))), n, L);
    if (s) { if (DETRAS[w]) cuelga(a, s, w, []); else s.visible = false; } for (const h of ['handslot.l', 'handslot.r']) { W[h] = B[h].scale.clone(); B[h].scale.setScalar(.001); }
    if (util) { const c = HECHURA_UTIL[gradoUtil(nv)], o = W.util = trazada(a, pieza(une(UTIL3[util](c)))), m = B['handslot.r']; o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.setScalar(1.12); B['hand.r'].add(o); }
    a.bn = null; a.base('idle');
  }
  const trazada = (a, m) => { if (a.traz) trazaPieza(m); return m; }, tira_ = o => { o.removeFromParent(); o.traverse(m => { if (!m.geometry) return; if (m.userData.trazo) return sueltaMat(m.material); if (!m.geometry.userData.comun) m.geometry.dispose(); sueltaMat(m.material); }); };
  function saca(a) { // y al acabar, cada cosa vuelve a su mano
    const W = a.vaina; if (!W) return; a.vaina = null; W.L.forEach(tira_); if (W.util) tira_(W.util); if (W.s) { const { o, de, p, q, k } = W.s; de.add(o); o.position.copy(p); o.quaternion.copy(q); o.scale.copy(k); o.visible = true; } for (const h of ['handslot.l', 'handslot.r']) a.B[h].scale.copy(W[h]); a.bn = null; a.base('idle');
  }
  const LIBRO = { cronista: 'Spellbook_open' }; // el Cronista lo lleva abierto
  return {
    F, guarda, saca, piezas: (w, cls) => F[w].p.map(p => p === 'Spellbook' && LIBRO[cls] || p), alt: w => F[w].alt, extra: (w, a) => F[w].x && F[w].x(a),
    cose: (w, v, m, k) => (F[w].cose || []).map(([j, n, f]) => [j, hace([n, k, v.arma, v.q].join(), () => junta(une(f(tonos(v.arma > 0 ? m : null, v.q)))))]),
  };
})();
