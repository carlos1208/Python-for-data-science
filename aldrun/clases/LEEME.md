# Cómo se escribe una clase de Aldrún

RPG táctico por turnos en cuadrícula (estilo Dofus) con **sendas** al estilo de las especializaciones de WoW: la misma clase puede ser tanque, sanador o atacante según la senda que elija y las características con las que se arme. Cada clase es **un solo archivo** de esta carpeta que llama a `CLASE({...})`. El modelo a seguir es `baluarte.js`; las piezas están en `comun.js` y las reglas, en `../engine.js`.

## Qué hace buena a una clase

1. **Un bucle claro**: algo que genera (hechizos baratos que dan recurso o ponen un estado) y algo que lo aprovecha (remates, consumos, curas grandes). En cada turno tiene que haber una decisión interesante, no «el mismo hechizo tres veces».
2. **Sinergia de verdad**: cada hechizo debe encajar al menos con otros dos (pone lo que otro consume, prepara la posición, adelanta recargas…). Nada de hechizos sueltos que solo pegan.
3. **Tres sendas que se juegan distinto**, no la misma con otros números. La característica principal también cambia (Fuerza, Inteligencia, Suerte, Agilidad, con más o menos Vitalidad), y con ella el elemento de los hechizos comunes.
4. **El rol se nota**: el tanque provoca, aguanta y protege; el sanador tiene cura rápida, cura en área, cura preventiva y una cura de emergencia; el atacante tiene ritmo, ventana de daño y remate.
5. **Fácil de entender, difícil de dominar**: textos cortos, una idea por hechizo.
6. **Posición**: esto es un tablero. Empujar, atraer, saltar, la línea de visión, las zonas y la distancia deben importar.
7. **Sinergia con otras clases** a través de los estados compartidos (Quemado, Sangrado, Veneno, Empapado, Helado, Expuesto, Debilitado, Marcado, Regeneración…). Úsalos antes de inventar uno propio; crea estados nuevos solo para lo que haga única a la clase (máximo 4).

## Formato

```js
CLASE({
  id, n, els: ['t', 'f'], col: '#rrggbb', dif: 1..3, d: 'descripción (≤200)',
  rec: { n: 'Honor', max: 3..10, ini: 0, ico, c: '#color', val: .4, d: 'cómo se gana y se gasta (≤200)' },
  estados: { miestado: { n, d, ico, c, malo: 1, max, t, dot|hot|mod, val, ...ganchos } },   // opcional
  inv: { lobo: { n, look, hp: .3, du: .5, pa: 6, pm: 5, s: 1, sp: [S(...)], pas: {...} } },  // opcional: invocaciones (hp y du, en proporción a su dueño)
  pas: { n, d, ico, ...ganchos },          // pasiva de clase, vale para las tres sendas
  sp: [ 14 hechizos comunes ],             // en este orden, a los niveles 1, 1, 3, 6, 20, 40, 70, 120 · 50, 80, 110, 140, 170 y 190 (LV_COMUN, en comun.js)
  esp: [ 3 sendas: {                       // se elige a nivel 10
    id, n, rol: 'tanque'|'sanador'|'dano'|'apoyo', el: 't'|'f'|'a'|'v', elc, rep: { fue: 3, vit: 1 }, ico, tal: [0,1,2,0,1,2],
    d: 'qué es (≤220)', juego: 'cómo se juega, paso a paso (≤320)',
    pas: { n, d, ico, ...ganchos },        // nivel 10
    cum: { n, d, ico, ...ganchos },        // «cumbre», nivel 200: algo memorable
    sp: [ 10 hechizos propios ] } ],       // en este orden, niveles 10, 30, 90, 150 · 60, 100, 130, 160, 180 y 200 (LV_ESP); el del 150 y el del 200 son los definitivos
  tal: [ 6 filas de 3 opciones ],          // niveles 15, 35, 60, 85, 110 y 170; se elige una por fila
});
```

