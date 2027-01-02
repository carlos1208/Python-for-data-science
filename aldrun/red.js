// En línea con servidor propio, para la app: da lo mismo que da Claude cuando el juego se abre allí (una sala, unos datos compartidos y quién es cada cual), pero contra un proyecto de Supabase (servidor/).
// Solo despierta en las copias de tools/movil.mjs hechas con RED_URL y RED_CLAVE. El resto del juego no nota la diferencia: pide claude.use('room' | 'db' | 'user') y ya está.
// Lo que llega de los demás son datos sin fiar: aquí se mira la forma y el tamaño, y luego cada ventana comprueba lo suyo (leeMesa, leeFicha, leePuesto…).
const CLAVE_CUENTA = 'aldrun-cuenta', RED = (() => { const m = document.querySelector('meta[name="aldrun-red"]'), u = m ? m.content.replace(/\/+$/, '') : ''; return { url: /^https?:\/\/[\w.:-]+$/.test(u) ? u : '', clave: m ? m.dataset.clave || '' : '', cta: null, tok: '', vence: 0, pide: null, mal: 0, va: 0, error: '', cod: '', cable: null, sala: null, datos: null }; })();
const REDES = { junta: 120, latido: 25e3, mudo: 12e3, mesa: 20e3, tope: 32e3, gente: 300, sondeo: 12e4, partida: 3e4 }; // milisegundos; tope: letras que se admiten en un mensaje ajeno; gente: cuánta se sigue a la vez
const LETRA_RED = 'abcdefghjkmnpqrstuvwxyz23456789', azarRed = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => LETRA_RED[v % 31]).join(''), limpiaLlave = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, ''), fallaRed = code => Object.assign(Error('red: ' + code), { code });
const llaveRed = c => (c.id + c.pase).replace(/(.{5})(?=.)/g, '$1-'); // la llave de la cuenta, para entrar desde otro móvil: diez letras que dicen quién es y veinte que lo demuestran

