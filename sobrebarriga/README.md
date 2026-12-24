# Sobrebarriga braseada en cerveza negra y panela

Video vertical de 60 s (1080×1920) con toda la receta en pantalla, música original y sonidos de cocina. No lleva voz.

| Carpeta | Qué hay |
|---|---|
| `largo/receta.md` | La receta. Todas las cantidades y tiempos que salen en pantalla vienen de aquí |
| `largo/guion_largo.md`, `largo/guion_short.md` | Guiones listos para grabar la voz de un video largo (16:9) y de un Short |
| `reel/recipe.json` | El video: escenas, textos, duración, tomas y sonidos |
| `reel/engine.js` | Dibuja cada cuadro a partir del tiempo |
| `reel/audio.py`, `reel/instruments.py` | Componen la música (cumbia a 108 BPM) y los sonidos de cocina |
| `reel/render.cjs` | Convierte los cuadros en video |
| `reel/img/` | Una foto por toma |
| `reel/clips_src/` | Un clip por toma, en versión liviana |
| `reel/tools/` | Utilidades de color y de corte |

## Volver a hacer el video

```bash
cd sobrebarriga/reel
pip install numpy scipy pyloudnorm pillow
export NODE_PATH=$(npm root -g)              # usa el playwright global; también hace falta ffmpeg
mkdir -p clips_raw && cp clips_src/* clips_raw/
./prep_clips.sh                              # separa los clips en cuadros
python3 audio.py                             # soundtrack.wav y soundtrack_sin_musica.wav
node render.cjs --stills 1.5,6,17.6          # cuadros sueltos en stills/ para revisar
NAME=sobrebarriga node render.cjs            # sobrebarriga.mp4 (máster) y sobrebarriga_web.mp4 (menos de 28 MB)
```

Para cambiar un texto, una cantidad o una duración basta con editar `recipe.json`. Una escena dura `bars` compases de 2,22 s, y la suma tiene que dar 27: es lo que dura la música (`FORM` en `audio.py`).

## De dónde salen las imágenes

Todas las tomas son imágenes y clips generados con IA; no hay fotos de terceros. El interior de la carne de `d2_glasear` se recoloreó con `tools/carne_braseada.py`, porque salía rosado y un braseado largo queda café.
