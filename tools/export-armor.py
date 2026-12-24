"""Eksportuje wyłącznie pancerze o potwierdzonych nazwach z lokalnych plików BLEND."""
import bpy, re, json, sys
from pathlib import Path
src=Path(bpy.data.filepath).stem
configs={
 'warrior':('warrior','warrior_face', ['nahan','giryung','jaho','saja','jain','moryong','cheongrin','geumrin','yongsin','4_1'],11200),
 'assasin':('assassin','assassin_face',['tanma','geukseom','dahong','biyeong','yeongrin','jeoksal','yonga','salpung','bihyeon','4_1'],11400),
 'sura':('sura','sura_face',['jinhon','mageuk','biun','saryeong','eumyang','heukbi','unra','gwimyeon','maryeong','4_1'],11600),
 'shaman':('shaman','shaman_face',['cheongnang','nabong','bihong','miyeom','seocheon','ilseon','cheonryun','amyo','bongsin','4_1'],11800)
}
family,gender=src.split('_')
prefix,face,forms,start=configs[family]
hair='hair_1_2' if src=='assasin_female' else 'hair_1_1'
base=lambda n: re.sub(r'\.\d{3}$','',n).lower()
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
others=[o for o in scene.objects if o.type=='MESH' and (base(o.name)==hair or o.name.lower()==face)]
if not any(o.name.lower()==face for o in others): raise RuntimeError('Brak twarzy '+src)
rig.animation_data_create()
for track in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(track)
idle=bpy.data.actions.get('general wait')
rig.animation_data.action=idle
if idle and hasattr(idle,'slots') and len(idle.slots): rig.animation_data.action_slot=idle.slots[0]
scene.frame_set(1)
out=Path.cwd()/'assets'/'armor-characters'; out.mkdir(parents=True,exist_ok=True)
report={}
for index,form in enumerate(forms):
 body=prefix+'_'+form
 garments=[o for o in scene.objects if o.type=='MESH' and base(o.name) in (body, body+'_cloak')]
 number=str(start+index*10)
 if not garments:
  report[number]=None
  continue
 bpy.ops.object.select_all(action='DESELECT')
 for o in [rig,*garments,*others]:
  o.hide_viewport=False
  o.hide_render=False
  o.hide_set(False)
  o.select_set(True)
 bpy.context.view_layer.objects.active=rig
 target=out/(number+'-'+gender+'.glb')
 bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
  export_animations=True,export_animation_mode='ACTIVE_ACTIONS',export_skins=True,export_image_format='AUTO')
 report[number]={'file':target.name,'source':body}
Path('tools/armor-reports/'+src+'-exports.json').write_text(json.dumps(report),encoding='utf-8')
print('ARMOR_DONE='+src+':'+str(sum(v is not None for v in report.values())))
