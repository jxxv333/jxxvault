from base import *
random.seed(3); q=Q; N=int(sys.argv[3]) if len(sys.argv)>3 else 0; nm=q+(str(N) if len(sys.argv)>3 else "")
if q in("hucha","moneda"):
    nueva(620,560); luz(1.5,1.2,1.35); pg=esm(PET,.26,.9); dk=mat("osc",lin("0A1F23"),0,.25); in_=esm(PETO,.4,.3); L=lat(LAT,.22,.08); ch=[]
    mb=bpy.data.metaballs.new("mb"); mb.resolution=.07; mb.render_resolution=.05; mb.threshold=.35; o=bpy.data.objects.new("mb",mb); bpy.context.collection.objects.link(o)
    def el(x,y,z,r,sx=1,sy=1,sz=1):
        e=mb.elements.new(type="ELLIPSOID"); e.co=(x,y,z); e.radius=r; e.size_x=sx; e.size_y=sy; e.size_z=sz; e.stiffness=2.6
    el(0,0,1.45,1.75,1.12,.94,.92); el(1.02,0,1.62,1.15,1,.98,.98); el(1.62,0,1.45,.62,1,.95,.85)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.shade_smooth(); me.materials.clear(); b=pon(me,mt=pg); s=b.modifiers.new("s","SMOOTH"); s.iterations=6; ch.append(b)
    zt=max(v.co.z for v in me.vertices); print("techo",round(zt,2),"morro",round(max(v.co.x for v in me.vertices),2),"suelo",round(min(v.co.z for v in me.vertices),2))
    for x,y in((.78,.52),(.78,-.52),(-.78,.52),(-.78,-.52)): ch.append(pon(lathe("pata",[(.001,0),(.2,0),(.235,.03),(.24,.08),(.25,.5),(.34,.95),(.001,1.0)],48),(x,y,0),mt=pg)); ch.append(pon(cil(.245,.1,.03),(x,y,0),mt=L))
    mx=max(v.co.x for v in me.vertices); ch.append(pon(cil(.34,.2,.07),(mx-.1,0,1.45),(0,math.pi/2,0),pg))
    for y in(-.12,.12): ch.append(pon(cil(.055,.03,.01),(mx+.085,y,1.47),(0,math.pi/2,0),in_))
    for y in(-1,1):
        ch.append(pon(bola(.08),(1.6,y*.52,1.93),mt=dk)); ch.append(pon(bola(.024),(1.655,y*.565,1.965),mt=mat("br",(1,1,1,1),0,.2,Emission_Color=(1,1,1,1),Emission_Strength=1)))
        c=lathe("oreja",[(.3,0),(.27,.16),(.17,.38),(.06,.52),(.001,.55)],48); ch.append(pon(c,(.95,y*.56,2.2),(y*-.55,.3,0),pg,sc=(.45,1.05,1.05)))
    cv=bpy.data.curves.new("rabo","CURVE"); cv.dimensions="3D"; cv.bevel_depth=.05; cv.bevel_resolution=6; sp=cv.splines.new("POLY"); K=60; sp.points.add(K); xi=min(v.co.x for v in me.vertices)
    for i in range(K+1): t=i/K; a=t*3.6*math.pi; sp.points[i].co=(xi+.06-t*.42,.13*math.sin(a),1.62+.13*math.cos(a)+t*.08,1)
    cv.materials.append(pg); r=bpy.data.objects.new("rabo",cv); bpy.context.collection.objects.link(r); ch.append(r)
    zr=zt-.055; ch.append(pon(caja(.86,.26,.1,.045),(-.12,0,zr+.02),mt=L)); ch.append(pon(caja(.66,.09,.11,.02),(-.12,0,zr+.03),mt=dk))
    G=lat("F2C955",.22,.12); e=pon(coin(.42,.11,96),(-.12,0,zt+.62),(math.pi/2,0,0),G); tt=texto("€",.6,.01,PX,lat("A87414",.35,.0),(0,-.01,.042),par=e)
    cam((5.6,-15,5.6),(.12,0,1.62),lens=86)
    if q=="hucha": e.hide_render=tt.hide_render=True
    else:
        for o in ch: o.hide_render=True
        bpy.data.objects["suelo"].hide_render=True
