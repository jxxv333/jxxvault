# recorta, difumina la sombra en los bordes y pasa a WebP
import sys,os,glob
import numpy as np
from PIL import Image
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); solo=set(sys.argv[2:])
def ab(f): return np.asarray(Image.open(f).convert('RGBA'))
def caja(fs,um=110):
    b=None
    for f in fs:
        a=ab(f)[...,3]>um; ys,xs=np.where(a); q=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
        b=q if b is None else (min(b[0],q[0]),min(b[1],q[1]),max(b[2],q[2]),max(b[3],q[3]))
    return b
def corta(f,b,m):  # m: margen izq, arr, der, aba en px
    im=ab(f).astype(np.float32)
    if 'moneda' in f: im[...,:3]=np.clip(im[...,:3]*np.array([1.22,1.16,1.1]),0,255)
    H,W=im.shape[:2]; x0,y0,x1,y1=b[0]-m[0],b[1]-m[1],b[2]+m[2],b[3]+m[3]
    pad=np.zeros((y1-y0,x1-x0,4),np.float32); sx0,sy0=max(0,x0),max(0,y0); sx1,sy1=min(W,x1),min(H,y1)
    pad[sy0-y0:sy1-y0,sx0-x0:sx1-x0]=im[sy0:sy1,sx0:sx1]
    h,w=pad.shape[:2]; X=np.arange(w); Y=np.arange(h)
    # el borde de verdad es el más cercano: el del recorte o el del dibujo original
    l=X-(sx0-x0); r=(sx1-x0-1)-X; t=Y-(sy0-y0); d=(sy1-y0-1)-Y
    s=lambda v,k: (lambda q:q*q*(3-2*q))(np.clip(v/max(k,1),0,1))
    fx=s(l,m[0]-(sx0-x0))*s(r,m[2]-(x1-sx1)); fy=s(t,m[1]-(sy0-y0))*s(d,m[3]-(y1-sy1))
    M=np.outer(fy,fx); sol=pad[...,3]>200
    # la sombra se apaga al alejarse del objeto: ni rectángulos ni bordes
    from PIL import ImageFilter
    ref=float(b[2]-b[0]); bl=np.asarray(Image.fromarray((sol*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(ref*.055)),np.float32)/255
    q=np.clip(bl*2.3,0,1); q=q*q*(3-2*q); osc=pad[...,:3].max(-1)<90   # solo lo gris y oscuro es sombra
    M=M*np.where(osc,q*.82,1); pad[...,3]*=np.where(sol,1,M)
    return Image.fromarray(np.clip(pad,0,255).astype(np.uint8))
def guarda(im,n,w=None,q=84):
    if w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    p=f'{OUT}/{n}.webp'; im.save(p,quality=q,alpha_quality=92,method=6); print(n,im.size,os.path.getsize(p)//1024,'KB')
def hoja(ims,cols,w):
    ims=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in ims]; h=ims[0].height; filas=-(-len(ims)//cols)
    S=Image.new('RGBA',(cols*w,filas*h)); [S.paste(i,((k%cols)*w,(k//cols)*h)) for k,i in enumerate(ims)]; print('  celda',w,h); return S
def si(n): return not solo or n in solo
def mg(b,p): w=b[2]-b[0]; return [round(w*x) for x in p]
if si('ico'):
    for n in ['acc','oro','plata','btc','cash','casa']:
        f=f'i_{n}.png'; b=caja([f]); 
        im=corta(f,b,mg(b,(.1,.04,.12,.12))); L=max(im.size); q=Image.new('RGBA',(L,L)); q.paste(im,((L-im.width)//2,(L-im.height)//2)); guarda(q,n,330 if n in ('acc','cash') else 196)
if si('caja'):
    P=sorted(glob.glob('cf_puerta*.png')); P=[p for p in P if p[-7:-4] in ('000','007','016','028','040','052','064','076','088','100','112','122','131','138')]
    C=['cf_cuerpo.png']+[f'cf_{k}.png' for k in ('fiat','stock','btc','gold','silver','dep')]
    b=caja(C[:1]+P); m=mg(b,(.05,.03,.07,.09)); print('caja',b,m)
    w=560
    guarda(corta(C[0],b,m),'caja',w)
    for k in ('fiat','stock','btc','gold','silver','dep'): guarda(corta(f'cf_{k}.png',b,m),'caja-'+k,w)
    guarda(hoja([corta(p,b,m) for p in P],5,460),'puerta',None,78)
    bc=caja(C[:1]); print('cuerpo solo',(bc[0]-b[0]+m[0])/(b[2]-b[0]+m[0]+m[2]),(bc[2]-b[0]+m[0])/(b[2]-b[0]+m[0]+m[2]))
if si('hucha'):
    f=['o_hucha.png','o_moneda.png']; b=caja(f); m=mg(b,(.07,.03,.1,.1)); [guarda(corta(x,b,m),y,400) for x,y in zip(f,('hucha','moneda'))]
if si('clip'):
    f=[f'o_pinza{i}.png' for i in range(8)]; b=caja(f); m=mg(b,(.06,.05,.09,.12)); guarda(hoja([corta(x,b,m) for x in f],4,400),'clip',None,80)
if si('sobre'):
    f=[f'o_sobre{i}.png' for i in range(5)]; b=caja(f); m=mg(b,(.06,.05,.09,.12)); guarda(hoja([corta(x,b,m) for x in f],5,380),'sobre',None,80)
if si('otros'):
    for n,o,w in (('bloque','taco',400),('tarta','tarta',330),('torres','torres',330)):
        f=f'o_{n}.png'; b=caja([f]); guarda(corta(f,b,mg(b,(.06,.04,.09,.12))),o,w)
    for n in ('mon','monp'):
        f=f'o_{n}.png'; b=caja([f],60); im=corta(f,b,(0,0,0,0)); A=np.asarray(im,np.float32).copy(); A[...,:3]=255*(A[...,:3]/255)**(.66 if n=='mon' else .8); L=A[...,:3].max(-1,keepdims=True)/255; w=np.clip((.93-L)*2.4,0,1)*.8; t=np.array([252,190,62] if n=='mon' else [250,238,212],np.float32); A[...,:3]=A[...,:3]*(1-w)+t*np.clip(L*(1.34 if n=='mon' else 1.14),0,1)*w; guarda(Image.fromarray(np.clip(A,0,255).astype(np.uint8)),n,200)
    for n,o in (('piel','cartera'),('fondo','cartera-fondo')):
        f=f'o_{n}.png'; b=caja([f]); guarda(Image.open(f).convert('RGBA').crop((8,13,836,585)),o,None,80)
if si('vacas'):
    f='v_tumbona.png'; b=caja([f]); guarda(corta(f,b,mg(b,(.04,.02,.05,.07))),'tumbona',480,86)
    f=[f'v_num{i}.png' for i in range(10)]; b=caja(f); guarda(hoja([corta(x,b,mg(b,(.1,.03,.16,.1))) for x in f],5,150),'cifras',None,82)
if si('estuche'):   # abierto: cuadrado, para border-image (esquinas de 150 px de 720)
    for n,o,w in (('abierto','estuche',720),('cerrado','estuche-cerrado',760)): f=f'e_{n}.png'; im=Image.open(f).convert('RGBA'); b=caja([f],60); guarda(im.crop(b),o,w,82)
