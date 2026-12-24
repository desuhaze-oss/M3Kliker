"""Blender: wypisuje części wybranej siatki pancerza."""
import bpy
import re
import sys
from mathutils import Vector

name = sys.argv[sys.argv.index("--")+1].lower().replace("-", "_")
for obj in bpy.context.scene.objects:
    base = re.sub(r"\.\d{3}$", "", obj.name).lower().replace("-", "_")
    if obj.type != "MESH" or base != name:
        continue
    corners = [obj.matrix_world @ Vector(v) for v in obj.bound_box]
    bounds = [(round(min(v[i] for v in corners),2),round(max(v[i] for v in corners),2)) for i in range(3)]
    print("ARMOR_PART",obj.name,len(obj.data.vertices),bounds,[m.name if m else None for m in obj.data.materials])
