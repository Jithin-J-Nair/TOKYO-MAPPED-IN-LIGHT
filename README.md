# Tokyo Station — Indoor Wayfinding

A 3D indoor station-navigation concept built around the supplied JR Tokyo Station indoor GIS data and a visual reference walkthrough.

## Experience
- Layered, cutaway 3D floor map with selectable 1F, 0F and B1F levels.
- Station floor outlines and selected interior-space polygons simplified from the supplied WGS84 shapefiles and projected into local metres.
- Facility markers, highlighted sample path, position pulse, floor switching and journey-step panel.
- Responsive layout and reduced-motion styling.

## Source and limitations
The supplied archive's JR Tokyo Station metadata identifies the Ministry of Land, Infrastructure, Transport and Tourism (MLIT) as the dataset author, with JR East Consultants' station plan as the source (August 2020). The metadata says the data was not surveyed. The supplied JR Tokyo Station shapefiles include geometry for 1F, 0F and B1F; B2F/B3F geometry is not present and is deliberately shown as unavailable rather than fabricated.

This is a visualization prototype, not an authoritative navigation service. The route is a demo sequence and is not derived from a validated pedestrian graph; it must not be relied on for live directions, accessibility, safety or transfers. Polygons are simplified for realtime rendering. The archive metadata does not state a clear redistribution licence; confirm rights before commercial use or redistribution.

## Stack
Next.js App Router, TypeScript, React Three Fiber, Three.js, Drei.

## Development
```bash
pnpm install
pnpm dev
```
