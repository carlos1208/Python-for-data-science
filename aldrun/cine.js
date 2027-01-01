// Cinemáticas: vídeos a pantalla completa con la voz escrita debajo, que se pueden saltar. Mientras se ve una, el mundo 3D descansa para dejarle sitio al móvil.
// «planos» dice dónde está lo que importa en cada momento, para que en un móvil en vertical la imagen siga la acción: [desde, hasta, centro, aumento, centro al final, aumento al final].
// El centro va de 0 a 1 a lo ancho del vídeo; con aumento 0 se ve entero a lo ancho y con 1 llena la pantalla a lo alto.
const CINES = {
  intro: {
    n: 'Introducción', v: 'video/intro.mp4', titulo: 28.9,
    voz: [[.9, 4.95, 'Todo lo que ha ocurrido en el mundo está escrito en un libro.'], [7.35, 11.2, 'Una noche, el Silencio le arrancó diez páginas.'], [11.9, 14.2, 'Y nadie recuerda qué decían.'], [15.55, 18.5, 'Pero aún hay quien se atreve a buscarlas.'], [20.9, 22.6, 'Elige tu camino.'], [25.15, 26.9, 'Reúne a los tuyos.'], [27.1, 29.6, 'Y escribe tú lo que falta.']],
    planos: [[0, 3.87, .5, .6, .53, .78], [3.87, 7.33, .5, .42, .5, .36], [7.33, 10.9, .5, .62, .5, .8], [10.9, 14.78, .5, .62, .5, .9], [14.78, 17.6, .47, .55, .48, .68], [17.6, 20.85, .5, .5, .5, .5], [20.85, 23.18, .5, .7, .5, .8], [23.18, 25.47, .5, .8, .5, .66], [25.47, 31, .49, .1, .5, .6]],
  },
  jefe: { // monstruos, duelo y dragón: se ve una vez, antes del primer jefe
    n: 'Los combates de Aldrún', v: 'video/jefe.mp4', voz: [],
    planos: [[0, 1.35, .4, .5, .4, .62], [1.35, 1.85, .42, .62, .48, .62], [1.85, 3, .44, .62, .55, .6], [3, 4.12, .62, .5, .6, .42], [4.12, 5.6, .5, .14, .5, .2], [5.6, 6.9, .42, .6, .55, .62], [6.9, 7.82, .5, .6, .47, .8], [7.82, 9.04, .5, 0, .5, .04], [9.04, 12.4, .5, .4, .49, .52], [12.4, 13.5, .5, .5, .5, .7], [13.5, 15, .5, .7, .5, 1]],
  },
};
let CINE = null; // la que se está viendo
const cinesVistos = () => arcon.lee('aldrun-cine') || {};