- `el` es el elemento de la senda. En los hechizos se escribe `'*'` y toma ese elemento, así escalan con su característica: `t` tierra = Fuerza, `f` fuego = Inteligencia, `a` agua = Suerte, `v` aire = Agilidad.
- `rep` es el reparto recomendado de puntos. `elc` es el elemento con el que cura (por defecto `f`, Inteligencia; con otra característica las curas se quedan al 70 %).
- `tal` dentro de la senda son los seis talentos recomendados (índices 0 a 2).
- **Filas de talentos**, iguales de tema en todas las clases: 1 técnica (retoca un hechizo básico), 2 aguante, 3 movilidad y control, 4 recurso, 5 combinación (une dos hechizos), 6 maestría. Cada opción es `TAL(nombre, texto, icono, { ganchos, stats, hech })`. La fila 6 cambia con la senda: cada opción es un objeto `{ idSenda1: TAL(...), idSenda2: TAL(...), idSenda3: TAL(...) }` (24 talentos en total). Un talento de las filas 1 a 5 debe servirle a las tres sendas o, al menos, a dos.
- `stats(s, h)` retoca las características finales: `s.hp *= 1.1`, `s.res += 3`, `s.crit += 8`, `s.cur += 10` (% curas), `s.esc += 10` (% escudos), `s.pm += 1`, `s.ran += 1`, `s.rec += 2` (recurso máximo), `s.reci += 3` (recurso inicial), `s.inv` (invocaciones a la vez, 2 por defecto), `s.mcrit = 1.6` (multiplicador de crítico, 1.4 por defecto), `s.ame *= .8` (amenaza).
- `hech: { 'Nombre exacto': s => ({ ...s, ap: 2, fx: [...s.fx, PON('sangrado')] }) }` cambia un hechizo. Devuelve siempre un objeto nuevo.

## Hechizos: `S(nombre, PA, [alcance mín, máx], [efectos], { opciones })`

Un héroe tiene 6 PA (7 desde el nivel 100, hasta 12 con equipo) y 3 PM. Una potencia `p` de 1 por PA es lo normal a un objetivo; menos si el área es grande, más si tiene recarga larga, condición o riesgo.

Opciones: `a: ['c', n]` rombo, `['x', n]` cruz, `['l', n]` línea desde ti · `cd` recarga en turnos · `pt` usos por turno · `lin` solo en línea recta · `nl` sin línea de visión · `free` sobre casilla libre · `gana: 1`, `gasta: 2`, `todo: 5` (gasta todo el recurso, hasta 5; `min` para exigir un mínimo) · `req: (f, u) => bool` condición para poder lanzarlo · `sigilo: 1` no rompe la invisibilidad · `val` valor extra para la IA (ver abajo) · **obligatorios** `ico`, `vfx`, `d`.

Efectos (cada uno acepta `ME` o `{ self: 1 }` para aplicarse a quien lanza):

