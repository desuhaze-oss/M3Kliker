"""Konwertuje dostępne obrazy pancerzy i oznacza brakujące zasoby."""
import json
import re
import struct
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
manifest_path = root / "assets/data/armor-shapes.json"
data = json.loads(manifest_path.read_text(encoding="utf-8"))
textures = root / "assets/textures/armor"
textures.mkdir(parents=True, exist_ok=True)
wanted = {s["target"] for c in data["characters"].values() for s in c["shapes"].values() if s["target"]}
for path in (root / "tools/armor-textures-staging").glob("*.bin"):
    target = textures / (path.stem + ".png")
    if not target.exists():
        try:
            with Image.open(path) as image:
                image.convert("RGBA").save(target)
        except (OSError, ValueError):
            print("Nieobsługiwany obraz:", path.name)

# Odczyt osadzonych tekstur z wyeksportowanych pancerzy GLB.
for path in (root / "assets/armor-characters").glob("*.glb"):
    raw = path.read_bytes()
    length = struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:20+length])
    binary = 20 + length + 8
    for image in doc.get("images", []):
        name = (image.get("name") or "").lower()
        if name not in wanted or "bufferView" not in image or image.get("mimeType") != "image/png":
            continue
        target = textures / (name + ".png")
        if not target.exists():
            view = doc["bufferViews"][image["bufferView"]]
            start = binary + view.get("byteOffset", 0)
            target.write_bytes(raw[start:start+view["byteLength"]])

for character in data["characters"].values():
    shapes = character["shapes"]
    for index in set(character["items"].values()):
        if index not in shapes:
            shapes[index] = {"file": "", "material": "", "source": None, "target": None,
                             "model": None, "variant": "shape:" + index}
    available = [(int(index), s) for index, s in shapes.items()
                 if s["file"] and (root / "assets/armor-characters" / s["file"]).is_file()]
    for index, shape in shapes.items():
        if not shape["file"] or not (root / "assets/armor-characters" / shape["file"]).is_file():
            if not available:
                continue
            _, closest = min(available, key=lambda pair: (
                not shape["model"] or pair[1]["model"] != shape["model"], abs(pair[0] - int(index))))
            shape.update(file=closest["file"], material=closest["material"], approximateMesh=True)
            shape.setdefault("variant", "shape:" + index)
        target = shape["target"]
        if target and (textures / (target + ".png")).is_file():
            shape["texture"] = target + ".png"
        else:
            shape["texture"] = None
        shape["approximate"] = bool(shape.get("approximateMesh") or
                                     (target != shape["material"] and not shape["texture"]))
manifest_path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("Tekstury PNG:", len(list(textures.glob("*.png"))))
