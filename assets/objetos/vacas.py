from base import *
random.seed(3); q=Q; N=int(sys.argv[3]) if len(sys.argv)>3 else 0; nm=q+(str(N) if len(sys.argv)>3 else "")
def barra(par,a,b,w,h,m):   # listón de a a b (en el plano XZ, a una y dada), con la sección w (en y) × h
    a=Vector(a); b=Vector(b); d=b-a; o=pon(caja(d.length,w,h,.016,3),(a+b)/2,(0,-math.atan2(d.z,d.x),0),m,par); return o
if q=="tumbona":   # de playa, con la lona a rayas; al lado, una caña encima de una pila de monedas
    nueva(560,480); luz(.8,1.05,1.1); L=lat(LAT,.24,.07); pe=mat("lona",lin("15707C"),0,.72); ma=mat("lona2",lin("F4EEDF"),0,.75)
    e=vacio((-.32,.05,0),(0,0,math.radians(38))); A=.62; ar=(1.02,0,1.92); de=(-1.12,0,.74)
    for s in(-1,1):
        y=s*A; barra(e,(-1.18,y,.05),(1.08,y,2.0),.075,.11,L); barra(e,(-1.2,y-s*.085,.79),(1.16,y-s*.085,.05),.075,.11,L); barra(e,(.52,y+s*.085,1.52),(1.32,y+s*.085,.05),.06,.09,L)
    for x,z in((1.02,1.94),(-1.13,.76),(-1.14,.09),(1.12,.09)): pon(cil(.05,2*A+.12,.012,28),(x,A+.06,z),(math.pi/2,0,0),L,e)
    # la lona cuelga: una curva entre los dos palos
    K=40; P=[]; W=2*A-.26
    for i in range(K+1): t=i/K; x=ar[0]+(de[0]-ar[0])*t; z=ar[2]+(de[2]-ar[2])*t-1.02*(4*t*(1-t))**.92*(1-.18*t); P.append((x-.1*math.sin(math.pi*t),z+.05))
    R=7
    for r in range(R):
        y0=-W/2+W*r/R; y1=y0+W/R; v=[]; f=[]
        for i,(x,z) in enumerate(P): v+=[(x,y0,z),(x,y1,z)]
        for i in range(K): f.append((2*i,2*i+1,2*i+3,2*i+2))
        o=pon(mesh("lona",v,f),mt=pe if r%2==0 else ma,par=e); so=o.modifiers.new("s","SOLIDIFY"); so.thickness=.035
    M=lat("F2C04A",.26,.1); C=coin(.36,.125,96); X0,Y0=1.42,-.62
    for i in range(7): pon(C,(X0+random.uniform(-.02,.02),Y0+random.uniform(-.02,.02),.063+.125*i),(0,0,i),M)
    z=.125*7; ce=mat("cana",lin("EE9A06"),0,.16,Coat_Weight=1,Coat_Roughness=.03,Emission_Color=lin("E88C00"),Emission_Strength=.16); es=mat("espuma",lin("FFFBF0"),0,.6,Emission_Color=lin("FFFBF0"),Emission_Strength=.08); vi=mat("culo",lin("E9E4D6"),0,.12,Coat_Weight=1)
    pon(lathe("culo",[(.001,0),(.135,0),(.145,.015),(.145,.055),(.001,.055)],48),(X0,Y0,z),mt=vi); pon(lathe("cana",[(.001,.05),(.145,.05),(.19,.5),(.001,.5)],48),(X0,Y0,z),mt=ce)
    pon(lathe("esp",[(.001,.49),(.19,.49),(.2,.52),(.205,.58),(.19,.635),(.13,.665),(.001,.675)],48),(X0,Y0,z),mt=es)
    camara((.3,-1,.4),100)
if q=="num":   # las cifras del año, de latón; N: 0..9
    nueva(300,400); luz(.8,1.0,1.1); L=lat("E2AE43",.2,.09); t=bpy.data.curves.new("n","FONT"); t.body=str(N); t.size=2.35; t.extrude=.2; t.bevel_depth=.045; t.bevel_resolution=4; t.font=fuente(D+"/Fig800.ttf"); t.align_x="CENTER"; t.materials.append(L)
    o=bpy.data.objects.new("n",t); bpy.context.collection.objects.link(o); o.rotation_euler=X; bpy.context.view_layer.update(); lo=min((o.matrix_world@Vector(c)).z for c in o.bound_box); o.location=(0,0,-lo)
    cam((3.6,-12,4.4),(.06,0,.8),ortho=2.75)
fin("v_"+nm)
