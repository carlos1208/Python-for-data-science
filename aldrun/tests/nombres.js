// Todos los archivos del juego comparten un mismo ámbito: si dos declaran el mismo nombre global, el navegador descarta entero el segundo. node tests/nombres.js
const fs = require('fs'), vm = require('vm'), path = require('path'), R = path.join(__dirname, '..'), html = fs.readFileSync(path.join(R, 'index.html'), 'utf8'), L = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), mal = [], dueño = {}; let junto = '';
for (const f of L) {
  if (!fs.existsSync(path.join(R, f))) { mal.push(`${f}: no existe`); continue; } if (/^lib\/|muestras\.js$/.test(f)) continue; // la biblioteca va encerrada en su propia función y las muestras son solo datos
  const s = '\n' + fs.readFileSync(path.join(R, f), 'utf8'); try { new vm.Script(junto + s); junto += s; } catch (e) { mal.push(`${f}: ${e.message}`); }
  for (const [, n] of s.matchAll(/^(?:async )?function\*? (\w+)/gm)) { if (dueño[n]) mal.push(`${f}: la función ${n} ya está en ${dueño[n]}, y la última tapa a la otra sin avisar`); dueño[n] = f; }
}
// Las recargas y los usos por turno se apuntan por nombre: un héroe no puede saber dos hechizos que se llamen igual, ni verlos con el mismo dibujo y color
const carga = require('./carga'), X = carga(), { paletaDe } = vm.runInNewContext(fs.readFileSync(path.join(R, 'iconos.js'), 'utf8') + ';({ paletaDe })', { EST: X.EST }); let libros = 0;
for (const c of X.CLASSES) c.esp.forEach((e, i) => { for (const lv of [1, 9, 10, 29, 30, 60, 89, 90, 200]) { const l = X.heroUnit(carga.heroe(X, c.id, lv, { esp: i })).spells, n = new Set(), b = l.find(s => s.base); libros++; if (!l.some(s => s.todo || s.gasta) && lv > 5) mal.push(`${e.n}, nivel ${lv}: no tiene en qué gastar ${c.rec.n}`); for (const s of l) { if (n.has(s.n)) mal.push(`${e.n}, nivel ${lv}: dos hechizos se llaman ${s.n}`); n.add(s.n); } const z = b && l.find(s => s !== b && s.ico === b.ico && paletaDe(s, e.el) === paletaDe(b, e.el)); if (z) mal.push(`${e.n}, nivel ${lv}: ${b.n} y ${z.n} llevan el mismo dibujo`); } });
for (const c of X.CLASSES) for (const [n] of Object.values(X.REMATES[c.id] || {})) if ([...c.sp, ...c.esp.flatMap(e => e.sp)].some(s => s.n === n)) mal.push(`${c.n}: el remate ${n} se llama como otro hechizo de la clase`);
if (mal.length) { console.log(mal.join('\n')); process.exit(1); } console.log(`Nombres bien: ${L.length} archivos sin choques y ${libros} libros de hechizos sin repetidos`);
