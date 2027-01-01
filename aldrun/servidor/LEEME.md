# El servidor de Aldrún

La app se juega sin conexión. Para jugar con amigos hace falta un proyecto de [Supabase](https://supabase.com) (el plan gratuito basta para un grupo cerrado) con lo que hay en esta carpeta.

| Archivo | Qué es |
| --- | --- |
| `esquema.sql` | Las tablas, los permisos y las reglas de los canales. Se puede pasar más de una vez. |
| `entra/index.ts` | La función «entra»: cambia un código de invitación por una cuenta nueva. Se publica con `verify_jwt = false`. |
| `prueba.sql` | Comprueba los permisos con dos miembros y una persona de fuera, y lo deshace. |

## Ponerlo en marcha

1. Crear el proyecto y pasar `esquema.sql`.
2. Publicar la función `entra` sin comprobación de sesión.
3. En los ajustes de Auth, cerrar el registro libre: aquí solo se entra con código.
4. En los ajustes de Realtime, dejar solo los canales privados.
5. Crear un código: `insert into privado.invitaciones (codigo, quedan, caduca) values ('elcodigo', 10, now() + interval '30 days');`
6. Hacer la app con la dirección del proyecto y su clave **publicable**: `RED_URL=https://….supabase.co RED_CLAVE=sb_publishable_… node tools/movil.mjs apk aldrun.apk`

La clave secreta no sale nunca del servidor, y los códigos de invitación no se escriben en este repositorio, que es público.

## Cómo funciona

- **Cuentas.** Sin nombre, correo ni teléfono: el servidor inventa una llave de 30 letras, el móvil la recuerda y se puede copiar desde Ajustes para entrar en otro aparato.
- **Sala.** Tres clases de canal, solo para miembros: `plaza` (quién está y por dónde anda), `mesa:código` (un combate) y `mapa:región.x.y` (los pasos de quien está en el mismo mapa). Lo que se dice no se guarda.
- **Datos.** Una tabla, `docs`: fichas de la arena, puestos del mercado y la copia de cada partida. Cada cual escribe solo lo suyo y nadie ve la partida de otra persona.

## Lo que hay que saber

- El plan gratuito pausa el proyecto si pasa una semana sin uso: se despierta desde el panel de Supabase.
- Los combates se calculan en los aparatos de quienes juegan, no en el servidor. Entre amigos va bien; antes de abrir el juego a todo el mundo hará falta un árbitro en el servidor para que no se pueda hacer trampa.

## Probarlo

`node tests/entrada.js` y `PROPIA=1 node tests/juntos.js` (también `ruedo.js` y `feria.js`) juegan contra un servidor de imitación. En GitHub, `.github/workflows/red.yml` arranca un Supabase entero y repite la prueba con él.
