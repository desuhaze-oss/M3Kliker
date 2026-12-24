"""Blender: sprawdza wyłącznie nazwy siatek pancerzy wskazane przez MSM."""
import bpy
import json
import re
import sys
from pathlib import Path

project = Path(sys.argv[sys.argv.index("--") + 1])
manifest = json.loads((project / "assets/data/armor-shapes.json").read_text(encoding="utf-8"))
family, sex = Path(bpy.data.filepath).stem.split("_")
family = {"assasin": "ninja", "sura": "drakan", "shaman": "mag"}.get(family, family)
key = family + "_" + sex
shapes = manifest["characters"][key]["shapes"]
wanted = {s[field] for s in shapes.values() for field in ("source", "model") if s[field]}
objects = {}
for obj in bpy.context.scene.objects:
    if obj.type != "MESH":
        continue
    name = re.sub(r"\.\d{3}$", "", obj.name).lower()
    if name in wanted and (name not in objects or obj.name.lower() == name):
        objects[name] = obj.name
out = project / "tools/armor-reports" / (key + "-available.json")
out.write_text(json.dumps(objects, ensure_ascii=False), encoding="utf-8")
