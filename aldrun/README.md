# Crónicas de Aldrún

RPG táctico por turnos para el navegador, con el estilo de juego de Dofus y mundo, clases y arte propios.
Sin dependencias ni compilación: abre `index.html`.

- 10 clases con 10 hechizos y una pasiva cada una; niveles 1 a 200.
- 10 regiones de 9 zonas, 40 monstruos y 10 jefes de mazmorra.
- Combate en cuadrícula isométrica: PA, PM, línea de visión, empujes, trampas, glifos, invocaciones y venenos.
- Equipo en 8 huecos, 21 conjuntos, forja, mercado, misiones y grupo de hasta 3 héroes.

| Archivo | Contenido |
| --- | --- |
| `data.js` | Clases, hechizos, regiones, monstruos, objetos y curvas de progresión |
| `engine.js` | Reglas de combate, mapas e IA, sin interfaz |
| `art.js` | Dibujos vectoriales |
| `ui.js`, `style.css` | Mundo, combate, paneles y guardado |

Pruebas: `node tests/progreso.js`, `node tests/sim.js [combates] [solo|jefe|jefesolo]` (equilibrio) y `node tests/play.js [carpeta]` (partida real en Chromium, necesita Playwright).
