"""Cuts the 15 s AI films (three shots each) into one clip per shot for prep_clips.sh.

films/<X>.mp4 + films/shots.json {"D": ["d1_mantequilla", "d2_glasear", "d3_plato"], …} → clips_raw/<shot>.mp4
The cut points are the real ones: the largest frame-to-frame change near each planned boundary (duration / shots).
A few frames are trimmed on both sides so no clip carries a piece of its neighbour.
Usage: python3 tools/split_films.py [X …]   (default: every film listed)
"""
import json
import subprocess
import sys

import numpy as np

FF = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
SHOTS = json.load(open('films/shots.json', encoding='utf-8'))
TRIM = 2                                                  # frames dropped on each side of a cut


def probe(f):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate,nb_frames,width,height',
                          '-of', 'json', f], capture_output=True, text=True, check=True).stdout
    s = json.loads(out)['streams'][0]; a, b = map(int, s['avg_frame_rate'].split('/'))
    return a / b, s['width'], s['height']


for x in sys.argv[1:] or SHOTS:
    f = f'films/{x}.mp4'; fps, w, h = probe(f); names = SHOTS[x]
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-vf', 'scale=48:84', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
    v = np.frombuffer(raw, np.uint8).reshape(-1, 84, 48).astype(float); n = len(v)
    d = np.abs(np.diff(v, axis=0)).mean((1, 2))           # d[k]: change between frames k and k+1
    cuts = [0]
    for k in range(1, len(names)):
        c = round(n * k / len(names)); lo, hi = max(1, c - int(1.5 * fps)), min(n - 1, c + int(1.5 * fps))
        cuts.append(lo + int(np.argmax(d[lo:hi])) + 1)
    cuts.append(n)
    print(f'{x}: {w}x{h} {fps:g} fps, {n} frames; cuts at', [round(c / fps, 2) for c in cuts[1:-1]], 'change', [round(float(d[c - 1]), 1) for c in cuts[1:-1]], 'typical', round(float(np.median(d)), 2))
    for name, a, b in zip(names, cuts, cuts[1:]):
        a += TRIM if a else 0; b -= TRIM if b < n else 0
        subprocess.run([*FF, '-i', f, '-vf', f'trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS', '-af', f'atrim={a / fps}:{b / fps},asetpts=PTS-STARTPTS',
                        '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', '-c:a', 'pcm_s16le', '-f', 'mov', f'clips_raw/{name}.mov'], check=True)
        print(f'   {name}: {(b - a) / fps:.2f} s')
