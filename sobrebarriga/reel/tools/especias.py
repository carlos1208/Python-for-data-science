"""Hace caer las especias de la foto del sazonado: separa cada grano de la pared, reconstruye lo que tapaba y los suelta con gravedad, en cámara lenta.
  python3 tools/especias.py img/a1_sazonar.jpg clips_raw/a1_sazonar.mov [segundos]
Los granos que caen son los de la propia foto; los que llegan a la carne se quedan sobre ella."""
import subprocess,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
src,dst=sys.argv[1:3]; SEC=float(sys.argv[3]) if len(sys.argv)>3 else 4.8; FPS,W,SUB=24,1080,6
im=Image.open(src).convert('RGB'); K=W/im.width; H=round(im.height*K/2)*2; im=np.asarray(im.resize((W,H),Image.LANCZOS)).astype(np.float32)
px=lambda v: int(round(v*K)); rng=np.random.default_rng(4)
# 1 · granos: más rojos que la pared que los rodea, solo por encima de la carne
wall=px(476); A=im[:wall]; red=A[...,0]-A[...,1:].mean(-1); dark=A.mean(-1)
small=lambda a: nd.zoom(nd.median_filter(nd.zoom(a,.25,order=1),17),(a.shape[0]/round(a.shape[0]*.25),a.shape[1]/round(a.shape[1]*.25)),order=1)[:a.shape[0],:a.shape[1]]
pad=lambda a: np.pad(a,((0,A.shape[0]-a.shape[0]),(0,A.shape[1]-a.shape[1])),'edge')
rr=red-pad(small(red)); m=rr>11; m&=nd.binary_dilation(rr>20,iterations=3); lab,n=nd.label(m)
# 2 · pared limpia: se rellena desde los bordes de cada grano
hole=nd.binary_dilation(m,iterations=3); clean=A.copy()
for s in (2,4,8,16):
    ok=(~hole).astype(np.float32); d=nd.gaussian_filter(ok,s); f=np.stack([nd.gaussian_filter(clean[...,c]*ok,s) for c in range(3)],-1)/np.maximum(d,1e-4)[...,None]
    fill=hole&(d>.12); clean[fill]=f[fill]; hole&=~fill
L=np.array([.299,.587,.114],np.float32); near=nd.binary_dilation(m,iterations=9); far=(~near).astype(np.float32); Y=clean@L; ref=nd.gaussian_filter(Y*far,26)     # alrededor de los granos queda un velo rojizo: vuelve al color de la pared
tint=np.stack([nd.gaussian_filter(clean[...,c]*far,26) for c in range(3)],-1)/np.maximum(ref,1e-3)[...,None]; w=nd.gaussian_filter(near.astype(np.float32),4)[...,None]; w=np.clip(w*1.3,0,1); clean+=w*(Y[...,None]*tint-clean)
clean+=(rng.normal(0,1.1,clean.shape[:2])[...,None]*nd.gaussian_filter(m.astype(np.float32),2)[...,None]).astype(np.float32)      # un poco de grano de cámara donde se rellenó
# 3 · recortes de los granos con su transparencia
S=[]
for i,sl in enumerate(nd.find_objects(lab)):
    y0,x0=max(sl[0].start-2,0),max(sl[1].start-2,0); y1,x1=min(sl[0].stop+2,wall),min(sl[1].stop+2,W); reg=lab[y0:y1,x0:x1]==i+1; area=reg.sum()
    if area<4 or area>900 or y0==0: continue
    c=A[y0:y1,x0:x1]; b=clean[y0:y1,x0:x1]; dist=np.abs(c-b).sum(-1); a=np.clip(dist/max(np.percentile(dist[reg],70),1),0,1)*nd.binary_dilation(reg,iterations=1); a=nd.gaussian_filter(a.astype(np.float32),.6)
    col=np.where(a[...,None]>.35,c,c[reg].mean(0)); S.append((a[...,None],col.astype(np.float32),area,(x0+x1)/2))