// Devuelve 1 cuando se ha visto o saltado, y 0 si no se ha podido abrir
function veCine(id) {
  const q = CINES[id]; if (!q || CINE) return Promise.resolve(0); const d = document.createElement('div'), antes_ = ocupado, mudo = !(G ? G.opt.mus || G.opt.snd : !silencio); d.id = 'cine'; d.className = 'espera'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', q.n);
  d.innerHTML = `<div class="rollo"><video playsinline preload="auto" disablepictureinpicture></video></div>${q.titulo ? '<h1><small>Crónicas de</small>Aldrún</h1>' : ''}<p aria-live="off"></p><i class="rueda"></i><button class="bt oro gran dale" hidden>Ver</button><div class="mandos"><button class="bt son ${mudo ? 'no' : ''}" aria-label="Sonido">♪</button><button class="bt salta">Saltar</button></div>`;
  const v = d.querySelector('video'), p = d.querySelector('p'), rollo = d.querySelector('.rollo'), dale = d.querySelector('.dale'), son = d.querySelector('.son'); v.muted = mudo; v.volume = .95;
  return new Promise(listo => {
    let fin = 0, plazo = 0, reloj = 0, dicho = -2; const C = CINE = { id, v, q, salta: () => acaba(1) }; ocupado = true; callaSonido(1);
    const acaba = ok => {
      if (fin) return; fin = 1; clearTimeout(plazo); cancelAnimationFrame(reloj); document.removeEventListener('visibilitychange', vista); removeEventListener('resize', mide_); if (ok) { const l = cinesVistos(); l[id] = 1; arcon.pon('aldrun-cine', l); }
      d.classList.add('fuera'); const baja = setInterval(() => { v.volume = Math.max(0, v.volume - .16); }, 80); CINE = null; ocupado = antes_; if (!document.hidden) callaSonido(0); setTimeout(() => { clearInterval(baja); v.pause(); v.removeAttribute('src'); v.load(); d.remove(); }, 650); listo(ok);
    };
    const vista = () => { if (document.hidden) v.pause(); else if (dale.hidden) ve(); }, ve = () => { const r = v.play(); if (r) r.then(() => { dale.hidden = true; }).catch(e => { if (fin) return; if (e.name === 'NotAllowedError') { dale.hidden = false; d.classList.remove('espera'); clearTimeout(plazo); } else if (e.name !== 'AbortError') falla(e); }); };
    const falla = e => { if (fin) return; anota(e instanceof Error ? e : new Error('el vídeo no se abre: ' + (v.error ? v.error.code + ' ' + v.error.message : 'tarda demasiado')), 'una cinemática'); aviso('No se ha podido abrir el vídeo.', 'malo'); acaba(0); }, espera = () => { clearTimeout(plazo); plazo = setTimeout(falla, 20000); };
    const mide_ = () => encuadraCine(C, rollo, v.currentTime), cuadroCine = () => { if (fin) return; reloj = requestAnimationFrame(cuadroCine); const t = v.currentTime, i = q.voz.findIndex(f => t >= f[0] && t < f[1]); mide_(); if (i !== dicho) { dicho = i; if (i >= 0) p.textContent = q.voz[i][2]; p.classList.toggle('on', i >= 0); } if (q.titulo) d.classList.toggle('titulo', t >= q.titulo); };
    v.onplaying = () => { clearTimeout(plazo); d.classList.remove('espera'); }; v.onwaiting = () => { d.classList.add('espera'); espera(); }; v.onended = () => acaba(1); v.onerror = falla; d.querySelector('.salta').onclick = () => { suena('clic'); acaba(1); }; son.onclick = () => { v.muted = !v.muted; son.classList.toggle('no', v.muted); }; dale.onclick = () => { espera(); ve(); };
    document.addEventListener('visibilitychange', vista); addEventListener('resize', mide_); document.body.append(d); requestAnimationFrame(() => d.classList.add('on')); v.src = q.v; espera(); cuadroCine(); ve();
  });
}
// En horizontal, el vídeo entero; en vertical, aumentado y centrado en lo que pasa
function encuadraCine(C, rollo, t) {
  const w = innerWidth, h = innerHeight, r = C.v.videoWidth ? C.v.videoWidth / C.v.videoHeight : 1.75, cabe = Math.min(w, h * r), llena = Math.max(w, h * r); let a = cabe, c = .5;
  if (w / h < 1.2) { const l = C.q.planos, s = l.find(s => t < s[1]) || l[l.length - 1], k = Math.max(0, Math.min(1, (t - s[0]) / (s[1] - s[0]))), m = k * k * (3 - 2 * k); a = cabe + (llena - cabe) * (s[3] + (s[5] - s[3]) * m); c = s[2] + (s[4] - s[2]) * m; } else if (w / h < r * 1.06) a = llena < w * 1.25 ? llena : cabe;
  const x = a > w ? Math.max(w - a, Math.min(0, w / 2 - a * c)) : (w - a) / 2, b = a / r; rollo.style.cssText = `width:${a.toFixed(1)}px;height:${b.toFixed(1)}px;transform:translate(${x.toFixed(1)}px,${((h - b) / 2).toFixed(1)}px)`; rollo.classList.toggle('bordes', b < h - 4); rollo.parentNode.style.setProperty('--cine', ((h - b) / 2).toFixed(0) + 'px');
}
const cineUna = id => cinesVistos()[id] ? 0 : veCine(id); // la enseña solo la primera vez
AC.cine = id => { if (ocupado) return; suena('clic'); return veCine(id); };
