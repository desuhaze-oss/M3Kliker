"""Mierzy próbkowanie tekstury przez UV0 pancerza w pliku GLB."""
import argparse
import json
import struct
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("model", help="Nazwa pliku GLB z assets/armor-characters")
parser.add_argument("material", help="Nazwa materiału pancerza")
parser.add_argument("texture", help="Nazwa PNG z assets/textures/armor")
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
data = (root / "assets/armor-characters" / args.model).read_bytes()
length = struct.unpack_from("<I", data, 12)[0]
doc = json.loads(data[20:20+length])
binary = 20 + length + 8
image = Image.open(root / "assets/textures/armor" / args.texture).convert("RGBA")


def accessor(index):
    a = doc["accessors"][index]
    view = doc["bufferViews"][a["bufferView"]]
    code = {5121:"B", 5123:"H", 5125:"I", 5126:"f"}[a["componentType"]]
    size = {"SCALAR":1, "VEC2":2, "VEC3":3, "VEC4":4}[a["type"]]
    fmt = "<" + code * size
    stride = view.get("byteStride", struct.calcsize(fmt))
    start = binary + view.get("byteOffset", 0) + a.get("byteOffset", 0)
    return [struct.unpack_from(fmt, data, start + i*stride) for i in range(a["count"])]


stats = [{"samples":0, "black":0, "white":0, "alphaZero":0} for _ in range(2)]
for mesh in doc.get("meshes", []):
    for p in mesh["primitives"]:
        mat = doc["materials"][p["material"]].get("name", "") if "material" in p else ""
        if mat.lower() != args.material.lower() or "TEXCOORD_0" not in p["attributes"]:
            continue
        uv = accessor(p["attributes"]["TEXCOORD_0"])
        indices = [i[0] for i in accessor(p["indices"])] if "indices" in p else list(range(len(uv)))
        for i in range(0, len(indices)-2, 3):
            tri = [uv[k] for k in indices[i:i+3]]
            for weights in ((1/3,1/3,1/3), (.6,.2,.2), (.2,.6,.2), (.2,.2,.6)):
                u, v = (sum(tri[j][axis]*weights[j] for j in range(3)) % 1 for axis in (0,1))
                for flip, stat in enumerate(stats):
                    x = int(u*image.width) % image.width
                    y = int((1-v if flip else v)*image.height) % image.height
                    r,g,b,a = image.getpixel((x,y))
                    stat["samples"] += 1
                    stat["black"] += max(r,g,b) < 12
                    stat["white"] += min(r,g,b) > 245
                    stat["alphaZero"] += a == 0
print(json.dumps({"uvDirect":stats[0], "uvFlipped":stats[1]}, indent=2))
