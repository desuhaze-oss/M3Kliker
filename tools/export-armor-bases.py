"""Blender: eksport brakujących siatek pancerzy i dostępnych tekstur."""
import bpy
import json
import re
import sys
from pathlib import Path, PureWindowsPath

project = Path(sys.argv[sys.argv.index("--") + 1])
plan = json.loads((project / "tools/armor-build-plan.json").read_text(encoding="utf-8"))
family, sex = Path(bpy.data.filepath).stem.split("_")
key = {"assasin":"ninja", "sura":"drakan", "shaman":"mag"}.get(family, family) + "_" + sex
entry = plan["characters"].get(key, {"bases": {}})
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
prefix = {"assasin":"assassin", "sura":"sura", "shaman":"shaman"}.get(family, family)
hair = "hair_1_2" if key == "ninja_female" else "hair_1_1"
other = [o for o in bpy.context.scene.objects if o.type == "MESH" and
         o.name.lower() in (prefix + "_face", hair)]
rig.animation_data_create()
for track in list(rig.animation_data.nla_tracks):
    rig.animation_data.nla_tracks.remove(track)
idle = bpy.data.actions.get("general wait")
rig.animation_data.action = idle
if idle and hasattr(rig.animation_data, "action_slot") and len(idle.slots):
    rig.animation_data.action_slot = idle.slots[0]
bpy.context.scene.frame_set(1)
out = project / "assets/armor-characters"
def canonical(name):
    return re.sub(r"\.\d{3}$", "", name).lower().replace("-", "_")

for base, data in entry["bases"].items():
    body = bpy.data.objects.get(data["object"])
    if not body:
        raise RuntimeError("Brak siatki " + data["object"])
    # Blender dzieli pancerz na wiele obiektów o nazwach .001, .002 itd.
    # Części nóg i tułowia należą do tego samego pancerza.
    parts = [o for o in bpy.context.scene.objects if o.type == "MESH"
             and canonical(o.name) in (canonical(body.name), canonical(base) + "_cloak")]
    if not parts:
        raise RuntimeError("Brak części pancerza " + base)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in [rig, *parts, *other]:
        obj.hide_viewport = False
        obj.hide_render = False
        obj.hide_set(False)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(out / data["file"]), export_format="GLB",
        use_selection=True, export_animations=True, export_animation_mode="ACTIVE_ACTIONS",
        export_skins=True, export_image_format="AUTO")

# Tekstury bywają spakowane w BLEND lub dostępne pod ścieżką obrazu.
staging = project / "tools/armor-textures-staging"
staging.mkdir(exist_ok=True)
wanted = set(plan["textures"])
for image in bpy.data.images:
    name = re.sub(r"\.\d{3}$", "", PureWindowsPath(image.name).stem).lower()
    if name not in wanted:
        continue
    target = staging / (name + ".bin")
    if target.exists():
        continue
    if image.packed_file:
        target.write_bytes(image.packed_file.data)
    else:
        path = Path(bpy.path.abspath(image.filepath))
        if path.is_file():
            target.write_bytes(path.read_bytes())
print("ARMOR_BASES_DONE", key, len(entry["bases"]))