S.sort(key=lambda s:s[2]); print(len(S),'granos en la foto')
# 4 · caída: cada grano sale por encima del cuadro, acelera y se queda donde toca la carne
xs=np.array([s[3] for s in S]); base=im.copy(); base[:wall]=clean
def surface(x):                                                                 # franja de la cara superior de la carne en esa x (medida en la foto)
    u=np.interp(x/K,[130,240,345,420,520,640,680],[0,1,2,3,4,5,6]); top=np.interp(u,range(7),[540,500,481,481,492,520,532]); bot=np.interp(u,range(7),[552,578,602,618,612,570,548]); return top*K,bot*K
PAP=np.array([196,82,34],np.float32); rate=165; G=[]; t=-3.0
while t<SEC:
    t+=rng.exponential(1/rate); i=rng.integers(len(S)); a,c,ar,_=S[i]; big=min(ar/140,1); x=float(np.clip(rng.choice(xs)+rng.normal(0,14),px(140),px(660))); kind=rng.random()
    if kind<.12 and ar<90: c=np.full_like(c,1)*np.array([236,230,218],np.float32)                                                                  # sal
    elif kind<.28 and ar<120: c=c*.28+np.array([22,18,15],np.float32)                                                                              # pimienta
    top,bot=surface(x); land=rng.uniform(top+6,bot-4); G.append((t,a,c,x,rng.normal(0,9),rng.normal(300,42)+70*big,330.,land))
fall=lambda g,t: -30+g[4+1]*(t-g[0])+.5*g[6]*(t-g[0])**2
G=[g+(g[0]+(-g[5]+np.sqrt(g[5]**2+2*g[6]*(g[7]+30)))/g[6],) for g in G]          # instante en que toca la carne
def blit(D,a,c,x,y,o=1.):
    h,w=a.shape[:2]; X,Y=int(round(x-w/2)),int(round(y-h/2)); x0,y0=max(X,0),max(Y,0); x1,y1=min(X+w,W),min(Y+h,D.shape[0])
    if x1<=x0 or y1<=y0: return
    al=a[y0-Y:y1-Y,x0-X:x1-X]*o; D[y0:y1,x0:x1]+=al*(c[y0-Y:y1-Y,x0-X:x1-X]-D[y0:y1,x0:x1])
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-threads','2','-crf','13','-preset','veryfast','-pix_fmt','yuv420p',dst],stdin=subprocess.PIPE)
Z=px(640); landed=set()
for k in range(round(SEC*FPS)):
    t0=k/FPS
    for j,g in enumerate(G):
        if j in landed or g[8]>t0: continue
        landed.add(j); x,y=g[3]+g[4]*(g[8]-g[0]),g[7]; r,gg,b=im[int(min(y,H-1)),int(np.clip(x,0,W-1))]
        if g[8]>0 and g[1].size<150 and rng.random()<.45 and not (r>120 and gg>105 and b<90): blit(base,g[1],np.clip(g[2]*.35+PAP*.65*rng.uniform(.75,1.15),0,255),x,y,.9)      # se quedan los pequeños, con el tono del paprika de la carne; sobre la mostaza no
    acc=np.zeros((Z,W,3),np.float32); live=[g for j,g in enumerate(G) if j not in landed and g[0]<t0+.03]
    for s in range(SUB):                                                        # obturador corto, como en una cámara rápida
        D=base[:Z].copy(); t=t0+s/SUB*.3/FPS
        for g in live:
            if t>g[0]: blit(D,g[1],g[2],g[3]+g[4]*(t-g[0]),min(fall(g,t),g[7]))
        acc+=D
    F=base.copy(); F[:Z]=acc/SUB; p.stdin.write(np.clip(F,0,255).round().astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); print(k+1,'cuadros',f'{W}x{H}',dst)
