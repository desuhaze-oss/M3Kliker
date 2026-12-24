from pathlib import Path
import subprocess, json, time
root = Path(r'C:\metin2 serwer\metin2 postacie z animacjami')
blender = r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
out = Path('tools/reports')
out.mkdir(exist_ok=True)
for path in sorted(root.glob('*/*.blend')):
    print('Inspecting', path.stem, flush=True)
    proc = subprocess.run([blender,'-b',str(path),'-P','tools/inspect_character.py'], capture_output=True, text=True, encoding='utf-8', errors='replace')
    marker = next((line.split('CHARACTER_REPORT=',1)[1] for line in proc.stdout.splitlines() if 'CHARACTER_REPORT=' in line),None)
    if not marker:
        print('FAILED',path.stem,proc.stderr[-1500:], flush=True)
        continue
    data = json.loads(marker)
    (out / (path.stem + '.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
    print('DONE',path.stem,'candidates',len(data['meshes']),'idle',data['idle_actions'],flush=True)