| Efecto | Hace |
| --- | --- |
| `D(el, p, {…})` | Daño. Extras: `ls` robo de vida (0–1) · `con: 'estado'` con `mas: %` si lo tiene, `cada: %` por acumulación y `come: 1` para consumirlo · `yo: 'estado'` con `yoMas` / `yoCada` según tus propios estados · `rem: [35, 50]` +50 % si le queda menos del 35 % de vida · `rec: .9` potencia por punto de recurso gastado · `pv: 3` suma un 3 % de tu vida máxima · `w: .6` variación del azar |
| `H(p, {rec})`, `HV(%)` | Cura: por potencia o por % de tu vida máxima |
| `SH(p, turnos)`, `SHV(%, turnos)` | Escudo |
| `PON('estado', n, turnos, { p })` | Pone n acumulaciones de un estado; a enemigos si es malo, a aliados si es bueno. `p` = potencia por acumulación si es daño o cura en el tiempo |
| `QUITA('estado', n)`, `QUITA('malos', n)` | Quita un estado; `'malos'` limpia estados negativos de aliados |
| `B(s, v, turnos)` | Mejora: `dp` % daño, `res` % resistencia, `crit`, `pa`, `pm`, `ran` alcance, `eva` % esquiva, `esp` % de daño devuelto, `robo` % de vida robada, `cur` % curas, `esc` % escudos, `recu` % curas que recibe, `vul` % daño que recibe, `firme` 1 (nadie lo mueve ni lo placa), `inv` 1 invisible. Contra enemigos: `B('dp', -20, 2, { foe: 1 })` |
| `DOT(el, p, turnos)` | Daño en el tiempo suelto, sin acumulaciones |
| `PUSH(n)`, `PULL(n)` | Empuja (chocar hace daño) o atrae |
| `RPA(n)`, `RPM(n)` | Quita PA o PM en el próximo turno del objetivo |
| `TP`, `SWAP` | Teletransporte a la casilla (con `free: 1`; lo que siga afecta alrededor según `a`), intercambio de sitio |
| `ZONE('glyph' \| 'trap', radio, turnos, [efectos])` | Glifo (actúa sobre quien empiece ahí su turno: cura a los tuyos, daña al resto) o trampa (salta al pisarla) |
| `REBOTA(n, radio, p)`, `SALTA_CURA(n, radio, p)` | El golpe salta a otros n enemigos cercanos; la cura, a los n aliados más heridos |
| `AL_LADO()` | Salta a la casilla libre más cercana junto al objetivo |
| `SUM('id')` | Invoca (`free: 1`) |
| `GANA(n)` | Da recurso |
| `{ k: 'cost', v: 8, self: 1 }` | Paga un 8 % de tu vida |
| `FN((f, u, w, c) => {…}, { foe: 1 \| ally: 1 \| self: 1, val })` | Lo que no cubra lo anterior: se llama por cada enemigo o aliado alcanzado; sin marca, una vez con `w = null` |

La interfaz escribe sola los efectos de la lista (daño, curas, estados, bonificaciones, recurso, recargas). En `d` cuenta en una frase la gracia o la regla especial (≤170 caracteres).

## Ganchos

Funciones `(f, u, c)` en pasivas, cumbres, talentos, pasivas de invocación y estados (en los estados hay un cuarto argumento `b`: `b.k` acumulaciones, `b.t` turnos, `b.src` quien lo puso, `b.v`). `f` es el combate, `u` el dueño y `c` el contexto. Memoria propia por combate: `u.mem.loquesea`.

**Hacen cosas:** `inicio` empieza el combate · `turno` empieza su turno · `fin` acaba su turno · `antes` y `lanza` antes y después de lanzar (`c.sp, c.x, c.y, c.hit, c.crit, c.gastado, c.comido`) · `golpe` ha hecho daño directo (`c.w, c.d` vida quitada, `c.abs` parado por escudo, `c.e, c.crit, c.sp`; mira `c.w.dead`) · `herido` lo ha recibido (`c.src, c.d, c.abs`) · `esquivo` ha esquivado (`c.src`) · `tic` uno de sus daños en el tiempo ha hecho efecto (`c.w, c.d, c.id`) · `mata` (`c.w`) · `cae` ha muerto · `salva` iba a morir: si le subes `u.hp`, vive · `aliado` han dañado a otro aliado (`c.w, c.src, c.d`) · `mueve` ha andado (`c.n` casillas) · `empujon` ha empujado o atraído (`c.w, c.choque`) · `curado` ha curado (`c.w, c.v` curado, `c.sobra`) · `invoca` (`c.w`) · `gano` ha ganado recurso (`c.n`).

**Solo devuelven un número y no pueden cambiar nada** (la IA y los textos los consultan a todas horas): `dano` +% de daño (`c.w` puede faltar, `c.fx, c.e, c.sp, c.gastado, c.zona`) · `recibe` % de daño que se ahorra (`c.src` puede faltar) · `critico` +% · `esquiva` +% · `cura` +% a lo que cura (`c.w`) · `escudo` +% · `coste` ±PA (`c.sp`) · `alcance` ±casillas (`c.sp`).

`reac` salta cuando un golpe suyo provoca una reacción entre elementos (`c.w` quien la sufre, `c.d` el daño, `c.id` cuál). Las características `comp` (puntos más por cada paso del ritmo) y `chis` (reacciones más fuertes, en tanto por uno) se suman en `stats`.