// ---- La cuenta: con el código nadie da su nombre ni su correo; el servidor inventa una llave y el móvil la recuerda. Quien la guarda con Google (google.js) entra en otro aparato sin llave: ahí se recuerda un permiso que se renueva (r) ----
const leeCuenta = () => { try { const c = JSON.parse(localStorage.getItem(CLAVE_CUENTA)); const uid = c && ID_ARENA.test(c.uid || '') ? c.uid : ''; return c && /^[a-z0-9]{10}$/.test(c.id) && /^[a-z0-9]{20}$/.test(c.pase) ? { id: c.id, pase: c.pase, uid, g: c.g ? 1 : 0 } : uid && typeof c.r === 'string' && /^[\w.-]{8,400}$/.test(c.r) ? { id: '', pase: '', uid, r: c.r, g: 1 } : null; } catch { return null; } };
const ponCuenta = c => { RED.cta = c; try { if (c) localStorage.setItem(CLAVE_CUENTA, JSON.stringify(c)); else localStorage.removeItem(CLAVE_CUENTA); } catch { } };
async function llamaRed(ruta, { m = 'GET', d, h = {}, libre, vivo } = {}) { // una petición al servidor. libre: sin cuenta; vivo: que acabe aunque se cierre el juego
  const va = async () => {
    const t = libre ? '' : await permisoRed(), c = new AbortController(), r = setTimeout(() => c.abort(), 20e3);
    try { const q = await fetch(RED.url + ruta, { method: m, headers: { apikey: RED.clave, 'content-type': 'application/json', ...(t ? { authorization: 'Bearer ' + t } : {}), ...h }, body: d === undefined ? undefined : JSON.stringify(d), signal: c.signal, keepalive: !!vivo }); return [q.status, await q.text()]; } catch { throw fallaRed('unavailable'); } finally { clearTimeout(r); }
  };
  let [s, t] = await va(); if (s === 401 && !libre) { RED.vence = 0; [s, t] = await va(); } let j = null; try { j = t ? JSON.parse(t) : null; } catch { } if (s >= 200 && s < 300) return j;
  throw Object.assign(fallaRed(s === 401 || s === 403 ? 'not_permitted' : s === 413 ? 'resource_exhausted' : s === 400 || s === 404 || s === 409 || s === 422 ? 'invalid_argument' : 'unavailable'), { s, dato: j });
}
function permisoRed() { // el permiso con el que se habla con el servidor dura una hora; se renueva antes de que caduque
  if (RED.tok && Date.now() < RED.vence) return Promise.resolve(RED.tok); if (RED.pide) return RED.pide;
  return RED.pide = (async () => {
    const c = RED.cta; if (!c || RED.mal) throw fallaRed('not_permitted');
    try { const o = c.pase ? await llamaRed('/auth/v1/token?grant_type=password', { m: 'POST', libre: 1, d: { email: correoRed(c.id), password: c.pase } }) : await renuevaRed(c); if (!sesionVale(o)) throw fallaRed('unavailable'); if (RED.cta !== c) throw fallaRed('unavailable'); tomaPermiso(o); const g = c.g || (((o.user.app_metadata || {}).providers) || []).includes(GOO.prov) ? 1 : 0; if (c.uid !== o.user.id || g !== (c.g || 0)) ponCuenta({ ...c, uid: o.user.id, g }); if (RED.cable) RED.cable.permiso(RED.tok); return RED.tok; }
    catch (e) { if (e.s === 400 || e.s === 403) { RED.mal = 1; RED.error = c.pase ? 'El servidor ya no reconoce esta cuenta. Entra otra vez con tu llave o con un código nuevo' : 'Tu sesión se ha cerrado. Entra otra vez con Google y todo seguirá igual'; repintaRed(); throw fallaRed('not_permitted'); } throw e; }
  })().finally(() => { RED.pide = null; });
}
const sesionVale = o => !!o && typeof o.access_token === 'string' && !!o.user && ID_ARENA.test(o.user.id || ''), tomaPermiso = o => { RED.tok = o.access_token; RED.vence = Date.now() + Math.max(60, (+o.expires_in || 3600) * .8) * 1e3; };
function renuevaRed(c) { // el permiso largo se gasta al usarlo y llega otro: se guarda enseguida, y con el juego abierto en dos pestañas van de una en una
  const va = async () => { const g = leeCuenta(); if (g && g.uid === c.uid && g.r) c.r = g.r; const o = await llamaRed('/auth/v1/token?grant_type=refresh_token', { m: 'POST', libre: 1, d: { refresh_token: c.r } }); if (o && typeof o.refresh_token === 'string' && RED.cta === c) { c.r = o.refresh_token; ponCuenta(c); } return o; }; return navigator.locks ? navigator.locks.request('aldrun-cuenta', va) : va();
}
const correoRed = id => id + '@jugadores.aldrun.invalid'; // no es un correo de verdad: el servidor pide uno por cuenta

