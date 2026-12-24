"""Eksport bazowej postaci z pliku BLEND. Źródło pozostaje bez zmian."""
import bpy, re
from pathlib import Path

source = Path(bpy.data.filepath).stem
mapping = {
    'assasin_male': ('ninja_male', 'assassin_novice_red', 'assassin_face', 'hair_1_1'),
    'assasin_female': ('ninja_female', 'assassin_novice_red', 'assassin_face', 'hair_1_2'),
    'warrior_male': ('warrior_male', 'warrior_novice_red', 'warrior_face', 'hair_1_1'),
    'warrior_female': ('warrior_female', 'warrior_novice_red', 'warrior_face', 'hair_1_1'),
    'sura_male': ('drakan_male', 'sura_novice_black', 'sura_face', 'hair_1_1'),
    'sura_female': ('drakan_female', 'sura_novice_red', 'sura_face', 'hair_1_1'),
    'shaman_male': ('mag_male', 'shaman_novice_red', 'shaman_face', 'hair_1_1'),
    'shaman_female': ('mag_female', 'shaman_novice_red', 'shaman_face', 'hair_1_1'),
}
target, clothing, face, hair = mapping[source]
def base_name(name):
    return re.sub(r'\.\d{3}$', '', name)

# Kopie twarzy o nazwach z sufiksem należą do innych kostiumów.
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH' and
          (base_name(o.name) in (clothing, hair) or o.name == face)]
for required in (clothing, face, hair):
    if not any(base_name(o.name) == required for o in meshes):
        raise RuntimeError('Brak elementu: ' + required)
rigs = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
if len(rigs) != 1:
    raise RuntimeError('Oczekiwano jednego szkieletu')
rig = rigs[0]
idle = bpy.data.actions.get('general wait')
if not idle:
    raise RuntimeError('Brak animacji bezczynności')
rig.animation_data_create()
for track in list(rig.animation_data.nla_tracks):
    rig.animation_data.nla_tracks.remove(track)
rig.animation_data.action = idle
if hasattr(idle, 'slots') and len(idle.slots):
    rig.animation_data.action_slot = idle.slots[0]
bpy.context.scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
for obj in [rig, *meshes]:
    obj.hide_viewport = False
    obj.hide_render = False
    obj.hide_set(False)
    obj.select_set(True)
bpy.context.view_layer.objects.active = rig
destination = Path.cwd() / 'assets' / 'models' / (target + '.glb')
bpy.ops.export_scene.gltf(
    filepath=str(destination), export_format='GLB', use_selection=True,
    export_animations=True, export_animation_mode='ACTIVE_ACTIONS',
    export_skins=True, export_image_format='AUTO'
)
print('EXPORTED_CHARACTER=' + str(destination))
