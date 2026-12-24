"""Częściowa migracja świata 1–99 bez połączenia z bazą."""
import argparse
from pathlib import Path
import import_mobs
import import_map_spawns
import import_items
import import_drops

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--project", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    mobs = import_mobs.export(args.root, args.project)
    maps, spawns, sql_rows, skipped = import_map_spawns.export(args.root, args.project)
    items, recipes = import_items.export(args.root, args.project)
    groups, group_groups, drop_mobs = import_drops.export(args.root, args.project)
    server = args.project / "server"
    sql = "-- Import danych świata 1–99. Przedmioty i receptury obejmują wybrane kategorie.\n"
    sql += (server / "import_mobs.sql").read_text(encoding="utf-8")
    for name in ("import_map_spawns.sql", "import_items.sql", "import_drops.sql"):
        sql += (server / name).read_text(encoding="utf-8")
    (server / "import_game_data.sql").write_text(sql, encoding="utf-8")
    print(f"Moby: {mobs}; mapy: {maps}; spoty: {spawns}; przedmioty: {items}; receptury: {recipes}; "
          f"grupy: {groups}/{group_groups}; moby z dropem: {drop_mobs}; pominięte wiersze: {skipped}")