// ---- El cable: una sola conexión abierta por la que pasan los canales. Si se corta, se vuelve a tender sola ----
class Cable {
  constructor(oye) { Object.assign(this, { oye, ws: null, n: 0, c: new Map(), fallos: 0, luego: 0, ult: 0, pend: 0, abre: 0, ido: 0 }); this.reloj = setInterval(() => this.late(), 1000); this.late(); }
  get listo() { return !!this.ws && this.ws.readyState === 1; }
  dentro(k) { const c = this.c.get(k); return this.listo && !!c && c.ok === 1; }
  async late() {
    const t = Date.now(); if (this.ido) return; if (!this.ws) { if (!this.abre && t >= this.luego) await this.tiende(); return; } if (!this.listo) { if (t - this.ult > 15e3) this.corta(); return; }
    if (this.pend && t - this.pend > REDES.mudo) return this.corta(); if (!this.pend && t - this.ult >= REDES.latido) { this.ult = this.pend = t; this.escribe('phoenix', 'heartbeat', {}, null); } if (RED.vence - t < 6e4) permisoRed().catch(() => { });
    for (const [k, c] of this.c) if (!c.ok && t >= c.luego) this.entra(k, c); else if (c.ok === 2 && t - c.t > 12e3) this.repite(c);
  }
  async tiende() {
    this.abre = 1; let tok; try { tok = await permisoRed(); } catch { this.abre = 0; return this.espera(); } this.abre = 0; if (this.ido || this.ws) return;
    const ws = this.ws = new WebSocket(`${RED.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(RED.clave)}&vsn=1.0.0`); this.ult = Date.now(); this.pend = 0; this.tok = tok;
    ws.onopen = () => { if (this.ws !== ws) return; this.ult = Date.now(); for (const [k, c] of this.c) { c.luego = 0; this.entra(k, c); } }; ws.onmessage = e => { if (this.ws === ws) protege('la red', () => this.llega(e.data)); }; ws.onclose = ws.onerror = () => { if (this.ws === ws) this.corta(); };
  }
  espera() { this.luego = Date.now() + Math.min(30e3, 1000 * 2 ** this.fallos++) * (.7 + Math.random() * .6); }
  corta() { const w = this.ws; this.ws = null; this.pend = 0; for (const c of this.c.values()) c.ok = 0; if (w) { w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch { } } if (!this.ido) this.espera(); this.oye('corte'); }
  despierta() { this.luego = 0; if (this.listo) { if (!this.pend) { this.ult = this.pend = Date.now(); this.escribe('phoenix', 'heartbeat', {}, null); } } else if (!this.ws) this.fallos = 0; this.late(); } // al volver a la app se mira enseguida si la conexión sigue viva
  escribe(topic, event, payload, join_ref) { if (!this.listo) return ''; const ref = String(++this.n); try { this.ws.send(JSON.stringify({ topic, event, payload, ref, join_ref })); } catch { } return ref; }
  entra(k, c) { if (!this.listo) return; c.ok = 2; c.t = Date.now(); c.ref = String(this.n + 1); this.escribe('realtime:' + k, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: true }, access_token: RED.tok || this.tok }, c.ref); }
  repite(c) { c.ok = 0; c.luego = Date.now() + Math.min(30e3, 1000 * 2 ** c.n++) * (.7 + Math.random() * .6); }
  pon(k) { if (this.c.has(k)) return; const c = { ok: 0, ref: '', t: 0, n: 0, luego: 0 }; this.c.set(k, c); this.entra(k, c); }
  quita(k) { const c = this.c.get(k); if (!c) return; this.c.delete(k); if (c.ok) this.escribe('realtime:' + k, 'phx_leave', {}, c.ref); }
  manda(k, event, payload) { const c = this.c.get(k); if (!this.dentro(k)) return false; this.escribe('realtime:' + k, 'broadcast', { type: 'broadcast', event, payload }, c.ref); return true; }
  permiso(t) { this.tok = t; for (const [k, c] of this.c) if (c.ok) this.escribe('realtime:' + k, 'access_token', { access_token: t }, c.ref); }
  llega(s) {
    if (typeof s !== 'string' || s.length > REDES.tope * 2) return; let m; try { m = JSON.parse(s); } catch { return; } if (!m || typeof m.topic !== 'string') return; const o = m.payload || {};
    if (m.topic === 'phoenix') { if (m.event === 'phx_reply') { this.pend = 0; this.fallos = 0; } return; } const k = m.topic.replace(/^realtime:/, ''), c = this.c.get(k); if (!c) return;
    if (m.event === 'phx_reply') { if (m.ref !== c.ref || c.ok !== 2) return; if (o.status === 'ok') { c.ok = 1; c.n = 0; this.fallos = 0; this.oye('dentro', k); } else { if (/expired|token/i.test(JSON.stringify(o.response || ''))) RED.vence = 0; this.repite(c); } }
    else if (m.event === 'phx_close' || m.event === 'phx_error') { if (c.ok && !(m.join_ref && m.join_ref !== c.ref)) { this.repite(c); this.oye('corte', k); } } else if (m.event === 'broadcast' && c.ok === 1 && o.payload && typeof o.payload === 'object') this.oye('dice', k, o.event, o.payload, s.length);
  }
  cierra() { this.ido = 1; clearInterval(this.reloj); this.corta(); }
}

