// Entrar en línea desde la app: con un código, con uno equivocado, con la llave desde otro móvil, elegir entre dos partidas y salir. Ver tests/gente.js
//   node tests/entrada.js [codigo|otromovil|dospartidas] [carpeta para capturas]
const { fallos, espera, RedPropia, partida, persona, corre, hasta, enMundo, cabe, pasa } = require('./gente');
const nada = '', escribe = async (y, t) => { await y.p.fill('#codred', t); await y.pulsa('[data-a=entrared]'); }, dice = (y, re, n = 12) => hasta([y], y, 'que diga ' + re, r => new RegExp(r).test(document.body.innerText), re.source, n);
const portada = async y => { await y.p.goto(y.url, { waitUntil: 'domcontentloaded' }); await y.p.waitForFunction(() => window.__aldrun && __aldrun.s.modo === 'titulo' && !__aldrun.s.ocupado, null, { timeout: 40000 }); await y.st(() => { __aldrun.quieto = 1; }); };
const guardada = async (red, uid, f = d => true, n = 45) => { for (let i = 0; i < n * 5; i++) { const q = red.S.filas.get(`data/users/${uid}/save`); if (q && q.d && f(JSON.parse(q.d.json))) return JSON.parse(q.d.json); await espera(200); } throw Error('la partida no llega a la cuenta'); };
const uno = (b, red, n, save, talla = 'movil') => persona(b, red, n, talla, save, n, { libre: 1 });

