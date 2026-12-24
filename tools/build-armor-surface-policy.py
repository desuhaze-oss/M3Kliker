"""Zachowuje UV i atlas GLB, wyliczając ostrożne odcienie dla wariantów pancerzy."""
import io
import json
import struct
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

root = Path(__file__).resolve().parents[1]
manifest = root / "assets/data/armor-shapes.json"
data = json.loads(manifest.read_text(encoding="utf-8"))
cache = {}


def original_image(filename, material):
    key = (filename, material)
    if key in cache:
        return cache[key]
    raw = (root / "assets/armor-characters" / filename).read_bytes()
    size = struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:20+size])
    binary = 20 + size + 8
    result = None
    for mat in doc.get("materials", []):
        if (mat.get("name") or "").lower() != material.lower():
            continue
        ref = mat.get("pbrMetallicRoughness", {}).get("baseColorTexture")
        if not ref:
            break
        texture = doc["textures"][ref["index"]]
        image = doc["images"][texture["source"]]
        if "bufferView" in image:
            view = doc["bufferViews"][image["bufferView"]]
            start = binary + view.get("byteOffset", 0)
            with Image.open(io.BytesIO(raw[start:start+view["byteLength"]])) as im:
                result = im.convert("RGB").resize((128,128))
        break
    cache[key] = result
    return result


def mean_color(image):
    # Pomija czarne tło atlasu oraz białe marginesy.
    gray = image.convert("L")
    mask = gray.point(lambda x: 255 if 20 < x < 240 else 0)
    if not mask.getbbox():
        return ImageStat.Stat(image).mean
    return ImageStat.Stat(image, mask).mean


def linear(x):
    x /= 255
    return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4


counts = {"embedded":0, "tint":0, "missing":0}
for character in data["characters"].values():
    for shape in character["shapes"].values():
        if not shape.get("file") or not shape.get("material"):
            continue
        base = original_image(shape["file"], shape["material"])
        policy = {"mode":"embedded", "color":[1,1,1]}
        if base is None:
            policy["mode"] = "missing"
        elif shape.get("texture"):
            path = root / "assets/textures/armor" / shape["texture"]
            if path.is_file():
                with Image.open(path) as im:
                    target = im.convert("RGB").resize((128,128))
                diff = sum(ImageStat.Stat(ImageChops.difference(base,target)).mean) / 3
                if diff > 3:
                    a, b = mean_color(base), mean_color(target)
                    color = [max(.72,min(1.38,(linear(y)+.025)/(linear(x)+.025)))
                             for x,y in zip(a,b)]
                    policy = {"mode":"tint", "color":[round(x,4) for x in color]}
        shape["surface"] = policy
        counts[policy["mode"]] += 1
manifest.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
print("Polityki materiałów:", counts)
