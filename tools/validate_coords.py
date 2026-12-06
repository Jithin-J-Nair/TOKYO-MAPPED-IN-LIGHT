#!/usr/bin/env python3
"""Validate public/data coordinate consistency after build_data.py."""
from __future__ import annotations

import json
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"


def load_chunk_bbox(stem: Path):
    meta = json.loads(stem.with_suffix(".json").read_text())
    raw = stem.read_bytes()
    vc = meta["vertexCount"]
    pos = struct.unpack("<" + "f" * (vc * 3), raw[: vc * 3 * 4])
    xs, ys, zs = pos[0::3], pos[1::3], pos[2::3]
    return min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)


def main() -> int:
    manifest = json.loads((DATA / "manifest.json").read_text())
    network = json.loads((DATA / "network.json").read_text())
    origin = manifest.get("origin") or {}
    if "lon" not in origin or "lat" not in origin:
        # older manifests — accept bbox only but warn
        print("WARN: manifest.origin missing (add in build_data)")
    nodes = network.get("nodes") or []
    main = set(network.get("mainComponent") or [])
    if len(main) < 100:
        print("FAIL: mainComponent too small", len(main))
        return 1
    nxs = [nodes[i]["x"] for i in main]
    nzs = [nodes[i]["z"] for i in main]
    nb = (min(nxs), max(nxs), min(nzs), max(nzs))

    ok = True
    for ch in manifest.get("chunks") or []:
        floor = ch["floor"]
        if floor not in ("1F", "G", "B1"):
            print(f"WARN: unexpected floor chunk {floor} (JR source is 1F/G/B1)")
        path = DATA / ch["file"]
        if not path.exists():
            print("FAIL: missing", path)
            ok = False
            continue
        minx, maxx, miny, maxy, minz, maxz = load_chunk_bbox(path)
        # overlap network bbox
        overlap = not (maxx < nb[0] or minx > nb[1] or maxz < nb[2] or minz > nb[3])
        if not overlap:
            print(f"FAIL: chunk {ch['id']} bbox disjoint from network")
            ok = False
        else:
            print(f"OK {ch['id']} verts overlap network")
        if any(map(lambda v: v != v, [minx, maxx, miny, maxy, minz, maxz])):
            print("FAIL: NaN in", ch["id"])
            ok = False

    ords = {round(nodes[i]["ordinal"], 2) for i in main}
    if not ords & {-1.0, 0.0, 1.0}:
        print("FAIL: unexpected ordinals", ords)
        ok = False
    print("Network ordinals sample", sorted(ords)[:12])
    print("PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
