"""Build data/map/places.json: everything on the map that is not a gathering node (towns, shrines, expeditions, trials,
raids, fishing hotspots, crafting stations, chests, named monsters, points of interest), and the zone borders.

Run after build_map.py (it clears data/map first) and after `nwbt.exe pull slices`:
  python tools/build_places.py <pull folder>/generated <datatables folder> data/map

Output: {"cats": [{"id", "g": group, "n": name, "p": [[x, y, name, level or 0], ...]}], "b": [[x1, y1, x2, y2, ...] per zone]}
"""
import collections
import glob
import json
import os
import re
import struct
import sys

from build_map import GRID, WORLD, zone_grid

GEN, TABLES, OUT = sys.argv[1:4]


def load(p):
    return json.load(open(p, encoding="utf-8"))


L = {k.lower(): v for k, v in load(os.path.join(os.path.dirname(TABLES.rstrip("/\\")), "localization", "en-us.json")).items()}


def loc(k):
    return L.get(str(k or "").lstrip("@").lower())


def rows(pattern):
    return [r for f in sorted(glob.glob(os.path.join(TABLES, "**", pattern), recursive=True)) if "devworld" not in f for r in load(f)]


zones = zone_grid(GEN)
cats = collections.OrderedDict()


def add(cid, group, name, x, y, label="", level=0):
    if (int(x // GRID), int(y // GRID)) in zones:
        cats.setdefault(cid, {"id": cid, "g": group, "n": name, "p": {}})["p"].setdefault((round(x), round(y)), [label, int(level or 0)])


def centre(ring):
    ar = cx = cy = 0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        k = x1 * y2 - x2 * y1
        ar, cx, cy = ar + k, cx + (x1 + x2) * k, cy + (y1 + y2) * k
    return (cx / (3 * ar), cy / (3 * ar)) if ar else ring[0]


# fixed order of the lists on the page
for c in (("town", "Places", "Settlements and outposts"), ("shrine", "Places", "Spirit shrines (fast travel)"), ("exp", "Places", "Expeditions"),
          ("raid", "Places", "Raids"), ("trial", "Places", "Soul trials"), ("elite", "Places", "Elite areas"), ("tower", "Places", "Faction watchtowers"),
          ("poi", "Places", "Other points of interest"), ("trade", "Towns", "Trading posts"), ("store", "Towns", "Storage sheds"),
          ("fish1", "Fishing", "Broad hotspots"), ("fish2", "Fishing", "Rare hotspots"), ("fish3", "Fishing", "Secret hotspots")):
    cats[c[0]] = {"id": c[0], "g": c[1], "n": c[2], "p": {}}

geo = {int(t["territoryID"]): t["geometry"] for t in load(os.path.join(GEN, "territories_metadata.json")) if t["territoryID"].isdigit() and t["geometry"]}
for r in rows("javelindata_poidefinitions_*.json") + rows("javelindata_territorydefinitions.json"):
    g = geo.get(r["TerritoryID"])
    name = loc(r.get("NameLocalizationKey"))
    if not g or r.get("IsTerritory") or not name:
        continue
    x, y = centre(g[0]["coordinates"][0])
    icon = os.path.basename(str(r.get("MapIcon") or r.get("CompassIcon") or ""))
    tag = " ".join(r.get("POITag") or []).lower()
    lv = r.get("RecommendedLevel")
    fish = re.match(r"fish_hotspot(\d)", icon)
    if fish:
        k = fish.group(1)
        add("fish" + k, "Fishing", {"1": "Broad hotspots", "2": "Rare hotspots", "3": "Secret hotspots"}[k], x, y, name, lv)
    elif icon == "expedition.webp":
        add("exp", "", "", x, y, name, lv)
    elif icon == "raid.webp":
        add("raid", "", "", x, y, name, lv)
    elif icon.startswith("trial"):
        add("trial", "", "", x, y, name, lv)
    elif "fasttravel" in tag or icon == "spirit_shrine_bg.webp":
        add("shrine", "", "", x, y, name, lv)
    elif icon.startswith("influencetower"):
        add("tower", "", "", x, y, name, lv)
    elif "elite" in tag.split() or "_elite" in icon:
        add("elite", "", "", x, y, name, lv)
    elif icon:
        add("poi", "", "", x, y, name, lv)



def inside(x, y, ring):
    odd = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            odd = not odd
    return odd


# towns are where the trading posts are. A zone's own settlement takes the zone's name, as on the game's map;
# others take the name of the place the trading post stands in, or the nearest one.
terr = [(loc(r["NameLocalizationKey"]), geo[r["TerritoryID"]][0]["coordinates"][0]) for r in rows("javelindata_territorydefinitions.json")
        if r.get("IsTerritory") and loc(r.get("NameLocalizationKey")) and r["TerritoryID"] in geo]
spots = []
for r in rows("javelindata_poidefinitions_*.json") + rows("javelindata_territorydefinitions.json"):
    if r["TerritoryID"] in geo and not r.get("IsTerritory") and loc(r.get("NameLocalizationKey")):
        key = (" ".join(r.get("POITag") or []) + " " + str(r.get("DevName") or "")).lower()
        ring = geo[r["TerritoryID"]][0]["coordinates"][0]
        spots.append((loc(r["NameLocalizationKey"]), "settlement" in key, bool(re.search("settlement|outpost", key)), centre(ring), ring))
for s in load(os.path.join(GEN, "structures_metadata.json")):
    for p in s["structures"]:
        if s["type"] == "tradingpost" and p["mapID"] == WORLD:
            x, y = p["position"]
            near = sorted(spots, key=lambda q: (not inside(x, y, q[4]), not q[2], (q[3][0] - x) ** 2 + (q[3][1] - y) ** 2))[0]
            zone = next((n for n, ring in terr if inside(x, y, ring)), None)
            add("town", "", "", x, y, zone if near[1] and zone else near[0])
for s in load(os.path.join(GEN, "structures_metadata.json")):
    for p in s["structures"]:
        if p["mapID"] == WORLD:
            add({"storage": "store", "tradingpost": "trade"}[s["type"]], "", "", *p["position"])
STN = {"alchemy": "Arcane repositories", "blacksmith": "Forges", "outfitting": "Outfitting stations", "smelting": "Smelters", "tanning": "Tanneries", "weaving": "Looms",
       "carpentry": "Woodshops", "masonry": "Stonecutting tables", "engineering": "Workshops", "cooking": "Kitchens", "gypsumstation": "Gypsum kilns", "runeglassstation": "Runeglass stations"}
for s in load(os.path.join(GEN, "stations_metadata.json")):
    for p in s["stations"]:
        m = re.match(r"([a-z]+)(\d)", s["stationID"].lower())
        if p["mapID"] == WORLD and m and m.group(1) in STN:
            # towns hold one entry per upgrade level of the same station: keep one spot
            x, y = (round(v / 4) * 4 for v in p["position"])
            add("st_" + m.group(1), "Crafting stations", STN[m.group(1)], x, y)

# chests: placed directly or as "variations" (see build_map.py)
CHEST = [(r"^lootlarge.*elite", "chestelite", "Elite chests"), (r"^lootlarge", "chest", "Chests"), (r"^lootmedium", "crate", "Supply containers"),
         (r"^commontinderbox", "camp", "Camp supplies"), (r"^10ws_doubloonchest", "cursed", "Cursed stashes and hoards"), (r"^spider_cocoon", "cocoon", "Spider cocoons"),
         (r"^10ws_buriedtreasure", "buried", "Buried treasure")]


def chest(gid, pts):
    for rx, cid, name in CHEST:
        if re.match(rx, gid):
            for x, y in pts:
                add(cid, "Chests", name, x, y)
            return


for g in load(os.path.join(GEN, "gatherables_metadata.json")):
    for s in g["spawns"]:
        if s["mapID"] == WORLD:
            chest(g["gatherableID"].lower(), s["positions"])
var = {r["VariantID"].lower(): r["GatherableEntryID"].lower() for r in rows("javelindata_variations_gatherables_*.json") if r.get("VariantID") and r.get("GatherableEntryID")}
for v in load(os.path.join(GEN, "variations_metadata.json")):
    gid = var.get(v["variantID"].lower(), "")
    for s in v["spawns"]:
        p = s["positions"]
        if s["mapID"] == WORLD and p.get("elementCount") and any(re.match(c[0], gid) for c in CHEST):
            with open(os.path.join(GEN, "variations_metadata.%d.chunk" % p["chunkID"]), "rb") as f:
                f.seek(p["elementOffset"] * 8)
                n = p["elementCount"] * 2
                q = struct.unpack("<%df" % n, f.read(n * 4))
            chest(gid, zip(q[0::2], q[1::2]))

# named monsters: spawns whose category has its own name. Group names ("Arcanist's Chosen") sit on hundreds of
# spawns, so only names found at up to 5 spots count. Quest-only spawns are left out.
named = collections.defaultdict(dict)
for f in ("vitals_metadata1.json", "vitals_metadata2.json"):
    for v in load(os.path.join(GEN, f)):
        for s in v["spawns"].get(WORLD, []):
            name = next((loc("vc_" + c) for c in s.get("c") or [] if loc("vc_" + c)), None)
            if name and "quest" not in (s.get("e") or []):
                named[name][(round(s["p"][0]), round(s["p"][1]))] = max(s.get("l") or [0])
for name, at in named.items():
    if len(at) <= 5:
        for (x, y), lv in at.items():
            add("named", "Monsters", "Named monsters", x, y, name, lv)


def simplify(p, tol):
    if len(p) < 3:
        return p
    (x1, y1), (x2, y2) = p[0], p[-1]
    d = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** .5
    best, at = 0, 0
    for i, (x, y) in enumerate(p[1:-1], 1):
        e = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / d if d else ((x - x1) ** 2 + (y - y1) ** 2) ** .5
        if e > best:
            best, at = e, i
    return simplify(p[:at + 1], tol)[:-1] + simplify(p[at:], tol) if best > tol else [p[0], p[-1]]


ids = {r["TerritoryID"] for r in rows("javelindata_territorydefinitions.json") if r.get("IsTerritory") and loc(r.get("NameLocalizationKey")) and r["TerritoryID"] < 100}
borders = [[round(c) for pt in simplify(geo[i][0]["coordinates"][0], 12) for c in pt] for i in sorted(ids) if i in geo]
out = {"cats": [dict(c, p=[[x, y] + v for (x, y), v in sorted(c["p"].items())]) for c in cats.values() if c["p"]], "b": borders}
json.dump(out, open(os.path.join(OUT, "places.json"), "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
for c in out["cats"]:
    print("%5d  %s / %s" % (len(c["p"]), c["g"], c["n"]), [p[2] for p in c["p"] if p[2]][:4])
