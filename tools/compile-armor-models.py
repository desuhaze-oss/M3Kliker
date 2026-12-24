"""Indeksuje gotowe postacie GLB oraz tworzy listę brakujących modeli."""
from pathlib import Path
import json, csv, struct, re
root=Path.cwd()
assets=root/'assets/armor-characters'
s=(root/'src/icon-catalog.js').read_text(encoding='utf-8-sig')
catalog=json.loads(s.split('const IconCatalog = ')[1].split(';\n')[0])
armor=[i for i in catalog if i['slot']=='body' and i['classId']]
valid={i['number'] for i in armor}
files={}
sources={}
for report in (root/'tools/armor-reports').glob('*-exports.json'):
    for entry in json.loads(report.read_text(encoding='utf-8-sig')).values():
        if entry: sources[entry['file']]=entry['source']
for path in assets.glob('*.glb'):
    match=re.fullmatch(r'(\d+)-(male|female)\.glb',path.name)
    if not match or match[1] not in valid: continue
    data=path.read_bytes()
    if data[:4]!=b'glTF': raise ValueError('Niepoprawny GLB: '+path.name)
    n=struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:20+n])
    if not doc.get('skins') or not doc.get('images') or not doc.get('animations'):
        raise ValueError('Brak szkieletu, tekstur lub animacji: '+path.name)
    files[path.stem]=path.name
dest=root/'src/armor-model-files.js'
sources={f:sources[f] for f in files.values() if f in sources}
dest.write_text('/* Indeks wygenerowany przez tools/compile-armor-models.py. */\nconst ArmorModelFiles = '+json.dumps(files,sort_keys=True)+';\nconst ArmorModelSources = '+json.dumps(sources,sort_keys=True)+';\nif (typeof module !== "undefined" && module.exports) module.exports = ArmorModelFiles;\n',encoding='utf-8')
docs=root/'docs'; docs.mkdir(exist_ok=True)
classes={'warrior':'Wojownik','assassin':'Ninja','knight':'Drakan','mystic':'Mag'}
with (docs/'armor-models-needed.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f,delimiter=';')
    w.writerow(['ID','Nazwa','Poziom','Klasa','Plec','Stan','Plik GLB'])
    for item in armor:
        for gender in ('male','female'):
            model=files.get(item['number']+'-'+gender,'')
            w.writerow([item['number'],item['name'],item['level'],classes[item['classId']],
                        'Mężczyzna' if gender=='male' else 'Kobieta','Gotowy' if model else 'Potrzebny',model])
print('Gotowe modele:',len(files))
