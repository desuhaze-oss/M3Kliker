import bpy,json,sys,re
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1])
prefix=Path(bpy.data.filepath).stem.split('_')[0]
prefix={'assasin':'assassin'}.get(prefix,prefix)
rows=[]
for o in bpy.context.scene.objects:
    if o.type!='MESH' or not o.name.lower().startswith(prefix+'_') or len(o.data.vertices)<500 or not any(m.type=='ARMATURE' for m in o.modifiers):
        continue
    groups={g.index for g in o.vertex_groups if any(s in g.name.lower() for s in ('spine','pelvis'))}
    count=sum(any(g.group in groups and g.weight>0.1 for g in v.groups) for v in o.data.vertices)
    if count < len(o.data.vertices)*0.25: continue
    rows.append({'name':o.name,'vertices':len(o.data.vertices),'materials':[m.name if m else None for m in o.data.materials]})
out.write_text(json.dumps(rows,ensure_ascii=False),encoding='utf-8')