if q=="sobre":   # N billetes asomando: 0..4
    nueva(620,520); luz(1.2,1,1.2); pp=esm(PET,.55,.12); p2=esm("0B4650",.6,.05); p3=esm("12606C",.52,.15); L=lat(LAT,.22,.08); e=vacio((0,0,0),(math.radians(-12),0,0))
    pon(caja(3.4,.05,2.0,.02),(0,.24,1.0),mt=p2,par=e)
    B=[(-.42,.1,1.62),(.4,-.08,1.72),(-.1,.03,1.55),(.14,-.03,1.42)][:N]
    for i,(x,a,h) in enumerate(B): billete(e,(x,.18-i*.05,h-.02),(math.pi/2,a,0),2.3,1.6,("50","20","50","10")[i],.02,i)
    f=mesh("frente",[(-1.7,0,0),(1.7,0,0),(1.7,0,2.0),(0,0,.98),(-1.7,0,2.0)],[(0,1,2,3,4)],False); o=pon(f,(0,-.04,0),mt=pp,par=e); so=o.modifiers.new("s","SOLIDIFY"); so.thickness=.05; bv=o.modifiers.new("b","BEVEL"); bv.width=.018; bv.segments=3
    f2=mesh("sol",[(-1.68,0,0),(1.68,0,0),(0,0,1.16)],[(0,1,2)],False); o=pon(f2,(0,-.09,0),mt=p3,par=e); so=o.modifiers.new("s","SOLIDIFY"); so.thickness=.03; bv=o.modifiers.new("b","BEVEL"); bv.width=.04; bv.segments=5
    pon(cil(.27,.06,.03),(0,-.1,1.0),X,L,e); jota(.26,.008,p2,(0,-.172,1.0),X,e,.003)
    cam((3.0,-15,4.2),(.02,0,1.22),lens=92)
if q=="bloque":   # taco de calendario: la hoja va vacía, el texto lo pone la app
    nueva(480,480); luz(1,1,1.1); L=lat(LAT,.22,.06); e=vacio((0,0,.02),(math.radians(-9),0,0)); pg=mat("hoja",lin("F3EEE3"),0,.7); 
    pon(caja(2.3,.42,2.35,.1,5),(0,.2,1.17),mt=esm(PETO,.4,.3),par=e)
    for i in range(7): pon(caja(2.06-i*.004,.03,1.66,.012,2),(random.uniform(-.008,.008),-.03-.032*i,.93),mt=pg if i%2 else mat("h2",lin("DDD6C6"),0,.7),par=e)
    pon(caja(2.3,.5,.56,.1,5),(0,.06,2.08),mt=esm(PET,.3,.7),par=e)
    for x in(-.62,.62): pon(cil(.1,.12,.03),(x,-.2,2.12),X,L,e)
    camara((.0,-1,.26),120,marg=1.04)
if q in("mon","monp"):   # una moneda de canto, para apilar en las torres
    nueva(240,120,False); luz(.1,.9,.8); M=lat("F2C04A",.3,.1) if q=="mon" else mat("palo",lin("D9CFB8"),.35,.4)
    pon(coin(1,.24,120),(0,0,0),mt=M); cam((0,-10,4.4),(0,0,0),ortho=2.08)
if q=="pinza":   # billetes en una pinza de latón; N = nivel 0..7
    n=[0,1,3,6,10,15,21,28][N]; nueva(560,480); luz(.5,1,1); L=lat(LAT,.22,.08); a=mat("bi",lin("DCE8E0"),0,.62); a2=mat("bi2",lin("B9D2CA"),0,.62); g=.03; H=max(.03,n*g); e=vacio((0,0,.05),(0,0,math.radians(-8)))
    for i in range(n): 
        d=(random.uniform(-.035,.035),random.uniform(-.03,.03),g*(i+.5)); r=(0,0,random.uniform(-.02,.02))
        if i==n-1: billete(e,(0,0,d[2]),(0,0,.012),2.6,1.25,"50",g*.9,0)
        else: pon(caja(2.6,1.25,g*.9,.005,1),d,r,a2 if i%3==1 else a,e)
    x=-.62; pon(caja(.42,1.5,.05,.022,3),(x,-.06,H+.03),mt=L,par=e); pon(caja(.42,1.5,.05,.022,3),(x,-.06,-.025),mt=L,par=e); pon(caja(.42,.06,H+.1,.028,3),(x,-.79,H/2),mt=L,par=e)
    jota(.3,.006,esm(PETO,.4,.1),(x,-.15,H+.056),(0,0,0),e,.002)
    cam((3.4,-14,8.6),(.02,-.02,.33),lens=118)
