// Entrar con Google, para no perder la sesión ni la partida al cambiar de móvil. Google solo dice quién es cada cual: para jugar en línea sigue haciendo falta el código, una vez.
// El botón aparece solo cuando el servidor tiene Google encendido (servidor/LEEME.md). La vuelta trae un código de un solo uso que no vale nada sin el secreto que se queda en este aparato (PKCE).
const CLAVE_GOOGLE = 'aldrun-google', GOO = { prov: 'google', hay: -1, va: 0, t: 0, sin: null }, VUELTA_APP = 'com.cronicasdealdrun.juego://entra'; // hay: -1 aún no se sabe; sin: quién ha entrado con Google y todavía no ha puesto su código
const G_LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const hayGoogle = () => { miraGoogle(); return GOO.hay === 1; }, botonGoogle = (que, t) => `<button class="google" data-a="google:${que}" ${GOO.va ? 'disabled' : ''}>${G_LOGO}<span>${GOO.va ? 'Abriendo Google…' : t}</span></button>`;
function miraGoogle() { // pregunta al servidor si se puede entrar con Google. Sin conexión, se vuelve a mirar más tarde
  if (!RED.url || GOO.hay >= 0 || Date.now() - GOO.t < 15e3) return; GOO.t = Date.now(); llamaRed('/auth/v1/settings', { libre: 1 }).then(o => { GOO.hay = o && o.external && o.external[GOO.prov] === true ? 1 : 0; if (GOO.hay) repintaRed(); }, () => { });
}
const leeGoogle = () => { try { const p = JSON.parse(localStorage.getItem(CLAVE_GOOGLE)); localStorage.removeItem(CLAVE_GOOGLE); return p && /^[a-z0-9]{64}$/.test(p.v) && Date.now() - p.t < 9e5 ? p : null; } catch { return null; } };
AC.google = async que => { // que: 'entra' (ya tengo cuenta, o quiero una) o 'une' (guardar con Google la cuenta que ya tengo aquí)
  if (GOO.va || RED.va) return; GOO.va = 1; RED.error = ''; suena('clic'); repintaRed();
  try {
    const v = azarRed(64), h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))), reto = btoa(String.fromCharCode(...h)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), fuera = PUENTE && PUENTE.google;
    const q = new URLSearchParams({ provider: GOO.prov, redirect_to: fuera ? VUELTA_APP : new URL('./', location.href.split(/[?#]/)[0]).href, code_challenge: reto, code_challenge_method: 's256', prompt: 'select_account' }); let u = RED.url + '/auth/v1/authorize?' + q;
    if (que === 'une') { const o = await llamaRed('/auth/v1/user/identities/authorize?' + q + '&skip_http_redirect=true'); u = o && o.url; } if (!/^https?:\/\//.test(u || '')) throw fallaRed('unavailable');
    localStorage.setItem(CLAVE_GOOGLE, JSON.stringify({ v, que: que === 'une' ? 'une' : 'entra', t: Date.now() })); if (modo !== 'titulo' && modo !== 'crear') guarda(); if (RED.datos) RED.datos.suelta();
    if (!fuera) return location.assign(u); PUENTE.google(u); GOO.va = 0; repintaRed(); // en la app se abre el navegador del móvil: Google no deja entrar desde dentro de otra app
  } catch (e) { GOO.va = 0; RED.error = e.dato && /manual_linking/.test(e.dato.error_code || '') ? 'Unir cuentas con Google todavía no está encendido en el servidor' : 'No se ha podido abrir Google. Mira si tienes internet y prueba otra vez'; suena('no'); if (que === 'une') { aviso(RED.error, 'mal'); RED.error = ''; } repintaRed(); }
};
const MAL_GOOGLE = { signup_disabled: 'Ese Google todavía no tiene cuenta en el juego. Escribe primero tu código de invitación y después podrás guardarla con Google', identity_already_exists: 'Ese Google ya guarda otra cuenta del juego. Para usarla, toca «Salir» en Ajustes y entra con Google', access_denied: 'No has terminado de entrar con Google. Prueba otra vez cuando quieras' };
async function vuelveGoogle(s) { // la vuelta desde Google: «?code=…» si ha ido bien y «?error_code=…» si no
  const i = s.search(/[?#]/), q = new URLSearchParams(i < 0 ? '' : s.slice(i + 1).replace(/#/g, '&')), cod = q.get('code') || '', mal = q.get('error_code') || q.get('error') || ''; if (!cod && !mal) return; const p = leeGoogle(); if (!p) return; GOO.va = 0; RED.va = 1; let di = '', o = null;
  try {
    if (!/^[\w-]{8,200}$/.test(cod)) di = MAL_GOOGLE[mal] || (/denied/.test(mal) ? MAL_GOOGLE.access_denied : 'Google no ha contestado bien. Prueba otra vez');
    else { o = await llamaRed('/auth/v1/token?grant_type=pkce', { m: 'POST', libre: 1, d: { auth_code: cod, code_verifier: p.v } }); if (!sesionVale(o)) throw fallaRed('unavailable'); }
    if (o && p.que === 'une') { if (!RED.cta || RED.cta.uid && RED.cta.uid !== o.user.id) di = 'Ese Google es de otra cuenta del juego'; else ponCuenta({ ...RED.cta, uid: o.user.id, g: 1 }); }
    else if (o) { const c = { id: '', pase: '', uid: o.user.id, r: o.refresh_token, g: 1 }; if (await llamaRed('/rest/v1/rpc/soy_miembro', { m: 'POST', libre: 1, d: {}, h: { authorization: 'Bearer ' + o.access_token } }) === true) { await tituloListo(); cambiaCuenta(c, o); } else { GOO.sin = { c, o }; di = 'Ya casi está. Como es tu primera vez, escribe tu código de invitación'; } }
  } catch { di = 'No se ha podido terminar de entrar con Google. Mira si tienes internet y prueba otra vez'; }
  RED.va = 0; await tituloListo(); if (!di) { suena('confirma'); aviso(p.que === 'une' ? 'Cuenta guardada con Google. Desde otro móvil, entra con Google y tendrás tu partida' : '¡Hola! Ya estás en tu cuenta', 'bien'); return repintaRed(); }
  if (p.que === 'une') aviso(di, 'mal'); else { RED.error = di; if (modo === 'titulo' && !PN) abre('red'); } suena('no'); repintaRed();
}
const tituloListo = async () => { while (modo === 'carga' || ocupado) await pausa(150); };
const ofreceGoogle = async () => { if (GOO.hay === 1 && RED.cta && !RED.cta.g && await pregunta('¿Guardar tu cuenta con Google?', 'Así no pierdes tu partida si cambias de móvil o se borra el navegador. El servidor guarda tu nombre y tu correo solo para reconocerte: nadie del juego los ve.', 'Guardar con Google', 'Ahora no')) AC.google('une'); };
window.vueltaGoogle = () => { const s = PUENTE && PUENTE.vuelta ? PUENTE.vuelta() : ''; if (s) vuelveGoogle(String(s)); }; // la app avisa de que el navegador ha devuelto a la persona al juego
if (RED.url) { miraGoogle(); if (PUENTE) window.vueltaGoogle(); else if (/[?&#](code|error|error_code)=/.test(location.search + location.hash)) { const s = location.search + location.hash; history.replaceState(null, '', location.pathname); vuelveGoogle(s); } }
