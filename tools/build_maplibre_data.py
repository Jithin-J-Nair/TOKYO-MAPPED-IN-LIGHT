#!/usr/bin/env python3
"""Build public/data from vendor/mlit-maplibre (MIT: shiwaku/mlit-tokyo-indoor-3dmap-on-maplibre).

Ports their floor Z stacking + per-floor colors into Three.js binary chunks.
"""
from __future__ import annotations

import gzip
import json
import math
from pathlib import Path

import mapbox_earcut as earcut
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
VENDOR = ROOT / "vendor" / "mlit-maplibre"
MERGED = VENDOR / "geojson_merged"
OUT = ROOT / "public" / "data"

# MapLibre index.html FLOOR_COLORS (RGB 0-255) → float 0-1
FLOOR_COLORS = {
    "B2": (127 / 255, 0, 1.0),
    "B1": (0, 0, 1.0),
    "0F": (1.0, 1.0, 1.0),
    "1F": (0, 1.0, 0),
}

# Absolute Z from their pipeline (BASE_Z + offset) — keep relative spacing
FLOOR_Z = {
    "B2": -21.8,
    "B1": -11.8,
    "0F": 3.2,
    "1F": 18.2,
}

FLOOR_ORDINAL = {"B2": -2, "B1": -1, "0F": 0, "1F": 1}
EXTRUDE = 4.5  # deck.gl getElevation ~5
ORIGIN_LON = 139.7671  # Tokyo Station approx
ORIGIN_LAT = 35.6812
SLAB_T = 0.25


def lonlat_to_local(lon: float, lat: float):
    """ENU meters relative to Tokyo Station."""
    m_per_deg_lat = 111_320.0
    m_per_deg_lon = 111_320.0 * math.cos(math.radians(ORIGIN_LAT))
    x = (lon - ORIGIN_LON) * m_per_deg_lon
    z = -(lat - ORIGIN_LAT) * m_per_deg_lat  # +Z south → north-up if we flip; match prior ENU style
    # Prior build used local ENU with +Z roughly north-ish from shapefile; use +Z = north
    z = (lat - ORIGIN_LAT) * m_per_deg_lat
    return x, z


def rings_from_polygon(coords):
    """GeoJSON polygon coords → list of (x,z) rings."""
    rings = []
    for ring in coords:
        pts = []
        for c in ring:
            lon, lat = c[0], c[1]
            pts.append(lonlat_to_local(lon, lat))
        if len(pts) >= 3:
            rings.append(pts)
    return rings


def extrude(rings, y0: float, y1: float, color):
    if not rings or len(rings[0]) < 3:
        return None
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
    pos, col, indices = [], [], []
    fill = [c * 0.55 + 0.15 for c in color]  # softer fill
    top = list(color)
    for i in range(n):
        x, z = pts2[i]
        pos.append([x, y0, z])
        col.append([c * 0.7 for c in fill])
    for i in range(n):
        x, z = pts2[i]
        pos.append([x, y1, z])
        col.append(top)
    for a, b, c in idx.reshape(-1, 3):
        indices.extend([int(a), int(c), int(b)])
        indices.extend([int(a + n), int(b + n), int(c + n)])
    outer = rings[0]
    opts = outer[:-1] if len(outer) > 1 and outer[0] == outer[-1] else outer
    for i in range(len(opts)):
        x0, z0 = opts[i]
        x1, z1 = opts[(i + 1) % len(opts)]
        if (x0 - x1) ** 2 + (z0 - z1) ** 2 < 0.05:
            continue
        v = len(pos)
        pos.extend([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]])
        shade = [c * 0.65 for c in color]
        col.extend([shade, shade, top, top])
        indices.extend([v, v + 1, v + 2, v, v + 2, v + 3])
    return (
        np.asarray(pos, dtype=np.float32),
        np.asarray(col, dtype=np.float32),
        np.asarray(indices, dtype=np.uint32),
    )


def write_chunk(path: Path, positions, colors, indices):
    path.parent.mkdir(parents=True, exist_ok=True)
    header = {
        "positions": int(positions.size),
        "colors": int(colors.size),
        "indices": int(indices.size),
        "vertexCount": int(len(positions)),
        "indexCount": int(len(indices)),
    }
    path.with_suffix(".json").write_text(json.dumps(header, separators=(",", ":")), encoding="utf-8")
    with open(path, "wb") as f:
        f.write(positions.astype("<f4").tobytes())
        f.write(colors.astype("<f4").tobytes())
        f.write(indices.astype("<u4").tobytes())
    with open(path, "rb") as f, gzip.open(str(path) + ".gz", "wb", compresslevel=9) as g:
        g.write(f.read())


def merge_parts(parts):
    if not parts:
        return None
    pos, col, idx = [], [], []
    base = 0
    for p, c, i in parts:
        pos.append(p)
        col.append(c)
        idx.append(i + base)
        base += len(p)
    return np.concatenate(pos), np.concatenate(col), np.concatenate(idx)


