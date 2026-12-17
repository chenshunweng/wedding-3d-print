import bpy as b,mathutils as m,os
from math import *
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=48
s.cycles.max_bounces=5
s.cycles.use_denoising=False
s.render.film_transparent=True
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.render.threads_mode='FIXED'
s.render.threads=5
s.world=b.data.worlds.new('Studio')
s.world.color=(.32,.37,.45)
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for p,w,size,c in [((-4,-5,7),1150,5,(1,.98,.93)),((2,4,5),1500,3.8,(.86,.94,1)),((5,-2,3),470,5,(.91,.96,1))]:
 b.ops.object.light_add(type='AREA',location=p)
 o=b.context.object;o.data.energy=w;o.data.shape='DISK';o.data.size=size;o.data.color=c;aim(o)
b.ops.object.camera_add(location=(5,-9,6))
cam=s.camera=b.context.object;aim(cam);cam.data.type='ORTHO'
def mat(rgb,metal=0):
 a=b.data.materials.new('finish');a.use_nodes=True
 n=a.node_tree.nodes;pr=n['Principled BSDF'];pr.inputs['Base Color'].default_value=(*rgb,1);pr.inputs['Metallic'].default_value=metal;pr.inputs['Roughness'].default_value=.31 if metal else .48
 if not metal:
  t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=165
  links=a.node_tree.links
  wave=n.new('ShaderNodeTexWave');wave.wave_type='BANDS';wave.bands_direction='Z';wave.inputs['Scale'].default_value=38;wave.inputs['Distortion'].default_value=.055
  geo=n.new('ShaderNodeNewGeometry');links.new(geo.outputs['Position'],wave.inputs['Vector'])
  grain=n.new('ShaderNodeBump');grain.inputs['Strength'].default_value=.13;grain.inputs['Distance'].default_value=.003
  links.new(t.outputs['Fac'],grain.inputs['Height'])
  layer=n.new('ShaderNodeBump');layer.inputs['Strength'].default_value=.15;layer.inputs['Distance'].default_value=.002
  links.new(grain.outputs['Normal'],layer.inputs['Normal']);links.new(wave.outputs['Color'],layer.inputs['Height']);links.new(layer.outputs['Normal'],pr.inputs['Normal'])
  pr.inputs['Specular IOR Level'].default_value=.37
  pr.inputs['Roughness'].default_value=.42 if rgb[0]>.6 else .49
 return a
D=mat((.037,.048,.062));A=mat((.97,.145,.012));W=mat((.64,.63,.54));M=mat((.43,.46,.5),.91);B=mat((.08,.22,.28));G=mat((.058,.075,.096))
def finish(a):
 o=b.context.object;o.data.materials.append(a);return o
def C(r,h,z=0,x=0,y=0,a=D,n=96,rot=(0,0,0)):
 b.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=(x,y,z),rotation=rot);return finish(a)
def R(x,y,z,l,w,h,a=D):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=finish(a);o.dimensions=(l,w,h);b.ops.object.transform_apply(location=False,rotation=False,scale=True);return o
def mod(o,k,**kw):
 q=o.modifiers.new(k,k)
 for key,v in kw.items():setattr(q,key,v)
 b.context.view_layer.objects.active=o;b.ops.object.modifier_apply(modifier=q.name)
 return o
def cut(o,t):
 mod(o,'BOOLEAN',operation='DIFFERENCE',object=t);b.data.objects.remove(t,do_unlink=True);return o
def bevel(o,r=.035):
 mod(o,'BEVEL',width=r,segments=4,use_clamp_overlap=False)
 for f in o.data.polygons:f.use_smooth=True
 mod(o,'WEIGHTED_NORMAL',keep_sharp=True);return o
def ring(r,i,h,z,a=D):return cut(C(r,h,z,a=a),C(i,h+1,z))
def render(name,scale,cz=0,hero=False):
 cam.location=(5,-9,6+cz);cam.data.ortho_scale=scale*(1.12 if name=='bracket' else (1.04 if name=='stand' else .91))
 s.render.resolution_x,s.render.resolution_y=(1080,810)
 if not os.getenv('ONLY') or name in os.getenv('ONLY').split(','):
  s.render.filepath=os.path.abspath(name+'.png');b.ops.render.render(write_still=True)
 for o in list(s.objects):
  if o.type=='MESH':b.data.objects.remove(o,do_unlink=True)
def points(n,r):
 for k in range(n):yield r*cos(2*pi*k/n),r*sin(2*pi*k/n)
