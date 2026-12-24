"""Raport siatek i UV pancerzy oraz zasobów wskazanych przez MSM."""
import argparse
import json
import struct
from collections import Counter
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--pack", type=Path, required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "assets/data/armor-shapes.json").read_text(encoding="utf-8"))
shapes = [s for c in manifest["characters"].values() for s in c["shapes"].values()]
names = {s[k] for s in shapes for k in ("source", "target", "model") if s.get(k)}
folders = {}
matches = []
for folder in args.pack.iterdir():
    if not folder.is_dir():
        continue
    counts = Counter()
    for path in folder.rglob("*"):
        if not path.is_file():
            continue
        ext = path.suffix.lower()
        counts[ext] += 1
        if ext in {".gr2", ".dds", ".tga", ".png"} and path.stem.lower().replace("-", "_") in names:
            matches.append(str(path.relative_to(args.pack)))
    folders[folder.name] = dict(counts)

models = {}
for filename in sorted({s["file"] for s in shapes if s.get("file")}):
    path = root / "assets/armor-characters" / filename
    data = path.read_bytes()
    if data[:4] != b"glTF":
        continue
    size = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20+size])
    meshes = []
    for mesh in doc.get("meshes", []):
        primitives = []
        for primitive in mesh.get("primitives", []):
            material = primitive.get("material")
            uv = primitive.get("attributes", {}).get("TEXCOORD_0")
            accessor = doc["accessors"][uv] if uv is not None else {}
            primitives.append({
                "material": doc["materials"][material].get("name") if material is not None else None,
                "uv0": uv is not None, "uvMin": accessor.get("min"), "uvMax": accessor.get("max")
            })
        meshes.append({"name": mesh.get("name"), "primitives": primitives})
    models[filename] = {"meshes": meshes, "jointCount": sum(len(s.get("joints", [])) for s in doc.get("skins", []))}

report = {"folders": folders, "armorAssetMatches": matches, "models": models}
out = root / "tools/armor-reports/uv-audit.json"
out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
print("Foldery:", len(folders), "zasoby pancerzy:", len(matches), "modele:", len(models), "raport:", out)