def build_floor(floor: str):
    path = MERGED / f"Tokyo_{floor}.polygons.geojson"
    if not path.exists():
        print(f"[SKIP] missing {path}")
        return None
    gj = json.loads(path.read_text(encoding="utf-8"))
    color = FLOOR_COLORS[floor]
    y0 = FLOOR_Z[floor]
    y1 = y0 + EXTRUDE
    parts = []
    for ft in gj["features"]:
        geom = ft.get("geometry") or {}
        gtype = geom.get("type")
        coords = geom.get("coordinates")
        if not coords:
            continue
        polys = coords if gtype == "MultiPolygon" else [coords]
        for poly in polys:
            rings = rings_from_polygon(poly)
            mesh = extrude(rings, y0, y1, color)
            if mesh:
                parts.append(mesh)
    merged = merge_parts(parts)
    if not merged:
        return None
    chunk_name = f"tokyo_{floor}"
    bin_path = OUT / "chunks" / f"{chunk_name}.bin"
    write_chunk(bin_path, *merged)
    print(f"[OK] {floor} parts={len(parts)} verts={len(merged[0])} -> {bin_path.name}")
    return {
        "id": chunk_name,
        "floor": floor,
        "ordinal": FLOOR_ORDINAL[floor],
        "y": y0,
        "file": f"chunks/{chunk_name}.bin",
        "color": [round(c, 4) for c in color],
        "vertices": int(len(merged[0])),
        "triangles": int(len(merged[2]) // 3),
    }


def build_pois():
    pois = []
    for floor, ordinal in FLOOR_ORDINAL.items():
        path = MERGED / f"Tokyo_{floor}.points.geojson"
        if not path.exists():
            continue
        gj = json.loads(path.read_text(encoding="utf-8"))
        y = FLOOR_Z[floor] + 1.0
        for ft in gj["features"]:
            geom = ft.get("geometry") or {}
            if (geom.get("type") or "").lower() not in ("point",):
                continue
            lon, lat = geom["coordinates"][:2]
            x, z = lonlat_to_local(lon, lat)
            props = ft.get("properties") or {}
            name = props.get("name") or props.get("short_name")
            pois.append(
                {
                    "id": props.get("id") or f"{floor}-{len(pois)}",
                    "kind": "poi",
                    "category": props.get("category") or "",
                    "name": name,
                    "floor": floor,
                    "ordinal": ordinal,
                    "x": round(x, 2),
                    "y": round(y, 2),
                    "z": round(z, 2),
                }
            )
    (OUT / "pois.json").write_text(json.dumps(pois, ensure_ascii=False), encoding="utf-8")
    named = sum(1 for p in pois if p.get("name"))
    print(f"[OK] pois {len(pois)} named={named}")
    return pois


def build_links():
    """Cyan network links from tokyo_link_3d.geojson (MapLibre style)."""
    path = VENDOR / "tokyo_link_3d.geojson"
    if not path.exists():
        return []
    gj = json.loads(path.read_text(encoding="utf-8"))
    segs = []
    for ft in gj["features"]:
        geom = ft.get("geometry") or {}
        t = (geom.get("type") or "").lower()
        coords = geom.get("coordinates")
        if not coords:
            continue
        lines = coords if t == "multilinestring" else [coords]
        for line in lines:
            pts = []
            for c in line:
                lon, lat = c[0], c[1]
                z = c[2] if len(c) > 2 else FLOOR_Z["0F"]
                x, zz = lonlat_to_local(lon, lat)
                # keep only near station (~1.2km)
                if abs(x) > 900 or abs(zz) > 900:
                    pts = []
                    break
                pts.append([round(x, 2), round(float(z), 2), round(zz, 2)])
            if len(pts) >= 2:
                segs.append(pts)
    (OUT / "links.json").write_text(json.dumps(segs), encoding="utf-8")
    print(f"[OK] links segments={len(segs)}")
    return segs


def build_network_stub(pois):
    """Keep a minimal network so optional Route still works if main network exists.
    Prefer regenerating from existing network.json if present; else empty stub.
    """
    old = OUT / "network.json"
    if old.exists():
        # Remap is hard; leave previous network and note mismatch — explorer doesn't need it
        print("[INFO] keeping existing network.json for optional routing")
        return
    stub = {"nodes": [], "edges": [], "mainComponent": []}
    old.write_text(json.dumps(stub), encoding="utf-8")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "chunks").mkdir(parents=True, exist_ok=True)
    chunks = []
    bbox = {"minX": 1e9, "maxX": -1e9, "minZ": 1e9, "maxZ": -1e9}
    for floor in ("B2", "B1", "0F", "1F"):
        meta = build_floor(floor)
        if not meta:
            continue
        chunks.append(meta)
        # rough bbox from first chunk verts would need re-read; compute from geojson quickly
        path = MERGED / f"Tokyo_{floor}.polygons.geojson"
        gj = json.loads(path.read_text(encoding="utf-8"))
        for ft in gj["features"]:
            g = ft.get("geometry") or {}

            def walk(c):
                if isinstance(c[0], (int, float)):
                    x, z = lonlat_to_local(c[0], c[1])
                    bbox["minX"] = min(bbox["minX"], x)
                    bbox["maxX"] = max(bbox["maxX"], x)
                    bbox["minZ"] = min(bbox["minZ"], z)
                    bbox["maxZ"] = max(bbox["maxZ"], z)
                else:
                    for x in c:
                        walk(x)

            if g.get("coordinates"):
                walk(g["coordinates"])

    pois = build_pois()
    build_links()
    build_network_stub(pois)

    manifest = {
        "attribution": (
            "屋内地図:「東京駅周辺屋内地図データ」（国土交通省）を加工。"
            "3D変換パイプライン由来: shiwaku/mlit-tokyo-indoor-3dmap-on-maplibre (MIT)。"
        ),
        "floorHeight": 15.0,
        "origin": {"lon": ORIGIN_LON, "lat": ORIGIN_LAT},
        "floorColors": {k: list(v) for k, v in FLOOR_COLORS.items()},
        "floorZ": FLOOR_Z,
        "chunks": chunks,
        "bbox": {k: round(v, 1) for k, v in bbox.items()},
        "source": "vendor/mlit-maplibre",
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    # empty connectors for walk compat
    if not (OUT / "connectors.json").exists():
        (OUT / "connectors.json").write_text("[]", encoding="utf-8")
    print("[DONE]", json.dumps({"chunks": len(chunks), "bbox": manifest["bbox"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