// ---- La sala: todos en la plaza, con lo justo (quién es, dónde anda y qué mesa ofrece). Lo de una mesa y lo de un mapa van por canales aparte, y solo los oye quien está en ellos ----
// Se manda siempre el estado entero de cada parte. Quien entra pregunta (q) y los demás le contestan; quien se calla demasiado, deja de estar
const EN_PLAZA = ['v', 'a', 'am', 'inv'], EN_MAPA = ['po', 'ro'];
class SalaRed {
  constructor(by) { Object.assign(this, { by, peer: azarRed(12), mia: {}, env: {}, vista: new Map(), oyen: new Set(), foto: Object.freeze([]), n: 0, t: 0, t0: 0, va: 0, sucia: 0, avisos: [] }); this.pinta(); this.reloj = setInterval(() => protege('la red', () => this.late()), 1000); }
  peers() { return this.foto; }
  connected() { const c = RED.cable; return !!c && c.dentro('plaza') && (!this.mia.en || c.dentro('mesa:' + this.mia.en)); }
  onPeers(f) { this.oyen.add(f); setTimeout(() => { if (this.oyen.has(f)) f({ peers: this.foto, joined: [], left: [], updated: [] }); }); return () => this.oyen.delete(f); }
  join() { return Promise.reject(fallaRed('not_permitted')); }
  presence(p) { const m = { ...this.mia }; for (const k in p) if (p[k] === null || p[k] === undefined) delete m[k]; else m[k] = p[k]; this.mia = JSON.parse(JSON.stringify(m)); this.canales(); this.pinta(); this.pronto(); return Promise.resolve(); }
  // ---- Qué va por dónde ----
  parte(k) { const o = {}, m = this.mia, en = !!m.en, l = k === 'plaza' ? EN_PLAZA : k[2] === 'p' ? EN_MAPA : null; for (const q in m) if (l ? l.includes(q) : q === 'v' || !EN_PLAZA.includes(q) && !EN_MAPA.includes(q)) o[q] = m[q]; return l || en ? o : null; }
  lugar() { const d = this.mia.am && this.mia.am.d; return typeof d === 'string' && /^[0-9]{1,2}(\.[0-9]{1,2}){2}$/.test(d) ? d : ''; }
  canales() { // en los que hace falta estar ahora. El del mapa solo se abre si hay alguien más en él
    const c = RED.cable; if (!c) return; const d = this.lugar(), l = ['plaza']; if (this.mia.en) l.push('mesa:' + this.mia.en); if (d && !document.hidden) for (const v of this.vista.values()) { const a = v.plaza && v.plaza.d.am; if (v.by !== this.by && a && a.d === d) { l.push('mapa:' + d); break; } }
    for (const k of [...c.c.keys()]) if (!l.includes(k)) { c.manda(k, 'x', { p: this.peer }); c.quita(k); delete this.env[k]; const q = k.split(':')[0]; for (const [p, v] of this.vista) if (v[q]) { delete v[q]; this.sobra(p, v); this.sucia = 1; } } for (const k of l) c.pon(k);
  }
  sobra(p, v) { if (!v.plaza && !v.mesa && !v.mapa) this.vista.delete(p); }
  // ---- Contar lo mío ----
  pronto() { if (this.va) return; this.va = 1; setTimeout(() => { this.va = 0; this.cuenta(); }, Math.max(20, this.t0 + REDES.junta - Date.now())); }
  ritmo() { return Math.min(90, 20 + 3 * this.vista.size); } // cada cuántos segundos se recuerda que se sigue aquí: con más gente, más espaciado, porque cada aviso le llega a todos
  cuenta(ya, q) { // ya: canal por el que hay que repetirlo aunque no haya cambiado; q: además, que los demás cuenten lo suyo
    const c = RED.cable; if (!c) return; for (const k of c.c.keys()) { const o = this.parte(k); if (!o || !c.dentro(k)) continue; const j = JSON.stringify(o); if (this.env[k] === j && ya !== k) continue; if (c.manda(k, 'e', { p: this.peer, b: this.by, n: ++this.n, i: k === 'plaza' ? this.ritmo() : 0, d: o, ...(q && ya === k ? { q: 1 } : {}) })) { this.env[k] = j; this.t0 = Date.now(); if (k === 'plaza') this.t = this.t0; } }
  }
  despide() { const c = RED.cable; if (c) for (const k of c.c.keys()) c.manda(k, 'x', { p: this.peer }); this.env = {}; }
  // ---- Lo de los demás ----
  llega(k, ev, o) {
    const p = o.p, q = k.split(':')[0]; if (ev === 'c') { if (RED.datos && typeof o.c === 'string') RED.datos.nuevo(o.c); return; } if (!esTexto(p, 12, /^[a-z0-9]{12}$/) || p === this.peer) return; let v = this.vista.get(p);
    if (ev === 'x') { if (v) { if (q === 'plaza') this.vista.delete(p); else { delete v[q]; this.sobra(p, v); } this.avisa(); } return; }
    if (ev !== 'e' || !esTexto(o.b, 64, ID_ARENA) || !esEntero(o.n, 1, 1e9) || !o.d || typeof o.d !== 'object' || Array.isArray(o.d)) return; if (v && v.by !== o.b || v && v[q] && o.n <= v[q].n) return; if (!v) { if (this.vista.size >= REDES.gente) return; this.vista.set(p, v = { by: o.b }); }
    if (q === 'mesa' && o.d.en !== this.mia.en) return; const l = q === 'plaza' ? EN_PLAZA : q === 'mapa' ? EN_MAPA : null, d = {}; for (const z of Object.keys(o.d).slice(0, 40)) if (!l || l.includes(z)) d[z] = o.d[z]; v[q] = { n: o.n, d, t: Date.now(), i: esEntero(o.i, 5, 120) ? o.i : 60 };
    if (o.q === 1) setTimeout(() => this.cuenta(k), 40 + Math.random() * (q === 'plaza' ? 900 : 160)); if (q === 'plaza') this.canales(); this.avisa();
  }
  late() { // una vez por segundo: se recuerda que se sigue aquí y se olvida a quien se ha callado
    const t = Date.now(); for (const [p, v] of this.vista) { if (v.plaza && t - v.plaza.t > v.plaza.i * 2500 + 5e3) { delete v.plaza; this.sucia = 1; } if (v.mesa && t - v.mesa.t > REDES.mesa) { delete v.mesa; this.sucia = 1; } if (v.mapa && !v.plaza) delete v.mapa; this.sobra(p, v); }
    if (this.sucia) { this.canales(); this.avisa(); } if (t - this.t >= this.ritmo() * 1e3 && !document.hidden) this.cuenta('plaza');
  }
  pinta() { // la lista que ve el juego. Mientras no cambia nada es siempre la misma
    const yo = (peer, by, presence, updatedAt) => Object.freeze({ peer, by, isMe: by === this.by, sameTab: peer === this.peer, kind: 'viewer', guest: false, presence: Object.freeze(presence), updatedAt }); this.sucia = 0;
    this.foto = Object.freeze([yo(this.peer, this.by, { ...this.mia }, Date.now()), ...[...this.vista].map(([p, v]) => { const u = Math.max(...['plaza', 'mesa', 'mapa'].map(k => v[k] ? v[k].t : 0)); const q = ['plaza', 'mesa', 'mapa'].map(k => v[k] ? v[k].n : 0).join(); if (v.q === q) return v.f; v.q = q; return v.f = yo(p, v.by, { ...(v.plaza ? v.plaza.d : {}), ...(v.mapa ? v.mapa.d : {}), ...(v.mesa ? v.mesa.d : {}) }, u); })]);
  }
  avisa() { this.pinta(); if (this.pa) return; this.pa = 1; setTimeout(() => { this.pa = 0; for (const f of this.oyen) protege('la sala', () => f({ peers: this.foto, joined: [], left: [], updated: [] })); }); }
  pasa(q, k, ev, o, l) { if (q === 'dentro') { this.cuenta(k, 1); this.avisa(); } else if (q === 'corte') this.avisa(); else if (l <= REDES.tope) this.llega(k, ev, o); }
}

