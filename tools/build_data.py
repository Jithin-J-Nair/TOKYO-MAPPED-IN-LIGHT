#!/usr/bin/env python3
"""Build public/data/ from data/shapefile.zip (MLIT Tokyo Station indoor map)."""
from __future__ import annotations

import gzip
import json
import math
import os
import struct
import sys
import tempfile
import zipfile
from collections import defaultdict
from pathlib import Path

import mapbox_earcut as earcut
import numpy as np
import shapefile
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
ZIP_PATH = ROOT / "data" / "shapefile.zip"
OUT = ROOT / "public" / "data"
EXTRACT = ROOT / "data" / "_extract"
FLOOR_H = 4.6
SLAB_T = 0.3
WALL_H = 3.8

# Expected JR Tokyo Station counts (mission)
EXPECT = {
    "B1": {"Space": 424, "Facility": 160, "Opening": 399, "Drawing": 533},
    "0": {"Space": 18, "Facility": 17, "Opening": 16, "Drawing": 71},
    "1": {"Space": 267, "Facility": 127, "Opening": 209, "Drawing": 250},
}

SPACE_GROUP = {
    "B001": "shop",
    "B004": "amenity",
    "B005": "tickets",
    "B006": "info",
    "B007": "toilet",
    "B008": "toilet",
    "B014": "toilet",
    "B016": "amenity",
    "B019": "room",
    "B021": "stairs",
    "B022": "elevator",
    "B023": "escalator",
    "B025": "slope",
    "B029": "walkway",
}

TINT = {
    # Restrained ivory / graphite architectural palette (not neon floors)
    "shop": (0.90, 0.87, 0.82),
    "toilet": (0.86, 0.88, 0.90),
    "stairs": (0.92, 0.62, 0.38),
    "elevator": (0.88, 0.58, 0.36),
    "escalator": (0.90, 0.48, 0.55),
    "slope": (0.90, 0.62, 0.40),
    "walkway": (0.94, 0.92, 0.88),
    "tickets": (0.88, 0.85, 0.80),
    "info": (0.86, 0.88, 0.90),
    "amenity": (0.89, 0.88, 0.84),
    "room": (0.91, 0.89, 0.85),
    "neutral": (0.92, 0.90, 0.86),
}


def decode_name(raw: str) -> str:
    try:
        return raw.encode("cp437").decode("cp932")
    except Exception:
        return raw


def extract_zip() -> Path:
    if EXTRACT.exists():
        for p in EXTRACT.rglob("*"):
            if p.is_file():
                p.unlink()
    EXTRACT.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(ZIP_PATH, "r") as zf:
        for info in zf.infolist():
            name = decode_name(info.filename)
            dest = EXTRACT / name
            if info.is_dir() or name.endswith("/"):
                dest.mkdir(parents=True, exist_ok=True)
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(info) as src, open(dest, "wb") as dst:
                dst.write(src.read())
    # find root
    kids = list(EXTRACT.iterdir())
    return kids[0] if len(kids) == 1 and kids[0].is_dir() else EXTRACT


def find_jr_root(root: Path) -> Path:
    for p in root.iterdir():
        if p.is_dir() and p.name.startswith("1."):
            return p
    raise SystemExit("FAIL: JR Tokyo Station folder (1.*) not found")


def find_nw(root: Path) -> Path:
    for p in root.iterdir():
        if p.is_dir() and p.name.lower() == "nw":
            return p
    raise SystemExit("FAIL: nw/ network folder not found")


def read_shp(path_stem: Path):
    """Read shapefile; DBF is UTF-8."""
    return shapefile.Reader(str(path_stem), encoding="utf-8", encodingErrors="replace")


def layer_stem(folder: Path, suffix: str) -> Path | None:
    for f in folder.iterdir():
        if f.suffix.lower() == ".shp" and f.stem.endswith("_" + suffix):
            return f.with_suffix("")
    return None


