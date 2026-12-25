// Mascotas: especies, huevos, nido, crecimiento, trucos y a quién acompañan. No toca la pantalla: se prueba en Node (tests/mascotas.js).
// G.mas = { l: { especie: { n nombre, x puntos, c pelaje que lleva, cs pelajes conseguidos (bits), t truco elegido, b raciones en la barriga, m si ya se la ha acariciado } }, hv: huevos del nido [{ e especie, c pelaje, k victorias que faltan }], n: victorias sin encontrar huevo }
// Cada héroe lleva como mucho una (h.mas = especie). Quien llega en una carta trae la suya en h.masc. En la arena y en los duelos acompañan, pero no ayudan.
const NIDO = { huevos: 6, calor: 3, k: [4, 7], barriga: 4 }, ETAPA = [0, 40, 140], ETAPAS = ['Cría', 'Joven', 'Adulta'], RACION = { suya: 4, otra: 2, jefe: 15, dulce: [12, 7] };
const PELAJES = [{ n: 'Natural', p: 62 }, { n: 'Nevada', p: 16, c: ['#f1f6ff', '#b4cbea', '#7f9fd0'] }, { n: 'Nocturna', p: 14, c: ['#3b3568', '#8f7ae0', '#ff8ad0'] }, { n: 'Dorada', p: 8, c: ['#f6bd34', '#fff1b8', '#c9761c'] }];
// r región, b si sale del jefe, el elemento, tr los dos trucos (el segundo, al hacerse joven). Su figura está en aspecto.js
const MASCOTAS = {
  jal: { n: 'Jalatín', r: 0, el: 'a', tr: ['caparazon', 'lametazo'], d: 'Tiembla cuando está contento, y casi siempre lo está.' }, zor: { n: 'Zorrillo', r: 0, b: 1, el: 't', tr: ['mordisco', 'rebusca'], d: 'Esconde cosas y luego se sorprende al encontrarlas.' },
  buh: { n: 'Buhíto', r: 1, el: 'v', tr: ['husmea', 'animo'], d: 'Sabe muchísimo. Se le olvida casi todo antes de contarlo.' }, cer: { n: 'Cervatillo', r: 1, b: 1, el: 't', tr: ['lametazo', 'topetazo'], d: 'Donde pisa crece musgo, así que nunca se pierde.' },
  pin: { n: 'Pincitas', r: 2, el: 'a', tr: ['topetazo', 'puas'], d: 'Anda de lado incluso cuando va de frente.' }, med: { n: 'Burbujo', r: 2, b: 1, el: 'a', tr: ['escarcha', 'limpieza'], d: 'Nadie sabe cuántos ojos tiene. Él dice que los justos.' },
  mur: { n: 'Murcielín', r: 3, el: 'v', tr: ['mordisco', 'husmea'], d: 'Duerme boca abajo. Tú también, según él.' }, gui: { n: 'Guijarro', r: 3, b: 1, el: 't', tr: ['caparazon', 'puas'], d: 'Pesa lo que pesa una casa pequeña y pide que lo cojan en brazos.' },
  ran: { n: 'Ranita', r: 4, el: 'a', tr: ['lametazo', 'escarcha'], d: 'Opina de todo con la misma palabra.' }, bru: { n: 'Brujilla', r: 4, b: 1, el: 'a', tr: ['chispa', 'limpieza'], d: 'Su primer hechizo fue el sombrero. No ha vuelto a quitárselo.' },
  esc: { n: 'Escarabeo', r: 5, el: 'f', tr: ['rebusca', 'puas'], d: 'Todo lo que brilla es suyo hasta que se demuestre lo contrario.' }, cal: { n: 'Calaverín', r: 5, b: 1, el: 't', tr: ['vigilia', 'grunido'], d: 'No recuerda de quién era. Tampoco le importa.' },
  cop: { n: 'Copo', r: 6, el: 'a', tr: ['grunido', 'brinco'], d: 'Persigue su propio aliento cuando hace frío.' }, yet: { n: 'Yetín', r: 6, b: 1, el: 't', tr: ['caparazon', 'escarcha'], d: 'Da abrazos de los que hay que recuperarse.' },
  tri: { n: 'Tricerín', r: 7, el: 't', tr: ['topetazo', 'caparazon'], d: 'Primero embiste y luego pregunta. No pregunta nunca.' }, rex: { n: 'Rexito', r: 7, b: 1, el: 'v', tr: ['mordisco', 'grunido'], d: 'Se cree enorme. Con el tiempo tendrá razón.' },
  dia: { n: 'Diablillo', r: 8, el: 'f', tr: ['ascua', 'chispa'], d: 'Promete portarse bien con los dedos cruzados.' }, dra: { n: 'Dragoncito', r: 8, b: 1, el: 'f', tr: ['ascua', 'animo'], d: 'Estornuda fuego. Pide perdón después.' },
  sus: { n: 'Susurro', r: 9, el: 'v', tr: ['grunido', 'brinco'], d: 'Es lo que quedó de una palabra que nadie terminó de decir.' }, pag: { n: 'Paginilla', r: 9, b: 1, el: 'v', tr: ['chispa', 'vigilia'], d: 'Una hoja suelta de la Crónica. Ha decidido escribirse sola.' },
}, ESPECIES = Object.keys(MASCOTAS);

