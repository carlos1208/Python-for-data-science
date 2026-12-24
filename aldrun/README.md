# Crónicas de Aldrún

RPG táctico por turnos en 3D para el navegador, con el estilo de combate de Dofus y sendas al estilo de WoW. El mundo, las clases, los hechizos y la historia son propios.

Para jugar basta con abrir `index.html`. No hay que instalar ni compilar nada y funciona sin conexión.

- **10 clases con 3 sendas cada una** (30 maneras de jugar): la misma clase puede ser tanque, sanador, apoyo o atacante según la senda y la característica que subas. Cada senda tiene 4 hechizos propios además de los 8 de su clase, 18 talentos a elegir en 6 filas y una cumbre a nivel 200.
- **Niveles 1 a 200**, 10 regiones de 9 mapas, 40 monstruos y 10 mazmorras de 3 salas con jefe, en tres dificultades.
- **Combate en cuadrícula**: PA y PM, línea de visión, empujes, trampas, glifos, invocaciones, escudos, venenos y estados que se combinan entre clases.
- Equipo en 8 huecos y 21 conjuntos, forja que crea y mejora piezas, mercado con vitrina de piezas raras, misiones, retos y grupo de hasta 3 héroes.

## Controles

- **Moverse y lanzar**: pulsa una casilla verde para moverte; elige un hechizo y pulsa una casilla azul para lanzarlo. Los retratos de la barra de turnos y del grupo también valen como blanco.
- **Casillas tapadas**: si un enemigo tapa la casilla a la que quieres ir, pulsa dos veces sobre él.
- **Cámara**: rueda o dos dedos para acercar, y arrastrar para moverla.
- **Fichas**: pasa el ratón por encima de cualquier cosa. En pantalla táctil, tócala o mantenla pulsada.
- **Teclado en combate**: `1`–`0`, `Q`, `W` y `E` eligen hechizo, `Espacio` pasa el turno, `Esc` suelta el hechizo y `A` activa el combate automático.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `clases/*.js` | Una clase por archivo; `clases/LEEME.md` explica cómo se escribe una |
| `data.js`, `engine.js` | Regiones, monstruos, objetos y reglas del combate, sin interfaz |
| `partida.js` | Guardado, botín, misiones y armado de los héroes |
| `mundo3d.js`, `decorado.js`, `paletas.js` | Escenarios 3D: suelo, agua, luz, vegetación y cámara |
| `modelos.js`, `aspecto.js`, `modelos/` | Personajes y monstruos animados |
| `efectos.js` | Efectos de los hechizos |
| `interfaz.js`, `tablero.js`, `lucha.js`, `viaje.js`, `paneles.js`, `portada.js`, `juego.js`, `style.css` | Pantallas, controles y bucle del juego |
| `iconos.js`, `retratos.js`, `sonido.js`, `textos.js` | Iconos, retratos, música y efectos de sonido, textos |
| `tools/` | Programas que generaron `modelos/`, `img/`, `audio/muestras.js` y `lib/three.js`; el juego no los necesita |

## Pruebas

- `node tests/progreso.js`: progresión hasta el nivel 200, datos, mapas y partidas guardadas.
- `node tests/clase.js <clase>`: formato, textos y equilibrio de las tres sendas de una clase.
- `node tests/sim.js`: combates simulados por toda la progresión.
- `node tests/campana.js [clase:senda,…] [héroes] [semilla]`: la campaña entera del nivel 1 al 200, solo con el equipo y el oro que da el juego. Dice cuántos combates y jefes se pierden en cada tramo.
- `node tests/play.js [pc|movil|tumbado|panel|todo|ANCHOxALTO] [carpeta de capturas]`: una partida real en Chromium. Necesita Playwright.
- `node tests/aguante.js [sendas|fallos|todo] [semilla]`: ningún combate puede quedarse parado. Juega las 30 sendas tocando la pantalla y termina en automático; después estropea cosas a propósito (figuras que no llegan, efectos rotos, descargas colgadas) y comprueba que se puede seguir. Necesita Playwright.
- `node tests/figuras.js`: cada monstruo, vecino e invocación tiene su modelo cargado en todas las regiones.
- `node tests/nombres.js`: ningún nombre global se repite entre archivos.
- `node tests/imposibles.js [navegadores] [semilla] [regiones]`: ningún sombreador hace cuentas que en un móvil salgan en negro (potencias de negativos, normalizar cero…). Recorre las 10 regiones con un chivato en cada sombreador.

Las licencias de los modelos, iconos, sonidos y letras están en [CREDITOS.md](CREDITOS.md).
