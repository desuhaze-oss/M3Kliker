"""Importuje tylko tekstury pancerzy wskazane przez indeks MSM."""
import argparse
import json
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--root", type=Path, required=True, help="Rozpakowany katalog tekstur")
args = parser.parse_args()
project = Path(__file__).resolve().parents[1]
manifest = json.loads((project / "assets/data/armor-shapes.json").read_text(encoding="utf-8"))
wanted = {s["target"] for c in manifest["characters"].values() for s in c["shapes"].values() if s["target"]}
out = project / "assets/textures/armor"
out.mkdir(parents=True, exist_ok=True)
count = 0
for path in args.root.rglob("*"):
    name = path.stem.lower().replace("-", "_")
    if not path.is_file() or path.suffix.lower() not in {".png", ".dds", ".tga"} or name not in wanted:
        continue
    target = out / (name + ".png")
    if target.exists():
        continue
    try:
        with Image.open(path) as image:
            image.convert("RGBA").save(target)
        count += 1
    except (OSError, ValueError):
        print("Nie można odczytać obrazu:", path.name)
print("Dodane tekstury:", count)