// ---- Trucos: lo que hace en combate, siempre por su cuenta. cada: turnos de su dueño entre una vez y la siguiente; cu: al empezar el turno («turno») o al acabarlo («fin»); f devuelve si ha podido ---
const porEt = (l, et) => l[Math.min(et, l.length - 1)], cercano = (f, u, r) => f.enemigos(u, r).sort((a, b) => dist(u, a) - dist(u, b) || a.hp / a.mhp - b.hp / b.mhp)[0], conMal = w => w.buffs.some(b => b.s === 'est' && EST[b.id].malo || b.s === 'dot' || b.s !== 'est' && b.s !== 'sh' && b.v < 0), hazTruco = (f, u, w) => f.ev.push({ t: 'masco', u, w, k: u.masc && u.masc.tr });
const TRUCOS = {
  mordisco: { n: 'Mordisco', ico: 'fangs', c: 'san', r: 'dano', cada: [2], cu: 'fin', p: [1.5, 2, 2.6], d: v => `Muerde al enemigo más cercano, si está a 4 casillas o menos: ${v} de daño de su elemento.`, f(f, u, v, el) { const w = cercano(f, u, 4); if (!w) return; hazTruco(f, u, w); f.pega(u, w, v, el); return 1; } },
  topetazo: { n: 'Topetazo', ico: 'bull-horns', c: 't', r: 'dano', cada: [2], cu: 'fin', p: [1.1, 1.5, 2], d: v => `Embiste a un enemigo pegado a su dueño y lo aparta una casilla: ${v} de daño, y más si choca.`, f(f, u, v, el) { const w = cercano(f, u, 1); if (!w) return; hazTruco(f, u, w); f.pega(u, w, v, el); if (!w.dead && !f.over) f.shove(u, w, 1); return 1; } },
  ascua: { n: 'Ascua', ico: 'fluffy-flame', c: 'f', r: 'dano', cada: [3], cu: 'fin', k: [1, 2, 3], d: k => `Le escupe fuego al enemigo más cercano, a 5 casillas o menos: ${k} de Quemado.`, f(f, u, k) { const w = cercano(f, u, 5); if (!w) return; hazTruco(f, u, w); f.pon(u, w, 'quemado', k, 2, { e: 'f' }); return 1; } },
  puas: { n: 'Púas', ico: 'spikes', c: 'ace', r: 'dano', p: [.5, .7, .95], d: v => `Cuando pegan a su dueño desde la casilla de al lado, devuelve ${v} de daño. Hasta 2 veces por ronda.`, x: v => ({ turno(f, u) { u.mem.pua = 0; }, herido(f, u, c) { if (!c.src || c.src.dead || c.src.side === u.side || dist(u, c.src) !== 1 || (u.mem.pua || 0) > 1) return; u.mem.pua = (u.mem.pua || 0) + 1; hazTruco(f, u, c.src); f.pega(u, c.src, v, u.masc.el); } }) },
  escarcha: { n: 'Escarcha', ico: 'snowflake-1', c: 'hie', r: 'apoyo', cada: [3], cu: 'fin', p: [.7, 1.1, 1.6], d: v => `Sopla frío al enemigo más cercano, a 5 casillas o menos: ${v} de daño de agua y 1 de Helado.`, f(f, u, v) { const w = cercano(f, u, 5); if (!w) return; hazTruco(f, u, w); f.pega(u, w, v, 'a'); if (!w.dead && !f.over) f.pon(u, w, 'helado', 1, 2); return 1; } },
  lametazo: { n: 'Lametazo', ico: 'tongue', c: 'vida', r: 'sanador', cada: [2], cu: 'turno', q: [1.5, 2, 2.6], d: v => `Cura ${v} de vida a quien peor esté del grupo, a 5 casillas o menos.`, f(f, u, v) { const w = f.masHerido(u, 5); if (!w || w.hp > w.mhp * .88) return; hazTruco(f, u, w); f.cura(u, w, v); return 1; } },
  caparazon: { n: 'Caparazón', ico: 'turtle-shell', c: 'hie', r: 'tanque', cada: [3], cu: 'turno', s: [2.4, 3.2, 4.2], d: v => `Se pone delante: su dueño gana ${v} de escudo durante 2 turnos.`, f(f, u, v) { hazTruco(f, u, u); f.escuda(u, u, v, 2); return 1; } },
  limpieza: { n: 'Limpieza', ico: 'soap', c: 'a', r: 'sanador', cada: [3, 3, 2], cu: 'turno', d: () => 'Quita una penalización a su dueño o, si no tiene, al compañero más cercano que la tenga, a 5 casillas o menos.', f(f, u) { const w = f.aliados(u, 5).filter(conMal).sort((a, b) => dist(u, a) - dist(u, b))[0]; if (!w) return; hazTruco(f, u, w); f.limpia(w, 1); return 1; } },
  grunido: { n: 'Gruñido', ico: 'monster-grasp', c: 'som', r: 'tanque', cada: [3], cu: 'fin', k: [7, 10, 14], d: v => `Asusta al enemigo más fuerte a 7 casillas o menos: hace un ${v} % menos de daño durante 2 turnos.`, f(f, u, v) { const w = f.enemigos(u, 7).sort((a, b) => b.du * b.dan - a.du * a.dan || b.hp - a.hp)[0]; if (!w) return; hazTruco(f, u, w); f.mejora(u, w, 'dp', -v, 2); return 1; } },
  husmea: { n: 'Husmea', ico: 'sniffing-dog', c: 'v', r: 'apoyo', cada: [2], cu: 'turno', k: [6, 9, 13], d: v => `Señala el punto débil del enemigo más cercano, a 7 casillas o menos: recibe un ${v} % más de daño hasta que acabe su turno.`, f(f, u, v) { const w = cercano(f, u, 7); if (!w) return; hazTruco(f, u, w); f.mejora(u, w, 'vul', v, 1); return 1; } },
  animo: { n: 'Ánimo', ico: 'sing', c: 'luz', r: 'apoyo', cada: [3], cu: 'turno', k: [6, 9, 12], d: v => `Su dueño y los compañeros a 3 casillas o menos hacen un ${v} % más de daño durante 2 turnos.`, f(f, u, v) { hazTruco(f, u, u); for (const w of f.aliados(u, 3)) if (w.hero) f.mejora(u, w, 'dp', v, 2); return 1; } },
  brinco: { n: 'Brinco', ico: 'boot-prints', c: 'v', r: 'apoyo', cada: [3, 2, 1], cu: 'turno', d: () => 'Tira de su dueño: 1 PM más en ese turno.', f(f, u) { hazTruco(f, u, u); f.pm(u, 1); return 1; } },
  chispa: { n: 'Chispa', ico: 'sparkles', c: 'tie', r: 'apoyo', cada: [3, 2, 1], cu: 'turno', d: () => 'Su dueño gana 1 punto del recurso de su clase.', f(f, u) { if (!u.recMax || u.rec >= u.recMax) return; hazTruco(f, u, u); f.gana(u, 1); return 1; } },
  vigilia: { n: 'Vigilia', ico: 'angel-outfit', c: 'luz', r: 'tanque', k: [4, 6, 9], d: v => `Una vez por combate, si su dueño fuera a caer, lo mantiene en pie con un ${v} % de su vida.`, x: v => ({ salva(f, u) { if (u.mem.vigi) return; u.mem.vigi = 1; u.hp = 1; hazTruco(f, u, u); f.heal(u, u.mhp * v / 100, null); } }) },
  rebusca: { n: 'Rebusca', ico: 'swap-bag', c: 'luz', r: 'botin', k: [8, 14, 22], d: v => `No pelea: al ganar encuentra un ${v} % más de coronas y, con esa misma probabilidad por monstruo, otro material.` },
};
const cadaTexto = (T, et) => T.cada ? porEt(T.cada, et) < 2 ? 'cada turno' : `cada ${porEt(T.cada, et)} turnos` : '';
function ganchoTruco(T, et, el) { // convierte un truco en ganchos del motor
  const v = porEt(T.p || T.q || T.s || T.k || [0], et); if (T.x) return T.x(v); if (!T.f) return {}; const cada = porEt(T.cada, et);
  return { [T.cu](f, u) { const m = u.mem.mas ||= { n: 0, y: -9 }; m.n++; if (m.n - m.y >= cada && !f.over && T.f(f, u, v, el)) m.y = m.n; } };
}
function acompana(u) { // la mascota de su héroe le ayuda en este combate
  const m = u.hero && mascotaDe(u.hero); if (!m) return u; const h = ganchoTruco(TRUCOS[m.tr], m.et, m.el), hk = u.hk = { ...u.hk }; for (const k in h) hk[k] = [...(hk[k] || []), h[k]]; u.masc = m; return u;
}
function valorTruco(h, tr, et, el) { // la cifra que se enseña: con lo que tiene ese héroe
  const T = TRUCOS[tr], f = Fight.prototype; if (T.k || !h || !(T.p || T.q || T.s)) return porEt(T.k || [0], et); const u = heroUnit(h), v = porEt(T.p || T.q || T.s, et), b = f.best.call(f, u); return Math.max(1, Math.round(T.p ? v * u.du * f.power.call(f, u, el) * u.dan : T.q ? v * u.du * f.sana.call(f, u) * u.cur : v * u.du * b * .62 * u.esc));
}

