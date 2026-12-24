// Todos los archivos del juego comparten un mismo ámbito: si dos declaran el mismo nombre global, el navegador descarta entero el segundo. node tests/nombres.js
const fs = require('fs'), vm = require('vm'), path = require('path'), R = path.join(__dirname, '..'), html = fs.readFileSync(path.join(R, 'index.html'), 'utf8'), L = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), mal = []; let junto = '';
for (const f of L) {
  if (!fs.existsSync(path.join(R, f))) { mal.push(`${f}: no existe`); continue; } if (/^lib\/|muestras\.js$/.test(f)) continue; // la biblioteca va encerrada en su propia función y las muestras son solo datos
  const s = '\n' + fs.readFileSync(path.join(R, f), 'utf8'); try { new vm.Script(junto + s); junto += s; } catch (e) { mal.push(`${f}: ${e.message}`); }
}
if (mal.length) { console.log(mal.join('\n')); process.exit(1); } console.log(`Nombres bien: ${L.length} archivos sin choques`);