El daño, las curas y los escudos que nacen de un gancho son **secundarios**: usa las herramientas de abajo, que no vuelven a disparar ganchos.

## Herramientas de `f`

`f.pega(u, w, p, '*')` golpe secundario de potencia p · `f.cura(u, w, p)` · `f.heal(w, vida, u, { sec: 1 })` cura una cantidad exacta · `f.escuda(u, w, p, turnos)` · `f.shield(w, vida, turnos, u)` · `f.pon(u, w, 'estado', n, turnos, { p, v })` · `f.quita(w, 'estado', n)` devuelve cuántas quitó · `f.est(w, 'estado')` acumulaciones · `f.limpia(w, n)` · `f.mejora(u, w, 'dp', 20, turnos)` · `f.gana(u, n)`, `f.gasta(u, n)`, `u.rec` · `f.pa(u, n)`, `f.pm(u, n)` solo en su propio turno · `f.cd(u, 'Hechizo', n)` adelanta la recarga · `f.aliados(u, r)` (incluye a u), `f.enemigos(u, r)`, `f.masHerido(u, r)` (puede no haber) · `f.zona(u, { z: 'glyph', x, y, n, t, fx })` · `f.zones` · `f.detona(zona, mult)` hace estallar una zona (quítala tú de `f.zones` si toca) · `f.salta(u, x, y)` teletransporta · `f.caidos(u)` compañeros caídos y `f.revive(u, w, 40)` los levanta con ese % de vida · `f.otroTurno(w)` w juega otra vez al acabar el turno actual · `f.shove(u, w, n, atraer)` · `f.summon(u, { id }, { x, y })` · `f.prob(25)` 25 % de las veces · `f.texto(u, '¡Combustión!')` rótulo flotante para lo importante · `f.round`, `f.cur` (de quién es el turno) · `u.hechos` nombres de lo lanzado este turno · `dist(a, b)`.

No uses `Math.random`: el azar sale de `f.prob` o `f.rnd()`. Limita lo que se dispare muchas veces («una vez por turno») con `u.mem`.

## Reglas del motor que conviene saber

- Los estados con daño en el tiempo toman el elemento de quien los pone.
- `min: 0` deja lanzar un remate (`todo`) sin recurso; `recv` en curas y escudos suma % de vida por punto gastado.
- `salta: 1` marca los hechizos que acercan de un brinco: la IA los guarda hasta que el tanque ha entrado. `cerca: 1` en la senda da un poco más de aguante a quien pega cuerpo a cuerpo sin ser tanque.
- Nadie pierde más de la mitad de sus PA en un turno (los jefes, el 30 %) ni dos turnos seguidos.
- Con el recurso lleno, la IA lo gasta casi sin pensarlo.
- Remate básico (`REMATES` y `FUERZA_REMATE`, en `comun.js`): se añade solo a quien no sabe ningún hechizo con `todo`, ni uno de senda con `gasta`. Una clase nueva que tarde en enseñar el suyo debe llevar aquí su nombre, alcance, icono, efecto y texto; `cura` hace falta si alguna senda es de sanador. No repitas el nombre de otro hechizo de la clase: las recargas van por nombre.
- Un `FN` que pega debe llevar `pega: 1` además de `val`: así la IA lo valora como un golpe y ve si remata.
- Un héroe sin compañeros que sea sanador, tanque o apoyo pega más (`SOLO` en `engine.js`).
- Desde la ronda 21 se pega más y se cura menos: ningún combate es eterno.

## IA

La IA lanza lo que más vale por PA. Mide sola el daño, las curas, los escudos y los estados con daño en el tiempo; lo demás hay que decírselo, en puntos de potencia (1 = lo que vale un PA de daño): `val` de un estado (por acumulación), `rec.val` (cuánto vale guardar un punto de recurso) y `val` de un hechizo o de `FN`, que puede ser un número o `(f, u, c) => número` (o `(f, u, w, c)` en `FN`) según la situación. Ejemplo: `val: (f, u, c) => u.rec >= 4 ? 1 : -2` para que no malgaste un remate.

