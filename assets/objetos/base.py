from obj import *
D=os.path.dirname(os.path.abspath(__file__)); PX=D+"/Plex600_2.ttf"; X=(math.pi/2,0,0); S=int(sys.argv[1]); Q=sys.argv[2]
PET="0F5560"; PETO="093A42"; PETC="4F9AA0"; LAT="DDAA45"; MAR="F2ECDF"; ACE="C4C9CC"
def mundo(k=.46):
    n=bpy.context.scene.world.node_tree; bg=n.nodes["Background"]; tc=n.nodes.new("ShaderNodeTexCoord"); sp=n.nodes.new("ShaderNodeSeparateXYZ"); mr=n.nodes.new("ShaderNodeMapRange"); cr=n.nodes.new("ShaderNodeValToRGB")
    mr.inputs[1].default_value=-1; mr.inputs[2].default_value=1; n.links.new(tc.outputs["Generated"],sp.inputs[0]); n.links.new(sp.outputs[2],mr.inputs[0]); n.links.new(mr.outputs[0],cr.inputs[0]); n.links.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=k
    e=cr.color_ramp.elements; e[0].position=.0; e[0].color=(.20,.19,.17,1); e[1].position=1; e[1].color=(1,1,1,1)
    for p,c in((.46,(.34,.32,.29,1)),(.56,(.95,.92,.86,1)),(.72,(.86,.86,.86,1))): q=e.new(p); q.color=c
def nueva(w,h,suelo=True,mk=.46):
    sc=reset(w,h,S); mundo(mk); sc.cycles.use_adaptive_sampling=True
    if suelo:
        g=pon(caja(60,60,.02,0),(0,0,-.011)); g.is_shadow_catcher=True; g.name="suelo"
    return sc
def luz(z=.7,k=1,s=1): 
    area((-4.5*s,-4.2*s,7.5*s),(0,0,z),3.6*s,3.6*s,780*k*s*s,(1,.96,.9)); area((6*s,-1.5*s,3.4*s),(0,0,z),1.4*s,5*s,330*k*s*s,(.9,.97,1)); area((-1*s,-10*s,3*s),(0,0,z),7*s,2.5*s,150*k*s*s); area((0,6.5*s,7.5*s),(0,0,z),9*s,5*s,520*k*s*s)
def esm(h=PET,r=.3,c=.8): return mat("esmalte"+h,lin(h),0,r,Coat_Weight=c,Coat_Roughness=.07)
def lat(h=LAT,r=.26,e=.05): return mat("laton"+h,lin(h),1,r,Emission_Color=lin(h),Emission_Strength=e)
def cuero(h=PET,esc=26,f=.35):
    m=mat("cuero",lin(h),0,.55,Coat_Weight=.12,Coat_Roughness=.4); t=m.node_tree; b=t.nodes["Principled BSDF"]
    tc=t.nodes.new("ShaderNodeTexCoord"); v=t.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value=esc; no=t.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value=esc*.35; no.inputs["Detail"].default_value=6
    mx=t.nodes.new("ShaderNodeMath"); mx.operation="ADD"; bu=t.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value=f; bu.inputs["Distance"].default_value=.02
    t.links.new(tc.outputs["Object"],v.inputs["Vector"]); t.links.new(tc.outputs["Object"],no.inputs["Vector"]); t.links.new(v.outputs["Distance"],mx.inputs[0]); t.links.new(no.outputs["Fac"],mx.inputs[1]); t.links.new(mx.outputs[0],bu.inputs["Height"]); t.links.new(bu.outputs["Normal"],b.inputs["Normal"]); return m
def jota(size,ext,mt,loc,rot=X,par=None,bev=.004):
    L=logo(size,ext,bev); L.materials.append(mt); l=bpy.data.objects.new("J",L); bpy.context.collection.objects.link(l); l.location=loc; l.rotation_euler=rot
    if par: l.parent=par
    return l
def vacio(loc=(0,0,0),rot=(0,0,0),par=None):
    e=bpy.data.objects.new("e",None); bpy.context.collection.objects.link(e); e.location=loc; e.rotation_euler=rot
    if par: e.parent=par
    return e
def camara(dirv=(.34,-1,.42),lens=105,to=None,marg=1.05,solo=None):   # encuadra lo que hay (menos el suelo)
    c=cam((0,0,0),dirv,lens=lens); d=Vector(dirv).normalized(); c.rotation_euler=(-d).to_track_quat("-Z","Y").to_euler(); bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get(); P=[]
    for o in bpy.context.scene.objects:
        if o.type in("MESH","CURVE","FONT") and o.name!="suelo" and (solo is None or o in solo): P+=[o.matrix_world@Vector(q) for q in o.evaluated_get(dg).bound_box]
    ce=sum(P,Vector())/len(P); P=[ce+(p-ce)*marg for p in P]; loc,_=c.camera_fit_coords(dg,[v for p in P for v in p]); c.location=loc; return c
def billete(par,loc,rot=(0,0,0),W=2.2,H=1.05,num="50",gr=.02,tono=0):   # marfil con dibujo petróleo
    n=vacio(loc,rot,par); a=mat("bi",lin(["DCE8E0","CFDFD8","E6EEE6"][tono%3]),0,.62); b=mat("tinta",lin("2F7F85"),0,.6); c=mat("tinta2",lin("8DBBB8"),0,.6)
    pon(caja(W,H,gr,.004,1),mt=a,par=n); z=gr/2+.001
    pon(caja(W*.93,H*.86,.003,0),(0,0,z),mt=c,par=n); pon(caja(W*.9,H*.8,.004,0),(0,0,z),mt=a,par=n); pon(cil(H*.27,.004,.001),(0,0,z),mt=b,par=n)
    texto(num,H*.24,.002,PX,b,(-W*.33,H*.22,z+.004),par=n); texto(num,H*.24,.002,PX,b,(W*.33,-H*.22,z+.004),par=n); texto("€",H*.34,.002,PX,a,(0,0,z+.006),par=n); return n
def fin(n): render(n)
