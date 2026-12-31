from base import *
# python cofre.py <muestras> <capa> [ángulo]   capas: cuerpo, puerta, fiat, stock, btc, gold, silver, dep
A=float(sys.argv[3]) if len(sys.argv)>3 else 0
W,H,Dp=2.9,2.7,2.0
sc=nueva(660,560); suelo=bpy.data.objects["suelo"]
st=esm(PET,.32,.7); st2=esm(PETO,.4,.4); inn=mat("dentro",lin("0C4048"),0,.7); bal=mat("balda",lin(MAR),0,.6); cr=lat("D6DADC",.2,.0); L=lat(LAT,.22,.08); pan=mat("panel",lin("C9BFA6"),.7,.42)
cuerpo=[]
bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
for v in bm.verts: v.co=Vector((v.co.x*W,v.co.y*Dp+Dp/2,v.co.z*H+H/2))
f=[q for q in bm.faces if q.calc_center_median().y<.01][0]; ed=[e for e in bm.edges]
bmesh.ops.inset_individual(bm,faces=[f],thickness=.2,depth=0); r=bmesh.ops.extrude_discrete_faces(bm,faces=[f])["faces"][0]
bmesh.ops.translate(bm,verts=r.verts,vec=(0,Dp-.3,0)); r.material_index=1
for q in bm.faces:
    c=q.calc_center_median()
    if .01<c.y<Dp-.01 and abs(c.x)<W/2-.05 and .05<c.z<H-.05: q.material_index=1
bmesh.ops.bevel(bm,geom=[e for e in ed if e.is_valid],offset=.14,segments=6,profile=.6,affect="EDGES"); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
m=bpy.data.meshes.new("cofre"); bm.to_mesh(m); bm.free(); m.materials.append(st); m.materials.append(inn); m.shade_smooth(); m.set_sharp_from_angle(angle=math.radians(35)); o=bpy.data.objects.new("cofre",m); bpy.context.collection.objects.link(o); o.location=(0,0,.14); cuerpo.append(o)
for x in(-1.08,1.08):
    for y in(.3,1.7): cuerpo.append(pon(cil(.17,.17,.03),(x,y,-.02),mt=L))
cuerpo.append(pon(caja(W-.38,Dp-.42,.06,.01),(0,Dp/2-.05,1.48),mt=bal)); cuerpo.append(pon(caja(W-.4,Dp-.42,.03,.005),(0,Dp/2-.05,.35),mt=bal))
z0=.365; z1=1.51; C=coin(.28,.082,72); random.seed(4); cont={k:[] for k in("fiat","stock","btc","gold","silver","dep")}
def pila(k,M,x,y,n):
    for i in range(n): cont[k].append(pon(C,(x+random.uniform(-.01,.01),y+random.uniform(-.01,.01),z0+.082*(i+.5)),(0,0,random.random()*6),M))
MB=lat("F0943A",.27,.12); MO=lat("F2C955",.22,.12); MP=lat("DCE1E6",.24,.06)
pila("btc",MB,-.93,.62,9); pila("btc",MB,-.42,1.0,6); pila("silver",MP,-.36,.36,4)
g=lingo(1.0,.4,.25,.075)
for x,z in ((.42,0),(.86,0),(.64,.255)): cont["gold"].append(pon(g,(x,.7,z0+z),(0,0,math.pi/2),MO))
# billetes: tres fajos marfil con faja petróleo
pa=[mat("bi%d"%i,lin(c),0,.62) for i,c in enumerate(("DCE8E0","C4D8D0"))]; tin=mat("tinta",lin("2F7F85"),0,.6); fa=esm(PETC,.5,.1)
for (x,y,r,n) in((-.74,.62,.05,3),(-.7,1.15,-.08,4)):
    z=z1
    for i in range(n):
        for k in range(5): cont["fiat"].append(pon(caja(.98,.5,.026,.005,1),(x+random.uniform(-.01,.01),y+random.uniform(-.01,.01),z+.013),(0,0,r+random.uniform(-.015,.015)),pa[k%2])); z+=.027
        cont["fiat"].append(pon(caja(.2,.515,.15,.008,1),(x,y,z-.067),(0,0,r),tin)); z+=.008
