# Créditos y licencias

Todo lo que usa Crónicas de Aldrún es gratuito y se puede redistribuir, **menos los dos vídeos** (abajo). Las reglas, los textos, los mapas, los hechizos, la música de viaje, los efectos visuales y el código están hechos para el juego.

| Qué | De quién | Licencia |
| --- | --- | --- |
| Héroes, edificios, mazmorra, setas y calabazas en 3D | Kay Lousberg, [KayKit](https://www.kaylousberg.com): Adventurers, Skeletons, Dungeon Remastered, Halloween Bits y Medieval Hexagon | CC0 1.0 |
| Monstruos, animales y jefes en 3D | [Quaternius](https://quaternius.com) | CC0 1.0 |
| Parte del decorado en 3D | [Kenney](https://www.kenney.nl) | CC0 1.0 |
| Siluetas de los iconos de hechizos, estados, talentos y objetos | Lorc, Delapouite y los demás autores de [game-icons.net](https://game-icons.net) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/deed.es) |
| Tema de combate, «Battle Theme A» | [cynicmusic](https://opengameart.org/content/battle-theme-a) | CC0 1.0 |
| Golpes, monedas y otras muestras de sonido | [Kenney](https://www.kenney.nl/assets): Impact Sounds, Interface Sounds, RPG Audio, Sci-fi Sounds y Digital Audio | CC0 1.0 |
| Motor 3D, `lib/three.js` | [three.js](https://threejs.org) y sus autores | MIT |
| Letra de los textos, Alegreya Sans | The Alegreya Sans Project Authors | SIL OFL 1.1, en `fuentes/OFL-alegreyasans.txt` |
| Letra de los títulos, Grenze Gotisch | The Grenze Gotisch Project Authors | SIL OFL 1.1, en `fuentes/OFL-grenzegotisch.txt` |

Los modelos y sonidos de Quaternius, Kenney y cynicmusic salen de la recopilación libre `@netforge/asset-library-files` de npm.

**La introducción** (`video/intro.mp4`). Las imágenes están generadas con IA en Canva, con el modelo H3 Max, a partir de tres héroes del juego. La voz y el golpe del título están generados con IA en [ElevenLabs](https://elevenlabs.io) con su plan gratuito, que **no permite uso comercial** y pide que se cite. Antes de cobrar por el juego o de anunciarlo hay que volver a hacer esa voz con un plan de pago o cambiarla por otra.

**Los combates** (`video/jefe.mp4`). Las láminas y su animación están generadas con IA en [Higgsfield](https://higgsfield.ai), con los modelos Nano Banana Pro y MAGI-2, a partir de héroes del juego. La música es el tema de combate de la tabla. Antes de cobrar por el juego hay que repasar las condiciones de ese servicio.

**Cambios.** Los modelos se han simplificado, recoloreado y empaquetado con `tools/empacar.mjs`. De los iconos solo queda la silueta: el relieve, la luz, el color y el fondo los pone `tools/iconos.mjs`. Los sonidos se han pasado a MP3 con `tools/sonidos.mjs`.
