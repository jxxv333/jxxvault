from com import *
FNT={}
def fuente(p): FNT.setdefault(p,bpy.data.fonts.load(p)) ; return FNT[p]
def caja(sx,sy,sz,bev=.04,seg=3,c=(0,0,0)):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); 
    for v in bm.verts: v.co=Vector((v.co.x*sx+c[0],v.co.y*sy+c[1],v.co.z*sz+c[2]))
    if bev: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bev,segments=seg,profile=.6,affect="EDGES",clamp_overlap=True)
    m=bpy.data.meshes.new("caja"); bm.to_mesh(m); bm.free(); m.shade_smooth(); m.set_sharp_from_angle(angle=math.radians(38)); return m
def cil(r,h,b=.02,seg=64): return lathe("cil",[(.001,0),(r-b,0),(r,b),(r,h-b),(r-b,h),(.001,h)],seg)
def bola(r,seg=40): return lathe("bola",[(max(.001,r*math.sin(math.pi*k/20)),-r*math.cos(math.pi*k/20)) for k in range(21)],seg)
def texto(t,size,ext,font,mt,loc=(0,0,0),rot=(0,0,0),bev=0,par=None):
    c=bpy.data.curves.new("t","FONT"); c.body=t; c.size=size; c.extrude=ext; c.bevel_depth=bev; c.font=fuente(font); c.align_x="CENTER"; c.align_y="CENTER"; c.materials.append(mt)
    o=bpy.data.objects.new("t",c); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot
    if par: o.parent=par
    return o
def pon(m,loc=(0,0,0),rot=(0,0,0),mt=None,par=None,sc=1):
    o=obj(m,loc,rot,mt,sc)
    if par: o.parent=par
    return o
def met(k,r=.3,e=.1): return mat(k,lin(COL[k]),1,r,Emission_Color=lin(COL[k]),Emission_Strength=e)
def lingo(L=1.5,W=.62,H=.36,b=.11):
    x,y=L/2,W/2; v=[(-x,-y,0),(x,-y,0),(x,y,0),(-x,y,0),(-x+b,-y+b*.8,H),(x-b,-y+b*.8,H),(x-b,y-b*.8,H),(-x+b,y-b*.8,H)]
    m=bpy.data.meshes.new("l"); m.from_pydata(v,[],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); bm=bmesh.new(); bm.from_mesh(m)
    top=[q for q in bm.faces if q.calc_center_median().z>H-.01][0]; bmesh.ops.inset_individual(bm,faces=[top],thickness=.05,depth=0); bmesh.ops.inset_individual(bm,faces=[top],thickness=.018,depth=-.02)
    bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_length()>.2],offset=.02,segments=3,profile=.6,affect="EDGES",clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(m); bm.free(); m.shade_smooth(); m.set_sharp_from_angle(angle=math.radians(40)); return m
def fajo(n=3,W=1.25,D=.62,col="fiat",par=None,loc=(0,0,0),rot=0):   # billetes con su faja
    e=bpy.data.objects.new("fajo",None); bpy.context.collection.objects.link(e); e.location=loc; e.rotation_euler=(0,0,rot)
    if par: e.parent=par
    pa=mat("billete",lin(COL[col]),0,.62); pb=mat("billete2",lin("BFEDE4"),0,.6); fa=mat("faja",lin("F4F1EA"),0,.6); random.seed(2); z=0
    for i in range(n):
        for k in range(6): pon(caja(W,D,.028,.006,1),(random.uniform(-.012,.012),random.uniform(-.012,.012),z+.015),(0,0,random.uniform(-.012,.012)),pa,e); z+=.031
        pon(caja(.2,D+.02,.19,.01,2),(0,0,z-.093),(0,0,0),fa,e); z+=.012
    t=z-.012; pon(caja(W*.92,D*.84,.004,0),(0,0,t),(0,0,0),pb,e); pon(caja(W*.88,D*.76,.006,0),(0,0,t),(0,0,0),pa,e); pon(caja(.2,D+.02,.012,.002,1),(0,0,t+.003),(0,0,0),fa,e)
    for s in(-1,1): pon(cil(.12,.006,.001),(s*W*.33,0,t),(0,0,0),pb,e)
    return e
def camara_ortho(loc,to,o): return cam(loc,to,ortho=o)
