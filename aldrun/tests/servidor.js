// Un servidor de mentira que contesta como Supabase en lo que usa red.js: cuentas, tabla de documentos y canales en directo. Sin dependencias. El de verdad se prueba aparte, en .github/workflows/red.yml
const http = require('http'), { createHash, randomBytes } = require('crypto');
class Hilo { // un WebSocket del lado del servidor, con lo justo
  constructor(s) { this.s = s; this.b = Buffer.alloc(0); this.trozos = []; s.on('data', d => { this.b = Buffer.concat([this.b, d]); while (this.lee()); }); s.on('close', () => this.fin()); s.on('error', () => this.fin()); }
  fin() { if (!this.ido) { this.ido = 1; if (this.cierra) this.cierra(); } }
  lee() {
    const b = this.b; if (b.length < 2) return false; let l = b[1] & 127, o = 2; if (l === 126) { if (b.length < 4) return false; l = b.readUInt16BE(2); o = 4; } else if (l === 127) { if (b.length < 10) return false; l = Number(b.readBigUInt64BE(2)); o = 10; } const t = o + 4 + l; if (b.length < t) return false;
    const m = b.subarray(o, o + 4), d = Buffer.from(b.subarray(o + 4, t)); for (let i = 0; i < l; i++) d[i] ^= m[i & 3]; this.b = b.subarray(t); const op = b[0] & 15; if (op === 8) { this.s.end(); return false; } if (op === 9) { this.marco(10, d); return true; } if (op > 2) return true; this.trozos.push(d); if (b[0] & 128) { const j = Buffer.concat(this.trozos).toString(); this.trozos = []; if (this.dice) this.dice(j); } return true;
  }
  marco(op, d) { if (this.ido) return; const l = d.length, h = l < 126 ? Buffer.from([128 | op, l]) : l < 65536 ? Buffer.from([128 | op, 126, l >> 8, l & 255]) : (() => { const q = Buffer.alloc(10); q[0] = 128 | op; q[1] = 127; q.writeBigUInt64BE(BigInt(l), 2); return q; })(); this.s.write(Buffer.concat([h, d])); }
  manda(o) { this.marco(1, Buffer.from(JSON.stringify(o))); }
}
const CANAL = /^realtime:(plaza|mesa:[a-z0-9]{4}|mapa:\d{1,2}(\.\d{1,2}){2})$/;
module.exports = class Servidor {
  constructor({ lag = 40, dura = 3600 } = {}) { Object.assign(this, { lag, dura, cuentas: new Map(), permisos: new Map(), filas: new Map(), codigos: new Map(), hilos: new Set(), cortados: new Set(), cae: 0, v: 0, n: { entran: 0, salen: 0, letras: 0, pide: 0, mayor: 0 }, negadas: [], escritas: [], ult: 0 }); }
  async abre() { this.s = http.createServer((q, r) => this.pide(q, r)); this.s.on('upgrade', (q, s) => this.cable(q, s)); await new Promise(ok => this.s.listen(0, '127.0.0.1', ok)); return this.url = `http://127.0.0.1:${this.s.address().port}`; }
  cierra() { for (const h of this.hilos) h.s.destroy(); if (this.s) this.s.close(); }
  cuenta(uid, id = randomBytes(5).toString('hex'), pase = randomBytes(10).toString('hex')) { const c = { uid, id, pase }; this.cuentas.set(id, c); return c; }
  corta(uid, si = true) { if (si) { this.cortados.add(uid); for (const h of [...this.hilos]) if (h.uid === uid) h.s.destroy(); } else this.cortados.delete(uid); }
  puede(uid, ruta) { return new RegExp(`^(arena/${uid}(/luchas/\\d{1,3})?|mercado/${uid}|data/users/${uid}/save)$`).test(ruta); }
  pon(ruta, d) { const a = this.ult = Math.max(Date.now(), this.ult + 1), f = { ruta, v: ++this.v, d, act: new Date(a).toISOString() }; this.filas.set(ruta, f); return f; }
  async pide(q, r) {
    const u = new URL(q.url, 'http://x'), di = (s, o) => setTimeout(() => { r.writeHead(s, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }); r.end(o === undefined ? '' : JSON.stringify(o)); }, this.lag); if (q.method === 'OPTIONS') return di(204); let t = ''; for await (const c of q) t += c; this.n.pide++; if (this.cae) return q.socket.destroy(); if (!q.headers.apikey) return di(401, { message: 'sin clave' }); const o = t ? JSON.parse(t) : null, a = u.searchParams;
    if (u.pathname === '/functions/v1/entra') { const c = this.codigos.get(o.codigo); if (c === undefined) return di(400, { error: 'mal' }); if (!c) return di(400, { error: 'llena' }); this.codigos.set(o.codigo, c - 1); const k = this.cuenta('p-' + randomBytes(6).toString('hex')); return di(200, { id: k.id, pase: k.pase }); }
    if (u.pathname === '/auth/v1/token') { const c = this.cuentas.get(String(o.email).split('@')[0]); if (!c || c.pase !== o.password) return di(400, { error_code: 'invalid_credentials' }); if (this.cortados.has(c.uid)) return q.socket.destroy(); const k = randomBytes(8).toString('hex'); this.permisos.set(k, { uid: c.uid, t: Date.now() + this.dura * 1e3 }); return di(200, { access_token: k, expires_in: this.dura, user: { id: c.uid } }); }
    const p = this.permisos.get(String(q.headers.authorization || '').slice(7)); if (!p || p.t < Date.now()) return di(401, { message: 'JWT expired' }); if (this.cortados.has(p.uid)) return q.socket.destroy(); if (u.pathname !== '/rest/v1/docs') return di(404, {});
    if (q.method === 'GET') { const eq = k => a.has(k) ? a.get(k).replace(/^eq\./, '') : null, col = eq('col'), ruta = eq('ruta'), des = a.has('act') ? Date.parse(a.get('act').replace(/^gte\./, '')) : 0; return di(200, [...this.filas.values()].filter(f => (ruta ? f.ruta === ruta : f.ruta.slice(0, f.ruta.lastIndexOf('/')) === col) && (!/^data\//.test(f.ruta) || f.ruta.split('/')[2] === p.uid) && Date.parse(f.act) >= des && (!a.has('d') || f.d !== null)).sort((x, y) => x.act < y.act ? -1 : 1)); }
    if (q.method === 'POST') { if (!this.puede(p.uid, o.ruta)) { this.negadas.push(p.uid + ' en ' + o.ruta); return di(403, { code: '42501' }); } if (o.d !== null && (typeof o.d !== 'object' || Array.isArray(o.d)) || !/^data\//.test(o.ruta) && JSON.stringify(o.d).length > 6e4) return di(400, {}); this.escritas.push(p.uid + (o.d === null ? ' quita ' : ' pon ') + o.ruta); return di(201, [this.pon(o.ruta, o.d)]); } di(405, {});
  }
  cable(q, s) {
    const u = new URL(q.url, 'http://x'); if (this.cae || u.pathname !== '/realtime/v1/websocket' || !u.searchParams.get('apikey')) return s.destroy(); s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
    const h = new Hilo(s); h.c = new Map(); this.hilos.add(h); h.cierra = () => this.hilos.delete(h); const luego = f => setTimeout(() => { if (!h.ido) f(); }, this.lag);
    h.dice = t => {
      const m = JSON.parse(t), di = (status, response = {}) => luego(() => h.manda({ topic: m.topic, event: 'phx_reply', payload: { status, response }, ref: m.ref })); this.n.entran++; this.n.letras += t.length; this.n.mayor = Math.max(this.n.mayor, t.length); if (m.event === 'heartbeat') return di('ok');
      if (m.event === 'phx_join') { const p = this.permisos.get(m.payload.access_token); if (!p || p.t < Date.now()) return di('error', { reason: 'InvalidJWTToken: Token has expired' }); if (this.cortados.has(p.uid)) return s.destroy(); if (!m.payload.config.private || !CANAL.test(m.topic)) return di('error', { reason: 'Unauthorized: You do not have permissions to read from this Channel topic' }); h.uid = p.uid; h.c.set(m.topic, { ref: m.join_ref, t: p.t }); return di('ok', { postgres_changes: [] }); }
      if (m.event === 'phx_leave') { h.c.delete(m.topic); return di('ok'); } const c = h.c.get(m.topic); if (!c) return; if (m.event === 'access_token') { const p = this.permisos.get(m.payload.access_token); if (p) c.t = p.t; return; } if (c.t < Date.now()) { h.c.delete(m.topic); return luego(() => h.manda({ topic: m.topic, event: 'phx_close', payload: {}, ref: null })); }
      if (m.event === 'broadcast') for (const o of this.hilos) if (o !== h && o.c.has(m.topic)) { this.n.salen++; setTimeout(() => { if (!o.ido && o.c.has(m.topic)) o.manda({ topic: m.topic, event: 'broadcast', payload: m.payload, ref: null }); }, this.lag * (1 + Math.random() * .4)); }
    };
  }
};
