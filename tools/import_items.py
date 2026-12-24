"""Eksport wybranych kategorii niebędących bronią i powiązanych receptur."""
import argparse
import json
import re
from pathlib import Path
from import_map_spawns import read_text
from import_mobs import tuples

# Kategorie obejmują pancerze, materiały i artykuły użytkowe.
SAFE_TYPES = {2, 3, 4, 5, 8, 10, 11, 12, 13, 14, 16, 17}


def table_rows(text, table):
    definition = re.search(r"CREATE TABLE `" + table + r"`\s*\((.*?)\n\)", text, re.S)
    insert = re.search(r"INSERT INTO `" + table + r"`\s+VALUES\s*", text)
    if not definition or not insert:
        raise ValueError("Brak tabeli " + table)
    columns = re.findall(r"^\s*`(\w+)`\s", definition[1], re.M)
    for row in tuples(text, insert.end()):
        if len(row) != len(columns):
            raise ValueError("Niepoprawna liczba kolumn " + table)
        yield dict(zip(columns, row))


def sql_text(value):
    encoded = value.encode("utf-8").hex()
    return "CONVERT(0x" + encoded + " USING utf8mb4)" if encoded else "''"


def export(root, project):
    text = read_text(root / "Pliki/sql/player.sql")
    items = []
    for r in table_rows(text, "item_proto"):
        if int(r["type"]) not in SAFE_TYPES:
            continue
        level = int(r["limitvalue0"]) if int(r["limittype0"]) == 1 else 1
        if not 1 <= max(1, level) <= 99:
            continue
        keys = ["vnum", "type", "subtype", "size", "antiflag", "flag", "wearflag", "gold",
                "refined_vnum", "refine_set", "refine_set2", "magic_pct", "limittype0",
                "limitvalue0", "limittype1", "limitvalue1"]
        keys += [f"{prefix}{i}" for prefix, n in (("applytype", 3), ("applyvalue", 3),
                ("value", 6), ("socket", 6)) for i in range(n)]
        item = {key: int(r[key]) for key in keys}
        item.update(name=r["locale_name"], level=max(1, level))
        items.append(item)
    ids = {i["vnum"] for i in items}
    for item in items:
        if item["refined_vnum"] not in ids:
            item["refined_vnum"] = 0
    sets = {i[key] for i in items for key in ("refine_set", "refine_set2") if i[key]}
    recipes = []
    for r in table_rows(text, "refine_proto"):
        src, result, rid = int(r["src_vnum"]), int(r["result_vnum"]), int(r["id"])
        if src or result:
            if src not in ids or result not in ids:
                continue
        elif rid not in sets:
            continue
        materials = [{"vnum": int(r[f"vnum{i}"]), "count": int(r[f"count{i}"])}
                     for i in range(5) if int(r[f"vnum{i}"]) and int(r[f"count{i}"]) > 0]
        if any(m["vnum"] not in ids for m in materials):
            continue
        recipes.append({"id": rid, "srcVnum": src, "resultVnum": result, "cost": int(r["cost"]),
                        "chance": int(r["prob"]), "materials": materials})
    out = project / "assets/data"
    out.mkdir(parents=True, exist_ok=True)
    for name, data in (("items", items), ("refine", recipes)):
        (out / (name + ".json")).write_text(json.dumps({"version": 1, name: data},
            ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    sql = ["-- Kategorie niezwiązane z bronią. Wymaga schema.sql.", "SET NAMES utf8mb4;",
           "ALTER TABLE refine_proto ADD COLUMN IF NOT EXISTS result_vnum INT NOT NULL DEFAULT 0;",
           "START TRANSACTION;"]
    for item in items:
        data = sql_text(json.dumps(item, ensure_ascii=False, separators=(",", ":")))
        sql.append(f"INSERT INTO item_proto (vnum,name,type,subtype,level_limit,data_json) VALUES "
                   f"({item['vnum']},{sql_text(item['name'])},'{item['type']}','{item['subtype']}',"
                   f"{item['level']},{data}) ON DUPLICATE KEY UPDATE name=VALUES(name),"
                   "type=VALUES(type),subtype=VALUES(subtype),level_limit=VALUES(level_limit),data_json=VALUES(data_json);")
    for recipe in recipes:
        materials = sql_text(json.dumps(recipe["materials"], separators=(",", ":")))
        sql.append(f"INSERT INTO refine_proto (id,vnum,rank_level,chance,gold,materials_json,result_vnum) VALUES "
                   f"({recipe['id']},{recipe['srcVnum']},-1,{recipe['chance']},{recipe['cost']},{materials},{recipe['resultVnum']}) "
                   "ON DUPLICATE KEY UPDATE vnum=VALUES(vnum),chance=VALUES(chance),"
                   "gold=VALUES(gold),materials_json=VALUES(materials_json),result_vnum=VALUES(result_vnum);")
    sql.append("COMMIT;")
    (project / "server/import_items.sql").write_text("\n".join(sql) + "\n", encoding="utf-8")
    return len(items), len(recipes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--project", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    print("Przedmioty i receptury:", export(args.root, args.project))
