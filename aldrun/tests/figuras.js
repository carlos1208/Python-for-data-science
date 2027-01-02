// Comprueba, sin navegador, que cada figura del juego tiene su modelo y que cada región carga los suyos y los de todo lo que puedan invocar los héroes. Uso: node tests/figuras.js
// Existe por un fallo de verdad: el Tricornio del Domador usaba un modelo que solo se cargaba en regiones avanzadas, y al invocarlo antes el combate se quedaba parado.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'), { IDS } = require('./carga')(), leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = ['lib/three.js', 'clases/comun.js', 'data.js', 'engine.js', 'jefes.js', 'combos.js', 'poderes.js', 'especies.js', 'mascotas.js', 'obras.js', 'tesoros.js', 'mazmorras.js', 'gemas.js', 'esencias.js', 'rangos.js', 'paragon.js', 'armas.js', 'gremios.js', 'favores.js', ...IDS.map(i => `clases/${i}.js`), 'partida.js', 'guion.js', 'historia.js', 'grano.js', 'haces.js', 'modelos.js', 'aspecto.js', 'crias.js', 'bestias.js', 'gente.js', 'ropero.js', 'rostro.js', 'manos.js'].map(leer).join('\n;'), nada = () => new Proxy(function () { }, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : nada(), apply: nada, set: () => true });
const X = vm.runInThisContext(`((document, window, self) => { ${src}\n; return { PAQUETES, EN_PAQUETE, paqueteDe, paquetesDe, lookDe, BICHOS, ALIADOS, VECINOS, SUPLENTE, CLASSES, SUMMONS, CAPITULOS, ESPECIES, FIGURA, GENTE, COSAS, luchaHist, pon: (r, k) => { G = partidaNueva(); G.heroes = [newHero('a', 'filo')]; G.party = [0]; G.r = r; hist().p[r] = k; } }; })`, { filename: 'figuras' })(nada(), {}, {});
const dentro = f => { const n = new Set(); vm.runInNewContext(leer(`modelos/${f}.js`), { MODELOS: { add: j => { for (const k in j) n.add(k); } } }); return n; }, de = {}, heroes = dentro('heroes'), CODIGO = ['totem', 'golem', 'farol', 'hoguera', 'huevo', 'hoja', 'loto', 'meteoro', 'reloj', 'sierpe', 'nube', 'monte', 'fenix'];
for (const f of fs.readdirSync(path.join(__dirname, '..', 'modelos')).map(f => f.slice(0, -3)).filter(f => /^bichos/.test(f))) { de[f] = dentro(f); assert.deepEqual([...de[f]].sort(), (X.PAQUETES[f] || '').split(' ').sort(), `PAQUETES.${f} no dice lo mismo que modelos/${f}.js`); }
assert.deepEqual(Object.keys(X.PAQUETES).sort(), Object.keys(de).sort(), 'sobran o faltan paquetes');
const siempre = m => heroes.has(m) || CODIGO.includes(m), hay = (u, l, q) => { const m = X.lookDe(u).m; assert(siempre(m) || l.some(p => de[p].has(m)), `${q}: falta el modelo ${m}`); };
for (const k in X.VECINOS) hay({ k }, [], 'vecino ' + k); assert(siempre(X.SUPLENTE.m), 'la figura de repuesto tiene que estar siempre'); let n = 0;
for (let r = 0; r < 10; r++) {
  for (const i of '0123bj') hay({ mob: r + '_' + i }, X.paquetesDe(r), 'región ' + r);
  for (const c of X.CLASSES) { // con esa clase sola en el grupo, que es cuando menos paquetes hay
    const l = X.paquetesDe(r, [{ cls: c.id }]), inv = Object.values(c.inv || {}), usa = [...c.sp, ...c.esp.flatMap(e => e.sp)].flatMap(s => s.fx).filter(f => f.k === 'sum').map(f => f.id); hay({ hero: { cls: c.id } }, l, c.n);
    for (const s of inv) if (s.look !== 'copia') { assert(X.ALIADOS[s.look] || X.BICHOS[s.look], `${c.n}: ${s.n} no tiene figura`); hay({ look: s.look }, l, `región ${r}, ${c.n}, ${s.n}`); n++; }
    for (const id of usa) assert(X.SUMMONS[id] && (c.inv || {})[id], `${c.n}: «${id}» se invoca y no está en su lista`);
  }
}
hay({ look: 'farol' }, [], 'los faroles de la Abuela Bruma'); hay({ look: 'huesudo' }, [], 'el huesudo del Enterrador'); assert(X.ALIADOS.huesudo);
X.CAPITULOS.forEach((c, r) => { // la historia: quien habla, lo que se recoge y con quién se lucha en cada capítulo
  const voces = [...JSON.stringify(c, (_, v) => typeof v === 'function' ? String(v) : v).matchAll(/m:(\d_\w)/g)].map(m => m[1]); for (const v of voces) assert(v[0] === String(r), `capítulo ${r + 1}: habla un monstruo de otra región (${v})`);
  c.p.forEach((p, k) => { if (p.con) assert(X.VECINOS[X.GENTE[p.con].k], `capítulo ${r + 1}: ${p.con} no tiene figura`); if (p.t === 'busca') assert(X.COSAS[p.cosa], `capítulo ${r + 1}: ${p.cosa} no tiene figura`); if (p.t !== 'vence') return; X.pon(r, k); const q = X.luchaHist(r, 3, Math.random); assert(X.COSAS[q.L.que || 'semilla']); for (const u of [...q.foes, ...q.ali, ...q.meta.olas.flat()]) hay(u.mob || u.look || u.k || u.hero ? u : { look: 'nada' }, X.paquetesDe(r), `el combate del capítulo ${r + 1}, ${u.name}`); });
});
for (const id of X.ESPECIES) { assert(X.FIGURA[id], `${id}: sin figura`); for (let r = 0; r < 10; r++) for (let et = 0; et < 4; et++) hay({ cria: { id, et, c: et } }, X.paquetesDe(r, [{ cls: 'filo', masc: { id, et } }]), `mascota ${id} en la región ${r}`); hay({ cria: { huevo: id } }, [], 'huevo de ' + id); }
console.log(`Figuras bien: ${Object.keys(X.BICHOS).length} monstruos, ${X.ESPECIES.length} mascotas, ${Object.keys(X.VECINOS).length} vecinos y ${n / 10} invocaciones en las 10 regiones`);