async function codigo(b) {
  const red = new RedPropia(60), y = await uno(b, red, 'Lía', partida('Lía', 'saeta', 22)); red.S.codigos.set('amigos27', 1);
  try {
    await y.abre(); await hasta([y], y, 'el mundo', enMundo); await y.st(() => abre('sala')); await corre([y], .3); if (!/código de invitación/.test(await y.texto('#pbody'))) y.mal('no pide el código'); await cabe(y, 'la entrada'); await y.foto('entrada');
    await escribe(y, 'abc'); await dice(y, /no está completo/); await escribe(y, 'noexiste'); await dice(y, /no existe/); await cabe(y, 'el aviso'); await escribe(y, 'Amigos-27'); await hasta([y], y, 'la posada', () => EV.est === 'lista' && enSala(), null, 20); await corre([y], .5); await cabe(y, 'la posada'); await y.foto('dentro');
    const c = await y.st(() => JSON.parse(localStorage.getItem('aldrun-cuenta'))), ll = await y.st(() => llaveRed(RED.cta)); if (!c || !c.uid || !/^([a-z0-9]{5}-){5}[a-z0-9]{5}$/.test(ll)) y.mal('la llave no está bien: ' + ll); const g = await guardada(red, c.uid); if (g.heroes[0].name !== 'Lía') y.mal('se guarda otra partida');
    await y.st(() => { cierra(1); abre('cfg'); }); await corre([y], .3); if (!/Copiar mi llave/.test(await y.texto('#pbody'))) y.mal('no da la llave en Ajustes'); await cabe(y, 'los ajustes'); await y.foto('ajustes'); await y.st(() => cierra(1));
    const z = await uno(b, red, 'Noa', partida('Noa', 'filo', 15), 'pc'); await z.abre(); await hasta([z], z, 'el mundo', enMundo); await z.st(() => abre('red')); await escribe(z, 'amigos27'); await dice(z, /ya se ha usado/); if (await z.st(() => localStorage.getItem('aldrun-cuenta'))) z.mal('se queda con una cuenta que no existe'); await escribe(z, 'a'.repeat(30)); await dice(z, /llave no es correcta/); await cabe(z, 'la ventana'); await z.foto('llena');
    red.S.cae = 1; await escribe(z, 'amigos27'); await dice(z, /tienes internet/); red.S.cae = 0; await z.cierra();
    await y.st(() => { abre('cfg'); AC.salred(); }); await y.pulsa('#duda [data-yes]'); await y.p.waitForFunction(() => window.__aldrun && __aldrun.s.modo === 'titulo' && !localStorage.getItem('aldrun-cuenta'), null, { timeout: 30000 }); if (!/Jugar con tus amigos/.test(await y.texto('#portada'))) y.mal('al salir no se ofrece volver a entrar');
      for (const t of ['Lía', 'Noa', 'Noa']) { const i = fallos.findIndex(f => f.startsWith(t) && /status of 400/.test(f)); if (i < 0) fallos.push(t + ': falta un no del servidor'); else fallos.splice(i, 1); } // los tres códigos malos
  } catch (e) { fallos.push('codigo: ' + e.message.slice(0, 1200)); } await y.cierra(); red.S.cierra();
}
async function otromovil(b) { // un móvil nuevo, sin partida: con la llave aparece la de la cuenta
  const red = new RedPropia(60), c = red.S.cuenta('p-lia'), g = JSON.parse(partida('Lía', 'saeta', 44)); red.S.pon('data/users/p-lia/save', { json: JSON.stringify(g), ts: g.ts }); const y = await uno(b, red, 'Lía', nada);
  try {
    await portada(y); await y.foto('portada'); await cabe(y, 'la portada'); await y.pulsa('#portada [data-a="abre:red"]'); await corre([y], .2); await cabe(y, 'la ventana'); await y.foto('ventana'); await escribe(y, (c.id + c.pase).toUpperCase().replace(/(.{5})/g, '$1 ')); await hasta([y], y, 'ver su partida', () => !!nube.otra, null, 20); await y.st(() => { if (PN) cierra(1); }); await corre([y], .2); await y.foto('partida');
    await y.pulsa('[data-a="continua:1"]'); await hasta([y], y, 'el mundo', enMundo); if (await y.st(() => lider().lvl) !== 44) y.mal('entra con otra partida'); await y.st(() => { G.gold += 777; guarda(); }); const o = await y.st(() => G.gold); await guardada(red, 'p-lia', d => d.gold === o); await hasta([y], y, 'la posada', () => { if (EV.est === 'nada') abre('sala'); return EV.est === 'lista' && enSala(); }, null, 20);
  } catch (e) { fallos.push('otromovil: ' + e.message.slice(0, 1200)); } await y.cierra(); red.S.cierra();
}
async function dospartidas(b) { // en este móvil hay una recién empezada y en la cuenta, una muy avanzada: no se pisa la buena sin preguntar
  const red = new RedPropia(60), c = red.S.cuenta('p-teo'), g = JSON.parse(partida('Teo', 'baluarte', 120)); g.ts -= 864e5; red.S.pon('data/users/p-teo/save', { json: JSON.stringify(g), ts: g.ts }); const y = await uno(b, red, 'Teo', partida('Nuevo', 'filo', 3), 'pc');
  try {
    await y.abre(); await hasta([y], y, 'el mundo', enMundo); await y.st(() => abre('red')); await escribe(y, c.id + c.pase); await hasta([y], y, 'saber que hay otra', () => !!nube.otra, null, 20); await y.st(() => { cierra(1); G.gold += 5; guarda(); }); await espera(2500); if (JSON.parse(red.S.filas.get('data/users/p-teo/save').d.json).heroes[0].name !== 'Teo') y.mal('pisa la partida de la cuenta');
    await portada(y); await hasta([y], y, 'verla en la portada', () => !!nube.otra, null, 20); await y.foto('dos'); await cabe(y, 'la portada'); await y.pulsa('[data-a=continua]'); await dice(y, /se perderá/); await y.foto('pregunta'); await y.pulsa('#duda [data-no]'); await corre([y], .3); if (await y.st(() => modo) !== 'titulo') y.mal('entra sin confirmar'); await y.pulsa('[data-a="continua:1"]'); await hasta([y], y, 'el mundo', enMundo); if (await y.st(() => lider().name) !== 'Teo') y.mal('no abre la de la cuenta');
  } catch (e) { fallos.push('dospartidas: ' + e.message.slice(0, 1200)); } await y.cierra(); red.S.cierra();
}
pasa({ codigo, otromovil, dospartidas });