# acciones: carpetas
for i,(h,c) in enumerate(((.88,PETC),(.82,MAR),(.88,"2E7A83"),(.76,LAT))):
    t=.1 if i==3 else 0; cont["stock"].append(pon(caja(.15,.78,h,.025),(.0+i*.17+(.05 if t else 0),.68,z1+h/2),(0,t,0),mat("carp%d"%i,lin(c),0,.5)))
# la casita de la fianza
cx,cy=1.0,.62; wl=mat("pared",lin(MAR),0,.6); rf=esm("2E7A83",.45,.2)
hm=mesh("c",[(-.22,-.2,0),(.22,-.2,0),(.22,.2,0),(-.22,.2,0),(-.22,-.2,.3),(.22,-.2,.3),(.22,.2,.3),(-.22,.2,.3),(-.22,0,.5),(.22,0,.5)],[(0,1,5,4),(2,3,7,6),(1,2,6,9,5),(3,0,4,8,7),(4,5,9,8),(6,7,8,9),(0,3,2,1)],False); cont["dep"].append(pon(hm,(cx,cy,z1),mt=wl))
a=math.atan2(.2,.2)
for s in(-1,1): cont["dep"].append(pon(caja(.54,.34,.045,.012),(cx,cy+s*.15*math.cos(a),z1+.535-.15*math.sin(a)),(-s*a,0,0),rf))
cont["dep"].append(pon(caja(.11,.03,.18,.008),(cx,cy-.205,z1+.09),mt=rf))
# puerta (bisagra a la izquierda)
P=vacio((-W/2+.03,-.03,.14)); P.rotation_euler=(0,0,-math.radians(A)); puerta=[]
def pt(m,loc,mt,rot=(0,0,0)): o=pon(m,loc,rot,mt,P); puerta.append(o); return o
w=W-.06; pt(caja(w,.24,H-.06,.09,5),(w/2,-.13,H/2),st); pt(caja(w-.55,.1,H-.6,.05),(w/2,.03,H/2),st2); pt(caja(w-.8,.05,H-.85,.04),(w/2,.075,H/2),pan)
for z in(.6,1.35,2.1): pt(cil(.055,.2,.012),(w-.32,.04,z),L,(0,math.pi/2,0))
for z in(.5,H-.5): pt(cil(.085,.5,.02),(-.02,-.05,z-.25),L)
cz=H/2; pt(cil(.66,.06,.02,96),(w/2,-.25,cz),st2,X); pt(cil(.6,.02,.008,96),(w/2,-.305,cz),L,X); pt(cil(.54,.03,.008,96),(w/2,-.31,cz),st,X); pt(cil(.24,.24,.04,96),(w/2,-.33,cz),L,X)
for i in range(4):
    b=math.pi/4+2*math.pi*i/4; d=Vector((math.cos(b),0,math.sin(b))); q=d.to_track_quat("Z","Y").to_euler(); pt(cil(.05,.62,.01,32),(w/2+d.x*.1,-.46,cz+d.z*.1),L,q); pt(bola(.095),(w/2+d.x*.74,-.46,cz+d.z*.74),L)
puerta.append(jota(.29,.012,st2,(w/2,-.572,cz),X,P))
luz(1.4,1.15,1.45)
def lampara(z,e): p=bpy.data.lights.new("luz","POINT"); p.energy=e; p.color=(1,.88,.68); p.shadow_soft_size=.25; q=bpy.data.objects.new("luz",p); bpy.context.collection.objects.link(q); q.location=(.05,.1,z)
if Q!="puerta": lampara(2.52,13); lampara(1.4,10)
cam((4.6,-17,6.0),(-.86,0,1.30),lens=88)
todo=cuerpo+puerta+sum(cont.values(),[])
if Q=="todo": pass
elif Q=="cuerpo":
    for o in todo:
        if o not in cuerpo: o.hide_render=True
elif Q=="puerta":
    for o in cuerpo: o.is_shadow_catcher=True
    for o in sum(cont.values(),[]): o.hide_render=True
else:
    for o in cuerpo: o.is_shadow_catcher=True
    for o in todo:
        if o not in cuerpo and o not in cont[Q]: o.hide_render=True
fin("cf_"+Q+("%03d"%A if Q in("puerta","todo") else ""))
