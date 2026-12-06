# Decisions — Tokyo Station 3D Navigation

## Upstream data / style
Using MIT repo [shiwaku/mlit-tokyo-indoor-3dmap-on-maplibre](https://github.com/shiwaku/mlit-tokyo-indoor-3dmap-on-maplibre):
- Vendored `geojson_merged/Tokyo_{B2,B1,0F,1F}.{polygons,points,lines}.geojson` + `tokyo_link_3d.geojson`
- Floor colors from their `index.html` (`B1` blue, `1F` green, `B2` purple, `0F` white)
- Exaggerated floor Z (`B2 -21.8` … `1F +18.2`) and wireframe+translucent fill like deck.gl layers
- Build: `npm run data:maplibre` → `public/data`

## Product
1. **Explorer-first** (OrbitControls + WASD + scroll zoom to whole Tokyo Terminal area)
2. Dark ground so neon floor strokes read (MapLibre look)
3. Cyan network links overlay
4. Route A* deferred until graph is remapped to new ENU

## Log
- **2026-12-06**: Ported MapLibre MLIT pipeline into Three.js chunks; area-scale Tokyo Terminal, not JR-only pale slabs.