def records_as_dicts(rdr):
    fields = [f[0] for f in rdr.fields[1:]]
    out = []
    for sr in rdr.shapeRecords():
        props = dict(zip(fields, sr.record))
        geom = sr.shape.__geo_interface__
        out.append((props, geom))
    return out


def project_fn(lon0: float, lat0: float):
    cos = math.cos(math.radians(lat0))

    def to_local(lon: float, lat: float) -> tuple[float, float]:
        x = (lon - lon0) * 111320.0 * cos
        z = -(lat - lat0) * 110574.0
        return x, z

    return to_local


def floor_y(ordinal: float) -> float:
    return float(ordinal) * FLOOR_H


def triangulate_polygon(coords_rings, y0: float, y1: float, color=(0.9, 0.9, 0.9)):
    """Extrude polygon rings (outer + holes) into wall+slab mesh pieces.
    Returns positions (N,3), colors (N,3), indices.
    For simplicity: floor slab (y0..y0+SLAB_T) + vertical walls on outer ring.
    """
    if not coords_rings or len(coords_rings[0]) < 3:
        return None
    # Flatten for earcut: [x,z,...] and hole indices
    verts2 = []
    holes = []
    for i, ring in enumerate(coords_rings):
        if i > 0:
            holes.append(len(verts2) // 2)
        for lon, lat, *rest in ring[:-1] if ring[0] == ring[-1] else ring:
            # already projected? caller projects
            pass
    # Caller passes projected rings as (x,z)
    rings = coords_rings
    pts2 = []
    ring_ends = []
    for ring in rings:
        ring_pts = ring[:-1] if len(ring) > 1 and ring[0] == ring[-1] else ring
        for x, z in ring_pts:
            pts2.append([float(x), float(z)])
        ring_ends.append(len(pts2))
    if len(pts2) < 3:
        return None
    verts = np.asarray(pts2, dtype=np.float32)
    ends = np.asarray(ring_ends, dtype=np.uint32)
    try:
        idx = earcut.triangulate_float32(verts, ends)
    except Exception:
        return None
    idx = np.asarray(idx, dtype=np.uint32)
    if idx.size < 3:
        return None
    n = len(pts2)
    pos = []
    col = []
    for i in range(n):
        x, z = pts2[i]
        pos.append([x, y0, z])
        col.append([c * 0.85 for c in color])
    for i in range(n):
        x, z = pts2[i]
        pos.append([x, y1, z])
        col.append(list(color))
    indices = []
    for a, b, c in idx.reshape(-1, 3):
        indices.extend([int(a), int(c), int(b)])
    for a, b, c in idx.reshape(-1, 3):
        indices.extend([int(a + n), int(b + n), int(c + n)])
    outer = rings[0]
    opts = outer[:-1] if len(outer) > 1 and outer[0] == outer[-1] else outer
    for i in range(len(opts)):
        x0, z0 = opts[i]
        x1, z1 = opts[(i + 1) % len(opts)]
        if (x0 - x1) ** 2 + (z0 - z1) ** 2 < 0.01:
            continue
        v = len(pos)
        pos.extend(
            [
                [x0, y0, z0],
                [x1, y0, z1],
                [x1, y1, z1],
                [x0, y1, z0],
            ]
        )
        shade = [c * 0.75 for c in color]
        col.extend([shade, shade, list(color), list(color)])
        indices.extend([v, v + 1, v + 2, v, v + 2, v + 3])
    return (
        np.asarray(pos, dtype=np.float32),
        np.asarray(col, dtype=np.float32),
        np.asarray(indices, dtype=np.uint32),
    )


def write_chunk(path: Path, positions, colors, indices):
    path.parent.mkdir(parents=True, exist_ok=True)
    # custom simple format: header + arrays
    header = {
        "positions": int(positions.size),
        "colors": int(colors.size),
        "indices": int(indices.size),
        "vertexCount": int(len(positions)),
        "indexCount": int(len(indices)),
    }
    meta_path = path.with_suffix(".json")
    meta_path.write_text(json.dumps(header, separators=(",", ":")), encoding="utf-8")
    with open(path, "wb") as f:
        f.write(positions.astype("<f4").tobytes())
        f.write(colors.astype("<f4").tobytes())
        f.write(indices.astype("<u4").tobytes())
    # gzip companion
    with open(path, "rb") as f, gzip.open(str(path) + ".gz", "wb", compresslevel=9) as g:
        g.write(f.read())


def merge_meshes(parts):
    if not parts:
        return None
    pos = []
    col = []
    idx = []
    base = 0
    for p, c, i in parts:
        pos.append(p)
        col.append(c)
        idx.append(i + base)
        base += len(p)
    return (
        np.concatenate(pos, axis=0),
        np.concatenate(col, axis=0),
        np.concatenate(idx, axis=0),
    )


def main() -> int:
    if not ZIP_PATH.exists():
        print("FAIL: data/shapefile.zip missing")
        return 1
    OUT.mkdir(parents=True, exist_ok=True)
    print("Extracting…")
    root = extract_zip()
    jr = find_jr_root(root)
    nw = find_nw(root)

    # Discover floor folders
    floor_dirs = sorted(
        [p for p in jr.iterdir() if p.is_dir()],
        key=lambda p: {"B2": -2, "B1": -1, "0": 0, "1": 1, "2": 2}.get(p.name, 99),
    )
    counts = {}
    floors_meta = []
    all_floor_polys = []

    # First pass: floors for origin
    for fd in floor_dirs:
        stem = layer_stem(fd, "Floor")
        if not stem:
            continue
        rdr = read_shp(stem)
        feats = records_as_dicts(rdr)
        for props, geom in feats:
            if geom and geom.get("type") in ("Polygon", "MultiPolygon"):
                all_floor_polys.append(shape(geom))

    if not all_floor_polys:
        print("FAIL: no Floor polygons")
        return 1
    union = unary_union(all_floor_polys)
    minx, miny, maxx, maxy = union.bounds
    lon0 = (minx + maxx) / 2
    lat0 = (miny + maxy) / 2
    # Prefer 1F floor centroid if present
    for fd in floor_dirs:
        if fd.name == "1":
            stem = layer_stem(fd, "Floor")
            if stem:
                feats = records_as_dicts(read_shp(stem))
                polys = [shape(g) for _, g in feats if g]
                if polys:
                    c = unary_union(polys).centroid
                    lon0, lat0 = c.x, c.y
            break

    to_local = project_fn(lon0, lat0)
    print(f"Origin lon/lat: {lon0:.6f}, {lat0:.6f}")

    def proj_ring(ring):
        out = []
        for pt in ring:
            lon, lat = pt[0], pt[1]
            x, z = to_local(lon, lat)
            out.append((x, z))
        return out

    def proj_geom_rings(geom):
        if geom["type"] == "Polygon":
            return [proj_ring(r) for r in geom["coordinates"]]
        if geom["type"] == "MultiPolygon":
            # take each polygon separately
            return [[proj_ring(r) for r in poly] for poly in geom["coordinates"]]
        return []

    pois = []
    chunk_manifest = []
    fail = False

    for fd in floor_dirs:
        flabel = fd.name  # B1, 0, 1
        ordinal = {"B2": -2, "B1": -1, "0": 0, "1": 1, "2": 2}.get(flabel)
        if ordinal is None:
            try:
                ordinal = float(flabel)
            except ValueError:
                continue
        y = floor_y(ordinal)
        counts[flabel] = {}
        floor_ids = {}

        # Floor
        stem = layer_stem(fd, "Floor")
        floor_feats = records_as_dicts(read_shp(stem)) if stem else []
        counts[flabel]["Floor"] = len(floor_feats)
        for props, geom in floor_feats:
            floor_ids[str(props.get("id"))] = ordinal

        # Space
        stem = layer_stem(fd, "Space")
        space_feats = records_as_dicts(read_shp(stem)) if stem else []
        counts[flabel]["Space"] = len(space_feats)

        # Facility
        stem = layer_stem(fd, "Facility")
        fac_feats = records_as_dicts(read_shp(stem)) if stem else []
        counts[flabel]["Facility"] = len(fac_feats)

        # Opening
        stem = layer_stem(fd, "Opening")
        open_feats = records_as_dicts(read_shp(stem)) if stem else []
        counts[flabel]["Opening"] = len(open_feats)

        # Drawing
        stem = layer_stem(fd, "Drawing")
        draw_feats = records_as_dicts(read_shp(stem)) if stem else []
        counts[flabel]["Drawing"] = len(draw_feats)

        # Fixture
        stem = layer_stem(fd, "Fixture")
        fix_feats = records_as_dicts(read_shp(stem)) if stem else []
        counts[flabel]["Fixture"] = len(fix_feats)

        # Build mesh from spaces + floor slab
        parts = []
        # floor slab from Floor polygons
        for props, geom in floor_feats:
            if not geom:
                continue
            if geom["type"] == "Polygon":
                rings_list = [proj_geom_rings(geom)]
            elif geom["type"] == "MultiPolygon":
                rings_list = proj_geom_rings(geom)
            else:
                continue
            for rings in rings_list:
                mesh = triangulate_polygon(rings, y, y + SLAB_T, (0.88, 0.87, 0.84))
                if mesh:
                    parts.append(mesh)

        for props, geom in space_feats:
            if not geom:
                continue
            cat = str(props.get("category") or "")
            group = SPACE_GROUP.get(cat, "neutral")
            color = TINT.get(group, TINT["neutral"])
            restricted = props.get("restricted")
            if restricted in (1, "1", True):
                color = (0.75, 0.75, 0.76)
            if geom["type"] == "Polygon":
                rings_list = [proj_geom_rings(geom)]
            elif geom["type"] == "MultiPolygon":
                rings_list = proj_geom_rings(geom)
            else:
                continue
            for rings in rings_list:
                # walkways: thin floor only
                if group == "walkway":
                    mesh = triangulate_polygon(rings, y + 0.02, y + 0.12, color)
                else:
                    mesh = triangulate_polygon(rings, y, y + WALL_H, color)
                if mesh:
                    parts.append(mesh)

        merged = merge_meshes(parts)
        level_id = "B1" if flabel == "B1" else ("G" if flabel == "0" else f"F{flabel}")
        # Use ordinal labels: B1, G (for 0), 1F
        display = {"B1": "B1", "0": "G", "1": "1F"}.get(flabel, flabel)
        chunk_name = f"jr_{display}"
        if merged:
            bin_path = OUT / "chunks" / f"{chunk_name}.bin"
            write_chunk(bin_path, *merged)
            chunk_manifest.append(
                {
                    "id": chunk_name,
                    "facility": "jr-tokyo-station",
                    "floor": display,
                    "ordinal": ordinal,
                    "y": y,
                    "file": f"chunks/{chunk_name}.bin",
                    "vertices": int(len(merged[0])),
                    "triangles": int(len(merged[2]) // 3),
                }
            )

        # POIs from facilities + named spaces
        for props, geom in fac_feats:
            if not geom or geom["type"] != "Point":
                continue
            lon, lat = geom["coordinates"][:2]
            x, z = to_local(lon, lat)
            cat = str(props.get("category") or "")
            name = (props.get("name") or "").strip() or None
            group = "exit" if cat == "F017" else SPACE_GROUP.get(cat, "neutral")
            pois.append(
                {
                    "id": str(props.get("id")),
                    "kind": group,
                    "category": cat,
                    "name": name,
                    "floor": display,
                    "ordinal": ordinal,
                    "x": round(x, 2),
                    "y": round(y + 1.0, 2),
                    "z": round(z, 2),
                }
            )
        for props, geom in space_feats:
            name = (props.get("name") or "").strip()
            if not name or not geom:
                continue
            cat = str(props.get("category") or "")
            g = shape(geom)
            c = g.centroid
            x, z = to_local(c.x, c.y)
            pois.append(
                {
                    "id": f"space-{props.get('id')}",
                    "kind": SPACE_GROUP.get(cat, "neutral"),
                    "category": cat,
                    "name": name,
                    "floor": display,
                    "ordinal": ordinal,
                    "x": round(x, 2),
                    "y": round(y + 1.0, 2),
                    "z": round(z, 2),
                }
            )

        floors_meta.append(
            {
                "id": display,
                "sourceFolder": flabel,
                "ordinal": ordinal,
                "y": y,
                "counts": counts[flabel],
            }
        )

    # Assert counts
    print("\n=== JR Tokyo Station layer counts ===")
    print(f"{'Floor':<6} {'Space':>6} {'Facility':>8} {'Opening':>8} {'Drawing':>8}")
    for flabel, exp in EXPECT.items():
        got = counts.get(flabel, {})
        row = f"{flabel:<6}"
        ok = True
        for k in ("Space", "Facility", "Opening", "Drawing"):
            g = got.get(k, -1)
            e = exp[k]
            row += f" {g:>8}"
            if g != e:
                ok = False
        status = "PASS" if ok else "FAIL"
        print(row, status)
        if not ok:
            fail = True
            print(f"  expected {exp}")

    # Network
    print("\nBuilding network…")
    node_stem = None
    link_stem = None
    for f in nw.rglob("*.shp"):
        stem = f.stem.lower()
        if "node" in stem:
            node_stem = f.with_suffix("")
        if "link" in stem or "Link" in f.stem:
            link_stem = f.with_suffix("")
    if not node_stem or not link_stem:
        print("FAIL: Tokyo_node / Tokyo_Link not found")
        return 1

    node_feats = records_as_dicts(read_shp(node_stem))
    link_feats = records_as_dicts(read_shp(link_stem))
    print(f"Raw nodes={len(node_feats)} links={len(link_feats)}")

    nodes = []
    id_to_idx = {}
    for props, geom in node_feats:
        nid = str(props.get("node_id") or props.get("NODE_ID") or props.get("id"))
        lon = float(props.get("lon") or props.get("LON") or (geom["coordinates"][0] if geom else 0))
        lat = float(props.get("lat") or props.get("LAT") or (geom["coordinates"][1] if geom else 0))
        ordinal = float(props.get("ordinal") or props.get("ORDINAL") or 0)
        x, z = to_local(lon, lat)
        id_to_idx[nid] = len(nodes)
        nodes.append(
            {
                "id": nid,
                "x": round(x, 2),
                "y": round(floor_y(ordinal), 2),
                "z": round(z, 2),
                "ordinal": ordinal,
                "in_out": props.get("in_out") or props.get("IN_OUT"),
            }
        )

    # Adjacency + largest component
    edges = []
    adj = defaultdict(list)
    route_type_counts = defaultdict(int)
    level_change = defaultdict(int)
    for props, geom in link_feats:
        a = str(props.get("start_id") or props.get("START_ID"))
        b = str(props.get("end_id") or props.get("END_ID"))
        if a not in id_to_idx or b not in id_to_idx:
            continue
        dist = float(props.get("distance") or props.get("DISTANCE") or 0)
        rtype = int(float(props.get("route_type") or props.get("ROUTE_TYPE") or 1))
        direction = int(float(props.get("direction") or props.get("DIRECTION") or 1))
        elev = props.get("elevator") or props.get("ELEVATOR")
        lev = float(props.get("lev_diff") or props.get("LEV_DIFF") or 0)
        route_type_counts[rtype] += 1
        oa = nodes[id_to_idx[a]]["ordinal"]
        ob = nodes[id_to_idx[b]]["ordinal"]
        if abs(oa - ob) > 0.01:
            level_change[rtype] += 1
        if dist == 0 and rtype in (4, 5, 6):
            # vertical cost metres
            dist = {4: 12.0, 5: 4.0, 6: 6.0}.get(rtype, 8.0)
        ei = len(edges)
        edges.append(
            {
                "a": id_to_idx[a],
                "b": id_to_idx[b],
                "metres": round(dist, 2),
                "type": rtype,
                "direction": direction,
                "elevator": elev,
                "lev_diff": lev,
            }
        )
        if direction in (1, 2):
            adj[id_to_idx[a]].append(ei)
        if direction in (1, 3):
            adj[id_to_idx[b]].append(ei)

    # BFS largest component
    seen = set()
    best = set()
    for i in range(len(nodes)):
        if i in seen:
            continue
        stack = [i]
        comp = set()
        while stack:
            u = stack.pop()
            if u in comp:
                continue
            comp.add(u)
            for ei in adj[u]:
                e = edges[ei]
                v = e["b"] if e["a"] == u else e["a"]
                if v not in comp:
                    stack.append(v)
        seen |= comp
        if len(comp) > len(best):
            best = comp

    print(f"Main component nodes: {len(best)} (of {len(nodes)})")
    print("route_type counts:", dict(sorted(route_type_counts.items())))
    print("level-changing links by type:", dict(sorted(level_change.items())))

    # Keep all nodes but mark component; trim edges outside main for routing default
    network = {
        "origin": {"lon": lon0, "lat": lat0},
        "floorHeight": FLOOR_H,
        "mainComponentSize": len(best),
        "nodes": nodes,
        "edges": edges,
        "mainComponent": sorted(best),
    }
    (OUT / "network.json").write_text(
        json.dumps(network, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )

    # Vertical connectors synthesized from level-changing edges
    connectors = []
    for e in edges:
        if e["a"] not in best or e["b"] not in best:
            continue
        na, nb = nodes[e["a"]], nodes[e["b"]]
        if abs(na["ordinal"] - nb["ordinal"]) < 0.01:
            continue
        kind = {4: "elevator", 5: "escalator", 6: "stairs", 7: "slope"}.get(e["type"], "vertical")
        connectors.append(
            {
                "kind": kind,
                "a": e["a"],
                "b": e["b"],
                "ax": na["x"],
                "ay": na["y"],
                "az": na["z"],
                "bx": nb["x"],
                "by": nb["y"],
                "bz": nb["z"],
            }
        )
    (OUT / "connectors.json").write_text(
        json.dumps(connectors, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )

    (OUT / "pois.json").write_text(
        json.dumps(pois, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )

    # Footprint sanity
    xs = [n["x"] for n in nodes if id_to_idx[n["id"]] in best]
    zs = [n["z"] for n in nodes if id_to_idx[n["id"]] in best]
    bbox = {
        "minX": round(min(xs), 1) if xs else 0,
        "maxX": round(max(xs), 1) if xs else 0,
        "minZ": round(min(zs), 1) if zs else 0,
        "maxZ": round(max(zs), 1) if zs else 0,
    }

    manifest = {
        "name": "Tokyo Station 3D Navigation",
        "attribution": "出典：国土交通省 高精度測位社会プロジェクト『東京駅周辺屋内地図オープンデータ』",
        "origin": {"lon": lon0, "lat": lat0},
        "floorHeight": FLOOR_H,
        "floors": floors_meta,
        "chunks": chunk_manifest,
        "bbox": bbox,
        "poiCount": len(pois),
        "connectorCount": len(connectors),
        "facilities": [
            {"id": "jr-tokyo-station", "active": True, "folderPrefix": "1."},
        ],
    }
    (OUT / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # Size budget
    total = 0
    for p in OUT.rglob("*"):
        if p.is_file() and not p.name.endswith(".gz"):
            total += p.stat().st_size
    print(f"\nOutput bytes (ungz): {total/1e6:.2f} MB")

    if fail:
        print("\nFAIL: count assertions")
        return 1
    if len(best) < 3000:
        print("FAIL: main component unexpectedly small")
        return 1
    print("\nPASS: data build")
    return 0


if __name__ == "__main__":
    sys.exit(main())
