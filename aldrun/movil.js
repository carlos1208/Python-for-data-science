// El juego como aplicación: lo que cambia cuando se abre desde la app de Android o instalado como web en el móvil. Suelto o como artefacto, nada de esto se ve.
// La versión solo está en las copias que hace tools/movil.mjs; «Aldrun» es el puente que pone la app de Android (movil/android).
const PUENTE = window.Aldrun || null, APP = { v: (document.querySelector('meta[name="aldrun-version"]') || {}).content || '', pide: null, nueva: null, ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 };
const appPuesta = () => !!PUENTE || !!navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

// ---- Copiar y compartir: en la app de Android lo hace el móvil; en lo demás, el navegador ----
async function copiaTexto(t) {
  if (PUENTE) try { return !!PUENTE.copia(t); } catch { } if (navigator.clipboard) try { await navigator.clipboard.writeText(t); return true; } catch { }
  const e = document.createElement('textarea'); e.value = t; e.style.cssText = 'position:fixed;left:-99px;opacity:0'; document.body.append(e); e.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } e.remove(); return ok;
}
async function comparteTexto(t) { // true si se ha abierto la hoja de compartir; si no la hay, se copia
  if (PUENTE) try { if (PUENTE.comparte(t)) return true; } catch { } if (navigator.share) try { await navigator.share({ text: t }); return true; } catch (e) { if (e.name === 'AbortError') return true; }
  const ok = await copiaTexto(t); aviso(ok ? 'Copiado: pégalo donde quieras' : 'El móvil no deja copiar', ok ? '' : 'mal'); return ok;
}
const aparatoApp = () => `${PUENTE ? PUENTE.aparato() : APP.ios ? 'iPhone o iPad' : 'web'}, ${innerWidth}×${innerHeight}, gráficos ${['bajos', 'medios', 'altos'][M3.calidad]}`;
AC.opina = () => { suena('clic'); return comparteTexto(`Crónicas de Aldrún, versión ${APP.v}\n\nQué me ha gustado:\n\nQué no funciona o no se entiende:\n\n(${aparatoApp()}; grupo de nivel ${Math.max(...grupo().map(h => h.lvl))}; fallos apuntados: ${FALLOS.length}${FALLOS.slice(-3).map(f => `; ${f.d}: ${String(f.m).slice(0, 140)}`).join('')})`); };
AC.llevacod = () => { const c = aCodigo(partidaReal()); PN.cod = c; suena('clic'); return comparteTexto(c); };
const appHtml = () => redHtml() + (!APP.v ? '' : `<div class="ajuste"><div><b>Cuéntanos qué tal</b><small>Versión ${APP.v}. Abre un mensaje con lo justo para poder arreglar lo que falle</small></div>${boton('Opinar', 'data-a="opina"')}</div>`);

// ---- Instalar: en iPhone se hace a mano desde Safari; en los demás lo ofrece el navegador ----
addEventListener('beforeinstallprompt', e => { if (!APP.v) return; e.preventDefault(); APP.pide = e; if (modo === 'titulo') pintaPortada(); });
const instalaHtml = () => !APP.v || appPuesta() || !(APP.ios || APP.pide) ? '' : '<button class="seguro" data-a="instala">Instalar el juego en este móvil</button>';
AC.instala = async () => { suena('clic'); if (APP.pide) { const p = APP.pide; APP.pide = null; p.prompt(); await p.userChoice.catch(() => { }); return pintaPortada(); } await pregunta('Instalar en el iPhone', 'Con esta página abierta en Safari, toca el botón <b>Compartir</b> (el cuadrado con una flecha hacia arriba), baja hasta <b>Añadir a pantalla de inicio</b> y pulsa <b>Añadir</b>. Desde ese icono se abre a pantalla completa y funciona sin conexión. ' + (RED.cta ? RED.cta.g ? 'La primera vez, entra ahí con Google y tendrás tu partida.' : 'La primera vez, entra ahí con tu llave, que está en Ajustes, y tendrás tu partida.' : 'Tu partida empieza de cero ahí: si ya tienes una, llévate antes su código desde Ajustes.'), 'Entendido', 'Cerrar'); };

// ---- Botón «atrás» de Android: cierra lo que haya abierto. Devuelve 1 si ya ha hecho algo; con 0, la app pregunta si se quiere salir ----
window.atrasApp = () => {
  if (CINE) { CINE.salta(); return 1; }
  if (!$('duda').hidden) { $('duda').querySelector('[data-no]').click(); return 1; } if (CH && !PN) { teclaCharla('escape'); return 1; } if (PN) { if (P[PN.id].fijo) return 1; cierra(); return 1; }
  if (modo === 'crear') { AC.vuelve(); return 1; } if (enCampo() && modo === 'previa') { AC.entsale(); return 1; } if (modo === 'lucha') { if (LU && LU.hz) { LU.hz = null; calcula(); refresca(); } else abre('cfg'); return 1; } return 0;
};

// ---- Sin conexión: un trabajador guarda el juego entero y trae lo nuevo por detrás. Lo nuevo entra en la portada, nunca a mitad de partida ----
setInterval(() => { if (!APP.nueva || modo !== 'titulo' || ocupado) return; if (APP.nueva.state === 'installed') APP.nueva.postMessage('entra'); else APP.nueva = null; }, 1500); // se insiste hasta que entra: si el anterior está a medias con algo, el primer aviso no basta
if (APP.v && !PUENTE && 'serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
  const habia = !!navigator.serviceWorker.controller; let ya = 0; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!habia || ya++) return; if (modo === 'titulo') location.reload(); });
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(r => { const mira = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) APP.nueva = w; }); if (r.waiting && navigator.serviceWorker.controller) APP.nueva = r.waiting; mira(r.installing); r.addEventListener('updatefound', () => mira(r.installing)); const busca = () => r.update().catch(() => { }); if (habia) busca(); document.addEventListener('visibilitychange', () => { if (!document.hidden) busca(); }); }).catch(() => { }));
  // Si al recargar se ha colado la versión anterior con el trabajador nuevo ya puesto, se recarga una vez más. Si el nuevo aún espera, aquí no se pide nada: esa petición despertaría al viejo justo cuando se va, y el nuevo no llegaría a entrar
  if (habia) addEventListener('load', () => setTimeout(async () => { try { const r = await navigator.serviceWorker.getRegistration(); if (!r || r.waiting || r.installing) return; const m = /data-huella="(\w+)"/.exec(await (await fetch('index.html')).text()), mia = document.querySelector('meta[name="aldrun-version"]').dataset.huella; while (ocupado) await pausa(500); if (m && m[1] !== mia && modo === 'titulo' && sessionStorage.getItem('aldrun-va') !== m[1]) { sessionStorage.setItem('aldrun-va', m[1]); location.reload(); } } catch { } }, 2500));
  if (navigator.storage && navigator.storage.persist && appPuesta()) navigator.storage.persist().catch(() => { });
}
