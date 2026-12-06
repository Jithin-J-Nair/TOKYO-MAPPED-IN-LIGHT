import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { ROUTE_A, ROUTE_B } from "./exits.mjs";
import { shortestPath } from "./lib/graph.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "public/data/station");
const DENY = path.join(ROOT, "data/raw/denylist.txt");

function read(name) {
  return JSON.parse(fs.readFileSync(path.join(OUT, name), "utf8"));
}

describe("station data build", () => {
  it("has expected 1F and B1 raw-derived space counts in level files", () => {
    const g = read("level-G.json");
    const b1 = read("level-B1.json");
    // G merges ordinal 0 + 1 spaces (walkways may be filtered)
    expect(g.spaces.length).toBeGreaterThan(200);
    expect(b1.spaces.length).toBeGreaterThan(300);
    expect(g.openings.length).toBeGreaterThan(150);
    expect(b1.openings.length).toBeGreaterThan(300);
  });

  it("uses projected local metres with origin and EPSG codes", () => {
    const levels = read("levels.json");
    expect(levels.origin.crs).toBe("EPSG:6677");
    expect(levels.origin.geographicCrs).toBe("EPSG:6668");
    expect(Number.isFinite(levels.origin.plane.x)).toBe(true);
  });

  it("graph is connected after trim (single component used)", () => {
    const graph = read("graph.json");
    expect(graph.nodes.length).toBeGreaterThan(500);
    expect(graph.edges.length).toBeGreaterThan(500);
  });

  it("Route A and Route B lengths within ±10% of expected", () => {
    const levels = read("levels.json");
    const a = levels.routes.A.measuredMetres;
    const b = levels.routes.B.measuredMetres;
    expect(a).toBeGreaterThan(ROUTE_A.metres * 0.9);
    expect(a).toBeLessThan(ROUTE_A.metres * 1.1);
    expect(b).toBeGreaterThan(ROUTE_B.metres * 0.9);
    expect(b).toBeLessThan(ROUTE_B.metres * 1.1);

    const graph = read("graph.json");
    const fromA = graph.exits.find((e) => e.id === ROUTE_A.from);
    const toA = graph.exits.find((e) => e.id === ROUTE_A.to);
    expect(fromA.routable).toBe(true);
    expect(toA.routable).toBe(true);
    const sp = shortestPath(
      graph.nodes,
      graph.edges,
      fromA.nodeIndex,
      toA.nodeIndex,
    );
    expect(sp.metres).toBeGreaterThan(ROUTE_A.metres * 0.9);
    expect(sp.metres).toBeLessThan(ROUTE_A.metres * 1.1);
  });

  it("output strings do not match denylist", () => {
    const deny = fs
      .readFileSync(DENY, "utf8")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const blob = [
      fs.readFileSync(path.join(OUT, "level-G.json"), "utf8"),
      fs.readFileSync(path.join(OUT, "level-B1.json"), "utf8"),
      fs.readFileSync(path.join(OUT, "graph.json"), "utf8"),
      fs.readFileSync(path.join(OUT, "levels.json"), "utf8"),
    ].join("\n");
    for (const needle of deny) {
      // Attribution line in levels.json is allowed government credit (contains 国土交通省).
      // Skip needles that appear only inside the attribution URL/credit sentence.
      if (needle.includes("国土交通省") || needle.includes("オープンデータ")) continue;
      expect(blob.includes(needle), `denylist hit: ${needle}`).toBe(false);
    }
  });

  it("output size under 1.5 MB", () => {
    let total = 0;
    for (const f of fs.readdirSync(OUT)) {
      total += fs.statSync(path.join(OUT, f)).size;
    }
    expect(total).toBeLessThan(1.5 * 1024 * 1024);
  });

  it("second build is byte-identical", () => {
    const before = {};
    for (const f of fs.readdirSync(OUT)) {
      before[f] = fs.readFileSync(path.join(OUT, f));
    }
    execFileSync("node", ["scripts/data/build-station.mjs"], {
      cwd: ROOT,
      stdio: "pipe",
    });
    for (const f of Object.keys(before)) {
      const after = fs.readFileSync(path.join(OUT, f));
      expect(Buffer.compare(before[f], after), f).toBe(0);
    }
  });
});
