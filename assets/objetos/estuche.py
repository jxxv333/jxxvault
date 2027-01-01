# El estuche de Oro y Plata, visto desde arriba: abierto (cuadrado: la app lo estira por el medio, con border-image) y cerrado.
from base import *
def rr(w,h,r,k=12):
    P=[]
    for cx,cy,a in((w/2-r,-h/2+r,270),(w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180)): P+=[(cx+r*math.cos(math.radians(a+90*i/k)),cy+r*math.sin(math.radians(a+90*i/k))) for i in range(k+1)]
    return P
def chapa(Ps,ext,bev,mt,z=0):
    cv=bpy.data.curves.new("b","CURVE"); cv.dimensions="2D"; cv.fill_mode="BOTH"; cv.extrude=ext; cv.bevel_depth=bev; cv.bevel_resolution=5
    for P in Ps:
        sp=cv.splines.new("POLY"); sp.points.add(len(P)-1); sp.use_cyclic_u=True
        for s,(x,y) in zip(sp.points,P): s.co=(x,y,0,1)
    cv.materials.append(mt); o=bpy.data.objects.new("b",cv); bpy.context.collection.objects.link(o); o.location=(0,0,z); return o
def tercio(h=PETO):
    m=mat("terciopelo",lin(h),0,1,Sheen_Weight=.55,Sheen_Roughness=.35,Sheen_Tint=lin("6FB0B4")); t=m.node_tree; b=t.nodes["Principled BSDF"]; tc=t.nodes.new("ShaderNodeTexCoord"); no=t.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value=55; no.inputs["Detail"].default_value=5
    bu=t.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value=.28; bu.inputs["Distance"].default_value=.012; t.links.new(tc.outputs["Object"],no.inputs["Vector"]); t.links.new(no.outputs["Fac"],bu.inputs["Height"]); t.links.new(bu.outputs["Normal"],b.inputs["Normal"]); return m
def esquinas(W,H,R,mt,z,l=.56,a=.30):   # cantoneras de latón
    for sx,sy in((1,1),(-1,1),(-1,-1),(1,-1)):
        cx,cy=W/2-R,H/2-R; A=[(cx+(R+.018)*math.cos(math.radians(90*i/12)),cy+(R+.018)*math.sin(math.radians(90*i/12))) for i in range(13)]
        P=[(W/2+.018,H/2-l)]+A+[(W/2-l,H/2+.018),(W/2-l,H/2-a*.52),(W/2-a*1.05,H/2-a*.60),(W/2-a*.60,H/2-a*1.05),(W/2-a*.52,H/2-l)]
        P=[(sx*x,sy*y) for x,y in P]; P=P if sx*sy>0 else P[::-1]; chapa([P],.012,.016,mt,z)
        x,y=sx*(W/2-.155),sy*(H/2-.155); pon(bola(.026,20),(x,y,z+.026),mt=mt)
def luces(): area((-5,6,8),(0,0,0),3.4,3.4,900,(1,.96,.9)); area((6,2,5),(0,0,0),1.6,6,260,(.9,.97,1)); area((0,-7,6),(0,0,0),8,2.5,160)
nueva(800 if Q=="abierto" else 880,800 if Q=="abierto" else 620,False); luces(); L=lat("F3C767",.30,.10); cu=cuero(PET,15,.5)
if Q=="abierto":
    W=4.4; g=.235
    chapa([rr(W,W,.30),rr(W-2*g,W-2*g,.16)[::-1]],.20,.045,cu,0); chapa([rr(W-2*g+.03,W-2*g+.03,.17),rr(W-2*g-.05,W-2*g-.05,.13)[::-1]],.02,.012,L,.19)
    pon(caja(W-.3,W-.3,.02,0),(0,0,-.16),mt=tercio()); esquinas(W,W,.30,L,.235)
    cam((0,0,20),(0,0,0),ortho=4.6)
if Q=="cerrado":
    W,H=4.4,3.0
    chapa([rr(W,H,.30)],.16,.05,cu,0); chapa([rr(W-.86,H-.86,.16),rr(W-.92,H-.92,.14)[::-1]],.004,.008,L,.212); esquinas(W,H,.30,L,.20)
    jota(.95,.012,L,(0,.10,.215),(0,0,0),None,.010)
    pon(caja(.52,.30,.05,.03,4),(0,-H/2+.06,.19),mt=L); pon(cil(.062,.03,.01,40),(0,-H/2+.05,.21),mt=lat("B98A34",.3,.03))
    cam((0,0,20),(0,0,0),ortho=4.6)
fin("e_"+Q)