// ---- Los datos: una tabla con una fila por documento. De cada colección se guarda lo leído y luego solo se pide lo que ha cambiado ----
class DatosRed {
  constructor() { this.col = new Map(); this.reloj = setInterval(() => this.late(), 5e3); this.cola = null; this.tp = 0; }
  hoja(f) { const id = f.ruta.split('/').pop(), j = JSON.stringify(f.d); return Object.freeze({ id, v: f.v, exists: f.d !== null, data: () => f.d === null ? undefined : JSON.parse(j), metadata: Object.freeze({ fromCache: false, hasPendingWrites: false }) }); }
  lista(c) { const docs = [...c.m.values()].filter(d => d.exists); return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } }; }
  de(ruta) { let c = this.col.get(ruta); if (!c) this.col.set(ruta, c = { ruta, m: new Map(), hasta: 0, oyen: new Set(), t: 0, va: null, otra: 0 }); return c; }
  trae(c) { // se pide desde un poco antes de lo último leído: dos escrituras a la vez pueden acabar en otro orden
    if (c.va) { c.otra = 1; return c.va; } return c.va = (async () => {
      let n = 0; do {
        c.otra = 0; const l = await llamaRed(`/rest/v1/docs?select=ruta,v,d,act&col=eq.${encodeURIComponent(c.ruta)}&order=act.asc&limit=1000` + (c.hasta ? '&act=gte.' + encodeURIComponent(new Date(c.hasta - 1e4).toISOString()) : '&d=not.is.null')); if (!Array.isArray(l)) throw fallaRed('unavailable');
        for (const f of l) { if (!f || typeof f.ruta !== 'string' || !Number.isInteger(f.v)) continue; const a = c.m.get(f.ruta); c.hasta = Math.max(c.hasta, Date.parse(f.act) || 0); if (a && a.v >= f.v) continue; c.m.set(f.ruta, this.hoja(f)); n++; }
      } while (c.otra); c.t = Date.now(); if (n) for (const f of c.oyen) protege('los datos', () => f(this.lista(c))); return c;
    })().finally(() => { c.va = null; });
  }
  async pon(ruta, d, vivo) { const l = await llamaRed('/rest/v1/docs?on_conflict=ruta&select=ruta,v,d,act', { m: 'POST', vivo, h: { prefer: 'resolution=merge-duplicates,return=representation' }, d: { ruta, d } }), f = Array.isArray(l) && l[0], k = ruta.slice(0, ruta.lastIndexOf('/')), c = this.col.get(k); if (!f) return; if (c) { c.m.set(ruta, this.hoja(f)); for (const q of c.oyen) setTimeout(() => protege('los datos', () => q(this.lista(c)))); } if (!/^data\//.test(ruta) && !/\/luchas\//.test(ruta) && RED.cable) RED.cable.manda('plaza', 'c', { c: k }); }
  partida(ruta, d) { // la copia de la partida pesa y cambia a cada rato: se sube como mucho cada medio minuto y, si no, al salir
    const t = Date.now(), ya = () => { const q = this.cola; this.cola = null; this.tp = Date.now(); return q ? this.pon(q[0], q[1]) : Promise.resolve(); }; if (this.cola) { this.cola[1] = d; return Promise.resolve(); } this.cola = [ruta, d]; if (t - this.tp >= REDES.partida) return ya(); setTimeout(() => { if (this.cola) ya().catch(() => { }); }, this.tp + REDES.partida - t); return Promise.resolve();
  }
  suelta() { const q = this.cola; if (!q) return; this.cola = null; this.tp = Date.now(); this.pon(q[0], q[1], JSON.stringify(q[1]).length < 6e4).catch(() => { }); }
  doc(ruta) { return { get: async () => { const l = await llamaRed('/rest/v1/docs?select=ruta,v,d,act&ruta=eq.' + encodeURIComponent(ruta)); return this.hoja(Array.isArray(l) && l[0] || { ruta, v: 0, d: null }); }, set: d => /^data\//.test(ruta) ? this.partida(ruta, d) : this.pon(ruta, d), delete: () => this.pon(ruta, null) }; }
  collection(ruta) { const c = () => this.de(ruta), yo = { limit: () => yo, get: async () => this.lista(await this.trae(c())), onSnapshot: (f, mal) => { const q = c(); q.oyen.add(f); this.trae(q).then(() => { if (q.oyen.has(f)) f(this.lista(q)); }, e => { q.oyen.delete(f); if (mal) mal(e); }); return () => q.oyen.delete(f); } }; return yo; }
  nuevo(ruta) { const c = this.col.get(ruta); if (c && c.oyen.size && !c.pr) { c.pr = 1; setTimeout(() => { c.pr = 0; this.trae(c).catch(() => { }); }, 200 + Math.random() * 1200); } } // alguien ha avisado de que ha escrito
  late() { if (document.hidden) return; const t = Date.now(); for (const c of this.col.values()) if (c.oyen.size && !c.va && t - c.t > REDES.sondeo) { c.t = t; this.trae(c).catch(() => { }); } }
}

// ---- Encender y apagar ----
function enciendeRed() { // con cuenta. La sala existe desde el primer momento y dice ella misma si hay conexión; los datos esperan a que el servidor conteste
  if (!RED.url || !RED.cta || RED.sala) return; const c = RED.cta, s = RED.sala = new SalaRed(c.uid || 'u' + c.id), lista = (async () => { for (let i = 0; ; i++) { try { await permisoRed(); return; } catch (e) { if (RED.mal) throw e; await pausa(Math.min(30e3, 2000 * 2 ** i)); } } })(); lista.catch(() => { });
  lista.then(() => { s.by = RED.cta.uid; s.pinta(); RED.cable = new Cable((q, k, ev, o, l) => s.pasa(q, k, ev, o, l)); s.canales(); }, () => { });
  window.claude = { use: async q => q === 'room' ? s : q === 'db' ? (await lista, RED.datos = RED.datos || new DatosRed()) : q === 'user' ? (await lista, { id: async () => RED.cta.uid, can: async () => true, isOwner: async () => false }) : null };
}
addEventListener('pagehide', () => { if (RED.sala) RED.sala.despide(); if (RED.datos) RED.datos.suelta(); }); addEventListener('online', () => { if (RED.cable) RED.cable.despierta(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (RED.datos) setTimeout(() => RED.datos.suelta(), 50); } else { if (RED.cable) RED.cable.despierta(); if (RED.sala) { RED.sala.canales(); RED.sala.cuenta('plaza', 1); } } });
if (RED.url) { RED.cta = leeCuenta(); enciendeRed(); if (RED.cta) setTimeout(() => { if (!MR.db && MR.est === 'busca') { MR.est = 'sin'; repintaFeria(); } }, 9e3); } // sin conexión al abrir, el mercado funciona como si se jugara a solas

// ---- Entrar: con el código de invitación la primera vez; desde otro móvil, con Google o con la llave ----
function repintaRed() { if (PN && /^(sala|cfg|red)$/.test(PN.id)) pintaPanel(); if (modo === 'titulo') pintaPortada(); }
const entradaHtml = solo => `${solo ? '' : '<h3>Jugar con tus amigos</h3>'}${RED.error ? `<p class="lema${/^Ya casi/.test(RED.error) ? '' : ' no'}">${escapa(RED.error)}</p>` : ''}${hayGoogle() && !GOO.sin ? `<p>¿Ya tienes cuenta? Entra con Google y recupera tu partida.</p><div class="fila">${botonGoogle('entra', 'Entrar con Google')}</div><h3 class="raya">¿Es tu primera vez?</h3>` : ''}<p>Escribe el <b>código de invitación</b> que te han pasado. Solo hace falta la primera vez.</p><div class="codigo"><input id="codred" maxlength="44" value="${escapa(RED.cod)}" placeholder="Código o llave" aria-label="Código de invitación o llave de tu cuenta" autocomplete="off" autocapitalize="characters" spellcheck="false" ${RED.va ? 'disabled' : ''}>${boton(RED.va ? 'Entrando…' : 'Entrar', `data-a="entrared" ${RED.va ? 'disabled' : ''}`, 'oro')}</div><p class="mut">¿Ya juegas en otro móvil? También puedes escribir aquí tu llave: la tienes en Ajustes. Con el código no pedimos nombre ni correo.${GOO.hay === 1 ? ' Con Google, el servidor guarda los dos para reconocerte, y nadie del juego los ve.' : ''}</p>`;
const ponEntradaRed = b => { const i = b.querySelector('#codred'); if (!i) return; i.oninput = () => { RED.cod = i.value; }; i.onkeydown = e => { if (e.key === 'Enter') conRed(AC.entrared); }; };
P.red = { t: 'Jugar con tus amigos', chica: 1, h: () => sinEntrar() || RED.va ? entradaHtml(1) : `<p class="lema">Ya estás dentro.</p><div class="fila fin">${boton('Seguir', 'data-a="cierra"', 'oro')}</div>`, tras: b => ponEntradaRed(b) };
const sinEntrar = () => !!RED.url && (!RED.cta || !!RED.mal);
const apagaRed = () => { if (RED.cable) RED.cable.cierra(); if (RED.sala) clearInterval(RED.sala.reloj); Object.assign(RED, { mal: 0, tok: '', vence: 0, cable: null, sala: null, datos: null, cod: '', error: '' }); };
const estrenaRed = () => { RED.va = 0; EV.api = null; EV.pide = null; EV.est = 'nada'; if (!MR.db) MR.est = 'busca'; enciendeRed(); iniciaSala(); iniciaNube(); if (modo !== 'titulo' && modo !== 'crear') entraEnLinea(); };
const cambiaCuenta = (c, o) => { apagaRed(); GOO.sin = null; ponCuenta(c); tomaPermiso(o); estrenaRed(); }; // entrar con una sesión que ya ha dado el servidor
AC.entrared = async () => {
  const s = limpiaLlave(RED.cod); if (RED.va) return; if (s.length !== 30 && (s.length < 6 || s.length > 16)) { RED.error = 'Ese código no está completo. Cópialo tal como te lo han pasado'; return repintaRed(); } RED.va = 1; RED.error = ''; suena('clic'); repintaRed();
  try {
    if (GOO.sin && s.length !== 30) { const { c, o } = GOO.sin; await llamaRed('/functions/v1/entra', { m: 'POST', libre: 1, d: { codigo: s }, h: { authorization: 'Bearer ' + o.access_token } }); cambiaCuenta(c, o); RED.cod = ''; suena('confirma'); aviso('¡Ya estás dentro! Tu cuenta queda guardada con Google', 'bien'); return repintaRed(); }
    let id = s.slice(0, 10), pase = s.slice(10); if (s.length !== 30) { const o = await llamaRed('/functions/v1/entra', { m: 'POST', libre: 1, d: { codigo: s } }); id = o && o.id; pase = o && o.pase; if (!/^[a-z0-9]{10}$/.test(id || '') || !/^[a-z0-9]{20}$/.test(pase || '')) throw fallaRed('unavailable'); } const nueva = s.length !== 30; apagaRed();
    ponCuenta({ id, pase, uid: '', g: 0 }); try { await permisoRed(); } catch (e) { if (RED.mal) { RED.mal = 0; ponCuenta(null); RED.error = 'Esa llave no es correcta. Cópiala entera desde Ajustes en tu otro móvil'; RED.va = 0; return repintaRed(); } if (!nueva) { ponCuenta(null); throw e; } }
    estrenaRed(); suena('confirma'); aviso(nueva ? '¡Ya estás dentro! En Ajustes tienes tu llave, por si cambias de móvil' : '¡Hola otra vez! Ya estás en tu cuenta', 'bien'); repintaRed(); if (nueva) ofreceGoogle();
  } catch (e) { RED.va = 0; const d = e.dato && e.dato.error; RED.error = { mal: 'Ese código no existe. Repasa las letras', llena: 'Ese código ya se ha usado todas las veces. Pide otro', espera: 'Demasiados intentos seguidos. Espera diez minutos y vuelve a probar', sesion: 'Ha pasado mucho rato. Entra otra vez con Google y escribe el código' }[d] || 'No se ha podido hablar con el servidor. Mira si tienes internet y prueba otra vez'; suena('no'); repintaRed(); }
};
const redHtml = () => !RED.url ? '' : sinEntrar() ? `<div class="ajuste"><div><b>Jugar con tus amigos</b><small>Entra con el código de invitación que te hayan pasado</small></div>${boton('Entrar', 'data-a="abre:red"', 'oro')}</div>` : `<div class="ajuste"><div><b>Tu cuenta en línea</b><small>${RED.cta.g ? 'Guardada con Google. Desde otro móvil, entra con Google y tendrás tu partida.' : hayGoogle() ? 'Guárdala con Google para no perder tu partida si cambias de móvil.' : ''}${RED.cta.pase ? ' Tu llave también sirve para entrar desde otro móvil: guárdala en un sitio seguro, porque quien la tenga puede usar tu cuenta' : ''}</small></div></div>${!RED.cta.g && hayGoogle() ? `<div class="fila">${botonGoogle('une', 'Guardar con Google')}</div>` : ''}<div class="fila">${RED.cta.pase ? boton('Copiar mi llave', 'data-a="copiallave"') : ''}${boton('Salir', 'data-a="salred"')}</div>`;
AC.copiallave = async () => { const ll = llaveRed(RED.cta); suena('clic'); aviso(await copiaTexto(ll) ? 'Llave copiada: guárdala y no se la des a nadie' : 'Tu llave es <b>' + ll + '</b>'); };
AC.salred = async () => { if (!await pregunta('¿Salir de tu cuenta?', RED.cta.g ? 'Tu partida sigue en este móvil. Para volver a entrar en línea, usa Google.' : 'Tu partida sigue en este móvil, pero para volver a entrar en línea necesitarás tu llave. Cópiala antes.', 'Salir')) return; if (EV.mesa || EV.va) dejaMesa(); guarda(); if (RED.datos) RED.datos.suelta(); if (RED.cta.r) llamaRed('/auth/v1/logout?scope=local', { m: 'POST', vivo: 1 }).catch(() => { }); ponCuenta(null); setTimeout(() => location.reload(), 600); };