if os.getenv('HERO'):
 for j,(r,h,z,a) in enumerate([(2,.32,.16,D),(1.54,.12,1.02,A),(1.6,.24,1.2,G)]):
  o=ring(r,.75,h,z,a)
  for x,y in points(6,1.22):
   cut(o,C(.1,4,1,x,y))
   if j==2:
    cut(o,C(.195,.22,1.335,x,y))
    bevel(cut(C(.16,.138,1.295,x,y,M),C(.084,.15,1.375,x,y,n=6)),.009)
  if not j:
   for x,y in points(6,1.78):cut(o,C(.115,1,0,x,y))
   bevel(ring(1.54,.75,.64,.64),.034)
   # through bores in raised boss
   boss=b.context.view_layer.objects.active
   for x,y in points(6,1.22):cut(boss,C(.085,3,1,x,y))
  if j==1:
   for d in [.88,1.43]:
    b.ops.mesh.primitive_torus_add(major_radius=d,minor_radius=.018,location=(0,0,1.08),major_segments=128);finish(A)
  bevel(o,.014 if j else .045)
  render('layer'+str(j),5.6,0,True)
else:
 bevel(R(0,0,.1,3,1.65,.2,B),.085)
 for y,h,w in [(.15,2.1,.18),(-.21,.36,.15)]:
  o=bevel(R(0,y+h*.104,.19+h/2,2.45,w,h,B),.055);o.rotation_euler.x=-.209
 o=bevel(R(0,.255,1.58,2.24,.056,2.66,W),.022);o.rotation_euler.x=-.209
 b.ops.object.text_add(location=(0,.246,1.85),rotation=(pi/2-.209,0,0));o=finish(D);o.data.body='07';o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=1.28;o.data.extrude=.004;b.ops.object.convert(target='MESH')
 render('stand',5.7,1.32)
 for i in [-1,1]:
  o=ring(1.24,.92,.93,0);cut(o,R(-i*1.52,0,0,3,4,2));bevel(o,.035)
  for j in [-1,1]:
   bevel(cut(R(i*.25,j*1.38,0,.45,.6,.87),C(.11,2,0,0,j*1.43,rot=(0,pi/2,0))),.04)
   bevel(cut(C(.18,.16,0,.555,j*1.43,M,rot=(0,pi/2,0)),C(.095,.18,0,.65,j*1.43,n=6,rot=(0,pi/2,0))),.012)
   C(.09,1,0,0,j*1.43,M,rot=(0,pi/2,0))
  for z in [-.27,-.09,.09,.27]:
   bevel(cut(ring(.93,.88,.09,z,G),R(-i*1.53,0,z,3,4,2)),.012)
 bevel(cut(R(1.3,0,0,.44,.86,.88),C(.14,2,0,1.33)),.05)
 render('clamp',5)
 for j in [0,1]:
  o=R(0,0,0,3,2.4,.32)
  for x in [-.82,.82]:cut(o,C(.21,1,0,x,-.57))
  bevel(o,.067)
  if j:o.rotation_euler.x=-pi/2;o.location=(0,1.04,1.36)
 for x in [-1.32,1.32]:
  verts=[(x+d,y,z) for d in [-.12,.12] for y,z in [(-1,.11),(.93,.11),(.93,2.25)]]
  mesh=b.data.meshes.new('rib');mesh.from_pydata(verts,[],[(2,1,0),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)])
  o=b.data.objects.new('rib',mesh);s.collection.objects.link(o);mesh.materials.append(D);bevel(cut(o,C(.29,1,.75,x,.33,rot=(0,pi/2,0))),.036)
 render('bracket',5.6,1.22)
 o=bevel(R(0,0,0,3.4,2.35,1.3,G),.16);cut(o,bevel(R(0,0,.25,3.14,2.09,1.5),.09))
 for i in range(-4,5):cut(o,R(i*.22,-1.1,0,.105,.5,.61))
 l=bevel(R(0,0,1.32,3.4,2.35,.17,W),.079)
 for x in [-1.34,1.34]:
  for y in [-.8,.8]:
   p=ring(.174,.071,1.09,.04,G);p.location.x=x;p.location.y=y;bevel(p,.018);cut(l,C(.082,1,1.32,x,y))
 for i in range(-5,6):cut(l,R(i*.18,0,1.32,.09,1.2,.6))
 render('case',6,.35)
 bevel(C(1.52,.47),.12);bevel(C(1.45,.23,.33,a=A),.07)
 for i in range(6):bevel(ring(1.32-i*.19,1.21-i*.19,.095,.47,A),.033)
 bevel(C(.24,.09,.47,a=A),.03);render('foot',4.65,.15)
 bevel(ring(1.55,1.36,.91,0,W),.04);bevel(ring(.46,.19,1.08,0,W),.04)
 for x,y in points(13,.91):
  o=bevel(R(x,y,0,1.27,.086,.81,W),.03);o.rotation_euler=(.39,0,atan2(y,x)+.36)
 render('impeller',4.8)
