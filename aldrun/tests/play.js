// Juega en un navegador real: crea héroe, camina, combate a mano y en automático. Uso: node tests/play.js [carpeta de capturas] [pc|movil|panel]
const { chromium } = require('playwright'), path = require('path'), errs = [], out = process.argv[2] || require('os').tmpdir();
(async () => {
  const b = await chromium.launch();
  const run = async (name, vp, touch) => {
    const x = await b.newContext({ viewport: vp, hasTouch: !!touch }), p = await x.newPage(); p.setDefaultTimeout(6000); const shot = n => p.screenshot({ path: `${out}/${name}-${n}.png` });
    p.on('pageerror', e => errs.push(name + ': ' + e.stack)); p.on('console', m => m.type() === 'error' && !/Failed to load|ERR_/.test(m.text()) && errs.push(name + ': ' + m.text()));
    await p.goto('file://' + path.join(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500); await shot('1portada');
    const st = f => p.evaluate(f);
    await p.click('[data-t=new]'); await p.click('[data-c=piromante]'); await p.waitForTimeout(150); await shot('2clases'); await p.fill('#hname', '<b>Lía'); await p.click('[data-ok]'); await p.waitForTimeout(300); await shot('3campamento');
    await st(() => { __aldrun.s.G.opt.spd = 3; __aldrun.travel(0, 0, 1); }); await p.waitForTimeout(200); await shot('4zona');
    const g = await st(() => { const g = __aldrun.s.W0.groups[0]; return __aldrun.cell(g.vx, g.vy); }); await p.mouse.click(g[0], g[1] - 8); await p.waitForTimeout(150); await shot('5grupo'); await p.click('[data-atk]');
    await p.waitForFunction(() => __aldrun.s.F, null, { timeout: 15000 }); await shot('6colocar'); await p.click('[data-a=fight]');
    await p.waitForFunction(() => { const s = __aldrun.s; return s.F && !s.busy && s.F.cur.hero && s.REACH; }, null, { timeout: 20000 });
    // mover a mano y lanzar un hechizo a mano
    const mv = await st(() => { const s = __aldrun.s, u = s.F.cur, f = s.F.units.find(w => w.side), n = [...s.REACH.values()].filter(n => n.d).sort((a, b) => Math.abs(a.x - f.x) + Math.abs(a.y - f.y) - Math.abs(b.x - f.x) - Math.abs(b.y - f.y))[0]; return { c: __aldrun.cell(n.x, n.y), x: n.x, y: n.y }; });
    await p.mouse.click(...mv.c); await p.waitForFunction(() => !__aldrun.s.busy); const pos = await st(() => { const u = __aldrun.s.F.cur; return [u.x, u.y]; }); if (pos[0] !== mv.x || pos[1] !== mv.y) errs.push(name + ': no se movió');
    await p.click('#bar [data-s="0"]'); await p.waitForTimeout(80);
    const q = await st(() => { const s = __aldrun.s; const f = s.F.units.find(w => w.side && !w.dead && s.SEL.cells.some(c => c.ok && c.x === w.x && c.y === w.y)); return f && { c: __aldrun.cell(f.x, f.y), hp: f.hp, id: f.id }; });
    if (q) { await p.mouse.move(...q.c); await p.waitForTimeout(80); await shot('7apuntar'); await p.mouse.click(...q.c); await p.waitForTimeout(700); if (!await st(`(()=>{const s=__aldrun.s;const u=s.F&&s.F.units.find(u=>u.id===${q.id});return !u||u.hp<${q.hp}})()`)) errs.push(name + ': el hechizo no hizo daño'); } else await shot('7sin-alcance');
    await p.click('[data-a=auto]'); await p.waitForFunction(() => !__aldrun.s.F, null, { timeout: 60000 }); await p.waitForTimeout(200); await shot('8fin'); await p.click('#pbody [data-a=close]');
    // partida avanzada: grupo de tres, nivel alto, todos los paneles y un jefe
    await st(() => { const G = __aldrun.s.G; for (const c of ['baluarte', 'savia']) G.heroes.push({ ...newHero(c, c, CLS[c].col, '#efd27a'), skin: '#d39a6a' }); G.party = [0, 1, 2]; G.gold = 99999; for (const h of G.heroes) { h.lvl = 175; h.pts = 870; for (const s in SLOTS) h.eq[s] = { t: 17, s, e: CLS[h.cls].els[0], q: 2 }; } for (let i = 0; i < 30; i++) G.inv.push(rollItem(160, Math.random)); for (let r = 0; r < 10; r++) for (let i = 0; i < 4; i++) G.res[r + '_' + i] = 9; __aldrun.travel(8); });
    for (const k of ['pj', 'spells', 'inv', 'shop', 'craft', 'quests', 'map', 'team', 'cfg', 'dun']) { await st(`__aldrun.P.${k}()`); await p.waitForTimeout(80); await shot('p-' + k); const ov = await st(() => { const b = document.querySelector('#pbody'); return b.scrollWidth - b.clientWidth; }); if (ov > 1) errs.push(`${name}: ${k} se desborda ${ov}px`); }
    await st(() => { __aldrun.P.pj(); }); await p.click('[data-rec]'); await p.click('#pclose');
    await st(() => __aldrun.dungeon(3)); await p.click('[data-a=auto]'); await p.click('[data-a=fight]'); await p.waitForTimeout(3500); await shot('9jefe');
    await p.waitForFunction(() => !__aldrun.s.F, null, { timeout: 60000 }); await p.waitForTimeout(150); await shot('10jefefin'); console.log(name, await p.textContent('#ptitle'));
    if (await p.$('#pbody canvas') && !await st(() => [...document.querySelectorAll('#pbody canvas')].every(c => c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3]))) errs.push(name + ': retratos vacíos');
    await p.click('#pclose'); await st(() => { __aldrun.travel(0); __aldrun.dungeon(1); }); await p.click('[data-a=fight]'); await p.click('[data-a=flee]'); await p.click('[data-yes]'); await p.click('#pclose'); // rendirse en plena animación
    await st(() => __aldrun.dungeon(1)); await p.click('[data-a=auto]'); await p.click('[data-a=fight]');
    for (let i = 2; i < 4; i++) { await p.click('[data-a=room]', { timeout: 30000 }); await p.click('[data-a=fight]'); }
    await p.waitForFunction(() => !__aldrun.s.F && __aldrun.s.G.kills['0_b'], null, { timeout: 30000 });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(200); if (!await p.$('[data-t=go]')) errs.push(name + ': no guardó'); else { await p.click('[data-t=go]'); await p.waitForTimeout(200); }
    await x.close();
  };
  const V = { pc: [{ width: 1280, height: 760 }], movil: [{ width: 390, height: 800 }, 1], panel: [{ width: 720, height: 800 }] }, only = process.argv[3];
  await Promise.all((only ? [only] : Object.keys(V)).map(k => run(k, ...V[k])));
  await b.close(); console.log(errs.length ? errs.join('\n') : 'Sin errores'); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e, errs.join('\n')); process.exit(1); });