if q=="tarta":   # reparto
    nueva(400,400); luz(.4); t=0
    for k,(p,c,h,dx) in enumerate(((.42,PET,.5,0),(.24,"3D8A91",.42,0),(.2,MAR,.36,0),(.14,LAT,.62,.16))):
        a0,a1=t*2*math.pi,(t+p)*2*math.pi; t+=p; K=max(6,int(p*80)); am=(a0+a1)/2; pts=[(0,0)]+[(1.15*math.cos(a0+(a1-a0)*i/K),1.15*math.sin(a0+(a1-a0)*i/K)) for i in range(K+1)]
        cv=bpy.data.curves.new("q","CURVE"); cv.dimensions="2D"; cv.fill_mode="BOTH"; cv.extrude=h/2-.03; cv.bevel_depth=.03; cv.bevel_resolution=3; sp=cv.splines.new("POLY"); sp.points.add(len(pts)-1); sp.use_cyclic_u=True; g=.045
        for s_,(x,y) in zip(sp.points,pts): s_.co=(x+math.cos(am)*(g+dx),y+math.sin(am)*(g+dx),0,1)
        cv.materials.append(lat() if c==LAT else esm(c,.35,.6)); o=bpy.data.objects.new("q",cv); bpy.context.collection.objects.link(o); o.location=(0,0,h/2); o.rotation_euler=(0,0,math.radians(100))
    camara((.3,-1,.75))
if q=="torres":
    nueva(400,400); luz(.7); C=coin(.42,.14,84); M=lat("F2C04A",.26,.1); P=mat("palo",lin("DCD2BC"),.35,.4)
    for x,n,m in((-.98,5,P),(0,8,P),(.98,11,M)):
        for i in range(n): pon(C,(x+random.uniform(-.02,.02),random.uniform(-.02,.02),.07+.14*i),(0,0,i),m)
    camara()
if q in("piel","fondo"):   # la cartera grande: bolsillo de delante y parte de atrás
    nueva(960,680,False); area((-5,-9,6),(0,0,0),4,4,900,(1,.96,.9)); area((5,-9,-2),(0,0,0),6,3,240,(.9,.97,1)); cu=cuero(PET if q=="piel" else PETO,13,.55); L=lat(LAT,.3,.06); W,H,R=4.4,(2.6 if q=="piel" else 3.0),.34
    P=[]
    def arco(cx,cy,r,a0,a1,k=14): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/k)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/k))) for i in range(k+1)]
    P+=arco(-W/2+R,-H/2+R,R,180,270)+arco(W/2-R,-H/2+R,R,270,360)+arco(W/2-.24,H/2-.24,.24,0,90)
    if q=="piel":   # el corte para el pulgar
        cu_=lambda u:.40*(math.cos(math.pi*u)+1)/2; P+=[(-t*1.15,H/2-cu_(abs(t))) for t in [-1+2*i/50 for i in range(51)]]
    P+=arco(-W/2+.24,H/2-.24,.24,90,180)
    cv=bpy.data.curves.new("b","CURVE"); cv.dimensions="2D"; cv.fill_mode="BOTH"; cv.extrude=.02; cv.bevel_depth=.045; cv.bevel_resolution=5; sp=cv.splines.new("POLY"); sp.points.add(len(P)-1); sp.use_cyclic_u=True
    for s_,(x,y) in zip(sp.points,P): s_.co=(x,y,0,1)
    cv.materials.append(cu); o=bpy.data.objects.new("b",cv); bpy.context.collection.objects.link(o); o.rotation_euler=X
    if q=="piel":
        d=.15; Q2=[]; n=len(P)
        for i in range(n):
            a=Vector(P[i-1]); b=Vector(P[(i+1)%n]); t=(b-a); t.normalize() if t.length else None; Q2.append(Vector(P[i])+Vector((-t.y,t.x))*d)
        Q2.append(Q2[0]); ac=0; paso=.135
        for a,b in zip(Q2,Q2[1:]):
            l=(b-a).length; 
            while ac<l:
                p=a+(b-a)*(ac/l); ang=math.atan2(b.y-a.y,b.x-a.x); pon(caja(.085,.03,.026,.012,2),(p.x,-.068,p.y),(0,-ang,0),L); ac+=paso
            ac-=l
        jota(.4,.004,cuero(PETO,13,.2),(1.62,-.066,-.82),X,None,.004)
    cam((0,-20,0),(0,0,0),ortho=4.62)
fin("o_"+nm)
