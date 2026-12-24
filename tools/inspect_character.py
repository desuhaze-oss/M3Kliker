import bpy, json, re
rows = []
for obj in bpy.context.scene.objects:
    if obj.type != 'MESH':
        continue
    base = re.sub(r'\.\d{3}$', '', obj.name)
    if not any(x in base.lower() for x in ('novice', 'face', 'hair', 'body', 'base')):
        continue
    rows.append({
        'name': obj.name, 'base': base,
        'verts': len(obj.data.vertices),
        'hidden': bool(obj.hide_get() or obj.hide_render),
        'materials': [m.name if m else None for m in obj.data.materials],
        'skinned': any(m.type == 'ARMATURE' for m in obj.modifiers),
        'dimensions': [round(v, 3) for v in obj.dimensions]
    })
result = {
    'meshes': rows,
    'armatures': [o.name for o in bpy.context.scene.objects if o.type == 'ARMATURE'],
    'idle_actions': [a.name for a in bpy.data.actions if a.name.lower() in ('general wait','general wait_1','intro wait')],
    'packed_images': sum(bool(i.packed_file) for i in bpy.data.images)
}
print('CHARACTER_REPORT=' + json.dumps(result, ensure_ascii=True))
