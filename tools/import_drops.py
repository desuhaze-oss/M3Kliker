"""Eksport grup mobów i dropu ograniczonego do zaimportowanych przedmiotów."""
import argparse
import json
import re
from pathlib import Path
from import_map_spawns import read_text
from import_items import sql_text


def blocks(path, keyword):
    text = read_text(path)
    pattern = r"(?m)^\s*" + keyword + r"[^\r\n{]*\s*\{([^}]*)\}"
    return (m[1] for m in re.finditer(pattern, text))


def fields(block):
    return [line.split("//", 1)[0].split() for line in block.splitlines()
            if line.split("//", 1)[0].strip()]


def groups(path, nested=False):
    result = {}
    for block in blocks(path, r"Group\b"):
        lines = fields(block)
        ident = next((int(f[1]) for f in lines if f[0].lower() == "vnum"
                      and len(f) > 1 and f[1].isdigit()), None)
        if ident is None:
            continue
        members, leader = [], None
        for f in lines:
            if f[0].lower() == "leader" and f[-1].isdigit() and not nested:
                leader = int(f[-1])
            elif f[0].isdigit() and len(f) >= 2 and f[-1].isdigit():
                if nested and f[1].isdigit():
                    members.append({"id": int(f[1]), "weight": int(f[2]) if len(f) > 2 and f[2].isdigit() else 1})
                else:
                    members.append(int(f[-1]))
        result[str(ident)] = {"leader": leader, "members": members}
    return result


def export(root, project):
    base = root / "Pliki/Serwer/share/locale/poland"
    data = project / "assets/data"
    items = {i["vnum"] for i in json.loads((data / "items.json").read_text(encoding="utf-8"))["items"]}
    mobs = {m["vnum"] for m in json.loads((data / "mobs.json").read_text(encoding="utf-8"))["mobs"]}
    direct = groups(base / "group.txt")
    nested = groups(base / "group_group.txt", True)
    drops = {}
    for block in blocks(base / "drop/mob_drop_item.cpp", r"Group\b"):
        lines = fields(block)
        values = {f[0].lower(): f[1] for f in lines if len(f) >= 2 and not f[0].isdigit()}
        if values.get("type", "").lower() != "kill" or not values.get("mob", "").isdigit():
            continue
        mob = int(values["mob"])
        if mob not in mobs:
            continue
        entries = []
        for f in lines:
            if len(f) < 4 or not all(v.isdigit() for v in f):
                continue
            _, vnum, count, rate, *extra = map(int, f)
            if vnum in items and count > 0 and rate > 0:
                entries.append({"vnum": vnum, "count": count, "rate": rate, "extra": extra})
        if entries:
            denominator = int(values.get("kill_drop", "0")) if values.get("kill_drop", "").isdigit() else 0
            drops.setdefault(str(mob), []).append({"killDrop": denominator, "entries": entries})
    output = {"version": 1, "groups": direct, "groupGroups": nested, "mobDrops": drops}
    (data / "drops.json").write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    sql = ["-- Drop wyłącznie dla wyeksportowanych kategorii.", "SET NAMES utf8mb4;",
           "ALTER TABLE mob_drops ADD COLUMN IF NOT EXISTS data_json LONGTEXT NULL;", "START TRANSACTION;"]
    # Identyfikator nie zależy od AUTO_INCREMENT i pozwala powtórzyć import.
    for mob, groups_ in drops.items():
        for n, group in enumerate(groups_):
            for entry in group["entries"]:
                payload = sql_text(json.dumps({"group": n, "killDrop": group["killDrop"], **entry}, separators=(",", ":")))
                sql.append(f"INSERT INTO mob_drops (mob_vnum,item_vnum,quantity,chance,data_json) "
                           f"SELECT {int(mob)},{entry['vnum']},{entry['count']},{entry['rate']},{payload} FROM DUAL "
                           f"WHERE NOT EXISTS (SELECT 1 FROM mob_drops WHERE mob_vnum={int(mob)} "
                           f"AND item_vnum={entry['vnum']} AND data_json={payload});")
    sql.append("COMMIT;")
    (project / "server/import_drops.sql").write_text("\n".join(sql) + "\n", encoding="utf-8")
    return len(direct), len(nested), len(drops)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--project", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    print("Grupy, grupy grup, moby z dropem:", export(args.root, args.project))
