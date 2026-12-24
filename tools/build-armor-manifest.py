"""Buduje plan eksportu pancerzy z ShapeIndex i lokalnych raportów Blendera."""
import argparse
import json
import re
import struct
from pathlib import Path, PureWindowsPath
from import_map_spawns import read_text

FAMILIES = {"warrior": ("warrior", "warrior"), "assassin": ("assasin", "ninja"),
            "sura": ("sura", "drakan"), "shaman": ("shaman", "mag")}


def stem(path):
    return PureWindowsPath(path).stem.lower().replace("-", "_") if path else ""


def field(block, name):
    m = re.search(r"\b" + name + r'\s+"([^"]+)"', block, re.I)
    return m[1] if m else ""


def glb_texture(path, destination):
    data = path.read_bytes()
    length = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20+length])
    binary = 20 + length + 8
    for image in doc.get("images", []):
        name = (image.get("name") or "").lower()
        if not name or "bufferView" not in image or image.get("mimeType") != "image/png":
            continue
        if name not in destination:
            continue
        view = doc["bufferViews"][image["bufferView"]]
        start = binary + view.get("byteOffset", 0)
        destination[name].write_bytes(data[start:start+view["byteLength"]])


def build(root, project):
    msm_root = root / "Klient/pack/root"
    items = json.loads((project / "assets/data/items.json").read_text(encoding="utf-8"))["items"]
    armor = [i for i in items if i["type"] == 2 and i["subtype"] == 0]
    texture_dir = project / "assets/textures/armor"
    texture_dir.mkdir(parents=True, exist_ok=True)
    manifest, plan, texture_names = {}, {}, set()
    old_index = (project / "src/armor-model-files.js").read_text(encoding="utf-8-sig")
    old_sources = json.loads(re.search(r"const ArmorModelSources = (\{.*?\});", old_index)[1])
    existing = {}
    for file, source in old_sources.items():
        sex = "female" if file.endswith("-female.glb") else "male"
        existing[(source.lower(), sex)] = file
    for family, (report_name, model_class) in FAMILIES.items():
        for sex, suffix in (("male", "m"), ("female", "w")):
            key = model_class + "_" + sex
            scan = project / f"tools/armor-reports/{key}-available.json"
            objects = {k.replace("-", "_"): v for k,v in json.loads(scan.read_text(encoding="utf-8")).items()} if scan.exists() else {}
            class_bit = list(FAMILIES).index(family) + 2
            allowed = {str(i["vnum"]): str(i["value3"]) for i in armor if not i["antiflag"] & (1 << class_bit)}
            used = set(allowed.values())
            text = read_text(msm_root / f"{family}_{suffix}.msm")
            shapes = {}
            for block in re.findall(r"ShapeData\d+\s*\{([^}]*)\}", text, re.I | re.S):
                index = re.search(r"\bShapeIndex\s+(\d+)", block, re.I)
                if not index:
                    continue
                source, target, model = (stem(field(block, k)) for k in ("SourceSkin", "TargetSkin", "Model"))
                base = next((n for n in (source, model) if (n, sex) in existing or n in objects), "")
                file = ""
                if base:
                    file = existing.get((base, sex), key + "-" + base + ".glb")
                    if (base, sex) not in existing and index[1] in used:
                        plan.setdefault(key, {"blend": report_name + "_" + sex, "bases": {}})
                        plan[key]["bases"][base] = {"object": objects[base], "file": file}
                if target and index[1] in used:
                    texture_names.add(target)
                shapes[index[1]] = {"file": file, "material": base, "source": source, "target": target or source, "model": model}
            manifest[key] = {"items": allowed, "shapes": shapes}
    destinations = {n: texture_dir / (n + ".png") for n in texture_names}
    for glb in (project / "assets/armor-characters").glob("*.glb"):
        glb_texture(glb, destinations)
    (project / "tools/armor-build-plan.json").write_text(json.dumps(
        {"characters": plan, "textures": sorted(texture_names)}, ensure_ascii=False), encoding="utf-8")
    (project / "assets/data/armor-shapes.json").write_text(json.dumps(
        {"version": 1, "characters": manifest}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return sum(len(x["bases"]) for x in plan.values()), len(texture_names)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True, help="GameCoreTop")
    parser.add_argument("--project", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    print("Siatki i tekstury w MSM:", build(args.root, args.project))