// ---- Quién lleva a quién ----
const masG = () => G.mas || (G.mas = { l: {}, hv: [], n: 0 }), etapaDe = x => x >= ETAPA[2] ? 2 : x >= ETAPA[1] ? 1 : 0, dueno = id => G.heroes.find(h => h.mas === id) || null;
function mascotaDe(h) { // { id, et etapa, c pelaje, t, tr truco, el } o null
  if (h.masc !== undefined) return h.masc; const p = h.mas && G && G.mas && G.mas.l[h.mas]; return p ? datosMascota(h.mas, etapaDe(p.x), p.c, p.t) : null;
}
const datosMascota = (id, et, c, t) => ({ id, et, c, t: t && et ? 1 : 0, tr: MASCOTAS[id].tr[t && et ? 1 : 0], el: MASCOTAS[id].el });
function llevaMascota(h, id) { for (const o of G.heroes) if (o.mas === id) delete o.mas; if (id && masG().l[id]) h.mas = id; else delete h.mas; }
// En una carta ocupa cuatro letras: especie, etapa, pelaje y truco
const cartaMascota = h => { const m = mascotaDe(h); return m ? ESPECIES.indexOf(m.id).toString(36) + m.et + m.c + m.t : ''; }, ES_MASCOTA = /^[0-9a-j][0-2][0-3][01]$/, leeMascota = s => ES_MASCOTA.test(s) ? datosMascota(ESPECIES[parseInt(s[0], 36)], +s[1], +s[2], +s[3]) : null;
const limpiaMote = s => Array.from(String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} '’.-]/gu, '')).slice(0, 14).join('').trim();
function validaMas(o, hs) {
  if (!o || typeof o !== 'object') return null; const a = { l: {}, hv: [], n: entre(aNum(o.n) | 0, 0, 999) }, l = o.l && typeof o.l === 'object' ? o.l : {};
  for (const id of ESPECIES) { const p = l[id]; if (!p || typeof p !== 'object') continue; const cs = aNum(p.cs) & 15 || 1, c = entre(aNum(p.c) | 0, 0, 3); a.l[id] = { n: limpiaMote(p.n) || MASCOTAS[id].n, x: entre(aNum(p.x) | 0, 0, ETAPA[2]), c: cs >> c & 1 ? c : [0, 1, 2, 3].find(i => cs >> i & 1), cs, t: p.t ? 1 : 0, b: entre(aNum(p.b) | 0, 0, NIDO.barriga), m: p.m ? 1 : 0 }; }
  for (const h of Array.isArray(o.hv) ? o.hv.slice(0, NIDO.huevos) : []) if (h && MASCOTAS[h.e]) a.hv.push({ e: h.e, c: entre(aNum(h.c) | 0, 0, 3), k: entre(aNum(h.k) | 0, 0, 9) });
  const ya = new Set(); for (const h of hs) if (h.mas) { if (!a.l[h.mas] || ya.has(h.mas)) delete h.mas; else ya.add(h.mas); } return a;
}

