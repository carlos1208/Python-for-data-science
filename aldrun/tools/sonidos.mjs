// Pasa las muestras de sonido (CC0) a MP3 mono y las guarda en audio/muestras.js como texto, para que el juego las lea sin pedir nada a la red.
// Uso: node tools/sonidos.mjs carpeta_con_los_ogg      (necesita ffmpeg)
import { execFileSync } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import { join } from 'node:path';
const de = process.argv[2], QUE = ['big_kill', 'boss', 'coin', 'confirm', 'dash', 'gem', 'hit', 'hurt', 'impact', 'kill', 'land', 'level_up', 'revive', 'shoot', 'step', 'ui'], salida = {};
for (const n of QUE) salida[n] = execFileSync('ffmpeg', ['-v', 'error', '-i', join(de, n + '.ogg'), '-map_metadata', '-1', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '80k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], { maxBuffer: 1e8 }).toString('base64');
writeFileSync(new URL('../audio/muestras.js', import.meta.url), '// Muestras de sonido CC0 en MP3. Generado por tools/sonidos.mjs.\nconst MUESTRAS = {\n' + Object.entries(salida).map(([k, v]) => `  ${k}: '${v}',`).join('\n') + '\n};\n');
console.log(Object.entries(salida).map(([k, v]) => k + ' ' + (v.length / 1024 | 0) + ' KB').join(' · '));
