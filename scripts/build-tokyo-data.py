#!/usr/bin/env python3
"""Rebuild public/data/tokyo-buildings.json from an Overpass `out geom` extract.

Expects /tmp/tokyo-raw.json (or path via TOKYO_RAW env).
Produces OBB approximations of building footprints in local ENU meters
relative to Tokyo Station (35.681236, 139.767125).
"""

from __future__ import annotations

import hashlib
import json
import math
import os
from pathlib import Path

R = 6378137.0
LAT0, LON0 = 35.681236, 139.767125
LAT0R = math.radians(LAT0)


def project(lat: float, lon: float) -> tuple[float, float]:
    x = math.radians(lon - LON0) * math.cos(LAT0R) * R
    z = math.radians(lat - LAT0) * R
    return x, z


def height_from_tags(tags: dict, area: float) -> float:
    for k in ("height", "building:height"):
        v = tags.get(k)
        if v:
            try:
                return max(4.0, float(str(v).replace("m", "").strip().split()[0]))
            except ValueError:
                pass
    levels = tags.get("building:levels") or tags.get("levels")
    if levels:
        try:
            return max(4.0, float(str(levels).split(";")[0]) * 3.2)
        except ValueError:
            pass
    b = (tags.get("building") or "").lower()
    base = {
        "yes": 12,
        "apartments": 28,
        "residential": 18,
        "commercial": 35,
        "office": 55,
        "retail": 16,
        "hotel": 45,
        "train_station": 30,
    }.get(b, 14)
    if area > 4000:
        base *= 1.55
    elif area > 1500:
        base *= 1.25
    elif area < 80:
        base *= 0.7
    h = hashlib.md5(f"{area:.0f}:{b}".encode()).hexdigest()
    jitter = 0.85 + (int(h[:2], 16) / 255) * 0.35
    return max(4.0, min(320.0, base * jitter))


LANDMARKS = [
    {"id": "tokyo-station", "nameJa": "東京駅", "nameEn": "Tokyo Station", "lat": 35.681236, "lon": 139.767125, "heightM": 50, "category": "transit"},
    {"id": "tokyo-tower", "nameJa": "東京タワー", "nameEn": "Tokyo Tower", "lat": 35.658581, "lon": 139.745433, "heightM": 333, "category": "view"},
    {"id": "tokyo-skytree", "nameJa": "東京スカイツリー", "nameEn": "Tokyo Skytree", "lat": 35.710063, "lon": 139.8107, "heightM": 634, "category": "view"},
    {"id": "shibuya-crossing", "nameJa": "渋谷スクランブル交差点", "nameEn": "Shibuya Crossing", "lat": 35.6595, "lon": 139.7005, "heightM": 8, "category": "transit"},
    {"id": "shinjuku-station", "nameJa": "新宿駅", "nameEn": "Shinjuku Station", "lat": 35.689611, "lon": 139.700556, "heightM": 40, "category": "transit"},
    {"id": "ginza", "nameJa": "銀座", "nameEn": "Ginza", "lat": 35.671664, "lon": 139.765015, "heightM": 30, "category": "shop"},
    {"id": "akihabara", "nameJa": "秋葉原", "nameEn": "Akihabara", "lat": 35.698383, "lon": 139.773128, "heightM": 25, "category": "shop"},
    {"id": "asakusa", "nameJa": "浅草・浅草寺", "nameEn": "Asakusa / Sensō-ji", "lat": 35.714765, "lon": 139.796655, "heightM": 28, "category": "art"},
    {"id": "roppongi-hills", "nameJa": "六本木ヒルズ", "nameEn": "Roppongi Hills", "lat": 35.660462, "lon": 139.729233, "heightM": 238, "category": "view"},
    {"id": "meiji-shrine", "nameJa": "明治神宮", "nameEn": "Meiji Shrine", "lat": 35.676397, "lon": 139.699325, "heightM": 15, "category": "art"},
    {"id": "imperial-palace", "nameJa": "皇居", "nameEn": "Imperial Palace", "lat": 35.685175, "lon": 139.7528, "heightM": 20, "category": "view"},
    {"id": "odaiba", "nameJa": "お台場", "nameEn": "Odaiba", "lat": 35.636998, "lon": 139.776566, "heightM": 50, "category": "view"},
]


