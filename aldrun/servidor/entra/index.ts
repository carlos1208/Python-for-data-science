// Función «entra»: cambia un código de invitación por una cuenta nueva. No pide nombre, correo ni teléfono: inventa una llave y se la da a quien llega, que es la única copia.
// Si quien llama ya ha entrado con Google (trae su sesión), no se inventa otra cuenta: el código hace miembro a la suya.
// Se publica sin comprobar la sesión (verify_jwt = false), porque quien llama todavía no tiene cuenta. Lo que protege es el código y el límite de intentos.
const URL_ = Deno.env.get('SUPABASE_URL')!, SECRETA = (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || ''; } catch { return ''; } })() || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789', azar = (n: number) => { let s = ''; while (s.length < n) for (const v of crypto.getRandomValues(new Uint8Array(n * 2))) if (v < 248 && s.length < n) s += LETRAS[v % 31]; return s; };
const CABECERAS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'apikey, content-type, authorization', 'access-control-allow-methods': 'POST', 'content-type': 'application/json', 'cache-control': 'no-store' };
const dice = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CABECERAS });
const pide = async (ruta: string, d?: unknown, method = 'POST') => { const r = await fetch(URL_ + ruta, { method, headers: { apikey: SECRETA, 'content-type': 'application/json', ...(SECRETA.startsWith('sb_') ? {} : { authorization: 'Bearer ' + SECRETA }) }, body: d === undefined ? undefined : JSON.stringify(d) }), t = await r.text(); if (!r.ok) throw Error(`${ruta}: ${r.status} ${t.slice(0, 200)}`); return t ? JSON.parse(t) : null; };
const deQuien = async (t: string) => { const r = await fetch(URL_ + '/auth/v1/user', { headers: { apikey: SECRETA, authorization: 'Bearer ' + t } }); if (!r.ok) { await r.body?.cancel(); return ''; } const u = await r.json(); return typeof u.id === 'string' ? u.id : ''; }; // la sesión la comprueba el propio servidor de cuentas
async function huella(r: Request) { const ip = (r.headers.get('x-forwarded-for') || '').split(',')[0].trim(), b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(SECRETA.slice(-24) + ip)); return Array.from(new Uint8Array(b).slice(0, 12), v => v.toString(16).padStart(2, '0')).join(''); } // para contar intentos sin guardar la dirección de nadie

Deno.serve(async r => {
  if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: CABECERAS }); if (r.method !== 'POST') return dice({ error: 'mal' }, 405);
  let codigo = ''; try { const t = await r.text(); if (t.length < 300) codigo = String(JSON.parse(t).codigo || '').toLowerCase().replace(/[^a-z0-9]/g, ''); } catch { /* se trata como un código equivocado */ } if (!/^[a-z0-9]{6,16}$/.test(codigo)) return dice({ error: 'mal' }, 400);
  const t = (r.headers.get('authorization') || '').replace(/^Bearer /i, ''), sesion = t.split('.').length === 3 && t !== Deno.env.get('SUPABASE_ANON_KEY') ? t : '';
  try {
    const ya = sesion ? await deQuien(sesion) : ''; if (sesion && !ya) return dice({ error: 'sesion' }, 401);
    const q = await pide('/rest/v1/rpc/entra_reserva', { p_codigo: codigo, p_quien: await huella(r) }); if (q !== 'bien') return dice({ error: q }, q === 'espera' ? 429 : 400); if (ya) { try { await pide('/rest/v1/rpc/entra_alta', { p_id: ya, p_codigo: codigo }); } catch (e) { await pide('/rest/v1/rpc/entra_alta', { p_id: null, p_codigo: codigo }).catch(() => { }); throw e; } return dice({ ya: 1 }); }
    const id = azar(10), pase = azar(20); let uid = '';
    try { const u = await pide('/auth/v1/admin/users', { email: id + '@jugadores.aldrun.invalid', password: pase, email_confirm: true }); uid = u.id; await pide('/rest/v1/rpc/entra_alta', { p_id: uid, p_codigo: codigo }); }
    catch (e) { await pide('/rest/v1/rpc/entra_alta', { p_id: null, p_codigo: codigo }).catch(() => { }); if (uid) await pide('/auth/v1/admin/users/' + uid, undefined, 'DELETE').catch(() => { }); throw e; }
    return dice({ id, pase });
  } catch (e) { console.error(e); return dice({ error: 'servidor' }, 500); }
});
