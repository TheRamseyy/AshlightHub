"""Build data/map/ (one file per node): where each gathering node spawns on the open-world map (Aeternum).

Positions come from the world files, pulled with NW Buddy's tool:  nwbt.exe pull slices
That writes <pull>/generated/gatherables_metadata.json (nodes placed directly) and
variations_metadata.json plus .chunk files (nodes placed as "variations", e.g. most trees, ores and plants).
The variation tables in the datatables link each variation to its gatherable (node) id.

Usage: python tools/build_map.py <pull folder>/generated <datatables folder> data/map

Output, one small file per node so the page only loads what you pick:
  data/map/index.json  {"size": world size in metres, "n": {gatherableId: number of spawn points},
                        "z": [[zone, level, x, y]], "t": {tile level: ["y_x" of each picture tile in img/map]}}
  data/map/<gatherableId>.json  {"g": grid, "p": [x1, y1, x2, y2, ...]}
x is east and y north in metres, open world only, nodes listed in data/gather.json only. Nodes with more than
LIMIT spawn points (bushes, boulders, common trees) are snapped to a grid of g metres, one point per cell.
Spots outside every game territory (zone) are left out: the world files also hold unused areas north and west of
the playable map, which the game's own map picture leaves blank.
"""
import glob
import json
import os
import re
import struct
import sys

WORLD = "newworld_vitaeeterna"
LIMIT = 20000
GRID = 32


def zone_grid(gen):
    """Cells of GRID metres that lie inside a main territory (zone ids below 100), from territories_metadata.json."""
    polys = []
    for t in json.load(open(os.path.join(gen, "territories_metadata.json"), encoding="utf-8")):
        if t["territoryID"].isdigit() and int(t["territoryID"]) < 100:
            for g in t["geometry"]:
                if g["type"] == "Polygon":
                    polys.append((g["bbox"], g["coordinates"][0]))
    n = 14336 // GRID
    inside = set()
    for cy in range(n):
        y = cy * GRID + GRID / 2
        for bbox, ring in polys:
            if not bbox[1] <= y <= bbox[3]:
                continue
            # x where the ring crosses this row; cells between pairs of crossings are inside
            xs = sorted(x1 + (y - y1) * (x2 - x1) / (y2 - y1)
                        for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]) if (y1 > y) != (y2 > y))
            for a, b in zip(xs[0::2], xs[1::2]):
                for cx in range(max(0, int(a // GRID)), min(n, int(b // GRID) + 1)):
                    inside.add((cx, cy))
    return inside


def main(gen, tables, out):
    gather = json.load(open(os.path.join(os.path.dirname(out.rstrip("/\\")), "gather.json"), encoding="utf-8"))["n"]
    want = {k.lower(): k for k in gather}
    pos = {}
    zones = zone_grid(gen)

    def add(gid, pts):
        k = want.get(gid.lower())
        if k:
            pos.setdefault(k, set()).update((round(x), round(y)) for x, y in pts
                                            if (int(x // GRID), int(y // GRID)) in zones)

    for g in json.load(open(os.path.join(gen, "gatherables_metadata.json"), encoding="utf-8")):
        for s in g["spawns"]:
            if s["mapID"] == WORLD:
                add(g["gatherableID"], s["positions"])

    # variation id -> gatherable id
    var = {}
    for f in glob.glob(os.path.join(tables, "**", "javelindata_variations_gatherables_*.json"), recursive=True):
        for r in json.load(open(f, encoding="utf-8")):
            if r.get("VariantID") and r.get("GatherableEntryID"):
                var[r["VariantID"].lower()] = r["GatherableEntryID"]
    chunks = {}

    def chunk(i):
        if i not in chunks:
            chunks[i] = open(os.path.join(gen, "variations_metadata.%d.chunk" % i), "rb").read()
        return chunks[i]

    for v in json.load(open(os.path.join(gen, "variations_metadata.json"), encoding="utf-8")):
        gid = var.get(v["variantID"].lower())
        if not gid:
            continue
        for s in v["spawns"]:
            p = s["positions"]
            if s["mapID"] != WORLD or not p.get("elementCount"):
                continue
            b = chunk(p["chunkID"])
            o = p["elementOffset"] * 8  # two float32 per position
            pts = struct.unpack_from("<%df" % (p["elementCount"] * 2), b, o)
            add(gid, zip(pts[0::2], pts[1::2]))

    pos = {k: v for k, v in pos.items() if v}
    os.makedirs(out, exist_ok=True)
    for f in glob.glob(os.path.join(out, "*.json")):
        os.remove(f)
    index, total = {}, 0
    for k, pts in sorted(pos.items()):
        g = 0
        if len(pts) > LIMIT:
            g = GRID
            pts = {(x // g * g + g // 2, y // g * g + g // 2) for x, y in pts}
        flat = [c for p in sorted(pts) for c in p]
        json.dump({"g": g, "p": flat}, open(os.path.join(out, k + ".json"), "w", encoding="utf-8"), separators=(",", ":"))
        index[k] = len(pts)
        total += len(pts)
    # zone names for labels: [name, recommended level, x, y] at each zone's centre
    names = {}
    for f in glob.glob(os.path.join(os.path.dirname(tables.rstrip("/\\")), "localization", "en-us.json")):
        names = {k.lower(): v for k, v in json.load(open(f, encoding="utf-8")).items()}
    defs = {str(r["TerritoryID"]): r for r in json.load(open(os.path.join(tables, "javelindata_territorydefinitions.json"), encoding="utf-8"))}
    zones_out = []
    for t in json.load(open(os.path.join(gen, "territories_metadata.json"), encoding="utf-8")):
        d = defs.get(str(int(t["territoryID"]))) if t["territoryID"].isdigit() else None
        if not d or not d.get("IsTerritory") or int(t["territoryID"]) > 99:
            continue
        name = names.get(str(d.get("NameLocalizationKey") or "").lstrip("@").lower())
        r = t["geometry"][0]["coordinates"][0]
        if not name:
            continue
        ar = cx = cy = 0
        for (x1, y1), (x2, y2) in zip(r, r[1:] + r[:1]):
            k = x1 * y2 - x2 * y1
            ar, cx, cy = ar + k, cx + (x1 + x2) * k, cy + (y1 + y2) * k
        zones_out.append([name, d.get("RecommendedLevel") or 0, round(cx / (3 * ar)), round(cy / (3 * ar))])
    # which map picture tiles exist (empty sea tiles are left out): {"4": ["y_x", ...], "3": [...]}
    tiles = {"4": [], "3": []}
    for f in sorted(glob.glob(os.path.join(os.path.dirname(out.rstrip("/\\")), "..", "img", "map", "map_l*_y*_x*.webp"))):
        m = re.search(r"map_l(\d)_y(\d+)_x(\d+)", f)
        tiles[m.group(1)].append("%d_%d" % (int(m.group(2)), int(m.group(3))))
    json.dump({"size": 14336, "n": index, "z": sorted(zones_out), "t": tiles}, open(os.path.join(out, "index.json"), "w", encoding="utf-8"), separators=(",", ":"))
    print("%d of %d nodes placed, %d points written" % (len(index), len(gather), total))

if __name__ == "__main__":
    main(*sys.argv[1:4])
