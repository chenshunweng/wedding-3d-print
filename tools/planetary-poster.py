# From repository root, export the mesh before running Blender in an empty working directory:
# node -e 'let {parts,pose}=require("./planetary");require("fs").writeFileSync("mesh.json",JSON.stringify(parts.map(p=>[p.v,p.color,p.move(pose(9))])))'
# blender -b -P tools/planetary-poster.py && convert poster.png -quality 88 assets/planetary.webp
import bpy as b,json,math,os
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=48;s.cycles.use_denoising=False;s.render.film_transparent=True
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.render.threads_mode='FIXED'
s.render.threads=5
s.world=b.data.worlds.new('Studio');s.world.color=(.56,.62,.75)
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for p,w,size,c in [((-6,-6,9),1700,6,(1,.94,.86)),((2,4,7),2100,4,(.72,.84,1)),((6,-4,2),740,5,(.85,.92,1))]:
 b.ops.object.light_add(type='AREA',location=p)
 o=b.context.object;o.data.energy=w;o.data.shape='DISK';o.data.size=size;o.data.color=c;aim(o)
b.ops.object.camera_add(location=(-8,-14,9))
cam=s.camera=b.context.object;aim(cam);cam.data.type='ORTHO';cam.data.ortho_scale=18.0;cam.location.z+=.82
for v,color,(x,y,z,r) in json.load(open('mesh.json')):
 mesh=b.data.meshes.new('part')
 mesh.from_pydata([v[i:i+3] for i in range(0,len(v),3)],[],[(i,i+1,i+2) for i in range(0,len(v)//3,3)])
 o=b.data.objects.new('part',mesh);s.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler.z=r
 a=b.data.materials.new('finish');a.use_nodes=True
 pr=a.node_tree.nodes['Principled BSDF'];pr.inputs['Base Color'].default_value=(*[k**2 for k in color],1);pr.inputs['Metallic'].default_value=.73 if color[2]>.5 else .1;pr.inputs['Roughness'].default_value=.32;mesh.materials.append(a)
s.render.resolution_x=1080;s.render.resolution_y=900;s.render.filepath=os.path.abspath('poster.png');b.ops.render.render(write_still=True)
