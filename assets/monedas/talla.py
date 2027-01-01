"""Un cincel: relieves de moneda hechos con código. La moneda va de -1 a 1 (x a la derecha, y hacia arriba) y el dibujo cabe en un cuadrado
de lado 2*L. Cada pieza (rama, bola, hoja, plancha) es una altura y se funde con lo de debajo (k) o se pone encima (k=0)."""
import math, random, numpy as np
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as DT, map_coordinates
from PIL import Image, ImageDraw
L=.80
def curva(P,n=10,cerrada=False):   # Catmull-Rom por los puntos (con su radio o lo que lleven)
    P=[tuple(map(float,p)) for p in P]
    if len(P)<3 or n<2: return P
    Q=[P[-1]]+P+[P[0],P[1]] if cerrada else [P[0]]+P+[P[-1]]; o=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=(np.array(q) for q in Q[i-1:i+3])
        for t in range(n): t/=n; o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    if not cerrada: o.append(P[-1])
    return o
class Talla:
    def __init__(s,n=1024):
        s.n=n; s.px=2*L/n; v=(np.arange(n)+.5)*s.px-L; s.X,s.Y=np.meshgrid(v,-v); s.H=np.zeros((n,n)); s.O=np.zeros((n,n)); s.tr=(1,0,0,1,0,0)
    # mover, girar y escalar lo que venga después
    def pon(s,x=0,y=0,e=1,g=0,esp=False): c,d=math.cos(math.radians(g))*e,math.sin(math.radians(g))*e; s.tr=((-c if esp else c),-d,(-d if esp else d),c,x,y); return s
    def _p(s,P):
        a,b,c,d,x,y=s.tr; e=math.hypot(c,d)
        return [(a*p[0]+b*p[1]+x,c*p[0]+d*p[1]+y)+tuple(q*e for q in p[2:]) for p in P]
    def caja(s,x0,y0,x1,y1):
        f=lambda v:int(min(max(v,0),s.n)); a,b=f((x0+L)/s.px-1),f((x1+L)/s.px+2); c,d=f((L-y1)/s.px-1),f((L-y0)/s.px+2)
        return slice(c,d),slice(a,b)
    def mete(s,w,h,k=0,modo="max"):
        A=s.H[w]
        if modo=="max":
            if k<=0: s.H[w]=np.where(h>-1,np.maximum(A,h),A)
            else:
                d=np.clip(k-np.abs(A-h),0,None)/k; s.H[w]=np.where(h>-1,np.maximum(A,h)+d*d*k*.25,A)
        elif modo=="encima": s.H[w]=np.where(h>-1,h,A)         # tapa lo que hay
        elif modo=="suma": s.H[w]=A+np.where(h>-1,h,0)
    def _tramo(s,P,w,ret="h"):   # distancia relativa a una cadena de tramos con radio
        X,Y=s.X[w],s.Y[w]; best=np.full(X.shape,-9.); R=np.zeros(X.shape); T=np.zeros(X.shape); S=np.zeros(X.shape); tot=0
        ls=[math.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(P,P[1:])]; su=sum(ls) or 1
        for (a,b),l in zip(zip(P,P[1:]),ls):
            dx,dy=b[0]-a[0],b[1]-a[1]; q=dx*dx+dy*dy or 1e-12
            t=np.clip(((X-a[0])*dx+(Y-a[1])*dy)/q,0,1); r=a[2]+(b[2]-a[2])*t; d=np.hypot(X-a[0]-t*dx,Y-a[1]-t*dy); v=r*r-d*d
            m=v>best; best=np.where(m,v,best); R=np.where(m,r,R); T=np.where(m,(tot+t*l)/su,T); S=np.where(m,np.sign((X-a[0])*dy-(Y-a[1])*dx)*d,S); tot+=l
        return best,R,T,S
    def _w(s,P,m=0): r=max(p[2] for p in P)+m; return s.caja(min(p[0] for p in P)-r,min(p[1] for p in P)-r,max(p[0] for p in P)+r,max(p[1] for p in P)+r)
    def rama(s,P,z=0,f=.5,k=.02,n=8,modo="max"):   # miembro redondo: [(x,y,radio)…]
        P=s._p(curva(P,n)); w=s._w(P); b,R,_,_=s._tramo(P,w); h=np.where(b>0,z+f*np.sqrt(np.maximum(b,0)),-9); s.mete(w,h,k,modo); return s
    def bola(s,x,y,rx,ry,g=0,z=0,f=.5,k=.02,modo="max"):
        (x,y),=s._p([(x,y)]); e=math.hypot(s.tr[2],s.tr[3]); rx*=e; ry*=e; a=math.radians(g)+math.atan2(s.tr[2],s.tr[0]); m=max(rx,ry); w=s.caja(x-m,y-m,x+m,y+m); X,Y=s.X[w]-x,s.Y[w]-y
        u=(X*math.cos(a)+Y*math.sin(a))/rx; v=(-X*math.sin(a)+Y*math.cos(a))/ry; b=1-u*u-v*v; s.mete(w,np.where(b>0,z+f*min(rx,ry)*np.sqrt(np.maximum(b,0)),-9),k,modo); return s
    def trazo(s,P,h,n=8,afila=1,perfil=1.5,den=None):   # surco (h<0) o filo (h>0) que se suma: [(x,y,ancho)…], afilado en las puntas
        P=s._p(curva(P,n)); w=s._w(P); b,R,T,_=s._tramo(P,w); R=np.maximum(R,1e-6); u=np.clip(b/(R*R),0,1)
        q=h*u**perfil*(np.clip(np.minimum(T,1-T)*6,0,1)**.5 if afila else 1)
        if den is not None: q=q*np.clip((s.H[w]-den)/.006,0,1)
        s.H[w]=s.H[w]+q; return s
    def hoja(s,P,z=0,f=.5,k=0,ner=.35,n=8,modo="max",lad=.0):   # pluma u hoja: nervio en medio y caída a los lados; radio 0 en la punta
        P=s._p(curva(P,n)); w=s._w(P); b,R,T,S=s._tramo(P,w); R=np.maximum(R,1e-6); d=np.abs(S)/R
        h=z+f*R*(np.sqrt(np.clip(1-d*d,0,1))*(1-ner)+ner*(1-d))+lad*S; s.mete(w,np.where((b>0),h,-9),k,modo); return s
    def masc(s,C,n=8,cerrada=True,sup=2):   # contorno → máscara; C: un contorno o varios (par-impar)
        if C and isinstance(C[0][0],(int,float)): C=[C]
        N=s.n*sup; m=np.zeros((N,N),bool)
        for c in C:
            c=s._p(curva(c,n,True) if n>1 else c); im=Image.new("1",(N,N)); ImageDraw.Draw(im).polygon([((x+L)/s.px*sup,(L-y)/s.px*sup) for x,y in [q[:2] for q in c]],fill=1); m^=np.array(im,bool)
        return m.reshape(s.n,sup,s.n,sup).mean((1,3))
    def plancha(s,C,z=0,h=.02,bis=.03,n=8,k=0,modo="max",hin=0,masc=None):   # contorno con el borde redondeado (bis) y, si se pide, hinchado (hin)
        m=masc if masc is not None else s.masc(C,n); d=DT(m>.5)*s.px; q=np.clip(d/bis,0,1); p=np.sqrt(1-(1-q)**2)*h
        if hin: p=p+hin*np.sqrt(np.clip(G(d,6),0,None)/max(d.max(),1e-6))
        s.mete((slice(0,s.n),slice(0,s.n)),np.where(m>.5,z+p,-9),k,modo); return m
    def pelo(s,zona,dirf,n=600,l=.05,w=.006,h=.004,sem=1):   # mechones cortos en una zona (máscara 0..1) siguiendo dirf(x,y) en grados
        R=random.Random(sem); ys,xs=np.where(zona>.5)
        if not len(ys): return s
        t,s.tr=s.tr,(1,0,0,1,0,0)
        for _ in range(n):
            i=R.randrange(len(ys)); x,y=s.X[0,xs[i]],s.Y[ys[i],0]; a=math.radians(dirf(x,y)+R.uniform(-14,14)); q=l*R.uniform(.6,1.3); c=R.uniform(-.25,.25)
            s.trazo([(x,y,w*.6),(x+math.cos(a)*q*.5-math.sin(a)*q*c*.3,y+math.sin(a)*q*.5+math.cos(a)*q*c*.3,w),(x+math.cos(a)*q,y+math.sin(a)*q,w*.2)],h*R.choice((1,1,-1)),n=3,den=.004)
        s.tr=t; return s
    def espejo(s,C,n=8,k=1): s.O=np.maximum(s.O,s.masc(C,n)*k); return s   # esta parte queda pulida, sin mate: se ve oscura
    def zona(s,u=.004): return (s.H>u).astype(float)
    def fin(s,out=512,alto=.062,paso=.010,suave=1.0):
        H=np.maximum(s.H,0); H=alto*np.tanh(H/alto)*1.0; m=G((H>.0015).astype(float),1.6); H=G(H,suave)+paso*m   # el dibujo sale de golpe del campo: un escalón fino
        q=s.n//out; gy,gx=np.gradient(H,s.px); gy=-gy; ao=np.ones_like(H)
        for r,k in ((5,16),(14,11),(34,5)): ao-=np.clip(G(H,r)-H,0,None)*k
        r=lambda A:A.reshape(out,q,out,q).mean((1,3)); return r(gx),r(gy),np.clip(r(ao*(1-.62*G(s.O,1.5))),0,1),r(H),r(m*(1-G(s.O,1.5)))
ESC=1.4   # pendiente que cabe en un byte
def guarda(t,nombre,out=512,**k):
    gx,gy,ao,H,m=t.fin(out,**k); m=np.clip(m,0,1); e=lambda g:np.sign(g)*np.sqrt(np.clip(np.abs(g)/ESC,0,1))*127+128
    im=Image.fromarray(np.clip(np.hstack([e(gx),e(gy),ao*255,m*(.45+.55*H/max(H.max(),1e-6))*255]),0,255).round().astype("uint8"),"L"); im.save(nombre); return H
