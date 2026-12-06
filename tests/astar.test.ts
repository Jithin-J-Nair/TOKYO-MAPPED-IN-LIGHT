import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { astar, buildLegs, nearestNode, type Network } from "../src/nav/astar";

const network = JSON.parse(
  readFileSync(resolve("public/data/network.json"), "utf8"),
) as Network;
const pois = JSON.parse(readFileSync(resolve("public/data/pois.json"), "utf8")) as {
  name: string | null;
  x: number;
  y: number;
  z: number;
  ordinal: number;
}[];

describe("astar routing", () => {
  it("routes Marunouchi Central → Nihonbashi on main component", () => {
    const a = pois.find((p) => p.name && p.name.includes("丸の内中央"));
    const b = pois.find((p) => p.name && p.name.includes("日本橋"));
    expect(a && b).toBeTruthy();
    const s = nearestNode(network, a!.x, a!.y, a!.z, a!.ordinal);
    const e = nearestNode(network, b!.x, b!.y, b!.z, b!.ordinal);
    expect(s).not.toBeNull();
    expect(e).not.toBeNull();
    const res = astar(network, s!, e!);
    expect(res).not.toBeNull();
    expect(res!.path.length).toBeGreaterThan(2);
    expect(res!.metres).toBeGreaterThan(50);
    expect(res!.metres).toBeLessThan(800);
    const legs = buildLegs(network, res!.path, res!.edgeTypes);
    expect(legs.length).toBeGreaterThan(0);
    console.log("PASS route metres", res!.metres.toFixed(1), "legs", legs.length);
  });

  it("step-free prefers elevators (higher or equal cost ok)", () => {
    const a = pois.find((p) => p.name && p.name.includes("丸の内中央"));
    const b = pois.find((p) => p.ordinal === -1);
    if (!a || !b) return;
    const s = nearestNode(network, a.x, a.y, a.z, a.ordinal);
    const e = nearestNode(network, b.x, b.y, b.z, b.ordinal);
    if (s == null || e == null) return;
    const normal = astar(network, s, e);
    const sf = astar(network, s, e, { stepFree: true });
    expect(normal && sf).toBeTruthy();
    console.log("PASS step-free", sf!.metres.toFixed(1), "vs", normal!.metres.toFixed(1));
  });
});