// ---- Huevos ----
const comunDe = r => ESPECIES.find(e => MASCOTAS[e].r === r && !MASCOTAS[e].b), raraDe = r => ESPECIES.find(e => MASCOTAS[e].r === r && MASCOTAS[e].b), enNido = e => masG().hv.some(h => h.e === e), faltanPelajes = e => { const p = masG().l[e], hv = masG().hv.filter(h => h.e === e).map(h => h.c); return PELAJES.map((_, i) => i).filter(i => !(p && p.cs >> i & 1) && !hv.includes(i)); };
function nuevoHuevo(e, rnd = Math.random) { // de una especie que ya se tiene (o que está en camino), trae siempre un pelaje que falta
  const m = masG(), l = faltanPelajes(e); if (!l.length || m.hv.length >= NIDO.huevos) return null; let t = rnd() * l.reduce((a, i) => a + PELAJES[i].p, 0), c = l[l.length - 1]; for (const i of l) if ((t -= PELAJES[i].p) < 0) { c = i; break; } const h = { e, c, k: NIDO.k[MASCOTAS[e].b ? 1 : 0] }; m.hv.push(h); return h;
}
const calienta = n => { let listos = 0; for (const h of masG().hv.slice(0, NIDO.calor)) if (h.k > 0 && !(h.k = Math.max(0, h.k - n))) listos++; return listos; }, huevosListos = () => G.mas ? G.mas.hv.filter(h => h.k < 1).length : 0;
function crece(id, n) { const p = masG().l[id], a = etapaDe(p.x); p.x = Math.min(ETAPA[2], p.x + n); return etapaDe(p.x) - a; }
// Después de cada victoria: acompañar hace crecer, el nido se calienta y puede aparecer un huevo. Devuelve lo que hay que contar
function cobraMascotas(foes, hs, dif = 0, junto = 0, rnd = Math.random, mimo = 0) { // mimo: han comido tarta de nido
  const m = masG(), jefe = foes.find(f => f.boss), o = { crecen: [], listos: 0, huevo: null, lleno: 0 }; for (const id in m.l) { m.l[id].b = Math.max(0, m.l[id].b - 1); m.l[id].m = 0; }
  for (const h of hs) if (h.mas && m.l[h.mas] && crece(h.mas, (jefe ? 3 : 1) * (1 + mimo))) o.crecen.push(h.mas); o.listos = calienta(1 + mimo); m.n++;
  const r = foes.length ? +foes[0].mob.split('_')[0] : G.r, vacio = !m.hv.length && !Object.keys(m.l).length; if (junto && !regionAbierta(r)) return o; let e = null;
  if (jefe) { const q = raraDe(r); if (!m.l[q] && !enNido(q) || rnd() < .22 + .2 * dif) e = q; } if (!e && (vacio ? G.wins > 2 : rnd() < (.02 + .012 * m.n) * (m.l[comunDe(r)] || enNido(comunDe(r)) ? 1 : 2.2))) e = comunDe(r);
  if (e && faltanPelajes(e).length) { if (m.hv.length >= NIDO.huevos) o.lleno = 1; else { o.huevo = nuevoHuevo(e, rnd); if (!MASCOTAS[e].b) m.n = 0; } } return o;
}
function nace(i) { // abre un huevo listo: una mascota nueva, o un pelaje nuevo para la que ya se tiene
  const m = masG(), h = m.hv[i]; if (!h || h.k > 0) return null; m.hv.splice(i, 1); const p = m.l[h.e]; suma('nac'); if (p) { p.cs |= 1 << h.c; return { id: h.e, c: h.c, nueva: 0, sube: crece(h.e, 20) }; }
  m.l[h.e] = { n: MASCOTAS[h.e].n, x: 0, c: h.c, cs: 1 << h.c, t: 0, b: 0, m: 0 }; const libre = grupo().find(h => !h.mas); if (libre) llevaMascota(libre, h.e); return { id: h.e, c: h.c, nueva: 1, con: libre || null, sube: 0 };
}
// ---- Cuidados ----
const valeRacion = (id, k) => k.endsWith('b') ? RACION.jefe : k.endsWith('d') ? RACION.dulce[+k[0] === MASCOTAS[id].r ? 0 : 1] : +k[0] === MASCOTAS[id].r ? RACION.suya : RACION.otra, tieneHambre = id => { const p = masG().l[id]; return p.b < NIDO.barriga && p.x < ETAPA[2]; };
function daDeComer(id, k) { // gasta un material; devuelve { n puntos, sube } o null
  if (!masG().l[id] || !tieneHambre(id) || !(G.res[k] > 0) || !SE_COME.test(k)) return null; G.res[k]--; const n = valeRacion(id, k), p = G.mas.l[id]; p.b++; suma('rac'); return { n, sube: crece(id, n) };
}
function mima(id) { // la primera caricia después de cada victoria también la hace crecer
  const p = masG().l[id]; if (!p) return null; if (p.m) return { n: 0, sube: 0 }; p.m = 1; suma('mim'); return { n: p.x < ETAPA[2] ? 1 : 0, sube: crece(id, 1) };
}
const SE_COME = /_[0-3bhd]$/, despensa = id => Object.keys(G.res).filter(k => G.res[k] > 0 && SE_COME.test(k)).sort((a, b) => valeRacion(id, b) % RACION.jefe - valeRacion(id, a) % RACION.jefe || G.res[b] - G.res[a]); // golosinas, lo que sueltan los monstruos y plantas; los trofeos de jefe, al final: sirven para mejorar equipo
const cuantasMascotas = () => G.mas ? Object.keys(G.mas.l).length : 0, adultas = () => G.mas ? Object.values(G.mas.l).filter(p => p.x >= ETAPA[2]).length : 0, pelajes = () => G.mas ? Object.values(G.mas.l).reduce((a, p) => a + cuantasDe(p.cs), 0) : 0;
