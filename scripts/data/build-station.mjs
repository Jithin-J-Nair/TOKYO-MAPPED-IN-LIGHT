#!/usr/bin/env node
/**
 * Deterministic MLIT Tokyo Station indoor → public/data/station/*
 * Identify facilities by leading number only; strip source names.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mapshaper from "mapshaper";
import * as turf from "@turf/turf";
import { EXITS, ROUTE_A, ROUTE_B, matchExit } from "./exits.mjs";
import { loadZipBuffers, facilityKey, areaIdFromKey } from "./lib/zipLoad.mjs";
import { readLayer } from "./lib/readShp.mjs";
import { toPlane, toLocal, round1, round0 } from "./lib/project.mjs";
import {
  kindFromSpaceCategory,
  kindFromFacilityCategory,
  ordinalFromFolder,
  displayLevel,
} from "./lib/categories.mjs";
import {
  ROUTE_TYPE,
  verticalCost,
  shortestPath,
  largestComponent,
  nearestNode,
} from "./lib/graph.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const ZIP = path.join(ROOT, "data/raw/tokyo-indoor.zip");
const OUT = path.join(ROOT, "public/data/station");
const MANIFEST = path.join(ROOT, "src/data/station.manifest.ts");
const DENY = path.join(ROOT, "data/raw/denylist.txt");

const PHASE1_ACTIVE = new Set(["station-core"]);

function stableId(sourceId) {
  return createHash("sha256").update(String(sourceId)).digest("hex").slice(0, 16);
}

function sortKeys(obj) {
  if (Array.isArray(obj)) return obj.map(sortKeys);
  if (obj && typeof obj === "object") {
    return Object.fromEntries(
      Object.keys(obj)
        .sort()
        .map((k) => [k, sortKeys(obj[k])]),
    );
  }
  return obj;
}

function writeJson(file, data) {
  const text = `${JSON.stringify(sortKeys(data))}\n`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return Buffer.byteLength(text);
}

function projectRing(ring, origin) {
  return ring.map(([lon, lat]) => {
    const [e, n] = toPlane(lon, lat);
    const { x, z } = toLocal(e, n, origin);
    return [x, z];
  });
}

function projectGeom(geom, origin) {
  if (!geom) return null;
  if (geom.type === "Point") {
    const [e, n] = toPlane(geom.coordinates[0], geom.coordinates[1]);
    const { x, z } = toLocal(e, n, origin);
    return { type: "Point", coordinates: [x, z] };
  }
  if (geom.type === "LineString") {
    return {
      type: "LineString",
      coordinates: geom.coordinates.map(([lon, lat]) => {
        const [e, n] = toPlane(lon, lat);
        const p = toLocal(e, n, origin);
        return [p.x, p.z];
      }),
    };
  }
  if (geom.type === "MultiLineString") {
    return {
      type: "MultiLineString",
      coordinates: geom.coordinates.map((line) =>
        line.map(([lon, lat]) => {
          const [e, n] = toPlane(lon, lat);
          const p = toLocal(e, n, origin);
          return [p.x, p.z];
        }),
      ),
    };
  }
  if (geom.type === "Polygon") {
    return { type: "Polygon", coordinates: geom.coordinates.map((r) => projectRing(r, origin)) };
  }
  if (geom.type === "MultiPolygon") {
    return {
      type: "MultiPolygon",
      coordinates: geom.coordinates.map((poly) => poly.map((r) => projectRing(r, origin))),
    };
  }
  return null;
}

async function simplifyFeatureCollection(fc) {
  if (!fc.features.length) return fc;
  const input = JSON.stringify(fc);
  const out = await mapshaper.applyCommands(
    `-i input.json -simplify interval=0.3 keep-shapes -snap interval=0.05 -o format=geojson`,
    { "input.json": input },
  );
  const key = Object.keys(out).find((k) => k.endsWith(".json") || k.includes("output")) || Object.keys(out)[0];
  const raw = out[key];
  const parsed = typeof raw === "string" ? JSON.parse(raw) : JSON.parse(Buffer.from(raw).toString("utf8"));
  return parsed.type === "FeatureCollection" ? parsed : { type: "FeatureCollection", features: [parsed] };
}

function dropSlivers(fc, minArea = 1) {
  return {
    type: "FeatureCollection",
    features: fc.features.filter((f) => {
      if (!f.geometry) return false;
      if (f.geometry.type === "Polygon" || f.geometry.type === "MultiPolygon") {
        try {
          return turf.area(turf.feature(f.geometry)) >= minArea;
        } catch {
          return true;
        }
      }
      return true;
    }),
  };
}

function unionPolygons(features) {
  if (!features.length) return null;
  let acc = features[0];
  for (let i = 1; i < features.length; i++) {
    try {
      acc = turf.union(turf.featureCollection([acc, features[i]]));
    } catch {
      // keep previous
    }
  }
  return acc;
}

function levelElevation(level) {
  if (level === "B1") return -10;
  return 0;
}

const ALLOWED_PUBLIC = [
  "東京駅",
  "東京駅周辺屋内地図オープンデータ",
  "国土交通省",
  "丸の内",
  "八重洲",
  "日本橋",
  "令和2年度更新版",
];

function collectDenylist(files) {
  /** @type {Set<string>} */
  const deny = new Set();
  for (const name of files.keys()) {
    const parts = name.split("/");
    // Facility folder segments only (leading number.…)
    const folder = parts[1];
    if (folder && /^\d+\./.test(folder) && /[^\x00-\x7F]/.test(folder)) {
      deny.add(folder);
    }
  }
  // meta.xml facility/author fields — skip short/generic and allowed public terms
  for (const [name, buf] of files) {
    if (!name.toLowerCase().endsWith("meta.xml")) continue;
    const text = buf.toString("utf8");
    const matches = text.match(/>([^<]{2,80})</g) || [];
    for (const m of matches) {
      const v = m.slice(1, -1).trim();
      if (!/[^\x00-\x7F]/.test(v)) continue;
      if (v.length < 4 || v.length > 60) continue;
      if (ALLOWED_PUBLIC.some((a) => v === a || a.includes(v) || v.includes(a))) continue;
      if (/^(画像|不明|PDF|JWW|施設平面図|フロアマップ)/.test(v)) continue;
      deny.add(v);
    }
  }
  return [...deny].sort();
}

