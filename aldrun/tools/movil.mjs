// Prepara el juego para el móvil a partir de los mismos archivos de siempre. Sin dependencias: Node 20 o posterior.
//   node tools/movil.mjs web <carpeta>        la versión web instalable (iPhone, Android y ordenador), lista para subir a cualquier sitio de archivos
//   node tools/movil.mjs apk <salida.apk>     la app de Android, con el juego entero dentro. Con --prueba, abierta a las herramientas de desarrollo
// Con RED_URL y RED_CLAVE (la dirección del proyecto de Supabase y su clave publicable) la app lleva el juego en línea; sin ellas, se juega a solas. Ver servidor/LEEME.md
// Para el APK hacen falta Java y, en Ubuntu: apt install aapt apksigner dalvik-exchange zipalign. Las clases de Android se bajan de Maven Central la primera vez (200 MB).
// La firma se lee de FIRMA (almacén) y FIRMA_CLAVE. Sin ellas firma con una de usar y tirar: sirve para probar, no para actualizar una app ya instalada.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { Readable } from 'node:stream'; import { pipeline } from 'node:stream/promises';
const RAIZ = path.join(import.meta.dirname, '..'), MOVIL = path.join(RAIZ, 'movil'), [que, destino, ...mas] = process.argv.slice(2), V = JSON.parse(fs.readFileSync(path.join(MOVIL, 'version.json'), 'utf8'));
if (!['web', 'apk'].includes(que) || !destino) { console.error('Uso: node tools/movil.mjs web <carpeta> | apk <salida.apk> [--prueba]'); process.exit(2); }

