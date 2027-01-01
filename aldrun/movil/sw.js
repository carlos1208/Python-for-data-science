// Trabajador de la versión web instalable: guarda el juego entero en el móvil para que se abra sin conexión. tools/movil.mjs rellena la lista.
// Cada archivo se guarda con su huella: al salir una versión nueva solo se baja lo que ha cambiado, y la anterior sigue entera hasta que se cambia de una a otra.
const LISTA = new Map(/*LISTA*/[]), CAJA = 'aldrun', clave = (f, h) => new URL(f + '?' + h, registration.scope).href;
addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CAJA), faltan = []; for (const [f, h] of LISTA) if (!await c.match(clave(f, h))) faltan.push([f, h]);
  const baja = async () => { for (let q; (q = faltan.pop());) { const r = await fetch(new Request(new URL(q[0], registration.scope), { cache: 'reload' })); if (!r.ok) throw Error(q[0] + ': ' + r.status); await c.put(clave(...q), r); } }; await Promise.all([1, 2, 3, 4, 5, 6].map(baja));
})()));
addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(CAJA), vale = new Set([...LISTA].map(q => clave(...q))); for (const k of await c.keys()) if (!vale.has(k.url)) await c.delete(k); await clients.claim(); })()));
addEventListener('message', e => { if (e.data === 'entra') e.waitUntil(skipWaiting()); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL(registration.scope); if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const f = decodeURIComponent(u.pathname.slice(base.pathname.length)) || 'index.html', h = LISTA.get(f); if (!h) return;
  e.respondWith((async () => {
    const r = await (await caches.open(CAJA)).match(clave(f, h)); if (!r) return fetch(e.request); const t = e.request.headers.get('range'); if (!t) return r;
    const b = await r.arrayBuffer(), m = /bytes=(\d*)-(\d*)/.exec(t) || [], de = m[1] ? +m[1] : m[2] ? Math.max(0, b.byteLength - m[2]) : 0, a = m[1] && m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1; // Safari pide la música a trozos y no la acepta entera
    return new Response(b.slice(de, a + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${de}-${a}/${b.byteLength}`, 'Content-Length': a - de + 1, 'Accept-Ranges': 'bytes' } });
  })());
});
