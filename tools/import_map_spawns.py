"""Eksport map i spotów z rozpakowanych plików serwera.

Zachowuje wpisy grupowe w JSON. Do map_spawns trafiają tylko wpisy m/r,
ponieważ istniejąca tabela nie rozróżnia grup od pojedynczych mobów.
"""
import argparse
import json
import re
from pathlib import Path


def read_text(path):
    data = path.read_bytes()
    try:
        return data.decode("utf-8-sig")
    except UnicodeDecodeError:
        return data.decode("cp1250")


def seconds(value):
    match = re.fullmatch(r"(\d+)([smh]?)", value.lower())
    if not match:
        raise ValueError("nieznany czas")
    return int(match[1]) * {"": 1, "s": 1, "m": 60, "h": 3600}[match[2]]


def export(root, project):
    maps = root / "Pliki/Serwer/share/locale/poland/map"
    index = maps / "index.cpp"
    if not index.is_file():
        raise FileNotFoundError(index)
    mob_file = project / "assets/data/mobs.json"
    if not mob_file.is_file():
        raise FileNotFoundError("Najpierw uruchom import_mobs.py")
    mobs = {m["vnum"] for m in json.loads(mob_file.read_text(encoding="utf-8"))["mobs"]}
    result, rows, skipped = [], [], 0
    for line in read_text(index).splitlines():
        body, _, comment = line.partition("//")
        match = re.fullmatch(r"\s*(\d+)\s+([\w-]+)\s*", body)
        if not match:
            continue
        map_id, folder = int(match[1]), match[2]
        directory = maps / folder
        if not directory.is_dir():
            continue
        entry = {"index": map_id, "folder": folder, "name": comment.strip() or folder,
                 "spawns": [], "unresolved": []}
        for source in ("regen.txt", "stone.txt", "boss.txt"):
            path = directory / source
            if not path.is_file():
                continue
            for raw in read_text(path).splitlines():
                fields = raw.split("#", 1)[0].split("//", 1)[0].split()
                if not fields:
                    continue
                try:
                    if len(fields) < 11:
                        raise ValueError("brak pól")
                    kind = fields[0].lower()
                    spawn = {"kind": kind, "x": int(fields[1]), "y": int(fields[2]),
                             "rangeX": int(fields[3]), "rangeY": int(fields[4]),
                             "z": int(fields[5]), "direction": int(fields[6]),
                             "respawnSeconds": seconds(fields[7]), "chance": int(fields[8]),
                             "count": int(fields[9]), "vnum": int(fields[10]), "source": source}
                    if kind in ("m", "r") and spawn["vnum"] in mobs:
                        entry["spawns"].append(spawn)
                        rows.append((map_id, spawn["vnum"], spawn["x"], spawn["y"], spawn["respawnSeconds"]))
                    elif kind not in ("m", "r"):
                        entry["unresolved"].append(spawn)
                except ValueError:
                    skipped += 1
        result.append(entry)
    out = project / "assets/data"
    out.mkdir(parents=True, exist_ok=True)
    (out / "maps.json").write_text(json.dumps(
        {"version": 1, "maps": result, "skippedLines": skipped},
        ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    sql = ["-- Spoty m/r z indeksowanych map. Grupy pozostają w maps.json.", "START TRANSACTION;"]
    for map_id, vnum, x, y, respawn in sorted(set(rows)):
        sql.append(
            "INSERT INTO map_spawns (map_index,mob_vnum,x,y,respawn_seconds) "
            f"SELECT {map_id},{vnum},{x},{y},{respawn} FROM DUAL WHERE NOT EXISTS "
            f"(SELECT 1 FROM map_spawns WHERE map_index={map_id} AND mob_vnum={vnum} AND x={x} AND y={y});")
    sql.append("COMMIT;")
    (project / "server/import_map_spawns.sql").write_text("\n".join(sql) + "\n", encoding="utf-8")
    return len(result), sum(len(m["spawns"]) for m in result), len(set(rows)), skipped


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True, help="Folder GameCoreTop")
    parser.add_argument("--project", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    maps, spawns, sql_rows, skipped = export(args.root, args.project)
    print(f"Mapy: {maps}; wpisy JSON: {spawns}; wpisy SQL: {sql_rows}; pominięte wiersze: {skipped}")
