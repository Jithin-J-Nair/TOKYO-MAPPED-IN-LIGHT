#!/usr/bin/env node
/**
 * Emit 2D SVG floor plans from processed station GeoJSON (no-WebGL fallback).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const DIR = path.join(ROOT, "public/data/station");

function ringsFromGeom(geom) {
  if (!geom) return [];
  if (geom.type === "Polygon") return [geom.coordinates[0]];
  if (geom.type === "MultiPolygon") return geom.coordinates.map((p) => p[0]);
  return [];
}

function pathD(ring, ox, oz, s) {
  return ring
    .map(([x, z], i) => {
      const px = (x - ox) * s;
      const py = (z - oz) * s;
      return `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ") + " Z";
}

function buildSvg(levelId, level, routes) {
  const rings = [];
  if (level.footprint?.geometry) rings.push(...ringsFromGeom(level.footprint.geometry));
  for (const sp of level.spaces || []) {
    if (sp.geometry) rings.push(...ringsFromGeom(sp.geometry));
  }
  let minX = Infinity,
    minZ = Infinity,
    maxX = -Infinity,
    maxZ = -Infinity;
  for (const r of rings) {
    for (const [x, z] of r) {
      minX = Math.min(minX, x);
      minZ = Math.min(minZ, z);
      maxX = Math.max(maxX, x);
      maxZ = Math.max(maxZ, z);
    }
  }
  const pad = 20;
  const w = 720;
  const h = 560;
  const bw = maxX - minX || 1;
  const bh = maxZ - minZ || 1;
  const s = Math.min((w - pad * 2) / bw, (h - pad * 2) / bh);
  const ox = minX - (w / s - bw) / 2;
  const oz = minZ - (h / s - bh) / 2;

  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Tokyo Station ${levelId} plan">`,
  );
  parts.push(`<rect width="100%" height="100%" fill="#07080B"/>`);

  if (level.footprint?.geometry) {
    for (const ring of ringsFromGeom(level.footprint.geometry)) {
      parts.push(
        `<path d="${pathD(ring, ox, oz, s)}" fill="#0E1014" stroke="#D9DEE7" stroke-width="1" fill-opacity="0.9"/>`,
      );
    }
  }
  for (const sp of level.spaces || []) {
    if (!sp.geometry || sp.properties?.kind === "walkway") continue;
    const fill =
      sp.properties?.kind === "stairs" ||
      sp.properties?.kind === "escalator" ||
      sp.properties?.kind === "elevator"
        ? "#FFB36B"
        : "#212325";
    for (const ring of ringsFromGeom(sp.geometry)) {
      parts.push(
        `<path d="${pathD(ring, ox, oz, s)}" fill="${fill}" fill-opacity="0.55" stroke="#959FAA" stroke-width="0.5"/>`,
      );
    }
  }

  // Routes as polylines when nodes lie near this level elevation
  const graph = JSON.parse(fs.readFileSync(path.join(DIR, "graph.json"), "utf8"));
  const elev = levelId === "B1" ? -10 : 0;
  for (const key of ["A", "B"]) {
    const route = routes[key];
    if (!route?.path?.length) continue;
    const pts = [];
    for (const idx of route.path) {
      const n = graph.nodes[idx];
      if (Math.abs(n[2] - elev) > 3) continue;
      pts.push([(n[1] - ox) * s, (n[3] - oz) * s]);
    }
    if (pts.length >= 2) {
      const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
      parts.push(
        `<path d="${d}" fill="none" stroke="#E61428" stroke-width="2" stroke-opacity="0.85"/>`,
      );
    }
  }

  parts.push(`</svg>`);
  return parts.join("\n");
}

function main() {
  const levelsMeta = JSON.parse(fs.readFileSync(path.join(DIR, "levels.json"), "utf8"));
  for (const id of ["G", "B1"]) {
    const level = JSON.parse(fs.readFileSync(path.join(DIR, `level-${id}.json`), "utf8"));
    const svg = buildSvg(id, level, levelsMeta.routes);
    fs.writeFileSync(path.join(DIR, `plan-${id}.svg`), svg);
    console.log(`wrote plan-${id}.svg (${(svg.length / 1024).toFixed(1)} KB)`);
  }
}

main();
