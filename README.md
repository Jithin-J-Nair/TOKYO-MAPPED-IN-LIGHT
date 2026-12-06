# Tokyo Station — Indoor Wayfinding

A 3D indoor station-navigation concept built around the supplied JR Tokyo Station indoor GIS data and a visual reference walkthrough.

## Experience
- Layered, cutaway 3D floor map with selectable 1F, 0F and B1F levels.
- GIS-derived station outlines in local metres projected from WGS84.
- Highlighted sample route, position pulse, floor switching and journey-step panel.
- Responsive layout and reduced-motion styling.

## Data limits
The supplied JR Tokyo Station shapefiles include geometry for 1F, 0F and B1F. B2F/B3F geometry is not present in that source and is deliberately shown as unavailable rather than fabricated. The current route is a visual demo sequence, not a validated pedestrian-routing graph or accessibility route. GIS polygons are simplified for realtime rendering.

Source: user-supplied JR Tokyo Station indoor GIS Shapefile archive. Original source attribution and licensing details should be checked against the archive's metadata before redistribution of the raw dataset.

## Stack
Next.js App Router, TypeScript, React Three Fiber, Three.js, Drei.

## Development
```bash
pnpm install
pnpm dev
```
