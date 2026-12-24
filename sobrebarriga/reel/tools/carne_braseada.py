"""Recolours the pink inside of sliced meat to the brown of a long braise, leaving sauce, wood and steel alone.

  python3 tools/carne_braseada.py entrada.mov salida.mov

Builds a 33-point 3D LUT (so the change is identical in every frame, no flicker) and applies it with ffmpeg.
"""
import os
import subprocess
import sys
import tempfile

import numpy as np

N = 33
b, g, r = np.meshgrid(*[np.linspace(0, 1, N)] * 3, indexing='ij')          # .cube order: red changes fastest
pink = np.clip(((r - g) - 1.25 * np.maximum(g - b, 0) - .06) / .10, 0, 1) * np.clip((r - .26) / .14, 0, 1) * np.clip((b - .10) / .10, 0, 1)
pink = pink * np.clip((.61 - (r - b) / np.maximum(r, 1e-3)) / .07, 0, 1)      # the sauce is more saturated than the meat: keep it
pink = pink * pink * (3 - 2 * pink)
lum = .299 * r + .587 * g + .114 * b
tone = lum ** 1.15 * .84                                                    # braised meat is darker than rare meat
out = [c * (1 - pink) + np.clip(tone * k, 0, 1) * pink for c, k in ((r, 1.36), (g, .89), (b, .60))]
with tempfile.TemporaryDirectory() as d:
    cube = os.path.join(d, 'carne.cube')
    with open(cube, 'w') as f:
        f.write(f'LUT_3D_SIZE {N}\n')
        for c in zip(*(x.ravel() for x in out)):
            f.write('%.6f %.6f %.6f\n' % c)
    subprocess.run([os.environ.get('FFMPEG', 'ffmpeg'), '-y', '-loglevel', 'error', '-i', sys.argv[1], '-vf', f"lut3d=file={cube}:interp=tetrahedral",
                    '-c:v', 'libx264', '-crf', '10', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-c:a', 'copy', sys.argv[2]], check=True)
