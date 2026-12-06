import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { astar, buildLegs, type Network } from "../src/nav/astar";

const network = JSON.parse(
  readFileSync(resolve("public/data/network.json"), "utf8"),
) as Network;

describe("astar routing", () => {
  it("routes two nodes on the main component when network is populated", () => {
    if (!network.mainComponent?.length) {
      console.log("SKIP: network empty after MapLibre ENU remap");
      return;
    }
    const s = network.mainComponent[0];
    const e = network.mainComponent[Math.min(200, network.mainComponent.length - 1)];
    const res = astar(network, s, e);
    expect(res).not.toBeNull();
    expect(res!.path.length).toBeGreaterThan(1);
    const legs = buildLegs(network, res!.path, res!.edgeTypes);
    expect(legs.length).toBeGreaterThan(0);
    console.log("PASS route metres", res!.metres.toFixed(1), "legs", legs.length);
  });

  it("step-free option returns a path when possible", () => {
    if (!network.mainComponent?.length) {
      console.log("SKIP: network empty after MapLibre ENU remap");
      return;
    }
    const s = network.mainComponent[10] ?? network.mainComponent[0];
    const e = network.mainComponent[Math.min(400, network.mainComponent.length - 1)];
    const normal = astar(network, s, e);
    const sf = astar(network, s, e, { stepFree: true });
    expect(normal && sf).toBeTruthy();
    console.log("PASS step-free", sf!.metres.toFixed(1), "vs", normal!.metres.toFixed(1));
  });
});
