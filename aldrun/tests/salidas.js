// Salidas del mapa: desde cualquier sitio, cada salida tiene su botón a la vista, sin nada de la interfaz encima, y al tocarlo se llega al mapa de al lado.
// node tests/salidas.js [movil|pc|tumbado]
const { chromium } = require('playwright'), path = require('path');
const T = { movil: { viewport: { width: 432, height: 805 }, hasTouch: true, isMobile: true }, tumbado: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, pc: { viewport: { width: 1280, height: 720 } } }, cual = process.argv[2] || 'movil';
let malas = 0; const ok = (c, t) => { console.log((c ? '  ok  ' : '  MAL ') + t); if (!c) malas++; };
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ ...T[cual], deviceScaleFactor: 1 })).newPage(), fallos = []; p.on('pageerror', e => fallos.push(e.stack.slice(0, 400)));
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => window.__aldrun && __aldrun.s.modo === 'titulo' && !__aldrun.s.ocupado, null, { timeout: 90000 });
  await p.evaluate(() => { __aldrun.quieto = 1; window.pideSenda = () => { }; G = partidaNueva(); G.opt.mus = G.opt.snd = 0; const de = (c, nm) => { const h = newHero(nm, c); h.lvl = 54; h.ele = 1; armadoRecomendado(h); return h; }; G.heroes = [de('baluarte', 'Bruno'), de('piromante', 'Lía'), de('saeta', 'Nil')]; G.party = [0, 1, 2]; G.r = 3; for (let i = 0; i < 2; i++) hist().p[i] = CAPITULOS[i].p.length; for (let i = 0; i < 4; i++) G.visto['r' + i] = 1; for (const k in CONSEJOS) G.visto['c_' + k] = 1; empieza(); });
  const av = s => p.evaluate(async s => { for (let i = 0; i < s * 20; i++) { __aldrun.cuadro(.05, 0); await new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); }); } }, s), hasta = async (f, a, seg = 40) => { const t = Date.now(); while (Date.now() - t < seg * 1000) { if (await p.evaluate(f, a)) return true; await av(.4); await p.waitForTimeout(4); } return false; };
  await hasta(() => modo === 'mundo' && !ocupado && !document.querySelector('#telon.cae')); await p.evaluate(() => { CH && cierraCharla(); PN && cierra(1); }); await av(.5);
  // En el campamento y en los ocho mapas de alrededor, con el grupo en cinco sitios y a las tres alturas de cámara
  const r = await p.evaluate(async () => {
    const mal = []; let n = 0, alto = 9; const espera = ms => new Promise(f => setTimeout(f, ms));
    for (let k = 0; k < 9; k++) {
      G.mx = k % 3; G.my = k / 3 | 0; await llega(null, { sinTelon: 1 }); MUN.grupos.forEach(g => g.t = 1e9);
      for (const cam of k % 4 ? [0] : [0, 1, 2]) {
        G.opt.cam = cam; talla(); if (!cam) alto = Math.min(alto, M3.C.el);
        for (const q of [{ x: 1, y: 1 }, { x: 13, y: 13 }, { x: 2, y: 11 }, { x: 11, y: 2 }, { x: 7, y: 7 }]) {
          const c = cercana(q); MUN.lider.x = MUN.lider.v.x = c.x; MUN.lider.y = MUN.lider.v.y = c.y; CAM.quieta = 0; CAM.salta = 1; estorboT = -1e4; __aldrun.cuadro(.01, 1); __aldrun.cuadro(.01, 1);
          const salen = Object.keys(EXITS).filter(haySalida); if (MUN.bordes.length !== salen.length) mal.push([k, 'faltan', salen.length - MUN.bordes.length]);
          for (const f of MUN.bordes) { n++; const e = document.elementFromPoint(f.x, f.y), o = apuntaMundo(f.x, f.y); if (!e || e.id !== 'cv' && e.id !== 'ov' && !e.contains($('cv'))) mal.push([k, cam, f.d, f.x | 0, f.y | 0, e ? e.id || e.className || e.tagName : 'fuera']); if (!o || o.t !== 'salida' || o.d !== f.d) mal.push([k, cam, f.d, 'no apunta a la salida', JSON.stringify(o && [o.t, o.d])]); }
          for (const f of MUN.bordes) for (const g of MUN.bordes) if (f.d < g.d && Math.hypot(f.x - g.x, f.y - g.y) < 40) mal.push([k, cam, f.d, g.d, 'pisados']);
        }
      } await espera(0);
    } delete G.opt.cam; talla(); return { mal: mal.slice(0, 12), n, alto };
  });
  ok(!r.mal.length, `${r.n} botones de salida, todos a la vista y sin nada encima ${JSON.stringify(r.mal)}`); ok(r.alto > .75, `la cámara mira desde arriba (${r.alto.toFixed(2)} radianes)`);
  // Tocar la salida de arriba lleva al mapa de arriba, y las demás a los suyos
  for (const [d, dx, dy] of [['norte', 0, -1], ['oeste', -1, 0], ['sur', 0, 1], ['este', 1, 0]]) {
    await p.evaluate(async () => { G.mx = G.my = 1; await llega(null, { sinTelon: 1 }); CAM.salta = 1; estorboT = -1e4; __aldrun.cuadro(.01, 1); __aldrun.cuadro(.01, 1); }); const f = await p.evaluate(d => MUN.bordes.find(f => f.d === d), d);
    if (cual === 'pc') await p.mouse.click(f.x, f.y); else await p.touchscreen.tap(f.x, f.y); const ya = await hasta(([x, y]) => G.mx === x && G.my === y && !ocupado, [1 + dx, 1 + dy]); ok(ya, `el botón del ${d} lleva al mapa del ${d}`);
  }
  ok(!fallos.length, 'sin errores ' + fallos.join('\n')); console.log(malas ? `${malas} mal` : 'Todo bien'); await b.close(); process.exit(malas ? 1 : 0);
})().catch(e => { console.log('FALLO', e.message.slice(0, 500)); process.exit(1); });