// ---- El juego: solo lo que se usa al jugar ----
const anda = (d, b = '') => fs.readdirSync(path.join(d, b), { withFileTypes: true }).flatMap(e => e.isDirectory() ? anda(d, b + e.name + '/') : [b + e.name]), FUERA = /^(tests|tools|movil|servidor|dist)\/|\.md$|^\./, SUYAS = /^((audio|clases|fuentes|img|lib|modelos|video)\/)?[^/]+\.(js|css|html|webp|woff2|txt|mp3|mp4)$/; // lo que no sea del juego, como las capturas de una prueba, no entra
const RED_URL = (process.env.RED_URL || '').replace(/\/+$/, ''), RED_CLAVE = process.env.RED_CLAVE || ''; if (RED_URL || RED_CLAVE) { if (!/^https:\/\/[a-z0-9.-]+$/.test(RED_URL)) throw Error('RED_URL tiene que ser https://… y nada más'); if (!/^[\w.-]{20,600}$/.test(RED_CLAVE) || /^sb_secret_/.test(RED_CLAVE) || /"role":"(?!anon)/.test(Buffer.from(RED_CLAVE.split('.')[1] || '', 'base64').toString())) throw Error('RED_CLAVE tiene que ser la clave publicable, nunca la secreta: la app la lleva a la vista'); }
const TITULO = 'Crónicas de Aldrún', CABEZA = (nativa, huella) => `<meta name="aldrun-version" content="${V.nombre}" data-huella="${huella}">
<meta name="theme-color" content="#0b0e1a"><meta name="robots" content="noindex">${RED_URL ? `<meta name="aldrun-red" content="${RED_URL}" data-clave="${RED_CLAVE}">` : ''}${nativa ? '' : `
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="32x32" href="iconos/icono-32.png"><link rel="apple-touch-icon" href="iconos/iphone-180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Aldrún"><meta name="apple-mobile-web-app-status-bar-style" content="black"><meta name="format-detection" content="telephone=no">`}
<style>:root { --app: 1; } input, textarea { user-select: text; -webkit-user-select: text; } @supports not (selector(:has(a))) { #carga { display: none; } body::before { content: "Este móvil tiene un navegador demasiado antiguo para el juego. ${nativa ? 'Actualiza «Android System WebView» y «Chrome» en la tienda de aplicaciones' : 'Actualiza el sistema'} y vuelve a abrirlo."; position: fixed; inset: 20vh 24px auto; font: 18px/1.5 sans-serif; text-align: center; color: #f4e7c8; } }</style>`;
function juego(d, nativa) {
  const l = anda(RAIZ).filter(f => !FUERA.test(f) && SUYAS.test(f)); for (const f of l) { const t = path.join(d, f); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(path.join(RAIZ, f), t); }
  const H = createHash('sha256'); for (const f of l.slice().sort()) H.update(f).update(fs.readFileSync(path.join(RAIZ, f))); H.update(RED_URL + RED_CLAVE); const huella = H.digest('hex').slice(0, 12); let h = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'); const pon = (de, a) => { if (!de.test(h)) throw Error('index.html ha cambiado: no encuentro ' + de); h = h.replace(de, a); };
  pon(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n/, ''); pon(/<meta name="claude:search"[^>]*>\n/, ''); pon(/<link rel="stylesheet" href="style.css">\n/, m => m + CABEZA(nativa, huella) + '\n'); if (/(src|href)="https?:/.test(h)) throw Error('index.html pide algo de fuera'); fs.writeFileSync(path.join(d, 'index.html'), h); return l;
}
const vacia = d => { if (fs.existsSync(d) && fs.readdirSync(d).length && !fs.existsSync(path.join(d, '.aldrun'))) throw Error(d + ' tiene cosas que no he puesto yo: elige otra carpeta'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, '.aldrun'), V.nombre + '\n'); };

function web(d) {
  vacia(d); juego(d, 0); fs.cpSync(path.join(MOVIL, 'iconos'), path.join(d, 'iconos'), { recursive: true });
  fs.writeFileSync(path.join(d, 'manifest.webmanifest'), JSON.stringify({ id: './', name: TITULO, short_name: 'Aldrún', description: 'Rol táctico por turnos en 3D: diez clases, treinta sendas y doscientos niveles.', lang: 'es', dir: 'ltr', start_url: './', scope: './', display: 'standalone', display_override: ['fullscreen', 'standalone'], orientation: 'any', background_color: '#0b0e1a', theme_color: '#0b0e1a', categories: ['games'], icons: [['icono-192.png', 192], ['icono-512.png', 512], ['maskable-512.png', 512, 'maskable']].map(([f, n, p = 'any']) => ({ src: 'iconos/' + f, sizes: `${n}x${n}`, type: 'image/png', purpose: p })) }, null, 1));
  const l = anda(d).filter(f => !/^\.|^sw\.js$/.test(f)).sort().map(f => [f, createHash('sha256').update(fs.readFileSync(path.join(d, f))).digest('hex').slice(0, 12)]); fs.writeFileSync(path.join(d, 'sw.js'), fs.readFileSync(path.join(MOVIL, 'sw.js'), 'utf8').replace('/*LISTA*/[]', JSON.stringify(l)));
  // Cabeceras para Netlify y Cloudflare Pages: el trabajador y la página se miran siempre; lo demás ya lo guarda el trabajador
  fs.writeFileSync(path.join(d, '_headers'), '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Robots-Tag: noindex\n  Cache-Control: no-cache\n'); fs.writeFileSync(path.join(d, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  console.log(`Web ${V.nombre}: ${l.length} archivos, ${(l.reduce((a, [f]) => a + fs.statSync(path.join(d, f)).size, 0) / 1048576).toFixed(1)} MB, en ${d}`);
}

// ---- Android ----
const MARCO = '16-robolectric-13921718-2', HUELLA = '3dfbe85d3b4f62d5304efb59dfb740efc8bb07f9', limpio = { ...process.env, LC_ALL: 'C.UTF-8' };
const corre = (c, ...a) => { try { return execFileSync(c, a, { env: limpio, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 27 }).toString(); } catch (e) { throw Error(`${c}: ${e.code === 'ENOENT' ? 'no está instalado' : String(e.stderr) + String(e.stdout)}`); } };
async function marco() { // las clases de Android 16, para compilar
  if (process.env.ANDROID_MARCO) return process.env.ANDROID_MARCO; const d = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'aldrun'), f = path.join(d, `android-all-${MARCO}.jar`);
  if (!fs.existsSync(f)) { fs.mkdirSync(d, { recursive: true }); console.log('Bajando las clases de Android…'); const r = await fetch(`https://repo1.maven.org/maven2/org/robolectric/android-all/${MARCO}/android-all-${MARCO}.jar`); if (!r.ok) throw Error('Maven Central: ' + r.status); await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(f + '.a')); fs.renameSync(f + '.a', f); }
  const h = createHash('sha1'); await pipeline(fs.createReadStream(f), h); if (h.digest('hex') !== HUELLA) throw Error(f + ' no es el archivo esperado: bórralo y vuelve a probar'); return f;
}
// El índice de recursos de Android 16 usa entradas comprimidas que el aapt2 de Ubuntu 24.04 (Android 14) no entiende: aquí se escriben a la antigua
function indiceLargo(b) {
  const trozos = [], u16 = o => b.readUInt16LE(o), u32 = o => b.readUInt32LE(o), cab = (o, l, tam) => { const h = Buffer.from(b.subarray(o, o + l)); h.writeUInt32LE(tam, 4); return h; };
  const tipo = o => { // un trozo «tipo»: las entradas de un tipo de recurso en una configuración
    const H = u16(o + 2), marca = b[o + 9], n = u32(o + 12), ini = o + u32(o + 16), fin = o + u32(o + 4), sal = [], idx = []; let p = 0;
    for (let i = 0; i < n; i++) {
      let k = i, d; if (marca & 1) { k = u16(o + H + i * 4); d = u16(o + H + i * 4 + 2) * 4; } else if (marca & 2) { d = u16(o + H + i * 2); d = d === 0xffff ? -1 : d * 4; } else { d = u32(o + H + i * 4); if (d === 0xffffffff) d = -1; }
      if (d < 0) { idx.push([k, 0xffffffff]); continue; } const e = ini + d, f = u16(e + 2); let r;
      if (f & 8) { r = Buffer.alloc(16); r.writeUInt16LE(8, 0); r.writeUInt16LE(f & 0xf7, 2); r.writeUInt32LE(u16(e), 4); r.writeUInt16LE(8, 8); r[11] = f >> 8; r.writeUInt32LE(u32(e + 4), 12); } else { const t = u16(e), l = f & 1 ? t + u32(e + 12) * 12 : t + 8; r = b.subarray(e, e + l); }
      idx.push([k, p]); sal.push(r); p += r.length;
    }
    const tot = marca & 1 ? idx.reduce((a, q) => Math.max(a, q[0] + 1), 0) : n, t = Buffer.alloc(tot * 4, 255); for (const [k, v] of idx) t.writeUInt32LE(v, k * 4); const h = cab(o, H, H + t.length + p); h[9] = 0; h.writeUInt32LE(tot, 12); h.writeUInt32LE(H + t.length, 16); if (fin > b.length) throw Error('índice de recursos cortado'); return Buffer.concat([h, t, ...sal]);
  };
  const H = u16(2); let o = H; while (o < b.length) { const t = u16(o), l = u32(o + 4); if (t === 0x200) { const h = u16(o + 2), d = []; for (let p = o + h; p < o + l; p += u32(p + 4)) d.push(u16(p) === 0x201 ? tipo(p) : b.subarray(p, p + u32(p + 4))); const c = Buffer.concat(d); trozos.push(cab(o, h, h + c.length), c); } else trozos.push(b.subarray(o, o + l)); o += l; }
  const c = Buffer.concat(trozos); return Buffer.concat([cab(0, H, H + c.length), c]);
}
async function apk(sal) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'aldrun-')), en = (...a) => path.join(t, ...a), A = path.join(MOVIL, 'android'), prueba = mas.includes('--prueba');
  try {
    const m = await marco(); fs.mkdirSync(en('marco')); corre('unzip', '-q', m, 'resources.arsc', 'AndroidManifest.xml', '-d', en('marco')); fs.writeFileSync(en('marco', 'resources.arsc'), indiceLargo(fs.readFileSync(en('marco', 'resources.arsc')))); corre('zip', '-q', '-0', '-j', en('marco.apk'), en('marco', 'resources.arsc'), en('marco', 'AndroidManifest.xml')); juego(en('assets', 'juego'), 1); corre('aapt2', 'compile', '--dir', path.join(A, 'res'), '-o', en('res.zip'));
    corre('aapt2', 'link', '-o', en('a.apk'), '-I', en('marco.apk'), '--manifest', path.join(A, 'AndroidManifest.xml'), '-A', en('assets'), '--min-sdk-version', '24', '--target-sdk-version', '36', '--version-code', String(V.numero), '--version-name', V.nombre + (prueba ? '-prueba' : ''), ...(prueba ? ['--debug-mode'] : []), en('res.zip'));
    fs.mkdirSync(en('clases')); corre('javac', '-encoding', 'UTF-8', '-nowarn', '--release', '8', '-classpath', m, '-d', en('clases'), ...anda(path.join(A, 'java')).map(f => path.join(A, 'java', f))); corre('dalvik-exchange', '--dex', '--min-sdk-version=24', '--output=' + en('classes.dex'), en('clases'));
    execFileSync('zip', ['-q', '-j', en('a.apk'), en('classes.dex')]); corre('zipalign', '-f', '-p', '4', en('a.apk'), en('b.apk'));
    let [llave, clave] = [process.env.FIRMA, process.env.FIRMA_CLAVE]; if (!llave) { llave = en('usar-y-tirar.p12'); clave = 'aldrun-prueba'; corre('keytool', '-genkeypair', '-keystore', llave, '-storetype', 'PKCS12', '-storepass', clave, '-alias', 'aldrun', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '400', '-dname', 'CN=Prueba'); }
    limpio.ALDRUN_CLAVE = clave; fs.mkdirSync(path.dirname(path.resolve(sal)), { recursive: true }); corre('apksigner', 'sign', '--ks', llave, '--ks-key-alias', 'aldrun', '--ks-pass', 'env:ALDRUN_CLAVE', '--min-sdk-version', '24', '--out', sal, en('b.apk')); corre('apksigner', 'verify', '--min-sdk-version', '24', sal);
    console.log(`APK ${V.nombre} (${V.numero})${prueba ? ' de prueba' : ''}: ${(fs.statSync(sal).size / 1048576).toFixed(1)} MB, ${process.env.FIRMA ? 'con la firma de la app' : 'con una firma de usar y tirar'}, en ${sal}`);
  } finally { fs.rmSync(t, { recursive: true, force: true }); fs.rmSync(sal + '.idsig', { force: true }); }
}
await (que === 'web' ? web(path.resolve(destino)) : apk(path.resolve(destino)));
