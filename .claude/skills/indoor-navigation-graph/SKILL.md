---
name: indoor-navigation-graph
description: Build and validate walkable indoor graphs from MLIT Tokyo_node/Tokyo_Link and run A* with vertical costs. Use when changing routing or DEMO_ROUTE.
---

# Indoor Navigation Graph

## Source graph
From `nw/Tokyo_node` + `nw/Tokyo_Link` (same ENU as meshes):
- Nodes: id, x,y,z, ordinal
- Edges: a,b, metres, type (1 walk, 4 elevator, 5 escalator, 6 stairs, 7 slope), direction
- `mainComponent` = largest connected component

## A*
`src/nav/astar.ts` — heuristic = Euclidean 3D; step-free penalises stairs/escalators.

## DEMO_ROUTE policy
Illustrative only (AGENTS.md). Label UI as **Demo journey** — not validated navigation.
Prefer exits that exist in Facility `F017` names (丸の内中央口 → 日本橋口) snapped via `nearestNode`.

## Failure modes
- Remapping meshes without rebuilding network (ENU mismatch).
- Connecting random POIs without Link topology.
- Claiming accessibility without Opening/Link type evidence.

## Verify
```bash
npm test
python3 tools/check_reachability.py
```
Cross-floor path must include type ∈ {4,5,6} when ordinals differ.
