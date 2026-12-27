// Testigo: una marca que se deja en el aparato antes de lo más pesado y se quita cuando el juego ya va bien. Si al abrir sigue puesta, la vez anterior el móvil cerró el juego, o la aplicación entera, y se entra con menos.
// Va en IndexedDB y pidiendo que se escriba en el disco al momento: lo que se deja en localStorage tarda unos segundos en llegar a él, y si la aplicación se cierra de golpe se pierde.
const TES = { puesta: 0, t: 0, n: 0, db: null, d: null, antes: null, nueva: 0, dicho: '' }, CLAVE_TES = 'aldrun-testigo'; // antes: la marca que quedó de la otra vez; dicho: lo que hay que contarle a quien juega
const abreTes = () => TES.db ||= new Promise(ok => { try { const q = indexedDB.open(CLAVE_TES, 1); q.onupgradeneeded = () => q.result.createObjectStore('t'); q.onsuccess = () => ok(TES.d = q.result); q.onerror = q.onblocked = () => ok(null); } catch { ok(null); } });
const enTes = async f => { const d = TES.d || await abreTes(); return d && new Promise(ok => { try { const t = d.transaction('t', 'readwrite', { durability: 'strict' }), q = f(t.objectStore('t')); t.oncomplete = () => ok(q.result || null); t.onerror = t.onabort = () => ok(null); if (t.commit) t.commit(); } catch { ok(null); } }); }; // se da por cerrado al momento: así también llega lo que se pide cuando la página ya se está yendo
const conPrisa = (p, ms) => Promise.race([p, pausa(ms)]);
function ponTestigo(d) { // d: lo que se va a hacer. Devuelve una promesa: antes de algo pesado conviene esperarla
  const m = { t: Date.now(), d, r: G ? G.r : -1, c: M3.calidad, n: d === 'portada' && TES.antes && TES.antes.d === d ? TES.antes.n + 1 : 1 }; Object.assign(TES, { puesta: 1, t: performance.now(), n: 0 }); try { localStorage.setItem(CLAVE_TES, JSON.stringify(m)); } catch { } return conPrisa(enTes(o => o.put(m, 1)), 500);
}
function quitaTestigo() { if (!TES.puesta) return; TES.puesta = 0; try { localStorage.setItem(CLAVE_TES, JSON.stringify({ fin: Date.now() })); } catch { } enTes(o => o.delete(1)); }
const miraTestigo = () => { if (TES.puesta && !CAIDA.sin && ++TES.n > 60 && performance.now() - TES.t > 6000) quitaTestigo(); }; // en cada cuadro dibujado
async function leeTestigo() { // al abrir. Cerrar el juego en plena portada es de lo más normal: esa marca solo cuenta si se repite
  let m = await conPrisa(enTes(o => o.get(1)), 900), l = null; try { l = JSON.parse(localStorage.getItem(CLAVE_TES)); } catch { } if (!TES.d && l && l.t) m = l; if (m && (!(m.t > Date.now() - 6048e5) || l && l.fin >= m.t)) m = null; TES.nueva = TES.d && M3.MANO && !await conPrisa(enTes(o => o.get(2)), 900);
  if (!m && TES.nueva && FALLOS.some(f => /retirado la gráfica/.test(f.m))) m = { d: 'caida', r: -1, c: 2, n: 1 }; // las versiones de antes no dejaban marca, pero sí apuntaban que el móvil había retirado la gráfica
  TES.antes = m; const g = TES.nueva && leeLocal(); return !!m && (m.d !== 'portada' || m.n > 1) || !!g && g.opt.gfx > 2;
}
function trasCierre() { // al entrar en la partida: con lo mínimo y, si ya iba con lo mínimo, además en el primer campamento
  const v = TES.antes, nueva = TES.nueva; TES.antes = null; TES.nueva = 0; if (nueva) enTes(o => o.put(1, 2)); if (!v || v.d === 'portada' && v.n < 2) { if (nueva && G.opt.gfx > 2) { G.opt.gfx = 1; TES.dicho = 'Los gráficos altos pedían demasiado a algunos móviles y el juego se podía cerrar al cambiar de región. Los he puesto en bajos: si va fluido, súbelos a medios en Ajustes.'; } return; } const R = REGIONS[v.r], donde = R ? ` en ${R.n}` : ''; let mas = ''; if (!v.c && v.d !== 'portada' && G.r) { Object.assign(G, { r: 0, mx: 1, my: 1, x: 4, y: 5 }); mas = ' y te he traído a la Pradera'; }
  G.opt.gfx = 1; TES.dicho = `La última vez el móvil cerró el juego${donde}. Para que no se repita, he puesto los gráficos en bajos${mas}. Si va fluido, súbelos a medios en Ajustes.`;
}
function cuentaCierre() { if (!TES.dicho) return false; ponConsejo('', TES.dicho, 'ligero', 40000); TES.dicho = ''; return true; }
