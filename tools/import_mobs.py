"""Eksport mob_proto z lokalnego zrzutu SQL, bez uruchamiania bazy."""
import argparse
import json
import re
from pathlib import Path
from import_map_spawns import read_text


def tuples(text, start):
    """Odczytuje krotki VALUES z literałami MySQL."""
    i = start
    while i < len(text):
        while i < len(text) and text[i] in " \t\r\n,":
            i += 1
        if i >= len(text) or text[i] == ";":
            return
        if text[i] != "(":
            raise ValueError(f"Nieoczekiwany znak na pozycji {i}")
        i += 1
        row = []
        while True:
            if text[i] == "'":
                i += 1
                value = []
                while i < len(text):
                    c = text[i]
                    i += 1
                    if c == "\\":
                        if i >= len(text):
                            raise ValueError("Urwany literał")
                        value.append({"n": "\n", "r": "\r", "t": "\t", "0": "\0", "Z": "\x1a"}.get(text[i], text[i]))
                        i += 1
                    elif c == "'":
                        if i < len(text) and text[i] == "'":
                            value.append("'")
                            i += 1
                        else:
                            break
                    else:
                        value.append(c)
                row.append("".join(value))
            else:
                end = i
                while end < len(text) and text[end] not in ",)":
                    end += 1
                row.append(text[i:end].strip())
                i = end
            while i < len(text) and text[i].isspace():
                i += 1
            if text[i] == ")":
                i += 1
                break
            if text[i] != ",":
                raise ValueError(f"Niepoprawna krotka na pozycji {i}")
            i += 1
        yield row


def export(root, project):
    text = read_text(root / "Pliki/sql/player.sql")
    definition = re.search(r"CREATE TABLE `mob_proto`\s*\((.*?)\n\)", text, re.S)
    insert = re.search(r"INSERT INTO `mob_proto`\s+VALUES\s*", text)
    if not definition or not insert:
        raise ValueError("Brak definicji lub danych mob_proto")
    columns = re.findall(r"^\s*`(\w+)`\s", definition[1], re.M)
    mobs = []
    for row in tuples(text, insert.end()):
        if len(row) != len(columns):
            raise ValueError(f"Niepoprawna liczba kolumn: {len(row)} / {len(columns)}")
        r = dict(zip(columns, row))
        if not 1 <= int(r["level"]) <= 99 or int(r["type"]) not in (0, 2):
            continue
        mobs.append({"vnum": int(r["vnum"]), "name": r["locale_name"],
                     "level": int(r["level"]), "type": int(r["type"]), "rank": int(r["rank"]),
                     "hp": int(r["max_hp"]), "exp": int(r["exp"]),
                     "goldMin": int(r["gold_min"]), "goldMax": int(r["gold_max"]),
                     "defense": int(r["def"]), "damageMin": int(r["damage_min"]),
                     "damageMax": int(r["damage_max"])})
    out = project / "assets/data"
    out.mkdir(parents=True, exist_ok=True)
    (out / "mobs.json").write_text(json.dumps({"version": 1, "mobs": mobs},
        ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    sql = ["-- Potwory i kamienie 1–99. Wymaga server/schema.sql.", "START TRANSACTION;"]
    for m in mobs:
        name = "CONVERT(0x" + m["name"].encode("utf-8").hex() + " USING utf8mb4)" if m["name"] else "''"
        gold = max(0, (m["goldMin"] + m["goldMax"]) // 2)
        sql.append(f"INSERT INTO mob_proto (vnum,name,level,hp,exp,gold) VALUES "
                   f"({m['vnum']},{name},{m['level']},{m['hp']},{m['exp']},{gold}) "
                   "ON DUPLICATE KEY UPDATE name=VALUES(name),level=VALUES(level),"
                   "hp=VALUES(hp),exp=VALUES(exp),gold=VALUES(gold);")
    sql.append("COMMIT;")
    (project / "server/import_mobs.sql").write_text("\n".join(sql) + "\n", encoding="utf-8")
    return len(mobs)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--project", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    print("Wyeksportowane moby:", export(args.root, args.project))