Si el efecto de un `FN` es un golpe (cartas, dados, arrancar un veneno…), añádele `pega: 1`: su `val` se cuenta entonces como daño, con la resistencia del objetivo y si lo remata. Sin eso la IA gasta la mano entera en un jefe protegido y deja vivo a quien estaba a punto de caer.

## Iconos y efectos visuales

`ico` es un nombre de game-icons.net; la lista completa está en `tools/iconos.txt` (búscalos con grep: `grep -i flame tools/iconos.txt`). Después de cambiar uno hay que pintar la lámina de la clase: `node tools/iconos.mjs filo`. Elige uno distinto y reconocible para cada hechizo; los talentos, también.

`vfx: [forma, paleta, opciones]`. **Formas:** `golpe` cuerpo a cuerpo · `tiro` proyectil · `cielo` cae de arriba · `nova` onda desde quien lanza · `linea` aliento o grieta · `cadena` · `rayos` · `aura` · `cura` · `escudo` · `zona` glifo o trampa · `permuta` · `invoca` · `salto` · `humareda` · `brote` sale del suelo · `nube`. **Paletas:** `'*'` la del elemento, `t f a v`, `luz` dorada, `vida` verde y rosa, `som` sombra, `san` sangre, `hie` hielo, `tie` tiempo. **Opciones:** `s` tamaño del tajo, `n` número de golpes o proyectiles, `obj` o `lluvia` (`flecha daga carta piedra bola lanza meteoro dado espadon estandarte sol cometa moneda raices`), `gran` tamaño de la explosión, `esc` escala, `gira`, `h` altura del arco, `piso` elemento que queda en el suelo, `clip` animación (`slice chop chop2 stab spin dual dual2 kick punch block shoot throw cast raise long summon taunt cheer use leap`).

Si el poder mejora a alguien (`k: 'buff'`), escribe también su aura en `PODER`, en `auras.js`: es lo que se verá en la figura mientras dure. `node tests/auras.js` avisa si falta.

## Invocaciones

`look` elige el modelo: `lobo`, `halcon` (es un búho), `oso` (es un tricornio), `totem`, `ancestral` (dragón), `0_1` zorro, `1_3` ciervo, `3_2` murciélago, `4_0` abeja acorazada, `4_1` fuego fatuo, `5_0` raptor, `6_0` husky, `6_2` dragoncillo, `3_1` gólem, `copia` (una copia del propio héroe: señuelos). El nombre debe corresponder a lo que se ve. `vida: 3` hace que se vaya a los 3 turnos; `pla: 1` placa; `ame` amenaza. En el hechizo, `vinv: 5` es lo que vale la invocación para la IA.

## Textos

Español de España, claro y con carácter, sin tecnicismos ni palabras en inglés. Cifras exactas en pasivas y talentos. Nada de rayas largas, negritas ni emojis. Los nombres, cortos (≤24) y evocadores.

## Examen

```
node tests/clase.js <clase>                 todo
node tests/clase.js <clase> --formato       solo formato y textos (instantáneo)
node tests/clase.js <clase> --esp=1         una senda
node tests/clase.js <clase> --esp=1 --talentos   además, cuánto cambia la nota de su rol cada talento
node tests/balance.js trio 1 1 4 <clase>:1    esa senda en combates de verdad, comparada con lo normal en su puesto
```

Compara cada senda con un héroe de referencia de su rol a niveles 20, 60, 100, 140 y 200. Metas (1,00 = la referencia): **daño** 1,05–1,40 para atacantes, 0,45–0,85 para tanques, 0,40–0,80 para sanadores y 0,65–1,05 para apoyo; **aguante** 0,95–1,50 para tanques; **curas** 0,95–1,40 para sanadores; el trío contra un jefe, no peor que con la referencia; y solo contra un grupo, al menos un 80 % de victorias. También avisa de hechizos que la IA no usa, iconos repetidos y talentos que cambian demasiado la nota (los talentos deberían moverla menos de un 25 % arriba o abajo; los de utilidad, movilidad o protección pueden salir a 0 %). Las cifras son una guía: primero la jugabilidad, y luego se ajustan los números.
