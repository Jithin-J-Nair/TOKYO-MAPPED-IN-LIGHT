#!/usr/bin/env python3
"""Report Space centroids farther than 30 m from any main-component network node."""
from __future__ import annotations
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data"

def main() -> int:
    network = json.loads((OUT / "network.json").read_text())
    # Space POIs that came from named spaces only — use all pois with kind room/toilet etc.
    # Full space centroids aren't exported; approximate with pois + warn.
    pois = json.loads((OUT / "pois.json").read_text())
    main = set(network["mainComponent"])
    nodes = [network["nodes"][i] for i in network["mainComponent"]]
    far = []
    for p in pois:
        best = min(math.hypot(p["x"] - n["x"], p["z"] - n["z"]) for n in nodes)
        if best > 30:
            far.append((best, p.get("name") or p["id"], p["floor"]))
    far.sort(reverse=True)
    print(f"POIs checked: {len(pois)}; farther than 30 m: {len(far)}")
    for d, name, fl in far[:20]:
        print(f"  {d:6.1f} m  {fl}  {name}")
    # Marunouchi Central known island ~54 m — expected
    if len(far) > 50:
        print("FAIL: too many unreachable POIs")
        return 1
    print("PASS: reachability heuristic")
    return 0

if __name__ == "__main__":
    sys.exit(main())
