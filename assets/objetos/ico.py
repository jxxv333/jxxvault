from base import *
random.seed(3); q=Q
if q=="acc":
    nueva(400,400); luz(1); r=[esm("7DB5B6"),esm("3D8A91"),esm(PET),lat()]
    for i,h in enumerate((.55,.85,1.2,1.62)): pon(caja(.54,.54,h,.07,5),((i-1.5)*.63,0,h/2),mt=r[i])
    camara()
if q=="oro":
    nueva(400,400); luz(.5); M=lat("F2C955",.22,.1); g=lingo(1.9,.86,.5,.15)
    for x,z in((-.5,0),(.5,0),(0,.505)): pon(g,(x,0,z),(0,0,math.pi/2),M); jota(.4,.006,M,(x,-.95+.075,z+.235),(math.pi/2-.24,0,0),bev=.003)
    camara((.42,-1,.5))
if q=="plata":
    nueva(400,400); luz(.5); M=lat("DCE1E6",.24,.02); C=coin(.8,.17); g=lingo(1.9,.86,.5,.15)
    pon(g,(-.62,.1,0),(0,0,math.pi/2),M); jota(.4,.006,M,(-.62,-.85+.075,.235),(math.pi/2-.24,0,0),bev=.003)
    for i in range(4): pon(C,(.62+random.uniform(-.03,.03),.1+random.uniform(-.03,.03),.085+.17*i),(0,0,i),M)
    camara((.42,-1,.5))
if q=="btc":
    nueva(400,400); luz(1); M=lat("F0943A",.27,.08); e=vacio((-.1,-.35,1.03),(math.radians(78),0,math.radians(14)))
    pon(coin(1.02,.2),par=e,mt=M); texto("B",1.45,.03,PX,M,(.02,-.02,.07),bev=.012,par=e); [pon(caja(.1,.24,.08,.02),(x,y,.09),mt=M,par=e) for x in(-.12,.12) for y in(-.56,.54)]
    for i in range(3): pon(coin(1.02,.2),(.55+random.uniform(-.03,.03),.95,.1+.2*i),mt=M)
    camara()
if q=="cash":   # cartera de piel con billetes
    nueva(400,400); luz(.8); cu=cuero(esc=22,f=.5); L=lat(); e=vacio((0,0,0),(0,0,.0))
    pon(caja(2.5,.14,1.55,.12,5),(0,.16,.80),mt=cu,par=e)
    for i,(x,a) in enumerate(((-.18,.05),(.14,-.04))): billete(e,(x,.06-.05*i,1.18+.02*i),(math.pi/2,a,0),2.05,1.2,"50",.02,i)
    pon(caja(2.5,.16,1.38,.12,5),(0,-.1,.70),mt=cu,par=e); pon(caja(.62,.12,.42,.1,5),(1.0,-.2,.78),mt=cu,par=e); pon(cil(.13,.07,.03),(.86,-.25,.78),X,L,e)
    for k in range(14): pon(caja(.1,.02,.022,.008,1),(-1.08+k*.166,-.185,1.27),mt=L,par=e); pon(caja(.1,.02,.022,.008,1),(-1.08+k*.166,-.185,.13),mt=L,par=e)
    camara((.42,-1,.34))
if q=="casa":
    nueva(400,400); luz(.8); wl=mat("pared",lin("E6DCC6"),0,.6); rf=esm(PET,.5,.25); L=lat(); wn=mat("vent",lin("F4B94A"),0,.4,Emission_Color=lin("F4B040"),Emission_Strength=.5)
    m=mesh("c",[(-.8,-.65,0),(.8,-.65,0),(.8,.65,0),(-.8,.65,0),(-.8,-.65,.95),(.8,-.65,.95),(.8,.65,.95),(-.8,.65,.95),(-.8,0,1.55),(.8,0,1.55)],[(0,1,5,4),(2,3,7,6),(1,2,6,9,5),(3,0,4,8,7),(4,5,9,8),(6,7,8,9),(0,3,2,1)],False); pon(m,mt=wl)
    a=math.atan2(.6,.65); l=math.hypot(.6,.65)+.2
    for s in(-1,1): pon(caja(1.95,l,.11,.04,4),(0,s*(l/2-.02)*math.cos(a),1.63-(l/2-.02)*math.sin(a)),(-s*a,0,0),rf)
    pon(caja(.24,.24,.5,.03),(.42,.28,1.62),mt=wl); pon(caja(.36,.06,.6,.03),(-.05,-.66,.3),mt=rf); pon(bola(.035),(.07,-.71,.3),mt=L)
    for x in(-.52,.44): pon(caja(.28,.05,.3,.02),(x,-.66,.56),mt=wn)
    pon(caja(.05,.36,.32,.02),(.8,0,.6),mt=wn)
    # la llave
    k=vacio((.78,-1.12,.05),(0,0,math.radians(18))); t=bpy.ops.mesh.primitive_torus_add; t(major_radius=.17,minor_radius=.045,major_segments=48,minor_segments=16); o=bpy.context.object; o.parent=k; o.data.shade_smooth(); o.data.materials.append(L)
    pon(cil(.04,.62,.01,24),(-.16,0,0),(0,-math.pi/2,0),L,k)
    for x in(-.62,-.74): pon(caja(.06,.17,.06,.012),(x,.09,0),mt=L,par=k)
    camara((.42,-1,.46))
if q=="caja":   # maletín, por si queda mejor que las barras
    nueva(400,400); luz(.8); cu=cuero(esc=12,f=.22); L=lat()
    pon(caja(2.3,.72,1.5,.16,6),(0,0,.75),mt=cu); pon(caja(2.32,.74,.03,.01),(0,0,.98),mt=esm(PETO,.5,.1))
    for x in(-.6,.6): pon(caja(.2,.1,.3,.03),(x,-.37,.95),mt=L)
    cv=bpy.data.curves.new("asa","CURVE"); cv.dimensions="3D"; cv.bevel_depth=.065; cv.bevel_resolution=6; sp=cv.splines.new("POLY"); K=24; sp.points.add(K)
    for i in range(K+1): t=math.pi*i/K; sp.points[i].co=(-.42*math.cos(t)*1.0,0,1.48+.3*min(1,math.sin(t)*1.5),1)
    cv.materials.append(cu); r=bpy.data.objects.new("asa",cv); bpy.context.collection.objects.link(r)
    camara((.42,-1,.46))
fin("i_"+q)