def main() -> None:
    raw_path = Path(os.environ.get("TOKYO_RAW", "/tmp/tokyo-raw.json"))
    if not raw_path.exists():
        raise SystemExit(f"Missing Overpass extract: {raw_path}")

    for lm in LANDMARKS:
        x, z = project(lm["lat"], lm["lon"])
        lm["x"] = round(x, 1)
        lm["z"] = round(z, 1)

    raw = json.loads(raw_path.read_text())
    ways = [el for el in raw["elements"] if el.get("type") == "way" and el.get("geometry")]
    buildings: list[dict] = []
    for w in ways:
        tags = w.get("tags") or {}
        if "building" not in tags:
            continue
        coords = [(g["lat"], g["lon"]) for g in w["geometry"]]
        if len(coords) < 3:
            continue
        if coords[0] != coords[-1]:
            coords.append(coords[0])
        xs, zs = [], []
        for lat, lon in coords:
            x, z = project(lat, lon)
            xs.append(x)
            zs.append(z)
        if any(abs(x) > 9000 or abs(z) > 9000 for x, z in zip(xs, zs)):
            continue
        area = abs(sum(xs[i] * zs[i + 1] - xs[i + 1] * zs[i] for i in range(len(xs) - 1))) * 0.5
        if area < 40 or area > 150000:
            continue
        cx = sum(xs[:-1]) / (len(xs) - 1)
        cz = sum(zs[:-1]) / (len(zs) - 1)
        max_edge, yaw = 0.0, 0.0
        for i in range(len(xs) - 1):
            dx, dz = xs[i + 1] - xs[i], zs[i + 1] - zs[i]
            elen = math.hypot(dx, dz)
            if elen > max_edge:
                max_edge, yaw = elen, math.atan2(dz, dx)
        c, s = math.cos(-yaw), math.sin(-yaw)
        lx = [c * (x - cx) - s * (z - cz) for x, z in zip(xs[:-1], zs[:-1])]
        lz = [s * (x - cx) + c * (z - cz) for x, z in zip(xs[:-1], zs[:-1])]
        w_m, d_m = max(lx) - min(lx), max(lz) - min(lz)
        if w_m < 3 or d_m < 3:
            continue
        buildings.append(
            {
                "x": round(cx, 1),
                "z": round(cz, 1),
                "w": round(w_m, 1),
                "d": round(d_m, 1),
                "h": round(height_from_tags(tags, area), 1),
                "yaw": round(yaw, 4),
                "area": round(area, 0),
            }
        )

    buildings.sort(key=lambda b: b["h"] * b["area"], reverse=True)
    keep = buildings[:5000]
    rest = buildings[5000:]
    cells: dict[tuple[int, int], list] = {}
    for b in rest:
        key = (int(b["x"] // 90), int(b["z"] // 90))
        cells.setdefault(key, []).append(b)
    for cell_bs in cells.values():
        cell_bs.sort(key=lambda b: b["h"], reverse=True)
        keep.extend(cell_bs[:2])
    buildings = keep

    by_id = {lm["id"]: lm for lm in LANDMARKS}
    route_defs = [
        ("r1", "tokyo-station", "ginza"),
        ("r2", "tokyo-station", "tokyo-tower"),
        ("r3", "ginza", "akihabara"),
        ("r4", "tokyo-station", "imperial-palace"),
        ("r5", "tokyo-tower", "roppongi-hills"),
        ("r6", "shibuya-crossing", "shinjuku-station"),
        ("r7", "shibuya-crossing", "meiji-shrine"),
        ("r8", "akihabara", "asakusa"),
        ("r9", "asakusa", "tokyo-skytree"),
    ]
    routes = []
    for rid, a, b in route_defs:
        A, B = by_id[a], by_id[b]
        pts = [
            [
                round(A["x"] * (1 - t) + B["x"] * t, 1),
                round(A["z"] * (1 - t) + B["z"] * t, 1),
            ]
            for t in [i / 24 for i in range(25)]
        ]
        routes.append(
            {
                "id": rid,
                "from": a,
                "to": b,
                "points": pts,
                "note": "stylized ENU arc between verified landmarks — not surveyed road centerlines",
            }
        )

    out = {
        "meta": {
            "crs": "local-enu-meters",
            "origin": {"lat": LAT0, "lon": LON0, "name": "Tokyo Station"},
            "source": "OpenStreetMap via Overpass (ODbL)",
            "attribution": "© OpenStreetMap contributors",
            "buildingCount": len(buildings),
            "coverageNote": "Building footprints: western Tokyo OSM extract. Landmarks: verified WGS84. Routes: stylized arcs.",
            "license": "ODbL",
        },
        "landmarks": LANDMARKS,
        "buildings": buildings,
        "routes": routes,
    }
    dest = Path(__file__).resolve().parents[1] / "public" / "data" / "tokyo-buildings.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(f"wrote {dest} ({dest.stat().st_size} bytes, {len(buildings)} buildings)")


if __name__ == "__main__":
    main()
