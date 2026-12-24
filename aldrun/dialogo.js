// Diálogos de la historia: quién habla, el texto que va saliendo, las respuestas y la cámara. conversa(líneas) se espera como cualquier otra acción y devuelve si se llegó al final.
let CH = null; // conversación abierta: { cola, caras, r (retrato vivo), sigue (qué hace un toque), salta }
const TONO = { olmo: 262, candela: 440, rama: 370, mar: 330, dorna: 294, censo: 175, zahir: 208, bruna: 349, iris: 494, ascua: 311, alba: 392 }, GESTOS = ['use', 'idle2', 'use', 'raise'];
function deQuienEs(q) { // cómo se presenta quien habla
  if (q === 'voz' || q === 'nota') return { q, cl: q }; if (q[1] === ':') { const m = REGIONS[q[2]].m[q[4]]; return { q, n: m[0], o: REGIONS[q[2]].n, u: { mob: q.slice(2) }, hz: 150, cl: 'monstruo' }; }
  return { q, n: nombreGente(q), o: GENTE[q].o, u: { k: GENTE[q].k }, hz: TONO[q] || 300, cl: '' };
}
const renglones = x => { if (typeof x !== 'function') return [x]; const l = x(elegido()); return Array.isArray(l[0]) ? l : [l]; };
function cierraCharla() { // la quita de la pantalla; si alguien la estaba esperando, se entera
  if (!CH) return; const c = CH; CH = null; $('charla').hidden = true; $('charla').innerHTML = ''; document.body.classList.remove('charla'); clearInterval(c.t); if (c.ok) c.ok(-1);
}
const cortaCharla = () => { if (CH) { cierraCharla(); ocupado = false; } }; // algo no puede esperar a que termine: la compañía ya está en el combate
async function conversa(l, { u = null } = {}) { // u: la figura del mapa con la que se habla, para acercar la cámara
  if (!l || !l.length) return true; cierraCharla(); const c = CH = { cola: [...l], caras: new Map(), salta: 0, n: 0 }, sigue = () => CH === c; ocupado = true; quitaFicha(); quitaConsejo(); foco = null; document.body.classList.add('charla');
  $('charla').innerHTML = `<div class="busto"></div><div class="dice"><header><b></b><small></small></header><p aria-live="polite"></p><div class="ops"></div><i class="mas" aria-hidden="true"></i></div><button class="saltar" data-a="saltacharla">Saltar</button>`; $('charla').hidden = false;
  if (u && u.v && u.v.act) protege('la cámara', () => { const v = u.v, L = MUN && MUN.lider && MUN.lider.v, x = L ? (v.x * 2 + L.x) / 3 : v.x, y = L ? (v.y * 2 + L.y) / 3 : v.y; enfoca({ a: (x - y) * Math.SQRT1_2, b: (x + y - 14) * Math.SQRT1_2 + (estrecho() ? 1.5 : 1.1), z: estrecho() ? 2.3 : 2.1, y: v.act.alto * .5, el: .42 }, .8); });
  try {
    while (c.cola.length && sigue()) {
      const x = c.cola.shift(); if (typeof x === 'function') { c.cola.unshift(...renglones(x)); continue; }
      if (!x.op) { if (c.salta) continue; await diceLinea(c, x, u); continue; }
      c.salta = 0; const i = await diceLinea(c, ...renglones(x.q), u, x.op.map(o => conNombres(o[0]))); if (!sigue() || i < 0) break; const [, resto, otra] = x.op[i]; if (x.c && !otra) hist().d[x.c] = i; c.cola.unshift(...resto, ...(otra ? [x] : [])); suena('elige');
    }
  } catch (e) { anota(e, 'un diálogo'); }
  const fin = sigue(); if (u) enfoca(null, fin ? .5 : .01); if (fin) { cierraCharla(); ocupado = false; } return fin;
}
function diceLinea(c, [q, texto], u, ops) { // una frase. Con ops espera una respuesta y devuelve cuál; sin ellas, un toque
  const d = deQuienEs(q), $c = $('charla'), s = conNombres(texto), p = $c.querySelector('p'), o = $c.querySelector('.ops'), busto = $c.querySelector('.busto'); $c.className = d.cl; $c.querySelector('header').hidden = !d.n; $c.querySelector('header b').textContent = d.n || ''; $c.querySelector('header small').textContent = d.o || ''; o.innerHTML = '';
  if (c.q !== q) { // cambia quien habla: entra su retrato
    c.q = q; c.n = 0; busto.replaceChildren(); c.r = null; if (d.u) { let r = c.caras.get(q); if (!r || r.muerto) { r = RETRATO.vivo(document.createElement('canvas'), d.u, { giro: .42, quieto: 1, peana: 0, zoom: 1.5, y: .16 }); c.caras.set(q, r); } busto.append(r.lienzo); c.r = r; busto.style.animation = 'none'; void busto.offsetWidth; busto.style.animation = ''; }
  }
  const gesto = GESTOS[c.n++ % GESTOS.length]; if (c.r) c.r.una(gesto, { v: .9 }); if (u && u.v && u.v.act && u.k && VECINOS[u.k] === VECINOS[(d.u || {}).k]) u.v.act.una(gesto, { v: .9 });
  return new Promise(ok => {
    c.ok = ok; let k = 0; const N = s.length, v = document.createElement('span'), r = document.createElement('span'); r.className = 'aun'; p.replaceChildren(v, r); const pinta = () => { v.textContent = s.slice(0, k); r.textContent = s.slice(k); }; pinta(); $c.classList.add('habla'); clearInterval(c.t);
    const todo = () => { clearInterval(c.t); k = N; pinta(); $c.classList.remove('habla'); if (ops) { o.innerHTML = ops.map((t, i) => `<button data-a="responde:${i}"><kbd>${i + 1}</kbd><span>${escapa(t)}</span></button>`).join(''); c.sigue = null; } else c.sigue = () => { suena('clic', .5); ok(0); }; };
    let t0 = performance.now(); c.t = setInterval(() => { const t = performance.now(); if (document.hidden) { t0 = t; return; } const n = Math.min(N, k + Math.max(1, Math.round((t - t0) * .062))); t0 = t; if (d.hz && n > k && (k / 4 | 0) !== (n / 4 | 0) && /[^\s.,;:!?]/.test(s[n - 1] || '')) protege('la voz', () => SON.voz(d.hz)); k = n; pinta(); if (k >= N) todo(); }, 34); c.sigue = todo; c.responde = i => { if (ops && ops[i] !== undefined && k >= N) ok(i); };
  });
}
AC.responde = i => { if (CH && CH.responde) CH.responde(+i); };
AC.saltacharla = () => { const c = CH; if (!c) return; suena('clic', .5); c.salta = 1; if (c.sigue) { c.sigue(); if (CH === c && c.sigue) c.sigue(); } }; // pasa de largo hasta la próxima pregunta: lo que se decide no se salta
$('charla').addEventListener('click', e => { if (CH && CH.sigue && !e.target.closest('button')) CH.sigue(); });
function teclaCharla(k) { if (k === 'escape') AC.saltacharla(); else if (/^[1-9]$/.test(k)) AC.responde(k - 1); else if ((k === ' ' || k === 'enter') && CH.sigue) CH.sigue(); }
