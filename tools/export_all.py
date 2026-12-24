from pathlib import Path
import subprocess, json, struct
root = Path(r'C:\metin2 serwer\metin2 postacie z animacjami')
blender = r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
targets = ['assasin_male','assasin_female','sura_male','sura_female','shaman_male','shaman_female','warrior_female']
logs = Path('tools/export-logs')
logs.mkdir(exist_ok=True)
failed = []
for name in targets:
    path = root / name / (name + '.blend')
    print('Exporting',name,flush=True)
    proc = subprocess.run([blender,'-b',str(path),'-P','tools/export_character.py'],capture_output=True,text=True,encoding='utf-8',errors='replace')
    (logs / (name + '.log')).write_text(proc.stdout + '\n' + proc.stderr,encoding='utf-8')
    if 'EXPORTED_CHARACTER=' not in proc.stdout:
        failed.append(name)
        print('FAILED',name,flush=True)
    else:
        print('DONE',name,flush=True)
print('Failures:',failed,flush=True)