async function main() {
  if (!fs.existsSync(ZIP)) {
    console.error(`Missing ${ZIP}`);
    process.exit(1);
  }

  const files = await loadZipBuffers(ZIP, (name) =>
    /\.(shp|dbf|prj|xml)$/i.test(name),
  );

  const denyList = collectDenylist(files);
  fs.mkdirSync(path.dirname(DENY), { recursive: true });
  fs.writeFileSync(DENY, `${denyList.join("\n")}\n`);

  // Group by facility key
  /** @type {Map<string, { folder: string, levels: Set<string> }>} */
  const facilities = new Map();
  for (const name of files.keys()) {
    const parts = name.split("/");
    const folder = parts[1];
    const key = facilityKey(folder);
    if (!key) continue;
    if (key === "nw") {
      facilities.set("nw", { folder, levels: new Set(["nw"]) });
      continue;
    }
    const level = parts[2];
    if (!facilities.has(key)) facilities.set(key, { folder, levels: new Set() });
    if (level && /^(0|1|B1|\d+)$/.test(level)) facilities.get(key).levels.add(level);
  }

  const station = facilities.get("1");
  if (!station) throw new Error("station-core (1.*) not found");

  // Compute origin from 1F Floor union centroid
  const floors1 = await readLayer(files, `/${station.folder}/1/`, "Floor");
  const floorFeats = floors1.filter((f) => f.geometry);
  const unioned = unionPolygons(floorFeats.map((f) => turf.feature(f.geometry)));
  if (!unioned) throw new Error("no floor union");
  const c = turf.centroid(unioned);
  const [oe, on] = toPlane(c.geometry.coordinates[0], c.geometry.coordinates[1]);
  const origin = { x: round0(oe), z: round0(on) };

  /** @type {Record<string, any>} */
  const levelBuckets = { G: { spaces: [], openings: [], pois: [], drawing: [], floors: [] }, B1: { spaces: [], openings: [], pois: [], drawing: [], floors: [] } };

  const counts = { G: { spaces: 0, openings: 0, facilities: 0 }, B1: { spaces: 0, openings: 0, facilities: 0 }, raw: {} };

  for (const levelFolder of [...station.levels].sort()) {
    const ordinal = ordinalFromFolder(levelFolder);
    const level = displayLevel(ordinal);
    if (level !== "G" && level !== "B1") continue;
    const pathInc = `/${station.folder}/${levelFolder}/`;

    const spaces = await readLayer(files, pathInc, "Space");
    const openings = await readLayer(files, pathInc, "Opening");
    const facilitiesPts = await readLayer(files, pathInc, "Facility");
    const floors = await readLayer(files, pathInc, "Floor");
    const drawing = await readLayer(files, pathInc, "Drawing");

    counts.raw[levelFolder] = {
      spaces: spaces.length,
      openings: openings.length,
      facilities: facilitiesPts.length,
      floors: floors.length,
    };

    for (const f of floors) {
      if (!f.geometry) continue;
      levelBuckets[level].floors.push({
        type: "Feature",
        properties: { id: stableId(f.properties.id) },
        geometry: projectGeom(f.geometry, origin),
      });
    }

    for (const s of spaces) {
      if (!s.geometry) continue;
      const restricted = String(s.properties.restricted) === "1";
      const kind = restricted ? "staff" : kindFromSpaceCategory(s.properties.category);
      levelBuckets[level].spaces.push({
        type: "Feature",
        properties: {
          id: stableId(s.properties.id),
          level,
          kind,
          restricted,
        },
        geometry: projectGeom(s.geometry, origin),
      });
      counts[level].spaces++;
    }

    for (const o of openings) {
      if (!o.geometry) continue;
      const exit = matchExit(o.properties, "opening");
      levelBuckets[level].openings.push({
        type: "Feature",
        properties: {
          id: stableId(o.properties.id),
          level,
          kind: "opening",
          exitId: exit?.id || null,
        },
        geometry: projectGeom(o.geometry, origin),
      });
      counts[level].openings++;
    }

    for (const p of facilitiesPts) {
      if (!p.geometry) continue;
      const exit = matchExit(p.properties, "facility");
      const kind = exit ? "exit" : kindFromFacilityCategory(p.properties.category);
      if (!kind && !exit) continue;
      levelBuckets[level].pois.push({
        type: "Feature",
        properties: {
          id: stableId(p.properties.id),
          level,
          kind: exit ? "exit" : kind,
          exitId: exit?.id || null,
          labelJa: exit?.labelJa || (kind === "toilet" ? "トイレ" : null),
          labelEn: exit?.labelEn || (kind === "toilet" ? "Toilet" : null),
        },
        geometry: projectGeom(p.geometry, origin),
      });
      counts[level].facilities++;
    }

    for (const d of drawing) {
      if (!d.geometry) continue;
      levelBuckets[level].drawing.push({
        type: "Feature",
        properties: { id: stableId(d.properties.id || Math.random()), level },
        geometry: projectGeom(d.geometry, origin),
      });
    }
  }

  // Build per-level outputs
  fs.mkdirSync(OUT, { recursive: true });
  let totalBytes = 0;
  /** @type {any[]} */
  const levelsMeta = [];
  /** @type {Record<string, any>} */
  const exitIndex = {};

  for (const level of ["G", "B1"]) {
    const bucket = levelBuckets[level];
    const floorFc = await simplifyFeatureCollection({
      type: "FeatureCollection",
      features: bucket.floors,
    });
    const footprintFeat = unionPolygons(floorFc.features) || floorFc.features[0];
    const spacesFc = dropSlivers(
      await simplifyFeatureCollection({
        type: "FeatureCollection",
        features: bucket.spaces.filter((f) => f.properties.kind !== "walkway"),
      }),
    );
    const openingsFc = await simplifyFeatureCollection({
      type: "FeatureCollection",
      features: bucket.openings,
    });
    const drawingFc = await simplifyFeatureCollection({
      type: "FeatureCollection",
      features: bucket.drawing,
    });

    for (const f of openingsFc.features) {
      if (f.properties.exitId) {
        const def = EXITS.find((e) => e.id === f.properties.exitId);
        const coords =
          f.geometry.type === "LineString"
            ? f.geometry.coordinates[Math.floor(f.geometry.coordinates.length / 2)]
            : f.geometry.type === "MultiLineString"
              ? f.geometry.coordinates[0][0]
              : null;
        if (coords) {
          exitIndex[f.properties.exitId] = {
            id: f.properties.exitId,
            level,
            x: coords[0],
            z: coords[1],
            labelJa: def.labelJa,
            labelEn: def.labelEn,
            source: "opening",
          };
        }
      }
    }
    for (const f of bucket.pois) {
      if (f.properties.exitId && f.geometry?.type === "Point") {
        exitIndex[f.properties.exitId] = {
          id: f.properties.exitId,
          level,
          x: f.geometry.coordinates[0],
          z: f.geometry.coordinates[1],
          labelJa: f.properties.labelJa,
          labelEn: f.properties.labelEn,
          source: "facility",
        };
      }
    }

    const bbox = footprintFeat
      ? turf.bbox(footprintFeat)
      : [0, 0, 0, 0];

    const levelJson = {
      level,
      elevation: levelElevation(level),
      footprint: footprintFeat
        ? { type: "Feature", properties: { level }, geometry: footprintFeat.geometry }
        : null,
      spaces: spacesFc.features,
      openings: openingsFc.features,
      pois: bucket.pois,
      drawing: drawingFc.features,
      bbox,
    };
    totalBytes += writeJson(path.join(OUT, `level-${level}.json`), levelJson);
    levelsMeta.push({
      id: level,
      elevation: levelElevation(level),
      labelJa: level === "G" ? "1階" : "地下1階",
      labelEn: level === "G" ? "Ground" : "B1",
      bbox,
      note: "Display elevations exaggerated for legibility (G=0 m, B1=−10 m).",
    });
  }

  // Network
  const nodeFeats = await readLayer(files, "/nw/", "node");
  // Tokyo_node uses layer name without underscore pattern — try Tokyo_node
  let nodesRaw = nodeFeats;
  if (!nodesRaw.length) {
    const names = [...files.keys()];
    const shp = names.find((n) => n.includes("/nw/") && n.endsWith("Tokyo_node.shp"));
    const dbf = names.find((n) => n.includes("/nw/") && n.endsWith("Tokyo_node.dbf"));
    if (shp && dbf) {
      const { readShapefile } = await import("./lib/readShp.mjs");
      nodesRaw = await readShapefile(files.get(shp), files.get(dbf));
    }
  }
  let linksRaw = await readLayer(files, "/nw/", "Link");
  if (!linksRaw.length) {
    const names = [...files.keys()];
    const shp = names.find((n) => n.includes("/nw/") && n.endsWith("Tokyo_Link.shp"));
    const dbf = names.find((n) => n.includes("/nw/") && n.endsWith("Tokyo_Link.dbf"));
    if (shp && dbf) {
      const { readShapefile } = await import("./lib/readShp.mjs");
      linksRaw = await readShapefile(files.get(shp), files.get(dbf));
    }
  }

  // Station-core bbox + 60 m buffer (local xz)
  const gBbox = levelsMeta.find((l) => l.id === "G")?.bbox || [-200, -200, 200, 200];
  const bBbox = levelsMeta.find((l) => l.id === "B1")?.bbox || gBbox;
  const minX = Math.min(gBbox[0], bBbox[0]) - 60;
  const minZ = Math.min(gBbox[1], bBbox[1]) - 60;
  const maxX = Math.max(gBbox[2], bBbox[2]) + 60;
  const maxZ = Math.max(gBbox[3], bBbox[3]) + 60;

  /** @type {import('./lib/graph.mjs').GraphNode[]} */
  const nodes = [];
  /** @type {Map<string, number>} */
  const nodeIdToIndex = new Map();

  for (const f of nodesRaw) {
    const p = f.properties;
    const lon = p.lon ?? p.LON ?? f.geometry?.coordinates?.[0];
    const lat = p.lat ?? p.LAT ?? f.geometry?.coordinates?.[1];
    if (lon == null || lat == null) continue;
    const [e, n] = toPlane(Number(lon), Number(lat));
    const { x, z } = toLocal(e, n, origin);
    if (x < minX || x > maxX || z < minZ || z > maxZ) continue;
    const ordinal = Number(p.ordinal ?? p.ORDINAL ?? 0);
    const level = displayLevel(ordinal);
    const y = levelElevation(level === "G" || ordinal >= 0 ? (ordinal < 0 ? "B1" : "G") : level);
    // Prefer display: ordinal -1 => B1 elev -10; ordinal 0/1 => G elev 0; half levels interpolate
    let elev = 0;
    let lvl = "G";
    if (ordinal <= -1) {
      elev = -10;
      lvl = "B1";
    } else if (ordinal < 0) {
      elev = -5;
      lvl = "B1";
    } else {
      elev = 0;
      lvl = "G";
    }
    const id = String(p.node_id ?? p.NODE_ID ?? p.id);
    nodeIdToIndex.set(id, nodes.length);
    nodes.push([id, x, elev, z, lvl]);
  }

  /** @type {import('./lib/graph.mjs').GraphEdge[]} */
  const edges = [];
  for (const f of linksRaw) {
    const p = f.properties;
    const aId = String(p.start_id ?? p.START_ID);
    const bId = String(p.end_id ?? p.END_ID);
    const ai = nodeIdToIndex.get(aId);
    const bi = nodeIdToIndex.get(bId);
    if (ai == null || bi == null) continue;
    const routeType = Number(p.route_type ?? p.ROUTE_TYPE ?? 1);
    let metres = Number(p.distance ?? p.DISTANCE ?? 0);
    if (metres === 0) metres = verticalCost(routeType);
    const direction = Number(p.direction ?? p.DIRECTION ?? 1);
    let oneway = 0;
    if (direction === 2) oneway = 1;
    if (direction === 3) oneway = -1;
    edges.push([ai, bi, round1(metres), routeType, oneway]);
  }

  const main = largestComponent(nodes.length, edges);
  const remap = new Map();
  /** @type {typeof nodes} */
  const nodes2 = [];
  for (const i of [...main].sort((a, b) => a - b)) {
    remap.set(i, nodes2.length);
    nodes2.push(nodes[i]);
  }
  const edges2 = [];
  for (const [a, b, m, t, o] of edges) {
    if (!remap.has(a) || !remap.has(b)) continue;
    edges2.push([remap.get(a), remap.get(b), m, t, o]);
  }

  // Snap exits
  const exitsOut = [];
  for (const ex of EXITS) {
    const hit = exitIndex[ex.id];
    if (!hit) {
      exitsOut.push({ ...ex, routable: false, snapDistance: null, nodeIndex: null });
      continue;
    }
    const allowed = new Set(nodes2.map((_, i) => i));
    const snap = nearestNode(nodes2, hit.x, hit.z, hit.level, allowed);
    // Prefer same level nodes
    let best = { index: -1, distance: Infinity };
    for (let i = 0; i < nodes2.length; i++) {
      if (nodes2[i][4] !== hit.level) continue;
      const d = Math.hypot(nodes2[i][1] - hit.x, nodes2[i][3] - hit.z);
      if (d < best.distance) best = { index: i, distance: d };
    }
    if (best.index < 0) best = snap;
    const routable = best.index >= 0 && best.distance <= 15;
    exitsOut.push({
      id: ex.id,
      labelJa: ex.labelJa,
      labelEn: ex.labelEn,
      level: hit.level,
      x: hit.x,
      z: hit.z,
      routable,
      snapDistance: round1(best.distance),
      nodeIndex: routable ? best.index : null,
    });
  }

  const graph = {
    nodes: nodes2,
    edges: edges2,
    exits: exitsOut,
  };
  totalBytes += writeJson(path.join(OUT, "graph.json"), graph);

  // Route length checks (for summary; tests re-assert)
  function exitNode(id) {
    return exitsOut.find((e) => e.id === id);
  }
  const aFrom = exitNode(ROUTE_A.from);
  const aTo = exitNode(ROUTE_A.to);
  const bFrom = exitNode(ROUTE_B.from);
  const bTo = exitNode(ROUTE_B.to);
  const routeA =
    aFrom?.nodeIndex != null && aTo?.nodeIndex != null
      ? shortestPath(nodes2, edges2, aFrom.nodeIndex, aTo.nodeIndex)
      : { metres: Infinity, path: [] };
  const routeB =
    bFrom?.nodeIndex != null && bTo?.nodeIndex != null
      ? shortestPath(nodes2, edges2, bFrom.nodeIndex, bTo.nodeIndex)
      : { metres: Infinity, path: [] };

  totalBytes += writeJson(path.join(OUT, "levels.json"), {
    levels: levelsMeta,
    origin: { plane: origin, crs: "EPSG:6677", geographicCrs: "EPSG:6668" },
    exits: exitsOut,
    routes: {
      A: { ...ROUTE_A, measuredMetres: round1(routeA.metres), path: routeA.path },
      B: { ...ROUTE_B, measuredMetres: round1(routeB.metres), path: routeB.path },
    },
    areas: {
      "station-core": { active: true },
      "area-02": { active: false },
      ...Object.fromEntries(
        [...Array(15)].map((_, i) => [
          `area-${String(i + 3).padStart(2, "0")}`,
          { active: false },
        ]),
      ),
    },
    attribution:
      'Map data: 国土交通省「東京駅周辺屋内地図オープンデータ」(令和2年度更新版) / MLIT Tokyo Station indoor map open data — https://www.geospatial.jp/ckan/dataset/mlit-indoor-tokyo-r2 — 政府標準利用規約 (CC BY 4.0 compatible). Processed and simplified; not an official guide.',
  });

  const manifest = `/* Auto-generated by scripts/data/build-station.mjs — do not edit */
export const STATION_ORIGIN = ${JSON.stringify(origin)} as const;
export const STATION_CRS = { geographic: "EPSG:6668", projected: "EPSG:6677" } as const;
export const STATION_LEVELS = ${JSON.stringify(levelsMeta.map((l) => l.id))} as const;
export const STATION_ACTIVE_AREAS = ${JSON.stringify([...PHASE1_ACTIVE])} as const;
export type StationLevelId = (typeof STATION_LEVELS)[number];
export const STATION_DATA_VERSION = "1";
export const STATION_NOTE =
  "Display elevations exaggerated for legibility (G = 0 m, B1 = −10 m).";
`;
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, manifest);

  console.log("=== station build summary ===");
  console.table(counts.raw);
  console.log("origin", origin);
  console.log("nodes", nodes2.length, "edges", edges2.length);
  console.log("routeA m", round1(routeA.metres), "expected ~", ROUTE_A.metres);
  console.log("routeB m", round1(routeB.metres), "expected ~", ROUTE_B.metres);
  console.log("output bytes", totalBytes, "budget", 1.5 * 1024 * 1024);
  console.log("denylist entries", denyList.length);
  console.log("exits", exitsOut.map((e) => `${e.id}:${e.routable ? "ok" : "poi"}`).join(", "));

  if (counts.raw["1"]?.spaces !== 267 || counts.raw["1"]?.openings !== 209 || counts.raw["1"]?.facilities !== 127) {
    console.error("FAIL: 1F feature counts mismatch");
    process.exit(2);
  }
  if (counts.raw.B1?.spaces !== 424 || counts.raw.B1?.openings !== 399 || counts.raw.B1?.facilities !== 160) {
    console.error("FAIL: B1 feature counts mismatch");
    process.exit(2);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
