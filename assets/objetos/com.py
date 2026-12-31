import bpy, bmesh, math, sys, re, os, random
from mathutils import Vector, Matrix
D=os.path.dirname(os.path.abspath(__file__))
COL=dict(btc="F79A35",fiat="45CDB8",etf="B796F7",stock="7F9FF7",gold="EBC658",dep="F08FC2",silver="D3DAE2")
F=.867
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
def reset(w=480,h=560,s=160):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    sc.render.engine="CYCLES"; sc.cycles.device="CPU"; sc.cycles.samples=s; sc.cycles.use_denoising=True; sc.cycles.denoiser="OPENIMAGEDENOISE"
    sc.cycles.max_bounces=14; sc.cycles.transmission_bounces=12; sc.cycles.transparent_max_bounces=16; sc.cycles.caustics_refractive=False; sc.cycles.caustics_reflective=False
    sc.render.film_transparent=True; sc.cycles.film_transparent_glass=True; sc.cycles.film_transparent_roughness=.2
    sc.render.resolution_percentage=int(os.environ.get('ESC','100')); sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.image_settings.file_format="PNG"; sc.render.image_settings.color_mode="RGBA"
    try: sc.view_settings.view_transform="Khronos PBR Neutral"
    except Exception as e: print(e); sc.view_settings.view_transform="AgX"
    wd=bpy.data.worlds.new("w"); sc.world=wd; wd.use_nodes=True; n=wd.node_tree; bg=n.nodes.get("Background") or n.nodes.new("ShaderNodeBackground")
    bg.inputs[0].default_value=(.75,.82,1,1); bg.inputs[1].default_value=.16
    out=n.nodes.get("World Output") or n.nodes.new("ShaderNodeOutputWorld"); n.links.new(bg.outputs[0],out.inputs[0])
    return sc
def area(loc,to,sx,sy,p,col=(1,1,1)):
    l=bpy.data.lights.new("a","AREA"); l.shape="RECTANGLE"; l.size=sx; l.size_y=sy; l.energy=p; l.color=col
    o=bpy.data.objects.new("a",l); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); return o
def cam(loc,to,ortho=None,lens=85):
    c=bpy.data.cameras.new("c"); o=bpy.data.objects.new("c",c); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler()
    if ortho: c.type="ORTHO"; c.ortho_scale=ortho
    else: c.lens=lens
    bpy.context.scene.camera=o; return o
def mat(name,rgb,metal=1,rough=.28,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=rgb; b.inputs["Metallic"].default_value=metal; b.inputs["Roughness"].default_value=rough
    for a,v in k.items(): b.inputs[a.replace("_"," ")].default_value=v
    return m
def glass(rough=0,ior=1.45,tint=(1,1,1,1)): return mat("glass",tint,0,rough,Transmission_Weight=1,IOR=ior)
def mesh(name,v,f,smooth=True):
    m=bpy.data.meshes.new(name); m.from_pydata(v,[],f); m.validate()
    b=bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-4); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(m); b.free(); m.update()
    if smooth:
        m.shade_smooth()
        try: m.set_sharp_from_angle(angle=math.radians(32))
        except Exception as e: print(e)
    return m
def obj(m,loc=(0,0,0),rot=(0,0,0),mt=None,sc=1):
    o=bpy.data.objects.new(m.name,m); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(sc,)*3 if not isinstance(sc,tuple) else sc
    if mt:
        if not m.materials: m.materials.append(None)
        o.material_slots[0].link="OBJECT"; o.material_slots[0].material=mt
    return o
def lathe(name,prof,seg=96,reed=None):
    v=[];f=[]
    for i,(r,z) in enumerate(prof):
        for k in range(seg):
            a=2*math.pi*k/seg; rr=r
            if reed and i in reed and k%2: rr=r*.985
            v.append((rr*math.cos(a),rr*math.sin(a),z))
    for i in range(len(prof)-1):
        for k in range(seg): a=i*seg+k; b=i*seg+(k+1)%seg; f.append((a,b,b+seg,a+seg))
    return mesh(name,v,f)
def coin(r=1,h=.16,seg=120):
    e=h/2; d=h*.16
    p=[(.001,-e+d),(r*.83,-e+d),(r*.865,-e+d*.4),(r*.885,-e),(r*.955,-e),(r*.985,-e+h*.05),(r,-e+h*.14),(r,e-h*.14),(r*.985,e-h*.05),(r*.955,e),(r*.885,e),(r*.865,e-d*.4),(r*.83,e-d),(.001,e-d)]
    m=lathe("coin",p,seg,(6,7)); 
    return m
def jpath():
    t=open(D+"/../../src/iconos.svg").read(); d=re.search(r'id="i-vault".*? d="([^"]+)"',t).group(1)
    tok=re.findall(r"[MQLHVZ]|-?[\d.]+",d); i=0; pts=[]; cur=(0,0); cmd=""
    while i<len(tok):
        if tok[i].isalpha(): cmd=tok[i]; i+=1
        if cmd=="Z": break
        if cmd in "ML": cur=(float(tok[i]),float(tok[i+1])); i+=2; pts.append(cur)
        elif cmd=="H": cur=(float(tok[i]),cur[1]); i+=1; pts.append(cur)
        elif cmd=="V": cur=(cur[0],float(tok[i])); i+=1; pts.append(cur)
        elif cmd=="Q":
            c=(float(tok[i]),float(tok[i+1])); e=(float(tok[i+2]),float(tok[i+3])); i+=4
            for k in range(1,9): u=k/8; pts.append(((1-u)**2*cur[0]+2*u*(1-u)*c[0]+u*u*e[0],(1-u)**2*cur[1]+2*u*(1-u)*c[1]+u*u*e[1]))
            cur=e
    return pts
def logo(size,ext,bev=0.0):   # J•• centrado, en el plano XY
    c=bpy.data.curves.new("J","CURVE"); c.dimensions="2D"; c.fill_mode="BOTH"; c.extrude=ext; c.bevel_depth=bev; c.bevel_resolution=2
    P=[jpath()]+[[(cx+60*math.cos(2*math.pi*k/40),150+60*math.sin(2*math.pi*k/40)) for k in range(40)] for cx in (468,618)]
    s=size/680
    for p in P:
        sp=c.splines.new("POLY"); sp.points.add(len(p)-1); sp.use_cyclic_u=True
        for q,(x,y) in zip(sp.points,p): q.co=((x-342)*s,(y-321)*s,0,1)
    return c
def render(n):
    s=bpy.context.scene; s.render.filepath=D+"/"+n+".png"; bpy.ops.render.render(write_still=True); print("listo",n)

def sin_cristal(luces,cristal):   # esas luces no se reflejan en el cristal
    c=bpy.data.collections.new("sin"); bpy.context.scene.collection.children.link(c)
    for o in bpy.context.scene.objects:
        if o.type in("MESH","CURVE") and o is not cristal: c.objects.link(o)
    for l in luces: l.light_linking.receiver_collection=c

def solo_cristal(luces,cristal):
    c=bpy.data.collections.new("solo"); bpy.context.scene.collection.children.link(c); c.objects.link(cristal)
    for l in luces: l.light_linking.receiver_collection=c
