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
3. En Authentication, cerrar el registro libre («Allow new users to sign up»): aquí la cuenta nace con un código.
4. En los ajustes de Realtime, dejar solo los canales privados.
5. Crear un código: `insert into privado.invitaciones (codigo, quedan, caduca) values ('elcodigo', 10, now() + interval '30 days');`
6. Hacer la app con la dirección del proyecto y su clave **publicable**: `RED_URL=https://….supabase.co RED_CLAVE=sb_publishable_… node tools/movil.mjs apk aldrun.apk`

La clave secreta no sale nunca del servidor, y los códigos de invitación no se escriben en este repositorio, que es público.

## Entrar con Google

El código crea la cuenta y Google se une a ella: así nadie pierde la partida al cambiar de móvil. El botón sale solo cuando el proyecto tiene Google encendido; no hay que volver a hacer la app.

1. En [Google Cloud](https://console.cloud.google.com/), crear un proyecto, rellenar la pantalla de consentimiento (público «Externo») y crear un cliente de OAuth de tipo «Aplicación web». En «URIs de redireccionamiento autorizados», poner `https://<proyecto>.supabase.co/auth/v1/callback`.
2. Pasar la aplicación de Google de «En pruebas» a «En producción»: en pruebas solo entran las personas apuntadas en la lista. El juego solo pide el nombre y el correo.
3. En Supabase, Authentication > Sign In / Providers > Google: encenderlo y pegar el identificador y el secreto del cliente. El secreto no se escribe en ningún otro sitio.
4. En la misma página, encender «Allow manual linking»: es lo que deja unir Google a una cuenta que ya existe.
5. En Authentication > URL Configuration, poner en «Site URL» la dirección de la versión web, y en «Redirect URLs» esa misma dirección acabada en `/` y `com.cronicasdealdrun.juego://entra`, que es la vuelta a la app de Android.

Con el registro libre cerrado, un Google que no está unido a ninguna cuenta recibe un aviso para entrar primero con su código. Con el registro abierto también se puede empezar por Google: el juego pide el código después, y sin él no se ve ni se escribe nada.

## Cómo funciona

- **Cuentas.** Sin nombre, correo ni teléfono: el servidor inventa una llave de 30 letras, el móvil la recuerda y se puede copiar desde Ajustes para entrar en otro aparato. Quien la une a Google entra en otro aparato con Google; entonces el servidor guarda además su nombre y su correo, que nadie del juego puede ver.
- **Sala.** Tres clases de canal, solo para miembros: `plaza` (quién está y por dónde anda), `mesa:código` (un combate) y `mapa:región.x.y` (los pasos de quien está en el mismo mapa). Lo que se dice no se guarda.
- **Datos.** Una tabla, `docs`: fichas de la arena, puestos del mercado y la copia de cada partida. Cada cual escribe solo lo suyo y nadie ve la partida de otra persona.

## Lo que hay que saber

- El plan gratuito pausa el proyecto si pasa una semana sin uso: se despierta desde el panel de Supabase.
- Los combates se calculan en los aparatos de quienes juegan, no en el servidor. Entre amigos va bien; antes de abrir el juego a todo el mundo hará falta un árbitro en el servidor para que no se pueda hacer trampa.

## Probarlo

`node tests/entrada.js` y `PROPIA=1 node tests/juntos.js` (también `ruedo.js` y `feria.js`) juegan contra un servidor de imitación. En GitHub, `.github/workflows/red.yml` arranca un Supabase entero y repite la prueba con él; ahí se comprueba también el camino de Google contra el servidor de cuentas de verdad, con un proveedor de mentira que hace de Google.
